# UX spec: Honest activation and parts stats, field percentile, "best run" (P0-13, P0-14)

Owner: Theo (copy) · Builder: Jun · Tester: Sofia · Source of the 63: Darrell (D14 item 1, still open)
Sources: BACKLOG P0-13, P0-14 · `growth/marketing-psychology-plan.md` §2.2 (social proof), §4.1 F1-F4 · BUG-023, BUG-024 · `ux/evidence-labels.md` §2, §6 · `ux/share-and-public-profile.md` §4.2 · `ux/leaderboard-claims-fix.md` §3.2.

> **Why it works (social proof, with the survivorship guard):** we copy what people like us do, but only when the number is true. A sheet driver who can't find the 63 builds anywhere will distrust everything else on the screen. **Honest-use rule (Dani §2.2, §4 F1-F2):** no count without a source, no "builds like yours" unless it's actually filtered, and no certainty the data can't give. If D14 can't source the 63, the number goes and the pick stays, as an editorial "Our pick" with its reason.

---

## 1. Every site, from code (2026-11-29)

P0-13 names five sites. A grep for `MOD_PATH_TOTAL` and its derived `pct`, plus the banned string, finds **two more**. AC (2) says "no count anywhere", so all seven are in scope.

| # | Site | Renders today |
|---|---|---|
| 1 | `App.jsx:724`: part-sheet reasons (`recommendFor`) | `The community's most-run pick here — {pct}% of the 63 logged builds run this mod.` |
| 2 | `App.jsx:3815` → `3836`: Garage Build map row sub-line | `{pick} · {pct}% of builds` |
| 3 | `App.jsx:4163-4164` → `4053`: part sheet, recommended card `.vc-fyb-ev` | `FOR YOUR BUILD · {pct}% of 63 logged builds` |
| 4 | `App.jsx:4572-4574`: activation card | `{n} out of 10 builds like yours start here. {name} — {label}. The path is settled; you are not experimenting.` |
| 5 | `App.jsx:4595`: activation heading | `The path 63 builds took` |
| 6 *(not in P0-13's list)* | `App.jsx:7383` (from `runPct`, `7406`): Parts list row sub-line | `{id} · {pct}% run this · N options` |
| 7 *(not in P0-13's list)* | `App.jsx:4609`: activation button | `See builds like yours ›` (banned by AC 1) |

Also on the activation screen, `App.jsx:4562`: the heading **"Your first mod is a solved problem"** is the same certainty claim as F2 in heading form. It's not a frequency, but it fails AC (3)'s spirit, so I'm replacing it too.

Two facts the copy has to respect:
- **Nothing is filtered by model or stage.** `MOD_PATH` is one static list for every car, so "like yours" is false on every model.
- **"The path 63 builds took" isn't a path.** `pathSteps` is the top three *recommendations* (`App.jsx:4524`), in our order. Even with a sourced 63, the builds didn't "take" that sequence. The heading is wrong in both outcomes.

The recommendation **order** is unchanged (AC 4): `recommendFor` keeps using `pop.pct` in its score (`App.jsx:708`). Only rendering changes.

---

## 2. Replacement copy, both D14 outcomes

**Outcome A:** D14 sources the 63 before this ships. `{n}` = `m.builds` (the real count, never rounded to "of 10") · `{source}` = Darrell's answer, e.g. "the 4.0T Facebook group build thread" · `{src_short}` ≤ 12 chars for tight rows.
**Outcome B (default, and my recommendation if there's no answer by build day):** no number from `MOD_PATH_TOTAL` renders anywhere.

| # | Outcome A (sourced) | Outcome B (not sourced): "Our pick" |
|---|---|---|
| 1 | `Most-run pick here: {n} of 63 4.0T builds in {source} run it.` | Remove the sentence. The `fit.why` reason already pushed above it (`App.jsx:721`) is the reason. If `fit.why` is empty, use `Our pick for this slot.` |
| 2 | `{pick} · {n} of 63 builds` | `{pick} · our pick` |
| 3 | Label `FOR YOUR BUILD`, evidence `{n} OF 63 4.0T BUILDS` | Label `OUR PICK FOR YOUR BUILD`, with no evidence span |
| 4 | **`{n} of 63 4.0T builds in {source} run a {slot name}.`** {name} — {label}. **{reversibility line}** | **`Our pick for a first mod.`** {name} — {label}. **{reversibility line}** |
| 5 | `Our suggested order` + sub (10px mono `--text-3`) `BASED ON WHAT THE 63 BUILDS IN {SOURCE} RUN` | `Our suggested order` |
| 6 | `{id} · {n}/63 run this · N options`. If it's over 34 chars, drop the options first (the existing degrade rule, `App.jsx:7394`). | `{id} · N options`, with no percentage |
| 7 | `See real 4.0T builds ›` | `See real 4.0T builds ›` |
| (4562 heading) | `A good first mod` | `A good first mod` |

**Reversibility line** (replaces "The path is settled; you are not experimenting"). It's derived from the part, so it's never a frequency:
- `variant.difficulty === "Plug & Play"`: **`It bolts on and comes back off, so it's an easy place to start.`**
- otherwise: **`{Difficulty} install. Worth reading the part notes first.`**

**Source line (Outcome A only).** One per screen, under the first count on that screen (Activation, the Parts header, the part sheet, the Garage build map): 10px Plex Mono `--text-3`, **`COUNTS: 63 4.0T BUILDS FROM {SOURCE}, {MONTH YEAR}. NOT EVERY CAR.`** Without the line, the count doesn't render.

**"Our pick" is editorial, so say so once.** In Outcome B, the activation card and the part sheet carry a `<details>` link, **`Why this pick ›`**, that opens: **`We pick by fit for your model, what the board's cars run, and price. It's our call, not a survey.`** That's true to the scorer's inputs (`App.jsx:690-719`: fitment, board evidence, power, caveats). Under Outcome A, add **`and how many of the 63 builds run it`**.

---

## 3. P0-14: the field percentile (BUG-023)

### 3.1 Until AC (1) passes: hidden
- `App.jsx:6402-6404`: **render nothing.** The Times hero right column shows only the `ProofBadge`. No placeholder, no `—%`, no "coming soon".
- **Also hide `FieldBands`** (`App.jsx:6412-6415`). It's fed by the same `verifiedField` array, so it plots null rows at 0 s. **This isn't in P0-14's text. Priya: please add it to the AC.**
- The verified-moment screen never shows a percentile in any case (`ux/verified-moment.md` §7 check 2).

### 3.2 When it comes back
- **The population must be the ranked rows of `rankBoard`.** Today `verifiedField` keeps every non-held row, and `judgeTime` returns `held:false` for *unchecked* rows, so the percentile and the placement count different populations. With the same population, the two can't disagree.
- **Use a count, not a percentage.** On a board of about 13 ranked times, "faster than 54%" is false precision. Copy (10px mono `--text-3`, under the badge): **`QUICKER THAN {m} OF {k} RANKED TIMES`**, where `m = k − (N − 1)` against `myPlacement()`.
- Don't call the sheet rows a "verified field" anywhere in copy. They're `SHEET` (D2).
- Screen reader: **`Quicker than 7 of 13 ranked times on the board.`**

---

## 4. P0-14: "best" uses verified runs only (BUG-024)

"Verified" = D2 (unedited Dragy OCR or a matching datalog, plausible). Claims and held runs never headline.

| Surface | Verified best exists | Only held | Only claims, or nothing |
|---|---|---|---|
| **Times hero "Your best"** (`6391-6404`) | `{t}` + `ProofBadge` (`✓ LOG · DRAGY ›`) | `—` + sub **`1 held run`** (`--caution`; plural `{n} held runs`) | `—` + sub **`No verified run yet`** (`--text-3`) |
| **Profile header 60–130 stat** (`6705`) | `{t}` | `—`, sub **`held`** | `—`, sub **`No verified run yet`**. Never `speeds.t60130` (today's fallback shows the model as if it were a run). |
| **Share card "Best run"** (`6769-6770`) | `{t}s` in `--readout` (white, v4 V1 = A) + `✓ LOG · DRAGY` chip under it (the chip is the only green) | `—` in `--text-3`, sub `No verified run yet` (a held run doesn't headline a share card, P1-12 AC 2) | `—` in `--text-3`, sub **`No verified run yet`**. **Never green.** |
| **Public sheet "Best 60–130"** (`4843`) | As share spec §4.2 | `—` + `1 held run` | `—` + **`No verified run yet`** |
| **Garage run log** (`6176-6205`) | Uses `bestRun60130`, which must be the verified best | Held best: the §3 held row | No verified run but claims exist: the `grun` card shows the quickest claim with `▲ CLAIM`, value `--text-2`, no CTA |

**"No verified run yet"** is singular everywhere. `ux/share-and-public-profile.md` `visitor.best_none` is changed to match (logged in its file).

**The Profile "Rank" stat** follows evidence-labels §6 (`—` + `would place #N`). **Flag:** the Profile switch **"Rank my proven runs · datalogged runs only"** (`App.jsx:6750-6751`) uses a retired word and promises a rank D3-A doesn't give. Proposed under D3-A: **`Show my best run as "would place"` · `Verified runs only. User runs don't rank yet.`** Priya: or remove it until D3-B.

---

## 5. Claim styling in Times (P0-14 AC 3)

- **The run card for a claim:** as in `ux/evidence-labels.md` §2. `border: 1px dashed var(--line-control); background: transparent;` the time value in `--text-2`, the chip `▲ CLAIM` (or `· EDITED` / `· VIDEO` / `· UNCHECKED`) uncoloured: `--text-2` text, 1px dashed `--line-control` border, no fill (v4 V2 = A, `visual-direction-v4.md` §9.1). **No `opacity`** (today's `.75` fails 1.4.3 at 4.19:1). **Never** `--verify`, never ✓.
- **A claim never displaces the verified best in the hero.** When a claim is quicker than the verified best, add one line under the hero (10px mono `--text-3`): **`▲ 1 QUICKER CLAIM IN YOUR RUNS · CLAIMS DON'T RANK`** (plural: `{n} QUICKER CLAIMS`). The owner isn't left wondering where their number went, and the claim isn't promoted.
- **Order in "Your runs":** unchanged (date). Claims aren't hidden from their owner.
- **Screen reader** for a claim card: the chip's sr sentence comes first: **`Claim. No screenshot or datalog, so it doesn't rank. 4.80 seconds, 60 to 130, 28 November.`**

---

## 6. Acceptance checks (Sofia)
1. `grep -n "builds like yours\|out of 10\|not experimenting\|path is settled\|solved problem\|builds took" src/App.jsx` returns no user-facing string.
2. **Outcome B:** at 375px on Activation, Parts (list and sheet) and the Garage build map, the DOM contains no `%` next to a part and no `63`. `grep -n "MOD_PATH_TOTAL" src/App.jsx` shows it only in scoring and comments.
3. **Outcome A:** every count has the source line on the same screen. Remove the source string and the counts don't render.
4. The recommendation order is identical before and after (snapshot `recommendFor` for every model × stage).
5. The percentile and `FieldBands` don't render until the BUG-023 test passes. Once re-enabled, rows `[4.03, null, null, 5.04]` and a 4.50 run read `QUICKER THAN 1 OF 2 RANKED TIMES`, and `m` agrees with `myPlacement`.
6. Seed a 4.50 claim and a 5.10 Dragy run: the Times hero, Profile, share card and public sheet all show 5.10 with `✓ LOG · DRAGY`. The hero shows the "1 quicker claim" line. No surface shows 4.50 in green.
7. Claims only: every surface in §4 reads "No verified run yet". The Profile stat doesn't fall back to the estimate.
8. axe `color-contrast` passes on Times with a claim card present.
