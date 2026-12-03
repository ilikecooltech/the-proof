# Visual direction v4 ("colour as evidence"): QA verification

Tester: Sofia · 2026-11-30 · Branch `feat/visual-v4` @ `09589a9` (12 commits on `fce3610`, worktree `agent-a5452d407555e4cf8`, clean)
Specs: `ux/visual-direction-v4.md` §12 (10 checks) and §3.4 migration map · reference `ux/mockups/psych-ux-v4.html` · Jun's notes `eng/visual-v4-notes.md`

## Verdict: **PASS with conditions.** Ready to merge as a styling change. 7 of 10 §12 checks pass outright, 3 pass in part (§12.3, §12.7, §12.10), and the integrity behaviour is identical to `2ba957c`.

- **Integrity regression: none.** Held, claim and verified sets, board rows and pre-save verdicts are byte-identical to the base build (see "Regression" below). The only logic-adjacent change is `UNCHECKED_CONSEQUENCE.tone` "warn"→"claim", and that value is only used as a CSS class suffix (`rf-cons-${c.tone}`).
- **Conditions (none of them blocks the merge):** BUG-040 to BUG-044 are all P3. The three partial checks need a decision or a later component (the EST chip, the SHEET chip and the remaining text glyphs), not a fix to what Jun built.
- **First visual check:** Jun couldn't open a browser, so this is the first time anyone has seen the build. Nothing is broken. No horizontal scroll, axe 0 everywhere, 0 console errors.

## How I tested
- **Harness:** `qa/harness/visual-v4/` serves the worktree's `App.jsx` through the demo stubs (in-memory Supabase, PostHog stub, network guard), with axe-core 4.12.1 and a probe script (`probe.js`: colour audit, overflow, row metrics, control-border contrast, motion, axe). The same harness, pointed at an export of `fce3610`, gave me a **base build to diff against**. Both ran on localhost only.
- **Browser:** headless Chrome over CDP at 375×812 (DPR 2, mobile) and 1280×900. Media emulation covered `prefers-reduced-motion`, `forced-colors` and `prefers-contrast`. Keyboard focus was driven by real key events, and I dumped the accessibility tree for the screen-reader check. The fonts were the real IBM Plex Mono 400/600 and Titillium Web 400/600/700, confirmed loaded.
- **Test data:** all in the in-memory stub, reset on reload. I typed into Log a run and saved 8.50 s and 4.30 s runs with an `example.com` slip URL. I made no real accounts and sent no network writes.

## §12 acceptance checks

| # | Check | Result | Evidence |
|---|---|---|---|
| 1 | `--verify` only on evidence chips / ✓ suffix; no green price, gain, installed mark, toast, switch or DA | **PASS** | `grep "var(--verify"` → `.gh-verified`, `.proof-log`, `.proof-link.proof-log`, `.cmt-proven`, `.lb-log` only (§3.4 B). F greps: no legacy `--measure/--yellow/--relevant/--blue/--green`, and raw rgba only in `:root`. The computed-colour audit of every rendered element on every tab and sheet at 375 found green only on the ProofBadge, the LOG chips, PROVEN (Builds) and the Garage ✓ suffix. The toast "8.5S LOGGED ✓", "[✓]" installed marks, prices, the `✓ DATALOG GATED` slug and DA are all neutral now. |
| 2 | No yellow on a measured number or estimate; yellow only with ▲ | **PASS** (one documented exception) | Yellow found only on: health chips `▲ MAXED`, held board row (▲ in the rank cell, HELD line, REVIEW chip), pre-save `▲ WILL BE HELD`, Garage `▲ CHECK` card, Profile `▲ THIS DEVICE ONLY`. Every hit has a ▲ in the same row. Base had yellow on the Times hero, the YOU row, mph/trap, est. WHP and the Garage times; all are gone. **Exception:** `.v-alert.warn` fitment warnings use ⚠, not ▲ (Jun skipped item 4). Needs Theo's call: swap the glyph or go neutral. |
| 3 | Every estimate on Garage, Parts, Planner is blue with EST or in an "estimate" sentence | **PARTIAL** | Blue is applied everywhere: est. WHP 569, the `est 6.8–8.3` range, +194, part gains, `+74`/`+95`, `0.9s quicker`, the planned hatch and label, setup hero 569 and +194, planner 645, the model curve. **Missing:** the label on Parts gains. The list rows show `+74` / `+0` and the part card shows `+WHP +74` with no "est" (its neighbour `+EST WTQ` has it). The `EST` chip doesn't exist on this branch. → BUG-043. |
| 4 | Claims dashed, `--text-2`, no colour, opacity 1; axe color-contrast passes with a claim | **PASS** | Claim card: `1px dashed rgb(96,96,126)`, time `rgb(180,180,204)` 17px Plex Mono, transparent fill, **effective opacity 1.00** (base: 0.75, with green or blue numbers). Claim chip: dashed `#60607E`, text-2, SVG ▲. Pre-save claim outcomes (`▲ WON'T RANK`, `▲ SAVES AS A CLAIM`) are dashed and uncoloured. axe WCAG 2.0/2.1 A+AA on Times with 3 claim cards: **0** (375) / **0** (1280). With a held pre-save block open: **0**. Board with the held row: **0**. |
| 5 | Focus ring white and visible on primary, inputs, chips | **PASS** | Keyboard-modality focus, `:focus-visible` true, `outline: solid 2px rgb(255,255,255)`, offset 2px on: `Log a run` (orange primary), the ProofBadge link, the sort select, **all 12 run-form fields** (date, type select, time, mph, surface select, fuel, tune-type select, DA, air temp, tires, video, notes), and the trap lookup input. Focused border goes `--text-hi`. Shots 10, 11, 14. |
| 6 | Input borders ≥ 3:1 | **PASS** | Measured composite: run-form inputs/selects `#60607E` on `#101017` **3.13:1**. Sort select, segmented pills and refresh on `--bg` **3.27:1**. Cancel 3.13:1. These match §3.2 exactly. |
| 7 | ✓/▲ render identically (SVG); no glyph read aloud | **PARTIAL** | Chips, the hero badge, LOG, PROVEN, the held rank cell, CHECK, HEADS UP, THIS DEVICE ONLY and the pre-save labels are 8px SVG, `aria-hidden`, `focusable=false`. AX tree: run cards read "VERIFIED BY DATALOG" / "CLAIM — ONLY 60–130 RUNS…", the board reads "4.03 LOG", the held row reads "REVIEW Held, not ranked…". No glyph is read on any chip. **Still read aloud (text glyphs):** `▲ MAXED` (health chips, a yellow flag), `…clears fuel sys ▲` (Garage build map), `8.92 ✓ DA -260ft` (YOU row), `✓ DATALOG GATED` (header). → BUG-042. **Not tested:** real Android Chrome / iOS Safari and VoiceOver/TalkBack (no devices here). Rendering is font-independent by construction (inline SVG, `currentColor`). Needs a 10-minute device pass before launch. |
| 8 | Reduced motion: no fade, no fill animation; no count-up anywhere | **PASS** | Under `reduce`: `document.getAnimations()` = **0** on Garage, Times and straight after saving a run. Toast `animation-name: none`, progress-fill `transition-duration: 0s`. The **spinner is static**: `.draggy-spin` → none, and the inline `animation: spin` on "Loading your runs…" also → none, because `!important` in the stylesheet beats an inline normal declaration. Without reduce the inline spinner still spins. No count-up: no rAF/interval counters in `App.jsx`. Keyframes are opacity-only (`fadeIn`, `toastIn`). **Static spinner: acceptable.** Both spinners sit beside words ("Loading your runs…", "Reading screenshot…"), so the state is still conveyed, and §7 says "None". Minor: a still ⟳ can read as a refresh icon. Theo could swap it for "…" under reduce later. |
| 9 | 375×812: no horizontal scroll; Garage range one line (R11) | **PASS** | `scrollWidth = 375` on Garage, Parts, part sheet, Times (My runs / Trap chart / Leaderboard), run form, Builds, Profile, setup, setup on Stock, planner, share card, public sheet + Runs tab. Same at 1280. **R11:** the live range "6.8–8.3" (S6 with a held best) is 1 line, 74.1px, ends 5.4px inside the tile. Synthetic strings in the live tile: 6.3–7.3 / 4.7–5.1 (22px) and 10.9–11.3 / 10.4–12.7 / 11.2–13.7 (17px) all fit on 1 line at 375 (tightest margin 3.2px). Jun left the Garage tiles in Titillium (skipped item 5), so this is unchanged from `2709772`. FYI: at 360 the 9-char ranges overflow by 1.5px, and at 320 everything does. That's outside the acceptance width and pre-existing. **Times hero** 40px Plex Mono "8.92s" is 108px wide (ends x=126), and the ✓ PROVEN badge sits right with no wrap. **Board times** right-align at x=343 with the LOG/REVIEW chip under them. |
| 10 | Greyscale Times: verified / held / claim / sheet distinguishable by glyph, word, border | **PARTIAL (3 of 4)** | Shots 05 and 06. Verified: solid ✓ LOG chip, white time. Held: ▲ in the rank cell, "HELD — … OUTSIDE THE VERIFIED BAND", REVIEW chip, grey time. Claim: dashed card + dashed ▲ CLAIM chip, grey time. All three separate cleanly without colour. **Sheet: not testable.** No row on this branch renders `SHEET`. Board sheet rows still show `✓ LOG` (BUG-008, P0-04 scope), and the §9.1 chip family isn't built (Jun skipped item 3). Note that held and verified rows have the same *solid* border (correct per §3.1: "solid = we checked it"), so the ▲ and the words do the separating there. |

