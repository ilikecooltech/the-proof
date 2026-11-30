# P0-07: Supabase RLS and admin gating audit

Author: Jun · 2026-11-29 · Status: **Ready for Darrell to run on a Supabase branch.** Nothing here has been run against any project.

Files (all in `outputs/team/eng/`):
- `rls-audit.md`: this document
- `rls-introspect.sql`: read-only. Run it first, on the branch and on prod, and send me the output. It shows the **actual** current RLS state, policies, grants and columns.
- `rls-phase-a.sql`: safe to apply now (A1 has no client dependency; A2 needs one small client change first)
- `rls-phase-b.sql`: ownership policies. **Only ship this together with P0-03** (identity), or it breaks every write.
- `rls-test.mjs`: the test script (Node, uses the repo's `@supabase/supabase-js`)

## 0. What I can and can't know from the code

Nobody on the team has dashboard access, so the "current policy" column below is **inferred from client behaviour and one code comment** (`src/App.jsx`, `loadCommunityBuilds`: *"profiles + builds are USING(true) RLS, all rows readable"*). The introspection script replaces these guesses with facts. Treat every "current" cell as unverified until it has run.

Facts from the code (committed `e402fda`):
- The client uses only the **anon key** (`VITE_SUPABASE_ANON_KEY`). No service-role key ships to the browser. Good.
- Every write except the profile save sets `user_id` from `getUserId()`, which is a random UUID in `localStorage`. **There is usually no Supabase session**, so `auth.uid()` is `NULL` for most writes. That's the root problem: RLS has no trustworthy identity to check until P0-03 lands.
- `profiles` rows include `email` (`saveProfile` writes `email: authUser?.email`), and three reads use `select("*")` on `profiles`.
- `?admin` anywhere in the query string (`window.location.search.includes("admin")`) shows the Admin button. The panel then upserts/deletes `admin_picks` directly with the anon key.

## 1. Table by table

| Table | Client access today | Current policy (inferred) | Risk | Proposed policy |
|---|---|---|---|---|
| `admin_picks` | select all; upsert/delete from the `?admin` panel | Writes must be open to anon, or the admin panel wouldn't work | **High.** Anyone can change or delete the "Curator pick" badges every user sees. | select: everyone. insert/update/delete: only `public.is_admin()` (allow-list table). **Phase A1.** |
| `leaderboard` | select all, ordered by rank | Unknown; possibly open writes | **High.** If it's writable, anyone can rewrite the board, and prod reads this table **before** the hardcoded constant. | select: everyone. No insert/update/delete for `anon`/`authenticated` (service role / SQL editor only). **Phase A1.** |
| `profiles` | select own (`*`); select all public (explicit columns); upsert own | `USING (true)` read; writes probably open | **High (privacy).** `select email from profiles` with the anon key probably returns every signed-in user's email. Anyone can also overwrite anyone's name, car or `public` flag. | Read: public rows (`public = true`) **or** the user's own row. Column grants exclude `email` for `anon`/`authenticated` (**Phase A2**). Writes: own row only (**Phase B**). Longer term: drop `profiles.email`, since `auth.users` already holds it. |
| `builds` | select own; select all (community); upsert own | `USING (true)` read; writes probably open | **Medium.** Anyone can overwrite anyone's garage. | Read: own row, or the owner's profile is public. Writes: own row only. **Phase B.** |
| `runs` | select own; select all (community); insert; delete by `id` | Read all; writes probably open | **High (integrity).** Anyone can insert runs for anyone, and delete anyone's run by id. After P0-04 they could also mint "verified" runs. | Read: own, or the owner's profile is public. Insert/update/delete: own only. After P0-04, clients can't set `evidence_kind` to anything other than `none`/`video`, and can't write `ocr_raw`, `image_sha256` or `edited_after_ocr`. Only `api/submit-run.js` can, using the service role. **Phase B + P0-04 addendum.** |
| `part_likes` | select all (`variant_id,user_id`); insert; delete own; upsert (ignore duplicates) | Read all; writes probably open | **Low–medium.** Like-count stuffing; deleting other people's likes. | select: everyone (needed for counts). insert/delete: own only. No update. **Phase B.** Optional later: expose only an aggregate view, so individual `user_id`s aren't listed. |
| `admins` *(new)* | none | n/a | n/a | RLS on, **no policies**, so clients can't read or write it. Read only through the `security definer` function `public.is_admin()`. |

## 2. Why two phases

**Phase B (ownership: `user_id = auth.uid()`) can't ship before P0-03.** Today most writes happen with no session, so `auth.uid()` is NULL and every insert/upsert would fail with 42501. Existing rows are also keyed to localStorage UUIDs that aren't auth users, so owners would stop seeing their own private data. Phase B must ship in the same release as:
1. the client calling `signInAnonymously()` and writing `user_id = session.user.id` (P0-03), with D10 enabled first, and
2. `api/claim-legacy.js` (service role), which reassigns legacy rows.

**Phase A doesn't depend on identity**, and it closes the two worst holes now:
- **A1:** `admin_picks`, `leaderboard`, plus the new `admins` table and `is_admin()`. Reads need no client change. Admin writes work once Darrell's account is in `admins` **and** he's signed in (magic link) when he uses the panel. Until the client gating change ships, the panel will silently fail to save for everyone else, which is the desired outcome.
- **A2:** lock down the `profiles.email` column. **This needs a client change first.** The three `select("*")` reads on `profiles` must list explicit columns, and `saveProfile` should stop writing `email`. Otherwise owners get "permission denied" on load. I'll ship that client change as its own commit on a branch. Apply A2 only after that build is live.

Order: introspect → A1 (branch, test, prod) → client change → A2 (branch, test, prod) → P0-03 build + Phase B together (branch, test, prod).

## 3. Admin gating (AC 3)

Today `?admin` in any URL shows the panel. Proposed fix:
1. **The server enforces it (the part that matters).** Writes to `admin_picks` require `public.is_admin()`, which checks `auth.uid()` against `public.admins`. Darrell adds his own auth user id once, in the SQL editor. The line is in `rls-phase-a.sql`, commented out.
2. **The client hides it (UX only).** Show the Admin button only when `authUser` is set **and** `sb.rpc('is_admin')` returns `true`. `?admin` can stay as an optional trigger, but it no longer grants anything. This is a small `App.jsx` change near the `isAdminMode` line. I'll make it on a branch after D9 is settled, because it's in the same file as Darrell's uncommitted diff (the regions don't overlap).
3. Hiding the button isn't the control. A determined user can still call the REST API directly, which is why step 1 is the real fix.

