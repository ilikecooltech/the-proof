# P1-11: Sourced stock anchors for `MODELS`, a data-only change proposal for Jun

Owner: Marcus (research) · Jun (data change) · Priya (rulings flagged ⚑) · 2026-11-29
Status: **Proposal. Nothing in `src/` has been edited.** I couldn't contact anyone, so these are web sources only (accessed 2026-11-29).
Backlog AC (1) names the file `bizdev/stock-anchors.md`, but the coordinator asked for this filename. Priya can rename or alias it.

**Read this first.** I couldn't read `src/lib/boardData.js`: it's on `feat/whp-likely-times`, which isn't in this working tree, and I have no git access. The "App" values below come from `MODELS` in `src/App.jsx:188-199` on `leaderboard-sync`. The spec's build note says the move to `boardData.js` was verbatim. **Jun: diff the two before applying anything.**

---

## 1. Summary

1. **Every 4.0T stock 60-130 in `MODELS` is too fast**, by 0.3 s (RS7) to about 2 s (S6, S8). It's worse for the 2.0T/3.0T models (about 3–5 s), where I found no instrumented 60-130 at all.
2. **The stock ETs are fine, so don't change them.** Magazine ETs (C&D, MT) are 0.2–0.6 s quicker than `MODELS`, but US magazines subtract a 1-ft rollout. Timeslip ETs, which is what the board's sheet rows are, don't. With about 0.3 s added back, `MODELS` ETs land within ±0.3 s of every test. *The rollout convention is my assumption from standard US magazine practice; I didn't source it here.* Leaving ET alone also keeps the calibration X-values unchanged (§4).
3. **What basis to use matters more than any single number.** Owner Dragy runs come in about **0.94 s quicker** than the magazine 0-130 minus 0-60 split, on both models where I have both (RS7: 9.7 magazine vs 8.72 Dragy; S8 Plus: 10.4 vs 9.5). The board is Dragy-basis. Magazine-basis anchors push the fitted exponent to **b ≈ 1.26, which fails the calibrate gate** [0.75, 1.25]. Owner-basis anchors give **b ≈ 1.01**. **⚑ Recommendation: anchor on the owner-Dragy basis.**
4. **AC (3) can't pass as written. ⚑** Every sourced magazine (60-130, trap) pair is **held** by `judgeTime` at today's offset (−0.322). The owner Dragy runs carry no trap, so they can't be checked at all. The reason is that the trap curve is too optimistic at low trap speeds, and the tuned-car offset makes it worse. **Side effect: a real stock S6/S8 owner who joins under D3 and logs an honest run with a trap would be held** (§5). That's an integrity issue for Sofia and Priya, not just a P1-11 detail.
5. **R6b (A8 base 420 vs 450).** Vendors quote A8 **Stage 1** from roughly the 450 block, so the 450 base is supported. I found **no A8 Stage 2 product**, so the app's A8 Stage 2 (+145 → 595) is unsourced (§6).
6. **`XR5657S` (catalog) vs `XR5756` (board):** I found no Xona SKU "XR5657S" anywhere. `XR5756` is a real X2C SKU. The catalog entry's copy refers to the board's XR5756 cars, so treat it as a mislabel. **Proposal:** relabel the variant and keep the id `xona_5657` (§7).

---

## 2. Current board offset, reproduced by hand

From the 8 board rows that carry both a 60-130 and a trap (Level, Miguel, FE, Skip, Neil, Marcus J., Nisse, Fdot), using `timeForTrap` on the `TRAP_TABLE`:
the deltas are −1.16, −0.57, −0.51, −0.35, −0.29, −0.14, −0.13 and +0.07. **The median is −0.322 s**, which matches the spec's "−0.32".
I also reproduced the P1-10 fit with the current anchors: ΣXY 2.841 / ΣX² 3.209 gives **b = 0.885** (the script gives 0.887). So the hand checks in §4 are on the same footing as the script. **The script stays authoritative.**

---

## 3. Evidence per model

