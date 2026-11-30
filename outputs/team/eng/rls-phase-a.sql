-- P0-07 · PHASE A · Lock admin_picks and leaderboard; add admin allow-list.
-- Author: Jun. Run on a Supabase BRANCH first, then rerun rls-test.mjs.
-- Run rls-introspect.sql first and keep its output: this file DROPS existing
-- policies on admin_picks and leaderboard and replaces them.
-- Idempotent: safe to run twice.

begin;

-- ── Admin allow-list ──────────────────────────────────────────────────────
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  added_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- No policies on purpose: anon/authenticated can't read or write admins.
revoke all on public.admins from anon, authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Darrell: after signing in once on the site with your magic link, find your id
-- under Authentication > Users, then uncomment and run (separately is fine):
-- insert into public.admins (user_id) values ('<your-auth-user-uuid>') on conflict do nothing;

-- ── Helper: drop every existing policy on a table ─────────────────────────
do $$
declare r record;
begin
  for r in select tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in ('admin_picks','leaderboard')
  loop
    execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename);
  end loop;
end $$;

-- ── admin_picks: everyone reads, only admins write ────────────────────────
alter table public.admin_picks enable row level security;
grant select on public.admin_picks to anon, authenticated;
grant insert, update, delete on public.admin_picks to authenticated;   -- gated by policies below
revoke insert, update, delete on public.admin_picks from anon;

create policy admin_picks_read   on public.admin_picks for select to anon, authenticated using (true);
create policy admin_picks_insert on public.admin_picks for insert to authenticated with check ((select public.is_admin()));
create policy admin_picks_update on public.admin_picks for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy admin_picks_delete on public.admin_picks for delete to authenticated using ((select public.is_admin()));

-- ── leaderboard: everyone reads, nobody writes from the client ────────────
-- Updates (P0-06 sheet sync) go through the SQL editor / service role, which bypasses RLS.
alter table public.leaderboard enable row level security;
grant select on public.leaderboard to anon, authenticated;
revoke insert, update, delete, truncate on public.leaderboard from anon, authenticated;

create policy leaderboard_read on public.leaderboard for select to anon, authenticated using (true);

commit;


-- ══════════════════════════════════════════════════════════════════════════
-- PHASE A2 · profiles.email lockdown.
-- DO NOT RUN until the client build that (a) reads profiles with explicit
-- columns instead of select("*") and (b) stops writing `email` is LIVE.
-- Otherwise every profile load fails with "permission denied".
-- Check the column list below against rls-introspect.sql result #4 first:
-- any column NOT listed becomes unreadable to the app.
-- ══════════════════════════════════════════════════════════════════════════
-- begin;
-- revoke select on public.profiles from anon, authenticated;
-- grant select (user_id, name, car, year, color, nickname, tuner, note, public, updated_at)
--   on public.profiles to anon, authenticated;
-- commit;
--
-- Later (separate decision, destructive): auth.users already stores email, so the
-- column is redundant. After a backup:
--   alter table public.profiles drop column email;
