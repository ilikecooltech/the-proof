-- P0-07 · PHASE B · Ownership: every write is user_id = auth.uid().
-- Author: Jun.
-- !! SHIP ONLY TOGETHER WITH P0-03 (anonymous sign-in + legacy claim). !!
-- Before P0-03, the client writes with a localStorage UUID and no session, so
-- auth.uid() is NULL and EVERY run/build/profile/like write will be rejected.
-- Run on a Supabase BRANCH first, then rls-test.mjs --phase=B.
-- Idempotent. Drops and replaces all policies on the four tables (keep the
-- rls-introspect.sql output as your "before" record).
--
-- user_id comparisons use ::text on both sides so this works whether the
-- column is uuid or text. (select auth.uid()) is evaluated once per statement.

begin;

do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in ('runs','builds','profiles','part_likes')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- Is this user's profile public? (security definer so it isn't blocked by profiles RLS)
create or replace function public.profile_is_public(uid text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select p.public from public.profiles p where p.user_id::text = uid limit 1), false);
$$;
revoke all on function public.profile_is_public(text) from public;
grant execute on function public.profile_is_public(text) to anon, authenticated;

-- ── profiles ──────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
revoke insert, update, delete on public.profiles from anon;
grant insert, update, delete on public.profiles to authenticated;

create policy profiles_read on public.profiles for select to anon, authenticated
  using (public = true or user_id::text = (select auth.uid())::text);
create policy profiles_insert on public.profiles for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy profiles_update on public.profiles for update to authenticated
  using (user_id::text = (select auth.uid())::text)
  with check (user_id::text = (select auth.uid())::text);
create policy profiles_delete on public.profiles for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- ── builds ────────────────────────────────────────────────────────────────
alter table public.builds enable row level security;
revoke insert, update, delete on public.builds from anon;
grant select on public.builds to anon, authenticated;
grant insert, update, delete on public.builds to authenticated;

create policy builds_read on public.builds for select to anon, authenticated
  using (user_id::text = (select auth.uid())::text or public.profile_is_public(user_id::text));
create policy builds_insert on public.builds for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy builds_update on public.builds for update to authenticated
  using (user_id::text = (select auth.uid())::text)
  with check (user_id::text = (select auth.uid())::text);
create policy builds_delete on public.builds for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- ── runs ──────────────────────────────────────────────────────────────────
alter table public.runs enable row level security;
revoke insert, update, delete on public.runs from anon;
grant select on public.runs to anon, authenticated;
grant insert, update, delete on public.runs to authenticated;

create policy runs_read on public.runs for select to anon, authenticated
  using (user_id::text = (select auth.uid())::text or public.profile_is_public(user_id::text));
create policy runs_insert on public.runs for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy runs_update on public.runs for update to authenticated
  using (user_id::text = (select auth.uid())::text)
  with check (user_id::text = (select auth.uid())::text);
create policy runs_delete on public.runs for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

-- ── part_likes ────────────────────────────────────────────────────────────
alter table public.part_likes enable row level security;
revoke insert, update, delete on public.part_likes from anon;
revoke update on public.part_likes from authenticated;
grant select on public.part_likes to anon, authenticated;
grant insert, delete on public.part_likes to authenticated;

create policy part_likes_read on public.part_likes for select to anon, authenticated using (true);
create policy part_likes_insert on public.part_likes for insert to authenticated
  with check (user_id::text = (select auth.uid())::text);
create policy part_likes_delete on public.part_likes for delete to authenticated
  using (user_id::text = (select auth.uid())::text);

commit;


-- ══════════════════════════════════════════════════════════════════════════
-- ADDENDA (apply with the matching feature, not before)
-- ══════════════════════════════════════════════════════════════════════════

-- B1 · With P0-03: only email-linked (non-anonymous) users can make a profile
-- public (identity spec table). Replace profiles_insert/update with:
-- drop policy profiles_insert on public.profiles;
-- drop policy profiles_update on public.profiles;
-- create policy profiles_insert on public.profiles for insert to authenticated
--   with check (user_id::text = (select auth.uid())::text
--               and (public = false or coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false));
-- create policy profiles_update on public.profiles for update to authenticated
--   using (user_id::text = (select auth.uid())::text)
--   with check (user_id::text = (select auth.uid())::text
--               and (public = false or coalesce(((select auth.jwt())->>'is_anonymous')::boolean, false) = false));

-- B2 · With P0-04 (after its migration adds the evidence columns): clients may
-- only write claims. Verified rows are written by api/submit-run.js (service role).
-- drop policy runs_insert on public.runs;
-- drop policy runs_update on public.runs;
-- create policy runs_insert on public.runs for insert to authenticated
--   with check (user_id::text = (select auth.uid())::text
--               and coalesce(evidence_kind, 'none') in ('none','video')
--               and ocr_raw is null and image_sha256 is null);
-- create policy runs_update on public.runs for update to authenticated
--   using (user_id::text = (select auth.uid())::text)
--   with check (user_id::text = (select auth.uid())::text
--               and coalesce(evidence_kind, 'none') in ('none','video'));
-- Note: with B2, a user editing a verified run's time from the client is
-- rejected (evidence_kind would still be draggy_ocr). Editing must go through
-- the server, which downgrades to 'none' + edited_after_ocr = true.
