# Visual direction v4 ("colour as evidence"): build notes

Owner: Jun · 2026-11-30 · Branch `feat/visual-v4` (stacked on `origin/feat/whp-likely-times`) · Not pushed.
Spec: `ux/visual-direction-v4.md` (§3.1 tokens, §3.4 migration map, §5-9, §12). Decisions V1-V3 = A (DECISIONS.md, 2026-11-30).
Scope was styling only. No copy, integrity logic, or verified/held/claim rule changed. Anything that needed one is in "Skipped".

## Commits (oldest first)
| SHA | Commit |
|---|---|
| adb6c79 | style(tokens): add the v4 evidence colours and a white focus ring |
| b25ecd6 | style(colour): green means verified, and nothing else |
| 11e3cf1 | style(colour): measured numbers are white, and yellow is only a flag |
| 38f53ab | style(evidence): claims are uncoloured and dashed, checked marks are solid chips |
| a4790dd | style(colour): blue means computed for your car |
| 92e29f2 | style(controls): field and button borders pass 3:1, and focus is always visible |
| 0082f0d | style(colour): align every selector with the v4 migration map |
| e0d96ed | style(evidence): draw ✓ and ▲ as SVG, hidden from screen readers |
| 8c89787 | style(motion): fades are opacity only, and reduced motion means none |
| 98ecdd3 | style(type): times read in white Plex Mono everywhere |
| 3c59fe8 | style(tokens): retire the old colour names |
| 09589a9 | style(a11y): chips hold their border under more contrast and forced colours |

Files: `src/App.jsx` (CSS string and class hooks), new `src/components/Glyph.jsx`, and one presentational field in `src/lib/runChecks.js` (see below).

