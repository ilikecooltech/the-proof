-- P0-07 step 0: READ-ONLY introspection. Safe on any project (branch or prod).
-- Run in the Supabase SQL editor and paste every result set back to Jun.
-- Nothing here writes, and nothing here returns row data or user PII.

-- 1. Is RLS on, and is it forced, for each app table?
select c.relname as table_name,
       c.relrowsecurity as rls_enabled,
       c.relforcerowsecurity as rls_forced
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
order by 1;

-- 2. Every existing policy on those tables.
select tablename, policyname, cmd, roles, permissive,
       qual        as using_expr,
       with_check  as check_expr
from pg_policies
where schemaname = 'public'
  and tablename in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
order by tablename, cmd, policyname;

-- 3. Table-level grants to the API roles (Supabase default is ALL for both).
select table_name, grantee, string_agg(privilege_type, ',' order by privilege_type) as privileges
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
  and grantee in ('anon','authenticated')
group by 1,2
order by 1,2;

-- 4. Column names, types, nullability and defaults (needed to finalise the
--    fixtures in 03_rls_tests.sql and to confirm user_id is text vs uuid).
select table_name, column_name, data_type, is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
order by table_name, ordinal_position;

-- 5. Unique constraints / PKs (the app relies on onConflict user_id, slot_id,
--    and (variant_id,user_id)).
select tc.table_name, tc.constraint_type, tc.constraint_name,
       string_agg(kcu.column_name, ',' order by kcu.ordinal_position) as columns
from information_schema.table_constraints tc
join information_schema.key_column_usage kcu
  on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
where tc.table_schema = 'public'
  and tc.table_name in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
  and tc.constraint_type in ('PRIMARY KEY','UNIQUE')
group by 1,2,3
order by 1,2;

-- 6. Triggers already on these tables (so 01 doesn't collide with anything).
select event_object_table as table_name, trigger_name, action_timing, event_manipulation
from information_schema.triggers
where event_object_schema = 'public'
  and event_object_table in ('runs','builds','profiles','part_likes','admin_picks','leaderboard')
order by 1,2;

-- 7. Counts only (no row data): how many profiles hold an email string that
--    the anon key may currently be able to read.
select count(*) filter (where coalesce(email,'') <> '') as profiles_with_email,
       count(*) as profiles_total
from public.profiles;
