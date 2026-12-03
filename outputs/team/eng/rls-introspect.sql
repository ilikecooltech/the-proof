-- P0-07 · READ-ONLY introspection. Safe on prod: SELECTs only, no writes.
-- Run in the Supabase SQL editor and send Jun the six result sets.
-- No row data is read: only schema, policy metadata and row counts.

-- 1. Is RLS on for each table?
select c.relname as table, c.relrowsecurity as rls_enabled, c.relforcerowsecurity as rls_forced
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('runs','builds','profiles','part_likes','admin_picks','leaderboard','admins')
order by 1;

-- 2. Every existing policy on those tables
select tablename, policyname, cmd, roles, permissive, qual as using_expr, with_check
from pg_policies
where schemaname = 'public'
  and tablename in ('runs','builds','profiles','part_likes','admin_picks','leaderboard','admins')
order by tablename, cmd, policyname;

-- 3. Table-level grants for the client roles
select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and grantee in ('anon','authenticated')
  and table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard','admins')
group by 1,2 order by 1,2;

-- 4. Columns and types (needed for the A2 column grant list and the user_id type)
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard','admins')
order by table_name, ordinal_position;

-- 5. Unique constraints (upserts depend on them: builds/profiles on user_id,
--    part_likes on (variant_id,user_id), admin_picks on slot_id)
select tc.table_name, tc.constraint_type, string_agg(kcu.column_name, ',' order by kcu.ordinal_position) as cols
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
where tc.table_schema = 'public'
  and tc.constraint_type in ('PRIMARY KEY','UNIQUE')
  and tc.table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
group by tc.table_name, tc.constraint_name, tc.constraint_type
order by 1;

-- 6. Row counts only (no row data). Answers P0-06 "does prod read the table or
--    the constant?" (leaderboard > 0 means the table wins) and sizes the P0-03
--    legacy claim (how many distinct legacy owners exist).
select 'leaderboard' as t, count(*) as n_rows, null::bigint as n_owners from public.leaderboard
union all select 'admin_picks', count(*), null from public.admin_picks
union all select 'profiles',   count(*), count(distinct user_id) from public.profiles
union all select 'builds',     count(*), count(distinct user_id) from public.builds
union all select 'runs',       count(*), count(distinct user_id) from public.runs
union all select 'part_likes', count(*), count(distinct user_id) from public.part_likes
union all select 'auth.users', count(*), null from auth.users;
