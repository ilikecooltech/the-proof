# Spec: Account identity and data ownership (P0-03)

Owner: Priya · Builder: Jun · Tester: Sofia · Status: **Spec'd. One dashboard setting needed from Darrell (Anonymous Sign-Ins), see D10.**

## Problem
Two identities are mixed:
- `getUserId()` (`src/App.jsx:66`) is a random UUID in `localStorage`. **Runs, builds and the initial profile load** use it (`App.jsx:5262`, `5360`, `5363`, `5395`, `5699`), and so does `posthog.identify` (`5255`).
- Magic-link sign-in (`App.jsx:5548`) creates a Supabase auth user. **Profile save** uses `authUser?.id || getUserId()` (`5556`), and the auth listener reloads the profile by auth id (`5538`).

Consequences, all user-visible:
1. A cleared browser or a new phone loses the whole garage and every run, even after signing in.
2. Signed-in users write their profile under the auth id but load it on reload by the local id, so the profile can appear blank.
3. Every row's `user_id` is client-chosen, so RLS can't use `auth.uid()` and anyone with the anon key can write as anyone (P0-07).
4. A board rank (verification spec) needs a stable owner, and so does a share handle (share-links spec).

## Users
- **First-time visitor:** should be able to set up a car and plan a build **without** an email (current activation flow; keep it).
- **Returning owner:** expects their garage on any device after signing in.

## Behaviour

### One id: `auth.uid()`, always
- **Recommended:** enable **Supabase Anonymous Sign-Ins**. On first load with no session, call `signInAnonymously()`. Every write uses `auth.uid()`. "Sign in" then becomes **linking an email** to the existing anonymous user (`updateUser({ email })` + magic-link confirm), so no data moves. Jun: confirm against current supabase-js docs and our version (`^2.108.1`) before building, and note it in `eng/notes.md`.
- `getUserId()` is retired as an identity. Keep reading the localStorage key **only** for the one-time claim below.
- PostHog: `identify(auth.uid())`. When an anonymous user links an email, call `alias`/`identify` so pre- and post-sign-in events join. Never send the email to PostHog.

### One-time claim of legacy data
Existing users have rows keyed to the localStorage UUID.
- On first load after this ships, if `localStorage['proof-user-id']` exists **and** that id owns any `runs`/`builds`/`profiles` rows, call a server function `api/claim-legacy.js` (service role) with `{legacy_id}`. It reassigns those rows to the caller's `auth.uid()`.
- Guard rails: claim only if no other auth user has already claimed this legacy id (record in a `legacy_claims` table). After success, set `localStorage['proof-legacy-claimed']=1` and stop calling.
- Conflict (the auth user already has a `builds` row): keep the row with the newer `updated_at`, and union the runs. Don't delete anything, just reassign.
- Accepted risk: possession of the random UUID is the only proof of ownership. That's acceptable because it's unguessable and lives only on that device.

### What needs an email-linked (non-anonymous) account
| Action | Anonymous | Email-linked |
|---|---|---|
| Vehicle setup, parts, planner, likes | ✓ | ✓ |
| Log runs (incl. Draggy import) | ✓ (saved, shown in My Runs) | ✓ |
| Make profile public, claim a handle, copy share link | prompt to sign in | ✓ |
| Appear ranked on the board | no (pinned "would place #N" row only) | ✓ if verified |

- Persistent, dismissible nudge in Times/Profile once the user has ≥1 run: "Sign in to keep your build on any device." Fires `sign_in_requested` on submit. Reuse the existing `activation_nudge_dismissed` pattern for dismiss.

### Sign-out and deletion
- Sign-out clears the session. The app then starts a **new** anonymous user (empty garage) and says so: "Signed out. Your build is saved to your account."
- "Delete my account and data": P1, via the privacy-policy contact (P0-09). Not self-serve in v1.

### RLS (handed to P0-07)
For `runs`, `builds`, `part_likes` and `profiles`: `insert/update/delete` only where `user_id = auth.uid()`. `profiles` public read is limited to public rows and non-sensitive columns (no `email`).

## Edge cases
1. Anonymous user opens a magic link on a **different** device: the email links to the anonymous user that requested it. The second device signs into that user, and its own anonymous data goes through the claim path (union rule).
2. Email already belongs to an existing account: sign in to that account and run the claim path for the current anonymous user's rows (union). Never silently drop the anonymous rows.
3. Anonymous sign-in fails (offline / rate-limited): the app stays usable read-only, with a banner. Writes are disabled with an explanation, not lost silently.
4. Private-mode browsers that wipe storage: same as a new device. The nudge explains why to sign in.
5. Legacy id owns rows but the claim call fails: retry on next load. Never mark as claimed until the server confirms.
6. Run inserted while the session is refreshing: queue and retry once, then show an error toast (`role="alert"`).

## Acceptance criteria
- [ ] Fresh browser: set up a car, log a run, reload → both are still there (anonymous user).
- [ ] Same browser: link an email, open the magic link → signed in, same car and runs, nothing duplicated.
- [ ] Second browser: sign in with that email → same car, runs and profile.
- [ ] Clear site data in browser 1, sign in again → everything is back.
- [ ] Legacy fixture (rows under an old localStorage UUID) is reassigned to the auth user on first load. A second device presenting the same legacy id gets nothing.
- [ ] Profile shows the same values after reload whether signed in or anonymous (fixes the 5363/5556 split).
- [ ] With the anon key, writing a `runs` row whose `user_id` ≠ `auth.uid()` is rejected (P0-07 script).
- [ ] PostHog events before and after linking an email belong to one person. No email appears in any event property.
- [ ] Sofia runs all of the above on a Supabase branch/preview, never prod.

## Metrics
`sign_in_requested` → `signed_in` (target ≥ 60% completion of requested links), `anon_data_claimed {runs, has_build}`, and the share of users with ≥1 run who link an email within 7 days.

## Dependencies
- Darrell: enable Anonymous Sign-Ins in Supabase Auth settings (D10). Optional: add a CAPTCHA to anonymous sign-in if abuse appears (Supabase supports this. Darrell's setting, not ours to configure).
- Must ship **before** share handles (P0-02) and board ranking (P0-04), because both key on `auth.uid()`.