**Basis key:** **MAG** = instrumented magazine test. A "derived 60-130" is that test's 0-130 minus its 0-60, so a split within one standing run, not a rolling pull. **DRAGY** = owner GPS run. **SIM** = simulation (excluded). **DER** = derived by me, low confidence, showing the method.

| Model (`MODELS` hp) | App 60-130 / ET / 0-60 | Sourced evidence (date) | Proposed 60-130 | Confidence |
|---|---|---|---|---|
| **RS7** (560) | 8.4 / 11.9 / 3.9 | **MAG** C&D 2014 RS7: 0-60 3.4, 0-130 13.1 (**derived 9.7**), ¼ 11.6 @ 123 (repost dated 5 Sep 2013) [1]. **DRAGY** a stock 2015 RS7 at **8.718 s** (Audizine, from a search snippet: the thread returned 403 to our fetch, and the spec cites the same thread as a C7.5) [2]. **MAG** for reference, C&D 2017 RS7 *Performance* (605 hp, not in `MODELS`): 0-60 3.2, 0-130 12.3 (**derived 9.1**), ¼ 11.3 @ 125 [3] | **8.7** (DRAGY 8.72, and MAG 9.7 − 0.94 = 8.76 agrees) | **Medium.** 2 sources, consistent once the basis is adjusted |
| **RS6** (560) | 8.2 / 11.8 / 3.9 | The C7 RS6 Avant wasn't sold in the US, so there's no C&D/MT test. Auto Zeitung 2013 (C7): 0-100 km/h 4.1 s, 0-200 km/h 12.7 s, with no ¼ or 60-130 [4] | **8.7** (*assumption: same powertrain as RS7, Avant at least as heavy*) | **Low.** 0 direct sources. App's 8.2 (faster than RS7) has no support |
| **S6** (450, C7.5) | 9.8 / 12.6 / 4.4 | **MAG** C&D 2016 S6 (450): 0-60 3.9, 0-130 17.1 (**derived 13.2**), ¼ 12.4 @ 113 [5]. **MAG** MT 2016 S6: 0-60 4.0, ¼ 12.4 @ 112.6 (via the 0-60specs aggregator) [6]. **MAG** C&D 2013 S6 (420 hp C7): 0-60 3.7, 0-100 9.2, 0-130 16.1 (**derived 12.4**), ¼ 12.1 @ 115 (repost dated 12 May 2012) [7]. No stock DRAGY run found | **11.5** (DER: 450 test 13.2 − 0.94 = 12.3; 420 test 12.4 − 0.94 = 11.5, scaled to 450 = 10.8; mean ≈ 11.5. The two C&D tests disagree, with the 450 car slower) | **Low–medium.** 2 MAG 60-130s, no Dragy |
| **S7** (450) | 10.1 / 12.7 / 4.5 | No instrumented 0-130 found. ¼ 12.3 @ 112.1 (2013, unattributed) [8]. DragTimes 2013 S7 11.49 @ 119.12 (attribution unclear) [9]. SIM 14.31 (excluded) | **11.5** (*assumption: same as S6*) | **Low.** 0 sourced 60-130 |
| **S8** (520, D4) | 9.0 / 12.2 / 3.9 | **MAG** MT 2013 S8: 0-60 3.5, ¼ 11.8 @ 118.3, no 0-130 [10]. **MAG** C&D 2016 S8 *Plus* (605): 0-60 3.3, 0-130 13.7 (**derived 10.4**), ¼ 11.6 @ 121 [11]. **DRAGY** stock S8 *Plus* **9.5 s**, owner, May 2018 [12] | **10.5** (DER: S8 Plus ≈ 9.5 on the owner basis. Scaled to 520 by trap³ (MT 118.3 vs 121) that's ≈ 10.1; scaled by rated whp it's ≈ 11.0; mid ≈ 10.5) | **Low–medium.** No direct 520-hp 60-130. Ask a beta driver for a stock Dragy run |
| **A8 4.0T** (420) | 11.5 / 13.0 / 4.9 | **MAG** C&D 2013 A8L 4.0T: 0-60 3.9, ¼ 12.4 @ 112 (forum repost of C&D) [13]. **MAG** MT 2013 A8L 4.0T: 0-60 4.2, ¼ 12.6 @ 110 [14]. No 0-130 or Dragy run found | **12.4** (DER: S6-420 owner-equivalent 11.5 × (115/112)^(3·0.9)) | **Low.** ET/trap from 2 sources, 60-130 derived |
| **A6 3.0T** (310) | 13.1 / 13.8 / 5.5 | **MAG** MotorWeek 2012: ¼ 13.8 @ 101 [15]. **MAG** MT 2016 (333 hp): 0-60 4.4, ¼ 13.0 @ 107 [16] | **≈16.5** (DER: trap³ from C&D S6-420, then −0.94) | **Very low.** No 60-130 source |
| **A7 3.0T** (310) | 13.4 / 13.9 / 5.6 | **MAG** C&D 2012 A7 3.0T: 0-60 5.1, ¼ 13.7 @ 103 (via 0-60specs) [17]. **MAG** Edmunds 2012: 0-60 5.4, ¼ 13.6 @ 101.7 [18] | **≈16.1** (DER, same method) | **Very low** |
| **A6 2.0T** (252) | 15.2 / 15.1 / 6.1 | Only a reviewer's 0-60 of 5.8 s ("feels about right", not instrumented) [19]. SIM 14.19 @ 94.7 (excluded) | **≈20** (DER from a ~95 mph trap, unsourced) | **None.** ⚑ See below |
| **A7 2.0T** (252) | 15.5 / 15.2 / 6.2 | **I found no evidence the C7 A7 was sold in the US with the 2.0T.** US listings show 3.0T, 3.0 TDI, S7 and RS7 only [20] | No anchor possible | ⚑ Does this model belong in `MODELS`? |

