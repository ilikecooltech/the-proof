# QA bug log

Owner: Sofia · Opened 2026-11-29 (session 1)

**Environment for every "repro" below:** the working tree on `leaderboard-sync` (including Darrell's uncommitted `App.jsx` diff), served through the stubbed demo config at `http://127.0.0.1:5199` (in-memory Supabase stub, no `.env`, network guard on). "Code" means confirmed by reading source or running `src/lib/*` in Node, not reproduced in the UI. The harness can't drive the native file picker, and `api/parse-draggy.js` is excluded while Jun changes it. I can't save screenshots to disk from the preview tool, so evidence is the on-screen text, quoted verbatim.

**Severity:** P0 = breaks the "board never lies" or another launch bar · P1 = wrong data or trust signal, or an AA failure on the core loop · P2 = degraded, workaround exists · P3 = polish.

| ID | Sev | Area | Title | Status |
|---|---|---|---|---|
| BUG-001 | **P0** | Integrity | A 60-130 time of 0 (or negative) plus any URL verifies and ranks #1 | Open |
| BUG-002 | **P0** | Integrity | A video or slip URL alone verifies and ranks ("Verified by time slip") | Open (P0-04 scope) |
| BUG-003 | P1 | Integrity | Three different rank formulas: Profile #11 vs board #10, and a held run shows "#1 RANK" | Open |
| BUG-004 | **P0** | Integrity | Any attached datalog, even one that failed to parse, verifies the run | Open |
| BUG-005 | P1 | Integrity | Time edited after OCR or datalog keeps "proven"; no OCR-vs-split check | Open (P0-04 scope) |
| BUG-006 | P1 | Integrity | OCR with null time keeps the stale typed time and attaches splits | Open |
| BUG-007 | P1 | Integrity | Unchecked board rows (no trap) rank | **Fixed** @ `6ccb7fb` on `feat/visual-v4` (verified 2026-11-30, demo board and the 17-row live seed) |
| BUG-008 | P1 | Integrity/copy | Sheet rows show "✓ LOG", header says "DATALOG REQUIRED" / "✓ DATALOG GATED" | **Fixed** @ `4c1eaa2` on `feat/visual-v4` (verified 2026-11-30). "HOW WE VERIFY ›" and "REMOVE MY NAME" deliberately deferred (no dead links) |
| BUG-009 | P2 | Integrity | Board times with a suffix ("5.03s") or extra decimals aren't normalised; malformed time is shown as "1/4 ONLY" | Open |
| BUG-010 | P1 | Integrity | No duplicate-run detection | Open (P0-04 scope) |
| BUG-011 | P1 | Integrity | Own runs re-judged against the current car (no car snapshot) | Open (P0-04 scope) |
| BUG-012 | P2 | Data | Default run date is UTC (tomorrow in US evenings) | Open |
| BUG-013 | P1 | A11y | C5: Draggy import not keyboard-reachable | Open (P0-10) |
| BUG-014 | P1 | A11y | Datalog attach label shows no focus indicator | Open (P0-10) |
| BUG-015 | P2 | A11y | Save toast and Draggy error aren't announced (S7 residual) | Open |
| BUG-016 | P2 | A11y | Residual AA items: S8, M3, M5, M7, M9 | Open |
| BUG-017 | P2 | Layout 375px | Garage trap suffix clipped; power-bar labels collide; board requirement line flush to edge | Open |
| BUG-018 | P1 | OCR | km/h screens are stored as mph; no unit field | Open (re-test after P0-01) |
| BUG-019 | P3 | Tooling | `npm run lint` fails (10 errors) and lints `.claude/worktrees/` | Open |
| BUG-020 | P3 | Copy | Held reason rounds 0.61 s to "0.6s", which reads as inside the 0.6 s tolerance | Open |
| BUG-021 | P2 | Test env | Demo stub serves `DEMO_LEADERBOARD`, so the synced sheet constant (quarter-mile-only rows, `board`) never renders on the demo | Open |
| BUG-022 | **P1** | Integrity | Builds "From the leaderboard" and Trap Chart tooltips show the **stored** rank (4.33 "#2" above 4.10 "#3") and call a held row "✓ PROVEN #5" | **Fixed** @ `46fe5e2` on `feat/visual-v4` (verified 2026-11-30). Board still shows ✓ LOG on unchecked sheet rows (BUG-008) |
| BUG-023 | P1 | Integrity | Null 60-130 read as 0 in "faster than N% of field" (and blank datalog cells read as 0) | Open (session 2) |
| BUG-024 | P1 | Integrity | A hand-typed **claim** becomes "BEST RUN" on the share card, public sheet and Profile header | Open (session 2) |
| BUG-025 | P1 | Integrity | Evidence can be forged through the `note` column (`__splits__:` / `__datalog__:` markers) on a direct insert | Open (session 2; P0-04/P0-07 scope) |
| BUG-026 | P2 | Integrity | Splits survive a run-type change after import, so a 1/4-mile claim saves as "proven" | Open (session 2) |
| BUG-027 | P2 | Integrity/UX | "N MORE" hides ranked rows 4–N with no way to view them | **Fixed** @ `d35411e` on `feat/visual-v4` (verified 2026-11-30): "N MORE RANKED" / "SHOW LESS" toggle right after ranked #3, unranked groups under a "NOT RANKED" heading |
| BUG-028 | P3 | Share | Public-sheet "Copy link" writes `theproof.build/@…` with no `https://` and gives no confirmation | Open (session 2; P0-02 scope) |
| BUG-029 | **P1** | Integrity | A real big-turbo 60-130 (4.3 s, no trap) is held when the parts aren't entered (GP-1) | Open: predates P1-10; P0-12 covers it (R13/R19). Re-run @ `2709772`: S6 with only a G40 at 4.30 is now held too |
| BUG-030 | **P1** | Integrity | P1-10's fitted model basis changes who is held: the demo user's datalog-proven 8.92 s S6 run goes from ranked to held | **Fixed** @ `7836800` (R9, fast side only); verified @ `2709772` |
| BUG-031 | P2 | Layout 375px | Garage 60-130 estimate range wraps at the en dash ("6.3–" / "7.3") | **Fixed** @ `2c2c8f3`; widths measured @ `2709772` (R22) |
| BUG-032 | P3 | Copy | The held reason quotes the model as a lone 2-dp estimate ("the 6.77s model") | **Fixed** @ `46f7ce5` (R12); verified @ `2709772` |
| BUG-033 | **P1** | Integrity | 2.0T/3.0T runs without a trap are never checked (null anchor): a 0.50 s 60-130 with a datalog becomes ✓ proven, best run and Profile #1 | **Fixed** @ `63afc49` (R23, unchecked = claim); verified in browser on A6 2.0T + A7 3.0T. Pre-save promise gap is BUG-036 |
| BUG-034 | P3 | Copy | Swap cards name the fitted part without its brand ("than your Stage 2" could be SRM or Unitronic) | Open (P1-10, R10) |
| BUG-035 | P3 | Copy | The held line measures the gap from the midpoint but quotes a range ("3.2s quicker than the 6.8–8.3 s estimate") | Open (P1-10, Theo copy) |
| BUG-036 | P2 | Integrity/copy | Pre-save line promises "WILL RANK … enters the OEM turbo board at #1" for an unchecked run (A6 2.0T, 0.50 s); after save it is a claim and unplaced | **Fixed** @ `e76e64e`; verified in browser @ `2ba957c` (60-130 and 1/4 pre-save lines) |
| BUG-037 | P2 | Evidence labels | Public page Runs tab shows every run with a `--verify` green dot and no claim label; a 0.5 s claim tops the list in "verified" green | Open (pre-existing since `d88c852`; P0-04 label pass) |
| BUG-038 | **P1** | Integrity | Times hero shows a **held** run as "Your best 0.5s ✓ PROVEN · Verified by time slip" while Garage marks it ▲ CHECK; empty best renders "—s" | **Fixed on the listed surfaces** @ `99251cf` (hero, run cards, Profile stat and rank, share card, public page, community builds; verified 2026-11-30). Residual BUG-045 **fixed** @ `ff027db`. **Closed** (verified 2026-11-30) |
| BUG-039 | P3 | Copy | Leaderboard footer counts unchecked claims as "no datalog"; save toast "LOGGED ✓" uses the verify glyph for "saved" | Open (Theo) |
| BUG-040 | P3 | Copy (visual v4) | Field-band caption says "YELLOW LINE = YOUR 8.92"; the marker is now `--model` blue, and isn't drawn in the open-ended top band | Open (`feat/visual-v4` @ `09589a9`) |
| BUG-041 | P3 | A11y (visual v4) | `prefers-contrast: more` 1.5px chip border never applies: later `border:` shorthands win on source order | Open (`feat/visual-v4` @ `09589a9`) |
| BUG-042 | P3 | A11y (visual v4) | Text ✓/▲ still read aloud: `▲ MAXED`, `clears fuel sys ▲`, YOU row `✓ DA`, `✓ DATALOG GATED` (§12.7) | Open (Jun/Theo). `✓ DATALOG GATED` gone @ `4c1eaa2`; the other three remain |
| BUG-043 | P3 | Evidence labels (visual v4) | Parts gains are blue but carry no "est" (`+74` in the list, `+WHP +74` on the card) (§12.3) | Open (Theo copy / EST chip) |
| BUG-044 | P3 | Polish (visual v4) | Draggy import button is dashed orange (dashed = claims) with a 📷 emoji (§8); measured times shown at 1 dp ("8.5s") | Open |
| BUG-045 | P2 | Integrity (BUG-038 residual) | Trap chart tab and the run-detail chart call a held run "Your best 60–130 (4.3s)" and plot it as YOU, while the hero shows the verified 8.92 | **Fixed** @ `ff027db` (verified 2026-11-30) |
| BUG-046 | P2 | Integrity / ruling | A held fastest run removes your verified placement: the board YOU row becomes the held 4.3 and Profile rank goes to "—", although a verified 8.92 exists and the hero shows it | Open (needs a Priya ruling; pre-existing board logic) |
| BUG-047 | P3 | Copy | Community build cards with no verified run render "—s" (unit after the dash), the same defect the hero just lost | **Fixed** @ `ff027db` (verified 2026-11-30) |
| BUG-048 | P2 | Layout 375px | The Builds held chip `sr-only` escapes the scroll container: the document grows to 2768px, and the bottom nav can scroll up mid-screen (Garage has the same pre-existing pattern, 1508px) | **Fixed** @ `9f02ab7` (verified 2026-11-30; Garage and planner fixed too) |
| BUG-049 | P3 | Layout 375px | Builds leaderboard cards with `SHEET · UNCHECKED`: the wider chip pushes the "s" unit onto its own line and "#6 on the board" to the card edge | **Fixed** @ `6ccb7fb` (as a side effect: unchecked cards lost "#N"; verified 2026-11-30) |
| BUG-050 | P3 | Evidence labels (visual v4) | Builds "From the leaderboard": unchecked and held cards keep the time in white `--text-hi`, while the board greys the same times (`--text-2` unchecked, `--text-3` held) | Open (`6ccb7fb`) |
| BUG-051 | P2 | Copy / launch polish | Garage build map prints raw variant ids under every row ("awe_cai · installed", "ds1_srm · 43% of builds", "walbro_flex · E85 Injector Kit · …"): the P1-19 defect on the first screen, which P1-19's ACs (Parts rows only) don't cover | **Fixed** @ `881d787` on `fix/garage-map-sublines` (verified 2026-11-30, gate PASS; in production once merged) |
| BUG-052 | P2 | Layout 375px | Parts sub-lines fit the 34-char budget but still clip at 375 when the row has a tag chip: 10 of 32 rows end in "…", losing the gain or the prerequisite ("TGK 60mm · supports tur…", "44% run this · needs HPF…"); 23 of 32 at 320 | **Fixed** @ `881d787` (Parts and build maps: 0 clipped at 375/320, verified 2026-11-30) |
| BUG-053 | P2 | Layout 320px | `5b3a5f3`: a sub-line segment wider than the build-map column is now cut off silently (no ellipsis). Garage: the "·" after "AWE Touring Edition" (6px). Planner: "ARM Motorsports Catless R" (38px: "ace DP" lost) | **Fixed** @ `881d787` (verified 2026-11-30: 0 clipped and 0 segments past the column, on every seed, at 375 and 320) |
| BUG-054 | P3 | Layout 375/320px | `5b3a5f3`: Planner sub-lines still wrap at a hyphen: "survives end-" / "state" (1 row at 375, 4 at 320). `breakAfterDots` only protects spaces; "X-cess", "Slip-On" can split the same way | **Fixed** @ `881d787` (verified 2026-11-30: segments are nowrap; 0 hyphen splits) |
| BUG-055 | P3 | Copy | `5b3a5f3` Planner map: when name + reason > 34 chars, the reason is dropped for the full name ("ARM Motorsports Catless Race DP", "034 Motorsport", "Turbosmart TS1 Hybrid": 3 of 13 demo rows). A shorter name would keep the reason. The R-MR1 build reads "Milltek res · survives end-state" (catalog `short` "Milltek res" reads like a typo) | **Fixed** on `fix/map-names-reflow` @ `de5673c` (re-verified 2026-11-30, gate PASS: reason kept on every Planner line, Milltek shorts "Milltek w/ res" / "Milltek no res"; in production once merged) |
| BUG-056 | P3 | Layout (resize) | `881d787`: after a live resize the build-map sub-line can stay on a shorter name until reload. The Garage/Planner text column (`.bmap-text`, `flex:0 1 auto`) sizes to its content, so once SubLine picks a short name, the column shrinks and the long name never measures as fitting again | **Fixed** on `fix/map-names-reflow` @ `de5673c` (re-verified 2026-11-30, gate PASS: names grow back 375→320→375 and 320→375→320 on Garage and Planner, every seed; in production once merged) |
| BUG-057 | P2 | Layout (Theo gate) | `36b7178`: (a) Planner scrolled to the end, the last row's bottom touches the bottom nav (0.0px at 375, −0.4px at 320; Theo's bar ≥ 16px; same on `6a0f45e`). (b) At 320 the Garage "Cat-back exhaust" installed card's name column is 59.8% of the card (Theo's bar ≥ 60%); 49–56% for every installed row if the × remove button counts as part of the row | **Fixed** on `fix/map-names-reflow` @ `de5673c` (verified 2026-11-30, gate PASS: Planner end clearance 23.6–24.5px, Garage 54.5–55.2px, 6 seeds × 375/320; at 320 min name column 61.4% Garage / 64.9% Planner of `.bmap-body`; in production once merged) |
| BUG-058 | P3 | Layout 320px | Planner header: the "CHANGE GOAL" button spans x 235.6–332.2 at both 320 and 310, so at 320 it runs 12px past the viewport and `.garage-area` clips it silently ("CHANGE GOA", no right border). No horizontal scroll, so the overflow checks don't catch it. Same on `6a0f45e` (main) and `de5673c`; not from this branch | Open (non-gating) |

