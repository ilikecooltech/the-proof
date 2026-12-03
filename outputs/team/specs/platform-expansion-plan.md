# Plan: platforms beyond the Audi 4.0T (L-05)

Owner: Priya · Builder: Jun · Tester: Sofia · Research: Marcus (market, catalog), Dani (community) · Copy: Theo · Status: **Plan, not started. Nothing here starts before the v1 4.0T launch (gate G0)**, except the desk research and design Darrell approved early (Marcus's catalogs, Theo's multi-platform spec).
Darrell's ask (2026-11-29): "start a plan to add other platforms. Research the current platforms with lots of active people modding and large user base, for example BMW M series." Follow-up (2026-11-30): "Go with S58 second" (PX-1), then "update the S58 plan".
**Revision 2026-11-30 (Priya):** the whole plan now assumes **S58 → B58 → 2.5T**. Changed: §1, §2 (re-scored, new §2.3 S58 rulings), §4.2/§4.4 (small), §5 extras and S58 kit status, §7 phases and risks, §8, §9.
**Revision 2026-11-30 (Priya, later):** registry rulings D-1..D-4 on Jun's `eng/platform-sizing.md` (new §4.5); mixed-drivetrain integrity AC and cases A1–A10 in §2.3, gating phase 3; stored id is `audi-40t` throughout §4.2/§6.
Inputs: `bizdev/platform-expansion-research.md` (Marcus), **`bizdev/catalog-s58.md`, `bizdev/catalog-25t.md`** (Marcus, 2026-11-30), `growth/platform-community-research.md` incl. **§6 browser results** (Dani), **`ux/multi-platform-design.md`** (Theo, referenced, not edited), `growth/funnel.md`, `growth/social-growth-plan.md` §4/§6, `eng/notes.md`, `specs/whp-and-likely-times-model.md` (P1-10, referenced only), and the code at `e402fda` plus the working tree.

---

## 1. The answer

