# Catalog research: Audi 2.5T (EA855 EVO) — RS3 8V / 8Y, TT RS 8S

Owner: Marcus (BizDev) · 2026-11-30 · Plan refs: `specs/platform-expansion-plan.md` §1.1 check 2, §2.2, §5 K2/K3, §8.
Status: **desk research, draft.** Darrell approved starting this ahead of G0 (2026-11-30). Nothing sent, nobody contacted, no accounts, no sign-ups.

**How to read this.** All web sources accessed 2026-11-30. Almost every vendor, forum and magazine site returned **403 or 429** to automated fetches (goapr.com, audizine.com, dragtimes.com, autos.yahoo.com, edmunds.com, urotuning.com, ortmotorsport.com). So most figures below come from **search-result text of the cited page, not from a page I opened**. I mark those **[S]**. **[F]** means I fetched the page and read it. ***Judgement*** marks my own assessment. Prices are **as listed by the named retailer on 2026-11-30**, not MSRP.

---

## 0. The answer (§1.1 check 2)

| Check | Result | Verdict |
|---|---|---|
| (a) Stage ladder | **Confirmed with three corrections.** Stage 1 → Stage 1+ (93/E85 blend) → Stage 2 (intake + intercooler ± downpipe) → upgraded MPI injectors + E85 → hybrid / stock-housing turbo → full-frame big turbo. Corrections: (1) the 2.5T **already has factory port (MPI) injection**, so the "port_inj" rung is an *injector upgrade*, not adding port injection; (2) **"Stage 3" means different things by vendor** (APR's Stage 3 is a full-frame DTR8563; most others use "Stage 3" for hybrids), so board classes must key on **turbo class, never the vendor's stage name**; (3) Stage 2 hardware differs by tuner (APR 8Y Stage 2 needs intake + intercooler; Unitronic Stage 2 needs its hardware list + Stage 2 TCU). | **Pass.** Ladder is standard enough. Ladder score 4 holds (***judgement***). |
| (b) ≥6 of our 4.0T catalog brands sell 2.5T parts | **10 brands with a 2.5T-specific product found:** APR, Unitronic, 034Motorsport, Integrated Engineering, SRM, Eventuri, Wagner, Milltek, Akrapovič, AWE. Plus ECS Tuning as a retailer of most of them, Xona Rotor and Garrett as turbo components inside 2.5T kits, and Autotech (HPFP kit that names "2.5T"). Weak/unconfirmed: Turbosmart, Injector Dynamics (ECS lists them on the RS3 page, but as universal/unconfirmed fitment), Mishimoto (universal only). | **Pass (10 ≥ 6).** Vendor score 5 holds. |
| (c) US population | **No official model-level figure exists in public sources.** Named proxies: forum-compiled US TT RS 8S imports **1,706** (2018–2022: 725/431/118/321/111) [S, unofficial]; forum-cited **1,066** MY2018 RS3 sedans [S, unofficial]; **A3/S3 family 8,415 (2024) and 10,818 (2023)** [S] as an *upper bound* (it isn't clear whether RS3 is inside that line). | **Proxy named, figure weak.** Market score 2 holds. A real count needs paid registration data (PX-3) or our own `platform_requested`. |
| (d) Drivetrain | **Transverse 5-cyl + 7-speed wet DCT on all three.** **8V RS3 and 8S TT RS: Haldex-type** (Audi: "electro-hydraulically actuated… multi-plate clutch"; ECS sells Haldex parts under RS3 8V). **8Y RS3 is NOT Haldex:** Audi replaced the Haldex coupling and rear diff with the **RS Torque Splitter** (two rear multi-plate clutches). | **Confirmed, with a correction to Priya's §2.2 premise for the 8Y.** |
| (e) Separate 8V / 8Y anchors? | **Yes.** Different AWD hardware, different torque (354 vs 369 lb-ft), separate ECU and TCU software SKUs, and some turbo/inlet parts don't cross-fit. | **Separate model rows, one board.** |

**Biggest gap: stock anchors (K3).** Only the 8V RS3 has a 60-130 from two sources. The **8Y and TT RS have zero sourced stock 60-130s.** See §3.

---

## 1. Platform facts

| Model | US years | Engine code (US) | Stock rating (US) | Trans | AWD | Source |
|---|---|---|---|---|---|---|
| RS3 8V sedan | MY2017 limited batch / MY2018–2020 (US model year is contested between sources) | DAZA 2.5 TFSI EVO | 400 hp / 354 lb-ft | 7-sp S tronic (DQ500, transverse wet DCT) | Haldex-type multi-plate clutch | [Audi MediaCenter facts](https://www.audi-mediacenter.com:443/en/compact-top-athletes-audi-rs-3-sedan-and-rs-3-sportback-7361/facts-and-figures-7366) [S]; [Carvana 2017 RS3](https://www.carvana.com/buy/2017-audi-rs-3/) [S]; [TTAC NYIAS 2017](https://thetruthaboutcars.com/2017/04/nyias-2017-audis-rootin-tootin-little-rs3-sedan-coming-america-expensive-hell/) [S]; [ECS RS3 8V Haldex category](https://www.ecstuning.com/Audi-RS3-8V_2018_present-2.5T/Drivetrain/Haldex/) [S] |
| RS3 8Y sedan | MY2022+ (skipped MY2021 in US) | DAZA (per IE/Wagner fitment text) | 401 hp / 369 lb-ft (Unitronic's stated stock baseline) | 7-sp DCT. **Conflict:** Unitronic's 8Y dogbone note says DQ500; Unitronic's 8Y TCU hardware page slug says DQ501. Human to check. | **RS Torque Splitter** (Haldex and rear diff removed) | [Carvana 2022](https://www.carvana.com/buy/2022-audi-rs-3/) [S]; [Unitronic 8Y Stage 2](https://www.getunitronic.com/ecu-tuning/audi-rs3-8y-stage2) [S]; [auto motor und sport](https://www.auto-motor-und-sport.de/neuheiten/audi-rs3-torque-spilt-technik-funktion/) [S]; [Audi MediaCenter torque splitter](https://www.audi-mediacenter.com/en/press-releases/techfocus-torque-splitter-14067) [S]; [Unitronic dogbone (AudiClubNA)](https://audiclubna.org/?p=2154) [S]; [Unitronic DQ501 TCU](https://www.getunitronic.com/parts/drivetrain/audi-rs3-8y-unlocked-dq501-tcu) [S] |
| TT RS 8S | MY2018–2022 (2022 Heritage Edition, 50 units) | DAZA | ***Not sourced this session***: US rating to verify (commonly quoted 394 hp / 354 lb-ft) | 7-sp DCT (DQ500 per TCU vendor fitment) | Haldex-type | [MotorWeek Heritage Edition](https://motorweek.org/this_just_in/audi-tt-rs-heritage-edition-to-celebrate-models-final-year-in-us-market/) [S]; [Unitronic 8V RS3/8S TTRS TCU](https://www.urotuning.com/products/unitronic-8v-rs3-8s-ttrs-2-5t-tcu-upgrade) [S] |

**Note for Jun (loss constants, P1-10).** Search text says YouTube dynos of stock 8Y cars show **400–417 whp** against a 401 hp crank rating [S, via the search summary of the [Audizine 8Y threads](https://audizine.com/forum/showthread.php/965569-RS-Torque-Splitter-Settings-and-Subjective-Take)]. If that holds, either the 8Y is underrated or those dynos read high. ***Judgement:*** the 4.0T "10% + 30 hp" form would land badly here. The 2.5T needs its own crank/wheel pair before any loss constant is set. I did not open the videos.

**Population proxies (c), detail.**
- US TT RS 8S: 1,706 imports, 2018–2022, compiled by a forum member, unofficial ([Audizine t-977257](https://audizine.com/forum/showthread.php/977257-2021-Audi-TTRS-numbers-for-the-US-Market)) [S].
- RS3 MY2018 sedan: 1,066 sold in the US, forum-cited, unofficial ([Audizine t-856039](https://audizine.com/forum/showthread.php/856039-How-many-units-of-RS3-are-on-US-roads)) [S].
- A3/S3 line: 8,415 (2024), 10,818 (2023) ([Carscoops, Jan 2025](https://www.carscoops.com/2025/01/audi-q5-sales-fell-by-23-in-2024-but-q3-soared-45/)) [S]. Whether RS3 is counted inside is unclear. Use it only as a ceiling.
- ***Judgement:*** the population is small, in the low thousands per model year at most. That's consistent with the plan's Market = 2. The case for the 2.5T was never size. It was cost and risk (§2.1 ordering rule).

---

## 2. Stage ladder and turbo classes (proposed `turboClasses` / `boardClasses`)

| Rung | What it is on the 2.5T | Evidence |
|---|---|---|
| Stock | Factory BorgWarner turbo, DAZA | Turbosystems describes its hybrids as keeping the "original BorgWarner frame" ([futurez](https://futurez.fi/en/shop/engine-bay/turbo-parts/turbos/turbosystems-turbo-upgrade-audi-rs3-ttrs-2-5l)) [S] |
| Stage 1 | Flash only, no hardware | Unitronic 8V Stage 1 (91 oct) 476 hp / 469 lb-ft; "no supporting hardware" ([Unitronic](https://www.getunitronic.com/ecu-tuning/Audi-RS3-8V-25TFSI-2018-2018-stage1)) [S] |
| Stage 1+ | 93 octane or E85-blend map, still no hardware | Unitronic Stage 1+ 505 hp / 496 lb-ft; separate E85 Stage 1+ page ([Unitronic 1+](https://www.getunitronic.com/ecu-tuning/audi-rs3-2019-stage1plus); [1+ E85](https://www.getunitronic.com/ecu-tuning/Audi-RS3-8V-25TFSI-2018-2018-stage1plus-e85)) [S] |
| Stage 2 | Bolt-ons + map. **Hardware differs by tuner**: APR 8Y needs intake + intercooler; Unitronic 8V lists required hardware and requires its Stage 2 TCU; IE pairs its Stage 2 with a 3.5" downpipe | [APR 8Y](https://goapr.com/ECU-25T-EA855-EVO-8Y) [S]; [Unitronic Stage 2](https://www.getunitronic.com/ecu-tuning/Audi-RS3-8V-25TFSI-2018-2018-stage2) [S]; [IE Stage 2 at ECS](https://www.ecstuning.com/b-integrated-engineering-parts/stage-2-ie-performance-tune/iesocqo2/) [S] |
| Fuel: MPI upgrade + E85 | **Factory dual injection.** Kits *replace* the port injectors with larger Bosch EV14s and need a matching "MPI" Stage 2 file. Vendors claim full E85 with it | [Unitronic MPI kit](https://www.getunitronic.com/news/25tfsievo-mpi-upgrade-kit-by-unitronic) [S]; [034 LPI/MPI kit](https://urotuning.com/products/034-lpi-fuel-injector-upgrade-kit-audi-2-5-tfsi-evo-daza) [S] |
| Hybrid / stock-housing turbo | TTE600/700/777, IROZ IMS780HS (Xona CHRA), SRM GTX3582 "stock housing" hybrid, Turbosystems | §4 rows. Forum view: "pretty much all the hybrid turbos will give equal performance on stock engine internals on a Stage 3 tune" ([Audizine "Lets talk stage 3"](https://www.audizine.com/threads/lets-talk-stage-3.890392/)) [S] |
| Full-frame big turbo | APR DTR8563 "Stage 3", IROZ IMS full-frame (Xona/Precision), JDY V2 Xona X3C | §4 rows. Forum: full-frame needs ID1300–1700 cc injectors and a large fuel-line upgrade (same thread) [S] |

**Proposed class rule (***judgement***, for Priya/K5):** `stock` / `hybrid` (OEM turbine housing retained, incl. SRM GTX3582 and TTE) / `big` (new manifold or full-frame kit). Fuel as a filter: pump / E-blend / E85+MPI. Don't use vendor stage names in class rules, because APR's "Stage 3" is a full-frame kit.

---

## 3. K3 stock anchors

Basis key as in `p1-11-stock-figures.md`: **MAG** = magazine instrumented, derived 60-130 = 0-130 minus 0-60 from one standing run. **DRAGY** = owner GPS run. **DER** = my derivation, low confidence.

| Model | 60-130 evidence | ET / trap evidence | Proposed anchor | Sources ≥2? |
|---|---|---|---|---|
| **RS3 8V** (400 hp) | **MAG** C&D 2017 RS3: 0-60 3.5, 0-100 8.7, 0-130 15.4 → **derived 11.9** ([Yahoo repost of C&D](https://autos.yahoo.com/2017-audi-rs3-204000182.html)) [S]. **DRAGY** stock 2018 RS3: **11.29 @ 103 ft DA**, 12.13 @ 1,366 ft DA ([Audizine t-932980](https://audizine.com/forum/showthread.php/932980-60-to-130-or-100-to-200-times-for-stock-rs3)) [S] | C&D 2017: 11.9 @ 117 [S]. Autoweb 2018: 11.9 @ 117, 0-60 3.5 ([Autoweb](https://www.autoweb.com/2018-audi-rs-3-road-test-and-review)) [S]: *may be a repost of the same C&D numbers* | **60-130 11.3** (DRAGY, low DA), ET 11.9, trap 117 | 60-130: **yes (2)**. ET/trap: **2, but possibly one underlying test** ⚑ |
| **RS3 8Y** (401 hp) | **None sourced.** Excluded: a forum owner's 8.1–8.5 (stock status unclear, almost certainly tuned at that time) [S]; Motor Matchup's 15.13 (implausible, no method) [S] | MAG C&D 2022: 0-60 3.3, **11.8 @ 117** ([Yahoo repost](https://autos.yahoo.com/2022-audi-rs3-focused-track-140000020.html)) [S]. MAG Edmunds 2025: 3.8, **12.0 @ 112.6** ([Edmunds](https://edmunds.com/car-news/2025-audi-rs3-tested.html)) [S]. MAG MT 2022: 12.3 @ 112.7 (via [0-60specs](https://www.0-60specs.com/audi/rs-3-0-60-times)) [S]. DRAGY "bone stock 2023 RS3… 11.5 at 120 mph" (thread title, [Audizine t-970961](https://audizine.com/forum/showthread.php/970961-Bone-Stock-2023-RS3-Dragy-Results!!!)) [S]. Slip: stock 2025 RS3 **11.797 @ 117.64**, 1,474 ft DA ([DragTimes](https://dragtimes.com/Audi-RS-3-Timeslip-32742.html)) [S] | **60-130: none.** DER ≈ 11.0–11.3 (***judgement***: trap parity with the 8V). ET 11.8, trap 117.6 | 60-130: **no (0)** ⚑. ET/trap: **yes (≥3)** |
| **TT RS 8S** | **None sourced.** DragTimes stock 2019 TT RS has VBOX 60-130 = 0.000 ([DragTimes](https://dragtimes.com/Audi-TT-RS-Timeslip-31719.html)) [S]. MAG: a C&D-attributed 0-130 of 15.4 with 0-100 8.6 ([Yahoo repost](https://autos.yahoo.com/2018-audi-tt-rs-194500193.html)) [S], but **no 0-60 from the same test** in what I could see, so no clean derivation (DER ≈ 12.0 if 0-60 ≈ 3.4) | C&D (via [0-60specs](https://www.0-60specs.com/audi/tt-0-60-times)): 3.2, **11.6 @ 119** [S]. [MotorWeek](https://motorweek.org/road_tests/2018-audi-tt-rs): 3.2, **11.7 @ 118** [S]. Yahoo/C&D review: 11.9 @ 117 [S] | **60-130: none.** ET 11.7, trap 118 | 60-130: **no (0)** ⚑. ET/trap: **yes (3)** |

⚑ **Caution on the TT RS "15.4 to 130 / 11.9 @ 117".** These are identical to the 2017 RS3 C&D numbers. That could be a coincidence (same powertrain) or a search-engine conflation. A human should open both C&D pages.

**Basis offset.** On the 4.0T, owner Dragy ran ~0.94 s quicker than the magazine-derived split (P1-11). On the RS3 8V the gap is **0.6 s** (11.9 vs 11.29). ***Judgement:*** don't import the 4.0T offset. Anchor on owner Dragy where it exists.

**Calibration rows (K3, n ≥ 5 with 60-130 + trap).** None in hand. The 60-130 Database thread (t-946867) is the obvious seed, and it's gated on Darrell's §8 read and a K1 permission ask.

**What a human must check (logged-out browser, read-only):**
1. Audizine t-946867: rows marked stock, by model; any 8Y or TT RS stock 60-130 with trap.
2. Audizine t-970961 and t-932980: the actual Dragy screenshots (60-130, trap, slope, DA).
3. Car and Driver original pages for 2017 RS3, 2018 TT RS and 2022 RS3: confirm 0-60 / 0-130 per test.

---

## 4. Catalog (shape of `outputs/parts-catalog.json`, extended)

**Field notes.** `variant_id` is prefixed `25t_` so ids stay globally unique (plan §4.2, `part_likes`). `price_usd` = the listed retail price on 2026-11-30 at the named retailer, `null` where I couldn't see one. `gain` is the vendor's stated figure, **unverified**, with its basis. `link` = [F] fetched OK, [S] search-result URL only. **Only the [F] link passes the `vendor-link-qa.md` bar today** ("fetched and confirmed HTTP 200"). Every [S] link needs the human/browser QA pass before K2 can be ticked.

### 4.1 Summary table

| slot_key | variant_id | brand (4.0T overlap?) | product | price_usd (retailer) | stated gain (basis) | fitment | link |
|---|---|---|---|---|---|---|---|
| `ecu_s1` | `25t_apr_s1_8y` | APR ✔ | ECU Upgrade 2.5T EA855 EVO 8Y, Stage 1 | 1078.95 (a reseller, sold out; retailer not pinned in snippet) | up to 524 hp / 506 lb-ft, "+119 AWHP / +135 AWFT-LBS" (reseller copy). APR's page cites 459–542 hp range | RS3 8Y | [S] [goapr](https://goapr.com/ECU-25T-EA855-EVO-8Y) |
| `ecu_s1` | `25t_uni_s1_8v` | Unitronic ✔ | Stage 1 (91 oct) | null | 476 hp / 469 lb-ft crank vs 400/354 | RS3 8V, TT RS 8S | [S] [Unitronic](https://www.getunitronic.com/ecu-tuning/Audi-RS3-8V-25TFSI-2018-2018-stage1) |
| `ecu_s1` | `25t_uni_s1p_8v` | Unitronic ✔ | Stage 1+ (93 oct / E85 variant) | null | 505 hp / 496 lb-ft crank | RS3 8V, TT RS 8S | [S] [Unitronic](https://www.getunitronic.com/ecu-tuning/audi-rs3-2019-stage1plus) |
| `ecu_s1` | `25t_uni_s1_8y` | Unitronic ✔ | Stage 1, 8Y | null | not captured | RS3 8Y | [S] [Unitronic](https://www.getunitronic.com/ecu-tuning/audi-rs3-8y-stage1) |
| `ecu_s2` | `25t_apr_s2_8y` | APR ✔ | Stage 2 (needs APR intake + intercooler) | null | up to 550 hp / 511 lb-ft, "+153 AWHP / +141" | RS3 8Y | [S] [goapr](https://goapr.com/ECU-25T-EA855-EVO-8Y) |
| `ecu_s2` | `25t_uni_s2_8v` | Unitronic ✔ | Stage 2 (hardware + Stage 2 TCU required) | null | +154 hp / +173 lb-ft (reseller). ≈554/527 total is my arithmetic | RS3 8V, TT RS 8S | [S] [Unitronic](https://www.getunitronic.com/ecu-tuning/Audi-RS3-8V-25TFSI-2018-2018-stage2) |
| `ecu_s2` | `25t_uni_s2_8y` | Unitronic ✔ | Stage 2, 8Y | null | 565 hp / 506 lb-ft vs 401/369 | RS3 8Y | [S] [Unitronic](https://www.getunitronic.com/ecu-tuning/audi-rs3-8y-stage2) |
| `ecu_s2` | `25t_ie_s2` | IE ✔ | IE Stage 2 Performance Tune (pairs with IE 3.5" DP) | null | not captured | RS3 8V / TT RS (per ECS) | [S] [ECS](https://www.ecstuning.com/b-integrated-engineering-parts/stage-2-ie-performance-tune/iesocqo2/) |
| `turbo_upgrade` | `25t_srm_gtx3582` | **SRM ✔** | Stage 3 Hybrid Turbo GTX3582 ("GTX35 Gen 2 hybrid", stock housing) | **5200.00 (USP Motorsports)** | "850BHP" (vendor) | RS3 8V 2017–2020, TT RS 8S 2018–2022 | **[F]** [USP](https://www.uspmotorsports.com/SRM-Stage-3-Hybrid-Turbo-Upgrade-GTX3582-For-Audi-8V-RS3-and-8S-TTRS.html) |
| `turbo_upgrade` | `25t_tte600` | — | TTE600 Race Hybrid | 3544 to 3768.79 (two US listings; USP one of them) | "600+HP" | RS3 8V / 8Y | [S] [USP](https://www.uspmotorsports.com/product/tte600-5654-race-evo-turbocharger-upgrade-for-8v8y-audi-rs3-25tfsi-75771296) |
| `turbo_upgrade` | `25t_tte700` | — | TTE700 hybrid | 4482.13 (Vivid, remanufactured) | 600–700+ hp | RS3 8V.2 / 8Y, TT RS 8S (DAZA/DNWA) | [S] [futurez fitment](https://www.futurez.fi/en/shop/engine-bay/turbo-parts/turbos/tte700-turbocharger-audi-rs3-tt-rs-2-5-tfsi-daza-dnwa) |
| `turbo_upgrade` | `25t_tte777` | — | TTE777 EVO | null | "over 750hp" / "up to 850HP" | RS3 8V.5 / 8Y, TT RS 8S | [S] [All-Stars](https://www.all-stars-motorsport.com/en/engine/13779-tte777-turbo-for-audi-rs3-8v5-rs3-8y-ttrs-8s-tte777-z-0000000085104.html) |
| `turbo_upgrade` | `25t_ims780hs` | (Xona CHRA ✔ component) | IROZ IMS780HS hybrid, Xona centre cartridge | 4950.00 (EuroCode Tuning) | not captured | RS3 8V / TT RS 8S facelift (DAZA/DNWA) | [S] [EuroCode](https://www.ecodetuning.com/iroz-motorsport-ims780hs-hybrid-turbo-facelift-rs3-ttrs-8v-8s-daza-dnwa.html) |
| `turbo_upgrade` | `25t_apr_dtr8563` | APR ✔ | **Stage 3** DTR8563 Turbocharger System (full-frame) | null (UroTuning 429) | "up to 740 HP" (Audizine thread title, t-879411) | RS3 8V, TT RS 8S | [S] [UroTuning](https://urotuning.com/products/apr-stage-3-dtr8563-turbocharger-system-audi-2-5t-8v-rs3-mk3-tt-rs-t4100004) |
| `turbo_upgrade` | `25t_jdy_x3c` | (Xona ✔ component) | JDY V2 Xona X3C plug-and-play kit (44 mm EWG) | 6499.00 (ORT Motorsport) | "up to 1100HP" | RS3 8V.2, TT RS 8S (DAZA/DNWA) | [S] [ORT](https://ortmotorsport.com/products/jdy-performance-v2-xona-x3c-plug-amp-play-turbo-kit-for-audi-rs3-8v-2-ttrs-8s-daza-dnwa) |
| `turbo_upgrade` | `25t_ims_ff_xona` | (Xona ✔ component) | IROZ IMS Full Frame Xona kit (850S–1150R, .82 A/R) | null (quote) | not stated | RS3 8V, TT RS 8S | [S] [USP](https://www.uspmotorsports.com/product/ims-full-frame-xona-turbo-kit-for-8v8s-audi-rs3ttrs-25tfsi-75796815) |
| `port_inj` | `25t_034_mpi` | 034 ✔ | MPI/LPI Fuel Injector Upgrade Kit, DAZA (034-106-3039) | null | needs "Stage 2 file requiring MPI" | 2.5 TFSI EVO DAZA | [S] [UroTuning](https://urotuning.com/products/034-lpi-fuel-injector-upgrade-kit-audi-2-5-tfsi-evo-daza) |
| `port_inj` | `25t_uni_mpi` | Unitronic ✔ | MPI Upgrade Kit UH005-FLA (Bosch EV14) | null | "full E85 support w/ Unitronic Stage 2" | 2.5 TFSI EVO | [S] [UroTuning](https://www.urotuning.com/products/unitronic-mpi-port-injector-upgrade-kit-for-2-5tfsi-evo-uh005-fla) |
| `hpfp` | `25t_autotech_hpfp` | Autotech ✔ | High-volume fuel pump upgrade kit ("Gen2 2.0TFSI/2.5T/3.0T/4.0T") | null | — | **EVO fitment unverified** (the "2.5T" may mean the older 8J/8P engine) ⚑ | [S] [CTS](https://ctsturbo.com/product/autotech-high-volume-fuel-pump-upgrade-kit-for-gen2-2-0tfsi-2-5t-3-0t-4-0t-5-0l/) (same URL as our 4.0T catalog) |
| `cai` | `25t_ie_cai` | IE ✔ | Carbon Fiber Intake IEINCQ1 | 1494.99 (one retailer) | — | RS3 8V DAZA, RS3 8Y, TT RS 8S | [S] [IE](https://www.performancebyie.com/ie-rs3-ttrs-cold-air-intake) |
| `cai` | `25t_eventuri_8y` | Eventuri ✔ | Carbon intake, RS3 8Y | 1895 (10 Second Racing) | flow 530 → 840 CFM (vendor) | RS3 8Y | [S] [10SR](https://10secondracing.com/products/eventuri®-20-23-audi-rs3-8y-carbon-fiber-cold-air-intake-system) |
| `cai` | `25t_eventuri_8v` | Eventuri ✔ | Stage 3 carbon intake, RS3 8V Gen2 / TT RS | null (UK £1,800 inc VAT) | — | RS3 8V Gen2, TT RS 8S (DAZA/DNWA) | [S] [Evasive](https://www.evasivemotorsports.com/store/product/eventuri-black-carbon-intake-stage-3-audi-rs3-8v-gen-2-ttrs-8s-daza-and-dnwa-engines/) |
| `cai` | `25t_034_cai` | 034 ✔ | Carbon fiber intake 034-108-1010 | null | — | RS3 8V (8Y not stated) | [S] [034](https://www.034motorsport.com/audi/rs3/8v/2-5-tfsi/engine-performance.html) |
| `intercooler` | `25t_wagner_evo1` | Wagner ✔ | EVO1 Competition Intercooler Kit 200001107 | 1020.00 (Black Forest Industries; ECS same) | — | RS3 8V / 8Y, TT RS 8S | [S] [BFI](https://blackforestindustries.com/products/wagner-tuning-evo1-competition-intercooler-kit-for-audi-8v-8y-rs3-8s-ttrs-2-5tfsi) |
| `intercooler` | `25t_wagner_evo3_ttrs` | Wagner ✔ | EVO3 Competition Intercooler 200001136.S | 1830.00 (UroTuning) | — | TT RS 8S | [S] [UroTuning](https://www.urotuning.com/products/competition-intercooler-evo3-x-audi-ttrs-8s-200001136-s) |
| `intercooler` | `25t_ie_fds` | IE ✔ | FDS Intercooler IETPCQ1 | 1044.99 to 2039.95 (two retailers) | — | RS3 8V, RS3 8Y (ROW needs US crash bar) | [S] [UroTuning](https://www.urotuning.com/products/integrated-engineering-fds-intercooler-audi-rs3-ttrs-2-5-tfsi-ietpcq1) |
| `downpipe` | `25t_milltek_dp` | Milltek ✔ | Large-bore downpipe + hi-flow sports cat (Stage 2 tune required) | 1955.96 (Fast Tuning Store) | — | RS3 8V, RS3 8Y | [S] [FTS](https://www.fastuningstore.com/collections/all/products/milltek-large-bore-downpipe-and-hi-flow-sports-cat-audi-8v-8y-rs3) |
| `catback` | `25t_awe_sp_8y` | AWE ✔ | SwitchPath cat-back | 2685.00 (ORT Motorsport; 90 Racing same) | — | RS3 8Y 2022–23 | [S] [ORT](https://ortmotorsport.com/products/awe-tuning-audi-22-23-8y-rs3-cat-back-switchpath-exhaust-no-tips) |
| `catback` | `25t_milltek_cb_8v` | Milltek ✔ | Cat-back SSXAU799 | 2426.40 (EQ Tuning) | — | RS3 8V | [S] [EQ](https://eqtuning.com/products/milltek-cat-back-exhaust-system-8v-rs3-2-5t) |
| `catback` | `25t_milltek_cb_8y` | Milltek ✔ | Cat-back, non-resonated race | 3697.92 (BMP, sold out) | — | RS3 8Y | [S] [BMP](https://www.bmptuning.com/products/milltek-catback-exhaust-8y-rs3) |
| `catback` | `25t_akra_evo_8yfl` | Akrapovič ✔ | Evolution Line titanium cat-back (needs control kit P-HF1636/P-HF1431) | 7541 (SP Power and others) | — | RS3 sedan 8Y facelift 2025+ | [S] [One Fast Shop](https://onefastshop.com/products/akrapovic-evolution-cat-back-exhaust-2025-audi-rs3-titanium) |
| `dsg_tune` | `25t_uni_tcu_8v` | Unitronic ✔ | DQ500 TCU software (Stage 1/2) | 550.00 (NGP Racing, sale) | — | RS3 8V, TT RS 8S | [S] [NGP](https://store.ngpracing.com/products/unitronic-mqb-dq500-dsg-performance-tcu-software) |
| `dsg_tune` | `25t_uni_tcu_8y` | Unitronic ✔ | Stage 1 DSG TCU, 8Y (Stage 2/3 "in development" per Unitronic) | 850.00 (Foreign Automotive) | — | RS3 8Y 2022–24 | [S] [Foreign Automotive](https://foreignautomotive.ca/products/unitronic-audi-rs-3-2-5tfsi-evo-8y-stage-1-dsg-91oct) |
| `motor_mounts` | `25t_034_mm` | 034 ✔ | StreetSport engine/trans mount pair 034-509-5032 | null | — | RS3 8V, TT RS 8S; retailers also list 8Y ⚑ | [S] [BMP](https://bmptuning.com/products/034-motorsport-streetsport-engine-mount-kit-8v-rs3-8s-tt-rs) |

### 4.2 JSON shape (two rows shown; the rest map 1:1 from the table)

```json
[
  {
    "slot_key": "turbo_upgrade", "category": "Turbos", "slot_name": "Turbo Upgrade",
    "variant_id": "25t_srm_gtx3582", "brand": "SRM", "product_name": "Stage 3 Hybrid GTX3582",
    "price_usd": 5200.00, "price_seen": {"date": "2026-11-30", "retailer": "USP Motorsports"},
    "turbo_class": "hybrid",
    "gain": {"hp": null, "torque": null, "claim": "850BHP capable", "basis": "vendor capacity claim", "source": "https://www.uspmotorsports.com/SRM-Stage-3-Hybrid-Turbo-Upgrade-GTX3582-For-Audi-8V-RS3-and-8S-TTRS.html"},
    "fitment": {"chassis": ["RS3 8V", "TT RS 8S"], "years": "2017-2020 / 2018-2022", "engine": "DAZA", "drivetrain": "awd-haldex", "trans": "DQ500"},
    "vendor_url": "https://www.uspmotorsports.com/SRM-Stage-3-Hybrid-Turbo-Upgrade-GTX3582-For-Audi-8V-RS3-and-8S-TTRS.html",
    "link_status": "fetched-200"
  },
  {
    "slot_key": "ecu_s2", "category": "Engine", "slot_name": "Stage 2 ECU Tune",
    "variant_id": "25t_uni_s2_8y", "brand": "Unitronic", "product_name": "Stage 2 (8Y)",
    "price_usd": null, "price_seen": {"date": "2026-11-30", "retailer": null},
    "gain": {"hp": 565, "torque": 506, "basis": "crank, vendor-stated total", "stock_ref": {"hp": 401, "torque": 369}, "source": "https://www.getunitronic.com/ecu-tuning/audi-rs3-8y-stage2"},
    "fitment": {"chassis": ["RS3 8Y"], "years": "2022+", "engine": "DAZA", "drivetrain": "awd-torque-splitter", "trans": "7sp DCT (DQ500/DQ501 conflict)"},
    "vendor_url": "https://www.getunitronic.com/ecu-tuning/audi-rs3-8y-stage2",
    "link_status": "search-only"
  }
]
```
**Proposed new fields for Jun's registry** (no change to the 4.0T file): `price_seen`, `turbo_class`, `gain.basis`, `fitment.engine`, `fitment.drivetrain`, `link_status`. Port count doesn't apply to the 2.5T (that's a B58 field).

### 4.3 Catalog gaps
- No flex-fuel kit sourced. On the 2.5T, "E85" mostly means Stage 1+ E85 maps and MPI kits, but a flex sensor kit for the 8V/8Y wasn't found.
- No LPFP data. One retailer says the RS3/TT RS pumps are "quite capable" stock [S]. A tuner should confirm the limit for full E85 on a hybrid.
- No COBB (we carry COBB for the 4.0T). I found no COBB 2.5T EVO product.
- Prices are missing for about half the rows, mostly because vendor sites block automated fetches.

---

## 5. Legal flags (for counsel, PX-6)
1. **Emissions.** Downpipes are listed as needing "Stage 2" or "track use only" (the Milltek race-cat listing). That's the same issue as the 4.0T catalog and `legal/terms.md` reviewer note 2.
2. **Naming.** Use a nominative board name ("Audi 2.5T board"), no Audi rings or "RS" logos. Vendor stage names ("APR Stage 3") are product names and should be shown as the vendor's label, not as our class.
3. **Seed data.** The 60-130 Database is a third party's compilation. Permission is needed first (K1/PX-4), as with D4.

---

## 6. Verdict: does this change the §1 order?

**Superseded: the 2.5T is now #4** (PX-1 resolved 2026-11-30: S58 → B58 → 2.5T; plan §1). §1.1 check 1 failed (the Audizine Database is dormant, Dani §6); check 2 (this doc) passed. **Return path (plan §1.1):** the 2.5T can move up to #3, ahead of the B58, if either (1) "Audizine's Official 60-130 and Standing Mile List" has ≥15 RS3/TT RS rows with a 60-130, a post in the last 12 months and a reachable maintainer, or (2) at G1 `platform_requested` shows at least as many 2.5T as B58 requests. Either goes to Darrell as a PX-1 amendment, not an automatic swap. The original findings stand: check 2 passes on ladder (with corrections) and vendors (10 brands ≥ 6). The population proxy is weak but named, and it matches the existing Market = 2.

**Two things got harder than the plan assumed:**
1. **K3 anchors are thin.** Only the 8V has a two-source 60-130. The 8Y (the car people are buying now) and the TT RS have none. Without seed rows, the 2.5T would launch on "fallback constants, always wide." That makes the Database thread **more** decisive, because it's both the seed and the anchor source.
2. **The 8Y is a third drivetrain.** There's Haldex (8V/8S), RS Torque Splitter (8Y), plus the 4.0T Torsen. Priya's "own constants" point is right, and the 8Y may need its own loss constants or at least a `gen` filter. That adds a little build cost, and it doesn't change the order.

***Judgement:*** the S58 moving to #2 costs us nothing on anchors, because the S58's are equally thin (see `catalog-s58.md` §3).
