# Engineering notes (Jun)

Running log of technical decisions, risks, debt and estimates. Newest session first.

---

## Session 1 · 2026-11-29

### P0-01 OCR proxy lockdown: built, status **Verify** (Sofia)
Branch `fix/ocr-proxy-lockdown`, commit `f0a1129` (off `e402fda`; Darrell's uncommitted App.jsx diff is not included). Not pushed.

**Contract** (`api/parse-draggy.js`)
- Request: `POST`, `Content-Type: application/json`, body exactly `{ image: "<plain base64, no data: prefix>", mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif" }`.
- Any other key (`model`, `max_tokens`, `messages`, `system`, ...) → **400**. I chose to reject rather than silently ignore: it satisfies both AC (1) and AC (2), and it makes a probe visible in logs.
- The bytes must start with the magic number for the declared type. So base64-encoded text ("text-only payload") → **400** before any model call.
- Decoded image > 4 MB → **400**. In practice Vercel's 4.5 MB request-body limit bites first (4 MB of image is ~5.3 MB of base64), so the effective ceiling is ~3.3 MB. The client compresses to ≤1200 px JPEG (~100–300 KB), so real users never get near it.
- Server builds the request: model `claude-sonnet-4-5`, `max_tokens: 1000`, prompt held server-side, 25 s upstream timeout (under `maxDuration: 30`).
- Response: `200 { fields: { type, time, mph, et8th, et, trap, da, date, fuel, surface, note, splits } }`. Whitelisted keys only, numbers unit-stripped, `type`/`surface` must match the known lists, `date` must be `YYYY-MM-DD`, `note` ≤ 500 chars, `splits` only the 7 known keys. Errors: 405, 400, 429 (+ `Retry-After`), 422 (unreadable), 502/503 (upstream), 504 (timeout), 500 (key unset). The upstream error body is logged server-side, never returned.

**Rate limit: N = 10 requests / rolling minute / IP.** Why 10: a real user imports 1–3 screenshots per session, and retries after a bad crop could stack up to ~5. 10 leaves room for that, and caps one IP at ~600 calls/hour. At roughly 1–2¢ per call (one ~1200 px image + ≤1000 output tokens), that's a worst case of ~$6–12 per IP-hour.
**Limits of in-memory limiting on Vercel (accepted for launch, logged as risk R1):**
- The counter lives in one warm function instance. Cold starts reset it, and concurrent instances each keep their own count. A burst can therefore get N × instances before 429s.
- It's per IP, so a botnet or rotating proxies aren't limited at all.
- It still stops the casual "free Claude proxy" abuse completely: the endpoint can no longer run arbitrary prompts or models, and every call costs at most one image read with our prompt. **The real backstop is D8 (Anthropic spend cap). Please still set it.**
- Upgrade path, in order of preference:
  1. After P0-03, require the Supabase JWT and limit per `auth.uid()` (stops IP rotation).
  2. A Vercel Firewall rate-limit rule on `/api/parse-draggy` (dashboard, Darrell).
  3. Upstash Redis / Vercel KV counter (new dependency + env vars).

**Verification done**
- `node scripts/check-ocr-proxy.mjs`: no-network contract test (fetch stubbed). All pass: happy path, fixed model/max_tokens, every proxy-shaped payload → 400, text-only → 400, >4 MB → 400, exact-4 MB accepted, 10/min then 429 with `Retry-After`, other IPs unaffected, window rolls, upstream error/unparseable/timeout don't leak.
- Demo build (built from temporary copies of the untracked `demo/` + `vite.demo.config.js`, then deleted): headless Chrome at 375 px, "Log a run" → Draggy import. The request body is exactly `{image, mediaType}`, the form fills (60-130 / 8.87 / 130.0 / Street / E30 / -180ft), and there are 0 console errors. Checked with both the current stub shape and the new `{fields}` shape.
- **Not done: preview deploy (AC 6, second half).** That needs Darrell or a preview URL. Sofia: real screenshot → form fills; `curl` with a `model` field → 400; 11 quick posts → 429.

**Debt created (small, deliberate)**
- The client still accepts the legacy `{content:[{text}]}` shape, *only* so the untracked demo stub keeps working. Fix: change `demo/demo-boot.js` line 50 to `jsonResponse({ fields: DEMO_DRAGGY_PARSE })` (I didn't edit Darrell's untracked files), then delete the fallback branch in `parseDraggyScreenshot`.
- The model id is pinned in code. When Anthropic retires `claude-sonnet-4-5`, imports fail with a friendly 502. Optional: a server-only `DRAGGY_MODEL` env override (still never client-controlled).
- `eslint.config.js` now gives `api/**` and `scripts/**` Node globals. That fixed the pre-existing `process is not defined` lint error in the API file.

### Repo / build facts found this session
- `vite.config.js` is **not in git** (P1-01). In a clean checkout, `npm run build` runs on Vite defaults with no React plugin, and it still builds (Vite 8 transforms JSX natively). Prod may or may not be using the local config: unverified.
- `demo/` and `vite.demo.config.js` are also untracked. P0-03 needs real stub changes (`signInAnonymously`, `rpc`, sessions), so **I'm asking that `demo/` be tracked** (Darrell's call; it pairs with P1-01).
- Baseline lint on `e402fda`: 5 errors + 1 warning. After my commit: 4 errors + 1 warning, all pre-existing in `src/App.jsx` (unused `PerfBar` 3384, empty block 4845, set-state-in-effect 5347, exhaustive-deps 5350, unused `time_val` 5689). I left them alone because they're in or near regions Darrell's uncommitted diff may touch. One small cleanup commit after P0-06 lands.
- Darrell's uncommitted diff (read-only diff against `e402fda`) touches App.jsx around lines 137–184, 6623–6664 and 7244–7309. My P0-01 change is at 5743–5809, with no overlap, so it should merge cleanly.

