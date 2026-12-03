# Catalog research: BMW S58 — G80 M3, G82/G83 M4, G87 M2, F97 X3 M, F98 X4 M

Owner: Marcus (BizDev) · 2026-11-30 · Plan refs: `specs/platform-expansion-plan.md` §2.2 (DCT question), §5 K2/K3 and S58 extras, §8.
Status: **desk research, draft.** Darrell approved starting ahead of G0 (2026-11-30). Nothing sent, nobody contacted, no accounts, no sign-ups.

**How to read this.** All sources accessed 2026-11-30. Turner Motorsport, bootmod3.com, Vivid Racing, ORT Motorsport and burgertuning.com all returned **403 or 429** to automated fetches, and Bimmerpost and SpoolStreet were already known to block us. So nearly everything below is **[S]**: taken from the search-result text of the cited page, not from a page I opened. **[F]** = fetched and read. ***Judgement*** marks my assessment. Prices are **as listed by the named retailer on 2026-11-30**.

---

## 0. The answer

| Question | Answer |
|---|---|
| **4.0T catalog brands that sell S58 parts** | **6 with an S58-specific product found:** AWE, Eventuri, Wagner, Milltek, Akrapovič, ARM Motorsports. Plus **ECS Tuning** (retailer, sells the S58 range), and **Garrett** and **Turbosmart** as components inside S58 single-turbo kits (Garrett G40-1150, which is in our 4.0T catalog, is an RK Autowerks turbo option; Turbosmart 45 mm wastegates are in the same kit). **Total 9 if you count the retailer and components.** **Not found for the S58:** APR, COBB, Unitronic, 034, SRM, IE (one ECS page hints at an IE tune near S58 results, unconfirmed), Mishimoto (only F8X parts found). Suspension, brake and tyre brands (KW, Bilstein, Brembo, Michelin…) were not checked, since they're generic. |
| **Stage ladder** | Stage 1 flash (bootmod3 / MHD, or JB4 piggyback) → Stage 2 (adds downpipes) → E-blend flex fuel (flex kit + low-pressure fuel upgrades) → port injection → turbo. Same structure as the 4.0T. |
| **Turbo classes** | **Ruled in plan §2.3 (by turbo-model list):** `stock` = factory twins / `upgraded` = Pure Stage 2, Stage 2+, CTS Stage 2 / `big` = Pure1000, stock-location twin kits rated ≥1,000 hp, full-frame twin (Turner "Big Boost"), every single (RK Autowerks, DOC Race, KLM). |
| **Transmissions (resolves §2.2)** | **No DCT on any S58 car.** G80/G82 base: **6-speed manual**, RWD. G80/G82 Competition (RWD and xDrive): **ZF 8-speed M Steptronic**. G87 M2: **6MT or 8-speed auto**. F97/F98: **8-speed auto, xDrive**. Priya's call in §2.2 is correct: the DCT was the F8x/S55. The filter is `manual` vs `auto`. |
| **xDrive / RWD split** | G80/G82/G83: RWD (manual or auto Competition) **and** M xDrive (Competition, auto only). G87 M2: RWD only through MY2026. **New: a 2027 M2 with M xDrive (auto only) launches late summer 2026.** F97/F98: xDrive only. **So every chassis except the X3M/X4M has both drivetrains, or soon will.** |

**Biggest gap: no clean owner Dragy stock 60-130 for any S58 model.** The only 60-130 anchor is a single magazine derivation (M3 Competition xDrive). See §3.

---

## 1. Platform facts

