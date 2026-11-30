# Plan: platforms beyond the Audi 4.0T (L-05)

Owner: Priya · Builder: Jun · Tester: Sofia · Research: Marcus (market, catalog), Dani (community) · Copy: Theo · Status: **Plan, not started. Nothing here starts before the v1 4.0T launch (gate G0).**
Darrell's ask (2026-11-29): "start a plan to add other platforms. Research the current platforms with lots of active people modding and large user base, for example BMW M series."
Inputs: `bizdev/platform-expansion-research.md` (Marcus), `growth/platform-community-research.md` (Dani), `growth/funnel.md`, `growth/social-growth-plan.md` §4/§6, `eng/notes.md`, `specs/whp-and-likely-times-model.md` (P1-10, written by another session, referenced only), and the code at `e402fda` plus the working tree.

---

## 1. The answer

> **Decided 2026-11-30 (Darrell, PX-1): S58 second, then B58, then 2.5T.** The §1.1 seed check failed (Dani §6: the Audizine Database is dead, with a 1-row sheet); the parts check passed (Marcus, `bizdev/catalog-25t.md`). The table below is the original recommendation, kept for the reasoning. Priya to update §1, §7 phases 3–6 and the K-lists to match.

**Recommended order for platforms 2–4 (original, superseded by the note above):**

| # | Board (engine family) | Chassis on that board | Why it's in this slot |
|---|---|---|---|
| 2 | **Audi 2.5T** | RS3 8V/8Y, TT RS 8S | The cheapest second board and the safest place to prove the multi-platform build. It has the same forum (Audizine), the same metric (Dragy 60-130), an existing "60-130 Database" thread with a maintainer to ask, and probably the same vendors. **Conditional** on the two checks in §1.1. |
| 3 | **BMW S58** | G80 M3, G82/G83 M4, G87 M2, F97 X3 M, F98 X4 M | The big prize. It has the cleanest ladder of the large platforms, 60-130 is its native currency, and today's "records" are unverified shop claims. It goes third so we arrive at Bimmerpost with two credible boards behind us. |
| 4 | **B58** | GR Supra A90/A91, M240i, M340i, M440i, X3/X4 M40i, Z4 M40i… | The largest installed base. It shares tools, turbos and vendors with the S58, so it runs **back to back** with it. It also needs km/h and multi-body weight handling first. |

