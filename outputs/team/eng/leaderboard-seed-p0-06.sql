-- P0-06 step 2 · Seed the Supabase `leaderboard` table from the 10 Aug 2026 sheet
-- and add the `board` column. Written by Jun (P1-10 session), NOT run.
-- Darrell runs it, on a Supabase BRANCH first, and only if prod reads the table
-- (rls-introspect.sql query #6: leaderboard row count > 0). If the table is
-- empty, the app already falls back to the board compiled into the app
-- (src/lib/boardData.js), and this file is unnecessary.
--
-- Generated from src/lib/boardData.js at commit d88c852's data (17 rows: 13
-- with a 60-130 time, 4 quarter-mile-only with t60130 = null, rank = null).
-- Quoted literals are used for every value so they cast to whatever type the
-- prod columns are (text or numeric) without this file having to know.
--
-- The app derives rank by sorting verified times and never trusts `rank`;
-- it is kept for the Builds cross-link and the Trap Chart tooltip only.

-- ── 0. Read-only pre-checks (run these first, paste me the output) ─────────
-- 0a row count · 0b columns
select count(*) as n_rows from public.leaderboard;
select column_name, data_type, is_nullable
from information_schema.columns
where table_schema = 'public' and table_name = 'leaderboard'
order by ordinal_position;

-- ── 1. Back up, change, reseed: one transaction ───────────────────────────
begin;

create table if not exists public.leaderboard_backup_20261129 as
  select * from public.leaderboard;

alter table public.leaderboard add column if not exists board text;
alter table public.leaderboard drop constraint if exists leaderboard_board_check;
alter table public.leaderboard add constraint leaderboard_board_check
  check (board is null or board in ('overall', 'stock-low', 'stock-high'));

-- Quarter-mile-only rows carry no 60-130 time and no rank. If either column
-- is NOT NULL today, the insert below fails; these make that explicit.
alter table public.leaderboard alter column t60130 drop not null;
alter table public.leaderboard alter column rank drop not null;

delete from public.leaderboard;

