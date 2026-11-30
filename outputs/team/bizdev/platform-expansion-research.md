# Platform expansion: research and first recommendation

Owner: Marcus (BizDev) · 2026-11-29 · Backlog **L-05** (platforms beyond the Audi 4.0T). Asked for by Darrell: "start a plan to add other platforms."
Status: **research draft, not a decision.** Nothing here has been sent to anyone or committed to.
Scope split: **Dani** covers community size and activity (forums, subreddits, FB/IG/TikTok). This doc covers **market, vendors, tuners, the time-logging culture and data availability**, and it doesn't repeat community metrics.

All web sources were accessed on 2026-11-29. Publication dates are given where the source shows one. **Bold-italic "Judgement"** marks my own assessment, as opposed to sourced fact. I haven't put a figure on any market size that I couldn't source.

---

## 1. The answer first

**Next after the Audi 4.0T, in order:**

1. **BMW S58 (G80 M3, G82/G83 M4, G87 M2, F97 X3 M, F98 X4 M).** It has the largest *tuned, timing-obsessed* population with the most standardised stage ladder, 60-130 is already the native metric, and the current "records" are vendor marketing claims that nobody verifies. That gap is exactly what our board fills.
2. **B58 inline-six (Toyota GR Supra A90/A91 plus the BMW M240i, M340i, M440i, X3 M40i, Z4 M40i and others).** It's the biggest installed base and the cheapest way into a 600+ whp car, and it uses the same tools (bootmod3, MHD, JB4) and mostly the same vendors as the S58. Run it as **its own board**, not merged with the S58.
3. **VW/Audi EA888 (Mk7/Mk8 Golf R, GTI, Audi S3).** It reuses the most of our *existing* vendor relationships: 10 brands in today's 4.0T catalog also sell EA888 parts. It also keeps us in the VAG world, where the 4.0T audience already lives. The weakness is a thinner 60-130 culture than the BMW platforms.

**Watch list (not now):** Nissan R35 GT-R has the cleanest ladder of any platform, but production has ended and the US population is small. Nissan VR30 (Z / Q50 / Q60) is a value niche. Porsche 992 Turbo S is a premium niche with real 60-130 demand.
**Cut for now:** Ford Coyote/EcoBoost (Mustang, F-150), GM LT (Corvette C8, CT5-V Blackwing, Camaro), Dodge Hellcat, Mercedes M177/M178, Subaru WRX. The reasons are in §5.

**Why this order, in one line:** our product is *parts → hp → verified time*, so the platform has to have (a) many cars already being modified, (b) a stage ladder that is standard enough that "Stage 2 on pump" means the same thing across cars, and (c) people who already post 60-130 Dragy screenshots, because that's what our OCR verifies. The BMW inline-sixes score highest on all three.

---

## 2. What makes a platform work for The Proof

Board credibility is **per platform** (L-05), so each new platform is effectively a new product launch, and we score it on what drives credibility and cost:

| Criterion | Why it matters for us | Weight (judgement) |
|---|---|---|
| **Modelability**: how standard the stage/parts progression is | The recommendation engine and "would place #N" only mean something if builds are comparable. A fragmented ladder means our hp/time predictions are noise | High |
| **Time-logging culture**: Dragy use, 60-130 as a currency, existing lists | It's the source of verified runs, the seed users and the evidence our OCR reads. Scattered, unverified lists signal unmet demand | High |
| **Tuned-car population**: US units, and whether the platform is still being sold | It caps the user base. A discontinued platform shrinks over time even if its scene stays loyal | High |
| **Aftermarket depth**: flash tools, turbo/fuel paths, vendors | It feeds the catalog and determines the partner pipeline | Medium |
| **ECU access risk** | A locked or recently cracked ECU means paid unlocks and a smaller tuned share, plus the risk of a re-lock with the next model year | Medium |
| **Verification data beyond Draggy** | Datalogs are our second evidence type (D2 = A). Platforms whose tools export CSV logs with vehicle speed give a second path | Medium |
| **Vendor and partner overlap with the 4.0T catalog** | It cuts BD effort: one relationship covers two boards | Medium |