**⚑ For Priya, on the 2.0T/3.0T rows.** No sourced 60-130 exists for them, and the app's values are 3–5 s optimistic by every derivation I tried. Options:
- (a) Apply the DER values marked "very low".
- (b) Show "No sourced stock time yet" instead of a range.

I recommend **(b)**. It's a copy/display change, so it isn't purely a data change and needs your call. Removing `a7_20t` could orphan saved garages, so Jun should check before removing it.

**`MODELS` hp worth noting (no change proposed in this item):**
- The A6/A7 3.0T was 333 hp from MY2016 (MT test [16]); the app's 310 is 2012–15.
- APR says Audi rated the US A8 4.0T at "420–435 hp" [21].
- The 2016+ S8 Plus (605) and the RS7 Performance (605) have no `MODELS` rows.

---

## 4. Effect on calibration (Jun: confirm with `npm run calibrate`)

These are hand fits on the 6 calibration rows. ETs are held at today's values unless I say otherwise.

| Anchor set | RS6/RS7 | S8 | A8 | b | Gate |
|---|---|---|---|---|---|
| Today | 8.2/8.4 | 9.0 | 11.5 | **0.885** | pass |
| Magazine basis, with magazine ETs | 9.2 | 11.3 | 13.5 | **≈1.26** | **FAIL** (script keeps the old constants) |
| Owner basis, magazine ETs | 8.72 | 10.95 | 12.6 | ≈1.18 | pass, high |
| **Owner basis, ETs unchanged (proposed)** | **8.7** | **10.5** | **12.4** | **≈1.01** | **pass** |

The proposed set gives a log σ of about **0.10** (today 0.070, n−1, R1). Most of that comes from Skip (residual −0.19), who is already held. b ≈ 1.0 is also what constant power with no drag predicts (spec §2 gate note), which is a mild sanity check.

**Tuned estimates move too.** Each p50 scales with its anchor and the refitted b. Jun's script regenerates the spec §2 RS7 table, and that table should be attached to the PR.

---

## 5. Before/after for stock Garage numbers (AC 2)

The stock p50 equals the anchor (P1-10 AC). The display uses the "few runs" range at ×1.5 σ. **Factors at today's σ** (0.0702): ×0.9315 / ×1.0735. They reproduce the spec's RS7 7.8–9.0. If σ is refitted to ≈0.10, every range widens to about ±10%.

