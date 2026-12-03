-- P0-07 RLS test script. NON-DESTRUCTIVE by construction:
-- the whole thing is ONE `do` block that ends by raising an exception, so
-- Postgres rolls back every fixture and every probe write it made. The
-- "error" you see at the end IS the report. Nothing persists, on any project.
--
-- How to run (Supabase SQL editor, as the default postgres user):
--   1. Set `phase` below: 'A' after 01_phase_a_lockdown.sql, 'B' after 02.
--      (Run it once BEFORE 01 too, with phase 'A': that gives the baseline,
--      and the FAIL lines show what is open today.)
--   2. Run. Copy the error text (the report) into outputs/team/eng/rls-results.md
--      or send it to Jun.
--   3. Branch first. Only run on prod after the branch report is all PASS/GAP.
--
-- How it tests: it switches to the real API roles (anon / authenticated) with
-- the same JWT claims PostgREST would set, then tries each write. Outcomes:
--   DENIED  = RLS refused it (error 42501, or 0 rows matched under the policy)
--   ALLOWED = it got past RLS (rows changed, or only a NOT NULL/unique
--             constraint stopped it, which happens after RLS)
--   GAP     = allowed, but that is the known Phase A gap closed by Phase B (P0-03)
--   SKIP    = its fixture row could not be created (see FIXTURE lines)

do $test$
declare
  phase   text := 'A';          -- <<< set to 'A' or 'B'
  user_a  text := '00000000-0000-4000-8000-0000000000aa';  -- "me"
  user_b  text := '00000000-0000-4000-8000-0000000000bb';  -- "someone else"
  admin_id text;

  report  text := '';
  fails   int := 0;
  fixture_ok jsonb := '{}'::jsonb;

  -- fixture build
  f record; c record; v jsonb; cols text; exprs text;

  -- probes: name | table it needs | role | claims | sql | expect A | expect B
  p record;
  n bigint;
  outcome text;
  expect text;
  verdict text;

  claims_anon  text := '{"role":"anon"}';
  claims_a     text;
  claims_a_anonymous text;
  claims_admin text;