**Cross-cutting finding 1: board by engine family, not by car model.** The S58 sits in five BMW chassis. The B58 sits in a dozen BMW chassis *and* the Toyota Supra. Tuning tools are licensed per engine: bootmod3 sells an S58 licence that covers F97/F98/G80/G82/G87 ([UroTuning bootmod3 S58 listing](https://urotuning.com/products/bootmod3-s58-bmw-f97-f98-g80-g82-x3m-x4m-m3-m4-tune)) and a separate B58 platform for F/G-chassis cars ([Hack Engineering bootmod3 B58](https://hackengineering.co.uk/?p=28036)). MHD splits its apps by engine family too, and lists the Supra A90 under B58 ([MHD support wiki](https://mhd-tuning.atlassian.net/wiki/x/BQAH); [mhdtuning.com](https://www.mhdtuning.com)). So the board unit should be **engine family**, with chassis as a filter. Our 4.0T board already works this way (S6/S7/RS6/RS7/A8/S8 on one board, `src/App.jsx` `MODELS`).

**Cross-cutting finding 2: Draggy OCR doesn't depend on the platform, but datalogs do.** A Dragy screenshot looks the same whatever the car, so P0-04 verification carries over unchanged. Datalog verification doesn't: every platform logs in its own tool's format (bootmod3/MHD/JB4/EcuTek CSVs for BMW and Nissan, COBB Accessport logs, HP Tuners VCM Scanner logs). BMW and Supra owners already share logs publicly through Datazap and bootmod3 ([Bimmerpost logging thread, 2020](https://f30.bimmerpost.com/forums/showthread.php?p=26344744); [bootmod3 logging article](https://bootmod3.com/en/news/90836931-bmw-n54-data-logging-with-cobb-ap-part-1)), and a third-party browser analyser already reads MHD, JB4, bootmod3 and EcuTek CSVs ([tunerbench log analyser](https://tunerbench.pages.dev/log-analyzer.html)). **Engineering note for Jun/Priya:** each new platform needs a datalog parser per tool, or it has to launch on Draggy-only verification. I haven't estimated that.

**Cross-cutting finding 3: no new platform comes with a seed sheet like the 4.0T's.** I couldn't find a maintained, public 60-130 sheet for S58, B58 or EA888 (see each section). The closest things are a moderated record book (SpoolStreet, BMW) and forum threads. **We must not scrape or republish them without permission** (same logic as D4; see the legal flags in §7). So each new platform launches either with an *empty verified board plus claims*, or with a seed set gathered *with permission* from a tuner or a list owner. That makes the partner ask in §6 the critical path.

---

## 3. The competitive picture across platforms (feeds `landscape.md`, P1-09)

| Who | What it does | Where it's weak, and where we win | Source |
|---|---|---|---|
| **Dragy's own app leaderboard** (dragy Connect) | Device-measured 0-60, 60-130 and ¼-mile, with a "share the performance on the leaderboard" feature. Dragy also runs an affiliate programme | Doesn't connect times to parts or builds. The App Store reviews we saw complain the leaderboard "will not load or takes ages" (US listing: 2.3/5, only 15 ratings, so a small sample). **It's the biggest competitor on every platform, and a possible partner** | [App Store listing](https://apps.apple.com/us/app/dragy-connect/id1260905448); [godragy.com](https://www.godragy.com/); [Dragy affiliate page](https://www.godragy.com/affiliate/) |
| **SpoolStreet Record Book** (BMW) | Moderated record book with a 60-130 category. You need one proof image (a slip or screenshot), and the primary metrics are locked unless a moderator approves a change | Covers BMW only, records only rather than builds or recommendations. **The closest thing to our model on the BMW platforms.** Page returned 403 to our fetch, so the details come from the search snippet | [SpoolStreet thread](https://bmw.spoolstreet.com/threads/introducing-the-spoolstreet-record-book.7935/) |
| **DragTimes.com** | Timeslip database with 60-130 fields | The 60-130 fields we checked were empty or 0.000 (Golf R and M3 pages) | [Golf R example](https://dragtimes.com/Volkswagen-Golf-R-Timeslip-27393.html); [M3 example](https://dragtimes.com/BMW-M3-Timeslip-29575.html) |
| **DragList.com** | Drag-strip ET rankings, updated nightly | Strip/ET focus, no 60-130 and no build model | [DragList](https://www.draglist.com/draglist/category.php?page=2) |
| **FastTrack Rides** (iOS) | Phone-sensor timer with leaderboards, including 60-130 | Self-reported phone accuracy ("±0.02 s", vendor claim). No build data | [App Store](https://apps.apple.com/us/app/fasttrack-rides/id6758738999) |
| **Forum "lists"** (Rennlist 991 Turbo, SupraMKV ¼-mile, Audizine 60-130 DB) | Owners post mods + Dragy/VBOX runs in a thread | Unsorted, unverified and quickly stale (the SupraMKV top-20 header is dated 5/21/24). **This proves demand on each platform** | [Rennlist 991.1 TT/S 60-130 list](https://rennlist.com/forums/991-turbo/1131605-991-1-turbo-s-60-130mph-list.html); [Audizine 60-130 database](https://www.audizine.com/threads/60-130-database.946867/latest) |
| **"SPECD" by Eurosport Performance** (lead, unverified) | Seen only as a search snippet on a vendor page: "your garage, your build, the parts that fit your car. Get the free iPhone app" | A *vendor-owned* build planner. If it's real, it's a direct competitor on the parts side, though not on verified times. **Dani/Marcus to check before `landscape.md` is final** | [es-performance.com listing](https://es-performance.com/products/bootmod3-s58-tuning-suite-bmw-f97-f98-x3m-x4m-competition) |

***Judgement:*** nobody we found joins **parts → power → verified time** on any platform. Dragy owns the timing hardware and a parts-blind leaderboard, and forums own the build talk with no verification. That gap is the same on every platform, which supports expanding, but only one platform at a time, so that each board is credible before the next one starts.

---

## 4. Platform-by-platform evidence

Each platform below gets a scorecard (1–5, ***judgement***, from the evidence in its section). M = modelability, C = time-logging culture, P = tuned population, A = aftermarket depth, E = ECU access (5 = open), V = vendor overlap with the 4.0T catalog.

### 4.1 BMW S58 (G80 M3, G82/G83 M4, G87 M2, F97 X3 M, F98 X4 M), shortlisted, #1
**M 5 · C 5 · P 4 · A 5 · E 4 · V 3**

- **Tools.** bootmod3 S58 covers F97/F98 (2019+) and G80/G82/G87, and the G8x cars need a *Femto unlock* ([UroTuning](https://urotuning.com/products/bootmod3-s58-bmw-f97-f98-g80-g82-x3m-x4m-m3-m4-tune)). MHD lists S58 support, and its DME unlocker covers pre-06/2020 S58 ([mhdtuning.com](https://www.mhdtuning.com); [Turner, MHD unlocker](https://www.turnermotorsport.com/p-54852023-mhd-unlocker-pre-0620-b48-b58-s58-s63/)). JB4 covers the S58 ([X-PH blog](https://x-ph.com/blog/burger-motorsports-the-jb4-tuning-system-that-changed-the-game/)). The bootmod3 S58 licence is about **$595** at US retail, and bundles run to $855 ([Carbahn](https://carbahn.com/products/bootmod3-engine-flash-license); [Eurosport Performance](https://es-performance.com/products/bootmod3-s58-tuning-suite-bmw-f97-f98-x3m-x4m-competition)).
- **Turbo and fuel ladder.** Pure Turbos Stage 2 / 2+ fits F97, F98, G80, G82 and G87 ([Turner](https://www.turnermotorsport.com/p-28803218-pure-turbos-s58-stg2-upgraded-turbo/)). CTS Turbo sells a "900whp-capable" Stage 2 ([Vivid Racing blog](https://vividracing.com/blog/new-900whp-capable-bmw-s58-stage-2-turbos-from-cts-turbo)). There are stock-location 1000+ hp twin kits ([Turner](https://www.turnermotorsport.com/p-46719189-s58-upgraded-stock-location-twin-turbo-kit-1000-hp/)) and upgraded HPFPs ([Precision Raceworks, via the same search](https://www.ecstuning.com/BMW-G80-M3_Competition_xDrive-S58_3.0L/Performance/Engine_-or-_Drivetrain/8)). A UK 1000 bhp G80 build lists Pure Stage 2+ and ID1050 injectors ([R44 Performance](https://r44performance.com/blogs/r44-central/how-we-built-a-1000-bhp-bmw-g80-m3)), and published tuning guides lay out the stages ([Garage Whifbitz guide](https://www.garagewhifbitz.co.uk/bmw-m3-m4-g80-g8s-g81-g83-tuning-guide/)).
- **Maturity.** The car is 6+ years in production, and drag builds are at the very top end: a G80 M3 xDrive ran **7.674 s @ 183.94 mph** (TX2K26, reported by supplier R44) ([R44](https://r44performance.com/blogs/r44-central/tom-wrigley-g80-m3-world-record-fastest-bmw-tx2k26)).
- **US units.** BMW doesn't publish US M3/M4/M2 counts. Carscoops (Jan 2026) reports BMW M sold **213,457** cars globally in 2025, of which **~71,500 were full M cars** (M2, M3, M4, M5…). The **US was M's largest market at "more than 72,000 M vehicles"**, *but that US figure includes M Performance cars*, many of them B58 ([Carscoops, Jan 2026](https://www.carscoops.com/2026/01/bmw-m-record-sales-2025/)). BMW says the M2 was the best-selling high-performance M model in 2025, and that M3 sales were the highest since 1986 ([BMWBLOG, 19 Jan 2026](https://www.bmwblog.com/2026/01/19/bmw-m3-record-sales-2025/)). For 2024: 206,582 M cars globally ([BMW Group press](https://www.press.bmwgroup.com/global/article/detail/T0447425EN/another-record-year:-bmw-m-gmbh-continues-on-the-path-to-success)). **Gap:** there's no sourced US S58 count. A registration-data source (for example S&P Global Mobility/Experian) would cost money, so that's Darrell's call.
- **Time-logging culture.** It's strong. A Bimmerpost F80 thread says "Dragy is what everybody uses". Shops claim 60-130 records as marketing, for example Vargas Turbo Tech's "**6.10 s 60-130**" G8x record claim (Aug 2021) ([Bimmerpost G80](https://g80.bimmerpost.com/forums/showthread.php?p=27945809)) and M-Tech advertising "2.8-second 60–130 S58 Dragy times" ([M-Tech S58 M800](https://m-techperformance.com/collections/bmw/products/s58-m800-package)). SpoolStreet runs a moderated record book with a 60-130 category (§3). **Shop marketing that nobody verifies is our wedge.**
- **Vendors and partners.** Turner Motorsport, ECS Tuning (already in our catalog), UroTuning, Vivid Racing, FFP, Carbahn, Eurosport, Pure Turbos, CTS Turbo, MHD, bootmod3/protuningfreaks, Burger Motorsports. Overlap with our catalog: ECS, AWE, Eventuri, Akrapovič, Wagner and Milltek all sell for BMW. ***Judgement:*** I haven't checked whether these brands sell S58-specific parts, so that's a follow-up for the pipeline.
- **Modelability.** OTS stage 1/2 maps from two dominant flashers. "Stock turbo / Pure Stage 2 / 2+ / big twin / single" is a clean turbo class split. Fuel splits as pump / E30–E50 (flex) / E85 + port injection. This is the same structure as our 4.0T board (stock turbo vs hybrid vs big single, fuel, supplemental fuel). **The rest of the stack is ready to reuse.** Complication: xDrive vs RWD and the DCT vs ZF8 gearboxes need to be filters.

### 4.2 BMW/Toyota B58 (GR Supra A90/A91; BMW M240i, M340i, M440i, 540i, X3/X4 M40i, Z4 M40i…), shortlisted, #2
**M 4 · C 4 · P 5 · A 5 · E 4 · V 3**

- **Tools.** bootmod3 B58 covers F/G-chassis M140i through 840i and the Z4 ([Hack Engineering](https://hackengineering.co.uk/?p=28036)). bootmod3 and MHD both cover the Supra, and A91 DMEs built after 06/2021 may need an unlock ([MHD support](https://mhd-tuning.atlassian.net/wiki/x/BQAH); [Turner, MHD Supra](https://www.turnermotorsport.com/BMW-Supra/m-1693-mhd-tuning)). JB4 makes A90-specific units ([Turner](https://www.turnermotorsport.com/p-587985-burger-motorsports-jb4-tuner/)).
- **Turbo and fuel ladder.** Pure Turbos sells a named ladder of **Pure600 / 650 / 800 / 900** for the Gen2 B58, with **separate 2-port and 6-port SKUs** ([Turner Pure800 6-port](https://www.turnermotorsport.com/p-46719144-new-a90-b58-gen2-pure800-turbo-upgrade-6-port/); [Turner Pure800 2-port](https://www.turnermotorsport.com/p-53255641-new-b58-gen2-pure800-turbo-upgrade-2-port/); [Pure Turbos](https://pureturbos.com/products/pure800-bmw-b58-gen-2)). Build guides describe turbo, *then* port injection, as the sequence ([B58 G2 build path](https://greyhound-begonia-5a56.squarespace.com/blog/b58-g2-build-path)). A vendor-published Pure800 6-port A90 on E85 with port injection shows a **5.85 s 60-130 at 712 whp** ([MLPerformance](https://www.mlperformance.co.uk/products/pure-turbos-bmw-toyota-b58-pure800-turbocharger-upgrade-2-port-g29-z4-m40i-a90-supra)). A Pure800 Supra has run an 8-second ¼ mile ([The Drive](https://www.thedrive.com/news/37107/heres-an-861-hp-2020-toyota-supra-running-an-eight-second-quarter-mile)), and a B58 M240i drag car has run 7.9 s @ 175 mph ([Motor1](https://www.motor1.com/news/714270/1500-hp-bmw-m240i-drag-car/)).
- **Price accessibility.** It's the cheapest way into this power class: used F-chassis 340i/M240i cars and the Supra share the same tools and turbos. ***Judgement:*** I haven't researched used-car prices.
- **US units.** Supra: **2,953 (2025)** vs 2,165 (2024) per Motor1 (Jan 2026) ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)). Other outlets give 2,615 for 2024 ([Motor1 manual take-rate](https://www.motor1.com/news/746173/toyota-supra-manual-take-rate-2024/)), so the sources conflict. The Supra is **being discontinued**, with a Final Edition on order ([Carscoops, via search](https://www.carscoops.com/?p=3402383)). BMW: Z4 2,113 (2025) ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)) and 4 Series (all body styles, M4 inclusion unclear) **39,379 (2025)** ([BMWBLOG](https://www.bmwblog.com/2026/01/08/bmw-usa-2025-sales-by-model-series/)). The ">72,000 US M vehicles" figure includes M Performance B58 cars ([Carscoops](https://www.carscoops.com/2026/01/bmw-m-record-sales-2025/)). ***Judgement:*** the B58 installed base is clearly the largest of the European platforms here, but I can't source a single number.
- **Time-logging culture.** It's real but scattered. SupraMKV has an "Anyone mess around with 60-130 times?" thread with activity from 2021 to March 2026, and a ¼-mile top-20 list last dated 5/21/24, where a member asked for **stock / stock-turbo / big-turbo splits**. That's our class model, requested unprompted ([SupraMKV search results](https://www.supramkv.com/goto/post?id=278613)).
- **Vendors and partners.** Pure Turbos, Turner, AMS Performance, R44 (UK), Vivid, MLPerformance (UK), Burger Motorsports, bootmod3, MHD. Same set as the S58, so one partner relationship covers both boards.
- **Modelability.** Good, but more fragmented than the S58: Gen1 vs Gen2, 2-port vs 6-port heads, a dozen chassis, and RWD vs xDrive vs manual Supra. **Board design:** one B58 board with *chassis as a filter*, and fitment attributes (gen, port count) in the catalog. Don't split the board by chassis, because that would leave the lists too thin.

### 4.3 VW/Audi EA888 (Mk7/7.5 and Mk8 Golf R, GTI, Audi S3 8V/8Y), shortlisted, #3
**M 4 · C 2 · P 4 · A 5 · E 3 · V 5**

- **Tools.** APR (Stage 2 at 410–455 hp on Mk8 R/S3, plus a separate Turbo Pack) ([APR blog](https://goapr.com/blog/post/apr_2022_vw_golf_r_and_audi_s3_ecu_upgrades_are_here_global_/)), Unitronic (Stage 2 up to 470 hp / 431 lb-ft, retailer-cited) ([ShopDAP](https://www.shopdap.com/mk8-r-stage-2-ecu-tune-unitronic.html)), 034Motorsport (Dynamic+ with a DQ381 TCU bundle; its Stage 2 requires a downpipe) ([034](https://034motorsport.com/034motorsport-mk8-volkswagen-r-8y-audi-s3-dynamicplus-software.html)), Integrated Engineering ([ECS, IE Stage 2](https://www.ecstuning.com/b-integrated-engineering-parts/stage-2-ie-performance-tune-includes-dsg-tune/iesowe12dsg/)), NGP ([NGP Mk8 options](https://www.ngpracing.com/vw-mk8-audi-8y-2-0t-tuning/)) and COBB for the Mk8 GTI ([COBB search](https://www.cobbtuning.com/search/support/page/3/)).
- **Turbo ladder.** Mk7 uses the IS38 upgrade path ([Unitronic IS38 upgrade](https://getunitronic.com/news/18l-tsi-gen3-mqb-is38-turbo-upgrade)). **The Mk8 R uses a Continental turbo, so IS38 kits don't apply** ([Wayside Mk8 R guide](https://wayside-performance.co.uk/pages/mk8-golf-r-tuning-guide-stage-1-stage-1-stage-2-wayside-performance)). Mk7 vs Mk8 is therefore two turbo ladders, though one board could hold both with a generation filter.
- **US units.** GTI **7,235** and Golf R **3,319** in 2025, down from 11,072 and 4,196 in 2024 ([Motor1, Jan 2026](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/); 2024 confirmed in [Motor1, manuals](https://www.motor1.com/news/746614/2024-volkswagen-golf-gti-r-manual-sales/)). New sales are falling, but the Mk7 installed base dates from 2015 (not sourced as a number).
- **Time-logging culture.** It's weaker. DragTimes Golf R entries leave 60-130 empty ([DragTimes](https://dragtimes.com/Volkswagen-Golf-R-Timeslip-27393.html)), and this community talks more about 0-60 and the ¼ mile (for example the Mk7 R sub-10 ¼ on a stock block, [The Drive](https://www.thedrive.com/news/mk7-golf-r-runs-world-record-sub-10-second-quarter-mile-on-stock-block)). Audizine's 60-130 database covers the RS3/TTRS 2.5T, which is a *different* engine but the same audience ([Audizine](https://www.audizine.com/threads/60-130-database.946867/latest)). ***Judgement:*** we may need to lead with ¼-mile and 0-60 here, which our board shows today but doesn't rank.
- **Vendor overlap.** It's the highest of any platform. **10 brands in our current 4.0T catalog** (APR, Unitronic, 034 Motorsport, IE, ECS Tuning, AWE, Milltek, Eventuri, Akrapovič, Wagner, all counted in `outputs/parts-catalog.md`) are major EA888 vendors, plus COBB. Every relationship we build for the 4.0T carries over.
- **ECU access.** Later Mk8/8Y ECUs have needed bench or unlock procedures (Unitronic lists its Mk8 R software as "VIN required", [BMP Tuning](https://www.bmptuning.com/collections/unitronic-vin-required/products/unitronic-ecu-tunes-mk8-golf-r-upgrades)). ***Judgement:*** that's a medium risk, and I haven't researched it in depth.

### 4.4 Nissan R35 GT-R, watch list
**M 5 · C 4 · P 2 · A 5 · E 5 · V 1**
- **The cleanest ladder in the market.** AMS sells **Alpha 6 / 9 / 10 / 12** packages ("multiply by 100 for approximate power"). An Alpha 12-headed car ran a **3.46 s 60-130** ([AMS search results](https://www.amsperformance.com/?p=36512); [AMS Alpha 6](https://www.amsperformance.com/product/ams-performance-nissan-gt-r-alpha-6-performance-package/)). COBB and EcuTek tunes, plus E85/injector/pump stages, are well documented ([COBB GT-R](https://www.cobbtuning.com/nissan-gt-r/); [RevZone stages](https://revzone.com.au/vehicles/r35/stage-2/)).
- **Against.** The **last R35 was built in August 2025**, with ~48,000 made over 18 years worldwide ([Nissan global newsroom](https://global.nissannews.com/en/releases/nissan-bids-fond-farewell-to-r35-gt-r-as-final-vehicle-rolls-off-the-line); [Jalopnik](https://www.jalopnik.com/1951065/final-nissan-r35-built-after-18-years/)). Builds are expensive (Alpha 12 was $99k plus the car in 2013, [Robb Report via AMS](https://www.amsperformance.com/?p=36512)), and there's no catalog overlap with us.
- ***Judgement:*** it would be the easiest board to model and the hardest to grow. It's a good fourth platform if one big tuner (AMS) wants to seed it.

### 4.5 Nissan/Infiniti VR30DDTT (Nissan Z, Infiniti Q50/Q60 Red Sport), watch list
**M 3 · C 2 · P 3 · A 3 · E 5 · V 1**
- EcuTek and UpRev both support it, EcuTek publishes a VR30 tuning guide, and there's a JB4 ([EcuTek VR30 guide](https://ecutek.atlassian.net/wiki/spaces/SUPPORT/pages/327700/Nissan+Infiniti+VR30DDTT+Tuning+Guide); [NICOclub](https://forums.nicoclub.com/ecutek-and-uprev-tuning-t614672.html)). Packages are sold as Stage 1/2 (Delicious Tuning Stage 2: +40–60 whp, [Delicious](https://www.delicioustuning.com/node/731)). Z1 Motorsports sells a CARB-legal EcuTek package ([Z1](https://www.z1motorsports.com/engine-management/z1-motorsports/z1-q50-q60-30t-ecutek-performance-tuning-package-carb-legal-p-48630.html)).
- US units: Nissan Z **5,487 (2025)** vs 3,164 (2024) ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)). **2024 was the last Q50 model year** ([Motor1](https://www.motor1.com/news/730907/infiniti-q50-dead/)). We found no 60-130 culture evidence.

### 4.6 Porsche 992 Turbo / Turbo S, watch list
**M 3 · C 4 · P 2 · A 3 · E 3 · V 1**
- Mostly tune-only (M-Engineering Stage 1 claims +114 whp on 93, [Flat 6 Motorsports](https://flat6motorsports.com/products/m-engineering-m-tuner-suite-ecu-tuning-992-turbo); also APR, Weistec, M-Tech, VR Tuned). The OBD-flashing threads are long ([Rennlist](https://rennlist.com/forums/992-turbo-and-turbo-s/1265575-992-turbo-and-turbo-s-obd-flashing-3.html)).
- **Strong 60-130 demand.** There's a Rennlist "991.1 Turbo/S 60-130mph list" ("hard to come by for any real data… post up your mods, fueling, and dragy or Vbox run"), which includes a 4.42 s claim ([Rennlist](https://rennlist.com/forums/991-turbo/1131605-991-1-turbo-s-60-130mph-list.html)), plus "992 60-130 times" and "992 Turbo S tune only real-world results" threads ([Rennlist](https://rennlist.com/forums/992-turbo-and-turbo-s/1283564-992-turbo-s-tune-only-real-world-results.html)).
- US: 911 (all variants) **13,574 in 2025** vs a record 14,128 in 2024 ([Porsche newsroom, 2025 results](https://newsroom.porsche.com/en_US/2026/company/porsche-reports-new-all-time-us-sales-record-in-2025.html); [2024](https://newsroom.porsche.com/en_US/2025/company/Porsche-reports-US-retail-sales-record-in-2024-38352.html)). Turbo/Turbo S is a small, unsourced share of that.
- ***Judgement:*** it's a high-value, low-volume premium board. A small "Stage 1 vs stock" ladder would be easy to model, but the population is too small to lead with.

### 4.7 Ford Coyote 5.0 and EcoBoost (Mustang S550/S650, F-150), cut for now
**M 2 · C 3 · P 5 · A 5 · E 3 · V 1**
- It has the biggest population by far: Mustang **45,333 (2025)** ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)), and F-Series **828,832 (2025, incl. Super Duty)** ([Ford](https://www.fromtheroad.ford.com/us/en/articles/2026/ford-2025-full-year-us-sales-results)).
- **ECU access has only just opened.** HP Tuners cracked the S650 GT ECM (reported July 2025, [Carscoops](https://www.carscoops.com/2025/07/tuners-crack-s650-ford-mustang-ecu-and-release-all-the-ponies/)), added the S650 EcoBoost in Oct 2025 ([HP Tuners](https://www.hptuners.com/?p=1640498)), and added 2026 support in Dec 2025 ([HP Tuners](https://www.hptuners.com/?p=1690345)). It needs HP Tuners credits before a first custom tune ([Steeda](https://www.steeda.com/steeda-s650-mustang-custom-tune-package)).
- **Why it's cut.** Three different power architectures (N/A Coyote, supercharged kits from Whipple/Roush/VMP at +300–700 hp, [Beefcake](https://www.beefcakeracing.com/tech-2024-2025-mustang-s650-tuning-unlocked); and EcoBoost) across several generations make for the weakest standard ladder. The culture is strip timeslips, ¼ mile and street roll racing rather than Dragy 60-130. F-150 EcoBoost tuning (Livernois +69 whp, COBB, [FordMuscle](https://www.fordmuscle.com/news/livernois-motorsports-f-150-ecoboost-tuner-adds-up-to-69-hp/); [COBB](https://www.cobbtuning.com/2021-2022-ford-f-150-3-5l-ecoboost-tuning/)) is a towing/daily audience, not a times audience. ***Judgement:*** it's a large market that doesn't fit the product yet, and the street-racing optics would be a trust and legal risk for us.

### 4.8 GM LT (Corvette C8, CT5-V Blackwing, Camaro SS/ZL1), cut for now
**M 2 · C 3 · P 4 · A 4 · E 2 · V 1**
- Corvette **24,533 (2025)** vs 33,330 (2024) ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)). **The Camaro ended production on 14 Dec 2023** ([Motor Authority](https://www.motorauthority.com/news/1141762_the-chevrolet-camaro-is-dead-again-for-now)).
- **ECU locks are the problem.** C8 Stingray E99 tuning needs a **$1,499.99 send-in ECM service** (2023) ([autoevolution](https://www.autoevolution.com/news/c8-corvette-ecu-cracked-hp-tuners-gm-e99-ecm-service-costs-149999-216824.html)). Z06/ZR1 (E68) were only unlocked in **Feb 2026** ([Carscoops](https://www.carscoops.com/2026/02/chevrolet-corvette-zr1-ecu-unlock/); [Corvette Blogger](https://www.corvetteblogger.com/2026/02/25/c8-corvette-zr1-and-z06-ecms-can-now-be-unlocked-and-tuned-by-hp-tuners/)). CT5-V Blackwing needs an E99 service plus 8 credits ([HP Tuners](https://www.hptuners.com/articles/hp-tuners-brings-custom-tuning-and-performance-control-to-cadillac-blackwing-sedans/)).
- ***Judgement:*** the mix of N/A LT1/LT2, supercharged LT4/LT5 and flat-plane LT6/LT7 isn't one ladder, and Global B lock-ins keep the tuned share down. Revisit in 2027.

### 4.9 Dodge Hellcat (Challenger/Charger SRT), cut
Brampton production of the Challenger/Charger **ended 22 Dec 2023** ([Autoblog](https://www.autoblog.com/2023/12/26/final-2023-challenger-comes-off-the-line-ending-a-wild-hemi-powered-era/); [The Drive](https://www.thedrive.com/news/the-last-v8-dodge-challenger-has-been-built)), and Charger sales fell to 9,562 in 2025 from 61,810 ([Motor1](https://www.motor1.com/news/783554/sports-cars-sales-united-states-2025/)). The pulley/E85 ladder is deep but strip-slip centred. With no new cars and a culture that isn't Dragy-led, it's cut.

### 4.10 Mercedes-AMG M177/M178 (C63/E63/GT 63 V8), cut for now
The Stage 2 turbo market is deep (RENNtech, Weistec, VRP at $4,449, FFP at $4,995.99, Zefer, Pure; [RENNtech](https://www.renntechmercedes.com/index.php/products/mb/c-class/c-205/c-63-amg/stage-ii-turbo-m177-w205-detail); [VRP](https://www.vrpspeed.com/product/vrp-c63s-amg-gt-stage-2-turbo-upgrade-m177-m178/)), and MBWorld has an "Official 60-130 Thread" ([MBWorld](https://mbworld.org/forums/w211-amg/317284-official-60-130-thread-mbworld-edition-4.html)). But **the current C63 is a four-cylinder PHEV**, and AMG is reported to be ending it after misreading demand ([Yahoo/Motor1](https://autos.yahoo.com/policy-and-environment/articles/mercedes-amg-admits-misread-demand-073750343.html)). There's no US model-level data (AMG retail was up 12% in 2025 as a whole, [BusinessWire](https://www.businesswire.com/news/home/20260112093760/en/)). The installed V8 base is shrinking, and there's no catalog overlap.

### 4.11 Subaru WRX (FA24), cut
Sales were **10,930 (2025)**, down 41% from 18,587, after 24,681 in 2023 ([Carscoops, Jan 2026](https://www.carscoops.com/2026/01/wrx-sales-hit-a-record-low-while-a-discontinued-sedan-went-up-double-digits/)). COBB supports the 2024–25 WRX ([COBB](https://www.cobbtuning.com/usdm-2024-wrx-6mt-and-cvt-accessport-support/)), but there's no evidence of 60-130 culture, and the population is shrinking.

---

## 5. Scorecard (judgement, 1–5, from §4)

| Platform | M | C | P | A | E | V | Sum | Call |
|---|---|---|---|---|---|---|---|---|
| BMW S58 | 5 | 5 | 4 | 5 | 4 | 3 | **26** | **#1** |
| B58 (Supra + BMW) | 4 | 4 | 5 | 5 | 4 | 3 | **25** | **#2** |
| EA888 (Golf R/GTI/S3) | 4 | 2 | 4 | 5 | 3 | 5 | **23** | **#3** |
| Nissan R35 GT-R | 5 | 4 | 2 | 5 | 5 | 1 | 22 | Watch |
| Porsche 992 Turbo/S | 3 | 4 | 2 | 3 | 3 | 1 | 16 | Watch |
| Nissan VR30 | 3 | 2 | 3 | 3 | 5 | 1 | 17 | Watch |
| Ford Coyote/EcoBoost | 2 | 3 | 5 | 5 | 3 | 1 | 19 | Cut (ladder, culture fit) |
| GM LT | 2 | 3 | 4 | 4 | 2 | 1 | 16 | Cut (locks, ladder) |
| Mercedes M177/M178 | 4 | 3 | 2 | 4 | 4 | 1 | 18 | Cut (shrinking) |
| Dodge Hellcat | 3 | 2 | 3 | 4 | 4 | 1 | 17 | Cut (ended, slips) |
| Subaru WRX | 3 | 1 | 2 | 3 | 4 | 1 | 14 | Cut (shrinking) |

Equal weights in the sum. With M and C double-weighted (§2), the top three stay in the same order. **Dani's community numbers could move #2 and #3**: if the EA888 groups turn out to be far bigger or more active than the B58 ones, swap them.

---

## 6. What each of the top 3 needs before launch (feeds `pipeline.md`)

| | S58 | B58 | EA888 |
|---|---|---|---|
| **Seed data (permission first)** | Ask SpoolStreet to cooperate or allow attribution, *or* ask 1–2 S58 tuners to submit their customer cars as verified runs | Ask SupraMKV list keepers or a tuner (for example AMS or Pure-installing shops) | Ask the existing 4.0T vendors that also do EA888 (APR, Unitronic, 034, IE) for customer cars |
| **Catalog** | About 40–60 variants (***assumption***, by analogy with the 4.0T catalog). Turbo classes: stock / Pure 2 / 2+ / big twin | The same, plus gen and port-count fitment fields | Two generations, Mk7 IS38 vs Mk8 |
| **Datalog parser** | bootmod3 / MHD CSV | bootmod3 / MHD / JB4 CSV | APR/Unitronic logs are tool-specific; VCDS/OBDeleven formats not researched |
| **Partner asks (no payment either way)** | bootmod3/protuningfreaks and MHD: a "log to The Proof" export or format docs. Dragy: data and OCR format, co-marketing | The same tools as the S58, so one conversation covers both | Reuse the 4.0T relationships |
| **Plausibility band** | Needs new physics references (60-130 vs trap curve) per engine family, like the Dragy Talk curve we use for the 4.0T (`App.jsx` trap reference) | Same | Same |

**Do the S58 and B58 back to back.** They share tools, vendors and the log format, so the second board is much cheaper than the first. ***Judgement:*** that sequencing matters more than which of the two comes first.

---

## 7. Flags for legal review
1. **Seed data from third-party lists** (SpoolStreet, forum threads, the Dragy leaderboard). Republishing names, times or compilations needs permission, as with D4. Site ToS may forbid scraping, and EU database rights may apply. **Recommendation: no scraping, permission only.**
2. **Trademarks.** BMW "M", the M stripes and roundel, Toyota "Supra"/"GR", VW "R" and Nissan "GT-R"/"Godzilla" are all protected. Descriptive (nominative) use of the model names is normal. Avoid logos and badges, and don't name boards in a way that suggests endorsement ("Official M3 Board").
3. **Emissions.** Catless downpipes and "off-road only" JB4 units ("not for sale or use in California", per the [JB4 listings](https://www.ecstuning.com/BMW/Engine/Performance/Software/Burger_Motorsports/3)) are the norm on all three platforms. This is the same issue as `legal/terms.md` reviewer note 2, made larger. Counsel should settle the parts-recommendation policy **before** we add new platforms.
4. **Shop "record" claims.** If we show a tuner's marketing claim (for example a "2.8 s 60-130"), it must be labelled `▲ CLAIM`, never verified, so that we don't republish unverified advertising as fact.

## 8. Gaps I couldn't close
- US model-level counts for M2/M3/M4, AMG V8s, GT-R and Turbo S. These would need paid registration data (Darrell's call; no spend made).
- Whether vendor affiliate programmes exist for Turner, ECS, Pure, bootmod3, MHD and APR. Not checked, and nobody signed up for anything (D5 is still open).
- The SpoolStreet Record Book's details (the page blocked our fetch) and whether the SPECD app exists.