---

### BUG-001 · P0 · A 60-130 time of 0 (or negative) plus any URL verifies and ranks #1
**Steps (repro):** Times → "Log a run — attach datalog" → Run type `60-130` → 60-130 time `0` → Video / Slip URL `https://example.com/not-a-slip` → Save run.
**Expected:** Rejected before save ("Enter a 60-130 time greater than 0"). In any case, never proven or ranked.
**Actual:**
- Pre-save status: **"WILL RANK · Datalog attached — enters the OEM turbo board at #1."**
- Times: **"YOUR BEST 0s ✓ PROVEN ›"**, "faster than 100% of field", run card "0s · ✓ LOG · VERIFIED BY TIME SLIP".
- Leaderboard: **"01 · YOU · REYNER_S6 · S6 · STAGE 2 · RELIABLE DAILY · FASTEST ON THE BOARD · 0"**, shown under Level Performance's "01".
- Profile: "0 · 60–130 · **#1 RANK**". Share card: "**0s BEST RUN**".

**Cause:** `addRun` validation only checks `timeVal == null`, so 0 passes. `judgeTime` → `asNumber(0)` gives null, which becomes `{noTime:true, held:false}`. `judgeMyRun` and the board treat "not held" as rankable. `runProof` treats any `videoUrl` as proof. This is the 0.00 s failure from `7235f17` coming back through the user path.
**Fix direction:** reject `time <= 0` at save (and server-side later). Callers must treat `noTime` and `checked:false` as unrankable.

### BUG-002 · P0 · A video or slip URL alone verifies and ranks
**Steps (repro):** As BUG-001, with time 2.0 or 8.5 and only a URL.
**Expected (D2 → A):** `▲ CLAIM · video`, not on the board, no "Verified" wording.
**Actual:** "✓ LOG", "VERIFIED BY TIME SLIP", "✓ PROVEN", a YOU row on the board, and the pre-save copy says "**Datalog attached** — enters … at #N". Profile toggle copy says "Rank my proven runs · datalogged runs only", which is also untrue. **Cause:** `runProof()` (`App.jsx:3756`): `proven = hasDatalog || hasSlip`. `getRunConsequence()` has the same rule.

### BUG-003 · P1 · Three rank formulas disagree; a held run gets a Profile rank
**Steps (repro):**
1. Fresh demo. Best proven run is 8.92. Leaderboard shows "**10 · YOU**". Profile shows "**#11 RANK**".
2. Log time 2.0 with a URL. The form warns "▲ WILL BE HELD" and the board shows "HELD — 2s IS OUTSIDE THE VERIFIED BAND", but Profile shows "**#1 RANK**" and the share card shows "**2s BEST RUN**".

**Expected:** One derived rank (ranked rows only, same pool) everywhere. A held run gets no rank anywhere.
**Cause:** Profile `myRank` (`App.jsx:6662`) counts every `liveLeaderboard` row with a time, including held rows, and never checks `myRunVerdict.held`. The board uses `board.ranked` (class-filtered). The pre-save consequence uses `board.ranked` for the currently selected class. This is the `6ecb957` class of bug.

### BUG-004 · P0 · Any attached datalog, even one that failed to parse, verifies the run
**Steps (code):** Run form → Attach datalog → pick any non-log `.txt`. The UI shows "Attached, but no time and speed columns found — enter the time yourself." Type a time and Submit.
**Expected:** Saves as a claim. A parsed datalog verifies only if its 60-130 matches the saved time within ±0.02 s.
**Actual:** `attachDatalog` sets `runForm.datalog = {name, size, parsed:false, …}`. `runProof` uses `!!run.datalog`, so the run gets "✓ LOG · Verified by datalog" and ranks. The save button reads "Submit run".
**Also:** a hand-written 51-line CSV gives `ok:true, t60130:2.19` with full splits (Node), so client-side datalogs are forgeable. Under spec step 4 they should be `datalog_unverified` until parsing moves server-side.

### BUG-005 · P1 · Time edited after OCR or datalog keeps "proven"
**Steps (code):** Import a Draggy screenshot (or a datalog that reads 9.24), change the 60-130 time by hand, and save.
**Expected:** The warning appears before save, the run saves as `▲ CLAIM` with `edited_after_ocr`, and it doesn't rank. On OCR, if `time` and `splits.60_130` differ by >0.02 s, the split is used and the mismatch is flagged.
**Actual:** No tracking. Splits or datalog remain, so the run is "proven" and ranks. Nothing compares `time` with `splits["60_130"]` or `datalog.t60130`.

### BUG-006 · P1 · OCR with null time keeps the stale typed time
**Steps (code):** Type 7.50, then import a screenshot whose parse returns `time:null` and some splits.
**Actual:** `...(parsed.time && { time: … })` leaves 7.50 in place, and `splits` is overwritten with the OCR splits, so 7.50 shows as "Verified by datalog".
**Expected:** Clear `time` (or take `splits.60_130`) on every import, so a run never mixes typed and parsed fields.

### BUG-007 · P1 · Unchecked board rows rank
**Steps (code/Node):** Board rows with `t60130` but `mph:null` (seed: Clayton 4.49, Emm 4.80, Trombley 4.91. The constant also has Jones 4.97 and Calin 8.02). `judgeBoardRow` passes no `modelTime`, so `checked:false, held:false`, and `rankBoard` ranks them. In Node, an unchecked row was ranked #5.
**Expected (spec "Plausible"):** Shown unranked with "not enough data to check".

### BUG-008 · P1 · Sheet rows labelled "✓ LOG"; header claims datalogs
**Steps (repro):** Times → Leaderboard.
**Actual:** Every sheet row shows "✓ LOG". The requirement line reads "60–130 · AUDI 4.0T · CATLESS DOWNPIPES · DATALOG REQUIRED". The header slug reads "✓ DATALOG GATED". We hold no log for any sheet row.
**Expected:** `SHEET` plus a source link (D4), with a header that is true for both sources.

### BUG-009 · P2 · Board times not normalised
**Steps (Node):** A row with `t60130:"5.03s"` goes to the NO 60–130 TIME bucket and renders "1/4 ONLY" (even with no ET). A row with `4.205` ranks unrounded. On the user form, `5.034` is stored unrounded.
**Expected:** Strip units and round to 2 dp before compare and display. Only show "1/4 ONLY" when an ET exists. Otherwise show "no 60–130 time".

### BUG-010 · P1 · No duplicate-run detection
**Steps (code):** Save the same run (or import the same screenshot) twice. Both save and both count. **Expected:** "This screenshot is already on your runs" (image hash per user). An identical date, time and type should at least trigger a warning.