### The things Jun asked me to look at
- **White focus ring on run-form inputs, select and trap lookup:** passes, see §12.5. The `outline:none` removals work.
- **17px Plex Mono times, row heights:** board rows are **unchanged** (73.0 / held 86.0 / YOU 57.0 px at 375; held 73.0 at 1280; all ≥ 52). Run cards are **3.6px shorter** (verified 138.0 → 134.4, claim 115.0 → 111.4) because 24px Titillium became 17px mono. Nothing reflows or clips.
- **Reduced-motion spinner static:** acceptable, see §12.8.
- **Garage range on one line at 375 (R11):** passes, see §12.9.
- **Claims dashed + grey with axe passing:** passes, see §12.4.
- **Greyscale Times:** verified, held and claim are distinguishable. Sheet can't be tested yet (§12.10).
- **Setup fuel row on Stock:** the three fuel buttons are `disabled`, text `--text-3` on `--surface-raised` (6.22:1), opacity 1, border `--line`. Readable, no opacity on text. axe 0. (They're native-`disabled` rather than `aria-disabled` + `aria-describedby` per §9.6. That's pre-existing and fine for now.)
- **Trap chart:** the model curve, legend swatch, lookup output and "4.4 mph below" are blue. Real runs are `--text-3`. The "you" dot is white. axe 0.

### §3.4 migration map spot-checks (computed styles, 375)
- **B (stays green):** exactly the five selectors. **C:** prices white; installed `[✓]` neutral; toggle and selected stripe orange; toast neutral (`--surface-raised`, white); `.rf-cons-ok` (WILL RANK) `--line-strong` + white label, no ✓; public/share best time white with no inline style; DA neutral; mtbtn installed/wishlist orange. **D:** Times hero, run-card time/mph/ET/trap and board times are white; YOU row `--surface` + `--model-bd` outline, time white, rank `--text-3`; held row solid `--caution-bd` on `--caution-bg` (was dashed, .04); claim chip/card dashed `--line-control`; focus per spec. **E:** wishlist dot blue; "For your build" / POPULAR / FEEL IT chips neutral.
- **Jun's three deviations from the map:** I agree with all three (`.hdr-slug-verify` kept and neutral because it *is* used; `.pbar-ceiling-lbl` white; `.tcmp-col.custom .tcmp-big` white because it's a measured time). Class-name substitutions (`.gh-model`, `.pfx-model/readout/claim`) are fine.
- **§3.2 spot-check (5 rows, ±0.05):** verify on `--verify-bg` 10.45 (10.47) · text-2 on surface 9.33 (9.33) · model on surface 10.07 (10.07) · line-control on bg 3.27 (3.27) · text-2 claim on bg 9.74 (9.74). **Doc note for Theo:** the held rows in §3.2 were computed with a `.06` fill, but `--caution-bg` is `.08`. Built values are caution on held fill **11.13** (table 11.58) and text-3 on held fill **5.55** (table 5.78). Both still pass comfortably; the table just needs updating.
- **`prefers-contrast: more`:** `--text-3` → `#B4B4CC` and `--line` → `#60607E` apply. **The 1.5px chip border does not** (BUG-041). **`forced-colors: active`:** chips keep a 1px border in the system colour; claims stay *dashed* and verified stay solid, so the border language survives.