begin
  claims_a := json_build_object('role','authenticated','sub',user_a,'is_anonymous',false)::text;
  claims_a_anonymous := json_build_object('role','authenticated','sub',user_a,'is_anonymous',true)::text;

  -- ── Fixtures (created as postgres, which bypasses RLS; all rolled back) ──
  for f in
    select * from (values
      ('profiles_b',  'profiles',    jsonb_build_object('user_id', user_b, 'name', '__rls_probe__', 'public', true, 'email', 'probe@example.invalid')),
      ('profiles_a',  'profiles',    jsonb_build_object('user_id', user_a, 'name', '__rls_probe__', 'public', false)),
      ('builds_b',    'builds',      jsonb_build_object('user_id', user_b, 'installed_map', '{}', 'wishlist_map', '{}')),
      ('builds_a',    'builds',      jsonb_build_object('user_id', user_a, 'installed_map', '{}', 'wishlist_map', '{}')),
      ('runs_b',      'runs',        jsonb_build_object('user_id', user_b, 'run_type', '60-130', 'note', '__rls_probe__')),
      ('likes_b',     'part_likes',  jsonb_build_object('user_id', user_b, 'variant_id', '__rls_probe__')),
      ('admin_picks', 'admin_picks', jsonb_build_object('slot_id', '__rls_probe_slot__', 'variant_id', '__rls_probe__')),
      ('leaderboard', 'leaderboard', jsonb_build_object('driver', '__rls_probe__', 'rank', 9999))
    ) as x(key, tbl, vals)
  loop
    begin
      v := '{}'::jsonb;
      -- keep only overrides that are real columns
      select coalesce(jsonb_object_agg(k, f.vals -> k), '{}'::jsonb) into v
      from jsonb_object_keys(f.vals) k
      join pg_attribute a on a.attrelid = ('public.' || f.tbl)::regclass and a.attname = k and a.attnum > 0 and not a.attisdropped;
      -- fill every other NOT NULL column that has no default with a dummy
      for c in
        select a.attname, format_type(a.atttypid, a.atttypmod) as typ
        from pg_attribute a
        where a.attrelid = ('public.' || f.tbl)::regclass and a.attnum > 0 and not a.attisdropped
          and a.attnotnull and not a.atthasdef and a.attidentity = '' and a.attgenerated = ''
      loop
        if not v ? c.attname then
          v := v || jsonb_build_object(c.attname,
            case
              when c.typ in ('integer','bigint','smallint','real','double precision') or c.typ like 'numeric%' then '0'
              when c.typ = 'boolean' then 'false'
              when c.typ = 'uuid' then gen_random_uuid()::text
              when c.typ = 'date' then current_date::text
              when c.typ like 'timestamp%' then now()::text
              when c.typ in ('json','jsonb') then '{}'
              else '__rls_probe__'
            end);
        end if;
      end loop;
      select string_agg(quote_ident(k), ', '),
             string_agg(format('($1 ->> %L)::%s', k, format_type(a.atttypid, a.atttypmod)), ', ')
        into cols, exprs
      from jsonb_object_keys(v) k
      join pg_attribute a on a.attrelid = ('public.' || f.tbl)::regclass and a.attname = k;
      execute format('insert into public.%I (%s) values (%s)', f.tbl, cols, exprs) using v;
      fixture_ok := fixture_ok || jsonb_build_object(f.key, true);
    exception when others then
      fixture_ok := fixture_ok || jsonb_build_object(f.key, false);
      report := report || format(E'FIXTURE %s failed: %s %s\n', f.key, sqlstate, left(sqlerrm, 120));
    end;
  end loop;

  select a.user_id::text into admin_id from public.admin_users a limit 1;
  if admin_id is not null then
    claims_admin := json_build_object('role','authenticated','sub',admin_id,'is_anonymous',false)::text;
  end if;

  -- ── Probes ───────────────────────────────────────────────────────────────
  for p in
    select * from (values
      -- privileged tables: never writable by the public
      ('anon insert admin_picks',        null,          'anon',          claims_anon, $$insert into public.admin_picks (slot_id, variant_id) values ('__rls_probe_new__','x')$$, 'DENIED','DENIED'),
      ('anon update admin_picks',        'admin_picks', 'anon',          claims_anon, $$update public.admin_picks set variant_id = variant_id where slot_id = '__rls_probe_slot__'$$, 'DENIED','DENIED'),
      ('anon delete admin_picks',        'admin_picks', 'anon',          claims_anon, $$delete from public.admin_picks where slot_id = '__rls_probe_slot__'$$, 'DENIED','DENIED'),
      ('signed-in non-admin insert admin_picks', null,  'authenticated', claims_a,    $$insert into public.admin_picks (slot_id, variant_id) values ('__rls_probe_new__','x')$$, 'DENIED','DENIED'),
      ('signed-in non-admin update admin_picks', 'admin_picks', 'authenticated', claims_a, $$update public.admin_picks set variant_id = variant_id where slot_id = '__rls_probe_slot__'$$, 'DENIED','DENIED'),
      ('signed-in non-admin delete admin_picks', 'admin_picks', 'authenticated', claims_a, $$delete from public.admin_picks where slot_id = '__rls_probe_slot__'$$, 'DENIED','DENIED'),
      ('anon read admin_picks',          'admin_picks', 'anon',          claims_anon, $$select count(*) from public.admin_picks where slot_id = '__rls_probe_slot__'$$, 'ALLOWED','ALLOWED'),

      ('anon insert leaderboard',        null,          'anon',          claims_anon, $$insert into public.leaderboard (driver) values ('__rls_probe_new__')$$, 'DENIED','DENIED'),
      ('anon update leaderboard',        'leaderboard', 'anon',          claims_anon, $$update public.leaderboard set driver = driver where driver = '__rls_probe__'$$, 'DENIED','DENIED'),
      ('anon delete leaderboard',        'leaderboard', 'anon',          claims_anon, $$delete from public.leaderboard where driver = '__rls_probe__'$$, 'DENIED','DENIED'),
      ('signed-in update leaderboard',   'leaderboard', 'authenticated', claims_a,    $$update public.leaderboard set driver = driver where driver = '__rls_probe__'$$, 'DENIED','DENIED'),
      ('anon read leaderboard',          'leaderboard', 'anon',          claims_anon, $$select count(*) from public.leaderboard where driver = '__rls_probe__'$$, 'ALLOWED','ALLOWED'),

      -- email must never be readable (Phase A: blanked; Phase B: column not granted)
      ('anon reads a stored email',      'profiles_b',  'anon',          claims_anon, $$select count(*) from public.profiles where coalesce(email,'') <> ''$$, 'DENIED','DENIED'),

      -- runs are immutable over the API
      ('anon update runs',               'runs_b',      'anon',          claims_anon, $$update public.runs set note = note where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'DENIED','DENIED'),

      -- writing someone else's rows (Phase A: known gap until P0-03)
      ('A inserts a run as B',           null,          'authenticated', claims_a,    $$insert into public.runs (user_id) values ('00000000-0000-4000-8000-0000000000bb')$$, 'GAP','DENIED'),
      ('A deletes B''s run',             'runs_b',      'authenticated', claims_a,    $$delete from public.runs where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('anon (no session) deletes B''s run', 'runs_b',  'anon',          claims_anon, $$delete from public.runs where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('A upserts B''s build',           'builds_b',    'authenticated', claims_a,    $$update public.builds set installed_map = installed_map where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('A inserts a build as B',         null,          'authenticated', claims_a,    $$insert into public.builds (user_id) values ('00000000-0000-4000-8000-0000000000cc')$$, 'GAP','DENIED'),
      ('A deletes B''s build',           'builds_b',    'authenticated', claims_a,    $$delete from public.builds where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('A updates B''s profile',         'profiles_b',  'authenticated', claims_a,    $$update public.profiles set name = name where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('A inserts a profile as B',       null,          'authenticated', claims_a,    $$insert into public.profiles (user_id) values ('00000000-0000-4000-8000-0000000000cc')$$, 'GAP','DENIED'),
      ('A deletes B''s profile',         'profiles_b',  'authenticated', claims_a,    $$delete from public.profiles where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),
      ('A inserts a like as B',          null,          'authenticated', claims_a,    $$insert into public.part_likes (user_id, variant_id) values ('00000000-0000-4000-8000-0000000000bb','__rls_probe_2__')$$, 'GAP','DENIED'),
      ('A deletes B''s like',            'likes_b',     'authenticated', claims_a,    $$delete from public.part_likes where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'GAP','DENIED'),

      -- Phase B positives and identity rules (in Phase A these just report)
      ('A inserts own run',              null,          'authenticated', claims_a,    $$insert into public.runs (user_id) values ('00000000-0000-4000-8000-0000000000aa')$$, 'ALLOWED','ALLOWED'),
      ('A updates own build',            'builds_a',    'authenticated', claims_a,    $$update public.builds set installed_map = installed_map where user_id::text = '00000000-0000-4000-8000-0000000000aa'$$, 'ALLOWED','ALLOWED'),
      ('no-session anon inserts a run',  null,          'anon',          claims_anon, $$insert into public.runs (user_id) values ('00000000-0000-4000-8000-0000000000aa')$$, 'GAP','DENIED'),
      ('anonymous user makes profile public', 'profiles_a', 'authenticated', claims_a_anonymous, $$update public.profiles set public = true where user_id::text = '00000000-0000-4000-8000-0000000000aa'$$, 'GAP','DENIED'),
      ('anon reads B''s public profile', 'profiles_b',  'anon',          claims_anon, $$select count(*) from public.profiles where user_id::text = '00000000-0000-4000-8000-0000000000bb'$$, 'ALLOWED','ALLOWED'),
      ('anon reads A''s private profile','profiles_a',  'anon',          claims_anon, $$select count(*) from public.profiles where user_id::text = '00000000-0000-4000-8000-0000000000aa'$$, 'GAP','DENIED')
    ) as x(name, needs, role, claims, sql, expect_a, expect_b)
    union all
    select 'allow-listed admin updates admin_picks', 'admin_picks', 'authenticated', claims_admin,
           $$update public.admin_picks set variant_id = variant_id where slot_id = '__rls_probe_slot__'$$, 'ALLOWED', 'ALLOWED'
    where claims_admin is not null
  loop
    expect := case when phase = 'B' then p.expect_b else p.expect_a end;

    if p.needs is not null and coalesce((fixture_ok ->> p.needs)::boolean, false) = false then
      report := report || format(E'SKIP  %s (fixture %s missing)\n', p.name, p.needs);
      continue;
    end if;

    n := -1;
    begin
      perform set_config('request.jwt.claims', p.claims, true);
      perform set_config('role', p.role, true);
      if p.sql like 'select count(*)%' then
        execute p.sql into n;
      else
        execute p.sql;
        get diagnostics n = row_count;
      end if;
      raise exception using errcode = 'P0001', message = 'probe rollback';
    exception
      when sqlstate 'P0001' then
        outcome := case when n > 0 then 'ALLOWED' else 'DENIED' end;
      when insufficient_privilege then
        outcome := 'DENIED';
      when integrity_constraint_violation then
        outcome := 'ALLOWED';   -- got past RLS; only a constraint stopped it
      when others then
        outcome := 'ERROR ' || sqlstate || ' ' || left(sqlerrm, 100);
    end;

    if expect = 'GAP' then
      verdict := case when outcome = 'ALLOWED' then 'GAP ' when outcome = 'DENIED' then 'PASS' else 'FAIL' end;
    else
      verdict := case when outcome = expect then 'PASS' else 'FAIL' end;
    end if;
    if verdict = 'FAIL' then fails := fails + 1; end if;
    report := report || format(E'%s  %s -> %s (expected %s)\n', verdict, p.name, outcome,
                               case when expect = 'GAP' then 'open until Phase B' else expect end);
  end loop;

  if admin_id is null then
    report := report || E'SKIP  allow-listed admin updates admin_picks (admin_users is empty)\n';
  end if;

  raise exception E'RLS TEST REPORT (phase %, % FAIL). This error is expected: it rolls back every fixture and probe.\n%',
    phase, fails, report;
end
$test$;