### BUG-011 · P1 · Own runs re-judged against the current car
**Steps (code):** Save a plausible run, then edit the car or power. `judgeMyRun` uses the current `speeds.t60130` and the class comes from the current turbo, so old runs can flip between held and ranked and between classes. **Expected:** Judge against `car_snapshot` taken at submit.

### BUG-012 · P2 · Default run date is UTC
**Steps (repro):** Open the run form on 2026-11-29 in the evening (US time). Date shows **11/30/2026**. **Cause:** `new Date().toISOString().slice(0,10)` (`addRun` reset and initial state). **Expected:** Local date.

### BUG-013 · P1 · C5: Draggy import not keyboard-reachable
**Steps (repro):** Open the run form and Tab or Shift+Tab through it. Focus goes datalog input → Date. `#draggy-file` is never focused (`style={{display:"none"}}`, `App.jsx` ~6452). The "Change" label has the same problem. **Expected:** Focusable, visually hidden input with a visible focus ring on the label (P0-10 AC 3).

### BUG-014 · P1 · Datalog attach label shows no focus indicator
**Steps (repro):** Shift+Tab to `#…-datalog` (focus logger confirms the active element). The "↥ Attach datalog (.csv / .txt)" box looks unchanged in a zoomed screenshot, because the outline is drawn on the 1×1 clipped `sr-only` input. Fails 2.4.7, and axe can't see it. **Fix:** `input:focus-visible + .dl-attach { outline: … }`. Use the same pattern for Draggy.

### BUG-015 · P2 · Status messages not announced (S7 residual)
`.save-toast` (`App.jsx:6367`: "⚠ Enter a time before saving…", "… logged ✓", "Link copied ✓") and `.draggy-error` (`App.jsx:6472`) have no `role="status"`/`"alert"` and aren't inside a live region. **Expected:** Polite status for the toast, alert for the Draggy error, with the container always rendered.

### BUG-016 · P2 · Residual AA items
- **S8:** `<svg class="tc-svg">` has no `role="img"` or name.
- **M3:** `.admin-search:focus{outline:none}` (`App.jsx:2584`).
- **M5:** `--line #22222E` gives a control boundary of 1.15–1.26:1 (needs 3:1).
- **M7:** "📷" in the Draggy label and "📹" in "View Slip / Video" are exposed to screen readers.
- **M9:** `View at vendor ↗` is identical across ~100 links, with no new-tab notice (`App.jsx:4124`). The Scorpion source link has the same problem.

Details are in `a11y-recheck.md`.

### BUG-017 · P2 · 375px layout
**Steps (repro, 375×812):**
1. Garage hero 1/4-mile card: the trap suffix "@123.9" is clipped past the card edge.
2. Power bar: the "831 PLANNED" and "1400+ TOP END" labels run into each other.
3. Leaderboard: the requirement line "60–130 · AUDI 4.0T · …" starts flush at x=0 with no gutter and overflows.

The demo badge (bottom-left) also covers content, but that's demo-only.

### BUG-018 · P1 · OCR km/h stored as mph
**Code:** The parse prompt has no `unit`, and `cleanNum` strips "km/h" while keeping the number, so a 100-200 km/h screen can save `mph: 200` and may be typed `60-130` with splits, which counts as proven. **Expected (spec E3):** OCR returns `unit` and the run saves as that metric, never as a 60-130. Re-test with real screenshots once P0-01 lands (P1-05 accuracy set).

### BUG-019 · P3 · Lint fails
`npm run lint` gives 12 problems (10 errors). In `src/App.jsx`: unused `PerfBar` (3420), empty block (4881), setState in effect (5383), unused `time_val` (5725). In `api/parse-draggy.js:12`: `process` not defined (needs a node globals override). ESLint also walks `.claude/worktrees/agent-*/`, which duplicates errors from Jun's worktree, so `.claude/` should be ignored. `npm run build` passes (939 KB chunk warning, L-02).

### BUG-020 · P3 · Held-reason rounding
`heldReason` with delta −0.61 against a 0.6 s tolerance renders "0.6s faster than its own … implies", which reads as inside the band. Show 2 dp, or say "outside the ±0.6 s band".

### BUG-021 · P2 · Demo can't show the synced sheet
The demo stub's `leaderboard` table is non-empty (`DEMO_LEADERBOARD`, 10 rows, no `board`, no quarter-mile-only rows), and the app prefers the table over the `LEADERBOARD` constant (`App.jsx:5373`). So Darrell's synced constant never renders on the demo, and P0-06 AC 4 ("four quarter-mile-only rows show ET/trap, no rank") **can't be verified on the demo build as-is**. This mirrors the prod risk Jun is documenting in P0-06. Fix: seed the stub from `LEADERBOARD`, or empty the stub table. Separately, `outputs/the-proof-demo.html` (built Aug 9) is stale, and `.claude/launch.json` has no demo config.

---

## Session 2 additions (2026-11-29, independent pass)

