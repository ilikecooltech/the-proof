# P0-07: Supabase RLS and admin gating audit

Author: Jun · 2026-11-29 · Status: **SQL written, nothing run.** Darrell runs everything below; nobody on the team has touched a Supabase project.
Code references are to `fix/ocr-proxy-lockdown` (= `e402fda` + P0-01). Line numbers drift slightly from Darrell's working tree.

## TL;DR

1. **Current RLS state is unknown.** The code only tells us what the policies must at least *allow* for the app to work. Run `sql/00_introspect.sql` (read-only) first and send me the output. Everything below assumes the worst case the code permits.
2. **The app cannot have owner-only RLS today.** Every write except a signed-in profile save uses a random `localStorage` UUID (`getUserId()`, `App.jsx:66`) as `user_id`, with no auth session. So for the app to work at all, the policies on `runs`, `builds`, `part_likes` and (anonymous) `profiles` must let *anyone* write *any* `user_id`. That means anyone holding the anon key (it ships in the bundle) can currently overwrite or delete every user's build, profile, likes and runs. This only gets fixed together with P0-03 (anonymous sign-ins, so every write has an `auth.uid()`).
3. **Likely live PII leak: `profiles.email`.** `saveProfile` writes the signed-in user's email to `profiles` (`App.jsx:5520-5527`), and the community query's own comment says `profiles` is `USING(true)` (`App.jsx:5279`). If that's true, `GET /rest/v1/profiles?select=email` with the public anon key returns every signed-in user's email address. Phase A blanks it without any app change.
4. **`admin_picks` (Curator pick) and `leaderboard` must be locked now.** `?admin` in any URL opens a panel that upserts and deletes `admin_picks` with the anon key and no checks (`App.jsx:5052`, `5264-5271`). Phase A makes those writes admin-only at the database, regardless of what the UI shows.

So I've split the work into two migrations:

| Phase | File | Ships | Needs an app change first? | Closes |
|---|---|---|---|---|
| A | `sql/01_phase_a_lockdown.sql` | now | **No** | `admin_picks` + `leaderboard` writes, email leak, runs updates, RLS on everywhere |
| B | `sql/02_phase_b_owner_rls.sql` | with P0-03 | **Yes** (anonymous sign-in, `auth.uid()` on every write, explicit profile columns, legacy claim) | writing/deleting other users' rows, private profiles readable, anonymous users going public |

Rollback for A: `sql/91_rollback_phase_a.sql`. Test script for both: `sql/03_rls_tests.sql`.

**This means P0-07 AC (2) can only be fully met after P0-03.** The `admin_picks`/`leaderboard` half of AC (2) is met by Phase A. The "another user's id is rejected" half needs Phase B. The test script reports those rows as `GAP` in Phase A so nobody mistakes them for passing. Priya: please note the dependency on the backlog row.

## Table by table

Legend: "Code" = what `src/App.jsx` does today. "Must allow today" = the minimum the current app needs, which is therefore what we should assume is open.

### `runs`
- **Code:** select own by `user_id = getUserId()` (`5230`). Select *all* rows, selected columns, for community builds (`5284`). Insert with `user_id: getUserId()` (`5663-5690`, retries with `time` instead of `time_val` on error). Delete by `id` only, no owner filter (`5709`). Never updated.
- **Must allow today:** anon select all, anon insert any `user_id`, anon delete any row.
- **Risk:** anyone can delete every run (`delete ... where id > ''`-style filter via PostgREST), insert runs for any user id, and read every run including private users' runs and their notes/video URLs. Runs also carry the client-computed "proof" data packed into `note` (`packNote`), so they're forgeable (P0-04).
- **Phase A:** RLS on (with interim open policies if it was off), plus a restrictive "no API updates" policy.
- **Phase B:** read = own rows, or the owner's profile is public. Insert/delete = own rows only (`user_id = auth.uid()`). No updates. `anon` (no session) has no write grant.
- **P0-04 adds (if D3 = B):** a restrictive insert check so client inserts can only carry `evidence_kind in ('none','video')`. Verified rows come only from `api/submit-run.js` with the service role.

