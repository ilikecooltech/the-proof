# Spec: WHP from mods, and likely times (P1-10)

Owner: Priya · Builder: Jun · Tester: Sofia · Data follow-up: Marcus (P1-11) · Status: **Verify** (built on `feat/whp-likely-times`, not pushed; one fix outstanding, see Build rulings R6a). Darrell's ask (2026-11-29): "update the logic for the whp based on the mods and likely times."

## Problem (evidence)
- **WHP is a flat 15%** (`src/lib/units.js` `DRIVETRAIN_LOSS`). The file says this is a shorthand: real loss is a fixed part plus a proportional part.
- **The time model is uncalibrated.** `calcSpeeds()` (`App.jsx:1816`) uses stock × (base/new)^0.40 for 0-60 and ^0.65 for 60-130. Nobody has checked these against real runs. `integrity.js` says the model predicts 5.63 s for a 1,000 hp RS6, while the board runs 4.0–4.4 s.
- **There are three time models, and they disagree.** Besides `calcSpeeds`, the part card computes its own "1/4 Mile Est. −Xs" and "60–130 Est. −Xs" as `t × hp/(base+hp)` (`App.jsx:4107`, `4112`).
- **The anchor bug.** For S6/S7/A8/S8 with a tune, `baseHp` becomes 450 (`App.jsx:5425`), but the time is still anchored on that model's own stock time. The S8 has 9.0 s at 520 hp, so the ratio is 450/532 when it should be 520/532. A Stage 1 S8 gains about 1 s for +12 hp.
- **The time is a single falsely precise number** (`8.40`). It is shown as the Garage headline (`App.jsx:6121`) and in the screen-reader summary (`7556`).
- **0-60 is computed but never displayed.** No `speeds.t060` read exists in `src/`.

## Decisions in this spec
| # | Decision | Why |
|---|---|---|
| 1 | Use **WHP = crank × 0.90 − 30**. It is one stated assumption: "10% + 30 hp, Mustang-dyno basis". | It reproduces the only independent reference pair (stock RS7: 560 crank → 476 whp) at **474** (−0.4%). It uses round numbers a user can check. |
| 2 | TCU tune, built transmission and dyno type **do not change** the loss in v1. | A TCU tune changes shift logic and torque limits, not parasitic friction. Dyno type is a measuring convention, not a car property, so we pick one (Mustang) and say so. Every top board car runs a TCU tune, so there is no contrast in the data to fit a TCU effect. |
| 3 | 60-130 = **t₀ × (whp₀ / whp)^b**, anchored on each model's own stock (whp₀, t₀). **b is fitted** on the board. The provisional value is **0.89**. | The anchor keeps stock times exactly unchanged. The fitted b cuts the error from 0.97 s to 0.39 s RMS (see Calibration). |
| 4 | Show a **likely range (P25–P75)** rounded to 0.1 s, and widen it where the board has few runs. | Residual σ is about 7% in log terms, and n is small. |
| 5 | Show an **ET and trap estimate only where ≥3 trap-carrying board runs sit within ±0.75 s** of the build's likely 60-130. | ET × trap is tight on the board (σ 1.6%, n = 12). The low-power end rests on two rows and on contradictory stock figures (see Findings). |
| 6 | The projected trap is derived **from the projected time through integrity's own curve and offset**. | This makes the projection and the plausibility band agree by construction (requirement 3). |
| 7 | Drop the 0-60 projection, and route all three time models through one module. | 0-60 isn't shown, and the board has no 0-60 data to calibrate it. One model per number. |

## 1. WHP model
- In `units.js`: `LOSS_PCT = 0.10` and `LOSS_FIXED_HP = 30`.
  - `toWhp(crankTotal) = round(crank × 0.90 − 30)`. **Totals only.**
  - **New `toWhpGain(crankDelta) = round(delta × 0.90)`.** The fixed loss is paid once per car, never once per part.
  - `toCrank(whp) = round((whp + 30) / 0.90)`.
  - `LOSS_LABEL = "10% + 30 hp"`.
  - units.js stays the only file that converts crank to whp.
- **Call-site audit (Jun).** Every `toWhp(` call on a delta switches to `toWhpGain`. These are: `4097`, `4101` (torque: proportional only), `4364`, `4546`, `4552`, `4603`, `6109`, `7363`, `7381`, `7446`. Totals and ceilings (`4363`, `4543`, `6107`, `whpCeiling`, …) stay on `toWhp`.
- **Copy** (`App.jsx:3685`): "Wheel figures are crank less 10% and 30 hp drivetrain loss (4.0T AWD, Mustang-dyno basis)." This is still one sentence and one assumption.
- **Headline gain = shown total − shown stock** (`toWhp(total) − toWhp(model.hp)`). This fixes the S8 case, where the Garage shows "+70" but the total moves by 10.
- **Floor:** `totalHp = max(model.hp, normalised total)`. Today an S8 with only `ecu_custom` (0 hp) drops from 520 to 450.

