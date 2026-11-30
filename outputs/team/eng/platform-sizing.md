# Platform sizing: what is 4.0T-specific, the cut lines, and the slices (plan §4.4 + Q9)

Jun, 2026-11-30. Answers Priya's `specs/platform-expansion-plan.md` §4.4 and Q9, against `feat/visual-v4` @ `d35411e` and the slice 1 branch `feat/platform-registry`. Everything below is from the code on that branch, not from the specs. Line numbers are hints and will drift; match on the names.

Effort scale: **S** ≤ 1 day, **M** 2–3 days, **L** 4–6 days, for one engineer, including tests and a QA pass from Sofia. These are my estimates. None of them includes data research (anchors, catalogs, seed rows), which is Marcus's and Dani's work.

---

## 1. What is 4.0T-specific today

The plan's §4.1 table was written against the main checkout. On `feat/visual-v4` the parts catalog has moved to `src/lib/catalog.js` and the board data to `src/lib/boardData.js` (P1-10). So `App.jsx` has **19** lines with "4.0T", not 71, and `catalog.js` has 44. After slice 1 it's 12 in `App.jsx`, and every one left is a code comment, the board heading (pinned by the BUG-008 test), `TUNE_GAINS` rows or `VARIANT_FIT` reasons.

| Area | Where | What's 4.0T about it | After slice 1 |
|---|---|---|---|
| Board rows | `LEADERBOARD`, `SHEET_SOURCE` (were `lib/boardData.js`) | 17 seed rows from the 4.0T sheet; `board` ∈ overall / stock-low / stock-high | **Moved** to `src/platforms/audi-40t/board.js` |
| Board source | `sb.from("leaderboard")` in the load effect | One table, no `platform` column, no filter | Table name from the registry. Still no column (slice 5) |
| Models and anchors | `MODELS` (were `boardData.js`) | 10 models, 6 of them 4.0T, stock hp/torque/t060/t60130/et; no drivetrain, weight or trap | **Moved** to `audi-40t/models.js` |
| Trap curve | `TRAP_TABLE` (were `boardData.js`) | One Dragy Talk curve; `trapForTime` / `timeForTrap` read it as a module global | **Moved** to `audi-40t/trapTable.js`. Lookups still read one table (slice 3) |
| Loss model | `lib/units.js` `LOSS_PCT`, `LOSS_FIXED_HP`, `LOSS_LABEL` | 10% + 30 hp, AWD, Mustang-dyno basis; module constants | Read from `loss.awd`. Still one module-level loss (slice 3) |
| Time model | `lib/timeModel.js` `CALIBRATION`, `FOUR_LITRE`; `timeModel.calibration.json` | One `{b, σ, C}` for the app; the six 4.0T ids decide "narrow vs wide" and whether ET/trap shows | Calibration and the six ids read from the registry. The JSON still lives in `src/lib` and `npm run calibrate` takes no platform (slice 3) |
| Calibration fit | `lib/calibration.js` `CAR_TOKEN_TO_MODEL` | Board `car` tokens → 4.0T model ids | Read from `carTokens` |
| Block normalisation | `lib/catalog.js` `NON_RS_4OT`, `NORMALIZED_4OT_BASE`; used in 4 `App.jsx` sites | S6/S7/A8/S8 normalise to 450 hp once tuned | Values read from `normalisation`. The export names still say 4OT (renaming is a separate commit) |
| Parts catalog | `lib/catalog.js` `SLOTS` (995 lines, 105 KB) | Variant hp/torque keyed by 4.0T model id, 4.0T copy, vendor URLs | **Not moved** (slice 2) |
| Fitment and recommendations | `App.jsx` `VARIANT_FIT`, `REC_*`, `recommendProduct` | Fitment reasons and stage gates for 4.0T parts | Turbo class lists, goal bands and the "community models" set moved. `VARIANT_FIT` not moved (slice 2) |
| Community stats | `App.jsx` `MOD_PATH`, `MOD_PATH_TOTAL = 63`, `"86% of members"` under 2016 | 4.0T usage data shown as % of 63 builds | **Not moved** (slice 2) |
| Ceilings, scale, goals | `App.jsx` `CEILINGS`, `HP_SCALE_TOP`, `GOAL_CHOICES`, `REC_GOAL_BANDS` | 750/850/1040 crank, 1400 top, 550/700/900/1040 presets | **Moved** |
| Setup options | `App.jsx` `SETUP_YEARS`, `SETUP_STAGES`, `SETUP_FUELS` | 2012–2019, ECU stage hp, fuel hp | **Moved**. `SETUP_ENDS` stays: its notes are copy built from the ceilings |
| Board classes | `App.jsx` `LB_CLASSES`, `lbClassOf` | "Full weight / OEM turbo / Big single", regex over 4.0T turbo names | **Moved** to `audi-40t/classes.js` (the one classifier module the plan allows) |
| Tune comparison | `App.jsx` `TUNE_GAINS` | 4.0T dyno rows, APR S6/S7 60–130 anchor | Not moved (slice 2) |
| Copy | `App.jsx` | Board heading, About card, Builds filter and fallback lines, popularity note, wheel-hp disclaimer | Tokenised, rendering word for word, except the board heading. The About line "Platform: C7 / C7.5 (2013–2018) · S6 · S7 · RS6 · RS7" has no "4.0T" in it and wasn't touched |
| OG / meta | `index.html` title, description, og:*, twitter:* | "Audi 4.0T build tracker" ×7, static | Not moved. Per-platform previews need L-01 (plan §4.3) |
| Analytics | `track()` calls | No `platform` property on any event | Not changed (slice 8) |
| Stored data keyed without a platform | `admin_picks` upsert `onConflict: "slot_id"`; `part_likes` by `variant_id`; `builds.installed_map` `{slotId: variantId}`; `profiles.car` = model id | Collide once two catalogs share slot or variant ids | Not changed (slice 5) |
| Datalog parser | `lib/datalog.js` | Generic. Reads delimited CSV (VCDS / OBD11 / Draggy / RaceBox) with a time and a speed column, mph or km/h by header. Not 4.0T-specific | Nothing to move |
| OCR | `api/parse-draggy.js` + the prompt in `App.jsx` | The prompt asks for mph. There's no `unit` field on this branch (Q7) | Nothing to move |