### `builds`
- **Code:** select own (`5332`), select all `user_id, installed_map, updated_at` for community (`5283`), upsert on `user_id` (`5359-5363`).
- **Must allow today:** anon select all, anon insert + update any row.
- **Risk:** anyone can overwrite anyone's garage. Wishlists of private users are readable.
- **Phase A:** RLS on (interim open if it was off).
- **Phase B:** read = own or public profile. Insert/update/delete own only.

### `profiles`
- **Code:** select `*` own by local id (`5327`) and by auth id (`5502`). Select public profiles' named columns for community (`5282`). Upsert on `user_id` with `authUser?.id || getUserId()` and **`email: authUser?.email`** (`5520-5527`).
- **Must allow today:** anon select (at least own + public), anon insert + update any row.
- **Risk:** email leak (above). Anyone can flip anyone's profile to public or rename them.
- **Phase A:** BEFORE INSERT/UPDATE trigger blanks `email` to `''`; existing values blanked. App keeps working unchanged (it still sends email; the database discards it). Real addresses are still in `auth.users` for signed-in users. RLS on (interim open if off).
- **Phase B:** read = `public = true` or own row. Insert/update own only, and `public = true` only for a non-anonymous (email-linked) account, as the identity spec requires. Column-level grants so `email` is not selectable at all (`select email` → permission denied). **This requires the client to stop using `select("*")` on profiles** (both call sites), otherwise those loads fail. After that, the column can be dropped in a later migration.

### `part_likes`
- **Code:** select all `variant_id, user_id` and tally client-side (`5132`). Insert / delete by `(variant_id, user_id)` with the local id (`5146`, `5188-5189`).
- **Must allow today:** anon select all, anon insert any `user_id`, anon delete any row.
- **Risk:** count inflation (insert with random ids) and deleting other people's likes. Low stakes, but it feeds "community" social proof on the parts page.
- **Phase B:** read all (counts are public, `user_id` is a pseudonymous auth id). Insert/delete own only. Later: replace the full-table read with a counts view so `user_id`s aren't listed.

### `admin_picks`
- **Code:** select all (`5260`). Upsert on `slot_id` and delete by `slot_id` from the admin panel (`5264-5271`), errors ignored. The panel is opened by any URL containing `admin` (`window.location.search.includes("admin")`, `5052`; this also matches `?utm_campaign=admin...`).
- **Must allow today:** anon select, anon insert/update/delete (if the panel works in prod at all).
- **Risk:** anyone can set or clear the "Curator pick" badge on any part. That's a public endorsement in our name, and a vendor-manipulation vector once affiliate links exist (D5).
- **Phase A:** read for everyone. Insert/update/delete only when `public.is_admin()` is true. Enforced with both permissive (admin) and restrictive (everyone else) policies, so any old "allow all" policy stops counting. Also revokes write grants from `anon`.