insert into public.leaderboard (rank, driver, car, tuner, t60130, et, mph, turbo, fuel, trans, manifolds, sup_fuel, ic, dp, da, board) values
  ('1', 'Level Performance', 'C7.5 RS6', 'Level Performance', '4.03', '9.168', '156.6', 'G30-990a', 'VP Race', 'ZF8HP90', 'Billet', 'Port/Meth', 'W2A', 'Catless', '-90ft', 'overall'),
  ('2', 'Miguel Romero', 'B8.5 S5', 'Unknown / ET Spec', '4.1', '9.26', '153.57', 'XR5756', 'E75', 'Built', 'SRM', 'Port/NOS', 'SRM', 'Catless', '7932ft', 'overall'),
  ('3', 'FE Performance', 'D4 S8', 'C4 / Slavov', '4.33', '9.22', '153.33', 'G42', 'Pump E85', 'Built', 'Unknown', 'Port', 'SRM', 'Catless', '-141ft', 'overall'),
  ('4', 'Chris Clayton', 'C7 RS7', 'C4 / ET Spec', '4.49', null, null, 'Xona 6564', 'E65', 'Stock', 'SRM', 'Port', 'SRM', 'Catless', '-65ft', 'overall'),
  ('5', 'Skip Hickey', 'D4.5 S8', 'Load Logic / ET Spec', '4.71', '9.66', '140.57', '71mm', 'E45', 'Stock', 'Klassen', 'Meth', 'Unknown', 'Catless', '192ft', 'overall'),
  ('6', 'Adam Emm', 'D4 A8L', 'C4 / ET Spec', '4.8', null, null, 'G45-1500', 'Pump E85', 'Stock', 'Unknown', 'Port', 'Unknown', 'Catless', '1990ft', 'overall'),
  ('7', 'Daniel Trombley', 'C7.5 RS7P', 'C4 / Slavov', '4.91', null, null, 'XR5756', 'Pump E85', 'Stock', 'SRM', 'Port', 'SRM', 'Catless', '-514ft', 'overall'),
  ('8', 'Neil Otis', 'D4.5 A8L', 'Self Tuned', '4.96', '9.73', '145.34', 'XRC5357S', 'E78', 'Stock', 'FRA', 'Port', 'Sean East', 'Catless', '-95ft', 'overall'),
  ('9', 'Matt Jones', 'C7.5 RS7', 'C4', '4.97', null, null, 'XR5756', 'E77', 'Stock', 'SRM', 'Port', 'SRM', 'Catless', '567ft', 'overall'),
  ('10', 'Marcus J. Maroney', 'C7.5 RS7', 'Kyle / Unknown', '5.04', '9.67', '143.9', 'TS1', 'E38', 'Stock', 'SRM', 'Meth', 'SRM', 'Catless', '-2539ft', 'overall'),
  ('11', 'Nisse Jarnet', 'B8 S5', 'DS1 Stg 2 / Self', '6.38', '10.16', '137.45', 'Stock', 'E30', 'Stock', 'Stock', 'DI', 'W2A', 'Catless', '-829ft', 'stock-low'),
  ('12', 'Michael Calin', 'D4.5 A8', 'DS1 Stg 4X / Leistune', '8.02', null, null, 'Stock', 'Pump E85', 'Stock', 'Stock', 'DI', 'Stock', 'Stock', '-473ft', 'stock-high'),
  ('13', 'Fdot', 'D4 A8', 'DS1 Stg 2 / Jackal', '8.22', '10.81', '126.45', 'Stock', 'E25', 'Stock', 'Stock', 'DI', 'Stock', 'Stock', '579ft', 'stock-high'),
  (null, 'Rohin Menon', 'C7 RS7', 'C4 / ET Spec', null, '9.54', '147.52', 'G40-1150', 'Pump E85', 'Built', 'Unknown', 'Port', 'Sean East', 'Catless', '1683ft', 'overall'),
  (null, 'Sreeram Kasaraneni', 'C7.5 RS7', 'C4 / Slavov', null, '9.67', '146.52', 'XR5757S', 'E76', 'Stock', 'SRM', 'Port', 'SRM', 'Catless', '1158ft', 'overall'),
  (null, 'Andres Cao', 'B8.5 A5', 'Slavov', null, '9.76', '142.38', 'FE Stg 2', 'Pump E85', 'Stock', 'Unknown', 'Port', 'W2A', 'Catless', '1218ft', 'overall'),
  (null, 'David Arendt', 'C7.5 RS7', 'Kyle', null, '9.86', '142.52', 'CTS Stg 1', 'E40', 'Stock', 'Stock', 'Meth', 'W2A', 'Catless', '-37ft', 'overall');

-- Expect: overall 14 (10 with a time), stock-high 2 (2), stock-low 1 (1). 17 rows, 13 timed.
select board, count(*) as n, count(t60130) as with_60130 from public.leaderboard group by board order by board;

-- Run everything above in one go, read the counts, THEN run exactly one of:
--   commit;      counts match
--   rollback;    anything looks wrong (nothing has changed)
-- On a Supabase branch first. If your client autocommits each statement, the
-- backup table is your undo (section 2).

-- ── 2. Undo after commit (only if needed) ─────────────────────────────────
-- The backup was taken BEFORE `board` existed, so name its columns rather
-- than `select *` (add any extra prod columns, e.g. id, from query 0b):
-- begin;
-- delete from public.leaderboard;
-- insert into public.leaderboard (rank, driver, car, tuner, t60130, et, mph, turbo, fuel, trans, manifolds, sup_fuel, ic, dp, da)
--   select rank, driver, car, tuner, t60130, et, mph, turbo, fuel, trans, manifolds, sup_fuel, ic, dp, da
--   from public.leaderboard_backup_20261129;
-- commit;
--
-- After seeding: re-run `npm run calibrate -- <export.json>` against a JSON
-- export of the table; the committed calibration must still match.
