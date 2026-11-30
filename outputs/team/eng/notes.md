# Engineering notes (Jun)

Last updated: 2026-11-29. Estimates are in **engineering days** (focused build + lint + build + dev-preview check + handing to Sofia). They exclude Darrell's dashboard and migration steps and Sofia's test time.

---

## 1. Headline: does server-side verification fit in 3 days? **No. Ship D3 fallback A for launch.**

The D3 rule is "more than 3 engineering days for steps 1–3 → ship A". My estimate for steps 1–3 of the verification spec is **3.5–4.5 days**, and it **can't start until P0-03 (identity, ~4 days) lands**, because the HMAC binds `user_id` and the RLS keys on `auth.uid()`.

Breakdown of steps 1–3, done properly:

| Piece | Days | Why it isn't smaller |
|---|---|---|
| `parse-draggy` issues `evidence_token` (HMAC over user_id, time, mph, run_type, image_sha256, issued_at), and the server verifies the Supabase JWT to get `user_id` | 0.5 | Needs JWT verification server-side. Without it, `user_id` in the token is client-chosen and worthless. |
| `api/submit-run.js` (service role): verify JWT, recompute HMAC, expiry ≤24h, single use via a unique `(user_id, image_sha256)` index, normalise to 2 dp, set `evidence_kind` + `car_snapshot`, insert | 1.25 | New serverful write path, error states and copy for expired/reused tokens (edge cases 4, 9) |
| Migration (spec step 5 is a prerequisite for step 2): `splits`, `evidence_kind`, `edited_after_ocr`, `ocr_raw`, `image_sha256`, `car_snapshot`; keep reading old `packNote` rows | 0.5 | Darrell runs it on a branch, then prod. Two-column read path for old/new rows. |
| RLS addendum B2 (clients can only write claims) + extend the test script | 0.25 | Written already (`rls-phase-b.sql` B2). Needs the column to exist. |
| Client: route saves through `submit-run`, handle its errors, keep optimistic UI, edited-after-OCR detection and pre-save warning | 1–1.5 | `addRun` today is optimistic insert + retry on column name. That becomes server-mediated with three failure modes. |
| **Steps 1–3 total** | **3.5–4.5** | |

On top of steps 1–3, D3-B also needs the board merge (user ranked runs + sheet rows in `rankBoard`, from public profiles only, by car snapshot, unchecked rows not ranking, footer claim count), about **1 day**, plus edge-case tests with Sofia, about **0.5 day**. So **P0-04 with D3-B ≈ 6–7 days after P0-03**, versus **≈ 2.5 days for D3-A**.

**What A still delivers** (all reusable when we do B after launch): the four evidence labels, `runProof()` no longer calling a video link "Verified by time slip", edited-after-OCR downgrade + warning, "an unchecked row can't rank", the held section, the new header copy, the footer claim count, and the pinned "Your best: 5.12 s · would place #N" row. I'd also land the schema migration in A so B is purely additive.

