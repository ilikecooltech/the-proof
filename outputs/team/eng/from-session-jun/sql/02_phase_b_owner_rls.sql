-- P0-07 Phase B: owner-only writes on user tables. DO NOT RUN YET.
--
-- Preconditions (all of them, or the app breaks for every user):
--   1. D10: Anonymous Sign-Ins enabled, so every visitor has an auth.uid().
--   2. P0-03 client shipped: every write sends user_id = auth.uid(), and
--      profiles is read with an explicit column list (no select("*"), because
--      the email column stops being selectable below).
--   3. api/claim-legacy.js shipped (P0-03), because rows still keyed to old
--      localStorage UUIDs become read-only to their owners after this runs.
--   4. 01_phase_a_lockdown.sql already applied.
--
-- Run on a BRANCH first with 03_rls_tests.sql (set phase := 'B'), then prod.
-- user_id is compared as text so this works whether the column is text or uuid
-- (00_introspect #4 tells us which; if uuid, we can drop the casts for index use).

begin;

-- Replace every existing policy on the four user tables wholesale.
do $$
declare r record;
begin
  for r in
    select policyname, tablename from pg_policies
    where schemaname = 'public' and tablename in ('runs','builds','profiles','part_likes')
  loop
    execute format('drop policy %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

alter table public.runs       enable row level security;
alter table public.builds     enable row level security;
alter table public.profiles   enable row level security;
alter table public.part_likes enable row level security;

-- Helper: is this user's profile public?  (security definer so the runs/builds
-- read policies can see profiles.public without granting more on profiles)
create or replace function public.profile_is_public(uid text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.user_id::text = uid and p.public = true);
$$;
revoke all on function public.profile_is_public(text) from public;
grant execute on function public.profile_is_public(text) to anon, authenticated;

-- ── profiles ──────────────────────────────────────────────────────────────
create policy profiles_read on public.profiles for select to anon, authenticated
  using (public = true or user_id::text = (select auth.uid())::text);
create policy profiles_insert_own on public.profiles for insert to authenticated
  with check (
    user_id::text = (select auth.uid())::text
    -- only an email-linked account can be public (identity spec table)
    and (public is not true or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false)
  );
create policy profiles_update_own on public.profiles for update to authenticated
  using (user_id::text = (select auth.uid())::text)
  with check (
    user_id::text = (select auth.uid())::text
    and (public is not true or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false)
  );
create policy profiles_delete_own on public.profiles for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- email is never selectable over the API. Column grants replace the table grant.
-- NOTE: any column added to profiles later must be added to this list.
revoke select on public.profiles from anon, authenticated;
grant select (user_id, name, car, year, color, nickname, tuner, note, public, updated_at)
  on public.profiles to anon, authenticated;
-- If P0-02 has added profiles.handle by then, add it to the grant above.

-- ── builds ────────────────────────────────────────────────────────────────
create policy builds_read on public.builds for select to anon, authenticated
  using (user_id::text = (select auth.uid())::text or public.profile_is_public(user_id::text));
create policy builds_insert_own on public.builds for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy builds_update_own on public.builds for update to authenticated
  using (user_id::text = (select auth.uid())::text)
  with check (user_id::text = (select auth.uid())::text);
create policy builds_delete_own on public.builds for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- ── runs ──────────────────────────────────────────────────────────────────
create policy runs_read on public.runs for select to anon, authenticated
  using (user_id::text = (select auth.uid())::text or public.profile_is_public(user_id::text));
create policy runs_insert_own on public.runs for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy runs_delete_own on public.runs for delete to authenticated
  using (user_id::text = (select auth.uid())::text);
-- No update policy: runs are immutable over the API (delete + re-log instead).
-- P0-04 (if D3=B) adds: a restrictive insert check that evidence_kind is
-- 'none' / 'video' for client inserts; verified rows come only from
-- api/submit-run.js using the service role.

-- ── part_likes ────────────────────────────────────────────────────────────
create policy part_likes_read on public.part_likes for select to anon, authenticated
  using (true);  -- counts are public; user_id is a pseudonymous auth id
create policy part_likes_insert_own on public.part_likes for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy part_likes_delete_own on public.part_likes for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- anon (no session at all) can no longer write anything on these tables.
revoke insert, update, delete, truncate on public.runs, public.builds, public.profiles, public.part_likes from anon;

commit;