**Environment:** the same working tree, served by the QA harness `outputs/team/qa/harness/` (`.claude/launch.json` → `demo-qa`, `http://localhost:5180`). It uses the demo entry and stubs with no `.env`, and axe-core 4.12.1 is loaded from the local `node_modules`. Network log: every request went to `localhost`. Console: no errors or warnings across all flows. This pass independently reproduced BUG-001, -002 (pre-save copy), -003 (#11 vs #10), -012 (saved `2026-11-30`), -013, -014 and -016 (M3 live in the admin panel).

### BUG-022 · P1 · Stored rank is still shown on Builds and in Trap Chart tooltips (`6ecb957` regression)
**Steps (repro, desktop and 375px):** Fresh demo → Builds → scroll to "From the leaderboard · 10".
**Actual:** "FE Performance … 4.33 s ✓ PROVEN **#2 on the board**", then "Miguel Romero … 4.1 s ✓ PROVEN **#3 on the board**". Also "Skip Hickey … 4.71 s **✓ PROVEN #5 on the board**", while Times → Leaderboard shows Skip as "HELD — 4.71s IS OUTSIDE THE VERIFIED BAND" with no rank. Every later card is off by one against the board (Emm "#6" vs board #5).
**Expected:** Rank text comes from `rankBoard(...).ranked`, the same as the board. Held rows say held, with no "#N" and no "PROVEN". Card order follows the derived rank, not `.order("rank")`.
**Cause:** `lbAsBuilds` (`App.jsx` ≈7221) renders `r.rank` from `liveLeaderboard`, which in prod is the Supabase table ordered by the stored `rank` column (`App.jsx` ≈5373). The Trap Chart point `<title>` (`App.jsx` ≈3507) also prints `#${d.rank}`. The uncommitted diff's comment says `rank` is "kept only for the Builds cross-link and the Trap Chart tooltip" and "stored in agreement with the times", but prod's table and the demo seed both still have 4.33 = #2.
**Fix direction:** derive these from `board.ranked` and drop the stored column from every rendered surface.

### BUG-023 · P1 · Null 60-130 read as 0 in the field percentile; blank datalog cells read as 0 (`7235f17` class)
**Steps (Node, using the `App.jsx` expression on real `integrity.js`):** rows `[4.03, null, null, 5.04]` → `verifiedField` = `[4.03, 0, 0, 5.04]`. For a 4.50 run, "faster than **25%** of field" (correct over the timed rows: 50%).
**Cause:** `verifiedField` (`App.jsx` ≈6289) filters `!held` (null rows are `noTime`, not held), then `Number(r.t60130)` gives 0, which passes `Number.isFinite`. This is latent on the demo (seed has no null rows, BUG-021). It goes live as soon as the P0-06 sync (4 quarter-mile-only rows) reaches the board, either through the constant or the table.
**Also:** `lib/datalog.js` reads every cell with `Number(String(cell ?? "").replace(",", "."))`, so a blank time or speed cell becomes a 0 sample. A blank speed mid-pull reads as "lifted" (false "no 60 to 130 pull"). A blank time at the 130 crossing makes `t60130` tiny or negative, which `asNumber` then treats as no time, so the run is unchecked and placeable (see BUG-001).
**Expected:** use `asNumber`-style reads everywhere: skip `null`/`""`/≤0.

### BUG-024 · P1 · A hand-typed claim becomes the public "best run"
**Steps (repro, 375px):** Times → Log a run → 60-130 time `7.5`, no evidence → "Save as claim — no datalog, no rank".
**Actual:** Times hero "YOUR BEST **7.5s** ▲ CLAIM" (labelled, but it displaces the proven 8.92). Profile header "**7.5** 60–130" next to "#11 RANK" (the rank belongs to 8.92). Share card "**7.5s BEST RUN**" in verify-green with no claim marker. Public-page sheet "**7.5s BEST 60-130**", which is what other people see.
**Expected (proposed, for Priya):** public and shareable "best" uses evidence-backed, plausible runs only. If a claim is shown at all, it is labelled `▲ CLAIM` and never in `--verify` green.
**Cause:** `best` (Profile, `App.jsx` ≈6656), `best60130` (PublicPageSheet ≈4809) and `bestRun60130` (≈5915) filter on type and time only.

### BUG-025 · P1 · Evidence forgeable through the `note` column (direct insert)
**Steps (code):** Insert a `runs` row with the anon key, `note: "hi\n__splits__:{\"60_130\":4.0}"` (or `__datalog__:{…}`).
**Actual:** `unpackNote` turns the marker lines into `splits`/`datalog`, and `runProof` then marks the run "✓ LOG · Verified by datalog". The UI's Notes field is a single-line `<input>`, so the UI blocks this path; a direct insert does not.
**Expected:** evidence is never parsed out of free text. Covered by the P0-04 schema (real columns, server-set `evidence_kind`). Please add this payload to Jun's P0-07 `rls-test.mjs`.

### BUG-026 · P2 · Splits survive a run-type change
**Steps (code):** Import a Draggy 60-130 (splits set), then change Run type to `1/4 Mile` and save.
**Actual:** `runForm.splits` is untouched by the type change, so the 1/4 run is "proven" and the consequence line says "Datalog attached". **Expected:** changing type after import clears the OCR evidence (claim), or locks the type.

### BUG-027 · P2 · "N MORE" hides ranked rows with no way to see them
**Steps (repro):** Times → Leaderboard. Rows 01–03 show, then the held row, then a "6 MORE" divider, then YOU (#10). The divider is a `div`, and ranks 4–9 can't be viewed anywhere in the app.
**Why it matters:** "every ranked number backed by something they could inspect" (P0-04 spec). A user placed at #10 can't see who #4–#9 are. Theo/Priya: intended (#4e), or should the divider expand?

### BUG-028 · P3 · Public-sheet "Copy link" has no scheme and no confirmation
`PublicPageSheet` copies `theproof.build/@<name>/<model>` (no `https://`) inside an empty `catch {}` (also lint `no-empty`, `App.jsx` ≈4881) with no "Link copied" feedback. Profile's copy writes `https://theproof.build/@…` and shows a toast. Make both identical once P0-02 settles the handle.

## P1-10 pass additions (2026-11-29, Sofia, branch `feat/whp-likely-times` @ `84b2f5a`)

**Environment:** worktree `.claude/worktrees/agent-a7c6a5800c1a9b165` served through `qa/harness/p1-10/vite.qa.p110.config.mjs` (demo stubs, port 5181), plus Node runs of the worktree's `src/lib/*`. Baseline is the `demo-qa` harness on the main checkout (≈ `d88c852`). Full report: `qa/p1-10-verification.md`.

### BUG-029 · P1 · A real big-turbo run is held when the parts aren't entered (GP-1, Dani)
**Steps (code, the exact `judgeTime` call `judgeMyRun` and the pre-save consequence make):** a car with no parts entered, or only Edit car's "Custom" tune (`ecu_custom`, 0 hp). Log a 60-130 of 4.30 s with no trap.
**Actual @ `84b2f5a`:** held for every 4.0T. RS7 Δ −4.1 s vs tolerance 2.52 s (the model is the stock 8.40 s), S8 Δ −4.7 vs 2.70, A8 Δ −7.2 vs 3.45, and S6/S7/RS6 the same. The not-held window for a no-parts RS7 is 5.88–10.92 s. With a G40-1150 entered (± custom tune, nothing else): RS6/RS7/S6 are not held, but **S7, S8 and A8 are still held** (Δ −1.98/−2.12/−2.39 vs 1.88/1.93/2.01). A full G45 build is never held at 4.30–4.96. With a trap entered (4.3 @ 150) the trap basis takes over (Δ −0.18) and nothing is held.
**Expected:** a real fast run isn't held just because the owner hasn't entered parts. That is exactly the board drivers (GP-1).
**Not a P1-10 regression:** at stock, the old and new models both return `t60130`. The fitted b lowers p50 on partial builds, though, which narrows the fast side of the window. Once P0-04 freezes `car_snapshot`, adding parts later won't release the run.
**Options for Priya:** (a) a pre-save build check ("this time needs ~N whp; add your turbo?"), as in GP-1; (b) on the model basis, hold only when no evidence is attached, and send the rest to review; (c) widen `modelTolerance` on the fast side when the build has ≤ 1 power part.

### BUG-030 · P1 · P1-10 changes who is held (user runs, model basis)
**Steps (repro, UI):** the demo seed (2016 S6: CAI, DP, APR Stage 2, FMIC, cat-back, resx; 665 crank). The Garage run log shows the user's 8.92 s 60-130 with Draggy splits and no trap.
**Baseline (`d88c852`):** the Garage tile reads `8.92 ✓` and the run is ranked. `calcSpeeds` model 7.60 s, tolerance max(1.2, 0.3 × 7.60) = 2.28, Δ +1.32: not held.
**Actual @ `84b2f5a`:** "▲ CHECK · 2.1s slower than the 6.77s model for 569 whp — verify units or attach a datalog" and "ATTACH DATALOG TO VERIFY". p50 6.77, tolerance 2.03, Δ +2.15: **held**. The tile falls back to `6.3–7.3 est`.
**Why it matters:** spec §3 says `TRAP_TOLERANCE_S`/`modelTolerance` are "not changed here" because "changing who is held is a board-visible change and needs its own item". Switching `modelTime` to the fitted p50 changes the held set anyway, here on the **slow** side, for a datalog-backed run. Sheet rows are unaffected because they use the trap basis (Skip is still the only held row).
**Options (Darrell/Priya):** (a) accept the change and ship it as its own board-visible item with a before/after table; (b) keep the old model time as the held basis until a `modelTolerance` item lands; (c) on the model basis, hold only the fast side (a slow run isn't the units error the band exists to catch).

### BUG-031 · P2 · Garage 60-130 range wraps at 375px
**Steps (repro):** 375 × 812, Garage, any build without a ranked run (seed S6: `6.3–7.3`; RS7 at 1,000 crank: `4.7–5.1`).
**Actual:** the value breaks after the en dash and renders as "6.3–" over "7.3". The `est` suffix takes about 18 px of the ~83 px tile, so the 22 px range doesn't fit. Desktop (1024) is fine.
**Expected:** one line (Theo §8.9 "no overflow or truncation"; Priya UI AC "checked at 375px"). Fix: `white-space: nowrap` on `.gh-stat-est`, plus moving `est` under the value or dropping to 19 px. Re-check the 19 px `10.9–11.3` case as well.

### BUG-032 · P3 · The held reason quotes the model as one 2-dp number
**Actual:** "2.1s slower than the **6.77s** model for 569 whp". `heldReason` prints `expected` (the p50) at 2 dp.
**Expected:** Theo rule 2: an estimate is never a lone 2-dp number. Use "the 6.3–7.3 s estimate", or at least 0.1 s. evidence-labels §3 owns this copy (Theo).

## P1-10 final re-test additions (2026-11-29, Sofia, `feat/whp-likely-times` @ `2709772`)
**Status updates:** BUG-030 fixed by R9 (`7836800`), with the before/after held table in `qa/p1-10-verification.md`. BUG-031 fixed (`2c2c8f3`): measured at 375px with production fonts, every range is 1 line, worst slack 2.1 px. BUG-032 fixed (`46f7ce5`). BUG-029 is still open under P0-12. At `2709772` the S6 with only a G40 at 4.30 s is held as well (Δ −2.38 vs tol 2.01), as R19 predicted.

### BUG-033 · P1 · 2.0T/3.0T runs without a trap are never checked (null anchor)
**Steps (code, the same `judgeTime` call `judgeMyRun` makes; UI-confirmed for the display):** switch the car to A6 2.0T (also A6 3.0T, A7 2.0T, A7 3.0T). Log a 60-130 of 0.50 s (or 2.00 s, or 4.30 s) with no trap and any datalog attached.
**Actual @ `2709772`:** `likelyTimes` returns `{none:true}`, so `modelTime` is null and `judgeTime` returns `checked:false, held:false` for **every** no-trap time. The run is ✓ proven. It becomes `bestRun60130` (the Garage headline: UI shows "8.92 ✓ proven" on the A6 2.0T), `myBoardRuns.proven` and the Profile rank (`myRank` counts board rows slower than it, so a 0.50 s is "#1"). It also gets a field percentile. **@ `84b2f5a`:** every one of those times was **held** against the old 15.2 s / 13.4 s anchors.
**Expected:** a model-basis run with no anchor is never silently trusted. "Implausible runs are held, not ranked."
**Cause:** `6508afa` (P1-11 S2) correctly stops a null anchor from being read as 0. But no ruling covers what judges these runs instead, and BUG-007 (an unchecked run ranks) does the rest.
**Options (Priya):** (a) a model-free plausibility floor for no-anchor models: hold any 60-130 quicker than the fastest board car minus the trap tolerance (≈3.4 s), or a floor derived from the trap curve; (b) fix BUG-007 for this case: an unchecked run is a claim and never ranks; (c) accept it under D3-A by explicit ruling, since user runs don't reach the public board (they do reach their own Garage, Profile and share card). (a) plus (b) is the safe pair.

### BUG-034 · P3 · Swap cards name the fitted part without its brand
**Actual (UI, S6 seed, Stage 2 sheet):** "0.1s slower than your Stage 2+" (APR's label). With an SRM Stage 2 fitted, the Unitronic card would read "…than your Stage 2", which could be SRM's or Unitronic's own label. Downpipes: "Catless Race DP" is both ECS and ARM. `App.jsx` ≈4404 builds the name from `label` only.
**Expected:** "…than your APR Stage 2+", using the brand plus the label (with the label's " — " and " (" suffix trimming kept). Worst-case length still fits in 2 lines (measured: the 46-character string is 33.8 px tall, no overflow).

### BUG-035 · P3 · The held line measures the gap from the midpoint but quotes a range
**Actual (UI, S6 seed, typing 4.30 into Log a run, not saved):** "3.2s quicker than the 6.8–8.3 s estimate for 569 whp". The 3.2 s is Δ from p50 (7.54), but the nearest quoted value is 6.8, which is 2.5 s away. A reader checking the maths gets 2.5.
**Expected (Theo, R12 interim):** either measure the gap from the near end ("2.5s quicker than the quickest estimate, 6.8 s…") or drop the number ("Much quicker than the 6.8–8.3 s estimate…"). Copy only; the held decision itself is correct.

## BUG-033 re-test additions (2026-11-30, Sofia, `feat/whp-likely-times` @ `63afc49`)
**BUG-033: Fixed** by `63afc49` (R23). In the browser on an A6 2.0T and an A7 3.0T, every no-trap 60-130 (5 seeded split-backed runs + a saved 0.50 s with a slip URL) shows "▲ CLAIM · Claim — we can't check this time for this car yet". None is held. None is the best run on Garage, Times, Profile, share card or public page. None is placed or in the percentile. RS7: the same runs are checkable again (✓ LOG), and the 0.50 s is held. Board rows are unchanged. Details: `qa/p1-10-verification.md`.

### BUG-036 · P2 · Pre-save line promises placement for an unchecked run
**Steps (repro, demo stub):** Edit car → A6 2.0T → save. Times → Log a run → 60-130, time 0.50, slip URL `https://example.test/qa-slip` (don't need to save).
**Actual:** "**WILL RANK** · Datalog attached — enters the OEM turbo board at #1." After saving: ▲ CLAIM, no YOU row, not placed.
**Expected (R23):** "▲ SAVES AS A CLAIM · We can't check this time for this car yet, so it won't rank." It must never say "would place #N".
**Cause:** `getRunConsequence` (`App.jsx` ≈5353) checks `verdict.held` and then the form's evidence, but never `verdict.checked`. Add `if (isRoll && !verdict.checked) return {tone:"warn", label:"▲ SAVES AS A CLAIM", …}` before the evidence branches. (Separately, the "Datalog attached" wording for a slip-only run is the older BUG-002.)

### BUG-037 · P2 · Public page Runs tab dresses every run as verified
**Steps (repro):** Profile → Public page → Preview → Runs. **Actual:** every row has `.pub-mod-dot` (`--verify` green) and no evidence label: the 0.5 s claim tops the list, as do 0-60 and 1/4 claims. **Expected:** evidence-labels: green only for verified, ▲ CLAIM visible; arguably claims don't appear on the public page at all. Unchanged since `d88c852`, so it isn't a P1-10 regression. It belongs to P0-04's label pass, but R23 makes it the one public surface where an unchecked 0.5 s still shows.

### BUG-038 · P1 · Times hero shows a held run as "Your best ✓ PROVEN"
**Steps (repro, demo stub):** RS7 with the seed parts and a 0.50 s 60-130 with a slip URL. **Actual:** Times hero "YOUR BEST 0.5s · ✓ PROVEN › · Verified by time slip", while the Garage run card for the same run shows "▲ CHECK · 5.4s quicker than the 5.4–6.6 s estimate". **Cause:** the hero renders `bestRun60130` with `ProofBadge`, which never consults the held verdict. `bestCountableRun` returns the fastest **checked** run, held or not, by design ("as before"). Same code at `d88c852`. **Expected:** a held run is never the hero and never ✓. Show the best *unheld* checked run, or the held state. Also: an empty best renders "—s" (the unit follows the dash).

### BUG-039 · P3 · Copy around unchecked claims
- Leaderboard footer: "▲ 6 CLAIMED TIMES HIDDEN — NO DATALOG, NO RANK" counts the R23 claims, which do have datalogs. Suggest "6 claimed times hidden: not verified, not ranked".
- The save toast "0.5S LOGGED ✓" uses the verify glyph to mean "saved". On a claim, that reads as verified. Theo to word.

## Visual v4 additions (2026-11-30, Sofia, `feat/visual-v4` @ `09589a9`)
Environment: `qa/harness/visual-v4/` (worktree `App.jsx` over the demo stubs, localhost), headless Chrome 375×812 and 1280×900, with the base `fce3610` served side by side for comparison. Full results: `qa/visual-v4-verification.md`. Screenshots: `qa/visual-v4-shots/`. Integrity is unchanged vs `2ba957c` (R9 held table byte-identical; board, pre-save verdicts and run sets identical). BUG-038 still reproduces exactly as filed. Under v4 the held hero now wears the full verified look (white time, solid green ✓ PROVEN).

### BUG-040 · P3 · Field-band caption names a colour that's no longer there
**Steps (repro):** Times → My runs, "The field" block. **Actual:** "YELLOW LINE = YOUR 8.92 · TRAP CHART IN DETAIL VIEW". v4 moved `.fb-you` to `--model` (blue). For the demo user (8.92 s, in the open-ended "4.93+" band) no line is drawn at all (`pos` is null when `bHi` is Infinity), so the caption points at nothing. **Expected:** copy that doesn't name a colour (e.g. "Line = your 8.92"), and a marker in the top band, or a caption that matches what's shown. Theo copy plus a one-line JSX fix. (The bands themselves, "UNDER 4.33… 4.93+" against an 8.92 best with "faster than 0% of field", predate v4.)

### BUG-041 · P3 · `prefers-contrast: more` doesn't thicken chip borders
**Steps:** emulate `prefers-contrast: more`, Times → My runs. **Actual:** `--text-3` → `#B4B4CC` and `--line` → `#60607E` apply, but `.proof-chip` / `.lb-log` border-width computes to **1px**. **Cause:** the media block (`App.jsx` ≈943) sets `border-width:1.5px` on `.proof-chip,.lb-log,.lb-review,.cmt-proven`, but `.proof-log` (≈1720), `.proof-claim`, `.lb-log`/`.lb-review` (≈2273) and `.cmt-proven` (≈1857) are declared later with the same specificity and use the `border:` shorthand, so they win. The `forced-colors` block is overridden the same way. The visible result there is still acceptable, because colours are forced and claims stay dashed. **Expected (§4):** 1.5px chip borders under more contrast. Fix: move both media blocks to the end of the CSS string, or raise their specificity.

### BUG-042 · P3 · Text glyphs still read aloud (§12.7)
**Steps:** accessibility tree (Chrome) on Garage, Times → Leaderboard. **Actual accessible names:** "▲ MAXED" ×2 (health chips: yellow, a real flag, built as text in `healthFor().state`); "walbro_flex · E85 Injector Kit · clears fuel sys ▲" (Garage build map row); YOU row "… 8.92 ✓ DA -260ft"; header "✓ DATALOG GATED". **Expected:** ▲/✓ drawn with `<Glyph>` (aria-hidden), with the words carrying the meaning. The last two are in Jun's skipped item 1 (non-verified ✓, waiting on Theo's wording); the first two are flags and could take `<Glyph kind="triangle">` now. Chips, the board, PROVEN, CHECK and the pre-save labels are all clean.

### BUG-043 · P3 · Parts gains are blue with no "est" (§12.3)
**Steps:** Parts → list, then open Stage 1 ECU tune. **Actual:** list rows show `+74` / `+0` and the card shows `+WHP +74` in `--model` blue with no "est". The neighbouring `+EST WTQ` and `60-130 · EST. GAIN` say it. **Expected (§12.3):** every estimate is blue *and* carries `EST` or sits in a sentence that says estimate. Either relabel `+WHP` → `+EST WHP` (copy) or wait for the dotted `EST` chip (not on this branch).

### BUG-044 · P3 · Border-language and number-format leftovers
- `.draggy-btn` (the "Import Draggy Screenshot" label in Log a run) is still `1.5px dashed var(--action)`. Under v4, dashed means "nothing to check it with" (claims). Jun made Log-a-run and Attach-datalog solid, but this one was missed. It also keeps the `📷` emoji, which §8 / the brand copy pass removes.
- A typed 8.50 displays as **"8.5s"** on the Times hero, the run card and the toast. §5 says measured = 2 dp ("6.31"). This predates v4 (base `fce3610` shows the same), so it's related to BUG-009. It's more visible now that times are the white mono readout.

## BUG-038 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `99251cf`)
**BUG-038: Fixed on all six surfaces Jun listed.** Same repro as before (S6 demo seed, Log a run 4.30 s + slip URL, saved to the in-memory stub). Times hero stays "8.92s ✓ PROVEN", the next verified run. The new run card is `▲ HELD` (yellow, solid, SVG ▲, sr "Held, not ranked: outside the verified band"), not `✓ LOG`. Profile 60-130 stays 8.92. Share card and public page "Best 60–130 8.92s". With every verified run deleted, the hero reads "No verified run yet", the percentile and field marker go, Profile shows the blue `est` range, and share/public show "—". Community user builds no longer show ✓ PROVEN for hand-typed claims (seed runs have no evidence, so their best is now "—"). Full table: `qa/visual-v4-verification.md`, "BUG-038 re-test". Residual: BUG-045 below.

### BUG-045 · P2 · Trap chart still calls a held run "Your best" (BUG-038 residual)
**Steps (repro):** S6 seed → Times → Log a run → 60-130, 4.30, slip URL → Save. (1) Trap chart tab. (2) My runs → the 4.3 run's detail. **Actual:** both read "**Your best 60–130 (4.3s)** projects to ~155.5 mph trap", with the YOU point plotted at 4.3, while the hero above says the best is 8.92 ✓ PROVEN. Screenshot `qa/visual-v4-shots/20-b038-trap-tab-says-held-4.3-is-your-best-375.png`. **Cause:** `App.jsx` ≈5519 passes `bestRun60130` (`bestCountableRun`, held included) to the Trap chart tab; ≈5126 passes the opened run with `claim={!proof.proven}` only, so a held run gets the "Your best" wording. **Expected:** the tab uses `verifiedBest` (no YOU point when null); the run detail says "This held 60–130…" for a held run, and arguably "This 60–130…" for any run that isn't the best.

### BUG-046 · P2 · A held fastest run hides your verified placement (needs a ruling)
**Steps:** same save. **Actual:** Leaderboard YOU row becomes the held row "YOU · … HELD — 4.3s IS OUTSIDE THE VERIFIED BAND · REVIEW", and the verified 8.92 is placed nowhere. Profile "Rank —" (it was #11). The hero meanwhile says "Your best 8.92s ✓ PROVEN". **Cause:** `myBoardRuns.proven` is the fastest proven run, held or not, and the board and `myRank` gate on its verdict. Pre-existing board logic; `99251cf` aligned Profile with it. **Question for Priya:** should a held run *replace* the owner's placement (as now), or should the YOU row and rank use `verifiedBest` and show the held run separately? An implausible run shouldn't cost a real, verified placement.

### BUG-047 · P3 · Community build cards render "—s"
Builds tab: every community user build with no verified run shows "—s" (`{proven ? build.bestT60130 : "—"}<span className="cmt-unit">s</span>`, ≈3972). The hero lost the same defect in `99251cf`. Also related: the "From the leaderboard" cards in Builds still show held Skip Hickey (4.71) as "✓ PROVEN #5 on the board" and the stored ranks. That's BUG-022 (P1, open), untouched by this fix.

## BUG-045 / BUG-047 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `ff027db`)
- **BUG-045: Fixed.** Same repro (S6 seed, 4.30 s + slip URL saved). Held run detail: "This held 60–130 (4.3s) projects to ~155.5 mph trap", legend "You (held)". Trap chart tab: "Your best 60–130 (8.92s)…", the verified best, legend "You (est)". With no verified run, the Trap tab shows no YOU point (0 `.tc-you-dot`) and no note. Also correct: the 8.92 detail reads "Your best…", the 10.41 verified-but-not-best detail reads "This 60–130 (10.41s)…", and a quarter-mile claim plots no YOU. Shots 21-23.
- **BUG-047: Fixed.** Community user build cards with no verified run show "—" with no unit. Shot 24.
- **BUG-038: Closed.** No surface I can reach calls a held run "your best". BUG-046 (placement ruling) and BUG-022 (leaderboard cards in Builds) stay open and are separate.

## BUG-022 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `46fe5e2`)
**BUG-022: Fixed.** Fresh demo → Builds → "From the leaderboard · 10", in board order: Level #1, Romero #2, FE #3 ✓ PROVEN; Clayton #4, **Adam Emm #5**, Trombley #6 `SHEET · UNCHECKED` (dashed `#60607E`, text-2, no ✓); Otis #7, Jones #8, Maroney #9 ✓ PROVEN; **Skip Hickey 4.71 `▲ HELD`**, no rank, no ✓ (sr "Held, not ranked: outside the verified band"). This matches an independent Node `rankBoard` over `DEMO_LEADERBOARD` exactly (stored ranks were 1,3,2,4,6,7,8,9,10 and Skip 5). Trap-chart tooltips (Trap tab and run detail): "#1 Level…", "#2 Miguel Romero…", "#3 FE…", "#7/#8/#9…", "HELD Skip Hickey…". No stored rank anywhere. Unchecked rows have no trap, so they aren't plotted. Shots 25-26.
**Recorded, not failed:** Times → Leaderboard still shows `✓ LOG` on the unchecked sheet rows that Builds now calls `SHEET · UNCHECKED` (BUG-008, P0-04). Unchecked rows still carry a rank ("#4 on the board"), as on the board (BUG-007). §9.1 says `SHEET · UNCHECKED` "never ranks", so both surfaces change together when P0-04 lands.

### BUG-048 · P2 · An `sr-only` span escapes the scroll container, so the page scrolls and the nav moves
**Steps (repro, 375×812):** Builds → scroll to the bottom of "From the leaderboard" (or let anything call `scrollIntoView` on the Skip Hickey card). **Actual:** `document.scrollHeight` is **2768** (base `fce3610`: 812). The window scrolls, and the static bottom nav rides up to mid-screen with blank space under it (shot `26-b022-builds-held-and-unchecked-375.png`: nav at y≈508). **Cause:** the new held chip on the Builds leaderboard card has `<span class="sr-only">` (`position:absolute`), and no ancestor is positioned (`.cmt-card`, `.lb-area` are static). So it's laid out against the initial containing block at its static position (~2700px), outside `.lb-area`'s overflow clip, and stretches the document. Garage has the same pre-existing pattern (`[✓]/[ ]` build-map `sr-only` "installed / not yet fitted" → document 1508px, same on `fce3610`). **Expected:** the document never scrolls; only the tab's area does. **Fix:** `position:relative` on `.cmt-card` (and the Garage build-map rows), or on the tab scroll areas (`.lb-area`, `.garage-area`, …). A global `html,body{overflow:hidden}` would also hide it, but it treats the symptom.

## BUG-048 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `9f02ab7`)
**BUG-048: Fixed.** At 375×812, `document.scrollingElement.scrollHeight` is **812** on every tab and view I tested: Garage (was 1508), Parts, Times (My runs, Trap chart, Leaderboard, run form, after a held save), Builds (was 2768), Profile, setup, planner (was 1019, not reported before), part sheet, share card, public page. After scrolling every scroll area to its end and calling `window.scrollTo(0, 99999)`, `scrollY` stays 0 and the tab bar stays at 737–812. Nothing visible moved: every "top" screenshot of all 15 states is **byte-identical** to `46fe5e2`, and the geometry of every positioned element, chip, badge, bar label, toast and sheet is identical. The only differences are 1px `sr-only` spans, which now travel with their scroll area. Before/after: shots 27 (`46fe5e2`, nav mid-screen) and 28/29 (`9f02ab7`).

### BUG-049 · P3 · `SHEET · UNCHECKED` chip crowds the Builds leaderboard card at 375
Builds → "From the leaderboard": on Clayton / Adam Emm / Trombley the 130px chip pushes the "s" unit under the time ("4.8 / s") and "#6 on the board" to the right edge of the card (shot 28). Polish only: let the stat row wrap the chip under the time, or put the rank on its own line.

### BUG-050 · P3 · Builds leaderboard cards show unchecked and held times in the verified white
**Steps (repro, 375 and 1280, demo board and 17-row seed):** Builds → "From the leaderboard" → Chris Clayton (4.49, `SHEET · UNCHECKED`) and Skip Hickey (4.71, `▲ HELD`).
**Actual:** the time is `.cmt-stat` `--text-hi` white, the same weight and colour as the checked `SHEET` cards (shot `35-b007-builds-unchecked-held-cards-seed17-375`). On Times → Leaderboard the same rows render the time in `--text-2` (unchecked, `.lb-time-unchecked`) and `--text-3` (held, `.lb-time-held`).
**Expected (v4 §3.1/§9.1):** an unchecked sheet row wears claim styling, so its time is `--text-2`; a held time is greyed as on the board. The chip and the missing "#N" already carry the meaning, so this is polish, not a trust failure.
**Fix:** a `cmt-stat-unchecked` / `cmt-stat-held` modifier using the board's colours.

## BUG-007 / BUG-008 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `6ccb7fb`)
**BUG-008: Fixed.** No sheet row anywhere shows `✓ LOG` or `✓ PROVEN`. Checked rows: `SHEET` (solid `--line-dashed` #34344A, `--text-2`, no glyph, no fill). Unchecked: `SHEET · UNCHECKED` (dashed `--line-control`, `--text-2`). Held: `▲ HELD` (solid caution, SVG ▲). Computed-colour audit: **0 green elements** in `.lb-area` and on every Builds leaderboard card, at 375 and 1280, on both data sets. Requirement lines read "60–130 · AUDI 4.0T" / "RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK"; header slug on the board "60–130 MPH". Source line "SHEET TIMES: AUDI 4.0T DRAG RACING LEADERBOARD ↗" links `docs.google.com/spreadsheets/d/1TDi…`, `target=_blank`, `rel="noopener noreferrer"`, aria-label "…, Google Sheet, opens in a new tab", 44px tall. Builds cards use the same `SheetChip`. Shots 30, 33, 34.
**BUG-007: Fixed.** 17-row live seed fed through the stub (QA-only `seed17.js` + `vite.qa.v4.seed17.config.mjs`): ranked Level #1 4.03, Romero #2 4.10, FE #3 4.33, Otis #4 4.96, Maroney #5 5.04, Jarnet #6 6.38, Fdot #7 8.22; unchecked Clayton, Emm, Trombley, Jones, Calin (rank "—", aria-hidden, dashed, "NOT ENOUGH DATA TO CHECK · UNRANKED"); held Hickey 4.71; no-time Menon, Kasaraneni, Cao, Arendt. Exactly the expected order; the four groups are disjoint and cover all 17. Builds cards, trap tooltips (Trap tab and run detail: #1–#7 + "HELD Skip Hickey"; unchecked rows have no trap so aren't plotted), YOU row (08, "0.7s TO #7") and Profile (#8) all agree; no unchecked row has a number anywhere. Demo board: 6 ranked, 3 unchecked (Clayton, Emm, Trombley), Hickey held, YOU 07, Profile #7. Class filters close up too (OEM turbo: Maroney 01, Jarnet 02, Fdot 03, Calin unchecked, YOU 04). Screen reader: unchecked chip reads "From the community sheet. Not enough data to check, so it doesn't rank."; checked "…We hold no log for this time."; held "Held, not ranked. {reason}". Shots 31, 32, 35-37.
**Checks:** no horizontal scroll and `scrollHeight` = viewport (812 / 900) on Board, Builds, Profile, Garage, top and scrolled-to-end (BUG-048 holds). axe 0 (Board, Builds, Profile, Trap tab, Garage, Times). 0 console errors. Tests 63/63, build OK, lint 6 (baseline). BUG-049 gone. New: BUG-050 (P3).

## BUG-027 re-test (2026-11-30, Sofia, `feat/visual-v4` @ `d35411e`)
**BUG-027: Fixed.** Times → Leaderboard now has a real `<button class="lb-more" aria-expanded>` directly after ranked #3. Its label is orange `--action`, it's 44px tall and full width, and it reads "{N} MORE RANKED" or "SHOW LESS". Expanding reveals ranked #4–#N in place above the button. Below it: your pinned row, then a "NOT RANKED" heading over the unchecked rows, held rows and your own held row, then "NO 60–130 TIME", then the source line and the CTA.
- **17-row seed:** collapsed shows 01–03, "4 MORE RANKED", YOU 08. Expanded shows 01–07 (Otis, Maroney, Jarnet, Fdot), then SHOW LESS, then YOU 08. Big single: "1 MORE RANKED" (Otis #4), YOU 05. OEM turbo: 3 ranked, no button, YOU 04.
- **Demo:** "3 MORE RANKED" (Otis, Jones, Maroney), YOU 07. Big single: "2 MORE RANKED" (Otis, Jones), YOU 06. OEM turbo: Maroney 01 + YOU 02, no button.
- **Button position:** in all 14 orderings I captured (both data sets × collapsed / expanded / each filter / after a held save), the button is never below an unranked row.
- **Filters:** changing a filter collapses the list (expanded → Big single → collapsed "N MORE RANKED"; back to Full weight → collapsed).
- **Keyboard:** Tab from the filters through the 3 ranked rows reaches the button. Its focus ring is `:focus-visible`, solid 2px white, offset 2px. Enter expands it (label SHOW LESS, `aria-expanded=true`, focus stays on the button). Space collapses it.
- **Screen readers:** a native button with `aria-expanded`, so its state is exposed. The accessible name is "4 MORE RANKED" / "SHOW LESS".
- **After a held 4.30 save:** your held row sits under NOT RANKED after Skip Hickey, and there is no pinned YOU row (BUG-046 behaviour, unchanged).
- **Layout and checks:** at 375 and 1280, collapsed, expanded and scrolled to the end, there's no horizontal scroll and page height equals the viewport. axe 0. 0 console errors. Tests 66/66. Build OK, lint 6 (baseline).
- **Regression:** BUG-007/008/022/038/045/047/048 all still pass.

Shots 38-44.

### BUG-051 · P2 · Garage build map shows raw variant ids
**Steps (repro, 375, demo seed, `5464a7f` and `63f0d9b`):** open the app (Garage), scroll to the build map.
**Actual:** all 18 rows' sub-lines start with a catalog id: `awe_cai · installed`, `arm_dp · installed`, `apr_s2 · installed`, `ngk_s2_tight · installed`, `034_resx · installed`, `walbro_flex · E85 Injector Kit · clears fuel sys ▲`, `ds1_srm · 43% of builds`, `ts1 · 49% of builds`, `etspec_tcu · 27% of builds`, … (shot `52-bug051-garage-build-map-raw-ids-375`). With the R-MR1 case-A build it reads `milltek_res · installed`.
**Expected:** the same naming rule P1-19 gave the Parts rows (`partsSubLine` / `namesOf`): "AWE AirGate Intake · installed", "DS1 · 43% of builds".
**Why P2:** Garage is the home screen, so this is the most-seen place for the "code id reads as unfinished" problem P1-19 fixed on Parts. It's pre-existing and outside P1-19's ACs (Parts row sub-lines only), so it doesn't block either branch. I'd fix it before launch.

### BUG-052 · P2 · Parts sub-lines still clip at 375 when a tag chip shares the row
**Steps (repro, 375, demo seed, `5464a7f`):** Parts → All, scroll the list.
**Actual:** every sub-line is ≤ 34 chars (Theo's AC, verified over 8,056 generated lines). But the rendered text column is narrower than 34 chars whenever the row carries a tag chip (TURBO MUST, CONTACT PATCH, HANDLING, LEADERBOARD…) or a long metric. So 10 of 32 visible sub-lines end in an ellipsis at 375, and 23 of 32 at 320. Lost text includes the gain and the prerequisite, which are the reason the line exists:
- "TGK 60mm · supports turbo +243" shows as "TGK 60mm · supports tur…"
- "44% run this · needs HPFP" shows as "44% run this · needs HPF…"
- "19% run this · needs turbo" shows as "19% run this · needs…"
- "Michelin PS4S · installed" shows as "Michelin PS4S · instal…"

Shot `49-bug052-sub-lines-clipped-by-tag-chips-375`.
**Expected:** the meaningful tail (needs X / +N / installed) is never what gets cut. Options: a smaller budget when a tag is present, drop the tag chip at 375, or let the sub-line take a second line.
**Note:** the "needs …" clipping predates P1-19 (`d35411e`). The enabler lines got longer when names were added, but Jun's 58e5387 shortened the enabler names, so the regression part is small. This isn't a P1-19 AC failure.

## P1-19 / P1-20 / R-MR1 pass (2026-11-30, Sofia, final tips `feat/visual-v4` @ `5464a7f`, `feat/platform-registry` @ `63f0d9b`)
- **P1-20: PASS** (both data sets, 375/320/280/1280). Filters show whole-board ranks with gaps: OEM turbo 05/06/07 (seed17), 06 (demo); Big single 01–03 + "N MORE RANKED". The result line reads "3 OF 7 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD" (`aria-live="polite"`) and is empty, zero-height, on Full weight. Held/unchecked status is the same under every filter. YOU row = whole-board place = Profile (#8 seed17, #7 demo). Line breaks (measured per character): one line at 375 for N < 10; for N ≥ 10, at 320 and at 280 the only break is after "·"; "1 OF 1 RANKED RUN" at N = 1. No overflow anywhere.
- **P1-19: PASS on Theo's ACs.** My own walk (8,056 lines on launch, 8,003 on platform; every slot × variant × default/inert/needs 1–6/installed/enabler × 4 gains × 3 targets) found 0 lines over 34, 0 id tokens, 0 "NOS", 0 same-name pairs within a slot (nameless enabler/needs lines excluded, as ruled). Needs ≥ 3 caps as "needs stage 2 + 3 more". Samples: NGK 0.028"/0.026"/0.024"/HR9 0.022", Brisk ER10S/ER12S, R/E -6AN/-8AN/-10AN, Motul X-cess/X-clean/X-power, "DS1 · gates turbo +243", "TGK 60mm · supports turbo +243", Garrett G40-1150/G45-1500, X-power buy link `amazon.com/s?k=Motul+8100+X-power+10W-60`. Open alongside, non-blocking: BUG-051 and BUG-052.
- **R-MR1: PASS.** A build saved `{catback_full:"milltek_res"}` (no catback) loads with Cat-back exhaust = "Milltek Resonated · installed", the full-system slot not installed, and the catback sheet compares against "your Resonated". `{catback:"awe_cb", catback_full:"milltek_res"}` loads as AWE Touring Edition with the duplicate dropped, no blank part, est. WHP the same as the plain demo (569). Shots 53, 54.

### BUG-053 · P2 · Build-map sub-lines are silently clipped at 320 (`fix/garage-map-sublines` @ `5b3a5f3`)
**Steps (repro, 320×812, demo seed):**
- Garage → build map → Cat-back exhaust.
- Garage → Your goal (Planner) → High-flow downpipes.

**Actual:**
- `breakAfterDots` turns every space inside a segment into a no-break space, and `.bmap-sub` is `overflow:hidden; white-space:normal` with no ellipsis. So a segment wider than the text column can't wrap, and its end is cut off with no sign that anything is missing.
- **Garage:** "AWE Touring Edition ·" is 132px in a 126px column, so the "·" is lost. 1 of 18 rows; the brief's AC is 0 of 18 at 375 and 320.
- **Planner:** "ARM Motorsports Catless Race DP" is 195px in 157px and reads "ARM Motorsports Catless R". Shots `62-bug053-…-320`, `63-bug053-…-320`.
- **Parts:** unaffected (0 of 32 clipped at 320). 375 is clean everywhere.

**Expected:** no sub-line loses text at 320.

**Fix (small):**
- add `overflow-wrap:anywhere` to `.bmap-sub` (and `.sp-sub`) so an over-long segment breaks inside rather than vanishing; or
- have `buildMapSubLine` fall back to the short or brand name when the full name alone exceeds the column; or
- size the budget for the Planner's narrower column (a KEEPS/ORPH marker plus price).

**Why P2 / blocking:** before this branch these lines ellipsized, so a reader could see text was missing. Now the cut is silent, at the width the brief asked to pass.

### BUG-054 · P3 · Build-map sub-lines wrap at hyphens
In the Planner, "survives end-state" breaks as "end-" / "state": 1 row at 375 (Michelin PS4S), 4 rows at 320 (AWE, COBB, Autotech, ET Spec). Shot 63. A hyphen is a line-break opportunity, and `breakAfterDots` only protects spaces. My walk over `buildMapSubLine` found 24 distinct segments with a hyphen and a space that can split the same way ("Motul X-cess", "Garrett G40-1150 Single", "Russell / Earls -6AN Fuel Lines"). **Fix:** have `breakAfterDots` also map "-" to U+2011 (non-breaking hyphen).

### BUG-055 · P3 · Planner sub-lines drop the reason before the name
`buildMapSubLine(kind:"plan")` keeps "{name} · {reason}", else "{name}", else "{reason}". When the full name plus the reason is over 34 chars, it shows only the longest name, even where a shorter one would fit with the reason.
- **On the demo:** "ARM Motorsports Catless Race DP", "034 Motorsport" and "Turbosmart TS1 Hybrid" lose "survives end-state". The KEEPS/ORPH marker still carries the verdict, so it's polish.
- **In my walk (151 variants):**
  - "buy once, at the goal" is dropped for 34 variants, "replaced at the goal" for 28, "survives end-state" for 18.
  - The Planner's "buy once, at the goal" next-up line never renders in the demo state (not on `e92b358` either), so I could only verify it in code. The walk found no catalog id in it.
- **Copy:** the R-MR1 build reads "Milltek res · survives end-state". The catalog `short` for `milltek_res` is "Milltek res", which looks like a typo next to "Milltek Resonated".

## Merge-gate pass: `fix/garage-map-sublines` @ `5b3a5f3` (2026-11-30, Sofia)
- **Verdict: FAIL** (one P2 layout defect at 320, BUG-053). Everything else passes.
- **BUG-051: PASS.** No catalog id on the Garage or Planner map in any state I could reach. 18/18 Garage lines and 13/13 Planner lines are named in every case:
  - the demo build
  - R-MR1 case A: "Milltek Resonated · installed"
  - R-MR1 case B: "AWE Touring Edition · installed"
  - a retired variant: "Installed"
  - next with caution chip: "Walbro · clears fuel sys ▲"
  - not fitted: "DS1 · 43% of builds", "Turbosmart TS1 · 49% of builds"
  - Planner keeps: "IE · survives end-state"

  My walk over `buildMapSubLine` (2,013 lines, every slot × variant × inst/next/clears/open/plan, plus a retired id) found 0 ids and 0 lines over 34.
- **BUG-052: PASS on Parts** (0 of 32 clipped at 375 and 320, installed and wishlist). Wraps happen only after "·" (7 rows at 320). Tag chips sit beside the name, or drop below it (Wastegate, Cat-back exhaust at 320) without overlapping the sub-line. Rows are 48–81px tall, there's no horizontal scroll, and page height = viewport. **Garage/Planner fail at 320** → BUG-053 (and BUG-054 on wrapping).
- **Page text vs `e92b358`:** only the Garage map (18 lines), the Planner map (13 lines, broader than the brief's "next-up line"; same fix, all expected) and the Parts chip/sub-line order (reorder only, no text change). The board, Times, Builds, Profile and Setup are identical.
- **Regression:** PASS.
  - Board labels and NOT RANKED unchanged.
  - Filter ranks 05/06/07 (seed17) and 06 (demo).
  - The result line still breaks only after "·".
  - About line "Platform: 4.0T (C7, D4) · …".
  - R-MR1 both cases.
  - BUG-038/045/047/048 (28 states at 812).
  - axe 0, 0 console errors. Tests 121/121, build OK, lint 6 (baseline).

### BUG-056 · P3 · Build-map sub-lines don't grow back after a resize
**Steps (repro, `fix/garage-map-sublines` @ `881d787`, demo seed):**
- **A:** load at 375 → Garage. "AWE AirGate Intake · installed". Resize the viewport to 320 without reloading: "AWE · installed". Back to 375: still "AWE · installed".
- **B:** Planner: load at 320 → "ARM Motorsports". Resize to 375: still "ARM Motorsports". A fresh load at 375 shows "ARM Motorsports Catless Race DP".

**Cause:** `.bmap-text` is `flex:0 1 auto`, so it is as wide as its content (measured: sub 133px, column 133px, row body 284px). SubLine measures `clientWidth` of an element whose width is its own current text. A shorter choice shrinks the column, so the longer candidate never measures as fitting again. Shrinking live can also pick a shorter name than a fresh load at the same width ("AWE · installed" vs "AWE AirGate Intake · / installed" at 320).

**Not affected:** Parts rows (`.sp-body` is `flex:1`; fresh, live-resized and rotated loads all match).

**Impact:** text is never cut; a narrower-than-needed name stays until reload. On phones it mostly shows after a landscape → portrait rotation.

**Fix:** `.bmap-text{flex:1}` (or measure the row's available width rather than the sub-line's own).

## Re-gate: `fix/garage-map-sublines` @ `881d787` (2026-11-30, Sofia) · **PASS**
- **BUG-051/052/053/054 fixed.** Garage (18), Planner (13 / 12 with the retired part) and Parts (32, installed and wishlist) at 375 and 320 had 0 sub-lines with any of these: hidden overflow, a segment past the column, a segment wrapping inside itself, a wrap anywhere but after "·", a split at a hyphen, a catalog id, a row under 44px, a tag chip overlapping its sub-line, or a mid-word fallback ("broken" never needed). Seeds:
  - demo build
  - `seedStale` (retired intake → "Installed")
  - R-MR1 A ("Milltek Resonated · installed")
  - R-MR1 B ("AWE Touring Edition · installed", or "AWE · installed" at 320)
- **At 320:** the Planner downpipe reads "ARM Motorsports", and "survives end-state" wraps only after its "·".
- **Walks:** every candidate line `buildMapSubLines` (3,502) and `partsSubLines` (11,734) produces: 0 ids, 0 over 34, 0 "NOS". The first Parts candidate always equals `partsSubLine`.
- **Font timing:** fonts loaded (Plex Mono confirmed). A ±1px resize re-measure changed 0 lines on any screen, so the first measurement wasn't taken on a fallback font.
- **Resize / rotation:** live re-measures work when narrowing (375 → 320) and on rotation (812×375 landscape and back: Parts 0 clipped). Widening doesn't restore longer names on the build maps → BUG-056 (P3, not a gate item).
- **Page text** vs the previous gate SHA `5b3a5f3` at 375: identical in every view (Garage, Planner, Parts, sheets, Times, board, Builds, Profile, Setup). So vs `e92b358` it's still only the Garage map (18), the Planner map (13) and the Parts chip/sub-line order.
- **Regression:**
  - board labels, NOT RANKED, filter ranks 05/06/07 (seed) and 06 (demo), result line (one line at 375, breaks after "·" at 320)
  - About "Platform: 4.0T (C7, D4) …"
  - R-MR1 both cases
  - BUG-038/045/047, BUG-048 (28 states, 812)
- **Checks:** axe 0 everywhere (375 and 320). 0 console errors. No horizontal scroll. Page height = viewport (812, and 375/320 in landscape). Tests **121/121**, build OK, lint 6 (baseline).
- **Open, not gating:**
  - BUG-055 (P3, Planner reason dropped for a long name; "Milltek res")
  - BUG-056 (P3, sticky short name after widening)
  - Info: for single-option slots with no run %, the last Parts candidate is an empty string. It's never reached at ≥ 320 ("034 Motorsport" fits), but a narrower column would show a blank sub-line rather than a broken word.

### BUG-057 · P2 · Planner end clearance and one Garage name column miss Theo's bars (`fix/map-names-reflow` @ `36b7178`)
**(a) Planner bottom clearance.**
- **Steps:** Garage → Your goal (Planner). Scroll the Planner to its end at 375 and at 320.
- **Actual:** the last row ("TCU / ZF8 tune") ends at y = 737.0 (375) / 737.4 (320), and the nav starts at 737.0. That's **0.0px / −0.4px** of clearance, so the card's bottom border sits on the nav's top edge. Shots 79, 80. The same on `6a0f45e` (0.3px), so it predates this branch, but Theo made it a gate item.
- **Garage** for comparison: 54.5px / 55.0px. Shots 77, 78.
- **Expected:** ≥ 16px clearance to the nav.
- **Fix:** bottom padding ≥ 16px on the Planner's scroll content (`.garage-area` in the planner view).
- **DEMO pill:** `#demo-badge` comes from `demo/demo-boot.js` only, not from `src/`, so it doesn't exist in production. In the demo harness it sits at y 724–744, over the Planner's last row (−13px; shot 81). Recorded, not gated.

**(b) Name column at 320.**
- **Steps:** measure `.bmap-text` width ÷ the row's width, Garage at 320.
- **Actual:** with the card (`.bmap-body`) as the row, 17 of 18 rows are 60–72%, but **Cat-back exhaust is 59.8%** (its "$1,749" price is the widest). With the whole `.bmap-row` including the separate 44px × remove button, all 7 installed rows are **49–56%**. The Planner is 63–70% on every row at 320.
- **Jun's 61.7%** matches neither the minimum nor these denominators. Theo should confirm which width "the row" means. If it's the card, a 1–2px tighter gap or price width fixes it. If it includes ×, the installed rows need a different layout.
- **Shots:** 72 (Garage 320), 74 (Planner 320).

## Merge gate: `fix/map-names-reflow` @ `36b7178` (2026-11-30, Sofia) · **FAIL** (BUG-057 a and b only)
- **BUG-056: PASS.** Garage and Planner names grow back on 375 → 320 → 375 and 320 → 375 → 320 without a reload, on every seed (demo, stale, R-MR1 A/B, Milltek no-res). Rotation 375×812 → 812×375 → back: 0 clipped. Prices are right-aligned (`text-align:right`), IBM Plex Mono, `nowrap`, one line; no sub-line runs under a price (0 overlaps in 18 Garage + 13 Planner rows × 5 seeds × 2 widths).
- **BUG-055: PASS.** My walk of every Planner candidate (357 lists, 527 lines) found every line with its name and its reason, 0 segments over 34, 0 ids. On screen:
  - every Planner row ends "· kept at end-state"
  - wrapped rows: 3/13 at 375, 5/13 at 320 on the demo build. Jun reported 10/13 one-line at 320 (3 wrapped); I measure 8/13 (5 wrapped: ARM Catless DP, 034 Motorsport, Motul X-cess, Michelin PS4S, Turbosmart TS1)
  - wraps only after "·": 0 hyphen splits, 0 clipped, 0 segments past the column, 0 mid-word breaks
  - Milltek: "Milltek Resonated · installed" (R-MR1 A), and "Milltek no res · installed" when narrowed, "Milltek Non-Resonated" when wide (the no-res seed)
- **Rows ≥ 44px:** every map and Parts row is ≥ 44px (Garage 51–65, Planner 51–65, Parts 48–81). None under 44.
- **Page text vs `6a0f45e`:**
  - Planner: 13 lines (375 and 320), all "· kept at end-state", with the new shorts
  - Garage and Parts: 2 lines each ("ARM Catless DP · installed", "TGK BOV Kit · 21% …")
  - Everything else identical: Times, board, Builds, Profile (About line), Setup
- **Regression: PASS.** Board ranks and the result line (one line at 375, break after "·" at 320), NOT RANKED, R-MR1 A/B ("about the same as your Resonated"), BUG-038/045/047, BUG-048 (28 states at 812). axe 0, 0 console errors. Tests **125/125**, build OK, lint 6 (baseline).

### BUG-058 · P3 · Planner "CHANGE GOAL" button is clipped at 320 (pre-existing, `6a0f45e`)
- **Steps:** at 320×812, Garage → Your goal (Planner). Look at the header row "645 WHP · BIG TURBOS [CHANGE GOAL]".
- **Actual:** `.plan-change` spans x 235.6–332.2 at 320 (and at 310). The hero row doesn't shrink, so the button runs 12.2px past the viewport, and `.garage-area` (`overflow-x` not visible) cuts it off with no sign: it reads "CHANGE GOA" with no right border. `documentElement.scrollWidth` stays 320, so the no-horizontal-scroll checks pass. It's identical on `6a0f45e` (main) and `de5673c`, so it isn't from this branch. Shot 89 shows the same thing at 310.
- **Also:** in the same hero, the bar labels "569 WHP" and "GOAL" are 3px apart at 320 (133 → 136) and read as one label "569 WHP GOAL".
- **Expected:** the button stays inside the viewport at 320 (wrap the hero row, or drop "· BIG TURBOS" under the number at ≤ 359px).
- **Severity:** P3, not gating. The button still works; only its right edge is cut.

## Merge gate: `fix/map-names-reflow` @ `de5673c` (2026-11-30, Sofia) · **PASS**
- **BUG-057: FIXED.**
  - Scrolled to the end, the last Planner card clears the nav by **24.0px at 375, 23.8px at 320** (demo). Over 6 seeds (demo, stale, R-MR1 A/B, Milltek no-res, seed17) it's 23.6–24.5px. The Garage clears by 54.5–55.2px. Bar ≥ 16px.
  - At 320, every card's name column (`.bmap-text` ÷ `.bmap-body`, × excluded) is ≥ 60%: Garage minimum **61.4%** (Cat-back, "$1,749"; was 59.8%), Planner minimum **64.9%**, on all 5 map seeds. At 375: 62.6% / 58.8% (no bar at 375). Jun's numbers match mine exactly.
  - Shots 82–85.
- **Font-load re-measure: PASS.** I held the Google Fonts woff2 responses for 10s (CDP request interception, fresh profile each run). Sub-lines were chosen while `document.fonts` was "loading" with Plex Mono not loaded: the Consolas fallback measures 98.1px for "kept at end-state" against Plex's 107.1px. I captured the lines, waited for Plex and Titillium to load, captured again, then forced a ±1px re-measure. Garage, Planner and Parts at 300/310/320/330/340/350/360/375/390/414:
  - The tip re-chose lines in 3 cases: Garage 300 "AWE Touring Edition · installed" → "AWE · installed"; Planner 300 and 310 "AWE AirGate · kept at end-state" → "AWE · kept at end-state". All other widths were already right before the fonts arrived.
  - After load: **0 clipped, 0 segments past the column, 0 bad wraps, 0 hyphen splits, 0 broken words**. Forced re-measure changed **0 lines** in every run, so nothing stayed stale. Final lines equal a normal (no-delay) load. 0 console errors.
  - The `36b7178` control re-chose the same lines, because the price column also changes width when Plex loads, which fires the ResizeObserver. So Jun's `fonts.ready` / `loadingdone` listener is a second safety net. I couldn't build a case where only the listener saves the line.
  - Stylesheet-held variant (to make `fonts.ready` resolve before any face exists): **not reachable**. The Google Fonts `<link rel=stylesheet>` is in `<head>` (same in the production `index.html`), so the module script doesn't run until it arrives. With it held 10s, no sub-line existed before the faces were registered (0 rendered at the capture). After it, the same delayed-woff path applies: 0 clipped, 0 stale, 0 console errors.
  - Shot 89.
- **BUG-055 / BUG-056 still pass** on 5 seeds × 375/320:
  - every Planner line keeps "· kept at end-state"
  - wraps only after "·", 0 hyphen splits, 0 clipped, 0 mid-word breaks
  - walk: 357 lists / 527 lines, 0 without a reason or name, 0 segments over 34, 0 ids
  - Planner wraps 3/13 at 375 and **4/13 at 320** (demo), as Jun reported; 4–5 on the other seeds
  - grow-back 375 → 320 → 375 and 320 → 375 → 320 "restored exactly", Garage and Planner, every seed
  - rotation 812 × w and back: 0 clipped
  - price: Plex Mono, `nowrap`, `text-align:right`, one line, right edges 294/344 (375) and 243/293 (320)
  - 0 sub-line segments under a price
  - rows: Garage/Planner 51–65px, Parts 48–81px
  - `scrollWidth` = viewport, page height = viewport (812; 375/320 landscape)
- **Page text vs `6a0f45e`:**
  - 375: only the Planner (13 lines, "· kept at end-state" with the new shorts), plus "ARM Catless DP · installed" and "TGK BOV Kit · 21% …" in the Garage and wherever the Parts list renders (Parts, both sheets, wishlist). Times, board, Builds, Profile and Setup are identical.
  - 320: also the Garage Cat-back reads "AWE Touring Edition · installed" (was "AWE · installed"). The full name now fits the wider column. That's a choice of name, not new copy, and it came from BUG-056's `flex:1` in `36b7178`. The tip's 320 text is identical to `36b7178`.
- **Regression: PASS.** Each of these is byte-identical to the `36b7178` gate outputs:
  - board labels, NOT RANKED
  - filter ranks 05/06/07 (seed17), 06 (demo); "3 OF 7 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD" (`aria-live=polite`, breaks only after "·" at 320)
  - Profile #7 and About line
  - R-MR1 A "Milltek Resonated · installed" / "about the same as your Resonated", B "AWE Touring Edition · installed", 569 WHP
  - BUG-038/045/047, BUG-048 (28 states, page height 812, nav 737–812)
- **Checks:** axe **0** on Garage, Planner and Parts at 375/320 for every seed, and on board/Builds/Times. 0 console errors or warnings in every tip run. The only messages were 2 Vite HMR "failed to connect to websocket" errors in one `36b7178` control run under 16-way parallel load (harness, not app). One tip run (Milltek no-res 320) lost its probes to a Vite reconnect reload under the same load; re-run alone, it's clean. `npm test` **126/126**, build OK (exit 0), lint **6** (5 errors + 1 warning, baseline). The worktree is clean at `de5673c`.
- **New, not gating:**
  - BUG-058 (P3, pre-existing on main): Planner "CHANGE GOAL" clipped at 320.
  - Info: the Garage title "Resonator delete + X-pipe" ellipsizes at 320 (161px of text in a 156px column; 139px on main). It was already there and is now better. The ellipsis is visible.
  - Info: the DEMO pill (`demo/demo-boot.js`, not in `src/`) is now 10.8–11.0px clear of the last Planner card (was −13px). Shot 90.