| Model | 60-130 before | Range before | 60-130 after | Range after (σ 0.070) | Shown ET (unchanged) |
|---|---|---|---|---|---|
| RS7 | 8.4 | 7.8–9.0 | **8.7** | **8.1–9.3** | — (hidden at stock) |
| RS6 | 8.2 | 7.6–8.8 | **8.7** | **8.1–9.3** | — |
| S8 | 9.0 | 8.4–9.7 | **10.5** | **9.8–11.3** | — |
| S6 | 9.8 | 9.1–10.5 | **11.5** | **10.7–12.3** | — |
| S7 | 10.1 | 9.4–10.8 | **11.5** | **10.7–12.3** | — |
| A8 4.0T | 11.5 | 10.7–12.3 | **12.4** | **11.6–13.3** | — |
| A6/A7 3.0T, A6/A7 2.0T | 13.1 / 13.4 / 15.2 / 15.5 | — | ⚑ option (b): "No sourced stock time yet" | — | — |

**R7 check.** After the change, the RS7 range (8.1–9.3) contains the owner Dragy run (8.72) and the low end of the C&D figures (9.1 for the Performance), but not the 2014 C&D split (9.7). That's intended under the owner-basis ruling, and the explainer copy should say the estimate is "Dragy-basis, like the board" (P1-14).

### AC (3): `judgeTime` on sourced pairs at offset −0.322, tolerance 0.6

| Pair (basis) | t | trap | expected | Δ | Result |
|---|---|---|---|---|---|
| C&D RS7 2014 (MAG) | 9.7 | 123 | 8.88 | +0.82 | **held** |
| C&D RS7 Perf 2017 (MAG) | 9.1 | 125 | 8.48 | +0.62 | **held** (marginal) |
| C&D S8 Plus 2016 (MAG) | 10.4 | 121 | 9.28 | +1.12 | **held** |
| C&D S6 2013 (MAG) | 12.4 | 115 | 10.48 | +1.92 | **held** |
| C&D S6 2016 (MAG) | 13.2 | 113 | 10.88 | +2.32 | **held** |
| Proposed S6 anchor, with C&D 2016 trap (hypothetical) | 11.5 | 113 | 10.88 | +0.62 | **held** |
| Owner Dragy RS7 / S8 Plus | 8.72 / 9.5 | none | — | — | unchecked (no trap) |

**⚑ Priya and Sofia.** Below about 125 mph trap, the `TRAP_TABLE` curve plus the tuned-population offset predicts stock and lightly modified cars 0.6–2 s quicker than they really run. Today nobody notices, because no stock runs rank. **Under D3-B, an honest stock or Stage 1 owner who enters a trap will be held.** I'm not proposing a fix here (`TRAP_TABLE` and the tolerance are out of scope per spec §3), but it needs its own item before user runs rank. Until then, AC (3) can't be met with real stock data. I suggest restating it as "each sourced pair is recorded with its `judgeTime` result", rather than "passes".

---

## 6. R6b: are the A8 stage figures quoted from 420 or 450?

| Source | Stock | Stage 1 | Implied base |
|---|---|---|---|
| Audi rating (via APR) | 420–435 hp | — | — [21] |
| APR, measured | **456 hp** / 506 lb-ft | 93 AKI: **545 hp** (+90 over 456). Range 530–578 by fuel; APR Plus 530 | ≈456 [21] |
| Unitronic D4 A8 4.0T, 91 octane (2013–16) | — | **524 hp / 534 lb-ft, "+74 hp"** | **450** (524 − 74) [22] |
| App today (APR Stage 1, A8) | 420 → normalised 450 | 450 + 82 = **532** | 450 |
| App if the base were 420 | | 420 + 82 = 502 | below every vendor claim |

**Finding: keep the 450 base for Stage 1.** The vendors' absolute Stage 1 figures (524–545) bracket the app's 532, and they don't fit a 420 base.