**Watch list:** AMG M177/M178 (Dani #2, Marcus cut; see §2.2), Nissan R35 (best ladder, small and ended), Porsche 992 Turbo/S (strong 60-130 demand, small population), Kia/Genesis 3.3TT (cheap test of the playbook, small).
**Not on a 60-130 board:** EA888 (Golf R/GTI/S3), Coyote, Hellcat, WRX. Each would need a quarter-mile or 0-60 primary metric. That makes it a product change (L-16), not just a new platform.

### 1.1 What would flip #2 and #3
The 2.5T goes second **only if both hold**. Otherwise the S58 moves up to #2 and the B58 to #3.
1. **The Audizine "60-130 Database" thread is alive and usable:** it has ≥15 RS3/TTRS rows with a 60-130 time, a post within the last 12 months, and an original poster we can reach. Nobody has read the thread yet (Dani got snippets only). This is the first item in the §8 checklist.
2. **Marcus confirms the 2.5T basics** that neither research doc covered: the stage ladder (my assumption: Stage 1 → Stage 2 → hybrid/upgraded stock-frame turbo → big turbo, plus E85/port injection), that ≥6 of our 4.0T catalog brands sell 2.5T parts, and a US population figure or proxy.

---

## 2. Reconciling the two rankings

### 2.1 Scoring
Each criterion is scored 1–5 (***judgement***, from the cited evidence). The weights follow what made the 4.0T work (Dani §1) plus Darrell's "large user base".

| Criterion | Weight | What 5 means | Main evidence |
|---|---|---|---|
| Market size (tuned US population) | ×2 | Large and still on sale | Marcus §4 "P" scores and unit data |
| 60-130 culture | ×2 | Owners already post Dragy 60-130 | Dani §2 thread titles, Marcus §4 "C" |
| Standard upgrade ladder | ×2 | "Stage 2 on pump" means one thing | Marcus §4 "M" |
| Seed data with permission | ×2 | An existing list plus a maintainer to ask | Dani §3 col. 1, Marcus §2 finding 3 |
| Vendor overlap with the 4.0T catalog | ×1 | Same brands, one relationship covers both | Marcus §4 "V", `outputs/parts-catalog.md` |
| Verification cost (low cost = 5) | ×1 | Draggy-only, 60-130 mph, one body, one drivetrain | Marcus §2 finding 2, Dani §5 |
| Competitive gap | ×1 | Only unverified claims and Dragy's parts-blind board | Marcus §3 |

| Platform | Mkt | 60-130 | Ladder | Seed | Vendor | Verif. | Gap | **Weighted /55** |
|---|---|---|---|---|---|---|---|---|
| **BMW S58** | 4 | 5 | 5 | 3 | 3 | 3 | 5 | **45** |
| **Audi 2.5T (RS3/TTRS)** | 2 | 5 | 4* | 4* | 5* | 5 | 3 | **43** |
| **B58 (Supra + BMW)** | 5 | 4 | 4 | 2 | 3 | 2 | 4 | **39** |
| AMG M177/M178 | 2 | 5 | 4 | 2 | 1 | 3 | 3 | 33 |
| Nissan R35 | 2 | 4 | 5 | 2 | 1 | 3 | 3 | 33 |
| VW/Audi EA888 | 4 | 2 | 3 | 2 | 5 | 1 | 3 | 31 |

\* Assumed, not researched. Marcus's doc has no 2.5T section. These are the cells §1.1 check 2 verifies.

Notes on the scores I set where the two researchers differed:
- **S58 seed = 3.** The SpoolStreet record book exists but nobody has inspected it (403 on fetch), and tuners could seed customer cars (Marcus §6). That's better than "threads only" and worse than a list with a known maintainer.
- **B58 verification = 2.** The B58 brings mixed metrics (100-200 km/h is common on SupraMKV t-5209), a dozen bodies with different weights (Dani §2.2 watch-out), Gen1/Gen2 and 2-port/6-port fitment (Marcus §4.2), and EcuTek-analyser evidence that isn't Draggy.
- **EA888 verification = 1.** Its times culture is quarter-mile and 0-60 (Dani §2.3; APR's own stock Mk7 R 60-130 is 18.4 s). A board there needs a new primary metric and timeslip evidence (`eng/notes.md` §7).

**Ordering rule:** the S58 and the 2.5T are within 2 points of each other, a tie given the judgement in the scores. I break the tie on **risk and cost of being wrong**, because the second board is also the first test of the multi-platform build (§4). A defect in that build lands on a small, friendly audience in the forum where we're already known, not on Bimmerpost on our first visit. The S58 is still the bigger prize, and it gets the slot right after.

### 2.2 Where Marcus and Dani disagree, and where I land

| Topic | Marcus | Dani | My call | Why |
|---|---|---|---|---|
| **RS3/TTRS** | Not assessed (not on Darrell's list) | #1 (12/12) | **#2, conditional (§1.1)** | It gives the cheapest proof of the playbook and the code. The premise needs one correction, though. **It is not the same drivetrain as the 4.0T.** The 4.0T is longitudinal ZF8 + Torsen quattro, the basis for the "10% + 30 hp" loss in P1-10. The RS3/TTRS is transverse, with a DSG and Haldex-type AWD (Marcus to confirm). The *method* carries over (loss form, calibration script, trap-band logic), but the *constants* don't. The 2.5T needs its own stock anchors, its own fitted b, its own trap offset, and ideally one crank/wheel dyno pair. |
| **AMG 63** | Cut: the C63 is now a 4-cyl PHEV, the V8 base is shrinking, no catalog overlap | #2 (12/12): MBWorld's "Official C63 60-130 List" | **Watch list (#5)** | The official list is in the **W204** forum (t-595469), which makes it a **naturally aspirated M156** list, not M177/M178. Under the engine-family rule (Marcus §2 finding 1, which both accept), it would seed a different board from the one Dani scored. Add zero vendor overlap and an unknown moderator stance on Dragy posts (t-844707), and it drops. Revisit if the §8 check finds an active M177/M178 times thread and a friendly moderator ruling. Dani's audience-fit point stands: these are the same buyers as RS6/RS7 owners. |
| **S58** | #1 | #3 ("do it once the board has a track record") | **#3** | They agree it's the main bet. The difference is only sequencing, and Dani's reason (Bimmerpost sponsor rules, mods who don't know us yet) is a real cost. |
| **B58** | #2 | #4 | **#4, straight after the S58** | Marcus is right that S58 → B58 is cheap because the tools, turbos and log formats are shared. Dani is right that it needs product work first (km/h, per-body weight). |
| **EA888** | #3: 10 shared catalog brands | #11: wrong metric | **Not on a 60-130 board** (L-16) | Vendor overlap doesn't produce people who log 60-130. The 2.5T gives most of what Marcus wanted from EA888 (the VAG world, the same APR/Unitronic/034/IE relationships) and keeps our metric. |

Smaller corrections for the researchers:
- Marcus §4.1 says the S58 needs "DCT vs ZF8" filters. To my knowledge the G8x cars are 6MT or ZF8, and the DCT was F8x/S55. Marcus to confirm. Either way it's a transmission filter.
- Neither researcher has checked US population data for the 2.5T. Marcus to source it or name a proxy (§1.1 check 2).

---

## 3. Prerequisite: strictly after the v1 4.0T launch

**G0 = all six "v1 done for launch" checks in `BACKLOG.md` pass.** Before G0 the team does no platform work at all: no research, no refactor, no outreach. The one exception is Darrell's 30-minute read-only browser check (§8). It's his time, not the team's, and the forum data ages.

**G1, the traction gate.** It opens platform work and uses the Day-60 targets from `growth/social-growth-plan.md` §6 and the health metrics in `growth/funnel.md` §6. All must hold for 2 consecutive weeks in PostHog:

| Signal | Threshold | Source |
|---|---|---|
| Verified 4.0T runs, cumulative | ≥ 40 | social plan §6, Day 60 |
| 4.0T owners with a saved vehicle | ≥ 100 | social plan §6, Day 60 ("the first 100") |
| Board drivers who logged a run | ≥ 10 of ~17 | social plan §6, Day 60 |
| Signups logging a 2nd run within 28 days | ≥ 25% | social plan §6, Day 60 |
| `run_held` / (`run_verified` + `run_held`) | < 20% | funnel §6 |
| `edited_after_ocr` rate | < 15% | funnel §6 |
| `projection_compared.in_range` | 30–75% | P1-10 spec §Metric |
| Open integrity bugs (`qa/bugs.md`, P0/P1) | 0, and none opened in the last 30 days | Sofia |
| **D3-B shipped** (verified user runs rank) | yes | `DECISIONS.md` D3, `eng/notes.md` §1 (6–7 days) |

**Why D3-B is a hard gate.** Under the launch fallback (D3-A) only curated sheet rows rank. No new platform has a sheet (Marcus §2 finding 3), so a new board launched under D3-A would show zero ranked rows. User runs have to be able to rank first.

Darrell can override G1 (as in social plan §4, "or Darrell overrides"), but the override should be written down in `DECISIONS.md`.

---

## 4. Architecture asks for Jun: platform as data, not code

### 4.1 What is 4.0T-specific today (evidence)

| Thing | Where | What's hardcoded |
|---|---|---|
| Board rows | `LEADERBOARD`, `App.jsx:157`; Supabase `leaderboard` read at `App.jsx:5373` | One board. `board` ∈ `overall`/`stock-low`/`stock-high`. No platform column. |
| Models | `MODELS`, `App.jsx:188` | Ids like `s6`/`rs7`, stock hp/torque/t060/t60130/et. No engine-family key, drivetrain, weight or trap. |
| Block normalisation | `NON_RS_4OT`, `NORMALIZED_4OT_BASE = 450`, `App.jsx:804-805`, used at `1804`, `4348`, `5343`, `5425-5426` | 4.0T compression logic in the core hp math |
| Catalog | `SLOTS`, `App.jsx:810+` | Variant `hp`/`torque` keyed by model id, plus 4.0T copy (oil 9.2 qt, `tgk_4in`). Slot ids (`ecu_s1`, `turbo_upgrade`, `port_inj`) are generic. |
| Ceilings and scale | `CEILINGS`, `App.jsx:1849`; `HP_SCALE_TOP = 1400`, `1841`; goal presets `4263-4267` | 750/850/1040 crank are 4.0T community numbers |
| Stage inference | `inferStage`, `App.jsx:593` | `REC_HYBRID_TURBOS` / `REC_BIG_SINGLE_TURBOS` are 4.0T turbo lists |
| Board classes | `lbClassOf`, `App.jsx:4900` | Regex over 4.0T turbo names (`k04`, `is38`, `ts\d`, `xr`…) |
| Stage per slot | `lib/stages.js` `SLOT_STAGE` | Mostly generic. Some platforms will want overrides. |
| Plausibility | `lib/integrity.js` | The logic is pure and generic. `trapOffset` uses whatever rows it gets, so **pooling two platforms would corrupt both offsets**. The `TRAP_TABLE` (`App.jsx:213`) is one Dragy Talk curve, and its own comment (`App.jsx:210`) anticipates per-vehicle tables. |
| Drivetrain loss | `lib/units.js` (P1-10 makes it 10% + 30 hp), copy at `App.jsx:3685` "4.0T AWD" | One constant for the whole app |
| Time model | P1-10 `timeModel.calibration.json` | One `{b, σ, C}` |
| Metric | `judgeTime` → `noTime` without a 60-130 time; the verification spec requires `run_type = 60-130` | 60-130 mph only |
| Community seed | `MOD_PATH` / `RECOMMENDED_BY_SLOT`, the "LIVE-DATA SEAM" at `App.jsx:341-419` | "share of the 63 logged builds" is 4.0T data |
| Tables keyed by slot or variant | `admin_picks` upsert `onConflict: slot_id` (`App.jsx:5302`); `part_likes` by `variant_id` | Collide once two catalogs share slot ids |
| String "4.0T" | 71 occurrences in `App.jsx` | Copy, notes, labels |

### 4.2 The ask: a platform registry
One folder per engine family, e.g. `src/platforms/<id>/`. It holds pure JSON plus at most one small classifier module, and it's the only place platform facts live. **The 4.0T becomes registry entry #1 with zero behaviour change before any second platform is added.**

| Registry field | Replaces | Notes |
|---|---|---|
| `id`, `slug`, `label`, `status` (`live` \| `beta` \| `hidden`) | hardcoded single board | `beta` = reachable by URL, not in the picker, with a "Beta board: few runs" banner |
| `models[]`: id, label, chassis, drivetrain (`awd`/`rwd`), trans, stock hp/torque/t60130/et/trap, **weight**, sources | `MODELS` | Weight is needed for the B58 (Dani §2.2). Sources follow the P1-11 standard (≥2 per anchor). |
| `normalisation` (optional) | `NON_RS_4OT`, `NORMALIZED_4OT_BASE` | The 4.0T keeps its rule as data |
| `catalog` (slots + variants, hp keyed by model id) | `SLOTS` | **Variant ids globally unique** (`part_likes`) |
| `stageOverrides` | `SLOT_STAGE` | Shared slot vocabulary, per-platform exceptions only |
| `ceilings`, `hpScaleTop`, `goalPresets` | `CEILINGS`, `HP_SCALE_TOP`, `4263-4267` | |
| `turboClasses` (hybrid / big lists, class rules) | `REC_*_TURBOS`, `lbClassOf` | e.g. S58: stock / upgraded stock-frame (Pure 2/2+) / big twin or single |
| `boardClasses[]` + filters (fuel, drivetrain, trans, chassis, gen, port count) | `board` field values | B58 uses chassis as a **filter**, not a board split (Marcus §4.2) |
| `metric`: `primary` (`60-130mph` \| `100-200kmh` \| `quarter`), `secondary[]` | 60-130-only logic | 100-200 km/h (62–124 mph) **is not convertible** to 60-130. It's a separate metric, never merged into the 60-130 board. |
| `loss`: `{pct, fixedHp, label, basis}` (per drivetrain if a board mixes AWD and RWD) | `units.js` single constant | P1-10's form, per-platform constants |
| `timeModel` calibration file per platform | single `timeModel.calibration.json` | P1-10's `npm run calibrate` takes a platform id. A new platform runs on stated fallback constants, always shown "wide", until the n ≥ 5 gate passes. |
| `trapTable` ref + `trapOffset` computed **per board** | one `TRAP_TABLE`, pooled offset | `MIN_CALIBRATION_SAMPLE` and `TRAP_TOLERANCE_S` stay global unless Sofia's tests say otherwise |
| `evidence`: `draggy: true`, `datalogParsers[]` | implicit | S58/B58 can launch Draggy-only (Marcus §2 finding 2) |
| `seed`: source, permission ref, attribution text | `App.jsx:136-137` comment + D4 | No seed rows without a recorded permission |
| `communityStats` (optional) | `MOD_PATH` seed | Absent on new platforms: hide "% run" and "share of N builds" until N ≥ 20 (***my threshold***) |

**Recommendation: keep the registry in the repo as JSON, not in Supabase.** Every change is reviewable in a PR, `node --test` can check it (the P1-10 test file is the place), and nobody needs a new admin surface or RLS policy. Board *rows* stay in Supabase with a `platform` column.

**Data changes in Supabase (Darrell runs them, Jun writes them):** a `platform` column on `leaderboard`, `runs` (or inside P0-04's `car_snapshot`), `builds` and `profiles`, backfilled to `40t`. `admin_picks` gets a unique key on `(platform, slot_id)`.

**Analytics:** a `platform` super-property on every event, plus `platform` on `vehicle_setup_saved`, `run_logged`, `run_verified`, `run_held` and `projection_compared`. Every funnel in `funnel.md` §7 gets broken down by platform.

### 4.3 Routing and URLs
- **`theproof.build/<slug>`** opens that platform's board and parts. Proposed slugs are engine codes: `/40t`, `/25t`, `/s58`, `/b58`. They are short, match "board by engine family", and avoid trademarked model names in the path (Marcus §7.2). The final slugs are Darrell's call (PX-5), with Theo checking the copy.
- `/` keeps landing on the 4.0T until platform 2 is public. After that it shows a platform picker, and a signed-in user's saved car picks their platform.
- `/@handle` (P0-02) is unchanged. The `@` prefix means handles and slugs can't collide. Platform slugs still go on the reserved-handle list as a cheap guard.
- P0-02's catch-all rewrite (`/((?!api/).*) → /index.html`, `eng/notes.md` §2) already serves these paths, so the client only needs to parse them.
- Per-platform OG previews need L-01 (SPA). Until then every platform shares the site OG.

### 4.4 Estimate: none exists yet, so these are the questions for Jun
`eng/notes.md` has no platform estimate. I won't guess days. Jun, please size these in `eng/notes.md` when G1 is near:
1. **The registry refactor alone** (4.0T as entry #1, zero behaviour change, the §6 AC), separate from adding any platform.
2. **Per-platform add cost once the registry exists.** For the 2.5T that should be mostly data entry plus calibration. For the S58, plus class rules and drivetrain filters. For the B58, plus km/h and per-body weight.
3. Does P1-10's move of `LEADERBOARD`/`MODELS`/`TRAP_TABLE` into `src/lib/boardData.js` make the refactor cheaper? **This is not an ask to change P1-10.** Only avoid new module-level 4.0T assumptions in it, e.g. pass the calibration into `likelyTimes` rather than importing one global.
4. Variant and slot id collisions: what is the migration for `admin_picks` (`onConflict: slot_id`) and for saved `builds.installed_map`?
5. `lib/datalog.js`: which formats does it read today, and what is the cost per added tool (bootmod3, MHD, JB4 CSV)? Can it run server-side within Vercel's 4.5 MB body limit (`eng/notes.md` §1)?
6. Does the ¼-mile board you sized (`eng/notes.md` §7: 1.5–2 days plus a spec) generalise to "metric per platform", or is each metric its own build?
7. km/h `unit` in the OCR response (`eng/notes.md` Q5): did it land in P0-01? The B58 needs it.
8. The bundle is 937 KB (L-02). Do per-platform catalogs force code-splitting before platform 3?

---

## 5. Per-platform launch kit
No board goes to private beta until every row below is ticked, and each artefact is in `outputs/team/` with its source.

| # | Item | Owner | Done when (tester-checkable) |
|---|---|---|---|
| K1 | **Seed data, with permission only** | Marcus drafts the ask, Darrell sends (PX-4) | A written yes from the list owner or tuner, recorded the way D4 is, with an attribution line and a "remove my name" route. Or a recorded decision to launch empty-plus-claims. **No scraping, no republishing without permission** (Marcus §7.1). |
| K2 | **Catalog research** | Marcus | `bizdev/catalog-<id>.md`: slots, variants, prices and fitment (gen, port count, chassis) with sources, in the shape of `outputs/parts-catalog.json`. Every vendor link passes the `vendor-link-qa.md` bar. |
| K3 | **Stock anchors + calibration data** for the WHP/time model (P1-10 method) | Marcus (sources) · Jun (fit) | Per model: stock 60-130, ET and trap with ≥2 sources each (P1-11 standard). ≥5 board rows with 60-130 + trap for `npm run calibrate` (its n ≥ 5 gate), or a recorded "fallback constants, always wide" state. Ideally one crank/wheel dyno pair per drivetrain (P1-10 U2). Fitted b inside [0.75, 1.25]. |
| K4 | **Plausibility bands** | Sofia | `qa/integrity-<id>.md`: the trap reference curve checked against the seed rows, the per-board offset computed from ≥4 trap rows (`MIN_CALIBRATION_SAMPLE`), held rate on the seed set < 20%, and no likely-time endpoint held (the P1-10 integrity AC rerun for this platform). Adversarial cases include a km/h screen, the wrong metric, and a run from another platform. |
| K5 | **Board classes and filters** | Priya (spec) · Theo (labels) | Class rules written as data, every seed row classifies, and no class has fewer than 3 rows at beta (or it's merged or hidden). |
| K6 | **Verification path** | Jun | Draggy OCR works on that platform's screens (a P1-05-style set of ≥15 screenshots, ≥95% on time/mph). Datalog parser only if the kit says so. Otherwise datalogs show as `datalog_unverified`. |
| K7 | **Community seeding plan** | Dani | `growth/seed-<id>.md`: maintainer, beta invite list (consent per social plan §5), the threads we'll post in, each forum's promo/sponsor rule quoted from the rules page, disclosure copy. Darrell publishes (D-S3). |
| K8 | **Legal and naming** | Marcus flags · counsel (PX-6) | Board name is nominative ("BMW S58 board", never "Official M3 board"), no logos. Shop record claims show as `▲ CLAIM` (Marcus §7.4). The emissions-parts policy is settled before the first non-4.0T board (Marcus §7.3). |
| K9 | **Registry entry** | Jun | `src/platforms/<id>/` passes the registry tests, and `status: beta` renders with its banner. |

**Platform-specific extras:**
- **2.5T:** its own loss constants and b (§2.2). Check whether the 8V and 8Y need separate anchors.
- **S58:** drivetrain (xDrive/RWD) and transmission filters. A Bimmerpost sponsor-rule answer before any post. SpoolStreet as the seed conversation.
- **B58:** km/h `unit` live in OCR (Jun Q7). 100-200 km/h stored as its own metric (unranked unless the board's primary metric is km/h). Per-body weight. Gen and port fitment in the catalog. Chassis filter.

---

## 6. Behaviour, edge cases and acceptance criteria (the refactor + first new board)

**User:** an owner of a supported platform, plus the 4.0T owner who must see nothing change.

**Behaviour:** vehicle setup lists the models of every `live` platform, grouped by engine family. The chosen model sets the platform for Garage, Parts, likely times and the board. Each platform has its own board, classes, offset and calibration. There is no cross-platform board in this plan (board credibility is per platform).

**Edge cases:**
1. **Engine swaps** (the 4.0T board already has B8 S5 and A5 rows). The board is by engine, so a swapped car joins its engine's board, and its chassis is free text or "other". The likely-time model shows "wide" because there's no model anchor (P1-10 "Not in this item").
2. **A run logged before a car change.** The run keeps the platform in its `car_snapshot` (P0-04), never the current car.
3. **The wrong metric for the board** (100-200 km/h on a 60-130 board, or a ¼-mile-only run). Shown with its metric, unranked, never held. This mirrors `noTime`.
4. **km/h Draggy screen** on a mph board. Converted only if the OCR returns `unit` (Jun Q7). Otherwise the run is a claim with a "check units" note.
5. **A platform in `beta` with an empty board.** "No verified runs yet. Yours could be the first," and never a fake or placeholder row.
6. **Fewer than 5 calibration rows.** Fallback constants, the range always "wide", and the ET/trap estimate hidden (P1-10 decision 5).
7. **Two cars on different platforms.** Out of scope: one car per profile, as today. Multi-car garage is Later.
8. **Old rows with no `platform`.** Read as `40t`.

**Acceptance criteria (refactor, before any platform 2 data is added):**
- [ ] With the registry holding only `40t`, Sofia's `qa/launch-checklist.md` passes in full at 375px and desktop, and the stock whp table, likely-times table and board order are byte-identical to before (P1-10 tables).
- [ ] `grep -n "NON_RS_4OT\|NORMALIZED_4OT_BASE\|const CEILINGS\|const MODELS\|const LEADERBOARD" src/App.jsx` returns nothing. Those facts live under `src/platforms/40t/`.
- [ ] A test-only fixture platform (1 model, 3 slots, 6 board rows) renders Garage, Parts and the board with no code edits outside `src/platforms/` and the test.
- [ ] With two platforms loaded, each board's `trapOffset` is computed only from its own rows, and a run from platform B is never judged with A's offset or calibration (unit test).
- [ ] Variant ids are unique across every catalog (unit test), and existing `part_likes` and saved builds still resolve.
- [ ] `/40t` and `/` both open the 4.0T board. `/xyz` shows the neutral not-found state. `/@handle` is unaffected.
- [ ] Every PostHog event carries `platform`. No PII is added (`funnel.md` §3 rules).
- [ ] The migration backfills `platform = '40t'` on every existing row, and rows written before the migration still read.

**Platform 2 public-beta exit (G3):** ≥10 verified runs on that board, held rate < 20%, `projection_compared.in_range` between 30% and 75% (or "wide" on every projection, stated), zero open integrity bugs for that platform, and the K1 permission on file.

## Metric
- **Leading signal (post-G0, before any build):** `platform_requested {family}` (enum of engine families, no free text, no PII), fired from a "My car isn't listed" option in vehicle setup (L-17). It's real demand from our own visitors, which neither research doc had. At G1 it can re-rank §1.
- **Per-board health:** `run_verified {platform}` per week. Platform 2 counts as a success when it reaches the 4.0T's Day-30 beta numbers (social plan §6: 10 verified runs, ≥8 drivers or owners logging) within 30 days of its beta.
- **Guardrail:** 4.0T verified runs per week must not drop by more than 20% in the 4 weeks after any platform launches. If they do, pause the next platform.

---

## 7. Phased timeline (gates, not dates)

| Phase | Gate to enter | Work | Exit |
|---|---|---|---|
| **0. Launch** | — | v1 4.0T only. No platform work. (Darrell's optional 30-min browser check, §8.) | G0: all six v1 checks pass |
| **1. Listen** | G0 | `platform_requested` (L-17). Jun sizes §4.4. Marcus does 2.5T desk research (§1.1 check 2). Dani folds in Darrell's §8 results and re-scores. | G1 (§3) met + PX-1 confirmed |
| **2. Refactor** | G1 | Registry refactor with the 4.0T as entry #1 (L-12), the platform column migration and routing (L-14), per-board calibration/offset (L-13) | §6 refactor AC pass, with 2 weeks in prod and no 4.0T regression |
| **3. Platform 2 private beta** (2.5T, or S58 if §1.1 fails) | Refactor exit + K1–K9 ticked + PX-4 for that seed | Invite the list's drivers (D1-A playbook). Fix what they find. | G3 (§6) |
| **4. Platform 2 public** | G3 + Darrell go | Founder post in the platform's threads, with permission | 30 days public, guardrail metric held |
| **5. S58** | Phase 4 exit + kit + PX-7 if partner asks are needed | Same as phases 3–4 | Same G3-style exit |
| **6. B58** | S58 public + km/h OCR live + per-body weight in the registry | Same | Same |
| **Later** | `platform_requested` data + L-16 (metric per platform) | AMG, R35, 992 Turbo; EA888 only with a ¼-mile board | — |

---

## 8. Human research gaps (the checklist a person has to do)
Forums returned 403 to every automated fetch (Dani §0), so these need a logged-out browser. It's read-only: no accounts, no joining, no posting.

**Darrell, about 30 minutes (Dani §4, extended):**
1. **Audizine "60-130 Database" (t-946867): row count, last-post date, whether the OP is still active.** This decides §1.1.
2. For Audizine (RS3/TTRS section), Bimmerpost G80/G87, SupraMKV and MBWorld W213/W205: the index stats (members, posts, online now) and the "new posts in 24 h" count.
3. The rules pages: self-promotion and sponsor requirements, and whether street- or roll-racing talk is allowed. MBWorld t-844707 ("Can we share Dragy numbers mod?").
4. Last-post date and reply count of each times thread Dani names (§2.1, §2.2, §2.4, §2.8).
5. The top 2–3 Facebook groups per platform: member count and posts per day from the About panel.
6. The SpoolStreet record book: categories, entry counts, how entries are verified.

**Desk research (after G0):**
- Marcus: the 2.5T section (ladder, vendors, US population), whether our 4.0T catalog brands sell S58 parts (Marcus §4.1 follow-up), whether the "SPECD" vendor app exists (Marcus §3), and the S58 transmission question (§2.2).
- Dani: re-score her §3 with the browser results, and add the full Rennlist/992 row she flagged.
- Not available without spending money: US model-level registration counts (PX-3).

---

## 9. Decisions for Darrell (none needed before G0)
These go into `DECISIONS.md` as D-numbers when phase 1 opens. I'm parking them here so nobody mistakes them for launch blockers.

| # | Decision | Options | My recommendation |
|---|---|---|---|
| **PX-1** | Platform order | A. 2.5T → S58 → B58 (conditional, §1.1) · B. S58 → B58 → 2.5T (Marcus) · C. 2.5T → AMG → S58 (Dani) | **A.** It's the cheapest safe test of the build and the playbook, followed by the big prize and its cheap sibling. |
| **PX-2** | Traction gate G1 | A. The thresholds in §3 · B. Looser (Day-30 numbers) · C. Darrell's own | **A.** A second board before the first is credible splits a two-person-scale effort. |
| **PX-3** | Buy US registration data (S&P Global Mobility / Experian) | A. Not now · B. Before phase 5 (S58 vs B58 sizing) · C. Never | **A, agreeing with Marcus.** No purchase changes the order. The S58 and B58 run back to back either way, and `platform_requested` is free demand data. Revisit only if a partner deal hinges on a population number. |
| **PX-4** | Seed outreach per platform (the Audizine OP, SpoolStreet, tuners) | A. Permission-only asks, Marcus drafts, Darrell sends · B. Launch empty-plus-claims, no asks · C. Use public lists with attribution but no ask | **A.** C repeats the risk D4 exists to avoid (Marcus §7.1). |
| **PX-5** | URL scheme and board names (public) | A. Engine-code slugs `/40t` `/25t` `/s58` `/b58`, board names "Audi 2.5T board", "BMW S58 board" · B. Model slugs `/rs3`, `/m3` · C. Subdomains | **A.** It matches board-by-engine and keeps trademarked model names out of paths. Theo checks the copy. |
| **PX-6** | Counsel review of the emissions-parts recommendation policy before the first non-4.0T board | A. Get it (likely paid) · B. Ship platform 2 under the 4.0T policy as-is | **A.** Catless downpipes and "off-road only" JB4s are the norm on every candidate (Marcus §7.3). That's a larger version of `legal/terms.md` reviewer note 2. |
| **PX-7** | Partner asks to tool makers and Dragy (log-export docs, data, co-marketing) | A. Only when a platform's kit needs a parser (S58 at the earliest) · B. Start at G1 · C. None | **A.** Dragy is the main competitor on every platform (Marcus §3), so the first conversation should come from a position of two working boards. |

---

## Not in this plan
A cross-platform "all cars" board · multi-car garages · ¼-mile or 0-60 primary boards (L-16) · tool-specific datalog parsers before the S58 (L-18) · per-platform OG images (L-01) · revenue or affiliate per platform (D5 = A stands).
