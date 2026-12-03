-- P0-07 Phase A: lock the privileged tables and stop the email leak.
-- Safe to ship BEFORE any app change. Run on a Supabase BRANCH first, run
-- 03_rls_tests.sql there, then repeat both on prod.
--
-- What it does (and does not) do:
--   * admin_picks: anyone can read; only allow-listed admins (admin_users) can write.
--   * leaderboard: anyone can read; no API writes at all (SQL editor / service role only).
--   * profiles.email: blanked ('') on every write by a trigger, and existing values cleared.
--     The app still sends email; it is simply never stored. auth.users keeps the
--     real address for signed-in users, so nothing is lost.
--   * runs: UPDATE via the API is blocked (the app never updates runs).
--   * runs / builds / profiles / part_likes: if RLS is currently OFF on one of
--     them, it is turned on WITH an interim open policy that reproduces today's
--     behaviour exactly, so the app keeps working. If RLS is already on, the
--     existing policies are left alone. Owner-only rules need auth.uid() on
--     every write, which needs P0-03 (anonymous sign-ins), so they are Phase B
--     (02_phase_b_owner_rls.sql).
--
-- Idempotent: safe to run twice. Rollback: 91_rollback_phase_a.sql.
-- Uses RESTRICTIVE policies for the "deny" rules, so they hold no matter what
-- permissive policies already exist (we don't know their names; see 00_introspect).

begin;

-- ── Admin allow-list ──────────────────────────────────────────────────────
create table if not exists public.admin_users (
  user_id   uuid primary key references auth.users(id) on delete cascade,
  note      text,
  added_at  timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from anon;
revoke insert, update, delete on public.admin_users from authenticated;
grant select on public.admin_users to authenticated;
drop policy if exists admin_users_read_own on public.admin_users;
create policy admin_users_read_own on public.admin_users
  for select to authenticated
  using (user_id = (select auth.uid()));

-- True only for a signed-in, non-anonymous user listed in admin_users.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
     and exists (select 1 from public.admin_users a where a.user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ── admin_picks: read for all, write for admins only ──────────────────────
alter table public.admin_picks enable row level security;

drop policy if exists admin_picks_read_all       on public.admin_picks;
drop policy if exists admin_picks_admin_insert   on public.admin_picks;
drop policy if exists admin_picks_admin_update   on public.admin_picks;
drop policy if exists admin_picks_admin_delete   on public.admin_picks;
drop policy if exists admin_picks_only_admin_ins on public.admin_picks;
drop policy if exists admin_picks_only_admin_upd on public.admin_picks;
drop policy if exists admin_picks_only_admin_del on public.admin_picks;

create policy admin_picks_read_all on public.admin_picks
  for select to anon, authenticated using (true);

-- permissive: lets admins in
create policy admin_picks_admin_insert on public.admin_picks
  for insert to authenticated with check ((select public.is_admin()));
create policy admin_picks_admin_update on public.admin_picks
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_picks_admin_delete on public.admin_picks
  for delete to authenticated using ((select public.is_admin()));

-- restrictive: keeps everyone else out even if an old "allow all" policy exists
create policy admin_picks_only_admin_ins on public.admin_picks as restrictive
  for insert to anon, authenticated with check ((select public.is_admin()));
create policy admin_picks_only_admin_upd on public.admin_picks as restrictive
  for update to anon, authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_picks_only_admin_del on public.admin_picks as restrictive
  for delete to anon, authenticated using ((select public.is_admin()));

-- ── leaderboard: read-only over the API ───────────────────────────────────
alter table public.leaderboard enable row level security;

drop policy if exists leaderboard_read_all  on public.leaderboard;
drop policy if exists leaderboard_no_insert on public.leaderboard;
drop policy if exists leaderboard_no_update on public.leaderboard;
drop policy if exists leaderboard_no_delete on public.leaderboard;

create policy leaderboard_read_all on public.leaderboard
  for select to anon, authenticated using (true);
create policy leaderboard_no_insert on public.leaderboard as restrictive
  for insert to anon, authenticated with check (false);
create policy leaderboard_no_update on public.leaderboard as restrictive
  for update to anon, authenticated using (false);
create policy leaderboard_no_delete on public.leaderboard as restrictive
  for delete to anon, authenticated using (false);
-- Belt and braces: the API roles don't need write grants on this table.
revoke insert, update, delete, truncate on public.leaderboard from anon, authenticated;
revoke insert, update, delete, truncate on public.admin_picks from anon;

-- ── profiles.email: never stored ──────────────────────────────────────────
create or replace function public.profiles_drop_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.email := '';  -- '' rather than null in case the column is NOT NULL
  return new;
end;
$$;
drop trigger if exists profiles_drop_email on public.profiles;
create trigger profiles_drop_email
  before insert or update on public.profiles
  for each row execute function public.profiles_drop_email();
update public.profiles set email = '' where coalesce(email, '') <> '';

-- ── runs: no API updates (the app only inserts and deletes) ───────────────
drop policy if exists runs_no_update on public.runs;
-- Only add the deny if RLS is (or is about to be) on; see the block below.

-- ── Turn RLS on where it is off, preserving today's behaviour ─────────────
do $$
declare
  t text;
  is_on boolean;
begin
  foreach t in array array['runs','builds','profiles','part_likes'] loop
    select c.relrowsecurity into is_on
    from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relname = t;

    if not is_on then
      raise notice 'RLS was OFF on %; enabling with interim open policies (Phase B replaces them)', t;
      execute format('create policy %I on public.%I for select to anon, authenticated using (true)', 'interim_open_select_'||t, t);
      execute format('create policy %I on public.%I for insert to anon, authenticated with check (true)', 'interim_open_insert_'||t, t);
      execute format('create policy %I on public.%I for update to anon, authenticated using (true) with check (true)', 'interim_open_update_'||t, t);
      execute format('create policy %I on public.%I for delete to anon, authenticated using (true)', 'interim_open_delete_'||t, t);
      execute format('alter table public.%I enable row level security', t);
    else
      raise notice 'RLS already ON on %; existing policies left unchanged', t;
    end if;
  end loop;
end $$;

create policy runs_no_update on public.runs as restrictive
  for update to anon, authenticated using (false);

commit;

-- After this runs, add yourself as the only admin (sign in on the site once
-- with your email first, so the auth user exists). Replace the address:
--
--   insert into public.admin_users (user_id, note)
--   select id, 'Darrell' from auth.users where email = 'YOUR-EMAIL-HERE'
--   on conflict do nothing;
--
-- Until the client gating ships, the existing ?admin panel keeps working for
-- you as long as you are signed in on that browser (supabase-js sends your
-- session token, and is_admin() checks it). For everyone else it fails.