> **Decided 2026-11-30 (Darrell, PX-1, `DECISIONS.md`): "Go with S58 second."** Order after the 4.0T: **BMW S58 → B58 → Audi 2.5T.** The §1.1 seed check failed (Dani §6: the Audizine Database's last post was Jan 2023, the starter is unreachable, the sheet has 1 row); the parts check passed (Marcus, `bizdev/catalog-25t.md`). Everything below assumes this order.

**Order for platforms 2–4:**

| # | Board (engine family) | Chassis on that board | Why it's in this slot |
|---|---|---|---|
| 2 | **BMW S58** | G80 M3, G82/G83 M4, G87 M2, F97 X3 M, F98 X4 M | Top score on the re-score (44, §2.1). The big prize: the cleanest ladder of the large platforms (`catalog-s58.md` §2), 60-130 is its native currency, and today's "records" are unverified shop claims. The community is busy right now (Bimmerpost G80 tuning forum: 3,500 threads, 72,543 posts, last post on the day Dani checked), and SpoolStreet t-7745 already posts in our exact format (parts list + Dragy 60-130 + datalog). Its costs over the 2.5T: drivetrain and transmission filters, the turbo-class ruling (§2.3), thin stock anchors, and the first new board landing on an audience that doesn't know us (mitigations in §7.1). |
| 3 | **B58** | GR Supra A90/A91, M240i, M340i, M440i, X3/X4 M40i, Z4 M40i… | The largest installed base. It shares tools (bootmod3, MHD, JB4), turbos, vendors and forums (SpoolStreet, Bimmerpost) with the S58, so it runs **straight after** it. It needs km/h OCR and per-body weight first. |
| 4 | **Audi 2.5T** | RS3 8V/8Y, TT RS 8S | **Kept in the order, not moved to the watch list.** Darrell named it; K2 is already drafted (`catalog-25t.md`, 10 shared brands); it's our forum and our metric; and once the registry exists it's mostly data entry. But it has no seed and a small market, so it scores lowest of the three (36). It enters phase 6 only through a §1.1 trigger or a recorded decision to launch it empty. **If neither has happened by the B58 public exit, it drops to the watch list.** |

**Watch list:** AMG M177/M178 (Dani #2, Marcus cut; see §2.2), Nissan R35 (best ladder, small and ended), Porsche 992 Turbo/S (strong 60-130 demand, small population), Kia/Genesis 3.3TT (cheap test of the playbook, small).
**Not on a 60-130 board:** EA888 (Golf R/GTI/S3), Coyote, Hellcat, WRX. Each would need a quarter-mile or 0-60 primary metric. That makes it a product change (L-16), not just a new platform.

**History (2026-11-29, superseded).** I originally recommended 2.5T → S58 → B58: the 2.5T was the cheapest, lowest-risk place to prove the multi-platform build, on two conditions (a live Audizine "60-130 Database" with a reachable maintainer, and Marcus confirming ladder, vendors and population). The parts condition passed; the seed condition failed. The risk argument behind it (don't debut a new build on a big, unfamiliar forum) still holds, so it now lives in §7.1 as S58 mitigations rather than as an ordering rule.

### 1.1 What would bring the 2.5T back (ahead of the B58)
The S58 decision stands either way. The 2.5T can move up to #3 if **either** of these happens:
1. **"Audizine's Official 60-130 and Standing Mile List"** (surfaced by Google, not opened yet, Dani §6) passes the bar the Database failed: **≥15 RS3/TT RS rows with a 60-130 time, a post within the last 12 months, and a maintainer we can reach.** This is item 5 in Darrell's §8 check (about 2 minutes). If it passes, the 2.5T's Seed score goes 1 → 4 and it re-scores **42 vs the B58's 39** (still under the S58's 44).
2. **Demand:** at G1, `platform_requested` shows at least as many 2.5T requests as B58 requests. That needs the 2.5T and the B58 in Theo's `requestable[]` enum until each goes `beta` (§4.2).

If either fires, I take it to Darrell as a **PX-1 amendment** (2.5T third, B58 fourth), not an automatic swap. Part of the case is that the 2.5T needs neither km/h OCR nor per-body weight, so it could ship while the B58 prerequisites are built.
What does **not** bring it back: the parts check (already passed) or vendor goodwill. Without a seed it would launch empty on a small market.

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

**Re-scored 2026-11-30** with Marcus's catalogs and Dani's §6 browser results. Changed cells in bold with the old value; the 29 Nov total is in the last column.

| Platform | Mkt | 60-130 | Ladder | Seed | Vendor | Verif. | Gap | **Weighted /55** | 29 Nov |
|---|---|---|---|---|---|---|---|---|---|
| **BMW S58** | 4 | 5 | 5 | 3 | **2** (was 3) | 3 | 5 | **44** | 45 |
| **B58 (Supra + BMW)** | 5 | 4 | 4 | 2 | 3 | 2 | 4 | **39** | 39 |
| **Audi 2.5T (RS3/TTRS)** | 2 | 5 | 4 | **1** (was 4*) | 5 | **4** (was 5) | 3 | **36** | 43 |
| AMG M177/M178 | 2 | 5 | 4 | 2 | 1 | 3 | 3 | 33 | 33 |
| Nissan R35 | 2 | 4 | 5 | 2 | 1 | 3 | 3 | 33 | 33 |
| VW/Audi EA888 | 4 | 2 | 3 | 2 | 5 | 1 | 3 | 31 | 31 |

\* Assumed on 29 Nov, before Marcus's 2.5T research and Dani's §6 check.

**What changed and why:**

| Cell | Old → new | Evidence |
|---|---|---|
| S58 Vendor | 3 → **2** | 6 of our 4.0T brands sell S58 parts (AWE, Eventuri, Wagner, Milltek, Akrapovič, ARM), 9 counting ECS and Garrett/Turbosmart as kit components (`catalog-s58.md` §0). **None of the ladder-defining 4.0T brands** (APR, COBB, Unitronic, 034, IE, SRM) has an S58 product: the overlap is intake and exhaust only. The S58's tune, turbo and fuel relationships (bootmod3, MHD, Burger, Pure, Turner, PRW) are all new. Marcus reads this as supporting a 3; I score the relationships that matter for the board, not the brand count. |
| 2.5T Seed | 4* → **1** | Dani §6: Database last post Jan 2023, starter last active Dec 2022, linked sheet has 1 row. No other list confirmed (the "Official" list is unopened, §1.1). |
| 2.5T Verif. | 5 → **4** | Three AWD systems inside one family: Haldex-type on the 8V/8S, the RS Torque Splitter on the 8Y (Haldex removed), and the 4.0T's Torsen is irrelevant to both (`catalog-25t.md` §0d). 8V and 8Y need separate anchors (§0e), and stock 8Y dynos reportedly read 400–417 whp against a 401 hp rating, so our loss form doesn't transfer (§1 note). Still Draggy, mph, DCT only. |
| 2.5T Ladder, Vendor, Mkt | 4*, 5*, 2 → **confirmed** | Ladder passes with corrections (factory MPI; vendor "Stage 3" names mean different hardware). 10 shared brands ≥ 6. Population: low thousands per model year at most (forum proxies: 1,706 TT RS 8S imports 2018–22; 1,066 MY2018 RS3 sedans), so Market stays 2. |

Notes on the scores I set where the researchers differed, or that I held on purpose:
- **S58 Seed = 3, held but on notice.** SpoolStreet t-7745 is in our exact format, about 63 posts, but its last page is **Sep 2024**: over 12 months old, the same staleness that failed the Audizine Database. The separate SpoolStreet Record Book (announced Oct 2021) is unopened, and no Bimmerpost "official" 60-130 thread has been found. What keeps it at 3: rows in that thread are real runs with parts and screenshots (not a 1-row sheet), and tuners could seed customer cars (Marcus 29 Nov §6). **If the Record Book is also dormant with no reachable admin, Seed drops to 2 and the S58 scores 42: still first.**
- **S58 Verification = 3, held at the low end.** Simpler than I assumed in two ways: Draggy in mph, and **no DCT on any S58** (§2.3). Harder in two: every chassis except the X3 M/X4 M has both RWD and xDrive (or will, with the 2027 M2 xDrive), and weights run from about 3,800 lb (M2) to about 4,500 lb (X3 M/X4 M). Still strictly easier than the B58 (no km/h, no gen/port fitment).
- **S58 Market = 4, Ladder = 5, held.** Marcus flags a conflict on the 2025 "~71,500 M cars vs M3s" figure (`catalog-s58.md` §1); it doesn't move the score. The ladder is confirmed: Stage 1 → Stage 2 (downpipes) → E-blend → port injection → turbo, same structure as the 4.0T. The "stock-location isn't small" problem is solved by the class ruling in §2.3.
- **B58 verification = 2.** The B58 brings mixed metrics (100-200 km/h is common on SupraMKV t-5209), a dozen bodies with different weights (Dani §2.2 watch-out), Gen1/Gen2 and 2-port/6-port fitment (Marcus §4.2), and EcuTek-analyser evidence that isn't Draggy.
- **EA888 verification = 1.** Its times culture is quarter-mile and 0-60 (Dani §2.3; APR's own stock Mk7 R 60-130 is 18.4 s). A board there needs a new primary metric and timeslip evidence (`eng/notes.md` §7).

**Ordering rule (revised):** the S58 now leads the 2.5T by 8 points and the B58 by 5, so no tie-break is needed. The 29 Nov tie-break ("a build defect should land on a small, friendly audience, not on Bimmerpost on our first visit") hasn't gone away; it's now the top risk for the S58 and is mitigated in §7.1.

### 2.2 Where Marcus and Dani disagree, and where I land

| Topic | Marcus | Dani | My call | Why |
|---|---|---|---|---|
| **RS3/TTRS** | Not assessed on 29 Nov; `catalog-25t.md` (30 Nov) keeps it #2 if check 1 passes | #1 (12/12) on 29 Nov; §6 browser check fails it | **#4 (PX-1), return path in §1.1** | The seed failed, so the cheap-proof argument is gone. **It is not the same drivetrain as the 4.0T** (longitudinal ZF8 + Torsen, the basis for P1-10's "10% + 30 hp"). Marcus confirmed: transverse, 7-speed wet DCT, Haldex-type on the 8V/8S, and the **RS Torque Splitter on the 8Y** (Haldex removed). The *method* carries over (loss form, calibration script, trap-band logic); the *constants* don't. It needs its own anchors per 8V/8Y/8S, its own b, its own trap offset, and a crank/wheel pair per AWD system. |
| **AMG 63** | Cut: the C63 is now a 4-cyl PHEV, the V8 base is shrinking, no catalog overlap | #2 (12/12): MBWorld's "Official C63 60-130 List" | **Watch list (#5)** | The official list is in the **W204** forum (t-595469), which makes it a **naturally aspirated M156** list, not M177/M178. Under the engine-family rule (Marcus §2 finding 1, which both accept), it would seed a different board from the one Dani scored. Add zero vendor overlap and an unknown moderator stance on Dragy posts (t-844707), and it drops. Revisit if the §8 check finds an active M177/M178 times thread and a friendly moderator ruling. Dani's audience-fit point stands: these are the same buyers as RS6/RS7 owners. |
| **S58** | #1 | #3 ("do it once the board has a track record"); #2 after her §6 check | **#2 (PX-1)** | They agree it's the main bet. Dani's sequencing reason (Bimmerpost sponsor rules, mods who don't know us yet) is a real cost; it's now handled as mitigation (§7.1), and the "track record" is the 4.0T board at G1. |
| **B58** | #2 | #4 | **#3, straight after the S58** | Marcus is right that S58 → B58 is cheap because the tools, turbos and log formats are shared. Dani is right that it needs product work first (km/h, per-body weight). |
| **EA888** | #3: 10 shared catalog brands | #11: wrong metric | **Not on a 60-130 board** (L-16) | Vendor overlap doesn't produce people who log 60-130. The 2.5T gives most of what Marcus wanted from EA888 (the VAG world, the same APR/Unitronic/034/IE relationships) and keeps our metric. |

Smaller corrections, now closed:
- **S58 transmission: resolved.** No S58 car has a DCT (the DCT was the F8x/S55). G80/G82 base: 6MT only. Competition models: ZF 8-speed M Steptronic. G87 M2: 6MT or 8AT. X3 M/X4 M: 8AT. The filter is **`manual` / `auto`** (`catalog-s58.md` §0, §1).
- **2.5T population: proxy named** (forum-compiled, unofficial; see the 2.5T Mkt row above). A real count still needs PX-3 data or `platform_requested`.

### 2.3 S58 rulings (Marcus's facts folded in, `bizdev/catalog-s58.md`)

**Models, drivetrains and anchors.** One board, chassis as a filter. Stock anchors are **per model configuration**, never per board.

| Configuration (US) | Trans | Drive | Stock 60-130 today | Stock ET / trap today |
|---|---|---|---|---|
| M3 / M4 base (473 hp) | 6MT only | RWD | **none** | 12.1 ET; trap **conflicts** 117–121 ⚑ |
| M3 / M4 Competition RWD (503 hp) | 8AT | RWD | **none** | ≈11.4 @ ≈124, low confidence ⚑ |
| M3 / M4 Competition xDrive (503 hp; MY2025 LCI more, figure unsourced ⚑) | 8AT | xDrive (MY2022+) | ≈9.5, **one** magazine derivation, attribution unconfirmed ⚑ | 11.0 @ 124 (≥2 sources) |
| G87 M2 (453 hp; 473 hp from MY2025) | 6MT or 8AT | RWD through MY2026 | auto: 8.5–8.9, **one** owner Dragy on a 1% uphill; manual: **none** | auto 11.8 @ 121; manual 12.25 @ 118.5 (≥2 each) |
| G87 M2 M xDrive (MY2027, launched late summer 2026) | 8AT only | xDrive | **none** | none (0-60 3.6 only) |
| X3 M / X4 M Competition | 8AT | xDrive only | **none** | X3 M 11.6 @ 119 (≥2); X4 M = X3 M (assumption) |

**Filters (K5) for the S58 board:** `drivetrain` (rwd / xdrive), `trans` (manual / auto), `chassis` (M3, M4, M2, X3 M / X4 M), `fuel` (pump / E30–E50 / E85+; bootmod3 OTS maps go to E30/E50). Each shows only under Theo's rule (≥2 values with ≥3 ranked rows each, `ux/multi-platform-design.md` §5.1). **No separate weight-class filter**: the chassis filter already separates the SUVs, and weight lives on each model row for plausibility (§4.2 `weight`). Marcus's `engine_internals: stock | built` is a good idea but self-reported and unverifiable; **Later, for every board**, not part of the S58 kit.

**Turbo classes: ruling on Marcus's question.** **Classes are defined by a list of turbo models (SKUs) in the registry, not by turbo location, and never by vendor stage names or claimed hp.** Why: Pure1000 and Turner's "stock-location 1000+ hp" twins bolt into the factory location, and the capacity claims overlap (Turner lists Pure Stage 2+ as "900+ whp" and Pure1000 as "900+ whp"), so neither location nor claims can draw the line. A list can, and it's how the 4.0T already works (`REC_HYBRID_TURBOS` / `REC_BIG_SINGLE_TURBOS`).

| Class id | Label (Theo's hardware-not-Stage style) | Turbo models on the list at beta |
|---|---|---|
| `stock` | Stock turbos | Factory S58 twins |
| `upgraded` | Upgraded turbos | Pure Turbos Stage 2, Pure Turbos Stage 2+, CTS Turbo S58 Stage 2 |
| `big` | Big turbos | Pure1000 (S58P1000); any stock-location twin kit rated ≥1000 hp (e.g. Turner's); Turner S58 Big Boost full-frame twin (S58BBT1000); every single-turbo kit (RK Autowerks, DOC Race, KLM) |

- A turbo **not on the list** shows under "All" only (no class chip) and goes on Priya's review list. Adding it is a one-line registry PR with a source. Never guessed from the name.
- Labels never say "Stage" (Theo rule 5); a vendor's "Stage 2" turbo shows only as the part's name.
- **Revisit trigger:** at G3, if `upgraded` and `big` overlap almost entirely on verified times (Sofia checks the medians), merge or re-cut them. Below 3 rows a class chip is hidden anyway (K5).

**Mixed-drivetrain integrity (D-3, §4.5).** The S58 is the first board that mixes RWD and xDrive, so a pooled plausibility offset would sit near the majority drivetrain and be off-centre for the other: honest minority runs held, or fakes passed. The offset is per drivetrain with a pooled fallback below 4 trap rows (§4.5).

*Acceptance criterion (slice 3, L-13):* on a board with two drivetrains, each run is judged against its own drivetrain's offset when that drivetrain has ≥4 qualifying trap rows, otherwise against the pooled offset; the held set is identical with any filter on or off; and on a single-drivetrain board (the 4.0T) the offset, the held set and the board order are byte-identical to before.

*Adversarial cases Sofia runs before the S58 beta* (`qa/integrity-s58.md`, K4; all must pass to enter phase 3). Fixture: 10 xDrive + 4 RWD trap rows unless stated.

| # | Case | Expected |
|---|---|---|
| A1 | Honest minority run (reworded R-S3b): an RWD run on the side of the RWD offset away from pooled, inside the RWD band (\|Δ to RWD offset\| ≤ 0.6 s) and outside the pooled band (\|Δ to pooled\| > 0.6 s); the fixture's RWD and pooled offsets must be ≥ 0.15 s apart. Plus a control run at the RWD median | Not held on the RWD offset, and held by the pooled-only code (proves the fix). The control run is not held either way |
| A2 | Minority fake: RWD run too fast for the RWD band but inside the pooled band | Held |
| A3 | Thin group: 3 RWD trap rows | Pooled offset; result identical to the pooled-only code |
| A4 | Mislabelled drivetrain: an xDrive car saved as an RWD configuration (the §5 K4 case) | Judged on the RWD offset from `car_snapshot`; outcome recorded. Re-saving the car afterwards does not re-judge the run |
| A5 | Filter invariance: drivetrain, trans, chassis, class filters on and off | Held set and rank numbers identical (MP-3) |
| A6 | Offset poisoning: add 2 implausibly fast RWD rows to a 4-row RWD group | A previously held RWD run stays held; group offset unchanged or the 0.6 s guard falls back to pooled |
| A7 | Unknown drivetrain (swap / "other" chassis) | Pooled offset |
| A8 | Cross-platform: an S58 run alongside 4.0T rows | Never judged with the 4.0T offset or calibration (§6 AC 4) |
| A9 | Per-drivetrain C: 4 then 5 RWD ET + trap rows | Board C at 4, RWD C at 5; held set and ranks identical in both |
| A10 | 4.0T regression | Offset, held set and board byte-identical to `feat/visual-v4` |

Plus the existing K4 cases: a km/h screen, the wrong metric (100-200 km/h), a run from another platform.

*Slice 3 rulings (Priya, 2026-11-30, on Jun's `eng/notes.md` §9 slice 3 questions; code `2a62fc5` on `feat/platform-registry`):*
- **R-S3a, guard placement: confirmed as built.** The 0.6 s guard compares the group's **raw** median (all its trap rows, before removing pooled-held rows) with pooled. Jun is right: `judgeTime` holds on `|delta| > 0.6` both ways, so after the exclusion every row (and so the median) is within 0.6 s of pooled and the guard could never fire. The raw check is the one that catches a poisoned or mislabelled group. The guard still needs ≥ 4 raw rows; a flagged group uses pooled and goes to Sofia (`flagged[]`). §4.5 is updated to match.
- **R-S3b, A1 reworded** (table above). The old wording couldn't fail: under the guard, a run at the RWD median is always within 0.6 s of pooled. Jun's test (`run(0.20 + 0.35)` on a 0.5 s gap, plus the at-median control) meets the new wording.
- **R-S3c, sheet `car` string as a board row's drivetrain source: accepted, for curated sheet rows only.** They're fixed, Darrell-curated data, and `car_snapshot` wins when present. Conditions: (1) user runs never use it (pooled until P0-04's `car_snapshot`, as built); (2) on a platform with ≥ 2 drivetrains, a `carTokens` entry may only map a token that names one drivetrain. A badge sold in both (e.g. "M3 Competition" without "xDrive") maps to null, so the row is pooled, never guessed. Jun adds a registry test for (2) when the first split platform's tokens are written. (3) An unmatched string is null → pooled (as built). No effect on the 4.0T, which never splits.

**Loss constants.** Two drivetrains means two `loss` entries (rwd, xdrive), both shown as starting assumptions until each has a crank/wheel dyno pair (Theo §4 copy, §6.4). Never import the 4.0T constants or its MAG-vs-owner offset (−0.94 s on the 4.0T, −0.6 s on the RS3 8V; Marcus §3).

**The stock-anchor gap, and what K3 needs for the S58.** There is **no clean owner Dragy stock 60-130 for any S58 model** (Marcus §3); his judgement is that the S58's anchors are no better than the 2.5T's. K3 for the S58 is ticked when:
1. **≥2-source stock 60-130 for the three configurations most likely to carry runs:** M3/M4 Competition xDrive, M3/M4 Competition RWD, and M2 auto (***my pick***). The other configurations show "No sourced stock time yet" (existing copy) until sourced. Or: a recorded Priya decision to launch with "No sourced stock time yet" everywhere and every range "wide".
2. Sources, in order of preference: (a) the SpoolStreet Record Book's stock entries with Dragy proof; (b) stock rows with trap in the Bimmerpost G80/G87 60-130 thread posters reference; (c) **tuner-seeded customer cars' stock baseline runs** (K1, PX-4 permission; Marcus thinks this is the fastest route); (d) Car and Driver originals (0-60 and 0-130 from the same test) as a **MAG second source only, labelled MAG**, never averaged silently with owner Dragy.
3. ≥5 board rows with 60-130 + trap for `npm run calibrate`, or the stated fallback state (Theo §4).
4. One crank/wheel dyno pair per drivetrain (RWD and xDrive), or both labelled "starting assumption".
5. Tuned owner claims (Vargas 6.10 s, a 5.67 s MHD + JB4 G82, "6s on stock turbos") feed the K4 plausibility band only, never anchors, and any display is `▲ CLAIM`.

**Emissions (K8 → PX-6).** Burger's S58 products (cited on the Turner JB4 listing) are sold "for off-road racing use only, not for sale or use in California" and need a **signed emissions waiver** (Turner listing, `catalog-s58.md` §5.1). On the S58, a **Stage 1 rung itself** is a waiver product, and catless downpipes are routine at Stage 2. That makes PX-6 a hard blocker for the S58 Parts list, not a nice-to-have (§9).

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
| `turboClasses` (per-class lists of turbo models, class rules) | `REC_*_TURBOS`, `lbClassOf` | **Lists of turbo models, never location or vendor stage names** (S58 ruling, §2.3): `stock` / `upgraded` / `big` |
| `boardClasses[]` + filters (fuel, drivetrain, trans, chassis, gen, port count) | `board` field values | B58 uses chassis as a **filter**, not a board split (Marcus §4.2) |
| `metric`: `primary` (`60-130mph` \| `100-200kmh` \| `quarter`), `secondary[]` | 60-130-only logic | 100-200 km/h (62–124 mph) **is not convertible** to 60-130. It's a separate metric, never merged into the 60-130 board. |
| `loss`: `{pct, fixedHp, label, basis}` (per drivetrain if a board mixes AWD and RWD) | `units.js` single constant | P1-10's form, per-platform constants |
| `timeModel` calibration file per platform | single `timeModel.calibration.json` | P1-10's `npm run calibrate` takes a platform id. A new platform runs on stated fallback constants, always shown "wide", until the n ≥ 5 gate passes. |
| `trapTable` ref + `trapOffset` computed **per board** | one `TRAP_TABLE`, pooled offset | `MIN_CALIBRATION_SAMPLE` and `TRAP_TOLERANCE_S` stay global unless Sofia's tests say otherwise |
| `evidence`: `draggy: true`, `datalogParsers[]` | implicit | S58/B58 can launch Draggy-only (Marcus §2 finding 2) |
| `seed`: source, permission ref, attribution text | `App.jsx:136-137` comment + D4 | No seed rows without a recorded permission |
| `communityStats` (optional) | `MOD_PATH` seed | Absent on new platforms: hide "% run" and "share of N builds" until N ≥ 20 (***my threshold***) |
| UI fields from Theo (`ux/multi-platform-design.md` §10.2) | hardcoded copy | `short`, `boardName`, `makes[]`, `modelsLine`, `models[].years`, `fuels[]`; plus a global `requestable[]` enum. **Confirmed.** `requestable[]` keeps the **B58 and Audi 2.5T** in it until each goes `beta` (that's the §1.1 demand trigger). Theo's N ≥ 20 ranked rows for field percentiles: **confirmed.** |

**Recommendation: keep the registry in the repo as JSON, not in Supabase.** Every change is reviewable in a PR, `node --test` can check it (the P1-10 test file is the place), and nobody needs a new admin surface or RLS policy. Board *rows* stay in Supabase with a `platform` column.

**Data changes in Supabase (Darrell runs them, Jun writes them):** a `platform` column on `leaderboard`, `runs` (or inside P0-04's `car_snapshot`), `builds` and `profiles`, backfilled to the registry id `audi-40t` (D-1, §4.5). `admin_picks` gets a unique key on `(platform, slot_id)`.

**Analytics:** a `platform` super-property on every event, plus `platform` on `vehicle_setup_saved`, `run_logged`, `run_verified`, `run_held` and `projection_compared`. Every funnel in `funnel.md` §7 gets broken down by platform.

### 4.3 Routing and URLs
- **`theproof.build/<slug>`** opens that platform's board and parts. Proposed slugs are engine codes, in launch order: `/40t`, `/s58`, `/b58`, `/25t`. They are short, match "board by engine family", and avoid trademarked model names in the path (Marcus §7.2). Board names follow Theo's MP-1 option A (`ux/multi-platform-design.md` §2.1): "Audi 4.0T board", **"BMW S58 board"** (header `BMW S58`, picker line "M3 · M4 · M2 · X3 M · X4 M"), "B58 board", "Audi 2.5T board". The final slugs and names are Darrell's call (PX-5 / MP-1).
- `/` keeps landing on the 4.0T until platform 2 is public. After that it shows a platform picker, and a signed-in user's saved car picks their platform.
- `/@handle` (P0-02) is unchanged. The `@` prefix means handles and slugs can't collide. Platform slugs still go on the reserved-handle list as a cheap guard.
- P0-02's catch-all rewrite (`/((?!api/).*) → /index.html`, `eng/notes.md` §2) already serves these paths, so the client only needs to parse them.
- Per-platform OG previews need L-01 (SPA). Until then every platform shares the site OG.

### 4.4 Estimate: none exists yet, so these are the questions for Jun
`eng/notes.md` has no platform estimate. I won't guess days. Jun, please size these in `eng/notes.md` when G1 is near:
1. **The registry refactor alone** (4.0T as entry #1, zero behaviour change, the §6 AC), separate from adding any platform.
2. **Per-platform add cost once the registry exists, in launch order.** S58: data entry, calibration, the turbo-model class lists, and drivetrain/transmission/chassis filters with two loss entries. B58: plus km/h and per-body weight. 2.5T: mostly data entry plus calibration, with separate 8V/8Y/8S anchors.
3. Does P1-10's move of `LEADERBOARD`/`MODELS`/`TRAP_TABLE` into `src/lib/boardData.js` make the refactor cheaper? **This is not an ask to change P1-10.** Only avoid new module-level 4.0T assumptions in it, e.g. pass the calibration into `likelyTimes` rather than importing one global.
4. Variant and slot id collisions: what is the migration for `admin_picks` (`onConflict: slot_id`) and for saved `builds.installed_map`?
5. `lib/datalog.js`: which formats does it read today, and what is the cost per added tool (bootmod3, MHD, JB4 CSV)? Can it run server-side within Vercel's 4.5 MB body limit (`eng/notes.md` §1)?
6. Does the ¼-mile board you sized (`eng/notes.md` §7: 1.5–2 days plus a spec) generalise to "metric per platform", or is each metric its own build?
7. km/h `unit` in the OCR response (`eng/notes.md` Q5): did it land in P0-01? The B58 needs it.
8. The bundle is 937 KB (L-02). Do per-platform catalogs force code-splitting before platform 3?
9. **New for the S58:** is the P1-10 time model's `{b, σ, C}` fitted per board, or per board × drivetrain? My default is **per board, with loss per drivetrain**, because a per-drivetrain fit splits an already thin calibration set (§2.3). Tell me if the maths says otherwise.

**Answered** by Jun in `eng/platform-sizing.md` (2026-11-30). Rulings below.

### 4.5 Registry rulings (Priya, 2026-11-30, on Jun's D-1..D-4)

**D-1: stored id = registry id, never the slug.** `platform` in every Supabase table, in `car_snapshot`, and in every PostHog property stores the registry `id` (`audi-40t`). The slug (`40t`) is URL-only, mapped to the id through the registry, and stays Darrell's under PX-5. Rules: id = folder name under `src/platforms/` = DB value = analytics value; format `{make}-{engine}`, lower-case ASCII, hyphens, no dots; **immutable** once any row or event carries it (a rename is a data migration, not a PR). Theo's `src/platforms/40t/` (design §7.3) is superseded by `audi-40t/`.
- **Backfill (slice 5, Jun writes, Darrell runs):** per table (`leaderboard`, `runs`/`car_snapshot`, `builds`, `profiles`, `admin_picks`): add `platform text` nullable → `update … set platform = 'audi-40t' where platform is null` → `set default 'audi-40t'`, `set not null` → `admin_picks` unique `(platform, slot_id)`. Verify with a per-table count of `platform is null` = 0 and row counts unchanged. The client reads a missing `platform` as `audi-40t` until the migration has run (edge case 8). Drop the default only when a second platform starts writing rows, so no write can silently land on the 4.0T.

**D-2: `requestable[]` ids use the D-1 scheme**, so `platform_requested.family` joins straight to `platform` the day that family gets a board. Make = the engine's maker (the B58 is BMW's engine, so `bmw-b58`, label still "BMW/Toyota B58"). **`bmw-s58` is added** until the S58 goes `beta`: S58 owners who arrive before then would otherwise pick "Something else" and dilute the signal, and its count sizes the beta invite list.

| Jun's id | Ruled id | Label (Theo §1.4, unchanged) |
|---|---|---|
| — | **`bmw-s58`** (new; removed at S58 `beta`) | BMW S58 (M3, M4, M2, X3 M, X4 M) |
| `b58` | **`bmw-b58`** (trigger) | BMW/Toyota B58 |
| `audi-25t` | `audi-25t` (trigger) | Audi 2.5T |
| `amg-m177-m178` | **`mercedes-m177-m178`** | Mercedes-AMG M177/M178 |
| `nissan-vr38` | `nissan-vr38` | Nissan VR38 (GT-R) |
| `porsche-992-turbo` | `porsche-992-turbo` (exception: no single public engine code is unambiguous; chassis + trim is the family) | Porsche 992 Turbo |
| `kia-genesis-33t` | **`hyundai-33t`** (Hyundai builds the Lambda 3.3T) | Kia/Genesis 3.3T |
| `vw-audi-ea888` | **`vw-ea888`** | VW/Audi EA888 |
| `ford-coyote`, `gm-lt`, `nissan-vr30`, `subaru-fa24` | unchanged | unchanged |
| `other` | `other` (reserved; never a registry id) | Something else |

Free to rename now (L-17 hasn't shipped, no events exist). **Frozen from the first `platform_requested` event.** A registry test asserts every `requestable` id matches the id format, none equals a `live`/`beta` platform id, and `other` is last.

**D-3: plausibility offset per drivetrain, with pooled fallback.** Accepted as Jun proposed (sizing §5); it tightens verification and lands in slice 3 (L-13).
- The offset for a run = the median offset of that board's rows **with the same drivetrain**, when that group has ≥ `MIN_CALIBRATION_SAMPLE` (4) trap rows; otherwise the board's pooled offset.
- A run's drivetrain comes from its `car_snapshot` model in the registry. Never from a board filter, never from a field on the run form. Unknown drivetrain (swap, "other" chassis): pooled offset.
- Rows that feed a group offset are the same row set `trapOffset` uses today, minus rows held under the pooled offset (two passes, so a few fast fakes can't drag their own group's centre).
- **Guard (*my threshold*):** if a group's **raw** median offset (all its trap rows, before the pooled-held rows are removed) differs from the pooled offset by more than `TRAP_TOLERANCE_S` (0.6 s, one band width), use the pooled offset and flag the board for Sofia. A gap that large means bad data, not a drivetrain effect. (Clarified R-S3a, §2.3: checked after the exclusion it could never fire.)
- **Board rows** take their drivetrain from `car_snapshot` when present, else from the sheet `car` string under R-S3c (§2.3). User runs: `car_snapshot` only.
- **C per drivetrain:** optional, used only when that drivetrain has ≥ 5 ET + trap rows, else the board C. C feeds the ET/trap estimate only, never rank or held.
- AC and adversarial cases: §2.3 "Mixed-drivetrain integrity". They gate phase 3.

**D-4: About card "Platform:" line.** Exact string: **`Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8`**. No years: the US model years differ per model (and from setup's 2012–2019), so a range on one line can't be true for all six; setup already shows the years. "C7, D4" covers the facelifts. Token form for slice 2: `Platform: {engine} ({chassis}) · {modelsLine}`, with a new registry field `chassis: "C7, D4"`. 56 characters; at 375px it may wrap once, which is fine. Theo checks voice; no other About text changes here (the "Proof.Build" name is P1-07).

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

**Platform-specific extras (launch order):**
- **S58 (platform 2):** the §2.3 rulings: turbo-model class lists, filters (drivetrain, `manual`/`auto`, chassis, fuel), two loss entries, per-configuration anchors. **K7 must quote Bimmerpost's and SpoolStreet's promo/sponsor rules before any post**, and SpoolStreet is the first community (§7). K8 needs the PX-6 answer (JB4 waiver). Catalog notes: bootmod3 needs a Femto unlock on G8x; the X3 M/X4 M have separate single-turbo kits.
- **B58 (platform 3):** km/h `unit` live in OCR (Jun Q7). 100-200 km/h stored as its own metric (unranked unless the board's primary metric is km/h). Per-body weight. Gen and port fitment in the catalog. Chassis filter.
- **Audi 2.5T (platform 4):** a §1.1 trigger first. Its own loss constants and b per AWD system (Haldex 8V/8S, Torque Splitter 8Y). Separate 8V / 8Y / 8S anchor rows on one board. Classes `stock` / `hybrid` (OEM housing kept) / `big` (new manifold or full frame) by turbo-model list, as on the S58; APR's "Stage 3" is a full-frame kit, so vendor stage names never set a class (`catalog-25t.md` §2).

**S58 kit status today (2026-11-30):**

| # | Status | What's missing |
|---|---|---|
| K1 | Not started | No live list with a maintainer. SpoolStreet Record Book unopened; t-7745 last page Sep 2024. Tuner-seeded customer cars are the fallback (PX-4). |
| K2 | **Draft** (`catalog-s58.md` §4, ~25 variants) | **0 of ~25 links pass `vendor-link-qa.md`** (all search-only). Known fixes: the ARM downpipe URL is the S55 product; Akrapovič downpipe "same item" unconfirmed; Pure Stage 2+ price spread $3,995–$6,495; JB4 gain sources disagree; MHD price missing. Gaps: ZF8 TCU software, HPFP, intercoolers other than Wagner. |
| K3 | **Gap** | See §2.3: one magazine-derived 60-130 and one uphill owner run, across six configurations. |
| K4 | Not started | Sofia, `qa/integrity-s58.md`, after K1/K3 rows exist. Cases A1–A10 (§2.3 "Mixed-drivetrain integrity") plus a 100-200 km/h screen from SpoolStreet's mixed posts. Gates phase 3. |
| K5 | **Ruled** (§2.3) | Theo to confirm labels. Class lists go into the registry with sources. |
| K6 | Not started | Dragy screens first. JB4/MHD logs are common on SpoolStreet, so the S58 is where L-18 parsers get decided (PX-7). |
| K7 | Not started | Dani, `growth/seed-s58.md`: rules quoted, SpoolStreet-first plan (§7.1). |
| K8 | **Blocked on PX-6** | JB4 emissions waiver / not for CA. Naming per MP-1 A. |
| K9 | Not started | After the refactor (phase 2). |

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
8. **Old rows with no `platform`.** Read as `audi-40t` (the registry id, D-1).

**Acceptance criteria (refactor, before any platform 2 data is added):**
- [ ] With the registry holding only `40t`, Sofia's `qa/launch-checklist.md` passes in full at 375px and desktop, and the stock whp table, likely-times table and board order are byte-identical to before (P1-10 tables).
- [ ] `grep -n "NON_RS_4OT\|NORMALIZED_4OT_BASE\|const CEILINGS\|const MODELS\|const LEADERBOARD" src/App.jsx` returns nothing. Those facts live under `src/platforms/audi-40t/`.
- [ ] A test-only fixture platform (1 model, 3 slots, 6 board rows) renders Garage, Parts and the board with no code edits outside `src/platforms/` and the test.
- [ ] With two platforms loaded, each board's `trapOffset` is computed only from its own rows, and a run from platform B is never judged with A's offset or calibration (unit test).
- [ ] Variant ids are unique across every catalog (unit test), and existing `part_likes` and saved builds still resolve.
- [ ] `/40t` and `/` both open the 4.0T board. `/xyz` shows the neutral not-found state. `/@handle` is unaffected.
- [ ] Every PostHog event carries `platform` = the registry id (`audi-40t`), never the slug. No PII is added (`funnel.md` §3 rules).
- [ ] The migration backfills `platform = 'audi-40t'` on every existing row (`platform is null` count = 0 per table, row counts unchanged), and rows written before the migration still read.
- [ ] On a single-drivetrain board the per-drivetrain offset changes nothing: offset, held set and board order byte-identical (D-3, §2.3).

**Platform 2 (the S58) public-beta exit (G3), and the same bar for every later board:** ≥10 verified runs on that board, held rate < 20%, `projection_compared.in_range` between 30% and 75% (or "wide" on every projection, stated), zero open integrity bugs for that platform, and the K1 permission on file.

## Metric
- **Leading signal (post-G0, before any build):** `platform_requested {family}` (enum of engine families, no free text, no PII), fired from a "My car isn't listed" option in vehicle setup (L-17). It's real demand from our own visitors, which neither research doc had. At G1 it can re-rank §1.
- **Per-board health:** `run_verified {platform}` per week. Platform 2 counts as a success when it reaches the 4.0T's Day-30 beta numbers (social plan §6: 10 verified runs, ≥8 drivers or owners logging) within 30 days of its beta.
- **Guardrail:** 4.0T verified runs per week must not drop by more than 20% in the 4 weeks after any platform launches. If they do, pause the next platform.

---

## 7. Phased timeline (gates, not dates)

| Phase | Gate to enter | Work | Exit |
|---|---|---|---|
| **0. Launch** | — | v1 4.0T only. No platform work. (Darrell's optional 30-min browser check, §8.) | G0: all six v1 checks pass |
| **1. Listen** | G0 | `platform_requested` (L-17), with B58 and 2.5T in `requestable[]`. Jun sizes §4.4 (incl. Q9). Darrell's §8 check if not already done. Marcus closes the `catalog-s58.md` gaps and hands the link list for human QA. Dani drafts `growth/seed-s58.md` with the Bimmerpost and SpoolStreet rules quoted. | G1 (§3) met |
| **2. Refactor** | G1 | Registry refactor with the 4.0T as entry #1 (L-12), the platform column migration and routing (L-14), per-board calibration/offset (L-13) | §6 refactor AC pass, with 2 weeks in prod and no 4.0T regression |
| **3. S58 private beta** (platform 2) | Refactor exit + S58 K1–K9 ticked + PX-4 for its seed + **PX-6 answered** + both forums' promo rules quoted in K7 + **mixed-drivetrain cases A1–A10 pass** (§2.3, D-3) | `status: beta` at `/s58`. Invite-only: consenting SpoolStreet t-7745 posters, tuner customers from K1, and any 4.0T owner who also has an S58 (social plan §5 consent). No public posts anywhere. **At least 4 weeks**, even if G3 is met sooner (§7.1). | G3 (§6) + 4 weeks + no P0/P1 integrity bug opened in the last 2 weeks |
| **4. S58 public, in two steps** | Phase 3 exit + Darrell go | **4a. SpoolStreet** founder post (smaller, BMW-turbo, already posts in our format), within its rules. **4b. Bimmerpost** only after 2 weeks of 4a with no P0/P1 integrity bug, and only in the form its rules allow (PX-8 if they require sponsorship). | 30 days after 4b, guardrail metric held |
| **5. B58** (platform 3) | S58 public exit + km/h OCR live + per-body weight in the registry + B58 K1–K9 | Same pattern as 3–4: private beta, then SpoolStreet / SupraMKV, then Bimmerpost G20 | Same G3-style exit |
| **6. Audi 2.5T** (platform 4) | B58 public exit + a §1.1 trigger (or a recorded decision to launch it empty) + 2.5T K1–K9 | Same pattern; Audizine, where we're already known | Same. **No trigger by B58 public exit → watch list.** |
| **Later** | `platform_requested` data + L-16 (metric per platform) | AMG, R35, 992 Turbo; EA888 only with a ¼-mile board | — |

### 7.1 Top risks with the S58 second, and mitigations

| # | Risk | Mitigation |
|---|---|---|
| R1 | **The first test of the multi-platform build now lands on Bimmerpost**, the biggest forum in the plan, on our first visit, with sponsor rules we haven't read. A defect there (wrong board, wrong offset, a held run that shouldn't be) is the credibility hit the 2.5T slot was meant to absorb. | (1) Refactor exit already requires 2 weeks in prod with no 4.0T regression. (2) **Longer private beta**: ≥4 weeks, invite-only, no public posts. (3) **SpoolStreet first** (4a), Bimmerpost second (4b), two weeks apart. (4) **Sponsor-rule answer first**: K7 quotes both rules pages before any draft; if Bimmerpost requires paid sponsorship, that's PX-8, not a workaround. (5) Sofia's adversarial cases for mixed RWD/xDrive and two-platform offsets (§6 AC 4) pass before beta. |
| R2 | **Thin stock anchors.** No clean owner Dragy stock 60-130 for any S58 model. A board that shows wide ranges and "No sourced stock time yet" everywhere reads as dead to the audience we most want to impress, and wrong RWD/xDrive loss constants would put wrong whp on every screen. | K3 bar in §2.3 (three configurations, ≥2 sources each, or a recorded fallback). Tuner-seeded stock baselines via PX-4. Two loss entries labelled "starting assumption" until dyno pairs exist. Theo's thin-data rules (his §3.2, §4) stop anyone from filling the gap with placeholder rows or shop claims. |
| R3 | **Emissions/legal.** The S58's Stage 1 rung includes a waiver product (JB4: off-road only, not for CA, signed waiver), and catless downpipes are routine at Stage 2. Linking or "recommending" them without counsel is a bigger version of `legal/terms.md` reviewer note 2. | PX-6 is a hard gate on phase 3 (K8). Fallback if counsel is slow: PX-6 option C (board + Garage only, no S58 Parts list). |
| R4 | **No seed with permission (same failure mode as the 2.5T).** t-7745 is dormant since Sep 2024 and the Record Book is unopened. | Darrell's §8 items 1–2 decide it. If both are dead: tuner-seeded customer cars (PX-4 A) or an honest empty board (Theo §3.2). Seed drops to 2; the S58 still scores first (42). |
| R5 | **Class disputes.** Pure Stage 2+ and Pure1000 make the same "900+ whp" claim; owners will argue which class a car belongs in. | Classes by turbo-model list (§2.3), with the list and its sources public in the "How we verify" copy; G3 revisit on medians. |

---

## 8. Human research gaps (the checklist a person has to do)
Forums returned 403 to every automated fetch (Dani §0), so these need a logged-out browser. It's read-only: no accounts, no joining, no posting.

**Done 2026-11-29 (Dani §6, in Darrell's Chrome):** Audizine Database (failed §1.1), Bimmerpost network and G80 stats, SpoolStreet t-7745.

**Darrell, about 30 minutes, re-prioritised for the S58:**
1. **SpoolStreet Record Book** (announced Oct 20, 2021): is there a 60-130 category, does it have a **stock** class with Dragy proof, how many entries per S58 model, how entries are verified, who the admin is, and the date of the last entry. **This decides S58 K1 and most of K3.**
2. **Bimmerpost G80 and G87: the "official" 60-130 thread** posters reference (Marcus couldn't find it by search). Last-post date, reply count, and any **stock rows with trap**, by model.
3. **Rules pages, Bimmerpost and SpoolStreet:** self-promotion and sponsor requirements, whether street- or roll-racing talk is allowed. Copy the exact wording (it goes into K7 and may trigger PX-8).
4. **Stock Dragy anchors per model**, while on those two forums: any stock 60-130 screenshot for M3/M4 Comp xDrive, M3/M4 Comp RWD, M2 auto, M2 manual, M3/M4 base manual, X3 M/X4 M Comp. Note the URL, time, trap, DA/slope if shown. Dragy's own app leaderboard if it has a logged-out view (don't sign in).
5. **Audizine "Official 60-130 and Standing Mile List"**: row count, last-post date, maintainer active? About 2 minutes. **This is the §1.1 trigger for the 2.5T.**
6. Lower priority (B58, phase 5): SupraMKV index stats and t-5209 last post; Facebook group sizes.

**Desk research (Marcus, phase 1; some approved early):**
- **Vendor link checks from `catalog-s58.md` §4:** all ~25 links are search-only, so **0 pass the `vendor-link-qa.md` bar**. The sites 403 automated fetches, so this needs a person with a browser (about 20 minutes). Fix first: the ARM downpipe URL (it's the S55 product), the Akrapovič downpipe "same item", and the Pure Stage 2+ price spread. Then the 2.5T list (1 of ~30 passes today) only if a §1.1 trigger fires.
- **Car and Driver originals** for M3 Comp xDrive, M4 manual, X3 M Comp and M2 (0-60 and 0-130 from the same test) for MAG second sources; resolve the M3/M4 base trap conflict (117 vs 121) and the M2 owner run's transmission.
- The MY2025 LCI Competition xDrive hp rating; the BMW M 2025 sales conflict (read the BMW Group release); MHD price; ZF8 TCU, HPFP and intercooler rows.
- Whether the "SPECD" vendor app exists (Marcus §3).
- Dani: re-score her §3 with the §6 results, and add the Rennlist/992 row.
- Not available without spending money: US model-level registration counts (PX-3).

---

## 9. Decisions for Darrell (none needed before G0)
These go into `DECISIONS.md` as D-numbers when phase 1 opens. I'm parking them here so nobody mistakes them for launch blockers.

| # | Decision | Options | My recommendation |
|---|---|---|---|
| **PX-1** | Platform order | **Resolved 2026-11-30: B, S58 → B58 → 2.5T** ("Go with S58 second", `DECISIONS.md`). My original recommendation was A (2.5T first, conditional); its condition failed. | Amendment path: §1.1 (2.5T ahead of B58 only). |
| **PX-2** | Traction gate G1 | A. The thresholds in §3 · B. Looser (Day-30 numbers) · C. Darrell's own | **A.** A second board before the first is credible splits a two-person-scale effort. |
| **PX-3** | Buy US registration data (S&P Global Mobility / Experian) | A. Not now · B. Before phase 5 (B58 sizing) · C. Never | **A, agreeing with Marcus.** No purchase changes the order. The S58 and B58 run back to back either way, and `platform_requested` is free demand data. Revisit only if a partner deal hinges on a population number. |
| **PX-4** | Seed outreach per platform (for the S58: the SpoolStreet Record Book admin, t-7745 posters, tuners for customer-car stock baselines) | A. Permission-only asks, Marcus drafts, Darrell sends · B. Launch empty-plus-claims, no asks · C. Use public lists with attribution but no ask | **A.** C repeats the risk D4 exists to avoid (Marcus §7.1). For the S58, tuner asks are also the best fix for the anchor gap (§2.3). |
| **PX-5** | URL scheme and board names (public); same as Theo's MP-1 | A. Engine-code slugs `/40t` `/s58` `/b58` `/25t`, board names "BMW S58 board", "B58 board", "Audi 2.5T board" · B. Model slugs `/m3`, `/rs3` · C. Subdomains | **A.** It matches board-by-engine and keeps trademarked model names out of paths. Decide together with MP-1 (`ux/multi-platform-design.md` §10.2). |
| **PX-6** | Counsel review of the emissions-parts policy before the S58 board | A. Get it (likely paid) before phase 3 · B. Ship the S58 under the 4.0T policy as-is · C. Ship the S58 beta as board + Garage only, no S58 Parts list, until counsel answers | **A, with C as the fallback if counsel is slow.** It's now concrete: Burger's S58 products require a **signed emissions waiver** and are "not for sale or use in California" (`catalog-s58.md` §5.1), and the JB4 is a Stage 1 rung. B is the one option I'd rule out. |
| **PX-7** | Partner asks to tool makers and Dragy (log-export docs, data, co-marketing) | A. Only when a platform's kit needs a parser (the S58, earliest phase 3) · B. Start at G1 · C. None | **A.** Dragy is the main competitor on every platform (Marcus §3), so the first conversation should come from a working S58 beta (G3), not a plan. |
| **PX-8** *(only if needed)* | Bimmerpost sponsorship, if its rules make commercial posting sponsor-only | A. Pay for sponsorship before 4b · B. Post only as an owner where the rules allow, no product promotion · C. Skip Bimmerpost; SpoolStreet and word of mouth | **Can't recommend until the rules are read** (§8 item 3). Leaning B: owners posting verified runs is the honest path, and buying the forum's endorsement sits badly with "credibility is the product". Raised only if the rules force it. |

---

## 10. Reconciliation with other docs (I haven't edited them; owners please update)

| Doc | Owner | Change needed |
|---|---|---|
| `ux/multi-platform-design.md` | Theo | Header "platform-generic / PX-1 still Darrell's call": PX-1 is resolved (S58 second). §5.1 Transmission row "open": **closed, `manual` / `auto`, no DCT.** §10.3: drop the S58 transmission and PX-1 dependencies. §5.1: the S58 needs drivetrain, transmission, chassis and fuel; no weight filter. §2.5 line 3 (two loss lines) applies to the S58 at beta. Confirm the S58 class labels in plan §2.3. §1.4 `requestable[]`: keep the B58 and Audi 2.5T until each is `beta`. His §10.2 questions are answered in plan §4.2 (fields, N ≥ 20); `installed_map` stays with Jun Q4. Board names (§2.1) and MP-1..3 already match this plan; no conflict. **New (§4.5):** §7.3 folder is `src/platforms/audi-40t/` (D-1); §8.3 and AC 12 read old rows as `audi-40t`; §1.4 list gains "BMW S58" until its beta, ids per D-2 (labels unchanged); please voice-check the D-4 About line. |
| `bizdev/catalog-s58.md` §6 | Marcus | "The S58 stays #3" is stale (it's #2). Add `turbo_class` to the turbo rows per §2.3 (Pure1000 = `big`). Fix the ARM S58 downpipe URL. |
| `bizdev/catalog-25t.md` §6 | Marcus | "The 2.5T stays #2" is stale (it's #4, return path §1.1). |
| `growth/platform-community-research.md` §3 | Dani | The 29 Nov ranking still shows RS3/TTRS #1; mark it superseded by §6 and PX-1. Start `growth/seed-s58.md` in phase 1. |
| `eng/notes.md` | Jun | Size §4.4 in the new order (S58 first), plus Q9. |
| `qa/` | Sofia | `qa/integrity-s58.md` (K4) when K1/K3 rows exist; adversarial cases in the §5 S58 status table. |
| `BACKLOG.md` L-05 | Priya | Order updated to S58 → B58 → 2.5T (done with this revision). |

---

## Not in this plan
A cross-platform "all cars" board · multi-car garages · ¼-mile or 0-60 primary boards (L-16) · tool-specific datalog parsers before the S58 (L-18) · per-platform OG images (L-01) · revenue or affiliate per platform (D5 = A stands) · `engine_internals` stock/built field (Later, all boards).