## 2. Cut lines

- **Data vs logic.** The rules (ranking, the plausibility band, the time model, the loss *formula*, stage inference) are generic and stay in `src/lib`. Every number they read about an engine comes from the registry. Slice 1 drew this line for everything that was a plain constant.
- **One current platform vs many.** Slice 1 keeps module-level `getPlatform()` reads (`units.js`, `catalog.js`, `timeModel.js`, `calibration.js`, `App.jsx`), because the app has one board. The moment a second platform can be *viewed*, those reads have to become parameters: a module constant can't be two values. That's slice 3. It's the line Priya's Q3 asked about ("pass the calibration into `likelyTimes` rather than importing one global").
- **Client registry vs database.** The registry stays in the repo as JS/JSON (plan §4.2 recommendation, agreed). Rows and user data get a `platform` column. The registry `id` is what's stored (see decision D-1 below).
- **Visible vs invisible.** Slices 1–3, 5 and 8 change nothing a user sees. Slices 4, 6 and 7 are visible and each needs Sofia's ACs from Theo's §10.

## 3. Slices

| # | Slice | Contents | Effort | Visible? | Depends on |
|---|---|---|---|---|---|
| 1 | **Registry + 4.0T entry #1** (done: `feat/platform-registry`) | `src/platforms/index.js`, `audi-40t/`, `requestable[]`, board/model/trap data moved, libs and App read constants from `getPlatform()`, registry tests | S | No | — |
| 2 | **Rest of the 4.0T data into the entry** | `SLOTS` catalog → `audi-40t/catalog.js` (variant ids checked unique across the registry), `VARIANT_FIT`, `TUNE_GAINS`, `MOD_PATH` → `communityStats` (with "86% of members"), `SETUP_ENDS` notes, the About "Platform:" line. Rename `NON_RS_4OT` / `NORMALIZED_4OT_BASE` in a separate commit | M | No | 1 |
| 3 | **Libs take a platform, not a global** | `toWhp(crank, loss)`, `trapForTime(t, table)`, `likelyTimes({ platform, … })`, `trapOffset` per board (already takes rows). Calibration JSON moves to `audi-40t/`, `npm run calibrate -- --platform audi-40t`. Fixture platform for Theo's §7 AC (no "4.0T", "Audi" or "86%" in rendered text). The Q9 per-drivetrain offset question below lands here | M | No | 1, 2 |
| 4 | **MP-3: whole-board rank under a class filter** | See §4 | S | **Yes** | Sofia ACs |
| 5 | **`platform` column (L-14)** | Migration SQL for `leaderboard`, `runs` (or P0-04's `car_snapshot`), `builds`, `profiles`, backfilled to the 4.0T id; `admin_picks` unique on `(platform, slot_id)`; every read filtered by platform; RLS re-check (`rls-audit.md`). Darrell runs it | M | No | D-1; RLS phase B landed |
| 6 | **Routing, switcher, picker, requests (MP-2)** | `/{slug}` parsing (the catch-all rewrite already serves it), header switcher at 44px, Boards sheet, platform picker at `/` when ≥ 2 live, "My car isn't listed" sheet + `platform_requested`, viewing another board's strip, page `<title>`, §2.5 heading, §7.1 copy | L | **Yes** | 3, 5 |
| 7 | **Filters (design §5)** | `filters[]` per platform, the ≥ 2 values × ≥ 3 rows rule, filter sheet, chips, query string, whole-board rank (from 4) | M–L | Yes, on boards that qualify; the 4.0T stays as today | 4, 6 |
| 8 | **Analytics `platform`** | `posthog.register({ platform })` super-property, plus `platform` on `vehicle_setup_saved`, `run_logged`, `run_verified`, `run_held`, `projection_compared` | S | No | 1 |
| 9 | **Per-platform OG/meta** | Needs L-01 (prerender/SSR); until then the site OG | S after L-01 | Yes (social cards) | L-01 |
| 10 | **Code-splitting (Q8)** | Each platform's catalog in a dynamic `import()` | S–M | No | 2 |

**Q1, the registry refactor alone (4.0T as entry #1, no behaviour change):** slices 1 + 2 + 3 + 5 + 8. That's roughly **8–12 days** of engineering, of which slice 1 (about 1 day) is done. Slices 4, 6 and 7 are the visible multi-board build, about **9–14 days** more.

**Q2, per-platform add cost once the registry exists (engineering only, data in hand):**
- **S58: M–L (4–6 days).** Data entry for six configurations with per-model anchors and sources. Two `loss` entries (rwd, xdrive). `turboClasses` as three named lists, with a classifier that reads the list rather than a regex. Drivetrain / trans / chassis / fuel filters (slice 7 must exist). Calibration run when n ≥ 5 (fallback "wide" until then). Sofia's mixed-drivetrain adversarial cases (plan §6 AC 4). The Q9 offset split below is part of this.
- **B58: L (5–7 days).** All of the S58 work, plus km/h OCR (Q7, not landed), per-body weight in `models[]` and used by plausibility, gen/port filter values, two makes in the picker.
- **Audi 2.5T: S–M (2–3 days).** One drivetrain; mostly data entry plus calibration, with separate 8V / 8Y / 8S anchors.

**Q3, did P1-10's move into `boardData.js` help?** Yes. Board rows, models and the trap curve were already plain data with no React, so slice 1 moved them as three file cuts with a hash check. What P1-10 left as module globals (`CALIBRATION`, the loss constants, `TRAP_TABLE` inside `trapForTime`) is exactly slice 3.

**Q4, slot and variant id collisions.** Slot ids (`ecu_s1`, `turbo_upgrade`, `port_inj`) are a shared vocabulary and *should* collide. Variant ids must not. The plan is:
- Registry test: every variant id is unique across all platforms (cheap; it goes in slice 2).
- `admin_picks`: add `platform text not null default '<4.0T id>'`, drop the unique on `slot_id`, add unique `(platform, slot_id)`, change the upsert's `onConflict` to `"platform,slot_id"`.
- `builds.installed_map`: no migration needed **if** variant ids are globally unique, because a map is read against its own platform's catalog (`builds.platform`). `part_likes` likewise, by variant id.
- `profiles.car`: model ids must be globally unique too (registry test). The 4.0T's are `s6`…`a7_30t`; an S58 `m3` doesn't collide, but add the test before anyone adds a `s3`.

**Q5, `lib/datalog.js`.** Reads delimited text (comma, semicolon, tab) with a time column and a speed column, in mph or km/h by header name, and times 60→130 from the samples. VCDS, OBD11, Draggy and RaceBox exports fit that shape. bootmod3, MHD and JB4 CSVs are the same shape if their headers include a speed column; per tool it's **S** (a header alias and a fixture test each), unless the tool logs no speed (then it can't time a pull and it says so). It's pure JS with no DOM, so it runs server-side as-is. A CSV log of a pull is far under Vercel's 4.5 MB body limit; a whole-drive log may not be, so the client should trim to the pull window before upload.

**Q6, does the ¼-mile board generalise?** Partly. The ranking (`rankBoard`) and the "not a 60–130 run → unranked claim" path are metric-agnostic once a run carries its metric. The plausibility check isn't: `integrity.js` models 60–130 against trap only. So a new metric is the shared plumbing once (`metric.primary` on the platform, a `run_type` filter on the board, M) plus a check per metric (ET vs trap for ¼-mile; nothing yet for 100–200 km/h), about S–M each, plus a spec each.

**Q7, km/h `unit` in OCR.** Not on `feat/visual-v4`: the prompt asks for "exit speed in mph" and returns no unit. It's not in `fix/ocr-proxy-lockdown` either. It blocks the B58, not the S58 (US S58 owners run mph Dragy; a km/h screen would save as a claim under design §6.1).

**Q8, code-splitting.** The bundle is 957.7 kB after slice 1 (the plan quoted 937 kB). The 4.0T catalog is 105 KB of unminified source; a second catalog of similar size likely pushes the bundle past 1 MB (not measured). Not required for platform 2; do slice 10 before platform 3.

## 4. Follow-up: MP-3 whole-board rank (not changed in slice 1)

MP-3 → A says that under a filter, rank numbers stay the whole-board rank, gaps visible. The current board doesn't do that. In `App.jsx`:

```js
const lbPool = lbClass === "all"
  ? liveLeaderboard
  : liveLeaderboard.filter(r => lbClassOf(r) === lbClass);
const board = rankBoard(lbPool, judgeBoardRow);
```

So under "OEM turbo" or "Big single", rows are re-ranked 1…n within the class. The held check is already whole-board (`judgeBoardRow` uses the offset from all rows), so only the rank numbers are affected. The fix is to rank once with `rankBoard(liveLeaderboard, …)` and filter the ranked/unchecked/held lists by class afterwards. The "N MORE RANKED" count (BUG-027) and the YOU row's placement must use the filtered list, and the result line from design §5.2 is added ("RANKS ARE FOR THE WHOLE BOARD"). It's **slice 4, S**. It's a visible change, so it needs Sofia's ACs, and the BUG-027 source-order test will need a line for the result text.

## 5. Q9: is `{b, σ, C}` fitted per board, or per board × drivetrain?

**Per board, with loss per drivetrain, agreeing with Priya's default.** One part of the plausibility check does need a per-drivetrain split, though, and that's the bigger finding.

What the maths in `lib/calibration.js` does:
- **b** is fitted from Hale's cube law on the trap ratio, `X = 3·ln(trap0/trap)`, `Y = ln(t/t0)`. Weight and the drivetrain loss model cancel out of that ratio (the file says so). So b doesn't depend on the loss constants, and splitting by drivetrain only halves an already thin sample (n = 6 on the 4.0T; the S58 has no clean stock anchors, plan §2.3). Per board.
- **σ** is the log residual of that fit, so the same applies. Per board.
- **Drivetrain enters through the inputs, not the fit**: `p50 = t0 · (whp0/whp)^b`, with `whp` from that car's own loss entry and `t0` from its own model configuration (anchors are per configuration, plan §2.3). So two `loss` entries plus per-configuration anchors already give an xDrive car and a RWD car different predictions with one b.
- **C** (`ET = C / trap`) is the one fitted constant that drivetrain can move: ET includes the launch, and a RWD car typically runs a worse ET than an AWD car at the same trap. It only drives the ET/trap estimate, never ranking or the held check. **Recommendation:** allow an optional `C` per drivetrain in the platform's calibration, used only when that drivetrain has ≥ 5 ET+trap rows. Otherwise use the board C. The ET estimate already hides when trap-carrying rows aren't nearby.

**The finding: the plausibility offset is the per-drivetrain problem, not the time model.** `trapOffset()` is the board's median distance from the 60–130-vs-trap reference curve. Its own comment says the 4.0T board sits about 0.5 s faster than the curve because the curve comes "from a mostly RWD population". On a board that mixes RWD and xDrive, a pooled median will sit near whichever drivetrain has more rows, and the band (±0.6 s) will be off-centre for the other one. That would wrongly hold honest minority-drivetrain runs, or (worse) pass bad ones. **Recommendation for Priya and Sofia:** compute the offset per board × drivetrain where each group has ≥ `MIN_CALIBRATION_SAMPLE` (4) trap rows, and fall back to the board's pooled offset below that. Filters still never change who's held, because the offset depends on drivetrain, not on what's filtered. This tightens verification and doesn't loosen it. It goes in slice 3 and needs an AC plus an adversarial case (plan §6 AC 4) before the S58 beta.

## 6. Risks

1. **Module-level platform reads (slice 1 debt).** `units.js`, `catalog.js`, `timeModel.js`, `calibration.js` and `App.jsx` read `getPlatform()` at import. Correct while there's one board, wrong the moment two can render. Slice 3 has to land before any second platform file is added. A test should fail if `PLATFORMS.length > 1` while those reads remain.
2. **Pooled offset across drivetrains** (§5). An integrity risk on the S58, the first mixed board.
3. **Unscoped reads.** Every `sb.from(...)` on `leaderboard`, `runs`, `builds`, `profiles`, `admin_picks` and `part_likes` reads the whole table. After a second platform has rows, a missing `.eq("platform", …)` silently pools two boards. That's the same corruption as risk 2, through the data path. Slice 5 needs a test that lists every `sb.from` call and its platform filter.
4. **Copy that names the 4.0T without saying "4.0T".** "86% of members", "63 logged builds", "C7 / C7.5 (2013–2018) · S6 · S7 · RS6 · RS7", the `SETUP_ENDS` notes ("stock turbos"). A text grep won't find them. Theo's fixture-platform AC (§7, rendered DOM has no "4.0T", "Audi" or "86%") is the guard, and it belongs in slice 3.
5. **Bundle growth** (Q8).

## 7. Decisions needed

- **D-1 (Priya): the stored platform id.** The task named the entry `audi-40t` (folder `src/platforms/audi-40t/`). The plan says backfill to `40t` and Theo's §7.3 says `src/platforms/40t/`. The slug is `40t` either way. I recommend the database column and analytics store the registry **id** (`audi-40t`), because slugs are Darrell's call (PX-5) and can change, while ids never do. Needed before slice 5.
- **D-2 (Priya): `requestable[]` ids.** I made up ids for the §1.4 families (`b58`, `audi-25t`, `nissan-vr38`, …, `other`), because they become `platform_requested {family}` values. Please confirm or rename them before L-17 ships.
- **D-3 (Priya/Sofia): per-drivetrain offset** (§5), before the S58 beta.
- **D-4 (Priya): About-card copy.** "Platform: C7 / C7.5 (2013–2018) · S6 · S7 · RS6 · RS7" disagrees with the setup years (2012–2019) and leaves out the A8/S8 that the model list and board include. I haven't changed it. Copy call.

---

## Priya's rulings (2026-11-30)

Full text in `specs/platform-expansion-plan.md` §4.5 (D-1, D-2, D-4) and §2.3 "Mixed-drivetrain integrity" (D-3). BACKLOG L-12, L-13, L-14, L-15, L-17 updated.

- **D-1 → registry id.** `platform` in the DB, `car_snapshot` and PostHog = `audi-40t`. Slugs are URL-only (PX-5). id = folder = DB = analytics; `{make}-{engine}`, lower-case, hyphens; immutable once stored. Backfill: add nullable → `update … set platform='audi-40t' where platform is null` → default + not null → `admin_picks` unique `(platform, slot_id)`; check `platform is null` = 0 and row counts unchanged. Client reads a missing value as `audi-40t`. Drop the default once platform 2 writes rows.
- **D-2 → renamed to the D-1 scheme**, make = engine maker: add `bmw-s58` (until its beta); `b58` → `bmw-b58`; `amg-m177-m178` → `mercedes-m177-m178`; `kia-genesis-33t` → `hyundai-33t`; `vw-audi-ea888` → `vw-ea888`. Unchanged: `audi-25t`, `nissan-vr38`, `porsche-992-turbo` (exception, noted), `ford-coyote`, `gm-lt`, `nissan-vr30`, `subaru-fa24`, `other` (last, reserved). Labels unchanged. Frozen from the first event; add the id-format registry test.
- **D-3 → accepted as proposed**, slice 3. Group offset when ≥4 qualifying trap rows, else pooled. Drivetrain from the `car_snapshot` model only. Qualifying rows exclude rows held under the pooled offset (two passes, anti-poisoning). Guard: if a group offset is > 0.6 s from pooled, use pooled and flag. Optional C per drivetrain at ≥5 ET + trap rows, ET estimate only. Sofia's A1–A10 gate phase 3. The 4.0T must stay byte-identical.
- **D-4 → `Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8`.** No years (they differ per model). Slice 2 builds it as `Platform: {engine} ({chassis}) · {modelsLine}` with a new `chassis: "C7, D4"` field. Leave the rest of the About card alone ("Proof.Build" is P1-07).
- **Side note, not a ruling:** setup's comment says 2012–2019 is the "full C7/D4 4.0T production span". Nobody has verified the 2019 end; it's an open item for Marcus to source (low priority). It doesn't block anything because the About line no longer states years.