### P0-07 RLS: written, nothing run
See `rls-audit.md` and `sql/`. Headline: owner-only RLS can't exist until P0-03, because writes use a client-chosen localStorage UUID with no session. Phase A (ships now, no app change) locks `admin_picks` and `leaderboard`, blanks the probably-public `profiles.email`, and blocks API updates on `runs`. Phase B ships with P0-03.

---

## Estimates for the three specs

Units are focused engineering days for me, including my own testing and one fix round with Sofia. Excluded: Darrell's dashboard steps, Theo's copy, waiting time.

### P0-03 Identity and data ownership: **~4.5–5 days.** Blocks P0-02 and P0-04 (B).
| Piece | Days |
|---|---|
| `signInAnonymously()` on boot, session gate, replace `getUserId()` at ~10 call sites, read-only mode if sign-in fails (edge 3), queue + retry once on token refresh (edge 6) | 1.25 |
| Sign-in becomes "link email": `updateUser({email})` + magic-link confirm. Edge 2 (email already has an account) needs sign-in-to-existing + merge of the anonymous user's rows | 1.0 |
| `api/claim-legacy.js` (service role, verifies caller JWT, `legacy_claims` table, union/newer-`updated_at` rules, idempotent) + migration | 1.0 |
| PostHog `identify(auth.uid())` / alias on link, no email in props | 0.25 |
| Phase B RLS (already written) + explicit column lists instead of `select("*")` on profiles | 0.25 |
| Demo stubs for anon auth / rpc / sessions | 0.5 |
| Sofia's multi-device pass + fixes | 0.5–0.75 |

Confirmed: our installed `@supabase/supabase-js` / `auth-js` is **2.108.1**, and it has `signInAnonymously()` and the `is_anonymous` JWT claim. Darrell must enable Anonymous Sign-Ins (D10) on the branch first, then prod.

### P0-02 Share links and public profiles: **~3–3.5 days**, after P0-03.
| Piece | Days |
|---|---|
| `vercel.json` SPA rewrite excluding `/api/*` and static files, verified on a preview with the AC curls | 0.25 |
| `profiles.handle` migration: case-insensitive unique index, format + reserved-word check constraint, column grant | 0.25 |
| Handle UI: suggest from name with `_2` suffixing, inline validation, availability check | 0.75 |
| Path routing (`/@handle`, legacy `/@name/model`, case normalise, deep paths) + full-screen visitor view from `PublicPageSheet` + 4 states + document title | 1.0 |
| Make-public consequence step, Copy-link gating, `share_link_copied` / `public_profile_viewed` (hashed handle) | 0.5 |
| Test + fixes | 0.5 |

### P0-04 Run verification and board eligibility
**D3 answer: No. Server-side verification (option B) does not fit in 3 engineering days. Ship the pre-approved fallback, option A, for launch.**

Reasoning:
1. **Steps 1–3 alone are about 2 days**: HMAC `evidence_token` + image SHA-256 in `parse-draggy` (0.5), `api/submit-run.js` with JWT check, token check, `(user_id, image_sha256)` uniqueness and a service-role insert (1.0), and a restrictive RLS check on `evidence_kind` (0.25), plus tests. But those steps on their own don't put a single user run on the board. Making B actually rank needs another **~2–2.5 days**:
   - **The board has to merge in other users' runs** (public, signed-in, verified), rank them with sheet rows, and handle private/sign-out disappearance (~1 day).
   - **Plausibility has to run server-side.** Otherwise `car_snapshot` (the hp that decides "plausible") is client-supplied, and a forger just claims a bigger build. That means extracting the MODELS/SLOTS catalog and `calcTotals` out of `App.jsx` into `src/lib` so the API can import it (refactor-only commit first, then use it): ~1 day.
   - Adversarial testing with Sofia: 0.5 day.

   **So B costs ~4–4.5 days on top of A**, not ≤3.
2. **Hard dependency.** The token must bind to `auth.uid()`, so none of B can start until P0-03 (~5 days) has landed. A can be built in parallel with P0-03.
3. **The credibility rule.** A half-finished B is worse than A: it would rank runs we can't actually stand behind.