| Model | Ratings (US) | Trans | Drive | Source |
|---|---|---|---|---|
| G80 M3 / G82 M4 base | 473 hp / 406 lb-ft (550 Nm) | 6MT only | RWD | [BMW USA press, 2021 M3/M4](https://www.press.bmwgroup.com/usa/article/detail/T0317577EN_US/the-new-2021-bmw-m3-sedan-and-m4-coupe) [S]; [BMW M: manual is ZF, no M xDrive with manual](https://www.bmw-m.com/en/topics/magazine-article-pool/bmw-m3-m4-stickshift.html) [S] |
| G80 / G82 / G83 Competition | 503 hp / 479 lb-ft (650 Nm). MY2025 LCI Competition xDrive got more power (Edmunds: "extra power"); **the LCI figure isn't sourced this session** ⚑ | 8-speed M Steptronic (ZF) | RWD, or M xDrive from MY2022 | same BMW press [S]; [BMW USA M4 Competition Convertible M xDrive](https://press.bmwgroup.com/usa/article/detail/T0333478EN_US/the-new-bmw-m4-competition-convertible-with-m-xdrive) [S]; [Edmunds 2025](https://edmunds.com/car-news/2025-bmw-m3-competition-xdrive-track-tested.html) [S] |
| G87 M2 (MY2023–24) | 453 hp | 6MT or 8AT | RWD | [CarBuzz](https://carbuzz.com/news/bmw-m2-debuts-with-453-hp-rwd-and-manual-gearbox) [S] |
| G87 M2 (MY2025+) | 473 hp; 406 lb-ft (MT), 443 lb-ft (AT) | 6MT or 8AT | RWD | [BMW USA, 2025 M2](https://www.press.bmwgroup.com/usa/article/detail/T0443102EN_US/new-2025-bmw-m2) [S]; [BMW Canada](https://www.press.bmwgroup.com/canada/article/detail/T0443109EN/the-new-2025-bmw-m2) [S]; [J.D. Power](https://www.jdpower.com/cars/2025/bmw/m2) [S] |
| G87 M2 M xDrive (MY2027) | 473 hp, 443 lb-ft | 8-speed M Steptronic standard (auto only) | M xDrive (rear-biased) | [BMW USA](https://press.bmwgroup.com/usa/article/detail/T0458269EN_US/the-new-bmw-m2-with-m-xdrive) [S]; [Bimmerfile, 2 Jun 2026](https://www.bimmerfile.com/2026/06/02/2027-bmw-m2-with-m-xdrive-is-here-quicker-heavier-and-auto-only/) [S] |
| F97 X3 M / F98 X4 M | Launch: 473 / 503 (Comp) hp, 442 lb-ft. MY2022 LCI: 473 hp / 457 lb-ft, Comp 503 hp / 479 lb-ft | 8-speed auto | M xDrive | [BMW USA 2020 launch](https://www.press.bmwgroup.com/usa/article/detail/T0291875EN_US/the-first-ever-2020-bmw-x3-m-and-bmw-x4-m) [S]; [BMW USA LCI, Jun 2021](https://www.press.bmwgroup.com/usa/article/detail/T0334899EN_US/the-new-bmw-x3-m-competition-and-the-new-bmw-x4-m-competition) [S]; [Digital Trends](https://digitaltrends.com/cars/2020-bmw-x3-m-x4-m-first-drive-review) [S] |

**Filters the S58 board needs (K5, *judgement*):** `drivetrain` (rwd / xdrive), `trans` (manual / auto), `chassis` (sedan/coupe/convertible/M2/SUV), and probably `weight class`, because the X3M/X4M are about 4,500 lb and the M2 is about 3,800 lb. ***Judgement:*** M2, M3/M4 and X3M/X4M on one board with chassis as a filter works for tuned cars, but stock anchors must be per model.

**Population.** No new data beyond my 29 Nov doc. **Correction to flag:** I wrote there that "~71,500 were full M cars" in 2025 (citing Carscoops). Bimmerlife and BMWBLOG instead report **~71,500 M3 units** globally in 2025 ([Bimmerlife, 20 Jan 2026](https://bimmerlife.com/2026/01/20/bmw-sold-more-than-71000-m3s-in-2025) [S]; [BMWBLOG](https://www.bmwblog.com/2026/01/19/bmw-m3-record-sales-2025/) [S]). These conflict. A human should read the [BMW Group release](https://www.press.bmwgroup.com/global/article/detail/T0454862EN/continued-growth-for-performance-cars:-bmw-m-gmbh-marks-14th-consecutive-record-year). The US ">72,000 M vehicles" figure still includes M Performance cars. The order doesn't depend on it.

---

## 2. Stage ladder and turbo classes

| Rung | On the S58 | Evidence |
|---|---|---|
| Stage 1 | Flash: bootmod3 (G8x needs a Femto unlock) or MHD. Or piggyback: JB4, Dinan PCU | [UroTuning bm3](https://urotuning.com/products/bootmod3-s58-bmw-f97-f98-g80-g82-x3m-x4m-m3-m4-tune) [S]; [Turner JB4](https://www.turnermotorsport.com/p-11040145-s58-jb4-tuner-for-2021-bmw-g80-m3-g82-g83-m4/) [S] |
| Stage 2 | Adds downpipes ("a downpipe is required for Stage 2 tuning") | [BimmerTrend S58 Stage 2 kit](https://bimmertrend.com/products/s58-stage-2-starter-kit) [S] |
| E-blend | Flex fuel kit + low-pressure fuel help (JB4 fuel-pressure kit). bm3 OTS maps go to E30/E50 | [Turner flex kit](https://www.turnermotorsport.com/p-8061332-s58-flex-fuel-kit-g8x/) [S]; bm3 X3M/X4M OTS gains listing (below) [S] |
| Port injection | Bolt-on PI kits (Precision Raceworks, PFS) | §4 |
| Turbo: upgraded stock-location | Pure Stage 2 / 2+ (fits F97/F98/G80/G82/G87), CTS Stage 2 ("900whp-capable") | [Turner Pure 2+](https://www.turnermotorsport.com/p-28803218-pure-turbos-s58-stg2-upgraded-turbo/) [S]; [Vivid CTS blog](https://vividracing.com/blog/new-900whp-capable-bmw-s58-stage-2-turbos-from-cts-turbo) [S] |
| Turbo: big | Full-frame twin (Turner S58BBT1000 "Big Boost"), stock-location 1000+ hp twins, and single kits (RK Autowerks, DOC Race, KLM) | §4 |

**Class-rule problem for Priya (K5).** "Stock-location" no longer means "small". Pure1000 ("900+ WHP") and Turner's "stock-location 1000+ hp twin kit" both bolt into the factory location. ***Judgement:*** define classes by **turbo SKU list** (the way `REC_HYBRID_TURBOS` / `REC_BIG_SINGLE_TURBOS` work for the 4.0T), not by location. Proposed: `upgraded` = Pure Stage 2, Stage 2+, CTS Stage 2. `big` = Pure1000, any stock-location kit rated ≥1000 hp, any full-frame twin, any single. **Ruled 2026-11-30 (plan §2.3): adopted as proposed**, class ids `stock` / `upgraded` / `big`. Turbo rows in §4 now carry `turbo_class`.

**A "Stock motor" marker matters on this platform.** A forum record claim is "Stock Motor and Clutches… 5.28 [60-130]" on aftermarket turbos + E85 + meth ([Bimmerpost F30-area archive](https://f30.bimmerpost.com/forums/archive/index.php/f-888-p-6.html)) [S]. ***Judgement:*** an `engine_internals: stock | built` field would be welcome here (also useful on the 4.0T).

---

## 3. K3 stock anchors

Basis key as in `p1-11-stock-figures.md` (MAG / DRAGY / DER).

| Model | 60-130 evidence | ET / trap evidence | Proposed | ≥2 sources? |
|---|---|---|---|---|
| **M3 Competition xDrive** (503 hp) | **MAG** C&D (MY2023 car): 0-60 2.8, 0-100 7.0, 0-130 12.3, rollout omitted → **derived 9.5**. The search text attributes this to a Carscoops repost (`carscoops.com/?p=2654760`), but that URL resolved to an unrelated article when I fetched it [S, attribution unconfirmed ⚑]. Corroboration of the 2.8 only: C&D's M4 Comp xDrive also ran 2.8 ([Carscoops, Jun 2022](https://www.carscoops.com/2022/06/bmw-m4-competition-xdrive-hits-60-mph-in-just-2-8-seconds-in-car-and-driver-testing/)) [S]. No owner Dragy found | C&D **11.0 @ 124** [S]. Edmunds MY2025 (more power) **11.1 @ 124** ([Edmunds](https://edmunds.com/car-news/2025-bmw-m3-competition-xdrive-track-tested.html)) [S]. Carwow: 11.3 ([CarAdvice](https://www.caradvice.com.au/news/2022-bmw-m3-competition-rear-drive-and-xdrive-go-head-to-head/)) [S]; stock xDrive 11.2 in another Carwow run ([Bimmerpost](https://g80.bimmerpost.com/forums/showthread.php?p=28452904)) [S] | 60-130 **≈9.5 MAG** (owner-basis will be quicker; P1-11 found −0.94 s on the 4.0T and −0.6 s on the RS3 8V). ET 11.0, trap 124 | 60-130: **no (1)** ⚑. ET/trap: **yes** |
| **M3 Competition RWD** | None | Carwow 11.6 (same CarAdvice piece) [S]. MT "M3 Competition" 3.0 / **11.1 @ 124.7** ([Magzter/MT](https://magzter.com/nb/stories/Automotive/Motor-Trend/Finalists)) [S], drivetrain not stated ⚑ | No 60-130. ET ≈11.4, trap ≈124 (***low***) | **no** ⚑ |
| **M3 / M4 base 6MT RWD** (473 hp) | None | C&D M3 manual 3.9 / **12.2 @ 117** ([Magzter/C&D](https://magzter.com/stories/automotive/Car-and-Driver/2022-BMW-M3)) [S]. C&D M4 manual 3.8 / 12.1 (Carscoops) [S]; 0-60specs lists 12.0 @ 121 for a C&D 2021 M4 ([0-60specs](https://www.0-60specs.com/bmw/m4-0-60-times)) [S] | ET 12.1, trap 117–121 (conflict) | ET: yes. Trap: **conflict** ⚑ |
| **M4 Competition xDrive** | None | C&D 0-60 2.8 (Carscoops, above) [S]. Edmunds "AWD M4 Competition" 3.7 / 11.6 @ 122.7 ([Edmunds](https://edmunds.com/car-news/2021-bmw-m4-we-drive-bmws-new-503-hp-coupe.html)) [S], *labelled 2021, before US xDrive, so possibly a Euro car* ⚑ | Use M3 Comp xDrive ±weight (***assumption***) | **no** ⚑ |
| **G87 M2 auto** | **DRAGY** one owner: **8.9 s on a 1% uphill, full tank**, estimating 8.5 on flat ground ([Bimmerpost G87](https://g87.bimmerpost.com/forums/showthread.php?p=31943913)) [S]. Transmission not stated | C&D auto 3.5 / **11.7 @ 122** ([Yahoo/C&D](https://autos.yahoo.com/2023-bmw-m2-adopts-potent-220100301.html)) [S]. Carwow 3.87 / **11.97 @ ~120** ([BMWBLOG](https://www.bmwblog.com/2023/07/06/bmw-m2-g87-m3-g80-drag-race/)) [S] | 60-130 **≈8.5–8.9** (one source). ET 11.8, trap 121 | 60-130: **no (1)** ⚑. ET/trap: **yes** |
| **G87 M2 manual** | None | C&D 4.1 / **12.3 @ 119** ([Yahoo/C&D comparison](https://news.yahoo.com/performance-coupe-showdown-2023-bmw-130000173.html)) [S]. C&D 3.9 / 12.2 @ 118 (same first article, likely the manual) [S] | ET 12.25, trap 118.5 | ET/trap: **yes** |
| **X3 M Competition** | None. DragTimes stock X3M Comp has VBOX 60-130 = 0.000 ([DragTimes](https://www.dragtimes.com/BMW-X3-M-Timeslip-31469.html)) [S] | C&D 2020: 3.3 / **11.6 @ 119** ([Bimmerlife](https://bimmerlife.com/2019/11/16/how-fast-is-the-x3-m/)) **[F]**. Edmunds 2020: 3.8 / **11.9 @ 116.4** [S]. C&D 2023 (via 0-60specs): 3.2 / 11.5 @ 119 [S]. DragTimes slip ≈12.0 @ ≈117 at **7,629 ft DA** (exclude) [S] | ET 11.6, trap 119 | 60-130: **no (0)** ⚑. ET/trap: **yes** |
| **X4 M Competition** | None | C&D 0-60 3.3 only (Bimmerlife) **[F]** | Use X3M (***assumption***, near-identical drivetrain) | **no** ⚑ |
| **M2 M xDrive (2027)** | None | BMWBLOG cites 0-60 3.6 (US testing) [S] | — | **no** |

**Owner reference points that are NOT stock:** Vargas Turbo Tech G8x claim 6.10 s (Aug 2021); an MHD + JB4 Pro G82 Comp xDrive at 5.67 s; "plenty of people… break into the 6's on 60-130 stock turbo" with custom tunes ([Bimmerpost](https://g80.bimmerpost.com/forums/showthread.php?p=27946576); [archive](https://f30.bimmerpost.com/forums/archive/index.php/f-888-p-6.html)) [S]. These are useful for the plausibility band (K4), never as anchors, and any display carries `▲ CLAIM`.

**What a human must check (logged-out, read-only):**
1. **SpoolStreet Record Book**, 60-130 category: does it have a *stock* class with Dragy proof? (Already §8 item 6.)
2. Bimmerpost G80 and G87: the official 60-130 thread that posters reference but that I couldn't find by search. Look for stock rows with trap.
3. Car and Driver originals for M3 Comp xDrive, M4 manual and X3M Comp: copy 0-60 and 0-130 from the same test, to give two MAG derivations per model.
4. Dragy's own app leaderboard (logged-out view, if there is one): stock S58 entries. Don't sign in.

***Judgement:*** the S58's anchors are no better than the 2.5T's. The S58 has ~3–4 sourced ET/trap pairs per model but only **one** 60-130 (magazine-derived). Tuner-seeded customer cars (my 29 Nov §6) would fix calibration faster than any public source.

---

## 4. Catalog (shape of `outputs/parts-catalog.json`, extended)

Same conventions as `catalog-25t.md` §4: ids prefixed `s58_`. `price_usd` = the named retailer's listed price on 2026-11-30. Gains are vendor-stated and **unverified**. **No link was fetched successfully, so all are [S] and none passes the `vendor-link-qa.md` bar yet.**

| slot_key | variant_id | brand (4.0T overlap?) | product | price_usd (retailer) | stated gain (basis) | fitment | link |
|---|---|---|---|---|---|---|---|
| `ecu_s1` | `s58_bm3` | — | bootmod3 S58 licence (OTS Stage 1/2 maps included) | 595.00 (Kies Motorsports) | X3M/X4M OTS: Stage 1 ACN91 **11% HP / 25% TQ** … E30 **31% HP**; Stage 2 ACN91 **13% HP** … E30/race gas **33% HP / 44% TQ**, E50 37% HP. Forum consensus: marketed as crank % | F97, F98, G80, G82, G87. **Femto unlock required on G8x** | [S] [bootmod3](https://bootmod3.com/products/bootmod3-s58-bmw-f97-f98-x3m-x4m-competition-tune) |
| `ecu_s1` | `s58_mhd` | — | MHD S58 flasher | null | not captured | S58 (pre-06/2020 unlocker per Turner) | [S] [MHD](https://www.mhdtuning.com) |
| `ecu_s1` | `s58_jb4` | — | Burger Motorsports S58 JB4 (piggyback) | 799.00 (Turner) | "80whp/100wtq on pump" (ECS copy); Turner "up to 60 whp" on stock cars. **Sources disagree** ⚑ | G80, G82/83, G87 (**off-road only, not CA; emissions waiver required**) | [S] [Turner](https://www.turnermotorsport.com/p-11040145-s58-jb4-tuner-for-2021-bmw-g80-m3-g82-g83-m4/) |
| `ecu_s1` | `s58_dinan_pcu` | — | Dinan PCU | null | "60–75 WHP/WTQ" | S58 applications | [S] [ECS S58 software](https://www.ecstuning.com/BMW-G80-M3-S58_3.0L/Engine/Performance/Software/) |
| `ecu_s2` | `s58_bm3_s2` | — | bootmod3 OTS Stage 2 (same licence; needs downpipes) | 0 (incl. in `s58_bm3`) | see `s58_bm3` | as `s58_bm3` | [S] as above |
| `turbo_upgrade` | `s58_pure_s2p` | — | Pure Turbos Stage 2+ (upgraded stock-location twins) · `turbo_class: upgraded` | **6495.00 (Turner)**; 4995.00 (FFP); 3995.00 (UroTuning). **Spread is large** ⚑ | "900+ whp with supporting mods" (Turner) / "1000+ WHP, custom tune" (Uro) | F97, F98, G80, G82, G87 | [S] [Turner](https://www.turnermotorsport.com/p-28803218-pure-turbos-s58-stg2-upgraded-turbo/) |
| `turbo_upgrade` | `s58_pure_s2` | — | Pure Turbos Stage 2 (non-plus) · `turbo_class: upgraded` | null (no listing found) ⚑ | — | — | [S] [ES Performance](https://es-performance.com/products/pure-turbo-s58-pure-stage-2-bmw-m2-m3-m4) |
| `turbo_upgrade` | `s58_pure1000` | — | Pure Turbos PURE1000 (S58P1000) · `turbo_class: big` | null | "capable of supporting 900+ WHP" | G80, G82/83, F97/F98 | [S] [Turner](https://www.turnermotorsport.com/p-56038094-s58-pure1000-turbo-upgrade/) |
| `turbo_upgrade` | `s58_cts_s2` | — | CTS Turbo S58 Stage 2 · `turbo_class: upgraded` | null | "900whp-capable" | S58 | [S] [Vivid blog](https://vividracing.com/blog/new-900whp-capable-bmw-s58-stage-2-turbos-from-cts-turbo) |
| `turbo_upgrade` | `s58_bigboost_ff` | — | S58 Big Boost Full Frame Twin Turbo Kit (S58BBT1000) · `turbo_class: big` | null | "1000" in SKU | S58 | [S] [Turner](https://www.turnermotorsport.com/p-25772552-s58-big-boost-full-frame-twin-turbo-kit/) |
| `turbo_upgrade` | `s58_rk_single` | **Garrett ✔, Turbosmart ✔** (components) | RK Autowerks single turbo kit: T4 divided manifold, 2× Turbosmart 45 mm WG, 3.5" DP. Turbo options **Garrett G40-1150**, G42-1200C, G42-1450 · `turbo_class: big` | 6999.99 (5150 Autosport) | — | G8x S58 | [S] [5150](https://5150autosport.com/products/rk-autowerks-single-turbo-kit-bmw-s58) |
| `turbo_upgrade` | `s58_docrace_single` | — | DOC Race S58 single kit (turbo not included; pairs with Precision Next Gen) · `turbo_class: big` | 5699.99 (5150 Autosport) | — | G8x; separate X3M/X4M kit ~7000 | [S] [5150](https://5150autosport.com/a/s/products/doc-race-single-turbo-kit-bmw-s58) |
| `turbo_upgrade` | `s58_klm_single` | — | KLM Race single kit (Precision turbo, WGs, BOVs) · `turbo_class: big` | 8999.99 regular (5150); 6989.99 sale elsewhere | — | S58 | [S] [5150](https://5150autosport.com/products/klm-single-turbo-conversion-kit-bmw-s58) |
| `port_inj_full` | `s58_prw_pi` | — | Precision Raceworks S58 Port Injection Kit (no-injector / 750 cc / 950 cc) | 649.99–1199.99; 750 cc 1049.99 (Precision Raceworks) | — | S58 | [S] [PRW](https://precisionraceworks.com/products/s58-port-injection) |
| `port_inj_full` | `s58_pfs_pi_900` | — | PFS S58 Port Injection Kit 900 cc | 1439.99 (Vivid) | — | S58 | [S] [Vivid](https://www.vividracing.com/vtt-pfs-s58-port-injection-kit-900cc-p-155987932.html) |
| `port_inj_full` | `s58_pfs_pi_550` | — | PFS S58 Port Injection Kit 550 cc | 1109.99 (Turner) | — | S58 | [S] [Turner](https://www.turnermotorsport.com/p-3572024-pfs-s58-port-injection-kit-550cc/) |
| `flex_fuel` | `s58_bms_flex` | — | Burger G8X S58 Flex Fuel Kit (CANbus) | 479.00 (Turner; ECS same) | — | G8x S58 | [S] [Turner](https://www.turnermotorsport.com/p-8061332-s58-flex-fuel-kit-g8x/) |
| `hpfp` | `s58_bms_fp` | — | JB4 Fuel Pressure Upgrade Kit, S58 (low-pressure side) | 175.00 (Turner) | — | S58 | [S] [Turner Burger kits](https://www.turnermotorsport.com/c-1450-bmw-kits/m-1047-burger-motorsports?Nrpp=50) |
| `cai` | `s58_eventuri_v2` | **Eventuri ✔** | Black Carbon Intake V2 (clears CS/CSL brace) | 2995.00 (BimmerWorld; Turner same) | "13–18 hp / 12–16 lb-ft" (BimmerWorld) | G80, G82/83, G87 | [S] [BimmerWorld](https://www.bimmerworld.com/Intake-Fuel/Intake-Systems/Eventuri-Black-Gloss-Carbon-Fiber-Intake-BMW-G8X-M3-M4.html) |
| `intercooler` | `s58_wagner_manifold` | **Wagner ✔** | Intake manifold with integrated intercooler 200001187 ("50% more external core volume") | 3990.00 (Turner; ModBargains same) | — | G80, G82, G87 per Turner (G81 per EU sellers) | [S] [Turner](https://www.turnermotorsport.com/p-35121145-intake-manifold-with-integrated-intercooler-for-bmw-m3-g80-limousine-competition/) |
| `downpipe` | `s58_arm_dp` | **ARM Motorsports ✔** | 200-cell catted downpipe | 697.00 (ARM Motorsports, page checked in a browser 2026-11-30) | — | G80, G82, G83; ARM's page also names G87 M2 ⚑ | [ARM Motorsports](https://armmotorsports.com/products/s58-catted-downpipes-g80-m3-g82-g83-m4) *(replaced the S55 URL 2026-11-30; browser check 2026-11-30: title "S58 CATTED DOWNPIPES - G80 M3 G82/G83 M4", $697.00, G87 mentioned)* |
| `downpipe` | `s58_akra_dp` | **Akrapovič ✔** | Downpipe with cat | 3609.57 (Precision Sport; **same item unconfirmed**) ⚑ | — | G80 | [S] [ECS Akrapovič DP](https://www.ecstuning.com/BMW-G80-M3-S58_3.0L/Performance/Exhaust/Downpipe/Akrapovic/) |
| `catback` | `s58_awe_sp` | **AWE ✔** | SwitchPath cat-back | 2995.00–3185.00 (several; tip finish) | — | G80, G82 incl. Competition and xDrive; convertible fit not guaranteed | [S] [UroTuning](https://urotuning.com/products/awe-exhaust-bmw-g80-m3-g82-m4) |
| `catback` | `s58_awe_track` | **AWE ✔** | Track Edition cat-back | 2065.00–2155.00 | — | as above | [S] as above |
| `catback` | `s58_milltek_ab` | **Milltek ✔** | Axle-back, quad 115 mm tips | 3781.38–4727.26 (BimmerWorld) | — | G80, G82/83 (NA/ROW non-OPF) | [S] [BimmerWorld](https://www.bimmerworld.com/Exhaust/BMW-Milltek-Exhaust/Milltek-Sport-Axle-Back-Exhaust-Quad-115mm-G8X-M3-M4.html) |
| `catback` | `s58_akra_slipon` | **Akrapovič ✔** | Slip-On Line titanium | 7127.96 (Bulletproof) to 9232.91 (BMP, carbon tips) | — | G80 | [S] [BMP](https://www.bmptuning.com/products/akrapovic-slip-on-line-titanium-exhaust-bmw-g80-m3) |

**JSON shape:** identical to `catalog-25t.md` §4.2. Proposed `fitment` keys for the S58: `chassis[]`, `years`, `drivetrain` (`rwd`/`xdrive`), `trans` (`6mt`/`8at`), `opf` (EU cars), plus `turbo_class` on turbo rows.

### 4.1 Catalog gaps
- No TCU (ZF8) software sourced. Our `tcu_tune` slot exists, and bm3/MHD/xHP-type options probably cover it. Not checked.
- No HPFP (high-pressure) upgrade sourced for the S58 (Dorch-type). Search returned nothing priced.
- No intercooler/heat-exchanger rows apart from Wagner. CSF and others weren't searched.
- MHD price not found.
- About 25 variants in this pass vs the 40–60 I estimated on 29 Nov. That was an assumption; the slots that matter for classes (ecu, turbo, fuel) are covered.

---

## 5. Legal flags (counsel, PX-6)
1. **Emissions.** Burger's S58 products are "for off-road racing use only - NOT FOR SALE OR USE IN CALIFORNIA" and need a signed **emissions waiver** to buy ([Turner](https://www.turnermotorsport.com/p-11040145-s58-jb4-tuner-for-2021-bmw-g80-m3-g82-g83-m4/)) [S]. Catless downpipes are routine. Same policy question as my 29 Nov §7.3, now with a concrete vendor-required waiver. Linking to these products needs the counsel answer first.
2. **Naming.** "BMW S58 board", no roundel, no M stripes, never "Official M3 board".
3. **Claims.** Shop 60-130 records (Vargas 6.10 s, M-Tech "2.8 s") display only as `▲ CLAIM`.
4. **SpoolStreet / Bimmerpost data.** Permission first (K1/PX-4). No scraping.

---

## 6. Verdict: does this change the §1 order?

**Superseded: the S58 is now #2** (PX-1 resolved 2026-11-30, "Go with S58 second": S58 → B58 → 2.5T; plan §1). Nothing in this research argues against that. The original findings stand:
- **Vendor overlap is 6 direct brands** (9 counting ECS and components) vs **10** on the 2.5T. That supports the plan's Vendor score of 3 for the S58 vs 5 for the 2.5T.
- **The DCT question is closed:** no S58 car has a DCT. The transmission filter is `manual` / `auto`.
- **Drivetrain complexity is higher than assumed.** RWD and xDrive exist on M3/M4, and from MY2027 on the M2 too, plus SUV weights. That's more work for K3/K5 (per-model anchors, per-drivetrain loss constants), and it supports the plan's choice to go second with a simpler board. It doesn't make the S58 any less of a prize.
- **The anchor gap is shared.** Neither platform has clean public stock 60-130 data. That moves weight onto **K1 seed partners** (the Audizine thread maintainer for the 2.5T; SpoolStreet or a tuner for the S58) rather than onto the order.

***Judgement:*** with the S58 at #2, the extra cost is mainly the class rule (now ruled, plan §2.3) and the drivetrain filters. Neither is a blocker.