## Regression: integrity behaviour vs the P1-10 PASS at `2ba957c`
**Identical. PASS.**
- **Code:** `git diff 2ba957c 09589a9 -- src/lib src/components api demo` → only `Glyph.jsx` (new, presentational) and the one-word `runChecks.js` tone change. `tone` is read in one place, `className={`rf-cons rf-cons-${c.tone}`}`. The test still asserts `c === UNCHECKED_CONSEQUENCE`. Every non-CSS hunk in `App.jsx` is a class name, an inline-colour removal, a `<Glyph>` swap or a comment. The class conditionals that were added (`gh-claim`, `grun-claim`, `tm-claim`, `pfx-claim`) read the existing `myProof()` and change no data. `dl-error` went `role="status"` → `role="alert"` as briefed.
- **Node (R9 held table, same script as the P1-10 passes):** v4 output vs base `fce3610` output → **byte-identical** (127 lines). Board: 12 ranked, **Skip Hickey the only held row**, unchecked rows unchanged, demo S6 runs ok/slow-note as at `2709772`, the GP-1 fixture identical.
- **UI, same steps on v4 and base:** board rows, order, held row and YOU row "10" are identical. Pre-save verdicts are identical (8.50 no datalog → WON'T RANK; + slip → WILL RANK #10; 4.30 → WILL BE HELD; 1/4 Mile → SAVES AS A CLAIM). Only the colours and glyph rendering differ. Saving 8.50 s → hero 8.5s ✓ PROVEN. Saving 4.30 s → Garage `▲ CHECK` card, and the 60-130 tile drops to the range. Run-card sets: 3 claims, 5 verified + saved runs, the same as base.
- **Tests · build · lint:** 53/53 · build OK (the existing >500 kB chunk warning) · lint 6 problems (5 errors, 1 warning), the same as the `feat/whp-likely-times` baseline. Jun added none.
- **Console:** 0 errors/warnings across every flow above (375 and 1280).

**Pre-existing and unchanged, worth Darrell seeing:** BUG-038 (P1) still reproduces identically. After saving a held 4.30 s run, the Times hero reads "YOUR BEST 4.3s ✓ PROVEN" and the run card "✓ LOG" while the Garage shows ▲ CHECK. Under v4 that run now wears exactly the verified look (white number, green solid chip), which v4 reserves for verified. It isn't a v4 regression; it's the same bug with clearer styling. BUG-037: the public Runs-tab dot is now neutral grey (no longer false green), but claims and verified runs remain indistinguishable there. BUG-017: the "850 PLANNED" / "1400+ TOP END" collision and the flush-left board requirement line are unchanged (the label is now blue, so it's a little more visible).

## Bugs filed this pass (details in `qa/bugs.md`)
| ID | Sev | Title |
|---|---|---|
| BUG-040 | P3 | Field-band caption still says "YELLOW LINE = YOUR 8.92"; the marker is now blue, and isn't drawn at all in the top band |
| BUG-041 | P3 | `prefers-contrast: more` 1.5px chip border never applies (later `border:` shorthands win on source order) |
| BUG-042 | P3 | Text ✓/▲ still read aloud: `▲ MAXED`, `clears fuel sys ▲`, YOU row `✓ DA`, `✓ DATALOG GATED` |
| BUG-043 | P3 | Parts gains are blue but carry no "est" (`+74`, `+WHP +74`), §12.3 |
| BUG-044 | P3 | Border language leftovers: Draggy import button is dashed orange, and the 📷 emoji remains (§8); measured times display at 1 dp ("8.5s") |

## Screenshots for Darrell (375×812, `qa/visual-v4-shots/`)
`01-garage-375` · `02-times-myruns-375` · `03-times-runcards-claim-vs-verified-375` · `04-times-board-verified-held-you-375` · `05-times-board-GREYSCALE-375` · `06-times-runcards-GREYSCALE-375` · `07-runform-top-375` · `08-runform-presave-wontrank-claim-375` · `09-runform-presave-willrank-375` · `10-runform-focus-ring-input-375` · `11-runform-focus-ring-select-375` · `12-runform-presave-held-375` · `13-verified-moment-after-save-375` · `14-trap-lookup-focus-ring-375` · `15-garage-after-verified-save-375`.
The "verified moment" screen from the mockup (§10 screen 3, `verified-moment.md`) **isn't built on this branch**. Shot 13 is what a user actually sees after saving a verified run: the neutral toast "8.5S LOGGED ✓", a white 8.5s hero and the green ✓ PROVEN badge as the only green.

## Housekeeping
Nothing saved outside the in-memory stub. No `src/` or `api/` edits, no commits. The harness lives in `qa/harness/visual-v4/`. I added two temporary entries to `.claude/launch.json` and restored it afterwards. The preview servers on :5182/:5183 may still be running; there's no stop tool in this session. `npm run build` wrote the gitignored `dist/` in the worktree.

---

# BUG-038 RE-TEST at `99251cf` (2026-11-30, Sofia, 1 commit on `09589a9`, worktree clean, 55 tests)

## Verdict: **CONDITIONAL PASS.** All five things asked for are fixed. One surface Jun didn't list still calls a held run "Your best" (BUG-045, P2, a one-line change). Integrity is unchanged and the v4 §12 results still hold.

Same harness and data as above (localhost demo stubs, headless Chrome 375×812). Repro: S6 demo seed, Times → Log a run → 60-130 **4.30 s** + slip URL → Save (held: "3.2s quicker than the 6.8–8.3 s estimate"). For state C I then deleted the five verified runs from the in-memory stub.

| # | Check | Result | Evidence (375) |
|---|---|---|---|
| 1 | Times hero never shows a held run as ✓ PROVEN; with no verified run it reads "No verified run yet" | **PASS** | After the held save: "Your best **8.92s** ✓ Proven › · faster than 0% of field" (the next verified run, not 4.3). State C (only held + claims): "Your best **No verified run yet**", no badge, no percentile, no field-band marker, no "—s". Shots 16, 19. axe 0 in both states. |
| 2 | Held run cards show ▲ HELD (yellow), not ✓ LOG | **PASS** | 4.3 card: `run-held`, solid `--caution-bd` border on `--caution-bg`, time `--text-3`, chip `proof-held` "▲ HELD" (SVG ▲, `aria-hidden`), accessible name "HELD, NOT RANKED: OUTSIDE THE VERIFIED BAND". The other cards are unchanged (5 verified ✓ LOG, 3 dashed claims). Shot 17. |
| 3a | Profile 60-130 stat | **PASS** | Initial 8.92 → after held **8.92** → state C the blue `6.8–8.3` "60–130 est". At `09589a9` this would have taken the held 4.3. |
| 3b | Share card "Best run" | **PASS** | 8.92s → after held **8.92s** → state C **"—"**. |
| 3c | Profile rank gated on not-held | **PASS** (see BUG-046) | Initial "#11" → after held **"—"**. It never ranks the held 4.3. It also drops the verified 8.92's placement, because the gate follows the board (below). "#11" here vs "10" on the board is BUG-003's formula; Jun flagged it as not fixed. |
| 3d | Public page best time | **PASS** | 8.92s → after held **8.92s** → state C **"—"**. |
| 3e | Community build cards: ✓ PROVEN only for verified; sort follows | **PASS** (user builds) | No community user build shows ✓ PROVEN now. Their seeded runs carry no datalog, slip or splits, so they were hand-typed claims shown as proven at `09589a9` (that was the leak). They now show "—s" (BUG-047), and Fastest sort follows (all null, order unchanged). **Not covered:** the "From the leaderboard" cards in the same tab still show held Skip Hickey as "4.71 s ✓ PROVEN #5" and stored ranks. That's BUG-022 (P1, open), outside this fix. |
| — | **Other "your best" surfaces** | **FAIL → BUG-045 (P2)** | After the held save, the **Trap chart tab** and the held run's own detail both read "**Your best 60–130 (4.3s)** projects to ~155.5 mph trap" with YOU plotted at 4.3, while the hero says 8.92. `App.jsx` ≈5519 still passes `bestRun60130` (held included); ≈5126 labels any proven opened run "Your best". Shot 20. |
| — | Garage (unchanged on purpose) | **as designed** | After the held save: 60-130 tile drops to the blue range, and the run card reads "4.3s · ▲ CHECK · 3.2s quicker than… · Attach datalog to verify". |

**New finding, needs a ruling (BUG-046, P2):** when the fastest proven run is held, the board's YOU row becomes that held row ("YOU · … HELD — 4.3s… REVIEW"), Profile rank goes to "—", and the user's verified 8.92 is placed nowhere, while the hero calls 8.92 their best. This is pre-existing board logic (`myBoardRuns.proven` picks the fastest proven run, held or not), and `99251cf` made Profile consistent with it. Priya to rule on whether an implausible run should cost a real placement.

## Regression vs the v4 pass at `09589a9`: none
- **Code:** `runChecks.js` is additive only (new `bestVerifiedRun`; `bestCountableRun`, `judgeRunFor`, `isUncheckedRun` untouched). The `App.jsx` changes are confined to the headline surfaces above, the held run-card class/chip, the Profile rank gate, and CSS for `.run-held` / `.proof-held` / `.tm-hero-none`.
- **Node, R9 held table:** at `99251cf` it is **byte-identical** to `09589a9` and `fce3610`. 12 ranked, Skip Hickey the only held board row, GP-1 fixture and demo runs unchanged.
- **UI:** board rows 01-03, the held Skip row and the YOU row "10 · 8.92" are identical before any save. Claim and verified run sets are unchanged (3 claims, 5 ✓ LOG). Pre-save verdicts are unchanged.
- **Tests · build · lint:** **55/55** · build OK · lint 6 problems (baseline).
- **v4 §12 still holds:** I re-ran the probes. Run cards 134.4 / 111.4 px, board rows 73 / 86 / 57 px, times 17px Plex Mono, hero 40px. No horizontal scroll and axe 0 on Garage, Parts, Times (runs / trap / board, also with the held card open), Builds and Profile. 0 console errors. The colour audit is unchanged, plus the held card and ▲ HELD chip in yellow, which correctly sit beside a ▲. The ▲ HELD chip is SVG and isn't read aloud. Builds green now appears only on the leaderboard cards' PROVEN (×10, BUG-022 as above).

## New shots (`qa/visual-v4-shots/`)
`16-b038-times-hero-after-held-375` · `17-b038-held-run-card-375` · `18-b038-board-after-held-375` · `19-b038-no-verified-run-yet-375` · `20-b038-trap-tab-says-held-4.3-is-your-best-375`

## What turns this into a full PASS
BUG-045: pass `verifiedBest` to the Trap chart tab (≈5519), and give a held run's detail chart non-"best" wording (≈5126). It's a two-line change, and I'll verify it by diff plus a single repro.

---

# BUG-045 / BUG-047 RE-TEST at `ff027db` (2026-11-30, Sofia, 1 commit on `99251cf`, worktree clean, 56 tests)

## Verdict: **PASS.** BUG-045 and BUG-047 are fixed, and BUG-038 is now closed: no surface calls a held run "your best". No regression.

Repro (375×812, demo stubs on localhost): S6 seed → Times → Log a run → 60-130 4.30 s + slip URL → Save (held). For state C I then deleted the five verified runs.

| Check | Result | Evidence |
|---|---|---|
| Held run detail | **PASS** | "**This held** 60–130 (4.3s) projects to ~155.5 mph trap", legend "**You (held)**". Shot 21. |
| Trap chart tab, verified best exists | **PASS** | After the held save: "**Your best** 60–130 (**8.92s**) projects to ~124.4 mph trap", legend "You (est)", 1 YOU point. Matches the hero (8.92s ✓ Proven). Shot 22. |
| Trap chart tab, no verified run | **PASS** | State C: legend "Reference · Real runs (7)" only, **0 YOU points**, no "Your best" note. Hero "No verified run yet". Shot 23. |
| Other run details ("Your best" only for the verified best) | **PASS** | 8.92 (verified best) → "Your best 60–130 (8.92s)". 10.41 (verified, not best) → "**This** 60–130 (10.41s)" (this was wrongly "Your best" before `ff027db`). 11.63 quarter-mile claim → no YOU point (no 60-130 time). |
| BUG-047 build cards | **PASS** | Community cards with no verified run show "**—**" with no unit ("1,007whp / —", "951whp / —", …). Shot 24. |
| Regression | **PASS** | R9 held table byte-identical to `09589a9`/`99251cf`. Board: 01 4.03 / 02 4.1 / 03 4.33 ✓ LOG, Skip 4.71 held, YOU "10 · 8.92", row heights 73/86/57. Run sets: 3 dashed claims + 5 ✓ LOG (134.4/111.4 px), plus the 4.3 ▲ HELD after the save. axe **0** on Garage, Parts, Times (runs / trap in both states / board), Builds, Profile. No horizontal scroll on any of them. 0 console errors. Tests **56/56**, build OK, lint 6 (baseline). |

The diff `99251cf..ff027db` touches only `TrapChart`'s label (`kind`: best / claim / held / run), the two call sites, and the `CommunityBuildCard` unit, plus a test. There's no change to `runChecks.js` logic.

**Still open, separate from BUG-038:** BUG-046 (P2, Priya ruling: a held fastest run replaces your verified placement on the board and Profile rank); BUG-022 (P1, the "From the leaderboard" cards in Builds still show held Skip Hickey as ✓ PROVEN #5 and stored ranks); the v4 P3s BUG-040 to BUG-044.

New shots: `21-b045-held-detail-this-held-375` · `22-b045-trap-tab-verified-best-375` · `23-b045-trap-tab-no-verified-375` · `24-b047-build-cards-dash-375`.

---

# BUG-022 RE-TEST at `46fe5e2` (2026-11-30, Sofia, 1 commit on `ff027db`, worktree clean, 57 tests)

## Verdict: **PASS for BUG-022, with one new P2 layout regression from the fix (BUG-048).** Integrity is unchanged. BUG-038/045/047 are still fixed.

| Check (375×812, fresh demo) | Result | Evidence |
|---|---|---|
| Builds → "From the leaderboard": Skip Hickey | **PASS** | "4.71 s · **▲ HELD**" (caution chip, SVG ▲, sr "Held, not ranked: outside the verified band"), no rank, no ✓ PROVEN. Listed last, after the ranked rows. Shot 26. |
| Checked rows "✓ PROVEN #N", N = board rank | **PASS** | Level #1, Romero #2, FE #3, Otis #7, Jones #8, Maroney #9. Matches the Times board top 3 (01 4.03 / 02 4.1 / 03 4.33) and an independent Node `rankBoard(DEMO_LEADERBOARD)` (offset −0.506) exactly. Stored ranks were 1/3/2/…/10 with Skip at 5; none appears. |
| Unchecked sheet rows | **PASS** | Clayton #4, **Adam Emm #5**, Trombley #6: `SHEET · UNCHECKED`, dashed `#60607E`, text-2, no ✓, no green. |
| Trap-chart tooltips | **PASS** | Trap tab and run detail, identical: "#1 Level Performance…", "#2 Miguel Romero…", "#3 FE Performance…", "#7 Neil Otis…", "#8 Matt Jones…", "#9 Marcus J. Maroney…", "**HELD** Skip Hickey: 4.71s → 140.57 mph". Never the stored rank. The no-trap unchecked rows aren't plotted. |
| Known inconsistency (recorded, not failed) | **noted** | Times → Leaderboard still shows ✓ LOG on rows Builds calls SHEET · UNCHECKED (BUG-008, P0-04). Unchecked rows also keep a rank on both surfaces (BUG-007), although §9.1 says SHEET · UNCHECKED never ranks. |
| **New: document scroll on Builds** | **FAIL → BUG-048 (P2)** | The held chip's `sr-only` span has no positioned ancestor, so it lays out ~2.7k px down against the page, outside `.lb-area`. `document.scrollHeight` 2768 (base 812). The window scrolls and the static bottom nav rides up mid-screen (shot 26). No horizontal scroll. Garage has the same pre-existing pattern (1508px on both `fce3610` and here). Fix: `position:relative` on `.cmt-card` (and the Garage build-map rows). |

**Regression: none, apart from BUG-048.**
- R9 held table byte-identical to `09589a9`/`99251cf`/`ff027db`.
- Board rows: 01-03 ✓ LOG, Skip held, YOU "10 · 8.92", heights 73/86/57.
- Run sets: 3 dashed claims + 5 ✓ LOG, at 134.4/111.4 px.
- BUG-038/045 repro: hero 8.92 after the held save, then "No verified run yet". Held detail "This held… / You (held)". Trap tab "Your best (8.92s)", with no YOU point when no run is verified.
- BUG-047: build cards still show "—".
- axe 0 on Garage, Parts, Times (runs / trap / board), Builds, Profile. No horizontal scroll. 0 console errors.
- Tests 57/57 · build OK · lint 6 (baseline).

Diff `ff027db..46fe5e2`: the board judge/calibration hoisted unchanged; a new `boardAll`/`boardRows` built by the board's own `rankBoard`; Builds leaderboard cards and trap-chart tooltips read from it; tests. No `src/lib` logic change.

New shots: `25-b022-builds-from-leaderboard-375` · `26-b022-builds-held-and-unchecked-375` (also the BUG-048 evidence: nav mid-screen).

---

# BUG-048 RE-TEST at `9f02ab7` (2026-11-30, Sofia, 1 commit on `46fe5e2`, worktree clean, 57 tests)

## Verdict: **PASS.** The document never scrolls, the tab bar stays put, nothing visible moved, and BUG-022/038/045/047 still pass.

Method: the same headless-Chrome harness at 375×812, run against both `9f02ab7` and a `46fe5e2` export side by side. For 15 states (5 tabs; Trap chart; Leaderboard; run form; after a held save; setup; planner; part sheet; share card; public page) I recorded the page scroll metrics, the rect of every positioned element plus every chip/badge/bar label/toast/sheet/nav, and a screenshot. Each state was captured at the top and again after scrolling every scroll area to its end and calling `window.scrollTo(0, 99999)`.

| Check | Result | Evidence |
|---|---|---|
| `scrollingElement.scrollHeight` = 812 everywhere | **PASS** | 812 in all 15 states. `46fe5e2`: Garage **1508**, Builds **2768**, planner **1019** (the planner case wasn't in BUG-048; it's fixed too). |
| Tab bar stays at the bottom after scrolling each view to its end | **PASS** | `scrollY` 0 and nav 737–812 in every state. `46fe5e2`: Garage nav at 41–116, Builds −1219, planner 530–605. Shots 27 (before) / 28, 29 (after). |
| Nothing absolutely positioned moved | **PASS** | All 15 "top" screenshots are **byte-identical** to `46fe5e2`. The positioned-element geometry (bar labels incl. `735 BIG TURBO ✓`, proof chips, LOG/REVIEW, PROVEN, HELD, `run-del` ×, toast, sheets, nav, demo badge) is identical. Differences appear only in 1px `sr-only` spans, which now move with their scroll area (the intended change), and in "end" states where the old build's whole window had scrolled. |
| BUG-022 | **PASS** | Builds leaderboard cards: #1–#3 and #7–#9 ✓ PROVEN, Clayton #4 / Adam Emm #5 / Trombley #6 SHEET · UNCHECKED (dashed), Skip Hickey ▲ HELD with no rank. Tooltips "#1…#3, #7…#9, HELD Skip Hickey". |
| BUG-038 / 045 / 047 | **PASS** | After the held save, the hero reads 8.92; with no verified run, "No verified run yet". Held detail "This held… / You (held)". Trap tab "Your best (8.92s)", with no YOU point when no run is verified. 10.41 detail "This 60–130". Build cards "—". |
| axe · overflow · console | **PASS** | axe **0** on Garage, Builds, Times (after a held save, in both trap states, board). No horizontal scroll. 0 console errors. |
| Integrity | **PASS** | R9 held table byte-identical to every v4 build. Tests 57/57, build OK, lint 6 (baseline). |

**New, P3:** BUG-049. On the Builds leaderboard cards the wider `SHEET · UNCHECKED` chip pushes the "s" unit onto its own line and "#6 on the board" to the card edge (shot 28). Polish only.

New shots: `27-b048-before-46fe5e2-builds-scrolled-to-end-375` · `28-b048-after-9f02ab7-builds-scrolled-to-end-375` · `29-b048-after-9f02ab7-garage-scrolled-to-end-375`. Shots 25-26 were re-captured on `9f02ab7` (same content as at `46fe5e2`, nav now in place).

---

# BUG-007 / BUG-008 RE-TEST at `6ccb7fb` (2026-11-30, Sofia, `4c1eaa2` = BUG-008 + `6ccb7fb` = BUG-007 on `9f02ab7`, worktree tracked files clean, 63 tests)

## Verdict: **PASS for both.** Sheet rows are never green and never ✓; unchecked rows never carry a rank on any surface; ranks close up. No regression in BUG-022/038/045/047/048. BUG-049 is gone as a side effect. One new P3 (BUG-050).

Method: the same headless-Chrome harness (`qa/harness/visual-v4/`, port 5182, demo board). Plus a second instance on port 5183 (`vite.qa.v4.seed17.config.mjs`) that serves the **17-row live seed** (`eng/leaderboard-seed-p0-06-live.sql`, parsed to `seed17.js`) through the stubbed `leaderboard` table, so the app's live-data path renders the real board. Both at 375×812 (DPR 2, mobile) and 1280×900. QA-only files, nothing in `src/` touched, localhost only.

| Check | Result | Evidence |
|---|---|---|
| Board chips | **PASS** | Ranked rows `SHEET` (solid `#34344A`, text `#B4B4CC`, no glyph, no fill) as §9.1. Unchecked `SHEET · UNCHECKED` dashed `#60607E`, row dashed, time `--text-2`. Held `▲ HELD` solid caution (was REVIEW). No `.lb-log` / `.lb-review` left. |
| Green nowhere on sheet rows | **PASS** | Computed-colour audit (text, fill, borders, SVG) of `.lb-area` and every Builds leaderboard card: **0** `--verify` hits, both data sets, both widths. |
| Header / requirement / source | **PASS** | Slug "60–130 MPH". Lines "60–130 · AUDI 4.0T" / "RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK" (wraps after PASSES at 375, no truncation; now 18px inset, which also fixes the flush-left part of BUG-017). Source "SHEET TIMES: AUDI 4.0T DRAG RACING LEADERBOARD ↗": Google Sheet URL, `_blank`, `noopener noreferrer`, aria-label per spec, 219×44 hit area. "HOW WE VERIFY ›" and "REMOVE MY NAME" are deferred (no dead links), as Jun said. |
| Order on the 17-row seed | **PASS** | 01 Level 4.03 · 02 Romero 4.1 · 03 FE 4.33 · (4 MORE: Otis 4.96, Maroney 5.04, Jarnet 6.38, Fdot 8.22 = #4–#7 per tooltips and Builds) · unchecked Clayton 4.49, Emm 4.8, Trombley 4.91, Jones 4.97, Calin 8.02 · held Hickey 4.71 · no-time Menon, Kasaraneni, Cao, Arendt · YOU 08 "0.7s TO #7". Exactly as expected. Groups disjoint, 17 total. |
| Demo board | **PASS** | 6 ranked (Level, Romero, FE, Otis, Jones, Maroney), 3 unchecked (Clayton, Emm, Trombley), Hickey held, YOU 07. Jones has a trap in `DEMO_LEADERBOARD` but not in the live seed (BUG-021 drift). |
| No rank on unchecked rows: Board / Builds / tooltips / Profile | **PASS** | Board "—" (aria-hidden). Builds: `#1`–`#7` only on SHEET cards, none on unchecked/held. Tooltips (Trap tab and 8.92 run detail): "#1…#7" + "HELD Skip Hickey", unchecked not plotted. Profile rank #8 (seed) / #7 (demo) = YOU row. Class filters close up (OEM turbo: 01 Maroney, 02 Jarnet, 03 Fdot, Calin unchecked, YOU 04). |
| "Faster than N%" | **PASS (code + Node)** | `verifiedField = boardAll.ranked`. The demo user's 8.92 is slower than all 7 ranked, so "faster than 0% of field" on both data sets (same as before: it was slower than all 12 too). |
| Screen reader | **PASS** | AX: unchecked chip "From the community sheet. Not enough data to check, so it doesn't rank." plus the visible "NOT ENOUGH DATA TO CHECK · UNRANKED"; SHEET "From the community sheet. We hold no log for this time."; held row "Held, not ranked. {reason}" (chip sr suppressed to avoid a double read); Builds held "Held, not ranked: outside the verified band". No glyph read. Note: the chip sr text inherits `text-transform:uppercase`, so Chrome exposes it as caps ("FROM THE COMMUNITY SHEET…"). Same as the BUG-022 build; harmless for NVDA/VoiceOver on these words, not filed. |
| 375 / 1280 layout, BUG-048 | **PASS** | `scrollWidth` = viewport; `scrollHeight` 812 / 900 on Board, Builds, Profile, Garage, at the top and after scrolling every area to its end; nav fixed at 737–812 / 825–900. Row heights: ranked 73, held 86, YOU 57 (unchanged), unchecked 96 (new, chip moved into the middle column). |
| BUG-049 (chip vs car/tuner line, unit wrap) | **PASS** | Builds: all cards stat 22px (no "s" wrap), stats row 25px, chips 106–249px, no overlap with name/car/summary, "#N" ends at 342 of 343. Board unchecked: chip under the spec line, no overlap; spec lines ellipsize as on ranked rows (pre-existing). |
| axe · console | **PASS** | axe 4.12.1 **0** on Board, Builds, Profile (both widths, both data sets), Garage, Times after a held save, Trap tab in both states. 0 console errors/warnings in every run. |
| Tests · build · lint | **PASS** | 63/63 · build OK (>500 kB chunk warning, as before) · lint 6 problems (baseline). |

**Regression (demo, 375):** BUG-048: 28 state captures (14 views, top + end) all `scrollHeight` 812, `scrollY` 0, nav 737–812. BUG-038/045: hero 8.92 after the held 4.30 save, "No verified run yet" after deleting verified runs; held detail "This held… / You (held)"; Trap tab "Your best (8.92s)", no YOU point with no verified run; 10.41 "This 60–130". BUG-047: build cards "—". BUG-022: Builds and tooltips match the board (above). axe 0, 0 console errors.

**Found:** BUG-050 (P3): on Builds, unchecked and held leaderboard cards show their time in white, while the board greys them. BUG-027 (open, P2) reads worse now: the "4 MORE" divider for hidden ranks #4–#7 sits below 5 unchecked, 1 held and 4 no-time rows, so it looks like it refers to them. Noted on BUG-027.

**Code note:** the worktree has an untracked `outputs/team/` directory (not mine, not in the commits). Tracked files are clean at `6ccb7fb`.

New shots: `30-b008-board-sheet-chips-seed17-375` · `31-b007-board-unchecked-group-seed17-375` · `32-b007-board-held-notime-you-source-seed17-375` · `33-b008-board-seed17-1280` · `34-b008-builds-sheet-cards-seed17-375` · `35-b007-builds-unchecked-held-cards-seed17-375` · `36-b007-board-demo-375` · `37-b007-builds-demo-375`.

---

# BUG-027 RE-TEST at `d35411e` (2026-11-30, Sofia, 1 commit on `6ccb7fb`, tracked files clean, 66 tests)

## Verdict: **PASS.** "N MORE" belongs to the ranked list. It's a real toggle and it never sits below an unranked row. No regressions and no new bugs.

Method: the same two harnesses (5182 demo board, 5183 17-row live seed) at 375×812 and 1280×900. The driver now sends real Enter/Space key events (CDP `keyDown` with text), so the keyboard toggle is tested natively.

| Check | Result | Evidence |
|---|---|---|
| Order, collapsed (seed17) | **PASS** | 01 Level · 02 Romero · 03 FE · **[4 MORE RANKED]** · YOU 08 · NOT RANKED: Clayton, Emm, Trombley, Jones, Calin, Hickey (held) · NO 60–130 TIME: Menon, Kasaraneni, Cao, Arendt · source · CTA. Shot 38. |
| Order, expanded (seed17) | **PASS** | 01–03, then 04 Otis 4.96, 05 Maroney 5.04, 06 Jarnet 6.38, 07 Fdot 8.22, then **[SHOW LESS]**, then YOU 08, then the same unranked groups. Shots 40, 41, 44 (1280). |
| Demo | **PASS** | "3 MORE RANKED" → 04 Otis, 05 Jones, 06 Maroney; YOU 07. Big single "2 MORE RANKED" (Otis, Jones), YOU 06. OEM turbo: no button (1 ranked + YOU 02). Shot 43. |
| Filters | **PASS** | seed17: Big single "1 MORE RANKED" (Otis #4), YOU 05; OEM turbo 3 ranked, no button, Calin under NOT RANKED, YOU 04. A filter change while expanded collapses the list, and so does going back to Full weight. |
| Button never below an unranked row | **PASS** | Index check on 14 orderings (both data sets: collapsed, expanded, after Space, each filter, after a held save). Button index is always less than the first unchecked/held/no-time row. |
| Keyboard + focus + SR | **PASS** | Tab from the last filter through 3 ranked rows lands on the button. Focus ring `:focus-visible` solid 2px #FFF, offset 2px (shot 39). Enter → "SHOW LESS", `aria-expanded=true`, focus stays. Space → collapses. Native `<button>` + `aria-expanded`; AX name "4 MORE RANKED" / "SHOW LESS". 44px tall, label orange `rgb(255,106,22)`. |
| Your held row | **PASS** | After saving 4.30 s: "YOU · REYNER_S6 4.3 ▲ HELD" sits under NOT RANKED after Skip Hickey. No pinned YOU row and Profile rank "—" (BUG-046, unchanged, still open). Shot 42. |
| 375 / 1280, BUG-048 | **PASS** | `scrollWidth` = viewport; `scrollHeight` 812 / 900 collapsed, expanded and after scrolling to the end; nav fixed. 28-state BUG-048 sweep on the demo: all 812, `scrollY` 0. |
| axe · console · tests | **PASS** | axe 0 collapsed, expanded and after the held save, both widths and both data sets. 0 console errors. Tests **66/66**, build OK, lint 6 (baseline). |
| Regression | **PASS** | BUG-007/008: SHEET / SHEET · UNCHECKED / ▲ HELD chips, 0 green on the board, header lines unchanged. BUG-022: Builds `#1–#7` (seed) / `#1–#6` (demo) on SHEET cards only; tooltips match. BUG-038/045: hero 8.92 after the held save, "No verified run yet" after deleting, Trap tab "Your best (8.92s)" / no YOU point. BUG-047: "—". |

New shots: `38-b027-collapsed-4-more-ranked-seed17-375` · `39-b027-keyboard-focus-ring-seed17-375` · `40-b027-expanded-show-less-seed17-375` · `41-b027-expanded-scrolled-to-end-seed17-375` · `42-b027-held-you-under-not-ranked-seed17-375` · `43-b027-collapsed-3-more-ranked-demo-375` · `44-b027-expanded-seed17-1280`. (The white box at the bottom of some shots is the QA probe output, not the app.)


---

# P1-20 · P1-19 · R-MR1 · platform branch (2026-11-30, Sofia)

Final tips tested: **`feat/visual-v4` @ `5464a7f`** (launch, 78 tests) and **`feat/platform-registry` @ `63f0d9b`** (platform, 113 tests). Both are local, not pushed, and both worktrees are clean at those SHAs.

## Verdict
- **Launch branch `5464a7f`: PASS.** P1-20 and P1-19 meet their ACs (including Theo's). No regression in BUG-007/008/022/027/038/045/047/048. Two new P2s are open; neither is in these items' scope and neither blocks the push:
  - **BUG-051:** the Garage build map prints raw variant ids.
  - **BUG-052:** sub-lines still clip at 375 next to tag chips.
- **Platform branch `63f0d9b`: PASS.**
  - 113/113 tests pass.
  - Page text vs the launch tip differs only in the D-4 About line and the full-system cat-back's 9 → 8 options. That includes its sheet no longer listing Milltek Resonated.
  - The R-MR1 saved-build spot check passes.
  - A1–A10 review: 6 strong, 4 weak or partial (A4, A5, A6, A9). Details below; none of them is a code defect.

## Method
- **Pinned exports.** Jun committed into the launch worktree while my first run was live: vite hot-reloaded `catalog.js` mid-pass, and the demo Parts rows changed under me. So every result here comes from a `git archive` export of an exact SHA, served through the same demo stubs:
  - exports: `qa/harness/snap/<sha>/src`
  - config: `vite.qa.snap.config.mjs`, with `QA_SNAP`, `QA_SEED=seed17|mr1a|mr1b` and `QA_PORT`
  - R-MR1 saved builds: `seedMR1a.js`, `seedMR1b.js`
- **Browser runs.** Headless Chrome over CDP at 375/320/280 (DPR 2, mobile) and 1280. Enter and Space are sent as real key events.
- **Walks.** The page-text walk and the sub-line walk are my own scripts, under my own filenames (`sofia-*`) in my session scratchpad.
- **Intermediate SHAs.** I also ran `2c16ce4`, `b188774` and `47f97d5`. I'm reporting only the tips, as briefed; `5094245` and `175a672` are red alone and were never tested.

## P1-20 (MP-3 → A): PASS
| Check | Result | Evidence |
|---|---|---|
| (1) Whole-board ranks under every filter | **PASS** | seed17: OEM turbo **05 Maroney, 06 Jarnet, 07 Fdot**, YOU 08; Big single 01–03 + "1 MORE RANKED" (Otis **04**), YOU 08. Demo: OEM turbo **06 Maroney**, YOU 07; Big single 01–03 + "2 MORE RANKED" (04 Otis, 05 Jones), YOU 07. The YOU row's gap is quoted by whole-board rank ("3.88s TO #6" under OEM turbo on the demo; it was "#1" on `d35411e`). Shots 45, 48. |
| (2) "All" unchanged | **PASS** | Page-text walk `5464a7f` vs `d35411e`: the "All" board text is identical. Every diff line is a P1-19 sub-line, a filtered-view rank, or the result line. |
| (3) Held / unchecked status unchanged by filters | **PASS** | OEM turbo: Calin is still unchecked; Big single: Hickey is still held, and Clayton/Emm/Trombley/Jones are still unchecked. No row changes group. |
| (4) N MORE RANKED counts the filtered list | **PASS** | seed17: 4 (All), 1 (Big single), none (OEM turbo). Demo: 3, 2, none. The button never sits below an unranked row. |
| (5) Result line | **PASS** | "3 OF 7 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD", in `aria-live="polite"`. Empty and 0px tall on Full weight. |
| Theo: line breaks | **PASS** | Measured per character on the live element, plus the exact App.jsx construction for N = 1, 6, 7, 12, 100, 120. **375:** one line for N < 10; for N ≥ 10 it breaks only after "·" ("10 OF 12 RANKED RUNS · / RANKS ARE FOR THE WHOLE BOARD"). **320 and 280:** always that single break. **N = 1:** "1 OF 1 RANKED RUN". No overflow at any width. Shots 46, 47. |
| (7) Profile = board | **PASS** | Profile #8 (seed17) / #7 (demo) = YOU row on every filter. |
| axe / overflow / height / console | **PASS** | axe 0 at all four widths on both data sets. `scrollWidth` = viewport; `scrollHeight` = 812 / 900. 0 console errors. |

## P1-19 (Parts sub-lines): PASS
- **Walk.** Every slot × every variant (plus none) × default / fuel-inert / needs 1, 2, 3, 4, 6 slots × run% {none, 7, 44, 100} × installed × enabler gates/supports × gain {5, 38, 243, 1200} × 3 targets: 8,056 lines (launch), 8,003 (platform).
  - Result on both branches: **0 over 34 chars, 0 slot/variant-id tokens, 0 "NOS", 0 same-name pairs within a slot.** Identical lines are allowed only on nameless enabler/needs lines, as ruled.
  - Stricter than Jun's test: my tokeniser splits on every non-word character, so `(ds1)` or `akra_slip,` would be caught. Words that are part of the variant's own visible name (e.g. "Peloquin", "PS4S") are allowed.
- **Needs cap.** With ≥ 3 missing slots, the longest lines are "needs stage 2 + custom map + spark" (34) and "needs stage 2 + 3 more" (22).
- **Names.**
  - Spark plugs: NGK 0.028" / 0.026" / 0.024" / HR9 0.022", Brisk ER12S / ER10S, Denso.
  - Fuel lines: R/E -6AN / -8AN / -10AN.
  - Engine oil: Motul X-cess / X-clean / X-power.
  - Enablers: "DS1 · gates turbo +243", "TGK 60mm · supports turbo +243".
  - Catalog: Garrett G40-1150 and G45-1500 present; 0 "NOS".
  - X-power buy link: `https://www.amazon.com/s?k=Motul+8100+X-power+10W-60`.
- **Installed fallback.** "Installed" when there's no catalog variant (unit-tested; not reachable in the UI because `slotVariantId` always resolves). 4 single-option slots return "" with no variant (unreachable for the same reason).
- **UI at 375 / 320.** The rendered lines match the walk and the document never scrolls sideways. But **10 / 23 of 32 lines clip with an ellipsis** when a tag chip shares the row → **BUG-052** (shots 49, 51). The AC is met; the visible text still loses the "+N" or "needs X" tail on those rows.
- **Not covered by P1-19:** the Garage build map still prints raw ids → **BUG-051** (shot 52).

## Platform branch `63f0d9b`
- **Tests:** 113/113. Build OK. Lint 6 (baseline).
- **Page text vs launch `5464a7f`: PASS.** Same 13 views on both: Garage, Parts installed + wishlist, the catback and catback_full sheets, Times (runs / trap / board / expanded / OEM / Big), Builds, Profile, Setup. The only diffs:
  - "Akrapovič · 9 options" → "8 options" (5 places)
  - the full-system sheet header "9 → 8 options", with its Milltek Resonated card gone
  - About: "Platform: C7 / C7.5 (2013–2018) · S6 · S7 · RS6 · RS7" → "Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8"

  Nothing else changed.
- **R-MR1 spot check: PASS.**
  - Case A, saved `{catback_full:"milltek_res"}` with catback empty: Parts shows Cat-back exhaust "Milltek Resonated · installed" and Cat-back · full system not installed ("Akrapovič · 8 options"). The catback sheet compares swaps against "your Resonated". Est. WHP is 568, the same as the launch branch with that pair still in `catback_full`. Shot 53.
  - Case B, `{catback:"awe_cb", catback_full:"milltek_res"}`: Cat-back exhaust = AWE Touring Edition, full system not installed, no blank part, WHP 569 (the plain demo). Shot 54.
  - axe 0 and 0 console errors in both cases.
- **Regression (platform):** BUG-048 sweep, 28 states, all 812.

## A1–A10 review (`src/platforms/platforms.test.js`, unchanged from `1260105` to `63f0d9b`) against plan §2.3

| Case | Verdict | Why |
|---|---|---|
| A1 (R-S3b) | **Strong** | Matches the reworded case exactly:<br>• asserts RWD vs pooled offsets ≥ 0.15 s apart (≈0.5)<br>• run at RWD + 0.35: Δ to RWD 0.35 ≤ 0.6, Δ to pooled ≈ 0.84 > 0.6, on the side away from pooled<br>• not held on RWD, held on pooled<br>• the at-median control is not held either way<br>One caveat: "pooled-only code" is simulated by overriding `offset: POOLED` on the new code. A3 shows the override and the pooled-only path agree, so it's acceptable. |
| A2 | **Strong** | RWD − 0.70 passes pooled and is held on the RWD offset. |
| A3 | **Strong** | 3 RWD rows → `used:false`, `reason:"thin"`. Whole verdicts `deepEqual` the pooled-only offset across 6 deltas. |
| A4 | **Weak / partial** | Proves the lib takes drivetrain from `car_snapshot`, not `ctx.modelId`, but only for a **trap-checked** run, where `modelId` never enters the verdict. A no-trap run (model basis) depends on `modelId` and `installedMap`, so in the app it *would* be re-judged after a re-save (BUG-011 is open, and `car_snapshot` isn't persisted until P0-04). Add a no-trap variant, and record A4 as lib-only until P0-04. |
| A5 | **Strong, one gap** | Held set and whole-board rank numbers asserted under drivetrain, chassis and class filters via `filterBoard`, with visible gaps. **Missing: a `trans` filter** (the case lists drivetrain, trans, chassis, class; the fixture has no trans field). |
| A6 | **Partial** | The two fakes (−1.5 / −1.6 s) are so far out that the pooled pass excludes them, so the test only shows gross fakes can't poison the group. It doesn't test the realistic case: fakes **inside** the pooled band but outside RWD (e.g. 2–4 "RWD" rows at the xDrive offset −0.30) dragging the RWD median toward pooled. Its two offset asserts are redundant (the second implies the first). |
| A6 guard (R-S3a) | **Strong** | All four "far" rows (+0.40–0.45) would be held under pooled. A guard applied *after* that exclusion would report `thin`, so asserting `reason:"guard"` plus `flagged:["rwd"]` really pins R-S3a's raw-median placement. |
| A7 | **Strong** | Unmapped car, a model with no drivetrain, and a run with no snapshot all give null → pooled; verdict equals pooled. Also covers R-S3c (1) (user runs never use the `car` string) and (3) (unmatched → null). **R-S3c (2)** (split-platform `carTokens` map only single-drivetrain tokens) isn't written; it's deferred by ruling until the first split platform's tokens exist. |
| A8 | **Adequate** | The run's `expected` = fixture curve + fixture xDrive offset, ≠ the 4.0T curve + 4.0T offset. The "never with 4.0T calibration" half only checks that the two platforms' C values differ, not that this run's estimate used the fixture's C. Minor. |
| A9 | **Weak (half vacuous)** | The C-threshold half is strong (4 rows → board C, 5 → RWD C = 1300, the 4.0T never gets one) and so is the ET half (p50 equal, ET = C / trap per C). But "held set and ranks identical in both" compares `rankBoard(board, judge)` with itself: the RWD-C time model is never passed to it, so `deepEqual(after, before)` cannot fail. It should compare the 4-row and 5-row boards' held/rank results, or show the judge takes no C input. |
| A10 | **Strong** | I checked it independently on the launch code (`2c16ce4` `LEADERBOARD` + its own `rankBoard`): offset −0.322 (n = 8), held [Skip Hickey], same order shape → hash **303def2fcea055fb**, equal to A10's pin. The 480-point grid hash I can't recompute outside the platform API; it's Jun's pin from `d35411e`. |

Fix the weak ones (A4 no-trap variant, A5 trans filter, A6 in-band poisoning, A9 real comparison) before the S58 cases A1–A10 are run on real rows (K4, phase 3 gate). None blocks this push.

## Regression on the launch tip `5464a7f` (375)
- BUG-048: 28 states, `scrollHeight` 812, nav fixed.
- BUG-038 / 045: hero 8.92 after a held 4.30 save; "No verified run yet"; held detail "You (held)"; Trap tab "Your best (8.92s)" / no YOU point.
- BUG-047: "—".
- BUG-007 / 008 / 022: SHEET / SHEET · UNCHECKED / ▲ HELD, 0 green on board and Builds cards, Builds `#1–#7` on SHEET cards only, tooltips `#1–#7` + HELD.
- BUG-027: button above every unranked row.
- axe 0 and 0 console errors throughout.
- Tests 78/78, build OK, lint 6 (baseline).

New shots:
- `45-p120-oem-whole-board-ranks-seed17-375`
- `46-p120-result-line-wraps-after-dot-seed17-320`
- `47-p120-result-line-wraps-after-dot-seed17-280`
- `48-p120-oem-demo-1280`
- `49-bug052-sub-lines-clipped-by-tag-chips-375`
- `50-p119-parts-installed-names-375`
- `51-p119-parts-320`
- `52-bug051-garage-build-map-raw-ids-375`
- `53-rmr1-catback-full-milltek-loads-under-catback-375`
- `54-rmr1-catback-taken-duplicate-dropped-375`


---

# BUG-051 / BUG-052 MERGE GATE: `fix/garage-map-sublines` @ `5b3a5f3` (2026-11-30, Sofia)

Branch cut from `main` @ `e92b358` (#3, #4, #6). Worktree `fix-051-052`, clean at `5b3a5f3`, 3 commits. Tests **121/121**, build OK, lint 6 (baseline).

## Verdict: **FAIL, narrowly.** One P2 at 320px (BUG-053). Everything else passes.
- **BUG-051: PASS.** No catalog id anywhere on the Garage or Planner build map, in every state I could reach.
- **BUG-052: PASS on Parts. FAIL on the build maps at 320.** Parts: 0 of 32 sub-lines clipped at 375 and 320. Garage: 1 of 18 clipped at 320 (the "·" after "AWE Touring Edition"). Planner: "ARM Motorsports Catless Race DP" is cut to "…Catless R" with no ellipsis. Both are BUG-053: the no-break segments can't wrap, and the clip is now silent.
- **Also found (P3, not blocking on their own):**
  - BUG-054: Planner lines split at the hyphen in "end-state".
  - BUG-055: Planner rows drop the reason for a long full name; "Milltek res" reads like a typo.
- **Fix suggestion for a quick re-gate:**
  - `overflow-wrap:anywhere` on `.bmap-sub` / `.sp-sub` (or a short-name fallback when the full name alone exceeds the column), and
  - U+2011 for "-" in `breakAfterDots`.

  I can re-test in about 10 minutes on the new SHA.

## Method
- Pinned exports of `5b3a5f3` and `e92b358` served through the demo stubs (`QA_SNAP`). One server per data set, on ports 5190–5195:
  - the demo build
  - R-MR1 case A (`seedMR1a`) and case B (`seedMR1b`)
  - `seedStale.js` (new): the demo build plus `cai: "qa_retired_intake"`, a variant no longer in the catalog
  - the 17-row seed
- Headless Chrome at 375 and 320 (DPR 2, mobile). Per sub-line I measured:
  - visual lines, per character
  - clipping (`scrollWidth > clientWidth`)
  - whether each line except the last ends in "·"
  - id tokens
  - row height
  - tag-chip position: beside the name or below it, and overlap with the sub-line
- Independent Node walk of `buildMapSubLine`: 2,013 lines.
- Page-text walk (`sofia-s-pt.json`, 13 views) plus a Planner capture, `5b3a5f3` vs `e92b358`.

## BUG-051 (Garage + Planner build maps): PASS
| State | Example on screen (375) | Result |
|---|---|---|
| Installed | "AWE AirGate Intake · installed", "APR · installed", "IE · installed", "NGK 0.024\" · installed" | 18/18 named, 0 ids. Shot 55 |
| Next, with caution chip | "Walbro · clears fuel sys ▲" | Named. Shot 56 |
| Not fitted | "DS1 · 43% of builds", "Turbosmart TS1 · 49% of builds", "TGK 60mm · 29% of builds", "APR DSG Tune · 16% of builds" | Named |
| Part no longer in catalog | `cai: "qa_retired_intake"` → "Installed" (Garage and Parts) | Pass. Shot 57 |
| R-MR1 saved builds | A: "Milltek Resonated · installed". B: "AWE Touring Edition · installed", duplicate dropped | Pass. Shot 58 |
| Planner keeps/orph | "IE · survives end-state", "Motul X-cess · survives end-state", "COBB · survives end-state" | 13/13 named, 0 ids. Shot 59. The "buy once, at the goal" line doesn't render in the demo state (nor on `e92b358`), so it's verified in the walk only: 0 ids |
| Walk | every slot × variant (+ none, + retired) × inst / next / next+clears / open ×3 / plan ×3 tails | 2,013 lines: **0 ids, 0 over 34** |

## BUG-052 (sub-lines wrap, never clip)
| Check | 375 | 320 |
|---|---|---|
| Parts, Installed + Wishlist, all groups expanded (none collapsed in this state) | 0 / 32 clipped, all 1 line | 0 / 32 clipped; 7 wrap, all only after "·" |
| Tag chip | beside the name on all 28 tagged rows, no overlap | beside, or below the name (Wastegate "TURBO MUST", Cat-back "SOUND MOD"), never over the sub-line. Shots 60, 61 |
| Parts row height ≥ 44 | 48–53px | 48–81px |
| Garage map clipped | 0 / 18 | **1 / 18** ("AWE Touring Edition ·" 132px in 126px; the "·" is hidden) → **BUG-053**. Shot 62 |
| Planner map clipped | 0 / 13 | **1 / 13** ("ARM Motorsports Catless Race DP" 195px in 157px → "…Catless R") → **BUG-053**. Shot 63 |
| Wraps only after "·" | Parts and Garage yes; Planner 1 row splits "end-" / "state" | Planner 4 rows split at the hyphen → **BUG-054** |
| Horizontal scroll / page height | none / 812 everywhere (BUG-048 sweep 28 states at 812) | none / 812 |

## Page text vs `e92b358`
- **Changed:** the Garage map, 18 lines (all ids → names; the full list is in my `sofia-ptcmp51.txt`). The Planner map, 13 lines (ids → names). The brief named only the Planner "next-up" line, but the keeps/orph rows are the same fix and expected under BUG-051.
- **Reorder only:** Parts installed, Parts wishlist, and both cat-back sheets. The tag now reads between the name and the sub-line; no text changed.
- **Identical:** Times (runs, trap, board, expanded, OEM, Big), Builds, Profile (About "Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8"), Setup.

## Regression: PASS
- **Board:** SHEET / SHEET · UNCHECKED / ▲ HELD, 0 green, NOT RANKED group, header lines.
- **Filters:** ranks 05/06/07 + "3 OF 7 RANKED RUNS · …" (seed17), 06 + "1 OF 6 …" (demo).
- **Result line:** breaks only after "·" at 320.
- **Profile:** #8 / #7.
- **R-MR1:** both cases, including "about the same as your Resonated".
- **BUG-038/045/047:** hero 8.92 / "No verified run yet", Trap tab, "—".
- axe 0 (23 runs at 375, 9 at 320). 0 console errors.

New shots:
- `55-bug051-garage-map-named-375`
- `56-bug051-garage-next-clears-chip-375`
- `57-bug051-retired-part-reads-installed-375`
- `58-bug051-milltek-resonated-installed-375`
- `59-bug051-planner-map-375`
- `60-bug052-parts-tags-beside-name-375`
- `61-bug052-parts-wrap-after-dot-tag-below-320`
- `62-bug053-garage-cutback-dot-clipped-320`
- `63-bug053-planner-name-clipped-and-end-state-split-320`


---

# RE-GATE: `fix/garage-map-sublines` @ `881d787` (2026-11-30, Sofia)

One commit on `5b3a5f3`: `components/SubLine.jsx` renders each sub-line as non-wrapping "·" segments. It measures the element and shows the first candidate (full name → shorter → no name) whose every segment fits. If none fits, it breaks mid-word. Worktree clean at `881d787`. Tests **121/121**, build OK, lint 6 (baseline).

## Verdict: **PASS.** BUG-051, 052, 053 and 054 are fixed. One new P3 (BUG-056) doesn't gate.

| Check | Result | Evidence |
|---|---|---|
| No line clips or ends cut | **PASS** | Per sub-line: `scrollWidth ≤ clientWidth`, and every `.seg` client rect inside the sub-line box. Garage 18, Planner 13 (12 with the retired part), Parts 32 installed + 32 wishlist. Demo, `seedStale`, R-MR1 A and B, each at 375 and 320: **0 clipped, 0 segments past the column**. |
| No split at a hyphen; wraps only after "·" | **PASS** | Visual lines measured per character: every non-final line ends in "·". 0 hyphen splits ("survives end-state", "Motul X-cess" whole). No segment wraps inside itself; the mid-word fallback (`.seg-break`) was never needed. Shot 67. |
| No catalog id, any state | **PASS** | On screen: installed, next + chip ("Walbro · clears fuel sys ▲"), not fitted, retired part ("Installed"), R-MR1 A ("Milltek Resonated · installed"), R-MR1 B (the duplicate dropped), Planner keeps. Walk over every candidate: `buildMapSubLines` 3,502 lines, `partsSubLines` 11,734. Result: 0 ids, 0 over 34, 0 "NOS"; the first Parts candidate always = `partsSubLine`. Shots 64–70. |
| 320 fallbacks | **PASS** | Planner downpipe "ARM Motorsports" (Jun's figure). Garage Cat-back "AWE · installed" (demo) / "AWE Touring Edition · / installed" (R-MR1 B). Parts rows wrap after "·", with the tag beside or below the name. |
| Re-measure on resize / rotation | **PASS when narrowing; P3 when widening** | Live 375 → 320 re-measures (Garage "AWE AirGate Intake · installed" → "AWE · installed"; Planner → "ARM Motorsports"), still 0 clipped. Rotation 375×812 → 812×375 → back: Parts 0 clipped at every step, page height = viewport. **Widening back doesn't restore the longer names** on Garage/Planner (BUG-056: the content-sized `.bmap-text` column). Text is never cut. |
| Font timing | **PASS** | `document.fonts` loaded, IBM Plex Mono confirmed. A ±1px resize re-measure changed **0** lines on Garage, Planner and Parts, so the initial measurement wasn't taken on a fallback font. |
| Page height, horizontal scroll, rows | **PASS** | `scrollHeight` 812 (portrait) / 375 and 320 (landscape) everywhere, nav fixed. `scrollWidth` = viewport. All rows ≥ 44px (48–81). BUG-048 sweep: 28 states at 812. |
| axe / console | **PASS** | axe 4.12.1: 0 on Garage, Planner, Parts, board and Builds at 375 and 320, every seed. 0 console errors or warnings in every run. |
| Page text | **PASS** | vs `5b3a5f3` at 375: identical in all 15 views, including the Planner. So vs `e92b358` still only the Garage map (18), the Planner map (13) and the Parts chip/sub-line order. |
| Regression on live features | **PASS** | Board: SHEET / UNCHECKED / HELD, 0 green, NOT RANKED. Filter ranks 05/06/07 (seed17), 06 (demo). "N MORE RANKED" 4/1 and 3/2. Result line one line at 375, breaks only after "·" at 320. Profile #8 / #7. About "Platform: 4.0T (C7, D4) · …". R-MR1 A/B. BUG-038/045/047. |

**Open, not gating:**
- BUG-055 (P3): the Planner drops the reason for a long full name; "Milltek res".
- BUG-056 (P3): a shorter name sticks after widening until reload; fix `.bmap-text{flex:1}`.
- Info: a single-option slot with no run % has "" as its last Parts candidate. It's unreachable at ≥ 320.

New shots:
- `64-regate-881d787-garage-map-375`
- `65-regate-881d787-garage-map-320`
- `66-regate-881d787-planner-375`
- `67-regate-881d787-planner-arm-motorsports-no-hyphen-split-320`
- `68-regate-881d787-parts-320`
- `69-regate-881d787-retired-part-installed-375`
- `70-regate-881d787-milltek-resonated-375`


---

# MERGE GATE: `fix/map-names-reflow` @ `36b7178` (2026-11-30, Sofia)

From `main` @ `6a0f45e`. 5 commits: `3ed299e` (BUG-056 `.bmap-text{flex:1}`), `d8a7b5b` / `c32646a` (BUG-055 plan lines, Milltek shorts), `4ac01e6` (AWE AirGate / ARM Catless DP / TGK BOV Kit shorts), `36b7178` (Theo's ruling: one line first, "kept at end-state", ≤ 359px tighter rows, stacked KEEPS/ORPH marker). Worktree `fix-055-056` is clean at `36b7178`. Tests **125/125**, build OK, lint 6 (baseline).

## Verdict: **FAIL** on two of Theo's added bars (BUG-057). Everything else passes.
1. **Planner end clearance:** scrolled to the end, the last row touches the bottom nav: **0.0px at 375, −0.4px at 320** (bar ≥ 16px). It already did this on `6a0f45e`. The Garage clears by 54.5 / 55.0px.
2. **Name column at 320:** the Garage "Cat-back exhaust" installed card is **59.8%** of its card (bar ≥ 60%). If "row" includes the × remove button, every installed row is 49–56%. Theo needs to say which width counts. The Planner is 63–70% on every row.

Fix for (1): ≥ 16px bottom padding on the Planner scroll content. Fix for (2): 1–2px off the card's gap or price width for that row, or Theo's ruling on the denominator. Expect a 10-minute re-gate.

## Method
- Pinned exports of `36b7178` and `6a0f45e` through the demo stubs (`QA_SNAP`). A preliminary pass on `c32646a` was run while Jun applied Theo's ruling; only the tip is reported.
- Seeds:
  - demo build
  - `seedStale` (retired intake)
  - R-MR1 A (`milltek_res` → catback)
  - R-MR1 B (awe_cb + the duplicate)
  - new `seedMilltekNo.js`: catback `milltek_cb` + catback_full `milltek_nonres`, so both "no res" shorts render
  - the 17-row seed
- Headless Chrome at 375 and 320 (DPR 2, mobile), live resizes in both directions, rotation 812 × w.
- Per row:
  - sub-line visual lines (per character), clipping, segments past the column, wrap points, hyphen splits, ids
  - row height
  - name-column width ÷ card (`.bmap-body`) and ÷ whole row (`.bmap-row`)
  - price font / align / white-space / line count
  - any sub-line segment rect overlapping the price's x-range
- Clearance: scroll every scroller to its end, then last `.bmap-row` bottom vs nav top (and `#demo-badge` top).
- Node walk of `buildMapSubLines(kind:"plan")` over the whole catalog.

## Results
| Check | 375 | 320 | Evidence |
|---|---|---|---|
| BUG-056 grow-back (no reload) | **PASS**: 375 → 320 → 375 restored exactly (Garage and Planner, all 5 seeds) | **PASS**: 320 → 375 → 320 restored exactly | e.g. Planner "AWE AirGate · kept at end-state" (375) ↔ "AWE · kept at end-state" (320) |
| Rotation (812 × w and back) | 0 clipped, page height = viewport | same | |
| No clip / segment past column / mid-word | 0 / 0 / 0 (Garage 18, Planner 12–14, Parts 32 + 32) | 0 / 0 / 0 | all seeds |
| Wrap only after "·", no hyphen split | 0 bad wraps, 0 hyphen splits | same | "kept at end-state" never splits |
| Planner wrap count (demo) | 3 of 13 wrap | **5 of 13 wrap** (ARM Catless DP, 034 Motorsport, Motul X-cess, Michelin PS4S, Turbosmart TS1). Jun reported 3 | Shots 73, 74 |
| Planner keeps name + reason | every row "· kept at end-state" | same | Walk: 357 lists / 527 lines, 0 without a reason, 0 without a name, 0 segments > 34, 0 ids |
| Price | Plex Mono, `text-align:right`, `nowrap`, one line, right edges aligned (Garage 294 installed / 344 others, Planner 344) | same (243 / 293; 293) | Shot 71 |
| No sub-line under the price | 0 | 0 | 31 rows × 5 seeds |
| Name column ≥ 60% at 320 | n/a | Planner 63–70% **PASS**. Garage card 60–72%, **Cat-back 59.8% FAIL** (49–56% incl. ×) | Shots 72, 74 |
| Rows ≥ 44px | Garage 51–65, Planner 51–65, Parts 48–68 | Parts up to 81 | none under 44 |
| Bottom clearance (scrolled to end) | Garage **54.5px** PASS. Planner **0.0px FAIL** | Garage **55.0px** PASS. Planner **−0.4px FAIL** | Shots 77–80. `6a0f45e`: Planner 0.3px |
| DEMO pill | demo harness only (`demo/demo-boot.js`, not in `src/`): over the Planner's last row by 13px. Not gated | same | Shot 81 |
| Milltek shorts | R-MR1 A "Milltek Resonated · installed"; no-res seed "Milltek Non-Resonated · installed" → "Milltek no res · installed" when narrowed | | Shot 75 |
| Page text vs `6a0f45e` | Planner 13 lines ("· kept at end-state", new shorts). Garage and Parts 2 lines each ("ARM Catless DP · installed", "TGK BOV Kit · 21% …"). All other views identical | Planner 13 lines | |
| Regression | Board ranks 05/06/07 + result line, NOT RANKED, About line, R-MR1 A/B, BUG-038/045/047/048 (28 states at 812) | result line breaks only after "·" | |
| axe / console | 0 / 0 | 0 / 0 | every run |

New shots:
- `71-gate-36b7178-garage-price-right-375`
- `72-gate-36b7178-garage-320`
- `73-gate-36b7178-planner-kept-at-end-state-375`
- `74-gate-36b7178-planner-stacked-marker-320`
- `75-gate-36b7178-milltek-non-resonated-375`
- `76-gate-36b7178-parts-320`
- `77-gate-clearance-garage-end-375`
- `78-gate-clearance-garage-end-320`
- `79-gate-FAIL-planner-last-row-touches-nav-375`
- `80-gate-FAIL-planner-last-row-touches-nav-320`
- `81-gate-demo-pill-over-planner-last-row-375-demo-only`


---

# MERGE GATE: `fix/map-names-reflow` @ `de5673c` (2026-11-30, Sofia)

From `main` @ `6a0f45e`. `de5673c` adds, on top of `36b7178`:
- `.plan-body` bottom padding 24px
- at ≤ 359px: `.bmap-body` gap 6px / padding 6px 8px, `.bmap-price` 10.5px, the Planner KEEPS/ORPH marker 32px and stacked
- SubLine re-measures on `document.fonts.ready` and `loadingdone`

Worktree `fix-055-056` is clean at `de5673c`, and the pinned export matches it (modulo CRLF). Tests **126/126**, build OK, lint 6 (baseline).

## Verdict: **PASS.** BUG-057 is fixed. BUG-055 and BUG-056 still pass. No regression.

## Method
- Pinned export `qa/harness/snap/de5673c`, served through the demo stubs (`QA_SNAP=de5673c`, new `main.snap-de5673c.jsx` + `snap-root-de5673c/`, Google Fonts link kept).
- Seeds: demo, `seedStale`, R-MR1 A/B, `seedMilltekNo`, seed17.
- Comparisons: `6a0f45e` (page text) and `36b7178` (control) served side by side.
- Headless Chrome, DPR 2, mobile.
- The full BUG-055/056 suite from the last gate, unchanged.
- Clearance probe: scroll every scroller to its end, then measure the last `.bmap-row` bottom against the nav top, plus the last visible element in the scroller.
- **Font-delay driver** (new): CDP `Fetch` holds every `fonts.gstatic.com` response for 10s, with a fresh profile per run. Mode `css` also holds the `fonts.googleapis.com` stylesheet, so `fonts.ready` resolves before any face exists. Per run:
  1. Capture the sub-lines while Plex Mono is not loaded.
  2. Wait for `fonts.status == loaded`, with Plex and Titillium present.
  3. Capture again, plus clip, segment and wrap checks.
  4. Force a ±1px re-measure; any change means a stale line.
- Font sweep: Garage, Planner, Parts × 300–414px, on the tip and on `36b7178`.

## Results
| Check | 375 | 320 | Evidence |
|---|---|---|---|
| Planner end clearance (≥ 16px) | **24.0px** PASS (23.6–24.5 over 6 seeds) | **23.8px** PASS | Shots 82, 83. Was 0.0 / −0.4 |
| Garage end clearance | 54.5px | 55.0px | Shot 84 |
| Name column ≥ 60% of `.bmap-body` at 320 | 62.6% / 58.8% (Garage / Planner, no bar) | Garage min **61.4%** (Cat-back "$1,749", was 59.8%), Planner min **64.9%**. All 5 seeds **PASS** | Shots 85, 86 |
| Font-load re-measure (woff held) | 0 clipped / 0 stale | 0 clipped / 0 stale | 60 runs. Re-chosen after load: Garage 300 "AWE Touring Edition" → "AWE", Planner 300/310 "AWE AirGate" → "AWE". Forced re-measure 0 diffs everywhere. Shot 89 |
| Font-load re-measure (stylesheet held) | n/a: the render-blocking font `<link>` (same in production `index.html`) holds the app boot, so no sub-line is measured before the faces exist | same | After release: 0 clipped, 0 stale |
| Control `36b7178` under the same delay | same re-choices (ResizeObserver fires when the Plex price narrows/widens) | same | The new listener is a second safety net, not the only path |
| BUG-055 reason kept, wraps after "·" only | 13/13, 3 wrapped | 13/13, 4 wrapped (demo; 4–5 other seeds) | Walk 357/527: 0 without a reason, 0 over 34, 0 ids |
| BUG-056 grow-back + rotation | restored exactly | restored exactly | every seed |
| Price | Plex Mono, nowrap, right-aligned, rights 294/344 | 10.5px, rights 243/293 | 0 sub-line segments under a price |
| Rows ≥ 44 / h-scroll / page height | 51–65 map, 48–81 Parts / none / 812 | same | landscape 375/320 too |
| Page text vs `6a0f45e` | Planner 13 lines; "ARM Catless DP", "TGK BOV Kit" (Garage, and wherever the Parts list renders); else identical | plus Garage "AWE Touring Edition · installed" (from `36b7178`'s `flex:1`; tip 320 text = `36b7178`) | |
| Regression | Board, NOT RANKED, filter ranks + result line, About, R-MR1 A/B, BUG-038/045/047/048 | | Byte-identical to the `36b7178` gate runs |
| axe / console | 0 / 0 | 0 / 0 | every tip run |

**New, not gating:**
- BUG-058 (P3, already on main): Planner "CHANGE GOAL" runs to x 332 and is clipped at 320.
- Info: the "Resonator delete + X-pipe" title ellipsizes at 320 (as on main, now 5px short instead of 22px).
- Info: the DEMO pill is now 11px clear of the last Planner card (demo harness only). Shot 90.

New shots:
- `82-gate-de5673c-planner-end-clears-nav-375`
- `83-gate-de5673c-planner-end-clears-nav-320`
- `84-gate-de5673c-garage-end-clears-nav-320`
- `85-gate-de5673c-garage-320-catback-61pct`
- `86-gate-de5673c-planner-stacked-marker-320`
- `87-gate-de5673c-planner-375`
- `88-gate-de5673c-parts-320`
- `89-gate-de5673c-font-held-then-loaded-planner-310`
- `90-gate-de5673c-demo-pill-planner-end-375-demo-only`