**Stage 2 is not sourced for the A8.** An A8L owner thread says "no stage 2 tune available for A8 4.0T… only S8" (undated, via a search snippet) [23]. One generic EA824 seller lists a ~570 hp Stage 2 without saying whether it covers the D4 A8 [24]. The app gives the A8 every Stage 2 variant at the S6 figures (APR +145 → 595, SRM +133, Unitronic +140). **⚑ Proposal for Jun (data):** either remove `a8` from the `ecu_s2` variant `hp`/`torque` maps, or keep the values with a "not offered for A8 by this vendor, confirm" note. Removing them is a parts-list change (AC "parts order preserved" is per model), so Priya decides.

---

## 7. `XR5657S` (catalog `xona_5657`) vs `XR5756` (board): not the same name, almost certainly the same intent

- **I found no Xona SKU "XR5657S" or "56-57S" in any retailer listing** [25].
- **`XR5756` is a real Xona X2C SKU:** 53 mm compressor inducer, 56 mm exhaust exducer, rated 300–600 bhp (retailer listings; the ratings vary by seller) [26][27].
- Xona has renamed parts before, for example "XRC5557S… previously named XR6157S" [25], and the catalog's own `xona_6564` → `XRC5764S` (`App.jsx:1050`). The digits aren't a stable wheel code across those renames, so you can't safely read "5657" vs "5756" as two different wheels.
- **The catalog entry describes the board's XR5756 cars.** `App.jsx:500` says `xona_5657` is "The leaderboard #1 turbo (4.10s 60–130)". The 4.10 s row is Miguel Romero, whose turbo is **`XR5756`** (`App.jsx:160`). XR5756 also appears on Trombley (4.91) and Jones (4.97). Two further problems:
  - That row is **#2** on the board, not #1. #1 is Level Performance on a G30-990a.
  - The `leaderboard:2` count (`App.jsx:500`) doesn't match the 3 XR5756 rows.
- The catalog's link history shows `xona_5657` once pointed at Xona's `57-57s` page, which `xona_5357` also uses (`vendor-link-qa.md` line 56). That's a third candidate SKU, **XR5757S**, which is on the board too (Kasaraneni, ¼-mile only).

**Proposal (data only, Jun):**
1. Keep the id `xona_5657` so saved builds don't break.
2. Relabel it to "XR5756 (X2C)", or to whichever SKU Darrell confirms. The C4/ET Spec builds are the authority. **⚑ Darrell: which turbo is it?**
3. Fix the copy at `App.jsx:500` to "On 3 board cars; #2 at 4.10s".
4. Set `leaderboard` to the actual row count.
5. Check how `lbClassOf`/turbo matching (`App.jsx:4897-4904`) maps "XR5756" and "XR5757S" rows to variants, so the "% run" and "proven" counts are right.

---

## 8. What would raise the confidence cheaply (no spend, no outreach from me)
- **Ask the private-beta drivers for one stock or near-stock Dragy 60-130 each**, as part of the D1-A beta. Owners of a stock S6, S7, S8 or A8 would replace every "low" row with a DRAGY source. Darrell would do the asking.
- Darrell or Jun should open the 403-blocked threads in a real browser ([2], [5], [11]) to confirm the figures I read from search snippets.

---