## 4. Gotchas I designed around

- **RLS denial looks different per verb.** A denied INSERT returns error `42501`. A denied UPDATE/DELETE **silently affects 0 rows, with no error**. So the test script checks update/delete by re-reading the row with the service-role client (branch mode), not by looking for an error.
- **Upserts need several policies.** `builds`/`profiles` use `upsert(onConflict: user_id)`, which is `INSERT ... ON CONFLICT DO UPDATE`. For the owner, that needs the INSERT, UPDATE **and** SELECT policies to pass. `part_likes` uses `ignoreDuplicates` (`DO NOTHING`), which needs INSERT only.
- **Column privileges.** Postgres can't revoke one column while a table-level SELECT grant exists. A2 revokes the table-level SELECT and re-grants a column list. The list in the SQL matches the columns the client uses. **Check it against the introspection output**, because any column that isn't listed becomes unreadable.
- **The `user_id` type is unknown** (uuid or text). The policies compare `user_id::text = (select auth.uid())::text`, so they work either way. The cast cost is fine at our table sizes. Wrapping `auth.uid()` in `(select ...)` makes Postgres evaluate it once per statement.
- **Anonymous Sign-Ins (D10)** produce users with role `authenticated` and the JWT claim `is_anonymous = true`. Phase B treats them as owners of their own rows, which is what the identity spec wants. The spec rule "public profile and ranking need an email-linked account" is enforced by a `profiles` check (addendum at the bottom of `rls-phase-b.sql`) and in `api/submit-run.js`, not in the base ownership policies.
- **The service role bypasses RLS.** `api/submit-run.js` and `api/claim-legacy.js` will use it, server-side only. The key goes in Vercel env, never the client. Adding it is Darrell's dashboard step once those functions exist.

## 5. How Darrell runs it (branch first)

1. Create a Supabase **branch** (or a throwaway project restored from a prod schema dump). Note its URL, anon key and service-role key. **Don't paste these into chat or into any file in the repo.**
2. In the branch SQL editor, run `rls-introspect.sql` and save the output. Do the same on **prod** (it's read-only), and send me both outputs so I can confirm the column lists.
3. On the branch, run `rls-phase-a.sql`. A2 is in its own clearly marked block. Skip it until the client change is live.
4. From the repo root (so `@supabase/supabase-js` resolves), in Git Bash:
   ```
   SUPABASE_URL=https://<branch-ref>.supabase.co \
   SUPABASE_ANON_KEY=<branch anon key> \
   SUPABASE_SERVICE_ROLE_KEY=<branch service key> \
   node outputs/team/eng/rls-test.mjs --phase=A
   ```
   Every **[A1]** test (and **[A2]** if applied) should PASS. **[B]** tests report `EXPECTED-FAIL (phase B not applied)` until Phase B. Add `--skip-a2` if A2 isn't applied yet.
5. When P0-03 is ready, apply `rls-phase-b.sql` on the branch and rerun with `--phase=B`. Everything should PASS.
6. Prod: apply the same SQL in the same order, then run the **non-destructive** probe:
   ```
   SUPABASE_URL=https://bqvdudylkqwpyvhshewj.supabase.co \
   SUPABASE_ANON_KEY=<prod anon key> \
   node outputs/team/eng/rls-test.mjs --prod --phase=A
   ```
   Prod mode refuses a service-role key and creates no users. It only attempts anon writes that *should* be rejected, using sentinel ids (`__rls_probe__`). If any of those writes unexpectedly succeeds, it prints exactly which row to delete.

Guard rails: the script refuses to run against the prod URL without `--prod`, and refuses `--prod` if a service-role key is set in the environment.

## 6. Residual risks (also in `notes.md`)

- `part_likes` exposes which (anonymous) user liked what. That's low sensitivity, but switch to an aggregate view if it matters.
- Until Phase B, all ownership holes remain: anyone can overwrite or delete any run, build or profile. Phase A doesn't fix that; only P0-03 + Phase B does. **Board integrity for user runs (P0-04, D3-B) is impossible before Phase B.**
- `leaderboard` will only be writable through the SQL editor or the service role. The P0-06 seed SQL must be run that way, which is the intent.
- Prod-mode probes can only test INSERT rejection. UPDATE/DELETE rejection is proven on the branch, where the service role can confirm rows weren't changed. Prod relies on the same SQL having been applied.