Expected stock whp (Sofia checks these exact values):

| Model | Crank | Today (15%) | New |
|---|---|---|---|
| RS6 / RS7 | 560 | 476 | **474** |
| S8 | 520 | 442 | **438** |
| S6 / S7 | 450 | 383 | **375** |
| A8 4.0T | 420 | 357 | **348** |
| 1,000 crank build | 1000 | 850 | **870** |
| 1,167 crank (SRM1000 back-calc) | 1167 | 992 | **1020** (+2.8%) |

**Do the reference points still hold?** Stock RS7 476 → 474: yes. SRM1000 992 → 1020 (+2.8%): yes within ±5%, but this point is **circular**. Its 1,167 crank figure was back-derived from 992 using 15% (units.js comment). No fixed + proportional model can hit both points exactly unless the fixed part is 0, so the SRM1000 point cannot validate any loss model. We need a real crank/wheel pair (Unknown U2).

## 2. Likely times

### Calibration data and method (reproducible)
- **The board has no dyno numbers.** The only measured power proxy is trap speed.
- **Trap-implied power ratio:** whp/whp₀ = (trap/trap₀)³, Hale's cube law. Weight cancels out, and so does the loss model.
- **trap₀ = C / et₀**, where `et₀` is the model's stock ET (`MODELS`) and **C = mean(ET × trap)** over every board row that has both. Today C = **1401** (σ 1.6%, n = 12).
- **Fit:** X = 3·ln(trap₀/trap), Y = ln(t/t₀). Least squares through the origin gives b = ΣXY / ΣX². σ = RMS of (Y − bX).
- **Rows used:** rows with t60130 and mph, whose `car` maps to a `MODELS` id. Today there are 6: Level, FE, Skip, Neil, Marcus J., Fdot. The S5 and A5 rows have no `MODELS` entry. They still count toward C and the integrity offset.
- **Gate:** the script fails (non-zero exit, previous constants kept) if n < 5 or b falls outside [0.75, 1.25]. Physics with constant power and no drag gives b = 1.
- **DA is ignored in v1.** The range absorbs it.

**Hand fit (provisional; the script is authoritative):**

| | b | RMS error | Bias | Log σ |
|---|---|---|---|---|
| Today (b = 0.65) | 0.65 | **0.97 s** | 0.87 s too slow | — |
| Fitted | **0.886** | **0.39 s** (0.28 s without Fdot) | ≈0 | **0.070** |

Sensitivity: using C&D's stock RS7 trap (123 mph) instead of the ET-derived 117.7 gives b = 1.07 with the same σ. Either way, 0.65 is wrong.