## Sources (accessed 2026-11-29)
1. C&D RS7 figures, AudiWorld repost (5 Sep 2013): https://www.audiworld.com/forums/s7-197/rs7-tested-car-driver-2853424/
2. Audizine, stock RS7 Dragy (search snippet; page 403): https://audizine.com/forum/showthread.php/874870-Stock-Quarter-Mile-RS7-Performance-I-m-Impressed!!!
3. C&D 2017 RS7 Performance (Yahoo syndication; search snippet, page 403): https://autos.yahoo.com/2017-audi-rs7-performance-223100342.html
4. Auto Zeitung, Audi RS 6 Avant (C7) test: https://www.autozeitung.de/audi-rs-6-avant-c7-test-der-audi-rs-6-im-test-62016.html
5. C&D 2016 S6 via the "2017 Audi S6" syndication (search snippet; page 403): https://autos.yahoo.com/2017-audi-s6-221800732.html
6. 0-60specs, S6 aggregator (C&D 2016 ¼; MT 2016): https://www.0-60specs.com/audi/s6-0-60-times
7. C&D 2013 S6, AudiWorld repost (12 May 2012): https://audiworld.com/forums/a6-c7-platform-discussion-194/c-d-tests-s6-%40-0-60-3-7-seconds-2826726
8. 2013 S7 article (12.3 @ 112.1): https://atlantablackstar.com/2013/01/18/audi-s7-audis-next-direct-high-velocity-shot-at-bmw-mercedes/
9. DragTimes 2013 S7: https://www.dragtimes.com/Audi-S7-Timeslip-28644.html
10. MT 2013 S8 (repost): https://www.autospies.com/news/Motor-Trend-2013-Audi-S8-Goes-0-60-MPH-in-Just-3-5-Seconds-73049 · https://mbworld.org/forums/c63-amg-w204/468201-2013-audi-s8-0-60-3-5-118mph-11-8-quarter-says-motortrend.html
11. C&D 2016 S8 Plus (Yahoo syndication; search snippet): https://autos.yahoo.com/2017-audi-s8-plus-210100920.html
12. AudiWorld, S8 Plus owner Dragy (21 May 2018): https://www.audiworld.com/forums/a8-s8-d4-platform-discussion-190/dyno-results-audi-s8-mods-2948700/page3/
13. C&D A8L 4.0T, forum repost: https://www.germancarforum.com/threads/reviews-2013-audi-a8-l-4-0t.47914/latest
14. MT 2013 A8L 4.0T (repost): https://autospies.com/news/Motor-Trend-2013-Audi-A8L-4-0-Is-the-King-of-Value-and-Performance-Against-the-Competition-74106/
15. MotorWeek 2012 A6: https://motorweek.org/road_tests/2012_audi_a6/
16. 0-60specs, A6 aggregator (MT 2016 3.0T): https://www.0-60specs.com/audi/a6-0-60-times
17. 0-60specs, A7 aggregator (C&D 2012): https://www.0-60specs.com/audi/a7-0-60-times
18. Edmunds 2012 A7 road test: https://www.edmunds.com/audi/a7/2012/road-test-3//1000
19. Motor1, 2016 A6 2.0T quattro review: https://www.motor1.com/reviews/65024/review-2016-audi-a6-20t-quattro/
20. US A7 engine line-up (3.0T, TDI, S7, RS7): https://www.cars.com/articles/2014-audi-a7-whats-new-1420685792428 · https://audiworld.com/?p=20707
21. APR ECU upgrade, 4.0T EA824 A8 (search snippet; page 403): https://www.goapr.com/products/software/ultralink/parts/ECU-40T-EA824-A8
22. Unitronic D4 A8 4.0T Stage 1, 91 octane (search snippet; page 429): https://foreignautomotive.ca/products/unitronic-audi-a8-4-0l-tfsi-stage-1-91oct · https://www.bmptuning.com/collections/software-tuning/products/unitronic-stage-1-ecu-tune-d4-a8-4-0t-v8
23. AudiWorld D4 "Tuning options for 4.0T" (search snippet): https://www.audiworld.com/forums/a8-s8-d4-platform-discussion-190/tuning-options-4-0t-2954056/
24. TuneZilla EA824 listing: https://www.urotuning.com/products/tunezilla-performance-ecu-tune-audi-c7-4-0t-tfsi-ea824-a8-r8-rs5-rs6-rs7-s6-s7-s8-420hp
25. STM, Xona XRC5557S ("previously named XR6157S"): https://stmtuned.com/products/x2b-standard-rotation-turbo-xrc5557s
26. RealStreet, Xona X2C XR5756 53 mm: https://www.realstreetperformance.com/xona-rotor-turbo-x2c-xr5756-htz-billet-53mm-ball-bearing-v-band-stainless-82-ar-300-600hp.html
27. Motorsport Calibrations, X2C XR5756 300–600 bhp: https://www.motorsportcalibrations.co.uk/collections/xona-rotor-x2c-turbochargers?page=2

---

