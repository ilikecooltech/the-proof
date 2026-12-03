-- Run in ONE go in the SQL editor of project bqvdudylkqwpyvhshewj (check the URL).
-- Section 1 of leaderboard-seed-p0-06.sql with commit; added. Undo: section 2 of that file.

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

commit;

-- Expect after commit: overall 14 (10), stock-high 2 (2), stock-low 1 (1).
select board, count(*) as n, count(t60130) as with_60130 from public.leaderboard group by board order by board;
