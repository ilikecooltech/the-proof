# Integrity test plan: time submission, Draggy OCR, board eligibility

Owner: Sofia (QA / Data Integrity) · Covers: P0-04 spec (`outputs/team/specs/run-verification-and-board-eligibility.md`), P0-11, regressions `7235f17` (null is not zero) and `6ecb957` (rank derived, never stored).
First pass: 2026-11-29, working tree on `leaderboard-sync` @ `e402fda` + Darrell's uncommitted `src/App.jsx` diff. Bugs referenced as `BUG-NNN` live in `qa/bugs.md` (BUG-001–021 from the parallel session-1 pass, BUG-022–028 from this pass).

> **Provenance note (session 2):** a parallel QA session wrote `bugs.md`, `a11y-recheck.md`, `launch-checklist.md` and, very likely, an earlier `integrity-plan.md` at about 22:04–22:06. This file was written at 22:09 without that version being read. It was untracked, so that draft can't be recovered from git. Everything it would have contained that is also in `bugs.md` is cross-referenced here by ID, and the two passes' findings agree.

## How to run

- **Build under test:** the demo entry (offline Supabase + PostHog stubs, no `.env`), served by the QA harness: `.claude/launch.json` → `demo-qa` (port 5180), or `npx vite --config outputs/team/qa/harness/vite.qa.config.mjs` from the repo root. Writes go to an in-memory table and reset on reload. Network: every request stays on `localhost` (checked 2026-11-29).
- **Do not use** the `dev` / `prod-preview` launch configs for integrity tests. `.env.local` exists, so they would talk to a real Supabase project.
- **Seed:** `demo/seed.js`. `DEMO_LEADERBOARD` still carries the **old stored ranks** (FE 4.33 = rank 2, Miguel 4.10 = rank 3), which makes it a good fixture for R2. It does **not** carry the `board` field or the four quarter-mile-only (null 60-130) rows from the pending sync, so R1 board cases can't be exercised in-browser until the seed gains them (gap G1).
- **Pure-logic checks:** `node --input-type=module -e 'import {...} from "./src/lib/integrity.js"; ...'`. No test runner exists in the repo. Jun should land these as unit tests (gap G2).
- Statuses: **PASS** · **FAIL** (bug filed) · **NOT BUILT** (spec'd behaviour, P0-04 not implemented yet; expected fail) · **BLOCKED** (needs a tool or fixture we lack) · **TODO** (not yet run).

---

## A. Spec edge cases (P0-04 §Edge cases 1–10)

| # | Case | Setup / steps | Expected (spec) | 2026-11-29 result |
|---|---|---|---|---|
| A1 | Screenshot has no 60-130 (0-60 only) | Draggy import of a 0-60 screen (OCR fixture returning `type:"0-60"`, no `60_130` split) | Saves as `0-60`; never on the 60-130 board; never in "your best 60-130", the profile rank or the share card | **BLOCKED** in browser (file chooser can't be driven; see G3). Code: `type` comes from OCR, and board/rank filter on `type === "60-130"`, so likely PASS. **Risk:** if OCR returns `type:"60-130"` with only a 0-60 time, nothing cross-checks. See D7. |
| A2 | 60-130 missing/null is never 0.00 (`7235f17`) | (a) a leaderboard row with `t60130:null`; (b) an OCR parse with `time:null`; (c) a datalog with blank cells | No 0.00 anywhere: not ranked, not held, not counted in field size or percentile, not "faster than you" | **FAIL.** `judgeTime`/`rankBoard`/`trapOffset`/`myRank` are fixed. But `verifiedField` (`App.jsx` ≈6289) does `Number(r.t60130)` after the held filter, so null rows enter the field as 0, which halves "faster than N% of field" (BUG-023, reproduced in Node). (c) `datalog.js` reads a blank cell as `Number("") = 0`, so a blank time or speed cell becomes a real 0 sample (BUG-023). |
| A3 | km/h screen (100-200 km/h) | OCR fixture of a km/h Draggy screen | OCR returns `unit`; run saved as its own metric, never converted into or shown as 60-130 | **NOT BUILT** (BUG-018). The OCR prompt has no `unit` field, and `cleanNum("200 km/h")` → `"200"` lands in `mph`. A 100-200 km/h time OCR'd as `type:"60-130"` would be judged and ranked as a 60-130. |
| A4 | Same screenshot twice (`image_sha256`) | Import the same image, save; import again, save | Second save rejected: "This screenshot is already on your runs" | **NOT BUILT** (BUG-010). No hash is stored, so duplicates save. |
| A5 | Pixel-edited screenshot | n/a | Accepted risk in v1; the plausibility band plus a report path (P1-03) are the mitigation | **Accepted risk**, documented. Mitigation depends on the band holding fast fakes. Note D1: a time of 0 or less bypasses the band entirely. |
| A6 | `>2` decimals or a units suffix (`"5.03s"`, `"5.034"`) | OCR fixture returning `"5.034s"` | Normalised to 2 dp **before** comparing with the saved value | **PARTIAL** (BUG-009). `cleanNum` strips units. Nothing rounds to 2 dp, and there is no OCR-vs-saved compare yet (NOT BUILT). Manual entry is `type="number" step="0.01"` (a browser hint, not enforced on save). |
| A7 | OCR `time` ≠ `splits.60_130` by >0.02 s | OCR fixture: `time:"5.10"`, `60_130: 5.03` | Save the split value as `time`; flag it in `ocr_raw` | **NOT BUILT** (BUG-005). `time` is taken as-is; the splits are stored unchecked. |
| A8 | Vehicle changed after submit keeps snapshot class | Log a plausible run; then remove the tune/turbo in Parts or switch car in Edit car | Run keeps the class and band of its `car_snapshot` | **FAIL / NOT BUILT** (BUG-011). `judgeMyRun` uses the **current** `speeds.t60130` (installed parts now), so every historic run is re-judged on each build edit. See D9 (laundering) and D10. |
| A9 | Expired or reused `evidence_token` | Replay a token older than 24h, or reuse one | Saves as a claim, with copy explaining why | **NOT BUILT** (no token yet). Test once `api/submit-run.js` exists, against a Supabase **branch** only. |
| A10 | Sign-out or private profile hides ranked runs | Rank a run; sign out / set profile private / toggle "Rank my proven runs" off | Disappears from the public board on next load; not deleted | **PARTIAL.** The "Rank my proven runs" toggle hides the pinned row (code path). User runs never reach the public board today, so the public half is NOT BUILT (D3). |

## B. Spec acceptance criteria

| AC | Result 2026-11-29 |
|---|---|
| Unedited Draggy import shows `✓ LOG · Draggy` and ranks if plausible and public | **NOT BUILT.** Label today is `✓ LOG` with sr text "Verified by datalog" even for Draggy splits. **BLOCKED** in browser for the import itself (G3). |
| Same import with `time` edited → `▲ CLAIM`, warning before save, not on board | **NOT BUILT** (BUG-005). Splits stay attached after an edit, so the run stays `✓ LOG`. |
| Video-URL-only run → `▲ CLAIM · video`, never "Verified by time slip" | **FAIL.** Reproduced: URL-only run saves as `✓ LOG`. The pre-save line says "WILL RANK · Datalog attached" (wrong on both counts) and the pinned board row places it (BUG-002; with time 0, BUG-001). |
| Direct anon insert with `evidence_kind='draggy_ocr'` rejected by RLS | **NOT BUILT.** Darrell runs Jun's P0-07 script against a Supabase **branch**. Also add D12 (note-field injection, BUG-025). |
| Plausible-band violation shows in Held with `heldReason`, no rank | **PASS** for sheet rows (Skip Hickey 4.71 held on the board, sr text correct). **FAIL** elsewhere: the same row shows "✓ PROVEN · #5 on the board" on Builds (BUG-022). |
| Sheet rows show `SHEET` + source, never `✓ LOG` | **NOT BUILT** (BUG-008). Sheet rows render `✓ LOG` on the board and `✓ PROVEN` on Builds. |
| Footer hidden-claims count matches claim runs | **PARTIAL.** "1 CLAIMED TIME HIDDEN" matched after adding one claim, but it counts **my** claims only. Re-test once user runs join the board. |
| All 10 edge cases pass on the demo build | **FAIL.** See section A. |

## C. History regressions (always run, every release)

### R1. Null is not zero (`7235f17`)
Every numeric read of a time, trap, mph or split must treat `null`, `undefined`, `""` and non-positive values as **missing**, never as 0.

| # | Surface | Check | Result |
|---|---|---|---|
| R1.1 | `judgeTime` | `{t60130:null}` → `noTime:true, held:false` | PASS (Node) |
| R1.2 | `trapOffset` | null-time rows excluded from calibration | PASS (code) |
| R1.3 | `rankBoard` | null-time rows go to the `noTime` bucket, unranked | PASS (Node) |
| R1.4 | Profile `myRank` | null rows not counted as faster | PASS (uncommitted diff, code) |
| R1.5 | Times "faster than N% of field" | null rows not in numerator or denominator | **FAIL** (BUG-023) |
| R1.6 | Builds "From the leaderboard" cards | null-time rows show `ET 1/4` and no rank or PROVEN | PASS by code in the uncommitted diff; **BLOCKED** in demo (G1, BUG-021) |
| R1.7 | Board "NO 60–130 TIME" section | the four 1/4-only rows listed, not held, no time | **BLOCKED** in demo (G1, BUG-021); P0-06 AC(4) |
| R1.8 | Supabase mapping (`App.jsx` ≈5374) | carries `board`; null `t60130` survives the mapping | **FAIL** by code: `board` is dropped (P0-06, known) |
| R1.9 | **Zero or negative user time** | a typed `0` or `-1` is rejected at save, or saved unranked | **FAIL**: `asNumber` maps ≤0 to `null`, `judgeTime` says `noTime`/not-held, and the pinned row and `myRank` only check `!held`. Reproduced: `0` + any URL → board "01 · FASTEST ON THE BOARD", Profile "#1", share card "0s BEST RUN" (BUG-001). |
| R1.10 | Datalog parser | blank time/speed cells are skipped, not read as 0 | **FAIL** by code: `Number("")` = 0 (BUG-023) |
| R1.11 | OCR `cleanNum` | `null`/`"—"`/`"--"` → empty, not `"-"` or `0` | TODO: `cleanNum("--")` returns `"--"`, then `parseFloat` → NaN → null (probably OK). Confirm with a fixture. |

### R2. Rank is derived from verified times; never a stored column (`6ecb957`)

| # | Surface | Check | Result |
|---|---|---|---|
| R2.1 | Times → Leaderboard order | Seed stores FE 4.33 = #2, Miguel 4.10 = #3; board must show 4.10 above 4.33 | **PASS** (desktop and 375px) |
| R2.2 | Held rows | no rank number, displace nobody | PASS |
| R2.3 | Pinned "YOU" row | place = 1 + verified rows faster, same class filter | PASS for a plausible run (#10). **FAIL** for a 0/negative time (BUG-001). |
| R2.4 | Profile `#N RANK` | equals the board's pinned place | **FAIL**: Profile #11 vs board #10 (counts held rows, ignores own held state; BUG-003) |
| R2.5 | Builds "From the leaderboard · N" | rank text derived, held rows not "#N" or PROVEN | **FAIL**: shows stored `#2 FE 4.33` above `#3 Miguel 4.1`, and `Skip Hickey ✓ PROVEN #5` (BUG-022) |
| R2.6 | Trap Chart point tooltips | no stored `#rank` | **FAIL** by code: `<title>#${d.rank} …` (`App.jsx` ≈3507) (BUG-022) |
| R2.7 | "N MORE" divider | the hidden ranked rows can be inspected | **FAIL / question**: ranks 4–9 can't be viewed anywhere (BUG-027) |
| R2.8 | Class filter | switching class never changes who is held (calibration on full population) | TODO |
| R2.9 | Delete a ranked run | re-derives with no gaps on next load | TODO (single-click delete, no confirm; see D14) |

---

## D. Additional adversarial cases (beyond the spec list)

Expected behaviour is what the spec and the charter imply. Where the spec is silent, the expectation is marked *(proposed)* for Priya to confirm.

| # | Attack / mistake | Steps | Expected | Result |
|---|---|---|---|---|
| D1 | **Zero / negative time** | Run form: time `0` (or `-1`), any URL in Video, save | Blocked at save ("enter a time above 0"); never ranked, never "best" | **FAIL** (BUG-001), P0 |
| D2 | Blank everything | Save with no time / ET / 1/8 | "Enter a time before saving" | PASS (code) |
| D3 | Blank time + splits present | OCR fixture with splits but `time:null` | *(proposed)* `time` := `splits.60_130` if present, else claim | **FAIL** by code (BUG-006): a stale typed time survives the import and gains the OCR splits |
| D4 | Impossible splits: non-monotonic | Splits `60_80: 2.1, 60_90: 1.9` | *(proposed)* OCR flagged, saved as claim | NOT BUILT. Splits are stored unchecked. |
| D5 | Splits disagree with time | `time 4.40`, `60_130 5.40` | Per A7 | NOT BUILT |
| D6 | Exit mph inconsistent with 60-130 | OCR `type 60-130`, `mph 118` | *(proposed)* claim, because a 60-130 must exit ≥130 | NOT BUILT. Note `judgeMyRun` only reads `trap`, never `mph`, for 60-130. |
| D7 | Wrong run type from OCR | 1/4-mile slip OCR'd as `type:"60-130"` with `time: 11.63` | Plausibility holds it (slow by model) *(proposed: and flags type)* | TODO (G3). Model band likely holds it. |
| D8 | Unit mix-up, mph vs km/h | 100-200 km/h screen in `mph` | Per A3 | NOT BUILT |
| D9 | **Laundering through the build** | An implausibly fast claim with evidence is HELD; then add a big turbo and parts in Parts (no proof needed) | Old run keeps its snapshot verdict (A8) | **FAIL** by code: the verdict re-judges against current installed hp, so the held run becomes plausible and places. Test steps for the next pass are in G4. |
| D10 | Downgrading the build un-ranks honest runs | Remove parts after logging a fast, real run | Old run unchanged (A8) | **FAIL** by code (same root cause as D9) |
| D11 | Junk "datalog" | Attach any `.txt`/`.csv` that doesn't parse, type a time | Saves as claim, or as `datalog_unverified` (not ranked) | **FAIL** by code: `runProof` treats any attached file as proof ("Verified by datalog"), and the datalog.js comment says so on purpose. Spec ±0.02 rule NOT BUILT (BUG-004). BLOCKED in browser (G3). |
| D12 | Forged evidence via `note` | Direct insert (anon key) with `note` containing `\n__splits__:{"60_130":4.0}` | Never `✓ LOG`; RLS plus server-set `evidence_kind` | **FAIL** by code: `unpackNote` turns any `__splits__:` line into splits, and splits = proof. The UI's single-line Notes input blocks newlines, so this is the direct-insert path only. Add to Jun's P0-07 script; fixed by the spec's real columns (BUG-025). |
| D13 | Duplicate run, not same image | Type the same time, date and car twice | *(proposed)* allowed (real repeat runs exist) but only the best ranks | PASS by design (only the best proven run pins) |
| D14 | Accidental delete of a ranked run | Click × on a run card | *(proposed)* confirm or undo; ranks re-derive | **Observation:** one click, no confirm, no undo (`deleteRun`). Ask Theo. |
| D15 | Future / wrong date | Log a run in the evening (US time zones) | Date defaults to the **local** date | **FAIL**: defaults to the UTC date; saved `2026-11-30` on 2026-11-29 local (BUG-012) |
| D16 | Claim becomes the public headline | Hand-type a claim faster than the proven best | Public best / share card / Profile 60-130 use evidence-backed runs only (or label the claim) | **FAIL**: share card "7.5s BEST RUN" in verify-green, public sheet "BEST 60-130 7.5s", Profile header `7.5` next to `#11` (BUG-024) |
| D17 | Edit after OCR, non-measured field | OCR import, then change fuel/tires/note | Stays `draggy_ocr` | NOT BUILT (expected to pass once built) |
| D18 | Edit after OCR, measured field then revert | Change 5.03 → 4.90 → 5.03 | *(proposed)* restored exact value restores `draggy_ocr` | NOT BUILT. Priya to decide. |
| D19 | Change run type after OCR | Import 60-130, switch type to 1/4 | *(proposed)* splits cleared, claim | **FAIL** by code (BUG-026): splits persist across a type change, so a 1/4 claim shows "Datalog attached" |
| D20 | Rank toggle off | Profile: "Rank my proven runs" off | Pinned row and Profile rank disappear; runs kept | TODO |
| D21 | Admin picks via `?admin` | Open `/?admin` signed out | Not reachable (P0-07) | **FAIL** (known P0-07): ADMIN button appears with no auth on the demo |
| D22 | OCR proxy misuse | POST arbitrary `messages`/`model` to `/api/parse-draggy` | 400 (P0-01 AC) | Verify when Jun marks P0-01 **Verify**. Preview deploy only, never prod. |

---

## E. WHP / likely-times model (P1-10, `specs/whp-and-likely-times-model.md`)

The spec landed during this session (22:07). These cases are written against it but **not run** (Jun hasn't built it). Invariant from Jun's brief: **a projected time must never be flagged implausible by `integrity.js` for the same build.**

| # | Case | Steps | Expected | Status |
|---|---|---|---|---|
| E1 | Projection never holds itself (model basis) | For every 4.0T model, whp 300→1,300 in 1-hp steps: `judgeTime({t60130: pXX, modelTime: p50, offset})` for pXX ∈ {p25, p50, p75} | `held === false` everywhere (spec AC "Integrity") | TODO (needs `timeModel.js`) |
| E2 | Projection never holds itself (trap basis) | Where an ET/trap estimate is shown: `judgeTime({t60130: pXX, mph: trap(pXX), offset, timeForTrap})` | never held; `p75 − p50 < TRAP_TOLERANCE_S` (0.6) | TODO |
| E3 | Same offset instance | Change the board (add a trap-carrying row), then reload | Garage projection and board band move together. Projection must read the same `trapOffset(liveLeaderboard, …)` value as `lbCalibration` | TODO |
| E4 | Same build, same seconds everywhere | Stage 2 S6 and a 1,000-crank RS7: compare the Garage tile, part-card deltas, the progression bar, `heldReason` text and the sr-only summary | One model: deltas equal the p50 differences; `grep "Math.pow(ratio"` and the inline `t × hp/(base+hp)` return nothing | TODO |
| E5 | Projection is never evidence | A build with no runs | p50/range never enters `rankBoard`, `verifiedField`, `myRank`, "YOUR BEST", the share card or the public sheet, and is never labelled `✓ LOG`/`✓ PROVEN` (label TBD by Theo) | TODO |
| E6 | **No verified sheet row becomes held** | Re-run the board with the new model and the same `TRAP_TOLERANCE_S`/`modelTolerance` | Held set identical before and after (the spec says changing who is held needs its own item). Today's held set on the demo seed: **Skip Hickey only** | Baseline recorded below |
| E7 | Laundering gets easier as the band tightens | Held, evidence-backed run; add parts until p50 approaches the time | Verdict uses the run's `car_snapshot` model output, never the current build (A8 / BUG-011). **Must ship before or with P1-10.** | FAIL today (BUG-011) |
| E8 | Units | `heldReason` model text ("… model for N whp") after the switch to `crank × 0.90 − 30` | The whp in the text equals the Garage whp for the same build | TODO |
| E9 | Null/zero from the model | Non-`MODELS` chassis (S5/A5), missing calibration JSON, empty board | Model returns `null`, not 0 or NaN; `judgeTime` → `checked:false`, and **an unchecked run never ranks** (BUG-007) | TODO |
| E10 | Monotonic and stock-anchored | Spec AC "Monotonic" and "Stock times unchanged" | p25/p50/p75 never rise with whp; stock p50 within ±0.01 s of today's `t60130` | TODO (`node --test`) |
| E11 | Stock whp table | RS6/RS7 474, S8 438, S6/S7 375, A8 348, 1,000 crank 870 | Exact values on the Garage tile and in `toWhp` | TODO |
| E12 | Calibration gate | `npm run calibrate` on a fixture with n = 4, or b outside [0.75, 1.25] | Non-zero exit; JSON unchanged | TODO |

**Baseline for E6 (demo seed, 2026-11-29):** ranked 9 (Level 4.03, Miguel 4.10, FE 4.33, Clayton 4.49, Emm 4.80, Trombley 4.91, Otis 4.96, Jones 4.97, Maroney 5.04). Held 1: Skip Hickey 4.71, "0.7s faster than its own 5.37s trap speed implies". The spec quotes Δ −0.84 at offset −0.32 on the working-tree board. The demo seed has a different row set, so its offset differs and it shows Δ −0.66. **Held on both boards.** That answers the spec's request to confirm on the demo build. Three rows (Clayton, Emm, Trombley) have no trap and are **unchecked but ranked** (BUG-007), so the spec's "never holds" guarantee rests on model basis for them once E9 is fixed.

---

## F. Gaps that block full coverage

- **G1 (BUG-021):** demo seed lacks the four 1/4-only rows and `board`. Ask Jun to mirror the P0-06 constant into `DEMO_LEADERBOARD` (or have the stub return `[]` so the constant is used) so R1.6/R1.7 and P0-06 AC(4) can run in-browser.
- **G2:** no unit-test runner. R1.1–R1.3, R1.9, A2, and E1/E7 should be automated tests on `integrity.js` and `datalog.js`.
- **G3:** the browser pane can't drive a native file chooser, so the Draggy import, datalog attach and OCR fixtures are BLOCKED in-browser. Options: (a) a demo-only `?ocrFixture=<name>` hook in `demo-boot.js` returning canned parses (km/h, 0-60, split mismatch, null time); (b) Playwright with `setInputFiles` (not installed). Jun/Darrell to pick.
- **G4:** D9 needs a held, evidence-backed run in the seed (e.g. a 60-130 at 5.2 s with splits on the stock-ish S6). Then add parts and confirm it becomes plausible.