## Build brief for Jun (Priya, 2026-11-29): one pass on `feat/whp-likely-times` from `84b2f5a`
The rulings are in `specs/whp-and-likely-times-model.md`: S1–S6 (P1-11) and R9–R15 (QA). Don't push, and don't touch `main`. Commit each step separately, so Sofia can bisect.

**Step 0: check first.** Diff `MODELS` in `src/lib/boardData.js` against `d88c852:src/App.jsx:188-199` (Marcus read the latter). Then report how a saved A8 build with an `ecu_s2` variant behaves once `a8` is removed from that variant's maps. If it crashes or silently keeps +145, stop and tell Priya before step 3.

**Step 1: anchors (data), S1.** In `MODELS`, set `t60130` to RS7 8.7, RS6 8.7, S6 11.5, S7 11.5, S8 10.5, A8 12.4. Leave ETs and hp unchanged. Add a one-line source/basis comment per row ("owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3"). Then run `npm run calibrate`. **If the gate fails, revert step 1 and report.** Commit the JSON and paste its b, σ, C and RMS into the PR description, with the regenerated RS7 table and a before/after table of every stock and tuned Garage number for each 4.0T model.

**Step 2: unsourced models (small code), S2.** Set `t60130: null` for the four 2.0T/3.0T rows (A6/A7 3.0T, A6/A7 2.0T; use the ids as they appear in `MODELS`). `likelyTimes` returns `{none: true}` for a null anchor, and the Garage tile, part-card time deltas, ET tile and live region show "No sourced stock time yet". Whp is unchanged. Add a test that a null anchor never becomes 0 anywhere (`7235f17` class), and that calibration skips those rows. Keep `a7_20t` in `MODELS`.

**Step 3: A8 Stage 2 (data), S4.** Remove `a8` from every `ecu_s2` variant's `hp`/`torque` maps. The parts-order test stays per-model, and A8's new order goes into the before/after table.

**Step 4: Xona copy (data), S5.** Keep the id and label of `xona_5657` until Darrell answers D14 item 3. Change the copy at `App.jsx:500` to "On 3 board cars · quickest ran 4.10s", with no rank number. Set `leaderboard` to the count of rows your turbo matcher actually maps to it (`App.jsx:4897-4904`), and note in the PR what it does with "XR5756" vs "XR5757S".

**Step 5: BUG-030 (code, `lib/integrity.js`), R9.** On the model basis only: `held = delta < −tol`. If `delta > tol`, return `held: false, slow: true`. The UI shows the note "Slower than we'd expect for {whp} whp. Check the run type and your parts." in `--text-2`, never as held styling. `run_verified` gets `slow_flag`. The trap basis is unchanged (two-sided). Tests: the demo S6 8.92 s run is not held, and shows the slow note. A 4.30 s run on a stock S6 is still held. Every sheet row keeps its status (Skip is still the only held row).

**Step 6: swap cards (code), R10.** When the slot holds another variant, the card shows p50(current) − p50(current with this variant swapped in), labelled against the fitted part: "0.4s quicker than your X", "0.4s slower than your X", or "about the same as your X" under 0.05 s. The fitted part's own card and empty-slot cards keep `partGain` (R4). Tests: XR6564S fitted → the Pinnacle card reads slower, and its magnitude equals the p50 difference.

**Step 7: BUG-031 (CSS), R11.** Make the range non-breaking at 375px, with `est` on the same line or under the value, and 19 px if needed. Check `6.3–7.3`, `4.7–5.1` and `10.9–11.3`.

**Step 8: BUG-032 (one string), R12.** The fast-side held reason becomes "{Δ}s quicker than the {lo}–{hi} s estimate for {whp} whp", using the displayed range.

**BUG-033:** Darrell ruled it directly ("treat unchecked runs as claims", R23 in the WHP spec). The coordinator gives Jun that build step, and this brief has no step for it.

**Hand back to Sofia with:** the SHA, `npm test` count, calibrate output, the before/after tables (numbers, and **who is held**: demo seed + her fixture, under `84b2f5a` vs the new SHA), and anything in step 0 that surprised you. Sofia re-runs BUG-029 (P0-12's cases) and BUG-030 to BUG-032, plus the E1/E10 probes.