**Datalog question (spec step 4):** ship **`datalog_unverified`** for v1. `lib/datalog.js` is pure and could run server-side, but it needs the file uploaded to a function (Vercel's body limit is 4.5 MB, and real logs can exceed it), plus the same token flow. That's +1–1.5 days for a path few users will hit first.

**Risk that A leaves open (needs Priya's call, Q1 below):** in A the evidence label is computed client-side, so a direct API insert can make a run *display* `✓ LOG · Draggy` on My Runs and on a public profile. It can't rank under A, but the label is still forgeable on the public visitor view.

## 2. Estimates for the three specs

| Item | Estimate | Depends on | Notes |
|---|---|---|---|
| **P0-03** Identity (anonymous sign-in, email link, legacy claim, Phase B RLS) | **3.5–4.5 d** | D10 enabled on a **branch** first; service-role key in Vercel **preview** env (Darrell) | `signInAnonymously()` is in our installed supabase-js `2.108.1` (checked `auth-js` typings). Email linking = `updateUser({ email })`, which sends a *confirm email change* message, not the magic-link template. Darrell needs to check that template + redirect URL. Edge case 2 (email already registered) is the expensive part: `updateUser` fails, we fall back to `signInWithOtp`, and the claim needs proof the caller owned the previous anonymous user. I'll pass the old anonymous access token to `api/claim-legacy.js` before switching sessions. |
| **P0-02** Share links + public profiles | **2.5–3 d** | P0-03; `handle` migration (Darrell) | `vercel.json` rewrite `/((?!api/).*) → /index.html`. Vercel serves real files before rewrites, so `/robots.txt` and `/og-image.png` stay files, but the AC checks it with curl on a preview. Visitor view reuses `PublicPageSheet` content full-screen. Handle: `citext` or `unique(lower(handle))` + reserved list enforced in the DB (check constraint), not only the client. |
| **P0-04** Verification, D3-A | **2.5 d** | can start before P0-03 (labels/held logic are client-only) | See §1 |
| **P0-04** Verification, D3-B | **6–7 d** | P0-03 | See §1 |
| P0-07 remaining client work (admin gating via `rpc('is_admin')`, explicit `profiles` columns, stop writing `profiles.email`) | 0.5 d | D9 (same file as Darrell's diff) | SQL + test script done: `rls-audit.md` |
| P0-06 commit leaderboard sync + `board` field in Supabase mapping + seed SQL | 0.5–1 d | D9 | See §4 |
| P1-01 reproducible build | 0.5 d | none | See §5 |
| P1-02 missing funnel events | 0.5–1 d | Dani's `growth/funnel.md`; `signed_in`/`share_link_copied` land inside P0-03/P0-02 | |

**Launch engineering total:** about **11–12 days with D3-A**, about **15–16 days with D3-B**. Sequencing: P0-07 client bits + P1-01 → P0-03 → P0-02 → P0-04 (A). P0-04-A's client-only parts can run in parallel with P0-03 if a second pair of hands appears.

## 3. Questions

**For Priya (spec gaps; I won't guess these):**
1. **Forgeable labels under D3-A.** On a *public* profile, should a user's run show `✓ LOG · Draggy` (forgeable until B), or a neutral "self-reported" label until server verification ships? My recommendation: public view shows `▲ CLAIM`-style labels for everything except sheet rows until B. My Runs can show the client label, with a tooltip.
2. **Share-link visitor view under A.** The spec says it shows the "best **ranked** run". Under A nobody's run is ranked. Should it show the best evidence-backed run with its label and "would place #N", or no run?
3. **Unchecked sheet rows.** "An unchecked row can't rank" may unrank several of the 17 sheet rows (any row without mph/hp data). Has anyone counted? If the top of the board empties, the D4 outreach story changes. I can count on the demo build in about an hour if you want it before deciding.
4. **Edited-after-OCR scope.** Only `time`/`mph` downgrade. What about `run_type` (turning a 0-60 into a 60-130) and `date`? I'd include `run_type`.
5. **km/h screens (edge case 3).** The current OCR prompt has no `unit` field. Adding `unit` to the parsed fields is a small change to the P0-01 response shape. Can it go into P0-01 now, or should it wait for P0-04?
6. **Identity edge case 1** ("the magic link opened on a different device links to the anonymous user that requested it"). Supabase's email-change link signs the second device into that user. The second device's own anonymous rows then need the claim path, which means the second device must still hold its old anonymous token at that moment. OK to accept "second-device anonymous data is lost if that device never logged anything"?

**For Darrell (decisions/actions only he can take):**
- Run `rls-introspect.sql` on prod (read-only) and send me the output. It answers P0-06 ("does prod read the table?") and sizes the legacy claim.
- D10 on a **branch** first, not prod, while P0-03 is in review.
- Rate-limit durability (see §6): accept per-instance in-memory for launch, or add a durable store (Upstash/Vercel KV = a new vendor account, which is your call)?

## 4. P0-06: which leaderboard source prod actually reads

From the code (`e402fda`): on load the app selects `leaderboard` ordered by rank. **If it returns any rows, they replace the hardcoded `LEADERBOARD` constant.** The constant is only a fallback for an empty or unreachable table. The mapping copies a fixed list of columns and **drops `board`**, so Darrell's uncommitted sync (which adds `board` to the constant) won't affect prod if the table has rows. Introspection query #6 (`leaderboard` row count) settles this. If it's > 0, I'll write seed SQL and add `board` to the mapping, and Darrell runs the SQL. Waiting on D9 before I touch `App.jsx`.

## 5. P1-01: the build isn't reproducible from Git

Confirmed in this worktree (a clean checkout of `e402fda`): `vite.config.js`, `vite.demo.config.js` and `demo/` are **all untracked**. They exist only in Darrell's main checkout. A fresh clone has no React plugin config and no demo build, so Sofia's demo QA can't be reproduced from Git either. Fix: commit all three on a branch (behaviour-neutral) once Darrell confirms they contain no secrets. Whether prod deploys from Git or the CLI is still unverified (Darrell: Vercel → Deployments, check whether deploys show a commit SHA).

## 6. Risks and debt

- **P0-01 duplicated work.** Another session is implementing P0-01 on `fix/ocr-proxy-lockdown` in worktree `agent-aedec9aded91d01f6`. I didn't build a second version. Its design (fixed model/max_tokens, `{image, mediaType}` only, 4 MB, in-memory per-IP limit of 10/min, fields-only response) matches the AC. Review notes for whoever lands it:
  - The in-memory rate limit is **per warm instance**. Cold starts and parallel instances reset it. It slows casual abuse, but it's not a cap. The real backstop is D8 (spend cap).
  - Once P0-03 lands, **require a Supabase JWT on `/api/parse-draggy`** and rate-limit per user. That's a much stronger control than IP, and P0-04-B needs it anyway.
  - Vercel's request body limit is 4.5 MB. A 4 MB image as base64 is about 5.3 MB, so the server-side check must be on **decoded** bytes, and the client must compress below about 3.3 MB raw to fit the body limit. `compressDraggyImage` already re-encodes to JPEG at ≤1200 px, quality 0.85 (typically well under 1 MB), so the real client is fine. The limits only matter against hand-built requests, and Vercel rejects those above 4.5 MB before our code runs.
- **RLS is mostly open today** (inferred, unverified). Anyone with the public anon key can probably read every profile email, overwrite curator picks and the board table, and edit or delete anyone's runs/builds/profiles. Phase A closes picks/board/email. Ownership needs P0-03 + Phase B. Details in `rls-audit.md`.
- **`profiles.email` is redundant with `auth.users`.** Lock it now (A2), drop it later.
- **Leaderboard integrity logic** (`lib/integrity.js`): `judgeTime` returns `held:false` for unchecked rows, so they rank today. That's fixed in P0-04 (A or B). The history of regressions (`7235f17`, `6ecb957`) argues for unit tests on `rankBoard`/`judgeTime`. There's no test runner in `package.json`. I'd add `vitest` as a dev dependency in its own commit (Darrell: OK?).
- **OCR failure modes** for P1-05: km/h screens (no `unit` field), 100-200 mode, missing splits, the model returning prose instead of JSON (the handler extracts the first `{...}`), and an OCR `time` that disagrees with the 60-130 split (edge case 7). Pixel-edited screenshots are accepted risk per spec.
- **`packNote` hack:** splits, tune type and datalog are packed into `runs.note` as text. Replace it in the P0-04 migration and keep the reader for old rows.
- `App.jsx` is 7,646 lines. When I touch the run form (P0-04), I'll extract `RunForm` in a separate behaviour-neutral commit first.

## 7. Timeslips and quarter-mile runs under D2 (answer for Dani's meet/track copy)

**Short answer: an OCR'd timeslip is not `draggy_ocr` evidence, and a quarter-mile-only run can't rank in v1.**

Facts from the code (`e402fda`):
- The OCR prompt (`src/App.jsx` ~5761 here, ~5797 in Darrell's working copy) asks for "a Draggy GPS performance timer screenshot **or a drag strip timing slip**". The response has **no field saying which one it read**, so today a slip and a Draggy screen are indistinguishable once parsed.
- `runProof()` labels any run with a video URL "Verified by time slip". That's the existing P0-04 bug; nothing actually checks a slip.
- The board is **60-130 only**. `judgeTime` returns `noTime` for any row without a 60-130 time, and `rankBoard` puts those rows in their own unranked bucket. That's deliberate since `7235f17`. The verification spec also requires `run_type = 60-130` for "Ranked".

Answers:
1. **Does an OCR'd timeslip count as `draggy_ocr`?** No. D2 says "an unedited **Draggy** OCR result or a matching datalog". A slip is neither. I propose a separate evidence kind, **`timeslip_ocr`** (label like `✓ SLIP · track`, final copy Theo's), stored and shown on My Runs and the public profile. It needs one small P0-01 follow-up: add `source: "draggy" | "timeslip"` (and the `unit` field from Q5) to the parsed fields, so the server records which one it read instead of trusting the client.
2. **Can a quarter-mile-only run rank?** No, not in v1. Even with perfect evidence it has no 60-130 time, so it can't be placed on a 60-130 board. It shows ET/trap unranked, the same way the four quarter-mile-only sheet rows do after Darrell's sync (P0-06 AC 4).
3. **Could a slip ever rank?** Only on a separate quarter-mile board, which isn't in v1. That needs its own plausibility check (ET vs trap / hp; `integrity.js` only models 60-130 today), a spec from Priya, and Darrell's call on whether a photographed paper slip meets the D2 bar. Rough estimate: 1.5–2 days after P0-04, plus the spec. And under D3-A, no user run ranks anyway.

**Safe copy for Dani now:** "Log your track slips: ET and trap show on your build. The 60-130 board ranks Draggy-verified runs." Don't say slips are "verified" or "ranked".

**Question for Priya (Q7):** confirm `timeslip_ocr` as an unranked evidence kind with its own label, and confirm a quarter-mile board is post-v1 (L-list).

*(FYI logged: D5 = A, no revenue at launch; D6 = A, "The Proof". No engineering change needed now. P1-07 is Theo's copy pass.)*

## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

<!-- Updated copy of the P1-10 section after Priya's rulings (commits 1e0dd5b..84b2f5a); supersedes the earlier P1-10 section above. -->
## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

### Fixes after Priya's build rulings (R2, R3, R4, R6a, R8)
| Commit | Ruling | What |
|---|---|---|
| `1e0dd5b` | R6a/b | `usesBlockBase()` in `catalog.js`: only a tune/turbo with a stated gain switches S6/S7/A8/S8 to the 450 base. S8 DP + intake + `ecu_custom` stays 562; A8 + `ecu_custom` stays 420. Fuel parts still wake with any tune. Property test: every 0/1/2-part build exhaustively + 5,000 seeded 3-part builds per non-RS model (exhaustive 3-part is ~130M checks, ~2 min); adding a part never lowers crank or whp, never raises p50 (~5 s). |
| `02b8fcd` | R8 | User-facing "likely" removed: sr-only "Estimated 60 to 130 between X and Y seconds.", the sub-line under a measured run is "est X–Y". Test guards it. |
| `15e19ae` | R2 | Test only: the hull vs the pointwise spec range at every whp 300–1,300, every model: never narrower, ≤2.5% wider, one side only, only within 3% whp of a switch; monotonic after rounding; integrity checks named as running on the hull ends (they already did). The hull already met all of it. |
| `b49fca2` | R3 | `in_range` uses the displayed bounds (`inShownRange`, endpoints included); raw p25/p75 still sent. |
| `84b2f5a` | R4 | Card delta moved to `timeModel.partGain`/`gainText`: before = build with that slot empty (also for a part that would replace another variant, so a swap never shows negative), clamped at 0, under 0.05 s → "under 0.1s". |

The previous "S8 normalisation" and "A8 +30 for free" findings are closed by R6a. Stock values in the before/after table are unchanged by these fixes. `npm test` 34/34.

<!-- Updated copy after the combined P1-11/QA pass (head 46f7ce5); supersedes the P1-10 sections above. -->
## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

### Fixes after Priya's build rulings (R2, R3, R4, R6a, R8)
| Commit | Ruling | What |
|---|---|---|
| `1e0dd5b` | R6a/b | `usesBlockBase()` in `catalog.js`: only a tune/turbo with a stated gain switches S6/S7/A8/S8 to the 450 base. S8 DP + intake + `ecu_custom` stays 562; A8 + `ecu_custom` stays 420. Fuel parts still wake with any tune. Property test: every 0/1/2-part build exhaustively + 5,000 seeded 3-part builds per non-RS model (exhaustive 3-part is ~130M checks, ~2 min); adding a part never lowers crank or whp, never raises p50 (~5 s). |
| `02b8fcd` | R8 | User-facing "likely" removed: sr-only "Estimated 60 to 130 between X and Y seconds.", the sub-line under a measured run is "est X–Y". Test guards it. |
| `15e19ae` | R2 | Test only: the hull vs the pointwise spec range at every whp 300–1,300, every model: never narrower, ≤2.5% wider, one side only, only within 3% whp of a switch; monotonic after rounding; integrity checks named as running on the hull ends (they already did). The hull already met all of it. |
| `b49fca2` | R3 | `in_range` uses the displayed bounds (`inShownRange`, endpoints included); raw p25/p75 still sent. |
| `84b2f5a` | R4 | Card delta moved to `timeModel.partGain`/`gainText`: before = build with that slot empty (also for a part that would replace another variant, so a swap never shows negative), clamped at 0, under 0.05 s → "under 0.1s". |

The previous "S8 normalisation" and "A8 +30 for free" findings are closed by R6a. Stock values in the before/after table are unchanged by these fixes. `npm test` 34/34.

### P1-11 anchors + QA rulings R9–R12 (from `84b2f5a`)
| Step | Commit | What |
|---|---|---|
| 0 | — | `MODELS` in `boardData.js` is byte-identical to `d88c852:src/App.jsx:188-199`. **A8 + `ecu_s2` after removing `a8`: no crash, but it silently keeps the +145** (595 crank; torque drops to 0, and the card shows "—"). `usesBlockBase`/`calcTotals` normalise a non-RS tune to its `s6` figure, so deleting `a8` from the map doesn't remove the gain. **Step 3 not applied; it needs Priya.** Proposal: normalise to `s6` only when the variant lists the model, so a saved A8 Stage 2 adds 0 and doesn't switch the base. |
| 1 | `7579505` | Anchors RS6/RS7 8.7, S6/S7 11.5, S8 10.5, A8 12.4, each with a source line. Calibrate: **n 6, b 1.012, log σ 0.1000 (n−1; /n 0.0913), C 1401.5, RMS 0.494 s, bias +0.015 s**; the old 0.65 on these anchors gives RMS 1.569. Gate passes. Fallback = JSON values. |
| 2 | `6508afa` | A6/A7 2.0T/3.0T `t60130: null` → `{none:true}`: "No sourced stock time yet" on the 60-130 tile, the 1/4 note, the part card and the live region. whp is unchanged, and `a7_20t` is kept. Tests: null never becomes 0, and calibration skips it. |
| 3 | — | Blocked (step 0). |
| 4 | `9235cae` | `xona_5657` relabelled "XR5756 (King)" (D14), with `boardTurbo:"XR5756"`. Copy is "On 3 board cars · quickest ran 4.10s"; count 3 (Romero, Trombley, Jones). "XR5757S" (Kasaraneni) isn't counted. There is no board-row→variant matcher in the app: `lbClassOf` only classes both strings as "single". The rec score is unchanged (cap). A test ties label + count to the board string. |
| 5 | `7836800` | R9: model basis holds only the fast side; slow → `slow:true` + Garage note in `--text-2`. `slow_flag` is on `run_logged` and `projection_compared`. There is no `run_verified` event in the app. |
| 6 | `c6f7578` | R10 swap cards: `swapGain`/`swapText`; Pinnacle vs fitted XRC5764S reads slower, and its magnitude is the p50 diff. |
| 7 | `2c2c8f3` | R11: range `nowrap`, `est` under the value, 22/19/17 px by length (7/8/9 chars). **Widths estimated, not measured in a browser.** |
| 8 | `46f7ce5` | R12: "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp". |

**R2 conflict (Priya):** at σ 0.100 the pointwise jump at a switch is 3.4%, reached within 3.4% whp. Any range that is monotone and never narrower must be widened by that much, so R2's fixed 2.5% / 3% can't be met. The test now bounds the widening by the jump the switch forces (2.4%/2.7% at σ 0.070, 3.4%/3.4% at 0.100). Alternatives would be a smaller `WIDE_FACTOR` (1.37 keeps 2.5%) or a ramp.

**S6, S7 and A8 now project identically once tuned** (e.g. 449 whp → 9.58 for all three): 12.4 × (348/449)^1.012 ≈ 11.5 × (375/449)^1.012. That's a consequence of Marcus's A8 derivation, not a bug, but it reads oddly.

**Who is held newly (GP-1, BUG-029 class):** S6 with only a G40-1150 at 4.30 s is now held (Δ −2.38 vs 2.01). It was not held at `84b2f5a`. The higher S6 anchor moved p50 up. S7/S8/A8 were already held, and now hold by more. P0-12 covers it.

`npm test` 43/43 · build OK · lint unchanged (6, all pre-existing) · SSR stock S7 Garage: `375 | 10.4–12.7 | est`, live "Estimated 60 to 130 between 10.4 and 12.7 seconds."

<!-- Updated copy after R16/step 3/XR5756 (head 2709772); supersedes the P1-10 sections above. -->
## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

### Fixes after Priya's build rulings (R2, R3, R4, R6a, R8)
| Commit | Ruling | What |
|---|---|---|
| `1e0dd5b` | R6a/b | `usesBlockBase()` in `catalog.js`: only a tune/turbo with a stated gain switches S6/S7/A8/S8 to the 450 base. S8 DP + intake + `ecu_custom` stays 562; A8 + `ecu_custom` stays 420. Fuel parts still wake with any tune. Property test: every 0/1/2-part build exhaustively + 5,000 seeded 3-part builds per non-RS model (exhaustive 3-part is ~130M checks, ~2 min); adding a part never lowers crank or whp, never raises p50 (~5 s). |
| `02b8fcd` | R8 | User-facing "likely" removed: sr-only "Estimated 60 to 130 between X and Y seconds.", the sub-line under a measured run is "est X–Y". Test guards it. |
| `15e19ae` | R2 | Test only: the hull vs the pointwise spec range at every whp 300–1,300, every model: never narrower, ≤2.5% wider, one side only, only within 3% whp of a switch; monotonic after rounding; integrity checks named as running on the hull ends (they already did). The hull already met all of it. |
| `b49fca2` | R3 | `in_range` uses the displayed bounds (`inShownRange`, endpoints included); raw p25/p75 still sent. |
| `84b2f5a` | R4 | Card delta moved to `timeModel.partGain`/`gainText`: before = build with that slot empty (also for a part that would replace another variant, so a swap never shows negative), clamped at 0, under 0.05 s → "under 0.1s". |

The previous "S8 normalisation" and "A8 +30 for free" findings are closed by R6a. Stock values in the before/after table are unchanged by these fixes. `npm test` 34/34.

### P1-11 anchors + QA rulings R9–R12 (from `84b2f5a`)
| Step | Commit | What |
|---|---|---|
| 0 | — | `MODELS` in `boardData.js` is byte-identical to `d88c852:src/App.jsx:188-199`. **A8 + `ecu_s2` after removing `a8`: no crash, but it silently keeps the +145** (595 crank; torque drops to 0, and the card shows "—"). `usesBlockBase`/`calcTotals` normalise a non-RS tune to its `s6` figure, so deleting `a8` from the map doesn't remove the gain. **Step 3 not applied; it needs Priya.** Proposal: normalise to `s6` only when the variant lists the model, so a saved A8 Stage 2 adds 0 and doesn't switch the base. |
| 1 | `7579505` | Anchors RS6/RS7 8.7, S6/S7 11.5, S8 10.5, A8 12.4, each with a source line. Calibrate: **n 6, b 1.012, log σ 0.1000 (n−1; /n 0.0913), C 1401.5, RMS 0.494 s, bias +0.015 s**; the old 0.65 on these anchors gives RMS 1.569. Gate passes. Fallback = JSON values. |
| 2 | `6508afa` | A6/A7 2.0T/3.0T `t60130: null` → `{none:true}`: "No sourced stock time yet" on the 60-130 tile, the 1/4 note, the part card and the live region. whp is unchanged, and `a7_20t` is kept. Tests: null never becomes 0, and calibration skips it. |
| 3 | — | Blocked (step 0). |
| 4 | `9235cae` | `xona_5657` relabelled "XR5756 (King)" (D14), with `boardTurbo:"XR5756"`. Copy is "On 3 board cars · quickest ran 4.10s"; count 3 (Romero, Trombley, Jones). "XR5757S" (Kasaraneni) isn't counted. There is no board-row→variant matcher in the app: `lbClassOf` only classes both strings as "single". The rec score is unchanged (cap). A test ties label + count to the board string. |
| 5 | `7836800` | R9: model basis holds only the fast side; slow → `slow:true` + Garage note in `--text-2`. `slow_flag` is on `run_logged` and `projection_compared`. There is no `run_verified` event in the app. |
| 6 | `c6f7578` | R10 swap cards: `swapGain`/`swapText`; Pinnacle vs fitted XRC5764S reads slower, and its magnitude is the p50 diff. |
| 7 | `2c2c8f3` | R11: range `nowrap`, `est` under the value, 22/19/17 px by length (7/8/9 chars). **Widths estimated, not measured in a browser.** |
| 8 | `46f7ce5` | R12: "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp". |

**R2 conflict (Priya):** at σ 0.100 the pointwise jump at a switch is 3.4%, reached within 3.4% whp. Any range that is monotone and never narrower must be widened by that much, so R2's fixed 2.5% / 3% can't be met. The test now bounds the widening by the jump the switch forces (2.4%/2.7% at σ 0.070, 3.4%/3.4% at 0.100). Alternatives would be a smaller `WIDE_FACTOR` (1.37 keeps 2.5%) or a ramp.

**S6, S7 and A8 now project identically once tuned** (e.g. 449 whp → 9.58 for all three): 12.4 × (348/449)^1.012 ≈ 11.5 × (375/449)^1.012. That's a consequence of Marcus's A8 derivation, not a bug, but it reads oddly.

**Who is held newly (GP-1, BUG-029 class):** S6 with only a G40-1150 at 4.30 s is now held (Δ −2.38 vs 2.01). It was not held at `84b2f5a`. The higher S6 anchor moved p50 up. S7/S8/A8 were already held, and now hold by more. P0-12 covers it.

`npm test` 43/43 · build OK · lint unchanged (6, all pre-existing) · SSR stock S7 Garage: `375 | 10.4–12.7 | est`, live "Estimated 60 to 130 between 10.4 and 12.7 seconds."

### R16, step 3 and the Xona label (from `46f7ce5`)
| Commit | What |
|---|---|
| `9015790` | R16: `listsModel()`. The S6 figure is used only when the variant lists the model, and only a listed, stated tune moves the base to 450. **Before/after over 70,220 cases** (every model × empty, every 1-part, every 2-part build; crank total and torque): **0 changed**, because every tuning variant listed every model. So the general rule was used, not the narrow `a8` exclusion. |
| `006ab2c` | Step 3 (S4): `a8` removed from the three `ecu_s2` hp/torque maps. Same 70,220 cases: **354 changed, all A8 builds containing a Stage 2 tune; 0 elsewhere.** A8 + APR/SRM/Unitronic S2 595/583/590 → 420 crank (torque 175/163/172 → 0); A8 S2 + downpipe 617 → 442; S2 + intake 608 → 433. S6/S7/S8/RS7 + APR S2 unchanged (595/595/595/715). The card reads "Not listed for the A8 4.0T · adds 0 hp" (`--text-2`, 10.5px mono). On the A8 Parts sheet the Stage 2 variants sort last, and the "Stage 2" group header drops its "+N whp". An A8 with a stated Stage 1 *and* a Stage 2 still gets the 450 base from the Stage 1. |
| `2709772` | Label is "XR5756" (D14 item 3 = XR5756, per Darrell; "(King)" dropped as unsourced). The id, `boardTurbo`, the count of 3 and the copy are kept, and the test requires label === board string. Not reverted to XR5657S: R20 predates Darrell's answer. |

`npm test` 44/44 · build OK · lint unchanged.

## P0-06: what prod actually reads (checked 2026-11-29, read-only, via the site's public read API)
- **Prod reads the Supabase `leaderboard` table**, not the compiled board. The live site and the PR #2 preview both show drivers who exist only in the table.
- **The table has 10 rows, and all 10 have `t60130 = null`.** They are the sheet's quarter-mile board, ranked by ET (Level 9.168, FE 9.22, Miguel 9.26, Rohin 9.54, …).
- Columns: id, rank, driver, car, tuner, t60130, et, mph, turbo, fuel, trans, manifolds, sup_fuel, ic, dp, da, created_at. **There is no `board` column.**
- **Effect:** every row on the live 60-130 board falls into "No 60-130 time", and nobody ranks.
- **Fix:** `leaderboard-seed-p0-06.sql`. Its read-only pre-checks 0a/0b are answered above (10 rows, columns as listed). The seed alone restores the times with the code on `main` today, which already maps `t60130`. `board` is only read once `7ef468b` merges.
- The Supabase project in the connected account list is not this app's project. The app uses a different project ref. The local `.env.local` anon key is rejected as invalid, so it is stale.

<!-- Updated copy after BUG-033 (head 63afc49); supersedes the P1-10 sections above. -->
## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

### Fixes after Priya's build rulings (R2, R3, R4, R6a, R8)
| Commit | Ruling | What |
|---|---|---|
| `1e0dd5b` | R6a/b | `usesBlockBase()` in `catalog.js`: only a tune/turbo with a stated gain switches S6/S7/A8/S8 to the 450 base. S8 DP + intake + `ecu_custom` stays 562; A8 + `ecu_custom` stays 420. Fuel parts still wake with any tune. Property test: every 0/1/2-part build exhaustively + 5,000 seeded 3-part builds per non-RS model (exhaustive 3-part is ~130M checks, ~2 min); adding a part never lowers crank or whp, never raises p50 (~5 s). |
| `02b8fcd` | R8 | User-facing "likely" removed: sr-only "Estimated 60 to 130 between X and Y seconds.", the sub-line under a measured run is "est X–Y". Test guards it. |
| `15e19ae` | R2 | Test only: the hull vs the pointwise spec range at every whp 300–1,300, every model: never narrower, ≤2.5% wider, one side only, only within 3% whp of a switch; monotonic after rounding; integrity checks named as running on the hull ends (they already did). The hull already met all of it. |
| `b49fca2` | R3 | `in_range` uses the displayed bounds (`inShownRange`, endpoints included); raw p25/p75 still sent. |
| `84b2f5a` | R4 | Card delta moved to `timeModel.partGain`/`gainText`: before = build with that slot empty (also for a part that would replace another variant, so a swap never shows negative), clamped at 0, under 0.05 s → "under 0.1s". |

The previous "S8 normalisation" and "A8 +30 for free" findings are closed by R6a. Stock values in the before/after table are unchanged by these fixes. `npm test` 34/34.

### P1-11 anchors + QA rulings R9–R12 (from `84b2f5a`)
| Step | Commit | What |
|---|---|---|
| 0 | — | `MODELS` in `boardData.js` is byte-identical to `d88c852:src/App.jsx:188-199`. **A8 + `ecu_s2` after removing `a8`: no crash, but it silently keeps the +145** (595 crank; torque drops to 0, and the card shows "—"). `usesBlockBase`/`calcTotals` normalise a non-RS tune to its `s6` figure, so deleting `a8` from the map doesn't remove the gain. **Step 3 not applied; it needs Priya.** Proposal: normalise to `s6` only when the variant lists the model, so a saved A8 Stage 2 adds 0 and doesn't switch the base. |
| 1 | `7579505` | Anchors RS6/RS7 8.7, S6/S7 11.5, S8 10.5, A8 12.4, each with a source line. Calibrate: **n 6, b 1.012, log σ 0.1000 (n−1; /n 0.0913), C 1401.5, RMS 0.494 s, bias +0.015 s**; the old 0.65 on these anchors gives RMS 1.569. Gate passes. Fallback = JSON values. |
| 2 | `6508afa` | A6/A7 2.0T/3.0T `t60130: null` → `{none:true}`: "No sourced stock time yet" on the 60-130 tile, the 1/4 note, the part card and the live region. whp is unchanged, and `a7_20t` is kept. Tests: null never becomes 0, and calibration skips it. |
| 3 | — | Blocked (step 0). |
| 4 | `9235cae` | `xona_5657` relabelled "XR5756 (King)" (D14), with `boardTurbo:"XR5756"`. Copy is "On 3 board cars · quickest ran 4.10s"; count 3 (Romero, Trombley, Jones). "XR5757S" (Kasaraneni) isn't counted. There is no board-row→variant matcher in the app: `lbClassOf` only classes both strings as "single". The rec score is unchanged (cap). A test ties label + count to the board string. |
| 5 | `7836800` | R9: model basis holds only the fast side; slow → `slow:true` + Garage note in `--text-2`. `slow_flag` is on `run_logged` and `projection_compared`. There is no `run_verified` event in the app. |
| 6 | `c6f7578` | R10 swap cards: `swapGain`/`swapText`; Pinnacle vs fitted XRC5764S reads slower, and its magnitude is the p50 diff. |
| 7 | `2c2c8f3` | R11: range `nowrap`, `est` under the value, 22/19/17 px by length (7/8/9 chars). **Widths estimated, not measured in a browser.** |
| 8 | `46f7ce5` | R12: "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp". |

**R2 conflict (Priya):** at σ 0.100 the pointwise jump at a switch is 3.4%, reached within 3.4% whp. Any range that is monotone and never narrower must be widened by that much, so R2's fixed 2.5% / 3% can't be met. The test now bounds the widening by the jump the switch forces (2.4%/2.7% at σ 0.070, 3.4%/3.4% at 0.100). Alternatives would be a smaller `WIDE_FACTOR` (1.37 keeps 2.5%) or a ramp.

**S6, S7 and A8 now project identically once tuned** (e.g. 449 whp → 9.58 for all three): 12.4 × (348/449)^1.012 ≈ 11.5 × (375/449)^1.012. That's a consequence of Marcus's A8 derivation, not a bug, but it reads oddly.

**Who is held newly (GP-1, BUG-029 class):** S6 with only a G40-1150 at 4.30 s is now held (Δ −2.38 vs 2.01). It was not held at `84b2f5a`. The higher S6 anchor moved p50 up. S7/S8/A8 were already held, and now hold by more. P0-12 covers it.

`npm test` 43/43 · build OK · lint unchanged (6, all pre-existing) · SSR stock S7 Garage: `375 | 10.4–12.7 | est`, live "Estimated 60 to 130 between 10.4 and 12.7 seconds."

### R16, step 3 and the Xona label (from `46f7ce5`)
| Commit | What |
|---|---|
| `9015790` | R16: `listsModel()`. The S6 figure is used only when the variant lists the model, and only a listed, stated tune moves the base to 450. **Before/after over 70,220 cases** (every model × empty, every 1-part, every 2-part build; crank total and torque): **0 changed**, because every tuning variant listed every model. So the general rule was used, not the narrow `a8` exclusion. |
| `006ab2c` | Step 3 (S4): `a8` removed from the three `ecu_s2` hp/torque maps. Same 70,220 cases: **354 changed, all A8 builds containing a Stage 2 tune; 0 elsewhere.** A8 + APR/SRM/Unitronic S2 595/583/590 → 420 crank (torque 175/163/172 → 0); A8 S2 + downpipe 617 → 442; S2 + intake 608 → 433. S6/S7/S8/RS7 + APR S2 unchanged (595/595/595/715). The card reads "Not listed for the A8 4.0T · adds 0 hp" (`--text-2`, 10.5px mono). On the A8 Parts sheet the Stage 2 variants sort last, and the "Stage 2" group header drops its "+N whp". An A8 with a stated Stage 1 *and* a Stage 2 still gets the 450 base from the Stage 1. |
| `2709772` | Label is "XR5756" (D14 item 3 = XR5756, per Darrell; "(King)" dropped as unsourced). The id, `boardTurbo`, the count of 3 and the copy are kept, and the test requires label === board string. Not reverted to XR5657S: R20 predates Darrell's answer. |

`npm test` 44/44 · build OK · lint unchanged.

### BUG-033: unchecked runs are claims (`63afc49`, Darrell's ruling)
`lib/runChecks.js` (`judgeRunFor`, `isUncheckedRun`, `bestCountableRun`) makes the Garage's own `judgeTime` call. A 60-130 time with `checked:false` is a claim. `runProof(run, {unchecked})` returns `proven:false`, the label ▲ CLAIM and the words "Claim — we can't check this time for this car yet". Surfaces changed:
- run cards (Times)
- the Garage 60-130 tile suffix and best run
- the Garage ProofBadge
- the Profile best run and share card "Best run"
- the public page best, for own and community builds
- the community build cards' best time and ✓ PROVEN tag
- `myBoardRuns` (the board row, placement and Profile rank; unchecked runs now count in `claimCount`)
- the field percentile, via the best run
- `projection_compared`

Not changed: `judgeTime`/thresholds, sheet board rows (BUG-007 stays P0-04), 1/4-mile and 0-60 runs (judgeTime doesn't check them; ask if they should be claims too). `npm test` 49/49.

**Process note:** two use-before-define bugs (a TDZ crash once runs exist) slipped past lint while I built this, because `no-use-before-define` isn't enabled. Both were caught by reading and fixed before the commit. Worth enabling the rule in P1-01.

<!-- Updated copy after BUG-036 + non-60-130 claims (head 2ba957c); supersedes the P1-10 sections above. -->
## 8. P1-10: wheel hp from mods, and likely times (2026-11-29)

*Append this section to `outputs/team/eng/notes.md` in the main checkout. The harness wouldn't let this worktree session edit main-checkout files, so it's here.*

Branch `feat/whp-likely-times`, based on `d88c852` (Darrell's P0-06 step-1 sync). Not pushed.

| Commit | What |
|---|---|
| `847a816` refactor(board) | `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime`, `timeForTrap` moved verbatim to `src/lib/boardData.js` |
| `e2787c3` feat(times) | `scripts/calibrate-times.mjs`, `src/lib/calibration.js`, `src/lib/timeModel.calibration.json`, `npm test` / `npm run calibrate` (`node --test`, no new dependency) |
| `b46a0b0` feat(units) | `toWhp` = crank × 0.90 − 30, new `toWhpGain`, every delta call site switched, stock floor, headline gain = shown total − shown stock, copy |
| `69c1f55` refactor(parts) | `SLOTS`, normalisation sets, `calcTotals` moved verbatim to `src/lib/catalog.js` (so the tests can walk every variant) |
| `a845fb5` feat(times) | `src/lib/timeModel.js` is the only time model: range, few-runs widening, ET/trap, part-card deltas, integrity model basis, `projection_compared`, `calcSpeeds` and 0-60 removed |
| `7ef468b` fix(board) | Supabase leaderboard mapping carries `board` |

### Calibration (`npm run calibrate`, current board)
n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** (Priya 0.886) · **RMS 0.385 s** (0.39) · bias +0.05 s · **log σ 0.0702** (0.070) · C 1401.5 (1401), σ_C 1.5%, n_C 12 · RMS without Fdot 0.284 (0.28). The 0.65 exponent it replaces: RMS 0.970 s, model 0.87 s too slow. The gate passes. All AC tolerances hold, so her constants are confirmed and the script's own output is what ships.
- **Loss constants can't be fitted from the board.** It has no dyno data, and the trap ratio cancels the loss. The script prints the one reference check: 560 crank → 474 whp (reference 476).
- **σ uses n − 1.** The spec says "RMS". Plain /n gives 0.064, and n − 1 (one fitted parameter) gives 0.070, which is the spec's hand figure. I used n − 1 because it's the honest choice on 6 rows. Priya: confirm.

### Where I departed from the spec (Priya to confirm)
1. **The range is a monotone hull, not a pointwise switch.** The spec's binary widening (×1.5 σ below 3 nearby runs) makes P25 jump *up* about 2.4% where coverage starts, which breaks the spec's own monotonic AC (81 violations on the 300–1,300 grid). The shown P25 is the lowest pointwise P25 over the few whp just below, and P75 the highest just above. It equals the spec's range away from a switch point. Near one it is up to ~2.4% wider on one side, never narrower. The `wide` flag and its copy use the spec's hard count unchanged.
2. **Display rounding is nearest 0.1, not outward** (Theo rule 3). This matches Priya's tables (e.g. stock RS7 7.8–9.0). If both ends round to the same value, the range widens by ±0.1.
3. **Part card for a part already fitted:** "before" is the build without that part, so the card shows what the part does instead of 0.0. For a part not yet fitted it is p50(current) − p50(current + part), as specced. In wishlist mode, "current" is installed + wishlist.

### Theo's A1–A6 vs Priya's spec (Priya's spec followed)
- A1/A2 build-dependent loss and `toWhp(crank, build)`: **not built.** Decision 2 says the loss is fixed in v1. So there's no `LossNote` per build, no "ALSO CHANGES DRIVETRAIN LOSS" line, and `toWhp` stays one-argument (this answers Theo's §9 question to me).
- A3 `likelyTime` for 0-60: dropped (decision 7). ET is shown only under decision 5, as `≈9.5 est` plus `≈148 mph`, not as a range.
- A4 `likelyGain` as a range: the card shows the **p50 difference** ("0.4s quicker", or "under 0.1s"), per Priya's AC. The leading minus sign is gone, per Theo.
- A5 "80% band": it's P25–P75, a 50% band. Theo's explainer copy should say "about half of cars at this power".
- Suffix `est`, not `likely` (Priya's UI AC). The Garage tile uses 22px for a range and 19px when it's longer than 7 characters (Theo's sizes).
- **Not built (Theo-only, outside Priya's spec):** the Planner "At the goal" block (§4.3), the `<details>` explainer (§5), and `PROVEN DONOR` retirement. I did fix Theo issue 6 (the Planner empty state now says `{toWhp(goal)} whp`, not crank hp). A6 (goal stored in whp) isn't needed while the loss is fixed.

### Findings (not changed; need Priya)
- **The S8 normalisation still drops power in one case.** An S8 with downpipe + intake (562 crank) that adds a 0 hp custom tune drops to 520. The base switches to 450, and non-tune parts keep their S8 values. The stock floor catches the empty build only. The AC "adding a part never lowers whp" is tested from stock and passes there, but not from a built state.
- **A8 + any tune = +30 crank for free** (420 → 450 block baseline). This is unchanged behaviour, but it now moves A8 times too (11.5 → ~10.8 s p50 for a 0 hp tune).
- **The S8 anchor fix is visible:** an APR Stage 1 S8 used to show 8.07 s (a ~0.9 s gain for +12 crank). It now shows p50 8.80 (8.2–9.5), and the headline gain is +11 whp, not +70.
- `MODELS.t060` is now unused data. I left it in (removing it is a data change).
- `projection_compared` counts a run as "verified" with the app's client-side test (evidence attached, not held). Under D3-A that's forgeable, like the labels. The metric is fine for calibration, not for trust.
- Calibration uses the **compiled** board. At runtime, the nearby counts and the offset use the **live** board (Supabase if it has rows). If prod's table differs, re-run `npm run calibrate -- <export.json>`. A test fails if the committed JSON stops matching the compiled board.
- `api/parse-draggy.js` has one pre-existing lint error (`npm run lint`: 6 problems; the other 5 are pre-existing in App.jsx). None of them are new.
- `vite.config.js` is still untracked (P1-01). I copied Darrell's into this worktree to build, and didn't commit it.

### P0-06 follow-up
The mapping now carries `board` (null on a table without the column). Seed/migration SQL: `outputs/team/eng/leaderboard-seed-p0-06.sql` in **this worktree** (same harness limit). It has read-only pre-checks, then backup → add `board` with a check constraint → drop NOT NULL on `t60130`/`rank` → reseed the 17 rows in one transaction, an explicit commit/rollback step, and an undo. Darrell runs it, on a branch, only if prod's `leaderboard` has rows (introspection #6). Nothing was run.

### Verification
`npm test` 28/28 · `npm run build` OK · lint is clean on every touched file (only pre-existing findings). Visual: there was no browser tool in this session. A server-side render of the stock S7 Garage shows `375 | 9.4–10.8 est`, `1/4 mile —`, and "Few real runs at this power yet · 1/4 mile: not enough real runs at this power", and the live region reads "Likely 60 to 130 between 9.4 and 10.8 seconds." **Sofia still needs to check this at 375px with a screen reader**, plus a 1,000-crank RS7 (ET tile ≈9.5) and a part card.

### Fixes after Priya's build rulings (R2, R3, R4, R6a, R8)
| Commit | Ruling | What |
|---|---|---|
| `1e0dd5b` | R6a/b | `usesBlockBase()` in `catalog.js`: only a tune/turbo with a stated gain switches S6/S7/A8/S8 to the 450 base. S8 DP + intake + `ecu_custom` stays 562; A8 + `ecu_custom` stays 420. Fuel parts still wake with any tune. Property test: every 0/1/2-part build exhaustively + 5,000 seeded 3-part builds per non-RS model (exhaustive 3-part is ~130M checks, ~2 min); adding a part never lowers crank or whp, never raises p50 (~5 s). |
| `02b8fcd` | R8 | User-facing "likely" removed: sr-only "Estimated 60 to 130 between X and Y seconds.", the sub-line under a measured run is "est X–Y". Test guards it. |
| `15e19ae` | R2 | Test only: the hull vs the pointwise spec range at every whp 300–1,300, every model: never narrower, ≤2.5% wider, one side only, only within 3% whp of a switch; monotonic after rounding; integrity checks named as running on the hull ends (they already did). The hull already met all of it. |
| `b49fca2` | R3 | `in_range` uses the displayed bounds (`inShownRange`, endpoints included); raw p25/p75 still sent. |
| `84b2f5a` | R4 | Card delta moved to `timeModel.partGain`/`gainText`: before = build with that slot empty (also for a part that would replace another variant, so a swap never shows negative), clamped at 0, under 0.05 s → "under 0.1s". |

The previous "S8 normalisation" and "A8 +30 for free" findings are closed by R6a. Stock values in the before/after table are unchanged by these fixes. `npm test` 34/34.

### P1-11 anchors + QA rulings R9–R12 (from `84b2f5a`)
| Step | Commit | What |
|---|---|---|
| 0 | — | `MODELS` in `boardData.js` is byte-identical to `d88c852:src/App.jsx:188-199`. **A8 + `ecu_s2` after removing `a8`: no crash, but it silently keeps the +145** (595 crank; torque drops to 0, and the card shows "—"). `usesBlockBase`/`calcTotals` normalise a non-RS tune to its `s6` figure, so deleting `a8` from the map doesn't remove the gain. **Step 3 not applied; it needs Priya.** Proposal: normalise to `s6` only when the variant lists the model, so a saved A8 Stage 2 adds 0 and doesn't switch the base. |
| 1 | `7579505` | Anchors RS6/RS7 8.7, S6/S7 11.5, S8 10.5, A8 12.4, each with a source line. Calibrate: **n 6, b 1.012, log σ 0.1000 (n−1; /n 0.0913), C 1401.5, RMS 0.494 s, bias +0.015 s**; the old 0.65 on these anchors gives RMS 1.569. Gate passes. Fallback = JSON values. |
| 2 | `6508afa` | A6/A7 2.0T/3.0T `t60130: null` → `{none:true}`: "No sourced stock time yet" on the 60-130 tile, the 1/4 note, the part card and the live region. whp is unchanged, and `a7_20t` is kept. Tests: null never becomes 0, and calibration skips it. |
| 3 | — | Blocked (step 0). |
| 4 | `9235cae` | `xona_5657` relabelled "XR5756 (King)" (D14), with `boardTurbo:"XR5756"`. Copy is "On 3 board cars · quickest ran 4.10s"; count 3 (Romero, Trombley, Jones). "XR5757S" (Kasaraneni) isn't counted. There is no board-row→variant matcher in the app: `lbClassOf` only classes both strings as "single". The rec score is unchanged (cap). A test ties label + count to the board string. |
| 5 | `7836800` | R9: model basis holds only the fast side; slow → `slow:true` + Garage note in `--text-2`. `slow_flag` is on `run_logged` and `projection_compared`. There is no `run_verified` event in the app. |
| 6 | `c6f7578` | R10 swap cards: `swapGain`/`swapText`; Pinnacle vs fitted XRC5764S reads slower, and its magnitude is the p50 diff. |
| 7 | `2c2c8f3` | R11: range `nowrap`, `est` under the value, 22/19/17 px by length (7/8/9 chars). **Widths estimated, not measured in a browser.** |
| 8 | `46f7ce5` | R12: "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp". |

**R2 conflict (Priya):** at σ 0.100 the pointwise jump at a switch is 3.4%, reached within 3.4% whp. Any range that is monotone and never narrower must be widened by that much, so R2's fixed 2.5% / 3% can't be met. The test now bounds the widening by the jump the switch forces (2.4%/2.7% at σ 0.070, 3.4%/3.4% at 0.100). Alternatives would be a smaller `WIDE_FACTOR` (1.37 keeps 2.5%) or a ramp.

**S6, S7 and A8 now project identically once tuned** (e.g. 449 whp → 9.58 for all three): 12.4 × (348/449)^1.012 ≈ 11.5 × (375/449)^1.012. That's a consequence of Marcus's A8 derivation, not a bug, but it reads oddly.

**Who is held newly (GP-1, BUG-029 class):** S6 with only a G40-1150 at 4.30 s is now held (Δ −2.38 vs 2.01). It was not held at `84b2f5a`. The higher S6 anchor moved p50 up. S7/S8/A8 were already held, and now hold by more. P0-12 covers it.

`npm test` 43/43 · build OK · lint unchanged (6, all pre-existing) · SSR stock S7 Garage: `375 | 10.4–12.7 | est`, live "Estimated 60 to 130 between 10.4 and 12.7 seconds."

### R16, step 3 and the Xona label (from `46f7ce5`)
| Commit | What |
|---|---|
| `9015790` | R16: `listsModel()`. The S6 figure is used only when the variant lists the model, and only a listed, stated tune moves the base to 450. **Before/after over 70,220 cases** (every model × empty, every 1-part, every 2-part build; crank total and torque): **0 changed**, because every tuning variant listed every model. So the general rule was used, not the narrow `a8` exclusion. |
| `006ab2c` | Step 3 (S4): `a8` removed from the three `ecu_s2` hp/torque maps. Same 70,220 cases: **354 changed, all A8 builds containing a Stage 2 tune; 0 elsewhere.** A8 + APR/SRM/Unitronic S2 595/583/590 → 420 crank (torque 175/163/172 → 0); A8 S2 + downpipe 617 → 442; S2 + intake 608 → 433. S6/S7/S8/RS7 + APR S2 unchanged (595/595/595/715). The card reads "Not listed for the A8 4.0T · adds 0 hp" (`--text-2`, 10.5px mono). On the A8 Parts sheet the Stage 2 variants sort last, and the "Stage 2" group header drops its "+N whp". An A8 with a stated Stage 1 *and* a Stage 2 still gets the 450 base from the Stage 1. |
| `2709772` | Label is "XR5756" (D14 item 3 = XR5756, per Darrell; "(King)" dropped as unsourced). The id, `boardTurbo`, the count of 3 and the copy are kept, and the test requires label === board string. Not reverted to XR5657S: R20 predates Darrell's answer. |

`npm test` 44/44 · build OK · lint unchanged.

### BUG-033: unchecked runs are claims (`63afc49`, Darrell's ruling)
`lib/runChecks.js` (`judgeRunFor`, `isUncheckedRun`, `bestCountableRun`) makes the Garage's own `judgeTime` call. A 60-130 time with `checked:false` is a claim. `runProof(run, {unchecked})` returns `proven:false`, the label ▲ CLAIM and the words "Claim — we can't check this time for this car yet". Surfaces changed:
- run cards (Times)
- the Garage 60-130 tile suffix and best run
- the Garage ProofBadge
- the Profile best run and share card "Best run"
- the public page best, for own and community builds
- the community build cards' best time and ✓ PROVEN tag
- `myBoardRuns` (the board row, placement and Profile rank; unchecked runs now count in `claimCount`)
- the field percentile, via the best run
- `projection_compared`

Not changed: `judgeTime`/thresholds, sheet board rows (BUG-007 stays P0-04), 1/4-mile and 0-60 runs (judgeTime doesn't check them; ask if they should be claims too). `npm test` 49/49.

**Follow-ups (2026-11-30):**
- `e76e64e` BUG-036: the pre-save line for an unchecked 60-130 reads "▲ SAVES AS A CLAIM · We can't check this time for this car yet, so it won't be placed." (`presaveVerdictConsequence`; held still wins).
- `b5e6e35` Darrell: every non-60-130 run type is a claim. `isUncheckedRun` is true for 1/4, 0-60, 100-200 and a 60-130 with no time. Surfaces:
  - run cards/chips: "only 60–130 runs are checked, so this run stays a claim"
  - Garage 1/4 tile: the *latest* quarter-mile labelled "▲ claim · @trap", not the fastest ET
  - run-detail trap chart: "You (claim)" / "This claimed 60–130"
  - tune comparison: bests from checked runs only
  - community best trap: from a checked 60-130 only
  - Profile, share card and public page already used only checked 60-130 bests

  Sheet board rows are unchanged.
- `2ba957c`: the non-60-130 pre-save line says "SAVES AS A CLAIM · Only 60–130 runs are checked…" instead of "WILL SAVE · Datalog attached". `npm test` 53/53.

**Process note:** two use-before-define bugs (a TDZ crash once runs exist) slipped past lint while I built this, because `no-use-before-define` isn't enabled. Both were caught by reading and fixed before the commit. Worth enabling the rule in P1-01.

## 9. Platform registry, slice 1 (L-12, 2026-11-30)

Darrell: "proceed with the multi platform design". The work is on `feat/platform-registry` (worktree `.claude/worktrees/platform-registry`, branched from `feat/visual-v4` @ `d35411e`). Nothing is pushed or merged. Sizing, slices and the Q9 answer are in `eng/platform-sizing.md`.

**Commits:** `87e25da` registry + 4.0T entry, data moved · `ca50842` libs read from the registry · `e86ed2e` App reads from the registry · `b12781a` copy tokens (word for word) · `5015d03` one-platform guard test.

**What moved into `src/platforms/audi-40t/`:** board rows + sheet source, `MODELS`, `TRAP_TABLE` (verbatim, hash-checked; `lib/boardData.js` re-exports them), board classes + `lbClassOf`, turbo class lists, the "community models" set (was both `REC_4OT_MODELS` and `FOUR_LITRE`), car tokens, block normalisation, loss (10% + 30 hp, AWD, Mustang-dyno basis), setup years/stages/fuels, scale/ceilings/goal bands/presets, default model, board table name, the calibration ref. Also MP-1 names (`Audi 4.0T board`, `AUDI 4.0T`, slug `40t`, `modelsLine`). `src/platforms/index.js` holds `getPlatform()`, `CURRENT_PLATFORM_ID`, `REQUESTABLE` (§1.4 list; the B58 and the Audi 2.5T are flagged as triggers) and a commented S58 stub, with no data.

**Verification:** `npm test` 77/77 (66 before + 11 registry tests). `npm run build` OK (957.7 kB). Lint: the same 6 problems as before, none new. Zero visible change: I built `d35411e` and the branch with the same dummy anon key, walked landing, Garage, Parts, Times, board (all three classes), Builds, Profile and Setup in headless Chrome, and compared `innerText`. Identical.

**Still hard-coded (and why):** the catalog `SLOTS` (105 KB), `VARIANT_FIT`, `TUNE_GAINS`, `MOD_PATH` / "63 builds" / "86% of members" (slice 2: big and intertwined, and they move together with the catalog). `SETUP_ENDS` notes (copy built from the ceilings). The board heading `60–130 · AUDI 4.0T` (pinned by the BUG-008 test; design §2.5 replaces it). `index.html` meta (needs L-01). No `platform` in analytics (slice 8: an analytics change, not a constant move). Libs read `getPlatform()` at module level. That's fine with one board, and a test fails if a second platform is added before slice 3 makes it a parameter.

**Risks logged:** (1) the integrity `trapOffset` is pooled per board; on a mixed RWD/xDrive board it should be per drivetrain (sizing §5, needs Priya/Sofia). (2) Every `sb.from(...)` read is unscoped; after a second platform has rows, a missing platform filter pools boards (sizing §6). (3) MP-3: the board still renumbers within a class filter (sizing §4, slice 4).

**Housekeeping:** this file has the "## 8. P1-10" section pasted five or six times (lines ~101–600). I've left it alone; whoever owns the doc should dedupe it.

### Slice 2 + Priya's D-1..D-4 (2026-11-30, `feat/platform-registry`)

**Commits:** `92a1cdb` catalog, fitment, tune gains and community stats move into `audi-40t/` · `dfebf57` requestable ids → D-2 list · `5cb7ec0` comment quoting the porsche-992-turbo exception · `9add9f3` D-4 About line (the one intended visible change).

**Moved (verbatim, pinned by hash to `d35411e`):** `SLOTS` → `audi-40t/catalog.js` (32 slots, 120 variants); `VARIANT_FIT` → `fit.js`; `TUNE_GAINS` → `tuneGains.js`; `MOD_PATH` + `MOD_PATH_TOTAL` → `community.js`, exposed as `communityStats { total, modPath, yearShare }`. "86% of members" (the 2016 pill) is now `communityStats.yearShare`. The block normalisation's reference model (`s6`) is now `normalisation.refModel`. `lib/catalog.js` and `App.jsx` read all of these back under their old names. The S5/D14 test now imports `VARIANT_FIT` instead of regex-reading `App.jsx`.

**D-1:** the id stays `audi-40t`. A test checks that platform ids match `^[a-z0-9]+(-[a-z0-9]+)*$`. **D-2:** the requestable ids are Priya's list (`bmw-s58` added), with a test for the format, uniqueness, exact order and that the old ids are gone. **D-4:** new `chassis: "C7, D4"` field; `aboutPlatformLine()` builds `Platform: {engine} ({chassis}) · {modelsLine}`, where `({chassis})` is optional. Per Theo, every space except the one after each "·" is a non-breaking space. Measured in headless Chrome with Titillium Web: one line at 375px and 320px, no overflow; at 280px it wraps once, between "A8 ·" and "S8".

**ID checks:** variant ids must be unique across platforms; so must model ids. Slot ids are unique within a platform, and fitment and community picks must point at real variants. **One known duplicate:** `milltek_res` is listed in both `catback` and `catback_full` (same product, same price and gains). `part_likes` is keyed by variant id only, so the two cards share likes. It's allow-listed in the test, not fixed, because renaming it touches stored builds and likes. **Needs a ruling (Priya) and a migration if renamed (Darrell).**

**Verification:** `npm test` 83/83 (77 + 6). Build OK (958.1 kB). Lint: the same 6 problems, none new. I diffed the page text across landing, Garage, Parts (including a turbo part sheet with fit reasons and "% of 63 logged builds"), Times and board ×3 classes, Builds, Profile and Setup against `d35411e`. After `92a1cdb` it was identical. After `9add9f3` the only difference is the About line ("C7 / C7.5 (2013–2018) · S6 · S7 · RS6 · RS7" → "4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8").

**Next: slice 3**, the libs take a platform as a parameter, plus the D-3 per-drivetrain offset as ruled in plan §2.3 / §4.5: two passes, the 0.6 s guard, the 4.0T byte-identical, Sofia's A1–A10. Not started.

### Slice 3 (L-13, D-3) and R-MR1 (2026-11-30, `feat/platform-registry`, local; draft PR #6 has up to `9add9f3`)

**Commits:** `6f90d8c` refactor: the libs take a platform · `2a62fc5` feat(integrity): per-drivetrain offsets (D-3) · `6fdcc93` fix(parts): R-MR1.

**What changed (`6f90d8c`, refactor only):**
- No module in `src/lib` imports the registry any more:
  - `lossModel(loss)`, `catalogFor(platform)` and `timeModelFor(platform)` replace the old globals;
  - `fitCalibration(board, models, platform)`;
  - `ctx.platform` is required by `judgeRunFor` and the other run checks.
- `boardData.js` is gone. The curve lookups moved to a pure `trapCurve.js` with `curveFor(table)`.
- Calibration is per platform: the JSON moved to `src/platforms/audi-40t/`, with a `calibrationFallback` field, and `npm run calibrate -- --platform <id>`.
- `boardRows.js`: `rowsForPlatform` (D-1: rows with no platform belong to the one platform with `legacyRows: true`), `modelIdForCar`, `rowDrivetrain`, `runDrivetrain`.
- `App.jsx` binds the libs to `PLATFORM` under the old names. `soleLoss()` throws on a mixed board, so whp can't silently use one drivetrain's loss for everyone. Per-car loss comes with the S58 UI.
- Same numbers: the calibration JSON regenerates byte-identical, and a 480-point grid of estimates and verdicts hashes the same as `d35411e`.

**D-3 (`2a62fc5`), how I implemented Priya's rules:**
- `boardOffsets()` keeps the pooled offset. On a board with ≥ 2 drivetrains it adds one offset per drivetrain, used when that drivetrain has ≥ 4 qualifying trap rows.
- Rows held under the pooled offset never feed a group.
- **Guard placement (Priya, please confirm):** the 0.6 s guard is checked on the group's raw median, *before* the held-row exclusion. Checked after the exclusion it could never fire, because every remaining row is within 0.6 s of pooled, and so is their median.
- Drivetrain sources:
  - a board row: its `car_snapshot.model`, else its sheet `car` string;
  - a user run: `car_snapshot.model` only, else unknown, which means pooled;
  - this branch has no `car_snapshot` yet (P0-04), so every user run is pooled today.
- Offsets come from the platform's own rows, unfiltered.
- Per-drivetrain C needs ≥ 5 ET+trap rows and a mixed board, and is used for ET only.
- The 4.0T never splits.

**A1–A10** (`src/platforms/platforms.test.js`, on the fixture board `__fixtures__/testV8x.js`: 10 xDrive + 4 RWD; Sofia can swap in real S58 rows):
- **Pass:** A2, A3, A4 (outcome recorded: a car saved as RWD that's really xDrive, 0.50 s quick on the RWD offset, isn't held), A6 (plus a separate guard test), A7, A8, A9, A10.
- **A1: passes, with a spec note.** A run exactly at the RWD median can't have been held under pooled, because the guard keeps groups ≤ 0.6 s from pooled. The test uses an honest run inside the RWD band that the pooled band holds. **Priya: please reword A1.**
- **A5: the held set is invariant under drivetrain, chassis and class filters (pass).** The rank-number half is MP-3 (slice 4) and isn't asserted.
- **A10 (4.0T):** offset −0.322 (n 8), held set [Skip Hickey], the same board-order hash, and the same 480-point grid as `d35411e`.

**Fixture leak check:**
- Lib outputs on the fixture contain no "4.0T", "Audi", "86%" or 4.0T model/variant ids.
- A source test fails if any `src/lib` module imports `src/platforms` or calls `getPlatform()`. This replaces slice 1's one-platform guard.
- Theo's rendered-DOM check on a fixture platform needs a way to boot the app on another platform (routing, slice 6). Not done here.

**R-MR1 (`6fdcc93`):**
- `milltek_res` is removed from `catback_full`.
- `normaliseBuildMap()` (registry `buildRemaps`) moves `catback_full: milltek_res` to `catback`, or drops it if `catback` is taken. It applies to own installed/wishlist and community builds.
- The uniqueness allow-list is empty.

AC results:
1. Pass: one slot, no exceptions.
2. Pass: both maps load as ruled, and every pair resolves.
3. Pass by construction: the card reads `likeCounts[v.id]`, which a test checks. The live count wasn't checked against prod.
4. Pass: the `catback_full` sheet no longer lists it (page text: "8 options", was 9).

The read-only count query for Darrell is `eng/r-mr1-milltek-count.sql`.

**Verification:** `npm test` 101/101. Build OK. Lint: the same 6 problems, none new. Page-text diff vs `d35411e` across every tab, a part sheet and Setup: only the D-4 About line and the `catback_full` row's "9 options" → "8 options".

**Found, not fixed:** the Parts row meta prints a raw variant id ("akra_slip · 8 options" under "Cat-back · full system"). It's in `d35411e` too (`App.jsx` slot meta: `[variantId, pct, opts]`). Copy bug for Theo/Priya.

**Next:** slice 4 (MP-3 whole-board rank under filters, visible) or slice 5 (the `platform` column SQL for Darrell), whichever Priya sequences.

### P1-20, P1-19 on the launch branch, then merged into the platform branch (2026-11-30)

**`feat/visual-v4`** (local, worktree `agent-a5452d407555e4cf8`, on top of `d35411e`):
- `1bea696` refactor(parts): the Parts row sub-line moves to `lib/partsRow.js`, same output.
- `f54e0e1` fix(parts): **P1-19.** The sub-line prints `{brand} {label}` when the line fits 34 chars, else `{brand}`, then the existing trimming. Installed reads `{name} · installed`, or "Installed" with no catalog variant. Enabler and fuel-inert lines use the same name rule.
  - Before → after: "akra_slip · 9 options" → "Akrapovič · 9 options" (8 options on the platform branch after R-MR1); "apr_s1 · 10% run this · 4 options" → "APR · 10% run this · 4 options"; "ds1_srm · gates turbo +243" → "Dyno Spectrum (DS1) · gates turbo +243"; "etspec_tcu · 27% run this" → "ET Spec · 27% run this · 5 options" (the option count now fits).
  - The test walks over 1,000 sub-lines (every slot, every state) and fails on any variant id or slot id token. The four slot ids that are also the UI's part words ("bov", "manifolds", "coilovers", "intercooler", as in "needs intercooler") are allowed.
  - Page-text diff vs `d35411e`: only sub-lines change (50 distinct lines).
- `2c16ce4` feat(board): **P1-20 (MP-3 → A).** The board is ranked once (`boardAll`), and `filterBoard()` chooses what shows.
  - OEM turbo: 01, 02, 03 → **05, 06, 07**.
  - Result line with a filter on: "3 OF 7 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD" (`aria-live="polite"`). Empty and zero-height on All.
  - "All" page text is unchanged. The held and unchecked sets are unchanged under any filter. N MORE counts the filtered list.
  - The YOU row's number is the whole-board place (the same formula Profile uses). Its gap is to the next row up in the filtered list, quoted by its whole-board rank.
  - 375px: one line; 320px: wraps to two; no overflow. Theo to voice-check the line.
- Tests 72/72 (66 + 4 P1-19 + 2 P1-20). Build OK. Lint: the same 6 problems.

**`feat/platform-registry`:**
- `e50dcc4` merges `feat/visual-v4` (no rebase). One conflict, the integrity import line. The merged tests bind the 4.0T from the registry.
- `1260105`: A1 renamed and asserted per R-S3b (offsets ≥ 0.15 s apart; at-median control not held by either offset). A5 now asserts the rank half with `filterBoard`.
- Tests 107/107. Build OK. Lint: the same 6. A10 (the 4.0T matches `d35411e`) passes.
- Page text vs the new launch branch: only the D-4 About line and the full cat-back row's "9 options" → "8 options" (R-MR1).

**R-S3c (2):** the registry test that a split platform's `carTokens` map only single-drivetrain tokens isn't written yet. It lands with the first split platform's tokens, as ruled.

### Theo's voice check on P1-19 / P1-20 (2026-11-30)

**`feat/visual-v4`:**
- `5094245`: result line plural rule. **Note:** this commit's own test run fails (a garbled escape in the assertion). `ef19622` fixes the test; skip `5094245` when bisecting.
- `a8daab0`: `short` names on 38 variants.
- `51eb89d`: `short` "TGK 60mm" on the TGK wastegate. Its commit message describes the effect, which only appears once `4970121` lands.
- `4970121`: sub-line rules (below).
- `b188774`: the result line can only wrap after its "·".

**Platform branch:** `47f97d5` merge (no rebase).
- Conflicts: `src/lib/catalog.js` (kept `catalogFor`) and the `partsRow.test.js` imports.
- The same short names were added to `src/platforms/audi-40t/catalog.js`.
- Catalog pin `165cd7c…` → `ee419349ac8b2164` on purpose; it equals the launch catalog minus R-MR1's one removed duplicate.

**Sub-line rules:**
- Names are tried in order: "{brand} {label}", then `short`, then brand. The first whose whole line fits 34 is used.
- A short or brand shared with another variant in the same slot is skipped.
- Vendor stage names are skipped.
- Enabler lines drop "+N" before they drop the name. "needs" lines drop "%" before they overflow.

**Before → after:**
- "Dyno Spectrum (DS1) · gates turbo +243" (38) → "DS1 · gates turbo +243"
- "TGK Motorsport · supports turbo +243" (36) → "TGK 60mm · supports turbo +243"
- "Brisk Racing · 25% run this" → "Brisk ER12S · 25% run this"
- "49% run this · needs custom map + DP" (36) → "needs custom map + DP"
- The four NGK plugs, which all read "NGK · …", now read 'NGK 0.028"', 'NGK 0.026"', 'NGK 0.024"', 'NGK HR9 0.022"'.
- "Akrapovič · 9 options" on the launch branch; "Akrapovič · 8 options" on the platform branch.

**Result line:** "3 OF 7 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD", singular at N = 1. At 375px it fits on one line. At 320px and 280px it wraps once, at "RUNS · | RANKS". No overflow.

**Not changed (Theo flags for a later pass):** "+243" in enabler lines is a crank-hp-derived whp gain without a unit.

**Tests:** launch 76/76; platform 111/111. Build OK on both. Lint: the same 6 problems. Page text, platform vs launch: only the D-4 About line and the 9 → 8 options row differ.

### Theo's review of the sub-line rules, plus Marcus's §E string fixes (2026-11-30)

**`feat/visual-v4`:**
- `175a672`: shorts "Garrett G40-1150", "Garrett G45-1500", "Nitrous Outlet". **This commit's own test run fails**; `58e5387` turns it green again. Skip `175a672` when bisecting.
- `58e5387`: enabler lines try `{name} · {verb} {slot} +N`, then `{verb} {slot} +N`, then `{verb} {slot}`. The number now outranks the name. "needs" lines drop the % first, then cap as "needs {first} + {k} more".
- `5464a7f`: Marcus §E.
  - Brand "Nitrous Outlet" (was "NOS / Nitrous Outlet").
  - Motul "X-clean" / "X-power" in labels, shorts and notes.
  - The X-power buy link searches "Motul 8100 X-power 10W-60" (it searched "300V Power", a different product line).

**`feat/platform-registry`:**
- `6cc65ee` and `63f0d9b` are merges (no rebase).
- The catalog changes are mirrored in `src/platforms/audi-40t/catalog.js`.
- Catalog pin `b2db749e401efe66`: the launch catalog minus R-MR1's duplicate, checked at each merge.

**Tests:** launch 78/78, platform 113/113. Build OK on both. Lint: the same 6 problems.

**Not done this round:** no page-text diff. My tab-walk script in the session scratchpad was overwritten by Sofia's P1-19 walk. Coverage is the unit tests. A new tab walk is worth running before launch.

### BUG-051 and BUG-052 (2026-11-30, `fix/garage-map-sublines` from `origin/main` @ `e92b358`, local)

**`b239b95` BUG-051:** the Garage build map uses `buildMapSubLine()` (lib/partsRow.js), the P1-19 naming rule:
- installed: `{name} · installed`, or "Installed" with no catalog variant;
- next: `{name} · clears {chip}`, where the chip outranks the name;
- open: `{name} · {pct}% of builds`.

Before → after (stock build):
- "ie_cai · Carbon Fiber Intake" → "IE Carbon Fiber Intake"
- "ds1_srm · 43% of builds" → "DS1 · 43% of builds"
- "ts1 · 49% of builds" → "Turbosmart TS1 · 49% of builds"
- "tgk_wg · 29% of builds" → "TGK 60mm · 29% of builds"
- "apr_dsg · 16% of builds" → "APR DSG Tune · 16% of builds"

`buildMap.test.js` walks every MOD_PATH slot × every variant / none / stale id × installed / next (each chip) / open (4 percentages): no id tokens, nothing over 34.

**`188d00d` BUG-052:**
- The Parts tag chip moves into the row body, on the name line; it wraps under the name when both don't fit.
- Parts and build-map sub-lines wrap only after a "·" (`breakAfterDots`). No ellipsis.
- Measured, stock build, Parts → All with every group expanded:

| Width | Before (e92b358) | After |
|---|---|---|
| 375 | 12/32 clipped | **0/32** clipped, all on one line |
| 320 | 25/32 clipped | **0/32** clipped, 7 on two lines |

  The Garage map has 0/18 clipped at both widths (3 lines wrap at 320). No horizontal scroll. No row under 44px.

**Page text vs `e92b358`, all five tabs:**
- Garage: the 18 map lines change (above).
- Parts: the same lines, but a tag chip's text now comes before its sub-line in reading order.
- Times, Builds, Profile: identical.

**Tests:** 119/119 (113 + 3 BUG-051 + 3 BUG-052). Build OK. Lint: the same 6 problems.

**Found, not fixed (outside this ticket):**
- The Planner screen's map still prints ids: `{r.varId} · {r.reason}` and `{nextRec.variant?.id || nextRec.slot} · buy once, at the goal` in App.jsx. It's the same fix with `buildMapSubLine`; it needs its own ticket.
- Tag chips still clip at their own `max-width:96px` ("LEADERBOARD…", "CONTACT PAT…"). This is pre-existing. Now that the chip has its own line, it could drop the cap.
- The Garage map's price floats right after the text rather than right-aligned. Pre-existing, and more visible now that the names are longer.

**Follow-up `5b3a5f3` (Planner map, same branch):**
- The Planner's rows and its "buy once, at the goal" line use `buildMapSubLine` with a new `plan` kind.
- Rule: the name outranks the reason, because the row's KEEPS / ORPH marker already says why. Order: "{name} · {reason}", then "{name}", then the reason alone.
- Before → after:
  - "ie_cai · buy once, at the goal" → "IE · buy once, at the goal"
  - "ts1 · replaced at the goal" → "Turbosmart TS1 Hybrid"
  - "ds1_srm · survives end-state" → "DS1 · survives end-state"
- The no-id walk now covers every Planner line (every slot × variant / none / stale id × 3 reasons).
- Tests 121/121. Build OK. Lint: the same 6.
- Page text vs `e92b358`: Garage map (18 lines), Planner map (1 line on the stock build); Parts only reordered (chip before sub-line); everything else identical.
- The 96px chip cap and the map price alignment are left for later tickets.

**`881d787` BUG-053 / BUG-054 (same branch):**
- `partsSubLines` / `buildMapSubLines` return the line with ever shorter names (today's line first).
- A new `components/SubLine.jsx` renders nowrap segments split after each "·". It measures its own width (canvas `measureText` on a ResizeObserver) and shows the first alternative whose every segment fits.
- If none fits, the segments may break anywhere (`.seg-break`), so a word is broken but never hidden.
- Hyphens and spaces inside names can't break, because the segments are nowrap. I didn't use U+2011, so DOM text and search are unchanged.
- `breakAfterDots` is retired.

Measured on the demo seed:

| Width | Garage (18) | Planner (13) | Parts (32) | Notes |
|---|---|---|---|---|
| 375 | 0 clipped | 0 | 0 | all on one line |
| 320 | 0 clipped | 0 | 0 | Garage 4 and Planner 5 wrap after a dot |

- At 320 the Planner downpipe row falls back to "ARM Motorsports".
- The last-resort break never fired. No horizontal scroll.
- Tests 121/121. Build OK. Lint: the same 6.
- BUG-055 (Planner reason dropped for long names, "Milltek res") is left open as asked.
- The fix worktree has a real `node_modules` that isn't mine; I left it.

### BUG-055 and BUG-056 (2026-11-30, `fix/map-names-reflow` from `origin/main` @ `6a0f45e`, local)

**`3ed299e` BUG-056:** `.bmap-text{flex:1}` (shared by the Garage map and the Planner), so SubLine measures the row's free width.
- Headless Chrome, demo seed: Garage (18) and Planner (13) at 375 → 320 → 375, and 812×375 → 375×812, each match a fresh load at that width.
- Side effect: the map price now sits at the row's right edge.

**`d8a7b5b` BUG-055 (reason kept):**
- Planner candidates: `{full} · {reason}`, `{short} · {reason}`, `{brand} · {reason}`, then `{full}`, `{short}`, `{brand}`, then the reason alone. SubLine picks the first that fits.
- Planner lines are held to 34 per segment, not per line: they wrap after the "·". **This departs from Theo's whole-line budget; it needs his call.**
- Catalog walk, 119 parts × 3 reasons = 357 lines, chosen with SubLine's rule in the demo Planner column (214px at 375, 159px at 320):

| | 375 | 320 |
|---|---|---|
| Reason kept, before | 277 of 357 | 277 of 357 |
| Reason kept, after | **357 of 357** | **357 of 357** |

- Cost: Planner rows wrap to two lines more often (demo: 9 of 13 at 375, 12 of 13 at 320). 0 clipped, no horizontal scroll.

**`c32646a` BUG-055 (Milltek):** shorts "Milltek w/ res" (milltek_res) and "Milltek no res" (milltek_cb, milltek_nonres). Within 16 characters, and the two still differ. Catalog pin → `756196e9f6694a03`.

**Page text vs `6a0f45e` (demo seed, all tabs + Planner):** only Planner lines change (10 at 375, 8 at 320), e.g.:
- "AWE · survives end-state" → "AWE AirGate Intake · survives end-state"
- "034 Motorsport" → "034 Motorsport · survives end-state"
- "Turbosmart TS1 Hybrid" → "Turbosmart TS1 Hybrid · survives end-state"

The Garage map is unchanged at both widths. The Milltek shorts don't show on the demo seed.

**Tests:** 124/124. Build OK. Lint: the same 6.

**Theo's ruling on BUG-055, built (`4ac01e6`, `36b7178`, same branch):**
- **Planner candidates:**
  - one line within 34 first: `{full} · {reason}`, then `{short} · {reason}`, then `{brand} · {reason}` (brand only when the slot doesn't share it);
  - last resort: the shortest name (short, else full, else brand when the full name is over 34) · reason, wrapped after the "·";
  - a known part never loses its name or its reason; the reason alone is only for a row with no part.
- SubLine has a new `preferOneLine` option, used by the Planner only.
- "survives end-state" → "kept at end-state".
- New shorts: "AWE AirGate", "ARM Catless DP", "TGK BOV Kit". Catalog pin → `e8a6a4028acfd363`.
- **Price / narrow screens:** the price is mono, right-aligned and nowrap. At 359px and below, map rows use gap 7px and padding 6px 8px, and the Planner marker stacks. At 320 the name column keeps 61.7% of a Garage row and 64.6% of a Planner row (Theo asked for ≥ 60%).

**Measured:**

| | 375 | 320 |
|---|---|---|
| Demo Planner, rows on one line | 13 of 13 | 10 of 13 (3 wrap after the "·") |
| Catalog lines on one line (of 357) | 330 | 260 |
| Catalog lines that wrap | 27 | 97 |
| Reason kept | 357 of 357 | 357 of 357 |
| Mid-word breaks | 0 | 0 |

- 67 of the 357 lines have no one-line option within 34 at any width: 34 "buy once, at the goal", 28 "replaced at the goal", 5 "kept at end-state".
- Clipped: Garage 0 of 18, Parts 0 of 32 at both widths.

**Page text vs `6a0f45e`:**
- All 13 Planner lines change (the reason wording, plus names).
- The new shorts also change 2 Garage and 2 Parts lines: "ARM Motorsports · installed" → "ARM Catless DP · installed", and "TGK Motorsport · 21% …" → "TGK BOV Kit · 21% …".
- Times, Builds, Profile: identical.

**Tests:** 125/125. Build OK. Lint: the same 6. The intermediate commit `4ac01e6` also passes on its own (124/124).

**BUG-057 (`de5673c`, same branch):**
- Planner content gets 24px of bottom padding.
- At ≤359px: card gap 6px, price 10.5px, and the stacked Planner marker is 32px.
- SubLine re-measures on `document.fonts.ready` and on `loadingdone`.

**Measurement lesson:** the offline demo build doesn't load IBM Plex Mono or Titillium Web. Its `demo/fonts.css` embeds Barlow and Share Tech Mono, so the app falls back to system fonts. My earlier counts were taken that way. Sofia's harness adds the Google Fonts link. With it added (real fonts), I reproduce her numbers before the fix: Garage 59.8%, Planner clearance −0.4px, and 5 rows wrapped at 320.

After the fix, real fonts:

| | 375 | 320 |
|---|---|---|
| Planner clearance to the nav | 24.0px | 23.8px |
| Garage clearance | 54.5px | 55.0px |
| Min name column, Garage | 62.6% | 61.4% |
| Min name column, Planner | 58.8% | 64.9% |
| Planner rows wrapped | 3 of 13 | 4 of 13 (ARM Catless DP, 034 Motorsport, Michelin PS4S, Turbosmart TS1) |

Rows are at least 51px. Prices don't wrap.

**Tests:** 126/126. Build OK. Lint: the same 6.

**Follow-up worth a ticket:** update `demo/fonts.css` to the v4 fonts, so the demo renders and measures like production.