### `leaderboard`
- **Code:** select `*` order by `rank` (`5337`). If the table has rows, it **replaces** the hardcoded `LEADERBOARD` (P0-06 risk: the mapping drops Darrell's new `board` field). Never written by the app.
- **Must allow today:** anon select.
- **Risk:** if writes are open, anyone can rewrite the board, which is the product's credibility.
- **Phase A:** read for everyone. Restrictive deny on insert/update/delete for `anon` and `authenticated`, and write grants revoked. Darrell seeds or edits it from the SQL editor (postgres) or with the service role only.

### New: `admin_users`
- `user_id uuid primary key references auth.users`. RLS on. A signed-in user can only see whether *they* are in it. No API writes at all; Darrell adds rows in the SQL editor.
- `public.is_admin()`: `security definer`, `search_path = ''`, true only for a non-anonymous JWT whose `sub` is in `admin_users`.

## Admin gating proposal (P0-07 AC 3): proposal only, not built

**Enforcement lives in the database (Phase A).** The UI change is only so the button doesn't appear to people who can't use it.

1. Darrell signs in on theproof.build with his email once, then runs the `insert into public.admin_users ...` statement at the bottom of `01_phase_a_lockdown.sql`.
2. Client (one small commit, after Phase A is applied):
   - Replace `isAdminMode = location.search.includes("admin")` with `isAdmin` state: after `onAuthStateChange` gives a non-anonymous user, run `sb.rpc("is_admin")` and set it from the result. The `?admin` param can stay as a "show the button" hint, but it is ANDed with `isAdmin`, never sufficient alone.
   - `saveAdminPick` checks `{ error }` and shows a toast on failure. Today it fails silently.
   - The admin panel never renders for anonymous or signed-out users.
3. Why a table and not a JWT `app_metadata` claim: revoking access is instant (delete the row), while a claim lives until the token expires (up to 1 h). It also needs no dashboard user editing.
4. Interim: once Phase A is applied, the existing `?admin` panel keeps working for Darrell **if he's signed in on that browser** (supabase-js sends his session token, and `is_admin()` checks it). For anyone else, the writes are rejected by RLS.

Estimate for the client part: 0.5 day including Sofia's check.

## How Darrell runs this (branch first)

No one on the team connects to Supabase. Every step is yours.

1. **Create a branch** (Supabase dashboard → Branches, or `supabase branches create`). Branches start without prod data, which is fine because the tests make their own fixtures.
   - If branching isn't available on the plan: run on a throwaway free project restored from a schema-only dump. **Don't run 01 on prod first.**
2. On the branch, run `sql/00_introspect.sql`. Send me the output (it has no row data or PII, only policy text, column types and two counts). Also run it once on **prod**, because it's read-only and tells us what's actually exposed today.
3. On the branch, run `sql/03_rls_tests.sql` with `phase := 'A'`. This is the **baseline**: expect `FAIL` lines for admin_picks/leaderboard/email if they're open. The script always ends with an error, and that error text *is* the report. Everything it did is rolled back.
4. On the branch, run `sql/01_phase_a_lockdown.sql`, then `03_rls_tests.sql` again (`phase := 'A'`). **Pass bar:** 0 `FAIL`. `GAP` lines are expected (owner checks, Phase B). Any `ERROR`/`SKIP` line: send it to me. Usually it's a fixture needing a column the introspection will show.
5. Smoke-test the app against the branch if you can point a preview at it: load the app, log a run, like a part, save the profile. All should still work (Phase A changes no app-facing permission except admin_picks/leaderboard writes and email storage).
6. Then repeat 2–4 on **prod**. Then add yourself to `admin_users`.
7. HTTP spot-check with the public anon key (prod, after step 6). These are the AC's "with the anon key" checks at the API layer. Read the anon key from your own env; don't paste it anywhere shared.
   ```sh
   # expect [] (Phase A: blanked) or a permission error (Phase B), never an address
   curl -s "https://bqvdudylkqwpyvhshewj.supabase.co/rest/v1/profiles?select=email&email=neq.&limit=3" \
     -H "apikey: $ANON" -H "Authorization: Bearer $ANON"
   # expect HTTP 401/403 with "new row violates row-level security policy"
   curl -s -o /dev/null -w "%{http_code}\n" -X POST "https://bqvdudylkqwpyvhshewj.supabase.co/rest/v1/admin_picks" \
     -H "apikey: $ANON" -H "Authorization: Bearer $ANON" -H "Content-Type: application/json" \
     -d '{"slot_id":"__rls_probe_http__","variant_id":"x"}'
   # if that ever returns 201, delete the sentinel in the SQL editor:
   #   delete from public.admin_picks where slot_id = '__rls_probe_http__';
   ```
8. Phase B: **not before** D10 is enabled and the P0-03 build is on a preview. Same loop: branch → `02_phase_b_owner_rls.sql` → `03_rls_tests.sql` with `phase := 'B'` (pass bar: 0 FAIL, 0 GAP) → app smoke on preview → prod.

## Known limits of this audit
- I haven't seen the live policies, so "Risk" above is what the code *permits*, not what's confirmed. The introspection output turns this into fact.
- The test script simulates PostgREST by switching to the `anon`/`authenticated` roles with the same JWT claims. That's how Supabase's own RLS testing works. The curl checks in step 7 cover the HTTP layer.
- `pg_safeupdate` (blocks filterless UPDATE/DELETE over PostgREST) may or may not be enabled. It doesn't matter, because a filter like `id=neq.0` bypasses it anyway.
- Storage buckets, Edge Functions and Realtime aren't used by the code, so they're out of scope. If any exist in the project, the introspection won't show them. Tell me if any do.