## What maps where
- **Tokens (`:root`)**: added `--readout`, `--caution`(+bg .08/bd .45), `--model`(+bg .08/bd .45), `--line-control #60607E`, `--focus #FFF`. `--verify-bg/bd` are now .10/.40. `color-scheme: dark`. `prefers-contrast: more` lifts `--text-3` and `--line` and thickens chip borders. `forced-colors` gives chips a CanvasText border. The legacy `--measure/--relevant/--green/--yellow/--blue` aliases were added and then removed once nothing read them (§3.3 step 4).
- **Stays green (complete list)**: `.proof-log`, `.proof-link.proof-log` (the hero badge fill, verified only), `.lb-log`, `.cmt-proven`, `.gh-verified` (the Garage ✓ suffix, split from `.gh-gain`).
- **White `--readout`**: every measured number: Times hero, board times, run-card time/ET/mph/trap, Garage run card, splits, prices (`.vc-price`, `.act-card-price`, `.rfy-price`), public/share-card stats (inline colours removed), profile best, OTS-vs-custom times.
- **Blue `--model`**: est. WHP (Garage tile, profile, setup hero, activation factory whp, planner goal), ranges and the `est` sub-line, part gains (`.vcstat-val`, `.t-est-val`, `.sp-gain`, `.gh-gain`, `.act-gain`, `.act-hero-ready`, `.setup-hero-delta`, `.tcmp-ref-gain`, tune-comparison deltas), the progression-bar fill and planned hatch (45° at 50%), planned/wishlist marks, the Enabler label, the trap-chart model curve and lookup, the field-band "you" marker, the YOU row border, the Transformative tier.
- **Yellow `--caution`** (each renders a ▲ in the same row/label): held rows (now solid border on a caution fill), REVIEW chip, Garage ▲ CHECK card, ▲ HEADS UP, ▲ MAXED, ▲ THIS DEVICE ONLY, pre-save ▲ WILL BE HELD. Exception: `.v-alert.warn` (see Skipped #4).
- **Claims**: `.proof-claim` and `.run-card.run-claim` are `--text-2` with a dashed `--line-control` border; the 75% opacity is gone. Claim numbers are `--text-2` via `.gh-claim`, `.tm-claim`, `.grun-claim`, `.pfx-claim`, `.run-claim .run-time-big`. Pre-save claim outcomes (▲ WON'T RANK, ▲ SAVES AS A CLAIM) use a new `rf-cons-claim` style (dashed, uncoloured).
- **Orange**: unchanged for buttons/tabs/selected chips. Moved onto selected controls that were green/blue: the Installed/Wishlist toggle, the selected variant stripe, the public switch, admin picks, the share-copy button.
- **Neutral**: prices aside, everything else that was green or off-palette: toasts (`.save-toast`, `.admin-toast`), "✓ Saved" buttons, health OK, difficulty (C10), part tags (incl. the purple/red/off-blue ones), relevance labels (For your build, Curator pick, Like yours, Has your next part, Proven donor), pre-save WILL RANK, the attached-datalog card, the signed-in card, the board header slug, DA on the board.
- **Controls (C7)**: inputs, selects, outlined buttons and filter pills use `--line-control`. `outline:none` removed from `.rf-input`, `.pf-input`, `.run-ctrl-select`, `.tc-lookup-input`, `.admin-search` so the white ring shows; focused border is `--text-hi`. Log-a-run and Attach-datalog buttons are solid (dashed = claims). Disabled fuel segments and the magic-link button no longer use opacity on text.
- **Glyphs (C8)**: `Glyph` / `GlyphText` in `src/components/Glyph.jsx` draw ✓ and ▲ as 8px SVG (`currentColor`, `aria-hidden`, `focusable=false`) on: proof chips and hero badge, board LOG, held rank cell (14px), PROVEN, Garage ✓ suffix and "claim" line, CHECK, HEADS UP, THIS DEVICE ONLY, the hidden-claims footer, and pre-save labels. Label strings are unchanged (tests untouched).
- **Type (C5)**: Times hero is Plex Mono 600 40px (unit 16px), board times 17px, run cards 17px, Garage run card 22px, profile/public/share/build-card stats in Plex Mono 600.
- **Motion (§7)**: `fadeIn` is opacity-only, the bar fill eases over 200ms, toasts fade 150ms, and reduced motion sets `animation:none; transition:none`. No count-ups existed or were added.

### The two rows Theo left to me
- **`.slot-card.sel`** → `--line-control`. It's dead CSS on this branch (no JSX applies `.sel`), so it's the neutral control border rather than `--action`.
- **`.tcmp-anchor strong`** → `--readout`. The string is APR's published S6/S7 60-130, `11.32s → 9.93s`: a sourced measurement, not something we computed.

### Where I didn't follow §3.4 exactly
- `.hdr-slug-verify`: the map says "no JSX use", but it is used (the header slug tone `"verify"` on the Leaderboard segment, "✓ DATALOG GATED"). I made it `--text-2` instead of deleting it.
- `.pbar-ceiling-lbl`: the map calls it "1400+ TOP END", but that's `.pbar-top`, which stays `--text-3`. `.pbar-ceiling-lbl` is the ceiling readout above the bar ("638 DAILY ✓"), so it's `--text-hi` like the goal.
- `.tcmp-col.custom .tcmp-big`: the map says `--model`, but it's the user's own measured custom-tune time (`cmp.cT`), so it's `--readout`. `.tcmp-empty strong` / `.tcmp-empty-note strong` wrap the words "OTS", "Custom" and "Reference", which aren't estimates, so they're `--text-hi`.
- Class names: estimates use `.gh-model`, not `.gh-stat-val.est` (`.gh-stat-est` already exists as a size class, so `.est` would read ambiguously). The profile uses `.pfx-model`, `.pfx-readout` and `.pfx-claim`; `.pfx-est` stays a size class.

## Skipped, and why (needs copy, markup or logic, or a decision)
1. **✓ on things that aren't verified** (copy): `PLUG-IN · REVERSIBLE ✓` and `★ 4.7` on the activation card (C9), the ceiling `✓` on the progression bar, `✓ OK` health chips, `✓ In your build / On your wishlist`, `✓ Saved`, `Saved ✓`, `logged ✓`, `Link copied ✓`, `✓ SIGNED IN`, `✓ Magic link sent`, `✓ Times imported`, `✓ DATALOG GATED`, `✓ DA 410` on the YOU row, the `✓` in the datalog card (map says swap it for a file glyph), `[✓]` installed brackets, and `★` ratings on variant cards. They're all neutral-coloured now, but the character is still there. Theo/Priya to decide the wording.
2. **The YOU row still shows a rank number** (logic, D3-A): the row computes `place` and prints it. v4 §9.5 wants `—` plus "would place #N (unranked)". The rank cell is styled `--text-3` so it reads quieter, but the copy/logic change is Priya's.
3. **The public page's Runs tab dot** (`.pub-mod-dot`, BUG-037): the map says to replace it with an `EvidenceChip`. That's a markup and data change, and this branch has no EvidenceChip component (the §9.1 family `✓ LOG · DRAGY`, `▲ HELD`, `SHEET`, `▲ CLAIM · UNCHECKED` isn't on this branch). The dot is neutral grey for now, so a claim no longer looks verified.
4. **Fitment warnings use ⚠, not ▲** (`.v-alert.warn`: "Also needs", "Fuel hardware does nothing without a tune", notes). I kept them `--caution` because they are real warnings, but §12.2 says yellow only appears with a ▲. Theo: swap ⚠ → ▲ (copy), or I make them neutral. Same for `⚡ Conflicts with` in `--danger`, and the `📊`/`🏁` emoji in tune comparison (§8 says no emoji).
5. **Garage tile fonts and sizes** (§5 Readout M, 22/19px Plex Mono, grid `1fr 1.3fr .9fr`): I didn't do these. The R11 range fit was measured in Titillium, and Plex Mono is about 10% wider. I couldn't visually check 375px here (below), so I left the tiles in Titillium rather than risk a broken range. Same for the Activation, Setup and Planner hero hp (still Titillium, now blue).
6. **Activation `[→]` orange marks** (C11: `.act-h2-mark`, `.act-step-now .act-mark`) are still orange. They're in my list to change to `--text-2` / `--text-hi`. It's a one-line change each; I left them out because the map didn't list them. Happy to add.
7. **Count copy**: "N out of 10 builds like yours start here" (`.act-card-proof`) is `--text-2` now, but the count itself goes under honest-stats Outcome B (copy).
8. **`.dl-error` role**: I changed `role="status"` to `role="alert"` per the map (`--danger` = errors). It's a markup change, not copy. Revert if you'd rather keep this branch purely CSS.
9. **`UNCHECKED_CONSEQUENCE.tone`** in `src/lib/runChecks.js` went from `"warn"` to `"claim"` so the pre-save claim line can be styled as a claim. `tone` is only ever used as a CSS class suffix. Label, text and every test assertion are unchanged.

## Verification
- `npm test`: 53/53 pass. `npm run build`: OK (the existing >500 kB chunk warning only). `npm run lint`: 6 problems (5 errors, 1 warning). That's exactly the baseline of `origin/feat/whp-likely-times`: App.jsx's 5 (unused `PerfBar`, empty catch, set-state-in-effect, exhaustive-deps warning, unused `time_val`) plus `api/parse-draggy.js` no-undef. I added none. (The brief said 5, but this base branch already has 6.)
- §3.4 F / §12.1 greps: `grep -nE "var\(--(measure|yellow|relevant|blue|green)" src/App.jsx` → nothing. `grep -nE "rgba\((0,232,135|255,208,0|68,153,255)" src/App.jsx` → only the two `:root` token lines. `grep -n "var(--verify" src/App.jsx` → only `.gh-verified`, `.proof-log`, `.proof-link.proof-log`, `.cmt-proven`, `.lb-log`.
- **Not visually verified.** No dev-preview browser tool was available, and headless Chrome won't start inside this sandbox. I did not bypass the sandbox. The changes were checked by selector and specificity, not by eye. Sofia's pass below is the real check.

## For Sofia
- Screenshot every tab at 375×812 (Garage, Parts, Times: runs/trap/board, Builds, Profile, the setup and planner sub-views, the public sheet). Check: no horizontal scroll; the Garage range still fits on one line; Times hero `40px` mono fits next to the badge; board times right-align with the new LOG/REVIEW chips under them.
- §12.1/12.2: green appears only on the verified chip/badge, LOG, PROVEN and the Garage ✓ suffix. Yellow appears only beside a ▲. Known exception: `.v-alert.warn` uses ⚠ (Skipped #4).
- §12.4: a claim run card is dashed, `--text-2`, full opacity. Run axe color-contrast on Times with a claim run and with a held run.
- §12.5: Tab through the orange primary (`Log a run`), the run form inputs and select, the trap lookup input, and a ProofBadge. The ring should be white, 2px, offset 2px, and visible on all of them. Inputs previously had `outline:none`.
- §12.6: input and outlined-button borders should read `#60607E` (3.27:1 on `--bg`).
- §12.7: ✓/▲ in chips are SVGs. Check Android Chrome vs iOS Safari, and with VoiceOver/TalkBack confirm no glyph is read ("LOG", not "check mark LOG").
- §12.8: with reduced motion on, nothing animates (the toast, sheet fade, bar fill and the run-loading spinner, which will now sit still).
- Regression risk: the Plex Mono switch on run cards (17px) and board times (17px) changes row heights slightly. Also check the setup fuel row on Stock: it used to be dimmed by opacity and is now a quieter fill with `--text-3` text.
- Data note: the "you" point on the trap chart is now white and its guide line `--text-2` (map). The model curve is blue and the real sheet points are `--text-3`.

## BUG-038 fix (P1, approved by Darrell): commit 99251cf
- New `bestVerifiedRun(runs, ctx, { isProven, judge })` in `src/lib/runChecks.js`, built from the predicate the board already uses for your row: evidence (`myProof`) AND checked AND not held (`judgeMyRun`). App passes its own `judgeMyRun`, so the held call is identical to the Garage's and the board's.
- Now verified-only: Times hero (and its percentile and field-band marker), Profile 60-130 stat, share card "Best run", own public page, community build cards' best and their ✓ PROVEN (they used `bestT60130 != null`, which included held runs and claims). With no verified run, the hero reads "No verified run yet" (fixes "—s").
- Run cards: a held 60-130 shows `▲ HELD` (caution, solid) on a held card. It no longer shows the green `✓ LOG`. Profile rank is gated on `!myRunVerdict.held`, like the board.
- Unchanged on purpose: the Garage tile and run card still use `bestCountableRun`. Held shows ▲ CHECK; an unproven run shows "claim". `bestCountableRun` itself is unchanged.
- Not fixed, flagged: Profile rank still counts against every sheet row with a time, not `board.ranked` (BUG-003 formula). The community `bestTrapRun` is still checked-but-maybe-held.
- For Sofia: re-run the 4.30 s held repro. The hero should read "No verified run yet" (or the next verified run), the run card ▲ HELD, Profile no rank, and the share/public best "—" or the verified time.

## BUG-045 / BUG-047: commit ff027db
- Trap chart tab: plots `verifiedBest` (no YOU point when there's none). It was getting `bestRun60130`, which includes held runs.
- `TrapChart` takes `kind` ("best" | "claim" | "held" | "run") in place of `claim`. Run detail: "Your best" only when the opened run is the verified best; "This held 60–130…" (legend "You (held)") for a held run; "This claimed…" for a claim; "This 60–130…" otherwise. New wording ("This held", "This", "You (held)") is for Theo to confirm.
- BUG-047: community build card with no verified run shows "—" (the unit renders only with a time).
- BUG-046 untouched (waiting on Priya's ruling).
- Tests: the old `claim={!proof.proven}` source assertion now checks `kind`; a new test covers BUG-045 and BUG-047.

## BUG-022: commit 46fe5e2 (local, 1 ahead of origin/feat/visual-v4, not pushed)
- New `boardAll = rankBoard(liveLeaderboard, judgeBoardRow)`: the board's own function and judge, over the unfiltered board (the Times "All" view). `lbCalibration`/`judgeBoardRow` were moved up unchanged so the run-detail chart can use them.
- Builds "From the leaderboard" cards follow board order. Held → `▲ HELD` (caution chip), no rank. Checked → `✓ PROVEN #N`, with N the derived rank. Unchecked sheet row (no trap) → `SHEET · UNCHECKED` (dashed, §9.1) plus the board's rank.
- Trap chart tooltips: derived rank or `HELD`, via `boardRows`.
- Stored `rank` is now only loaded (`.order("rank")` and `rank:r.rank` in the Supabase load), never rendered.
- Open inconsistency (BUG-008 / P0-04): Times → Leaderboard still shows `✓ LOG` on unchecked sheet rows; the Builds cards now say SHEET · UNCHECKED for the same rows. BUG-046 untouched.

## BUG-048: commit 9f02ab7 (local, not pushed)
- `.cmt-card` and `.bmap-row` get `position:relative`. The tab scroll areas (`.garage-area, .parts-area, .times-area, .lb-area, .profile-area, .build-inner, .setup-area, .sp-scroll, .sheet-body`) are now `position:relative`, so an `sr-only` (or any absolute) child can't be laid out against the page.
- Every existing `position:absolute` rule already had a positioned parent, and there are no inline absolutes, so nothing else should move.
- For Sofia: `document.scrollingElement.scrollHeight` should be 812 on Builds and Garage at 375×812; the tab bar stays at the bottom.

## BUG-008: commit 4c1eaa2 (local, not pushed)
- Board ranked rows: `✓ LOG` → `SHEET` (solid `--line-dashed`, `--text-2`, no glyph, new `.proof-sheet`) or `SHEET · UNCHECKED` (dashed `.proof-claim`). Held rows: `REVIEW` → `▲ HELD` (`.proof-held`), on sheet rows and your own held row.
- One chip for both surfaces: `src/components/SheetChip.jsx` + `src/lib/sheetLabel.js` (`sheetRowLabel({held, checked})`). The Builds "From the leaderboard" cards use it too, so a checked sheet row there is `SHEET`, not `✓ PROVEN`. A sheet row is never ✓ or green on either surface.
- Requirement line: "60–130 · AUDI 4.0T · CATLESS DOWNPIPES · DATALOG REQUIRED" → "60–130 · AUDI 4.0T" / "SHEET TIMES AND VERIFIED RUNS · HELD TIMES DON'T RANK" (interim, replaced in the BUG-007 commit). The line now has 18px side padding, so it isn't flush to the edge (the BUG-017 item for this line).
- Header slug on the board: "✓ DATALOG GATED" → "60–130 MPH" (the same as the other Times segments). `.hdr-slug-verify`, `.lb-log` and `.lb-review` CSS are gone (unused).
- D4-A attribution under the board: "SHEET TIMES: AUDI 4.0T DRAG RACING LEADERBOARD ↗". It links the view-only sheet (`SHEET_SOURCE` in `boardData.js`; the URL was already in the source comment and the bizdev notes), opens in a new tab, has a 44px target and an aria-label. "Remove my name" is left out until P1-03 has a route (no dead link).
- No OG/share/public surface repeated the old strings (I grepped `index.html`, `api/`, `public/`, `src/`).

## BUG-007: commit 6ccb7fb (local, not pushed). Darrell's scope change, 2026-11-30
- `rankBoard` returns `{ ranked, unchecked, held, noTime, all }`. Ranked = checked AND not held. Unchecked = has a time but `checked:false` (no trap, no model time), with `rank:null`. `all` = ranked, unchecked, held, noTime.
- Board: a new unchecked group below the ranked rows. It has a dashed, uncoloured row, "—" in the rank cell, the `SHEET · UNCHECKED` chip on its own line in the middle column, and "NOT ENOUGH DATA TO CHECK · UNRANKED". The chip is not under the time: at 375 the 130px chip in the right column cut the spec line down to a few characters. "N MORE" still counts ranked rows only.
- Followers: the Builds cards lose "#N on the board" for unchecked rows (they already used `rank != null`). The "faster than N% of field" percentile is now `boardAll.ranked`. Profile rank is now `boardAll.ranked`, which also stops faster *held* rows counting (the BUG-003 formula noted under BUG-038). The run-form "enters at #N" already used `board.ranked`. Trap-chart tooltips have no change, because unchecked rows have no mph and aren't plotted.
- Header line 2 is now the evidence-labels §4 copy: "RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK" (true now). "HOW WE VERIFY ›" is not built yet (no disclosure, so no link).
- New order on the live seed (17 rows): ranked #1 Level 4.03, #2 Romero 4.10, #3 FE 4.33, #4 Otis 4.96, #5 Maroney 5.04, #6 Jarnet 6.38, #7 Fdot 8.22. Unchecked: Clayton 4.49, Emm 4.80, Trombley 4.91, Jones 4.97, Calin 8.02. Held: Hickey 4.71. No 60–130: Menon, Kasaraneni, Cao, Arendt.
- Tests: 57 → 63 (sheetLabel.test.js ×3, rankBoard BUG-007 ×3). Updated: R9 counts, the BUG-022 Emm/Otis ranks, the Builds chip assertion, and the Profile-rank source assertion. Build OK. Lint is at the baseline of 6 problems (5 errors, 1 warning), none new. axe at 375 on the board: 0 violations. Page scrollWidth is 375.
- Still open: the "N MORE" divider sits below the unchecked/held/no-time groups, so "4 MORE" reads as if it belongs to them (BUG-027). The held reason line still says "OUTSIDE THE VERIFIED BAND" (evidence-labels §3). The YOU row still shows a padded rank and `✓ DA` (BUG-042). Names are still real (P0-08). The demo still serves `DEMO_LEADERBOARD` (BUG-021), so the demo board shows 3 unchecked rows, not 5.

## BUG-027: commit d35411e (local, not pushed). Darrell approved, 2026-11-30
- Board order now: ranked #1–#3 → `N MORE RANKED` button → (once expanded, #4–#N in place, and the button reads `SHOW LESS`) → your pinned YOU row → `NOT RANKED` heading → unchecked rows → held rows → your own held row → `NO 60–130 TIME` divider + quarter-mile-only rows → claim footer, sheet attribution, CTA.
- Before, a plain `div` divider read `{N} MORE` and sat below the unchecked, held and no-time rows, and ranks 4–N were viewable nowhere. Now it's a `<button class="lb-more" aria-expanded>`: dashed rules either side, an orange (`--action`) label, 44px tall, full width, and the global white focus ring. Enter or Space toggles it. Changing the class filter collapses it. No spec wording existed, so the labels are "N MORE RANKED" / "SHOW LESS".
- New pure helper `rankedView(ranked, { top, expanded })` in `src/lib/integrity.js` returns `{ shown, more }`. `more` counts ranked rows only.
- The `NOT RANKED` heading (same style as the `NO 60–130 TIME` divider) shows when there's an unchecked or held row, or your own held row. Your held row moved from the bottom of the list into that group.
- Measured at 375 (harness, demo seed): All = 3 rows + "3 MORE RANKED" (44×339), expanded to #1–#6 + "SHOW LESS" (focus ring solid 2px white after keyboard Enter); Big single = "2 MORE RANKED"; OEM turbo = no control (≤3 ranked). scrollWidth 375, axe 0 violations, in all states.
- Tests: 63 → 66 (`rankedView` in integrity.test.js; render order and toggle wiring in the new `boardOrder.test.js`). Build OK, lint at baseline (6).
- Still open: ranked rows are still `<button>`s with no action (evidence-labels §1 #9). The YOU row is pinned under the list rather than slotted at its place when expanded. A "would place" / unranked treatment for it is D3 work.
