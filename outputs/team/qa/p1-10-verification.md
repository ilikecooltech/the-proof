# P1-10 verification: WHP from mods + likely times

Tester: Sofia · Branch `feat/whp-likely-times` · worktree `.claude/worktrees/agent-a7c6a5800c1a9b165`
Specs: `specs/whp-and-likely-times-model.md` (Priya: §Acceptance, build rulings R1–R8, P1-11 rulings S1–S6, QA rulings R9–R15, rulings R16–R23) · `ux/whp-and-likely-times.md` (Theo) · `eng/notes.md` §8 (Jun)

---

# VERIFICATION at `2ba957c` (2026-11-30, 25 commits on `d88c852`, worktree clean, 53 tests): **CURRENT VERDICT**

## Verdict: **PASS.** P1-10 is ready to merge, with deploy still gated on P0-12 (D12 note, not part of this verdict).

The merge condition from `63afc49` (BUG-036) is fixed, and Darrell's ruling that every non-60-130 run is a claim is implemented on every surface I could reach. Nothing regressed on checkable cars, the board or accessibility. The changes since `63afc49` touch only `runChecks.js` and its call sites in `App.jsx` (diff read in full), so the model, cards, widths and earlier axe results stand.

| Check | Result | Evidence |
|---|---|---|
| BUG-036 (`e76e64e`): unchecked 60-130 pre-save line | **PASS** | A6 2.0T, 0.50 s + slip URL typed (not saved): "▲ SAVES AS A CLAIM · We can't check this time for this car yet, so it won't be placed." No "WILL RANK", no "#N". Node: `presaveVerdictConsequence` gives held → "▲ WILL BE HELD", unchecked → the claim line, checked-and-not-held → null (the evidence/placement lines follow). |
| Non-60-130 run cards and chips (`b5e6e35`) | **PASS** | S6 seed, Times: the 0-60 (3.61) and both quarter-miles (11.63, 12.08) read "▲ CLAIM · Claim — only 60–130 runs are checked, so this run stays a claim". The 60-130 runs stay "✓ LOG · Verified by datalog". RS7: the same 3 claims, the 5 60-130 runs ✓ LOG. |
| Garage quarter-mile tile: latest, "▲ claim · @trap" | **PASS** | S6: "1/4 MILE · 11.63 · ▲ claim · @123.9". That's the **latest** (06-28), not the quicker-looking older 12.08 (05-24). sr: "Quarter mile 11.63 seconds at 123.9 miles per hour, your latest claim." It is not labelled "best". |
| Trap chart "You (claim)" | **PASS** | A6 2.0T (an unchecked 60-130 claim), run detail for 8.92: legend "You (claim)", caption "This claimed 60–130 (8.92s) projects to ~… trap". A quarter-mile run's detail plots no "You" point (no 60-130 time), so there's nothing to label. |
| Tune comparison and community trap use checked runs only | **PASS** (code + Node) | `TuneComparison runs={runs.filter(r => !isUncheckedRun(r, myCheckCtx))}`. Community `bestTrapRun` filters `!isUncheckedRun`. Node over all 9 seeded community builds (12 runs): every best and every trap best is a checked 60-130, 0 violations. The seed has no community quarter-mile runs, so the community-trap filter is exercised in Node and unit tests only, not in the UI. |
| Never a best, placed or ranked | **PASS** | `bestCountableRun` admits only checked 60-130 runs. `myBoardRuns` counts 60-130 only. The demo user's best is still the 8.92 60-130 on S6/RS7 ("Your best 8.92s ✓ proven"), never 11.63 or 3.61. |
| Non-60-130 pre-save line (`2ba957c`) | **PASS** | Same form switched to 1/4 Mile: "Only 60–130 runs are checked, so this 1/4 Mile run saves as a claim and won't be placed." |
| Board rows unchanged | **PASS** | Node: the R9 held table re-run at `2ba957c` is identical to `63afc49`/`2709772`. 12 ranked, Skip the only held row (Δ −0.84). |
| RS7 checkable runs unchanged | **PASS** | RS7 with the seed parts: 5 × "✓ LOG · Verified by datalog", "Your best 8.92s ✓ PROVEN", 3 non-60-130 claims. |
| No console errors with runs present | **PASS** | 0 errors across load (8 runs), S6 → A6 2.0T → RS7, opening run details with trap charts, the run form for both types, Times and Garage. |
| axe: Garage and Times | **PASS** | axe 4.12.1, WCAG 2.0/2.1 A+AA. Garage **0** (375, with the quarter-mile claim tile) / **0** (1024). Times **0** (375, with a run detail and trap chart open) / **0** (1024). |
| Tests · build · lint | **PASS** | 53/53 · build OK · lint 6 problems, all pre-existing. |

**Still open, not P1-10 blockers (unchanged from `63afc49`):** BUG-037 (public page Runs tab green dots, pre-existing, P0-04), BUG-038 (P1, pre-existing: the Times hero shows a *held* 60-130 as "✓ PROVEN"; Darrell to place it), BUG-039 (copy), BUG-034/035 (copy). One small observation for Theo, no bug filed: the quarter-mile claim value on the Garage tile is in `--measure` at full opacity. evidence-labels renders claims at 75% with a dashed border elsewhere.

