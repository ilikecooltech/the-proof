# UX spec: Wheel hp from mods, and estimated time ranges (Garage, Parts, Planner)

Owner: Theo · Model: Priya, `specs/whp-and-likely-times-model.md` (**her spec wins on every rule below**) · Builder: Jun · Tester: Sofia
Scope: how the numbers are **shown**, at 375px first. The maths is in Priya's spec and `src/lib/timeModel.js`.

## What changed in this revision (2026-11-29, after Priya's rulings R1-R15 and S1-S6)

| Was | Now | Ruling |
|---|---|---|
| Assumptions A1-A6 (a build-dependent loss with `reason`/`changedBy`; 0-60; range gains; an 80% "likely" band; goal in whp) | **All six resolved by Priya's spec.** The loss is fixed (10% + 30 hp), `toWhp(crank)` takes one argument, there's no 0-60, cards show one p50 difference, the band is P25-P75, and the goal stays in crank. §1 is now a record. | R5, decisions 1-2, A1-A6 note |
| `LossNote` with per-build % and reason; "ALSO CHANGES DRIVETRAIN LOSS"; old §6.3 | **One static assumption line**: `CRANK LESS 10% AND 30 HP · MUSTANG-DYNO BASIS`. The part-card loss line and the goal-shift edge case are deleted. | A1/A2 note |
| "Likely" everywhere | **No user-facing "likely".** The suffix is `est`, and screen readers hear "Estimated…". | R8, R15 |
| Rule 3: round outward | **Round to the nearest 0.1.** If both ends round to the same value, widen by ±0.1. | R3 |
| Part cards: a gain range (`0.3–0.6s quicker`) | **One p50 difference** (`0.4s quicker`), "under 0.1s" below 0.05. **Swap cards** say what the swap does against the fitted part. | A4, R4, R10 |
| ET as a range | ET is one **`≈9.5 est`** value at 1 dp, shown only where the board has ≥3 trap runs nearby. Otherwise `—` + "Not enough real runs at this power". | A3, decision 5 |
| `PAST OUR DATA`, `NO ESTIMATE` states | 60-130 always has a range (widened, with **"Few real runs at this power yet"**). The 2.0T/3.0T models show **"No sourced stock time yet"** and whp only. | §2 Few runs, S2 |
| Held reason quoting `6.77s` | Quotes the **displayed range**: "{Δ}s quicker than the {lo}–{hi}s estimate for {whp} whp". | R12 (BUG-032) |
| A slow run on the model basis was held | **Not held.** It gets a note: "Slower than we'd expect for {whp} whp. Check the run type and your parts." | R9 (BUG-030) |
| §4.3 Planner block and §5 explainer | Moved to **P1-14** (after P1-10 is Done), with Priya's copy. Kept here in §5-§6 so P1-14 has one source. | Theo-only items note |
| Garage range wraps at 375px | Non-breaking, `est` under the value, 19px fallback. | R11 (BUG-031) |
| `PROVEN DONOR` | No row here. It's covered by evidence-labels AC 1 (no user-facing "PROVEN"). | Theo-only items note |

---

## 1. The model, as shown (record of A1-A6)