### Output
- `p50 = t₀ × (whp₀/whp)^b`, where whp₀ = `toWhp(model.hp)` (the **model's own** stock, not 450).
- **Range:** P25/P75 = p50 × exp(∓0.674·σ), which is about ±4.7% today.
- **Few runs:** if fewer than 3 board 60-130 rows sit within ±0.75 s of p50, widen to ×1.5 σ and show "Few real runs at this power yet".
- **Display** (amended by R8): the Garage tile shows `4.7–5.1` with `est`. The sr-only text reads "Estimated 60 to 130 between 4.7 and 5.1 seconds." No user-facing "likely".
- **ET/trap estimate:** `trap = trapForTime(p50 − offset)` and `ET = C / trap`. Shown only under decision 5. Otherwise show "—" and "Not enough real runs at this power".
- **Part card deltas** (`4107`, `4112`) = p50(current build) − p50(build + this part). For a swap, see R10. The ET delta is hidden when the ET estimate is hidden.

Expected RS7 values with provisional constants (b 0.886, σ 0.070; Jun regenerates this table from the script):

| Build (crank) | whp | Today 60-130 | New p50 | Likely |
|---|---|---|---|---|
| Stock 560 | 474 | 8.40 | 8.40 | 7.8–9.0 (few runs) |
| APR Stage 1 645 | 551 | 7.66 | 7.35 | 6.9–7.8 (few runs) |
| Stage 2 ≈760 | 654 | 6.89 | 6.31 | 5.9–6.7 (few runs) |
| 1,000 | 870 | 5.74 | 4.89 | 4.7–5.1 · ET ≈9.5 |
| 1,250 | 1,095 | 4.98 | 3.99 | 3.8–4.2 · ET ≈9.0 |

Board check: Marcus J. (≈866 whp trap-implied) ran 5.04, and Level (≈1,090) ran 4.03.

## 3. Consistency with integrity
- The projection reads the **same** `offset` instance as the board: `trapOffset(liveLeaderboard, timeForTrap)`, computed once and passed in.
- `judgeTime` model basis: `modelTime = p50`. The tolerance (≥1.2 s) is always wider than the range half-width, so a projected time never holds itself.
- Trap basis: each shown (time, trap) pair is built from the same curve, so delta ≈ 0. Where a trap is shown, `p75 − p50 < TRAP_TOLERANCE_S` must hold.
- **Not changed here:** `TRAP_TOLERANCE_S`, `modelTolerance`, `TRAP_TABLE`. Changing who is held is a board-visible change and needs its own item.

## Build notes (Jun)
1. Move `LEADERBOARD`, `MODELS`, `TRAP_TABLE`, `trapForTime` and `timeForTrap` out of App.jsx into `src/lib/boardData.js` (pure, importable from Node). The `leaderboard-sync` diff must land first (P0-06).
2. Create `src/lib/timeModel.js`: `likelyTimes({modelId, crankTotal, offset, board}) → {p25, p50, p75, wide, et, trap}`. It is the only time model. Delete `calcSpeeds`' 0-60 and the inline card formulas.
3. Create `scripts/calibrate-times.mjs`. It is Node with no dependencies, and takes an optional path to a JSON export of the Supabase `leaderboard` table. It writes `src/lib/timeModel.calibration.json` with `{b, sigma, C, sigmaC, n, rows, dataHash, fittedAt}` and prints the residual table.
4. Create `src/lib/timeModel.test.js` with `node --test` (no new dependency). Add the npm scripts `test` and `calibrate`. The units.js comment refers to a "unit suite" that doesn't exist, and this file becomes it.

## Edge cases
1. **Non-RS tuned (S6/S7/A8/S8):** time anchors on the model's own stock, and the total is floored at stock (§1).
2. **Non-4.0T models (2.0T/3.0T):** new loss applies; time model unchanged in behaviour but always "few runs" wide; ET hidden.
3. **Clamp:** `trapForTime` clamps at 12.0 s/109 mph and 2.0 s/190 mph; ET/trap hidden outside the table.
4. **Live board empty or Supabase down:** the constant board is the fallback, and the offset becomes 0 below `MIN_CALIBRATION_SAMPLE`, as today.
5. **Calibration JSON missing or invalid:** fall back to b = 0.886, σ = 0.07, C = 1401, compiled in, and log it once.
6. **Fuel parts without a tune:** still inert (`calcTotals` unchanged).

## Acceptance criteria
- [ ] **Stock whp** matches the table in §1 exactly. RS7 is within ±2 of 476.
- [ ] **Invariant:** for every model and every catalog variant, `toWhp(base) + toWhpGain(d)` is within ±1 of `toWhp(base + d)`.
- [ ] **Parts order preserved:** the staged-list order by gain (every stage, every 4.0T model) is identical before and after. Only ties caused by rounding are allowed.
- [ ] **Stock times unchanged:** for every `MODELS` row, p50 at stock is within ±0.01 s of today's `t60130`.
- [ ] **Monotonic:** over whp 300→1,300 in 1-hp steps, for every model, p25, p50 and p75 never increase. Adding any single part never lowers total whp or raises p50.
- [ ] **Integrity:** for every 4.0T model, on that grid, `judgeTime({t60130: pXX, modelTime: p50, offset})` is never held, for pXX in {p25, p50, p75}. Where a trap is shown, `judgeTime({t60130: pXX, mph: trap(pXX), offset, timeForTrap})` is never held, and `p75 − p50 < 0.6`.
- [ ] **Reproducible:** `npm run calibrate` on the current board prints n = 6, b within 0.05 of 0.886, σ within 0.01 of 0.070, and C within 5 of 1401. Running it twice gives byte-identical JSON apart from `fittedAt`.
- [ ] **Gate:** a fixture with n = 4, or with b forced outside [0.75, 1.25], exits non-zero and leaves the JSON unchanged.
- [ ] **Single model:** `grep -n "Math.pow(ratio" src/` and the inline `t × hp/(base+hp)` both return nothing. The part card deltas equal the p50 differences.
- [ ] **UI:** the Garage tile shows a range with `est`. The "Few real runs at this power yet" copy appears for stock RS7. The ET tile shows an estimate for a 1,000-crank RS7 and "—" for stock. Copy states "10% + 30 hp". Checked at 375px and announced by a screen reader.
- [ ] `projection_compared` fires once per verified 60-130 run (see Metric), with no PII.

## Metric
`projection_compared {model_id, stage, whp_bucket (50 hp), p50, p25, p75, actual, in_range, wide}` fires when a run is verified. **Target:** 40–60% of verified runs fall in range (P25–P75 should capture 50%). Above 75% means the range is too wide. Below 30% means it is miscalibrated: rerun `npm run calibrate` with user runs included.

## Findings for the team (not changed by this item)
- **The stock 60-130 figures in `MODELS` look optimistic.** RS7 = 8.4 s. Published tests suggest about 9.1–9.6: C&D lists 0-130 in 13.1 and ¼ in 11.6 @ 123, which puts 60-130 around 9.5. One owner's stock C7.5 Dragy run was 8.7. At 123 mph the integrity curve says 8.9. This is P1-11 (Marcus). Any change to stock values is a separate data change with a before/after table.
- **Skip Hickey (4.71 s, 140.57 mph) is held by the current trap band**: Δ −0.84 against ±0.6, on the working-tree board (offset −0.32). The 60-130 and the ¼-mile trap are from different days (`App.jsx:144`). Sofia: confirm this on the demo build. It is a board-visible outcome under D2.

## Unknowns for Darrell
- **U1.** Do you know where the `MODELS` stock times (RS7 8.4 s) came from? If not, P1-11 replaces them with sourced figures.
- **U2.** Do you or any board driver have a dyno sheet with a known crank figure, or the same car on two dyno types? One real pair pins the "30 hp" fixed loss. Without one, it is a stated assumption.
- **U3.** The new loss model changes displayed numbers: S6/S7 −8 whp, A8 −9, a 1,000-crank build +20. Every part's gain rises about 6% (×0.90 instead of ×0.85). OK to ship this as "estimate method updated" with no announcement?

## Not in this item
DA correction · per-dyno toggle · a TCU or launch effect on times · 0-60 · tightening `modelTolerance` (needs its own item: it changes who is held) · a weight-based model for non-`MODELS` chassis (S5/A5 swaps).

## Sources (sanity checks only)
- Drivetrain loss is part fixed, part proportional, and forum sources don't settle it: [Motor1](https://www.motor1.com/features/790569/what-is-drivetrain-loss/), [HP Academy](https://www.hpacademy.com/forum/general-tuning-discussion/show/calculated-drivetrain-loss/), [MBWorld](https://mbworld.org/forums/w211-amg/123432-drivetrain-loss-fixed.html), [Corvette Forum](https://www.corvetteforum.com/forums/c7-tech-performance/3583609-drivetrain-loss-as-not-constant.html)
- Hale/Fox trap-speed cube law, hp = W × (mph/234)³, an empirical estimate: [Omni](https://www.omnicalculator.com/physics/quarter-mile), [ajdesigner](https://www.ajdesigner.com/horsepower-trap-speed)
- Stock RS7 times: [Audizine stock C7.5 Dragy](https://audizine.com/forum/showthread.php/874870-Stock-Quarter-Mile-RS7-Performance-I-m-Impressed!!!), [AudiWorld repost of the C&D test](https://www.audiworld.com/forums/s7-197/rs7-tested-car-driver-2853424/), [C&D 2017 RS7 Performance via Yahoo](https://autos.yahoo.com/2017-audi-rs7-performance-223100342.html), [MotorMatchup sim](https://www.motormatchup.com/catalog/Audi/RS-7/2018/4.0T-Performance-4DR-AWD-Quattro-Sportback)

## Build rulings (2026-11-29)
Jun's build is on `feat/whp-likely-times` (`847a816`..`7ef468b`, not pushed). His notes are in `eng/notes.md` §8. `npm run calibrate` reproduced the fit: n 6, b 0.887, RMS 0.385 s, log σ 0.0702, C 1401.5. **The script's JSON ships, and my hand figures are superseded.** The compiled fallback in edge case 5 uses the same JSON values.

| # | Question | Ruling |
|---|---|---|
| R1 | σ: n−1 or /n | **n−1 confirmed.** σ = √(Σr² / (n−1)), because one parameter (b) is fitted. Read "σ = RMS" in §2 as this. |
| R2 | Monotone range | **Accepted.** Conditions: (a) the range is never narrower than the pointwise spec range; (b) it is at most 2.5% wider, on one side only, and only within 3% whp of a switch point; (c) the `wide` flag and its copy keep the hard count (<3 runs within ±0.75 s); (d) the integrity AC (never held, and `p75 − p50 < 0.6` where a trap is shown) is tested on the **hull** endpoints; (e) the monotonic AC also holds for the **displayed, rounded** endpoints. |
| R3 | Rounding | **Nearest 0.1. Theo's outward rule is overruled.** P25–P75 is itself an estimate. Rounding outward adds up to 0.1 s per side (about 2.5% at 4 s, against a ±4.7% band), which would push coverage above 50% and make the metric misread as "too wide". If both ends round to the same value, widen by ±0.1 (as built). `projection_compared.in_range` is computed against the **displayed** bounds, so the number we measure is the number the user saw. Raw `p25`/`p75` stay as props. |
| R4 | Card for an already-fitted part | **Accepted:** it shows the build without the part vs the build with it. The delta is never negative: below 0.05 s it shows "under 0.1s". That holds only once R6a is fixed. |
| R5 | Theo A1–A6 | **This spec wins on all six.** See the note to Theo below. |
| R6a | S8 DP + intake (562) + 0 hp custom tune drops to 520 | **A P1-10 bug that must be fixed before Done.** It breaks this spec's AC "adding any single part never lowers total whp", which has no "from stock" qualifier. Behaviour: a tune with no stated gain (0 hp, e.g. `ecu_custom`) does **not** switch the non-RS base to 450, so the build totals as if the tune weren't there. Invariant: total(build + part) ≥ total(build) for any build. Test: for every non-RS 4.0T model, every 1-, 2- and 3-part build (or ≥5,000 seeded random builds if that's too slow), adding any variant never lowers crank or whp and never raises p50. |
| R6b | A8 + any tune = +30 crank | A **0 hp tune** is fixed by R6a: the A8 stays at 420 and its time doesn't change. A **tune with a stated stage gain** keeps the 450 base, because the stage figures are quoted from the 450 block. Marcus checks under P1-11 whether the A8 stage figures are quoted from 420 or 450. Any change there is a data change with a before/after table. |
| R6c | `projection_compared` uses the forgeable client-side test | **Accepted for v1, as a calibration signal only.** It is never displayed and never feeds rank. `npm run calibrate` ingests board rows only. User runs join calibration only once they are server-verified (D3-B, P0-04). When server verification ships, the event keys off server status instead; this is added to P0-04 as a follow-up AC. |
| R7 | Every stock 60-130 shows a range with "few runs" | **Intended.** The board has no runs near stock power, so "few runs" is the honest state. Caveat: the anchors are unsourced, and the stock RS7 range (7.8–9.0) doesn't contain the published 9.1–9.6. **P1-11 must land before the public phase of D1.** It's acceptable for the private beta. |
| R8 | The word "likely" (follows from A5) | A P25–P75 band is 50/50, so "likely" overstates it. Remove "likely" from **user-facing** strings in this branch. The sr-only text becomes "Estimated 60 to 130 between 4.7 and 5.1 seconds." The visible suffix stays `est`. Code identifiers are unaffected. |

**Added or changed acceptance checks (Sofia):**
- [ ] S8 with DP + intake, then add `ecu_custom`: total stays at 562 crank and p50 doesn't rise. A8 + `ecu_custom`: 420 crank, time unchanged (R6a/b).
- [ ] The property test in R6a passes in `npm test`.
- [ ] A part card for a fitted part never shows a negative or "slower" delta (R4).
- [ ] Display is monotonic over the grid after rounding. Model `{4.96, 5.24}` displays `5.0–5.2` (R2e, R3).
- [ ] `in_range` is true for a run exactly at a displayed endpoint (R3).
- [ ] `grep -in "likely" src/` returns no user-facing string (R8).

**Note to Theo (`ux/whp-and-likely-times.md`; I haven't edited your file):**
- **A1/A2:** the loss is fixed in v1 (decision 2), and `toWhp` takes one argument. Drop the `reason`/`changedBy` variants, the "ALSO CHANGES DRIVETRAIN LOSS" line and §6.3. Your one-assumption-line-per-screen rule stands, with static copy: "crank less 10% and 30 hp, Mustang-dyno basis".
- **A3:** no 0-60. The ET shows as a single `≈9.5 est` (1 dp, gated by decision 5), not a range. Amend rule 2 to "an estimate is a range, or an `≈` value at 1 dp, and always carries `est`".
- **A4:** cards show a single p50 difference. The difference between two ranges' endpoints isn't the range of the gain: both builds share the same car, so their errors are correlated. Your "quicker" wording and the dropped minus sign are kept.
- **A5:** the band is P25–P75, a 50% band, so don't call it "likely" (R8). In §5, "Most 4.0Ts at this power land inside it" becomes "About half of real runs at this power land inside it."
- **A6:** the goal stays in crank. That's moot while the loss is fixed.
- **Rule 3 (outward rounding)** is overruled by R3.
- **Theo-only items:** the Planner "At the goal" block and the "How we estimate" explainer become **P1-14** (after P1-10 is Done), with the copy above. Retiring `PROVEN DONOR` (`App.jsx:4700`) gets no new row: it's covered by `evidence-labels.md` AC 1 (no user-facing "PROVEN"), which is part of P0-04's label pass.
- **§6.4:** confirmed. The held check keeps its own wider band and never adopts the likely range (§3 of this spec).

**Darrell:** U1–U3 are now **D12** in `DECISIONS.md`. **Resolved: D12 = A** (ship quietly). U1 and U2 are still unanswered.

## P1-11 rulings: stock anchors (2026-11-29)
Source: Marcus, `bizdev/p1-11-stock-figures.md`. Jun's brief is at the end of that file. The anchors are applied **on `feat/whp-likely-times`**, so displayed numbers change once.

| # | Question | Ruling |
|---|---|---|
| S1 | Anchor basis | **Owner-Dragy basis.** RS7/RS6 8.7, S6/S7 11.5, S8 10.5, A8 12.4. Stock ETs are unchanged. The board is Dragy-basis (rolling 60-130), and a magazine 0-130 minus 0-60 split comes from a standing run: about 0.94 s slower on both models with paired data. Mixing bases is what pushes b to 1.26. **Gate rule:** if `npm run calibrate` fails the gate with these anchors, **none are applied** (new anchors with old constants would be inconsistent). Jun reports back instead. The expected result is b ≈ 1.01 and σ ≈ 0.10, which gives wider ranges. That is the honest outcome, and R2 and the integrity AC must still pass. RS6, S7, S8 and A8 are low-confidence derivations. Their source note says so, and a stock Dragy run from a beta driver replaces them (D14 item 4). |
| S2 | 2.0T/3.0T rows | **Option (b): "No sourced stock time yet".** Those models show whp only: no 60-130 range, ET or part-card time deltas. Implement it as `t60130: null` plus a null path in `timeModel.js`, so it's one small code change in P1-10 scope, not data-only. A null anchor must never be read as 0 (the `7235f17` class). **`a7_20t` stays:** the C7 A7 was sold outside the US, and removing the row risks orphaning saved garages. Removing it later needs Darrell's row count (Later). |
| S3 | P1-11 AC (3) and the trap band | **Restated:** "each sourced (60-130, trap) pair is recorded with its `judgeTime` result (basis, expected, Δ, held)". It's a record, not a pass/fail. Part of the mismatch is the basis: put Marcus's magazine pairs on the Dragy basis (−0.94 s) and RS7 2014 (−0.12), RS7 Perf (−0.32) and S8 Plus (+0.18) pass. **S6 at 113–115 mph is still held, by +1.0 to +1.4 s.** So the trap curve plus the tuned-car offset is wrong below about 118 mph. That becomes new item **P1-18**, a hard gate on L-22 (D3-B) and on the public phase of D1. **Not P0:** under D3-A no user run ranks, and the beta drivers are tuned cars with traps above 120 mph. It does affect a stock owner's own "held" label in My Runs, so P1-18 copy covers that interim case. |
| S4 | A8 Stage 2 | **Remove `a8` from the `ecu_s2` variant maps.** An unsourced gain for a product that may not exist is a fabricated part. Saved A8 builds with an S2 tune must not crash and must not show the old +145. Jun reports the fallback behaviour before applying it, and it's listed in the before/after table. The A8 Stage 1 450 base stays (R6b confirmed by the APR and Unitronic figures). |
| S5 | `XR5657S` | **Keep the id `xona_5657`.** The label waits for Darrell (D14 item 3). Fix the wrong copy now: "#1 turbo (4.10s)" becomes "On 3 board cars · quickest ran 4.10s". The copy never states a rank number, which goes stale (BUG-022 class). Set the `leaderboard` count to the matched rows. |
| S6 | D12 | Unchanged recommendation, A (ship quietly). Applying P1-11 on the same branch also meets C's aim, because the numbers change once. D12 is updated. |

**Changes to P1-10 AC:**
- "Stock times unchanged" now means stock p50 equals the **new** `MODELS` anchor within ±0.01 s.
- The `npm run calibrate` AC values (b, σ, C) become whatever the script prints with the new anchors and passes the gate. Jun pastes them into §2 and the PR, with the regenerated RS7 table.
- Also update the §1 tables in this spec once the PR exists.
- **R7 is superseded:** the stock RS7 range now contains the owner Dragy run (8.72). It doesn't contain the 2014 C&D split (9.7), and that's intended under S1. The P1-14 explainer says "Dragy-basis, like the board".

## QA rulings at `84b2f5a` (2026-11-29)
Sofia's verdict: **FAIL (conditional)** (`qa/p1-10-verification.md`). The model, calibration, monotonicity, R6a and R4 all pass. The blockers are BUG-030 and BUG-031. Jun's combined brief is at the end of `bizdev/p1-11-stock-figures.md`.

| # | Issue | Ruling |
|---|---|---|
| R9 | **BUG-030:** the demo S6's datalog-backed 8.92 s run is now held as "2.1s slower than the 6.77s model". The old model gave 7.60 s, so Δ was +1.32 against a 2.28 tolerance; now Δ is +2.15 against 2.03. | **Option (c): on the model basis, hold only runs that are too fast. A run slower than the model by more than the tolerance is not held.** It shows an informational note instead: "Slower than we'd expect for {whp} whp. Check the run type and your parts." The run still ranks or places as normal, and `run_verified` carries `slow_flag: true`. **Reasoning:** (1) The band exists to stop implausible entries from displacing honest ones. A slow entry can only push its own owner down. (2) The model's only input is the parts the owner entered, and real cars often run slower than their parts list suggests (DA, traction, an optimistic part claim). Holding a real, logged run for that tells an honest owner his evidence is suspect, which is the credibility failure we exist to avoid. (3) The slow-side error that does occur, like an ET typed into a 60-130 field, hurts no one else, and the note catches it. (4) (a) would keep a held set that depends on how complete the parts list is. (b) would keep two time models alive, and we just removed two. **Scope:** model basis only. The trap basis stays two-sided, because a time and a trap that disagree is a measured inconsistency (Skip). Trap-band accuracy is P1-18. **This is the "own item" that §3 asked for:** it changes who is held, so Sofia produces a before/after held table, and D12 now tells Darrell about it. **Interaction with P1-11:** the S6 anchor at 11.5 and b ≈ 1.01 put this build's p50 at about 7.5 s, which would release this run anyway. That is not enough on its own, because the next partial build hits the same wall. (c) is needed independently. *(An earlier sentence here said a slower anchor helps BUG-029. That was wrong; see R19.)* |
| R10 | Swap cards (another variant is already in the slot) | **Show what the swap does, which is this spec's original definition:** p50(current) − p50(current with this variant replacing the fitted one). Label it against the fitted part: "0.4s quicker than your XR6564S" or "0.4s slower than your XR6564S" (neutral colour, no alarm), or "about the same as your X" under 0.05 s. A card that says "2.0s quicker" when the swap makes the car 0.45 s slower misleads exactly when someone is about to spend money. R4 still applies to the **fitted** part's own card, and to empty-slot cards. |
| R11 | BUG-031 (375px wrap) | Must fix before Done. Make the range non-breaking and keep `est` on the same line, or move it under the value. Drop to 19 px if it still doesn't fit. Re-check `10.9–11.3`. |
| R12 | BUG-032 (held reason quotes `6.77s`) | Fix in this branch because it's one string. Quote the displayed range: "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp". Theo owns the final copy (evidence-labels §3), and Jun uses this interim string. |
| R13 | BUG-029 (fast run, no parts entered) | Confirmed, and it predates P1-10. It's covered by **P0-12** (`specs/pre-save-build-check.md`). Sofia re-runs her BUG-029 table after the P1-11 anchors land, because the higher S7/S8/A8 anchors raise tolerances. |
| R14 | A8 + stated-gain tune = 450 base | Confirmed as intended (R6b, Marcus §6 vendor figures). |
| R15 | AC wording | The display line in §2 is fixed to "Estimated…". The UI AC's "announced by a screen reader" means the R8 string. |

## Rulings on Jun's pass at `46f7ce5` (2026-11-29)
Calibration with the P1-11 anchors: n 6, b 1.012, log σ 0.100 (n−1), C 1401.5, RMS 0.494 s, bias +0.015 s. The gate passes, so these are the shipping constants. Tests pass 43/43, and board rows are unchanged.

| # | Issue | Ruling |
|---|---|---|
| R16 | **S4, A8 Stage 2.** Removing `a8` changes nothing, because non-RS tunes fall back to their `s6` figure. A saved A8 Stage 2 still totals 595 crank, with torque "—". | **Accept Jun's rule** (use the `s6` figure only when the variant lists the model), **with one condition.** The before/after table must show that the rule changes **only** A8 Stage 2 totals. If any S7 or S8 figure moves, those variants relied on the fallback on purpose. In that case use the narrow form instead: an explicit exclusion of `a8` on the `ecu_s2` variants. Then apply step 3 (remove `a8`). A saved A8 Stage 2 adds 0 hp, doesn't switch to the 450 base, and its card shows "Not listed for the A8 4.0T · adds 0 hp" rather than a bare "—". |
| R17 | **R2 caps can't be met at σ 0.100.** The coverage switch forces a 3.4% jump within 3.4% whp. | **Accept Jun's test.** It bounds the widening by the jump the switch forces: one side only, inside the switch window, never narrower. R2(b)'s 2.5%/3% were that same bound at σ 0.070, and the rule I meant is "no wider than monotonicity requires". **Keep `WIDE_FACTOR` at 1.5.** The factor expresses how uncertain we are with few runs, and it shouldn't be tuned to fit a test cap. No ramp: it adds a second tunable with no data to fit it. |
| R18 | Tuned S6/S7/A8 project identically, because the A8 anchor was derived from the S6 | **Acceptable for the private beta**, not as a claim. The A8 row's source note says "derived from S6 by trap scaling; low confidence", and every one of these ranges is "few runs" wide (σ 0.10). Replace it when a stock A8 Dragy run arrives (D14 item 4). P1-11 still gates the public phase, so recheck there. |
| R19 | S6 with only a G40 entered is newly held at 4.30 s | Expected, and covered by **P0-12** (BUG-029 class). **Correction to R9:** I said a slower anchor raises the fast-side threshold and helps BUG-029. It does the opposite. The fast threshold is about 0.7 × p50, so a slower p50 holds *more* fast runs on thin builds. This makes P0-12 more important. It stays P0 and must ship no later than P1-10 reaches users. |
| R20 | `xona_5657` relabelled "XR5756 (King)" in `9235cae` | **Amended (superseded by Darrell, D14 item 3 = XR5756):** keep the label "XR5756" and drop only the unsourced "(King)". Keep the copy fix, the count of 3 and `boardTurbo`. |
| R21 | There's no `run_verified` event, so `slow_flag` is on `run_logged` and `projection_compared` | Accepted. When P1-02 adds `run_verified`, it carries `slow_flag` too. |
| R22 | R11 widths are estimated, not measured | Sofia measures at 375px in the browser (`6.3–7.3`, `4.7–5.1`, `10.4–12.7`, `10.9–11.3`). That's part of the final re-test. |

## Ruling on BUG-033 (final re-test at `2709772`, 2026-11-29)
| # | Issue | Ruling |
|---|---|---|
| R23 | On the 2.0T/3.0T models (null anchor, S2), a 60-130 without a trap is never checked. A 0.50 s run with any datalog becomes ✓ proven, "your best", Profile #1 and the share card. | **Ruled by Darrell (2026-11-29): "treat unchecked runs as claims".** Any run whose plausibility can't be checked (no stock time and no trap, or anything else that leaves `judgeTime` unable to check it) is a **▲ CLAIM**. It is never ✓ verified or proven, never the best run on Garage, Profile or the share card, and never placed. **This also covers BUG-007** (unchecked board rows rank). Jun's build step comes from the coordinator. *Open detail for Theo/Sofia:* sheet rows have no evidence of their own, so check whether they show `▲ CLAIM` or `SHEET · UNCHECKED` (evidence-labels). Either way they are unranked. ~~My earlier draft ruling:~~ *superseded by Darrell's words above. Kept for the record:* **Option (b): an unchecked run is never verified.** D2 defines verified as evidence **and** passing plausibility. A run that couldn't be checked hasn't passed, so it can't wear ✓. It saves with its evidence, labelled `LOG · UNCHECKED` (no ✓, never `--verify` green; Theo finalises it, mirroring `SHEET · UNCHECKED`), with the note "Not enough data to check this time for an {model} yet". It never becomes "your best", a Profile rank, "would place #N" or a share/receipt card. **It applies to every user run where `judgeTime` returns `checked:false`**, not just these four models. **Not (a):** a model-free floor needs a number we can't source for these cars, and with (b) in place a held run and an unchecked run end up the same for the user (shown, never verified). It would add a guess and protect nothing more. **Not (c):** the owner's own Profile and share card are public surfaces. **Scope:** user runs only. Sheet rows that rank unchecked (BUG-007, board side) stay in P0-04, because changing them alters the public board. |

**Jun, before Sofia's final re-test:** R16 (with the before/after check), then step 3, and R20 (drop "(King)"). Nothing else changes. **Release gate:** P1-10 deploys only in the same release as, or after, P0-12 (R19; D12 note).