**Option A for launch: ~3.25 days**, mostly work that B also needs, so nothing is thrown away.
| Piece | Days |
|---|---|
| Evidence model in `lib/integrity.js` (`draggy_ocr` / `datalog_unverified` / `video` / `none` / `external_sheet`), rewrite `runProof()` so video ≠ verified, labels | 0.75 |
| Edit-after-OCR tracking (time/mph only) + pre-save warning | 0.5 |
| Migration: real columns `splits jsonb, evidence_kind, edited_after_ocr, ocr_raw, image_sha256, car_snapshot`; write path; old `note`-packed rows read as `none` | 0.75 |
| OCR: add `unit` (km/h, edge 3) and split-vs-time check (edge 7). Easy now that the prompt lives server-side | 0.25 |
| Board: unchecked rows unranked, `SHEET` label, new header, pinned unranked "Your best · would place #N", claims footer count | 0.5 |
| Demo seed data for the 10 edge cases + Sofia cycle | 0.5 |

Datalog: under A I'd ship **`datalog_unverified`** (label `✓ LOG · datalog`, not ranked). Server-side datalog parsing is ~0.5–0.75 days more and only matters under B.

Post-launch, B is the same ~4–4.5 days on top of what A already built, with P0-03 done by then.

### Critical path (one engineer)
P0-01 done → **P0-07 Phase A** (Darrell runs SQL, 0) → **P0-04 A** (3.25) ‖ needs nothing → **P0-03** (5) → Phase B RLS (Darrell) → **P0-02** (3.5) → admin gating client (0.5) → P1-02 events, mostly folded into the above. **≈ 12–13 engineering days to the P0 code-complete line**, plus P0-06 once D9 is answered (~0.5–1 day incl. seed SQL).

---

## Questions

**For Priya**
1. **P0-07 AC (2) depends on P0-03.** "Writing a runs/builds/profiles row for another user's id is rejected" can't hold while writes have no session. Can the backlog row note that dependency, with Phase A as the launch-blocking part now?
2. **Under D3 = A, what does the public visitor view (P0-02) show as the "best ranked run"?** No user run is ranked under A. My proposal: show the best evidence-backed, plausible run with its label and no rank. Note that under A, `evidence_kind` is written by the client, so a `✓ LOG · Draggy` on a public profile is self-attested, not server-checked. Is that acceptable for launch, or should public views use a softer label until B ships?
3. **Pinned "would place #N" (A): which run?** I'll use the user's best run with evidence `draggy_ocr` or `datalog_unverified` that is plausible and not edited after OCR. Claims never get a "would place". Confirm.
4. **Identity edge 2 (email already belongs to an account).** Merging the anonymous user's rows into the existing account needs the server to see proof of both sessions. Is "union, never drop" still the rule when both sides have a `builds` row (newer `updated_at` wins)?
5. **Handle availability check (P0-02).** A plain `select` by handle would reveal that a *private* profile holds that handle, which contradicts "don't reveal private profiles exist". I'll add an RPC `handle_available(h) → boolean`. It only says "taken", never whose. OK?

**For Darrell (decisions)**
6. **D8 spend cap.** Still needed. In-memory rate limiting isn't a hard cap on serverless.
7. **Track `demo/` and `vite.config.js` / `vite.demo.config.js` in git** (P1-01), so demo stubs can change with the code that needs them.
8. **Supabase branching:** is it available on the current plan? If not, I'll write the schema-dump route for a throwaway project.
9. **Anonymous sign-in abuse:** OK to launch without CAPTCHA and turn it on only if abuse appears (spec default)?

---

## Risk register

| ID | Risk | Severity | Mitigation / owner |
|---|---|---|---|
| R1 | OCR rate limit is per warm instance, per IP | Med | D8 spend cap (Darrell). Per-user limit after P0-03 (Jun) |
| R2 | Anyone with the anon key can overwrite/delete any user's runs, builds, profile, likes (until Phase B) | **High** | Phase B with P0-03. Phase A at least turns RLS on and blocks run updates |
| R3 | `profiles.email` likely readable by the public | **High** (PII) | Phase A trigger + backfill. Run `00_introspect` on prod now to confirm |
| R4 | Anyone can set "Curator pick" via `admin_picks` / rewrite `leaderboard` | **High** (trust) | Phase A |
| R5 | `?admin` opens on any query string containing "admin" | Low after Phase A (UI only) | Admin gating client commit |
| R6 | Leaderboard source: prod reads the Supabase table if non-empty, and the mapping drops `board` (P0-06) | Med | P0-06 after D9 |
| R7 | Pixel-edited Draggy screenshots pass OCR | Accepted (spec edge 5) | Plausibility band + report path (P1-03) |
| R8 | Pinned OCR model id will eventually be retired | Low | Friendly 502 today. Optional server env override |
| R9 | Prod build config not in git | Med | P1-01 |
