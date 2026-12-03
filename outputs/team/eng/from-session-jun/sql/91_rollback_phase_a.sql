-- Rollback for 01_phase_a_lockdown.sql. Only if Phase A breaks something.
-- It removes the new policies/trigger/grants. It does NOT restore blanked
-- profile emails (they were a leak; auth.users still holds the real addresses)
-- and it does NOT turn RLS back off on tables 01 enabled (the interim open
-- policies already reproduce the old behaviour).

begin;

drop policy if exists admin_picks_read_all       on public.admin_picks;
drop policy if exists admin_picks_admin_insert   on public.admin_picks;
drop policy if exists admin_picks_admin_update   on public.admin_picks;
drop policy if exists admin_picks_admin_delete   on public.admin_picks;
drop policy if exists admin_picks_only_admin_ins on public.admin_picks;
drop policy if exists admin_picks_only_admin_upd on public.admin_picks;
drop policy if exists admin_picks_only_admin_del on public.admin_picks;

drop policy if exists leaderboard_read_all  on public.leaderboard;
drop policy if exists leaderboard_no_insert on public.leaderboard;
drop policy if exists leaderboard_no_update on public.leaderboard;
drop policy if exists leaderboard_no_delete on public.leaderboard;

drop policy if exists runs_no_update on public.runs;

drop trigger if exists profiles_drop_email on public.profiles;
drop function if exists public.profiles_drop_email();

-- Re-grant the Supabase defaults that 01 revoked.
grant insert, update, delete, truncate on public.leaderboard to anon, authenticated;
grant insert, update, delete, truncate on public.admin_picks to anon;

-- Phase A never dropped the policies that existed before it, so those are back
-- in force now. BUT if 00_introspect showed RLS was OFF on admin_picks or
-- leaderboard before Phase A, those tables now have RLS on and no policies,
-- which blocks ALL access (including reads). In that case only, uncomment:
-- create policy rollback_open_admin_picks on public.admin_picks for all to anon, authenticated using (true) with check (true);
-- create policy rollback_open_leaderboard on public.leaderboard for all to anon, authenticated using (true) with check (true);

-- admin_users and is_admin() are harmless to keep; drop only if wanted:
-- drop function if exists public.is_admin();
-- drop table if exists public.admin_users;

commit;