- **WHP = crank × 0.90 − 30** (totals). Part gains = `toWhpGain(delta) = delta × 0.90`. The loss is the same for every build in v1.
- **60-130 p50** = t₀ × (whp₀/whp)^b, on the owner-Dragy stock anchors (S1). The **range** is P25-P75: **about half of real runs at this power land inside it.**
- **ET** = a single value, gated (decision 5). There's no 0-60 anywhere (decision 7).
- The **planner goal** stays in crank. That's moot while the loss is fixed (A6).
- The held check keeps its own wider band and never uses the displayed range (§3 of Priya's spec, my old §6.4 confirmed).

---

## 2. Display rules (apply everywhere)

1. **Measured = one number, 2 dp.** A logged run is a fact: `5.12`.
2. **An estimate is a range at 1 dp, or an `≈` value at 1 dp, and always carries `est`.** `4.7–5.1 est` · `≈9.5 est`. Never a lone 2-dp estimate.
3. **Round to the nearest 0.1** (R3). If both ends round to the same value, widen by ±0.1 (`{5.11, 5.14}` → `5.0–5.2`). `projection_compared.in_range` is computed against the displayed bounds.
4. **Separator:** en dash, no spaces: `4.7–5.1`. The unit `s` follows the range once (`4.7–5.1s`).
5. **Screen readers:** **"Estimated 60 to 130 between 4.7 and 5.1 seconds."** (R8). The visible range is `aria-hidden`, and the sr-only sentence carries it.
6. **Colour:** estimates are blue **`--model`** (`#5CC8FF`) and carry the **`EST`** chip (10px mono `--model`, 1px **dotted** `--model-bd`, no fill), or sit inside a sentence that says "estimate". They are **never** `--verify` green, never `--caution` yellow, and never carry ✓ or ▲. *(Amended 2026-11-30: Darrell approved v4 V3 = A, "blue means computed for your car"; was `--measure` yellow. Spec: `ux/visual-direction-v4.md` §9.2.)*
7. **Wheel hp is a whole number**, labelled `est.` on Garage.
8. **One assumption line per screen**, static (§3.1).
9. **No user-facing "likely"** in any string, label or sr text (R8). `grep -in "likely" src/` finds code identifiers only.

---

## 3. Wheel hp

### 3.1 The assumption line, `LossNote`
10px Plex Mono, uppercase, .06em, `--text-3` (6.71:1 on `--bg`). It sits under the element it qualifies, wraps and never truncates.

**Copy (one variant):** `CRANK LESS 10% AND 30 HP · MUSTANG-DYNO BASIS · HOW WE ESTIMATE ›`

`HOW WE ESTIMATE ›` is a `<details>`/`<summary>` (`--text-2`, underlined, 44px hit area) that opens §6 in place.

### 3.2 Where whp appears
| Surface | Shows |
|---|---|
| Garage `.gh-stat-wide` | `Est. WHP 474 +0` (number and gain in Plex Mono `--model`). The headline gain = shown total − shown stock (spec §1). `LossNote` sits under the stats row. |
| Parts list header | `LossNote` once, under the category strip. |
| Part card `+WHP` | `+{toWhpGain(delta)}` in `--model`. No loss line on the card. |
| Planner hero | `{toWhp(goal)} whp`. `LossNote` under the bar. |
| Tune comparison disclaimer (`App.jsx:3685`) | **`Wheel figures are crank less 10% and 30 hp drivetrain loss (4.0T AWD, Mustang-dyno basis).`** |
| Planner empty state (`App.jsx:4721`) | `…survive to {toWhp(goal)} whp.` (today it shows crank on a whp screen) |
| Profile, share card, public page | The number only. No loss line on the share card or public page. |

---

## 4. Estimated times

### 4.1 Garage 60-130 tile (`.gh-stat`, about 83px of content at 375px)
The value line is `white-space: nowrap`, with `est` **under** the value (R11). If the formatted range is over 7 characters (`10.9–11.3`), use 19px.

| State | Value line | Sub-line | Screen reader |
|---|---|---|---|
| **No run** | `4.7–5.1`, 22px Plex Mono 600 `--model` | `EST` chip (10px mono `--model`, dotted `--model-bd`); any qualifier after it in 10px mono `--text-3` | "Estimated 60 to 130 between 4.7 and 5.1 seconds." |
| **No run, few runs** | `7.9–9.5` | `EST · FEW REAL RUNS AT THIS POWER YET` (wraps to 2 lines) | "…Few real runs at this power yet." |
| **Verified run** | `5.12`, 30px, `--readout` (white), `✓` suffix in `--verify` | `EST 4.7–5.1 FOR THIS BUILD` (range in `--model`) | "60 to 130: 5.12 seconds, verified. Estimated 4.7 to 5.1 for this build." |
| **Verified, slow (R9)** | `5.62 ✓` | `SLOWER THAN WE'D EXPECT · CHECK RUN TYPE AND PARTS` (`--text-2`, no ▲) | "…verified. Slower than we'd expect for 690 wheel horsepower. Check the run type and your parts." |
| **Claim only** | `4.80`, `--text-2`, `claim` suffix | `EST 4.7–5.1` | "…4.80 seconds, claim. Estimated 4.7 to 5.1." |
| **Held run** | `4.7–5.1`, 22px `--model` | `EST · ▲ 1 HELD RUN` (`EST` chip as above; `▲ 1 HELD RUN` in `--caution`) | "Estimated … You have 1 held run." |
| **No sourced stock time (2.0T/3.0T, S2)** | `—`, 22px `--text-3` | `NO SOURCED STOCK TIME YET` | "60 to 130: no estimate. No sourced stock time for this model yet." |
| **Loading** (calibration not loaded) | 60×22 skeleton, `--surface-raised` | — | `aria-busy="true"` |

Calibration JSON missing: the compiled fallback is used (spec edge case 5), so there's no visible state.

**¼-mile tile:** a measured ET is unchanged. Otherwise it shows `≈9.5` + `EST` only under decision 5. If not, `—` + **`NOT ENOUGH REAL RUNS AT THIS POWER`**. S2 models: `—` + `NO SOURCED STOCK TIME YET`.

**Polite live region** (`App.jsx:7556`): **`Estimated 60 to 130 between {lo} and {hi} seconds.`**, announced only when the displayed range changes.

### 4.2 Part cards (`.t-est-row`)
Two boxes, as today. Values in Plex Mono `--model` (a computed gain, v4 V3). Each is a single p50 difference (A4). There's no minus sign, and "quicker"/"slower" is spelled out.

| Card case | 60-130 box | Rule |
|---|---|---|
| **Empty slot** | `0.4s` + `QUICKER` | p50(build) − p50(build + part) (R4) |
| **The fitted part's own card** | `0.4s` + `QUICKER · WITH IT` | p50(without) − p50(with). Never negative (R4). |
| **Under 0.05 s** | `UNDER 0.1s` | R4 |
| **Swap** (another variant fitted, R10) | Line 1 `0.4s quicker` or `0.4s slower` (17px, `--model` for both, no alarm colour). Line 2 `THAN YOUR XR6564S` (10px mono `--text-3`). | p50(current) − p50(current with this variant replacing the fitted one) |
| **Swap, under 0.05 s** | `ABOUT THE SAME` + `AS YOUR XR6564S` | R10 |
| **¼-mile box** | Same rules, on ET. Hidden when the ET estimate is hidden. | spec §2 Output |
| **S2 model** | Row hidden | S2 |

- Width at 375px: box content ≈ 139px. `0.4s slower` at 17px is about 95px, and the part name moves to line 2, so it fits. A long name wraps on line 2 and never truncates.
- Screen reader: **"60 to 130: 0.4 seconds slower than your XR6564S. Quarter mile: about the same."**

### 4.3 Held reason copy (R12, owned in `ux/evidence-labels.md` §3)
- Model basis, too fast: **`{Δ}s quicker than the {lo}–{hi}s estimate for {whp} whp`**. Board uppercase form: `HELD · 0.8S QUICKER THAN THE 5.6–6.2S ESTIMATE FOR 690 WHP`.
- Model basis, too slow: **not held** (R9). The note is "Slower than we'd expect for {whp} whp. Check the run type and your parts."
- Trap basis: unchanged (evidence-labels §3). Under 118 mph, the P1-18 interim line: **`Our trap check has little data for cars this speed.`**
- `{whp}` and `{lo}–{hi}` come from the same calls as the Garage tile, so the two can't disagree.
- A fast hold on the model basis gets the P0-12 fix path (`ux/pre-save-build-check.md`), not "attach a datalog".

### 4.4 Profile stat (`App.jsx:6705`)
A verified best shows as `5.12`. Otherwise `—` + `No verified run yet` (`ux/honest-stats-copy.md` §4). **Never the bare estimate**, which is what `speeds.t60130` gives today. The share card and public page never show an estimate.

---

## 5. Planner "At the goal" (P1-14)

Directly under the hero progression bar. Full width, 10px top, 12px bottom.

```
AT THE GOAL                                     ← 10px mono --text-3
4.1–4.5s  60–130 EST                            ← 22px Plex Mono 600 --model + EST chip (dotted --model-bd); panel --model-bg
0.6s QUICKER THAN TODAY                         ← 10px mono --text-3 (one p50 difference)
CRANK LESS 10% AND 30 HP · MUSTANG-DYNO BASIS · HOW WE ESTIMATE ›
```
- "Quicker than today" = p50(today) − p50(goal), one number (A4), from `likelyTimes`.
- A goal past the ET table: the ET shows `—` + **`Not enough real runs at this power`**.
- S2 model: `—` + `No sourced stock time yet`, and no "quicker" line.
- After copying a featured build: the label is **`Est. on your {model}`**, distinct from their measured time (featured spec §6.2 says `Likely on your {model}`, which R8 changes; **Priya: please amend that line**).
- Donor line: `ON THE BOARD · RS7 · SRM1000 / E85 RAN 4.10s [SHEET]` (measured, so 2 dp, with the SHEET chip).
- Screen reader: **"At the goal: estimated 60 to 130 between 4.1 and 4.5 seconds. 0.6 seconds quicker than today."**
- Event: `estimate_explainer_opened {screen}` (P1-14 AC 6).

---

## 6. "How we estimate ›" explainer (one per screen: Garage, Parts header, Planner)

12px Titillium, `--text-2`, line-height 1.5, 8px padding.

> **Wheel hp** is the crank figure for your parts, less 10% and 30 hp of drivetrain loss, on a Mustang-dyno basis. Different dynos read differently, so your sheet won't match to the horsepower. Use it to compare builds here, not to argue with your tuner.
>
> **Times** are an estimate on a Dragy basis, like the board. About half of real runs at this power land inside the range. Launch, DA, fuel, tires and the driver move a real run around, sometimes outside it. Where few real runs sit near your power, the range is wider and we say so.
>
> **Your number beats ours.** Log a Dragy run and the Garage shows your time instead.

(D12 = A: ship quietly. The first time a returning user sees the new figures, add one line at the top of the explainer for 30 days: **`Estimate method updated in {month year}.`** Nothing louder.)

---

## 7. Edge cases
1. **Stock car:** a range with `FEW REAL RUNS AT THIS POWER YET`. The stock RS7 range contains the owner Dragy run (8.72), which is intended (S1, R7 superseded).
2. **Planned (wishlist) parts only:** the Garage time doesn't move (it's today's car). The Planner moves.
3. **A verified run outside the range:** allowed. Show both and flag neither (rule 2's band is not the held band).
4. **Non-RS 4.0T tuned (S6/S7/A8/S8):** the time anchors on the model's own stock, and the total is floored at stock (R6a). A 0 hp tune never lowers whp on screen.
5. **A8 with a saved Stage 2 tune (S4):** no `+145` anywhere. The card falls back as Jun reports it.
6. **`a7_20t` and other 2.0T/3.0T rows:** whp only, everywhere (S2).

---

## 8. Accessibility
- Pairs: `--model`/`--bg` 10.51:1 · `--model`/`--surface` 10.07:1 · `--model` on `--model-bg` over `--surface` 8.83:1 · `--caution`/`--surface` 12.88:1 · `--readout`/`--bg` 19.78:1 · `--text-3`/`--bg` 6.71:1 · `--text-3`/`--surface` 6.42:1 · `--text-2`/`--bg` 9.74:1 · `--text-hi`/`--surface` ≥ 15:1. All pass 4.5:1.
- No new text below 10px.
- The `<details>` explainer works by keyboard (Enter/Space) and shows the global `--focus` ring (white 2px, 2px offset).
- Ranges carry the R8 sr sentence. Sofia checks that no screen reader reads "en dash".

## 9. Acceptance checks (Sofia; Priya's spec AC still applies in full)
1. `grep -in "likely" src/` returns no user-facing string (R8).
2. With no runs, no screen shows a 2-dp estimate or an estimate without `est`.
3. Nearest 0.1: `{4.96, 5.24}` shows `5.0–5.2`, and `{5.11, 5.14}` shows `5.0–5.2` (R3).
4. Fit a part whose card says `0.4s quicker`: the Garage p50 moves by that amount ±0.05.
5. Swap card: on a car with XR6564S fitted, a variant that makes the car slower reads `… slower than your XR6564S` in `--model`, never "quicker" (R10).
6. Exactly one `LossNote` on Garage, the Parts header and the Planner, with the static copy.
7. An S2 model shows `NO SOURCED STOCK TIME YET` on Garage, no part-card time rows, and no Planner time.
8. Held reason: the model-basis fast hold quotes the displayed range and whp (R12). A slow model-basis run isn't held and shows the R9 note.
9. 375px: every §4.1 state fits on one value line, including `10.9–11.3` at 19px (R11).
10. Screen reader reads "Estimated 60 to 130 between …" on the Garage tile and the Planner.