**Housekeeping:** this pass saved nothing. I typed into the run form and cancelled, and changed the car twice in the in-memory stub. I closed port 5181 and restored `.claude/launch.json`. The worktree is untouched and clean at `2ba957c`.

---

# BUG-033 RE-TEST at `63afc49` (2026-11-30, 22 commits on `d88c852`, worktree clean, 49 tests): superseded by `2ba957c` above

## Verdict: **CONDITIONAL PASS.** BUG-033 is fixed as R23 rules. One small gap must land before merge: BUG-036.

Every outcome Darrell's ruling ("treat unchecked runs as claims") asks for holds in the browser on an A6 2.0T and an A7 3.0T. An unchecked run is a claim and never the best run on any surface. It is never placed, never in the percentile and never held. Checkable cars are unchanged, and board rows are unchanged.
- **Condition, BUG-036 (P2): the pre-save line still promises placement.** With 0.50 s and a slip URL typed into Log a run on the A6 2.0T, the form says **"WILL RANK · Datalog attached — enters the OEM turbo board at #1."** After saving, the run is correctly a ▲ CLAIM and isn't placed. So the promise is false, and it's exactly the "would place #N" R23 rules out. `getRunConsequence` only handles `verdict.held` and never `!verdict.checked`. The fix is a single branch, and I'll verify it by diff, with no full re-test.
- **Everything else from the 2709772 pass stands.** Nothing in the model, cards, widths or axe changed (the diff touches only `runChecks.js` and the run-proof call sites in `App.jsx`).

| Check | Result | Evidence |
|---|---|---|
| A6 2.0T: 0.50 s 60-130 with evidence → ▲ CLAIM, not held | **PASS** | Saved to the in-memory stub with a slip URL (the file picker can't be driven; Draggy splits count as the same `hasDatalog` class, and all 5 seeded split-backed runs were checked too). Times: "▲ CLAIM · Claim — we can't check this time for this car yet · 0.5s". No HELD state. Node: `isUncheckedRun` is true for 0.50 s and 8.92 s no-trap runs on all four null-anchor models. A trap run (4.3 @150) is still checked. |
| Never the best run: Garage, Profile, share card, public page | **PASS** | Garage 60-130 tile "— · No sourced stock time yet" (it was "8.92 ✓ proven" at `2709772`). Times "Your best —s". Profile "60–130 est —", "Rank —". Share card "Best run —". Public page preview "Best 60–130 —". |
| Not placed, not in the percentile | **PASS** (promise: BUG-036) | Leaderboard: no YOU row. No "faster than N% of field" line on Times. `myBoardRuns` / `myRank` use `myProof` (unchecked → not proven). |
| A7 3.0T (one 3.0T) | **PASS** | All 6 60-130 runs (5 seeded with splits + the 0.50 s) are ▲ CLAIM with the R23 text. "Your best —s". |
| Screen-reader text "Claim — we can't check this time for this car yet" | **PASS** | Exact string in the badge's accessible text, ×5 on the A6 2.0T and ×6 on the A7 3.0T. |
| RS7: checkable runs unchanged | **PASS** | Same seed on an RS7: the 5 seeded runs are back to "✓ LOG · Verified by datalog", with no unchecked text. The 0.50 s run is checkable and **held** on the Garage ("▲ CHECK · 5.4s quicker than the 5.4–6.6 s estimate for 691 whp"). |
| RS7 with no parts, 4.30 s: still held | **PASS** | Node, via `runChecks.judgeRunFor`: held, model basis, Δ −4.4 vs tol 2.61, `isUncheckedRun` false. The R9 held table re-run at `63afc49` is **identical** to `2709772`. |
| Board rows unchanged | **PASS** | Node: 12 ranked, Skip the only held row (Δ −0.84), same order. UI (demo board): Level 4.03 / Romero 4.10 / FE 4.33 ranked ✓ LOG, Skip held (Δ −0.7 on the demo board), "6 MORE". |
| No console errors with runs present (use-before-define fixes) | **PASS** | 0 errors across load with 8 seeded runs, car switches S6 → A6 2.0T → A7 3.0T → RS7, saving a run, Times / Leaderboard / Profile / public page / Garage. Definition order checked in code: `myBandOffset` 4397 → `myCheckCtx`/`myProof` 4434-4435 → `myBoardRuns` 4439 → `bestRun60130` 4918. |
| axe: Garage and Times | **PASS** | axe 4.12.1, WCAG 2.0/2.1 A+AA, A7 3.0T with 6 claims: Garage **0** (375) / **0** (1024); Times (My runs) **0** / **0**. |
| Tests · build · lint | **PASS** | 49/49 · build OK · lint 6 problems, all pre-existing. |

**Found during this pass:**
- **BUG-036 (P2, the condition above):** the pre-save line says "WILL RANK … at #1" for an unchecked run.
- **BUG-037 (P2, pre-existing, not P1-10):** the public page Runs tab lists every run with a `--verify` green dot and no evidence label. The 0.5 s claim sits at the top in "verified" green. Unchanged since `d88c852`; belongs to the P0-04 label pass.
- **BUG-038 (P1, pre-existing, not P1-10):** the Times hero shows a **held** run as "Your best 0.5s ✓ PROVEN · Verified by time slip" (RS7), while the Garage marks the same run ▲ CHECK. The hero never consults the held verdict, identically at `d88c852`; it's the BUG-001/003/024 family. R23 removed the unchecked case, but the held case remains. It also renders an empty best as "—s".
- **BUG-039 (P3, copy):** the Leaderboard footer counts unchecked claims as "6 claimed times hidden — **no datalog**, no rank", but they have datalogs. The save toast "0.5s LOGGED ✓" uses the verify glyph for "saved". Theo to word.

**Test data / housekeeping:** I saved one 0.50 s run and changed the car three times, all in the demo's in-memory stub on localhost, which resets on reload. No network, no real accounts. I closed port 5181 and restored `.claude/launch.json`. The worktree is untouched and clean at `63afc49`.

---

# FINAL RE-TEST at `2709772` (2026-11-29, 21 commits on `d88c852`, worktree clean, 44 tests): superseded for BUG-033 only

## Verdict at `2709772`: **FAIL (conditional): one new P1 blocker (BUG-033). All eight requested checks PASS.**

Every item the coordinator listed passes, and so do BUG-030, BUG-031 and BUG-032. **But `6508afa` (S2, null stock anchors for 2.0T/3.0T) opened a new integrity gap, BUG-033 (P1).** On the four 2.0T/3.0T models, a run with no trap has no model to be judged against, so it is never held. A 0.50 s 60-130 with any attached datalog becomes ✓ proven, "your best" and Profile #1. At `84b2f5a`, the same run on the same car was held. "Implausible runs must be held, not ranked" is the board's core rule, so I can't sign this off as-is.
- **What turns this into PASS:** either a fix (for example, a model-free plausibility floor for no-anchor models, or treating an unchecked run as a claim, which is BUG-007), **or** an explicit Priya ruling that accepts the exposure under D3-A. User runs don't reach the public board under D3-A, but they do reach the user's own Garage, Profile rank and share card.
- **Re-test:** the fix is small and my harness is ready, so a re-test takes about 15 minutes.
- **Not part of this verdict (per D12 note):** P1-10 deploys only alongside or after P0-12.

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | Owner-Dragy anchors; `npm run calibrate` gives b 1.012, σ 0.100 | **PASS** | `MODELS`: RS6/RS7 8.7, S6/S7 11.5, S8 10.5, A8 12.4 (S1), ETs unchanged, each with a source note. Calibrate: n 6, **b 1.012**, **log σ 0.1000** (n−1; /n 0.0913), C 1401.5, RMS 0.494 s, bias +0.015 s. The 0.65 exponent on these anchors gives RMS 1.569. Two runs are byte-identical apart from `fittedAt`, and the output matches the committed JSON. Tests 44/44. Build OK. Lint 6 problems, all pre-existing. |
| 2 | 2.0T/3.0T: "No sourced stock time yet", never 0 | **PASS** | Node: `likelyTimes` returns `{none:true, whp, whp0}` for a6_20t/a6_30t/a7_20t/a7_30t. `rangeText` → null, `partGain` → `{none:true}`, `p50AtWhp` → null. No 0 or NaN anywhere. UI (A6 2.0T at 375px): live region "Estimated 332 wheel horsepower. No sourced stock time yet."; all four Stage 1 cards "+56 · Est. time gain: No sourced stock time yet". **See BUG-033 for the integrity side effect.** |
| 3 | BUG-030 under R9 | **PASS** | Before/after table below. Model basis holds only fast runs; slow runs carry `slow` and the note. The trap basis is still two-sided (145 mph: +0.7 s and −0.7 s are both held). Every demo S6 run and Jordan Beck are released. S6 with only a G40 at 4.30 s is newly held vs `84b2f5a` (expected under R19, covered by P0-12). Board: 12 ranked, **Skip the only held row** (Δ −0.84, offset −0.322), with the same order at `d88c852`, `84b2f5a` and `2709772`. DEMO_LEADERBOARD: Skip only (Δ −0.66). |
| 4a | Swap cards (R10) | **PASS** (P3 copy issue: BUG-034) | Node, RS7 with XRC5764S fitted: every other turbo reads "N.Ns slower than your XRC5764S" (Pinnacle "0.5s slower"; p50 diff −0.496). With TS1 fitted: XR5756 "0.3s quicker than your TS1 Hybrid", Pinnacle "about the same as your TS1 Hybrid" (−0.050). The fitted part's own card keeps R4 ("2.7s quicker"). UI, S6 seed: SRM "0.2s slower than your Stage 2+", Unitronic "0.1s slower than your Stage 2+". `swapText`: |d| < 0.05 → "about the same". The fitted name omits the brand, which makes some cards ambiguous (BUG-034). |
| 4b | A8 "Not listed for the A8 4.0T · adds 0 hp" | **PASS** | UI: the stub car switched to A8 with APR S2 installed: 411 whp (+63) = 420 + intake/DP/IC/cat-back/resx only. The S2 sheet shows "Not listed for the A8 4.0T · adds 0 hp" on all 3 variants, +WHP "—", no time row, and the fitted APR still shows "In your build" (no crash). Node: A8 + any S2 = 420 crank, + DP 442; S6/S8 + APR S2 still 595; A8 S1 + S2 = 532 (the S1 sets the 450 base, as R16 notes). |
| 5 | BUG-031: measured widths at 375px (R22) | **PASS** | Measured in the browser with **the production fonts loaded** (Titillium Web + IBM Plex Mono, `document.fonts.check` true; see the note below). The 60-130 tile content box is **78.4 px**. All ranges are 1 line with 0 px overflow: `6.3–7.3` 22px **74.1** · `4.7–5.1` 22px **74.1** · `9.4–10.8` 19px **74.6** · `10.9–11.3` 17px **76.3** · `10.4–12.7` 17px **76.3**. `est` sits under the value. Tightest slack is **2.1 px** (9-character ranges). Swap-card values (13px, 136 px box): live "0.1s slower than your Stage 2+" and the worst catalog strings ("about the same as your 4.0T Cast Downpipe Set", "0.4s quicker than your 4.0T Cast Downpipe Set", etc.) are **2 lines, 33.8 px tall, 0 overflow**. Non-swap card values are 1 line at 17px. |
| 6 | BUG-032: the held message quotes the displayed range | **PASS** (P3 copy note: BUG-035) | UI, S6 seed, typing 4.30 into Log a run (**not saved**): "▲ WILL BE HELD · 3.2s quicker than the 6.8–8.3 s estimate for 569 whp", where the Garage shows "est 6.8–8.3". `heldReason` gets `range: likelyRange` at all three model-basis call sites (5229, 5361, 6244). The board call (6152) is trap-basis only. |
| 7 | Xona label exactly "XR5756" | **PASS** | `getVariantById("turbo_upgrade","xona_5657").label === "XR5756"`, `boardTurbo` "XR5756". |
| 8 | axe on Garage, Parts, Planner at 375px and desktop | **PASS** | axe 4.12.1, WCAG 2.0/2.1 A+AA: Garage **0/0**, Parts **0/0**, Planner **0/0** (375 / 1024). Also the S6 Stage 2 part sheet with swap cards at 375px: 0. No console errors in the session. |

**Font note (matters for #5):** the demo entry (`demo/main.demo.jsx` + `demo/fonts.css`) embeds **Barlow / Barlow Condensed / Share Tech Mono**, but the app now uses Titillium Web and IBM Plex Mono, which production loads from Google Fonts in `index.html`. So the demo build and an un-patched harness render the 60-130 value in a system-ui fallback. My first measurement with that fallback came out 0.6 px narrower. For R22 I added production's exact font `<link>` to my QA harness page only (`qa/harness/p1-10/index.html`) and checked `document.fonts`. **The shareable demo build therefore doesn't show production typography.** That's pre-existing, logged under BUG-021's area, and out of P1-10 scope; I'll file it separately if Darrell wants it.

**Harness additions (QA-only, uncommitted, in the main checkout):** `qa/harness/p1-10/measure.js` (Alt+Shift+M). It measures the live 60-130 tile and, in the same tile with the app's own size class, each target string, then restores the DOM synchronously. It also measures every part-card value and the worst-case swap strings. `index.html` now loads the production fonts and `measure.js`. Server 5181 was closed and `.claude/launch.json` restored. Port 5180 belongs to another session and I left it alone.

### R9 before/after held table (the "own item" table requested in R9)
Model basis unless a trap is shown. "SLOW note" = `slow:true`, not held, and the Garage note applies.

| Run | Time | `d88c852` (old model, two-sided) | `84b2f5a` (fitted, two-sided) | `2709772` (R9, P1-11 anchors) |
|---|---|---|---|---|
| Demo S6 (seed user) 03-14 | 10.41 | **HELD** (exp 7.60, Δ +2.81, tol 2.28) | **HELD** (6.77, +3.64, 2.03) | ok + **SLOW note** (7.54, +2.87, 2.26) |
| Demo S6 04-02 | 9.88 | ok (Δ +2.28 = tol) | **HELD** (+3.11) | ok + **SLOW note** (+2.34) |
| Demo S6 05-10 | 9.71 | ok | **HELD** (+2.94) | ok (+2.17) |
| Demo S6 06-07 | 9.24 | ok | **HELD** (+2.47) | ok (+1.70) |
| Demo S6 06-21 (the BUG-030 run) | 8.92 | ok | **HELD** (+2.15) | ok (+1.38) |
| Jordan Beck (S6 Stage 1) | 10.94 | ok (8.67, +2.27, 2.60) | **HELD** (8.19, +2.75, 2.46) | ok (9.37, +1.57, 2.81) |
| Dmitri Volkov (RS7) | 4.38 @152.6 / 4.52 | ok / ok | ok / ok | ok / ok |
| Priya Raghavan (S7) | 5.94 @139.8 / 6.11 | ok / ok | ok / ok | ok / ok |
| Marcus Hale (S6) | 9.36 @122.9 | ok (trap) | ok | ok |
| Tomás Iglesias (S8) | 5.12 @145.2 | ok (trap) | ok | ok |
| Hannah Oyelaran (RS7) | 5.41 @142.7 / 5.58 | ok / ok | ok / ok | ok / ok |
| Ken Nakashima (S7) | 9.12 @124.6 | ok (trap, Δ +0.56) | ok | ok |
| Beatriz Nunes (RS6) | 8.47 @126.8 | ok (trap) | ok | ok |
| Colin Frazier (A8) | 7.85 | ok (Δ −2.59, tol 3.13) | ok | ok (Δ −2.58, tol 3.13) |
| S6, only G40-1150 entered (GP-1) | 4.30 | **HELD** (7.06, −2.76, 2.12) | ok (6.09, −1.79, 1.83) | **HELD** (6.68, −2.38, 2.01): newly held vs `84b2f5a`, R19 / P0-12 |
| S6, no parts (GP-1) | 4.30 | **HELD** | **HELD** | **HELD** (11.5, −7.2, 3.45) |
| RS7, no parts (GP-1) | 4.30 | **HELD** | **HELD** | **HELD** (8.7, −4.4, 2.61) |
| S6 G40 with a trap | 4.30 @150 | ok (trap Δ −0.18) | ok | ok |
| **Board rows (trap basis), 17 rows** | — | 12 ranked, Skip held, 4 no-time | identical | **identical**; Skip Δ −0.84 |

**Net change for Darrell (D12):** vs the shipped baseline `d88c852`, R9 **releases** one run the old app held (the demo S6's 10.41, now noted as slow). It holds **no additional real user run**, and the G40-only 4.30 is held at both ends (the BUG-029 class, which P0-12 fixes). Board rows are unchanged.

### New findings at `2709772`
- **BUG-033 (P1, blocker): runs on 2.0T/3.0T models are never checked.** See `bugs.md`.
- **BUG-034 (P3):** swap cards name the fitted part without its brand. "slower than your Stage 2" could be SRM or Unitronic, and "Catless Race DP" could be ECS or ARM.
- **BUG-035 (P3):** the held line's gap is measured from the midpoint, but the line quotes a range. "3.2s quicker than the 6.8–8.3 s estimate" sits next to a lower end only 2.5 s away. Theo owns the final copy (R12).
- Not P1-10: the Garage title reads "A8 4.0T 4.0T TFSI" / "A6 2.0T 2.0T TFSI" (label + engine both carry the displacement); I'll take it to Theo. The demo build doesn't use the production fonts (note above).

---

# Earlier passes (superseded by the final re-test above)

## Verdict at `84b2f5a`: **FAIL (conditional).** The model, calibration and part cards pass. Two blockers stop the merge.

The maths is right. The calibration reproduces, the stock anchors hold, every monotonic and integrity invariant holds on a grid wider than the spec's, Skip's held state is unchanged, both of Jun's open findings are fixed, and the part cards now show each part's own effect without ever going negative. Blocking:
1. **BUG-030 (P1).** The new model basis changes **who is held** among user runs. The demo user's datalog-proven 8.92 s run goes from ranked ✓ (baseline `d88c852`) to held, "2.1s slower than the 6.77s model". Re-confirmed in the UI at `84b2f5a`. The spec says changing who is held needs its own item.
2. **BUG-031 (P2, UI AC "checked at 375px").** The Garage 60-130 range wraps at the en dash at 375px ("6.3–" / "7.3"). Re-confirmed at `84b2f5a`.

Not blocking: BUG-032 (the held reason quotes the model as one 2-dp number). Dani's GP-1 case (BUG-029) is **real but predates P1-10**. A swap-sign issue I found at `02b8fcd` (a weaker sibling variant read "under 0.1s" quicker) is **fixed at `84b2f5a`** by `partGain` (ruling R4), so I haven't filed it.

### Coordinator re-checks at `84b2f5a`
| Check | Result | Evidence |
|---|---|---|
| S8 DP + intake + custom tune stays 562 crank | **PASS** | `buildCrankTotal` = 562 (476 whp, p50 8.36). It was 520 at `7ef468b`. |
| A8 + custom tune stays 420 | **PASS** | 420 for all 5 `ecu_custom` variants (p50 11.50). It was 450 at `7ef468b`. |
| sr line "Estimated 60 to 130 between X and Y seconds." | **PASS** | UI: tile sr text "Estimated 60 to 130 between 6.3 and 7.3 seconds."; live region "Estimated 569 wheel horsepower. Estimated 60 to 130 between 6.3 and 7.3 seconds." The same string is at `App.jsx` 5090, 5679 and 6549. |
| No "likely" user-facing | **PASS** | Searched the rendered Garage and Parts at 375px: no matches. In `App.jsx` source the word appears only in identifiers and comments. |
| Already-fitted part card shows the part's own effect | **PASS** | UI, S6 seed: fitted APR Stage 2 "1.8s quicker" (`partGain` 1.768). Node, RS7 1,000: fitted TS1 2.0s (2.005). |
| Swap card (replaces another variant in its slot) shows the part's own effect | **PASS** | UI: SRM S2 "1.6s", Unitronic S2 "1.7s" while APR is fitted (1.650 / 1.715). Node: with XR6564S fitted, the Pinnacle card reads 2.0s (1.960), not negative. 480,000 random `partGain` calls (10 models): 0 negative, 0 NaN. |
| Deltas under 0.05 s show "under 0.1s" | **PASS** | `gainText`: 0 / 0.0499 / −0.4 / NaN → "under 0.1s"; 0.05 / 0.051 / 0.149 → "0.1s quicker". UI: S8 DP+CAI custom-tune case gives 0.000, which shows "under 0.1s" (card hidden anyway at hp 0). |
| Tests · calibrate · probe | **PASS** | 34/34. Calibrate: b 0.887, RMS 0.385 s, σ 0.0702, C 1401.5, n 6, matches the committed JSON. My Node probe output is byte-identical to `02b8fcd`. |
| axe | **PASS** | Stage 2 part sheet at 375px: 0 violations. Earlier Garage, Parts and Planner passes: no markup changes since `02b8fcd`. |

**Product note on R4 (for Theo/Priya, not a bug):** a swap card now answers "what this part does", not "what swapping does". With an XR6564S fitted, the Pinnacle card says "2.0s quicker", but swapping to it would make the car about 0.45 s *slower*. The card should probably say what it measures (for example, "vs. no turbo").

### How the branch moved during QA
I first tested `7ef468b` (the 6 commits I was asked for). `1e0dd5b`, `02b8fcd`, `15e19ae`, `b49fca2` and `84b2f5a` landed during the pass. Sections 1–5 below were run at `7ef468b`/`02b8fcd`, and every result that could have changed was re-run at `84b2f5a` (table above). `84b2f5a` changed no CSS, nothing in `judgeMyRun`, and nothing in `integrity.js`. Note that `b49fca2` (`projection_compared` in-range against the shown range) was code-read only: it is analytics, with no UI.

---

## 1. Tests and calibration

| Check | Result |
|---|---|
| `npm test` | **PASS** at every SHA: `7ef468b` 28/28 · `02b8fcd` 30/30 · **`84b2f5a` 34/34** |
| `npm run calibrate` (run with `--out` to the scratchpad, so the committed JSON was never touched) | **PASS.** n 6 (Level, FE, Skip, Neil, Marcus J., Fdot) · **b 0.887** · **RMS 0.385 s** · bias +0.046 s · log σ 0.0702 (n−1) / 0.0641 (/n) · **C 1401.5**, σ_C 1.5%, n_C 12 · the 0.65 exponent: RMS 0.970 s · loss check: 560 crank → 474 whp (ref 476) |
| Reproducible | **PASS.** Two runs are byte-identical apart from `fittedAt`, and both match the committed `timeModel.calibration.json` |
| Gate (n = 4; b outside [0.75, 1.25]) | **PASS** (covered by the calibration tests; exit non-zero, JSON untouched) |
| `npm run lint` | 6 problems (5 errors, 1 warning). Same as Jun's count: all are pre-existing and none is in a touched file. BUG-019 is still open. |
| `npm run build` | **PASS** (the chunk-size warning only). Note: it rewrote the git-ignored `dist/` in the worktree. |
| Board data moved verbatim | **PASS.** `LEADERBOARD`/`MODELS`/`TRAP_TABLE`/`trapForTime`/`timeForTrap` in `boardData.js` diff clean against `d88c852:src/App.jsx`. `integrity.js` is unchanged. |

## 2. Stubbed demo build, 375px and desktop

**Harness:** `outputs/team/qa/harness/p1-10/` (`vite.qa.p110.config.mjs`, `index.html`, `main.p110.jsx`). It is the demo stubs + axe, and boots the **worktree's** `App.jsx`. It is uncommitted and nothing is in the worktree. I added a temporary `demo-qa-p110` entry to `.claude/launch.json` and removed it afterwards (restored byte-for-byte). I started port 5181 and have closed it. Port 5180 (`demo-qa`) was already running from another session and I left it running. The baseline was compared on 5180 (main checkout ≈ `d88c852`).

| Item | 375px | Desktop | Notes |
|---|---|---|---|
| Stock whp, every model | PASS (Node) | n/a | `toWhp` is the only conversion. a6/a7 2.0T 197 · 3.0T 249 · S6/S7 **375** · RS6/RS7 **474** · A8 **348** · S8 **438** · 1,000 → **870** · 1,167 → **1020**. Stock p50 equals `t60130` exactly for all 10 models. UI spot checks: S6 Stage 2 build 569 (+194), RS7 646 crank 551 (+77), RS7 1,000 crank **870 (+396)**. Edit car shows the same whp as Garage. |
| 1,000-crank RS7 (CAI, DP, FMIC, cat-back, resx + **TS1 + FRA manifolds**) | **FAIL (layout only)** | PASS | Garage: `870 +396`, `4.7–5.1 est`, sr "Estimated 60 to 130 between 4.7 and 5.1 seconds." Node: p50 **4.903**, raw 4.676–5.140, wide false, nearby 8, **ET 9.49 @ 147.8 mph**. At 375px the range wraps (BUG-031). **ET tile not seen in the UI:** the demo user has a measured 11.63 @ 123.9, and the tile correctly prefers measured. ET is confirmed in Node and by reading the code path. |
| S8 APR Stage 1 | PASS (Node) | — | crank 532, whp 449, **+11 whp**, p50 **8.804**, **8.2–9.5**, wide. Not driven in the UI: it needs an S8 with a single part, which is ~15 removals on the seed. |
| Part cards | PASS with one bug | PASS | TS1 on a 646-crank RS7: "+279 whp", "60-130 · est. gain **2.2s quicker**" (model 2.239). Quarter-mile "—": correct, because the before-build has no ET. FRA manifolds at 956 crank: +40, 1/4 **0.1s**, 60-130 **0.2s** (model 0.13 / 0.208). **Departure 3 verified:** after fitting, the TS1 card still reads 2.2s (and 2.0s once FRA was in: 690 → 1,000). At `02b8fcd`, a weaker sibling variant produced a negative delta labelled "under 0.1s". **Fixed at `84b2f5a`** (see the re-check table). |
| Garage | FAIL (BUG-031, BUG-030) | PASS | `est` suffix, range at 0.1, measured run at 2 dp with ✓ and sub-line `est 6.8–7.9`. Few-runs note: shown at 569 whp (wide), hidden at 870 (not wide). |
| Parts | PASS | PASS | Gains are proportional only (TS1 310 crank → +279). Stage headers in whp. No loss line (Theo-only, see §6). |
| Planner | PASS | PASS | Empty state verified **in code only** (`survive to {toWhp(goalHp)} whp`, which needs an empty build). Goal shown as 645 whp = `toWhp(750)`. `PROVEN DONOR` still present (Theo-only, not built). |
| "Few real runs at this power yet" | PASS | PASS | Shown for the S6 at 569; hidden for the 1,000 RS7; Node `wide:true` for stock RS7. |
| Screen-reader text | PASS (text) | PASS (text) | Visible range and `est` are `aria-hidden`. sr-only: "Estimated 60 to 130 between X and Y seconds." Live region: "Estimated 870 wheel horsepower. Estimated 60 to 130 between 4.7 and 5.1 seconds." No dash is exposed to AT. **Not run with a real VoiceOver/NVDA:** this session has no screen reader. The copy at `02b8fcd` follows ruling R8 ("estimated"), not Priya's AC wording ("Likely…"). |
| Console | PASS | PASS | No errors or warnings during the whole session. |

## 3. Integrity-plan §E (independent probe, `probe.mjs` in my scratchpad)

| Case | Result |
|---|---|
| **E1/E2 Projection never held.** 4.0T × whp 300–1,300 × {p25, p50, p75, **and the displayed rounded ends**}: model basis, trap basis via `trapForTime(t − offset)`, and the **shown rounded trap** paired with each end; `p75 − p50 < 0.6` where a trap is shown | **PASS**: 0 held (offset −0.322) |
| E3 Same offset instance | PASS (code): `myBandOffset = trapOffset(liveLeaderboard, timeForTrap).offset` feeds `likelyTimes`, `judgeMyRun`, the pre-save consequence and `verifiedField`. Not exercised with a live board change. |
| E4 One model | PASS: no `Math.pow(ratio` or inline `hp/(base+hp)` at `02b8fcd`. Card deltas equal the p50 differences (§2). |
| E5 Projection is never evidence | PASS (code): `likely` is read only by the tiles, the profile stat (`60–130 est`), the live region, `modelTime` in `judgeTime`, and `projection_compared`. It never reaches `rankBoard`, `verifiedField` or `myRank`. |
| **E6 Held set unchanged.** Board (sheet rows) | **PASS.** Ranked 12, **held: Skip Hickey only** (4.71 @ 140.57, Δ −0.84, expected 5.55, offset −0.322; exactly the spec's figure). noTime 4. |
| **E6 Held set unchanged.** User runs (model basis) | **FAIL: BUG-030.** |
| E7 Laundering / snapshot | Still FAIL (BUG-011). Seen live: the same 8.92 run is ranked on the 646-crank RS7 and held on the 1,000-crank RS7. |
| E8 Units in the held reason | PASS: "… model for **569 whp**" and "for **870 whp**" match the Garage tile. Format issue: BUG-032. |
| **E10 Monotonic** | **PASS.** All 10 models × 1,001 whp steps × {p25, p50, p75, displayed lo, displayed hi}: 0 increases. Hull departure 1 holds on the displayed values too. **Adding one part to a built car:** 30,000 random 1–6-part builds × every unfitted variant × 10 models = **3,224,034 checks**. At `7ef468b`: 5,030 violations, all S8 + `ecu_custom` (Jun's finding). At `1e0dd5b`: **0**. |
| Parts order preserved | PASS (test at every stage, every 4.0T model; `toWhpGain` is monotone) |
| E11 Stock whp | PASS (§2) |
| E12 Gate | PASS |
| Departure 2 (round to nearest 0.1) | Accepted: it matches Priya's tables. The display ends were included in E1/E10, with 0 held and 0 non-monotonic. |

## 4. axe-core 4.12.1 (WCAG 2.0/2.1 A + AA)

| Screen | 375px | 1024px |
|---|---|---|
| Garage (RS7 870 whp, held run card) | **0** violations | **0** |
| Parts (list) | **0** | **0** |
| Parts with the Turbo sheet open | **0** | not run |
| Planner | **0** | **0** |

## 5. Jun's open findings and Dani's GP-1 case

| Finding | At `7ef468b` | At `1e0dd5b`+ |
|---|---|---|
| S8 DP + intake (562) + 0 hp custom tune | **Reproduced:** 562 → 520 crank, 476 → 438 whp, p50 8.36 → 9.00. The part-card delta is −0.64 (hidden only because the card needs hp > 0) | **Fixed:** stays 562 / 476 / 8.36 |
| A8 + any 0 hp tune = +30 crank | **Reproduced:** 420 → 450, p50 11.50 → 10.76, for all 5 `ecu_custom` variants; A8 DP 442 → 472 | **Fixed:** stays 420 / 11.50. **Still true for stated-gain tunes** (A8 + APR S1 = 450 + 82 = 532, not 502). That is ruling R6a by design: noted, not filed. |
| **GP-1 (Dani): a 4.3 s run with no parts entered** | **Real, held:** RS7 Δ −4.1 vs tol 2.52; S8 Δ −4.7; A8 Δ −7.2; S6/S7/RS6 likewise. "Custom" tune changes nothing (0 hp). | same → **BUG-029** |
| GP-1: a 4.3 s run with a G-series turbo entered (G40-1150, ± custom tune, nothing else) | RS6/RS7 not held (Δ −1.0/−1.13 vs 1.59/1.63) · S6 not held · **S7, S8, A8 held** (Δ −1.98/−2.12/−2.39 vs 1.88/1.93/2.01) | same |
| GP-1: a full G45 build (turbo, custom, port, manifolds, flex, HPFP, IC, DP, CAI) | S8/A8/S7/RS7 at 4.30–4.96: **none held** | same |
| GP-1 with a trap entered (4.3 s @ 150) | Trap basis, Δ −0.18: **not held**, whatever parts are entered | same |

GP-1 is **not a P1-10 regression**: at stock, the old and new models both return `t60130`. But Priya's monotonic invariant makes it worse for partial builds: the fitted b brings p50 down, so 30% of p50 shrinks and the fast side of the window narrows. Details in BUG-029.

## 6. Spec conflicts, for Priya/Theo (not bugs)
Jun followed Priya. Each of these was confirmed present in the build:
- Fixed loss "10% + 30 hp". No per-build `LossNote` and no "ALSO CHANGES DRIVETRAIN LOSS" line (Theo A1/A2, §3).
- Suffix `est`, not `likely`. Since `02b8fcd` (R8) the sr text says "Estimated…", which differs from **Priya's own** AC wording "Likely 60 to 130 between…". Priya should update the AC.
- P25–P75 band (Theo assumed ~80%, A5). Theo's explainer copy needs "about half".
- No 0-60 (Theo A3).
- The part card shows a single p50 delta ("2.2s quicker"), not a gain range (Theo §4.2). The label reads "EST. GAIN", not "LIKELY GAIN".
- Not built (Theo-only): the Planner "At the goal" block, the `<details>` explainer, retiring `PROVEN DONOR`.
- Rounding to the nearest 0.1, not outward (Theo rule 3, Jun departure 2).

## 7. Decisions needed
- **Darrell/Priya:** BUG-030. Either (a) accept that P1-10 changes the held set for user runs and ship it as its own board-visible change, or (b) keep the old `calcSpeeds` time as the **held** basis until a `modelTolerance` item lands, or (c) hold only on the fast side for model-basis runs (a slow run is never a units error that helps the cheater).
- **Priya:** GP-1 (BUG-029). Model-basis holds on builds with ≤ 1 power part; see the options in the bug.
- **Priya:** A8 + a stated-gain tune still adds +30 to the block base (R6a). Confirm that this is intended.
- **Theo/Priya:** R4 swap cards show the part's own effect ("vs. an empty slot"), not the swap's effect. Should the card label say so?
