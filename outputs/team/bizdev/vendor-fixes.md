# P1-06 Vendor-link residuals

Marcus · started 2026-11-29 · Input: `outputs/vendor-link-qa.md` §"Still flagged" + §"Vendors that block automated checking"
Catalogue lines refer to `src/App.jsx` in the current working tree. **I haven't changed any code.** Jun owns code changes. Prices are from public vendor pages on the date shown. Retail prices move, so treat them as a check, not a commitment.

Status key: **Fix** (verified replacement ready) · **Remove/Swap** (recommend pulling) · **Human check** (needs a real browser; the vendor blocks scripted clients) · **New finding** (not in the original QA)

---

## A. The three flagged items, plus two new findings

### A1. StopTech "Trophy Sport 380" (`stoptech_bbk`, L1469): **Remove (recommended)**
- **Fitment.** I still can't confirm a StopTech Trophy Sport application for the C7 S6/S7. The only StopTech kit I found listing the S6/S7 2013–2017 is a Vivid Racing listing, part `82.895.5N00.21` (blue caliper, slotted one-piece rotor), and it isn't a Trophy Sport. Vivid returns 403 to scripted clients, so I couldn't read the caliper or rotor spec. Source: https://www.vividracing.com/stoptech-big-brake-kit-blue-caliper-slotted-onepiece-rotor-front-front-p-151641427.html (search snippet only, needs a human check).
- **New finding: the current link doesn't do what the catalogue says.** `https://www.achtuning.com/?s=stoptech` loads the **Achtuning homepage**, not a StopTech search (fetched 2026-11-29). Achtuning's StopTech brand page (`https://www.achtuning.com/brands/StopTech.html`) loads, but it lists rotors only and has no C7 big brake kit. The round 2 QA recorded this link as "Fixed (dealer search fallback)". It returns 200, but it fails v1 "done" #4 because it's neither the product nor a labelled search page.
- **Recommendation:** remove `stoptech_bbk` from the `big_brake` slot. `brembo_bbk` (Brembo GT, listed by Vivid for RS7/S6/S7 2013–2018) stays as the C7-fitment option. If Darrell wants a second option, a human should confirm `82.895.5N00.21` (caliper, rotor size, price) in a browser first. The label "Trophy Sport 380" would then have to change to whatever that kit actually is.
- **Jun:** if it's removed, saved builds that reference `stoptech_bbk` have to resolve gracefully (the same no-orphan rule as `ie_dp`). Either keep the id with a "no longer listed" state, or map it to "no selection" in that slot.

### A2. KW Variant 3 (`kw_v3`, L1392): **Fix price + label, then a human check on fitment**
- **The catalogue price of $2,249 is below every US listing I found.** Search results (2026-11-29) for the C7/4G V3, KW part `3521000B`: NGP about $3,074, FRSport $3,167.69, Auto Barn $3,828.63 (backordered), NAPA $3,494.00 ("2012–2018 A6"). The NGP page title confirms "KW Coilover Kit V3 Audi A6 (C7/4G)", but the price block didn't render to my fetch, and an earlier fetch was rate-limited (429). The original QA saw $3,494 at NGP. The **RS6 C7 without self-levelling** kit is a separate part, `3521000K`, about $4,064.
- **Fitment.** Every listing for `3521000B` says **A6** (C7/4G). I found no listing that names the S6/S7. The in-app note already tells users to confirm the part number for their trim.
- **Recommendation:** (1) price → **3,100** (rounded from the lowest US listing seen, and labelled "from" if the UI supports it). (2) Label → `Variant 3 (A6/A7 C7 kit)`. (3) A human confirms the NGP price in a browser and asks NGP or KW which part number fits the S6/S7. If none does, swap the entry or remove it. NGP is in our catalogue and is a sensible partner target, so that question doubles as a first contact (pipeline, for Darrell to send).
- Sources: https://store.ngpracing.com/products/kw-coilover-kit-v3-audi-a6-c7-4g · https://www.napaonline.com/accessories/kw-suspension-coilover-shocks/14765a48 · https://frsport.com/products/kw-suspension-3521000b-audi-a6-c7-4g · https://onefastshop.com/products/kw-v3-coilover-kit-audi-rs6-c7-without-self-leveling-2013-2018

### A3. Duplicate `milltek_res` id (L1311 in `catback`, L1618 in `catback_full`): **Fix, plus a new finding**
- **New finding: both "Resonated" entries link to the *non-resonated* product.** The URL `…/non-resonated-non-valved-cat-back-…/p3274` resolves to "Non-Resonated Cat-Back Exhaust | Audi C7 S6 S7 | **SSXAU331**" (fetched 2026-11-29). So a user who picks "Resonated" lands on the louder system. This is a wrong link, not just a duplicate-id bug.
- **Verified resonated page:** https://www.milltekcorp.com/Milltek_Resonated_CatBack_Exhaust_Audi_C7_S6_S7_Polished_Tips--product--3748.html: "Milltek Resonated Cat-Back Exhaust | Audi C7 S6 S7 - Polished Tips", SKU **SSXAU332**, fits S6 4.0 TFSI C7 quattro and S7 Sportback 4.0 TFSI 2012–2018. Fetched 2026-11-29.
- **Prices are also off.** The catalogue lists Non-Res $1,950 and Res $1,799, which makes the resonated system the cheaper one. Milltek US list prices on 2026-11-29 were Non-Res SSXAU331 **$3,038.80** and Res SSXAU332 **$3,306.30**. Both were on a temporary ~15% sale ($2,582.98 / $2,810.36), so use the list prices, not the sale prices.
- **Recommendation (Jun):**
  1. Point both Resonated entries at the SSXAU332 URL above.
  2. Prices → Non-Res 3,039 and Res 3,306 (list) in both slots (`milltek_cb`, `milltek_nonres`, both `milltek_res`).
  3. Deduplicate: keep `milltek_res` as the id in **one** slot so saved builds keep resolving, and give the other slot's entry a new id (e.g. `milltek_res_full`). Jun should check which slot's saved selections exist (`builds.installed_map` / `wishlist_map`) before choosing, and add a read-time alias so old saves don't drop.
  4. While in there: the `catback` and `catback_full` slots have the same two products twice (AWE Touring/Track and Milltek Res/Non-Res). That's worth a product question for Priya (are both slots needed?), but it isn't a P1 blocker.

### A4. Akrapovič "Slip-On Titanium": **Human check (label may be wrong)**
- The URL loads, but the product block renders "Evolution Line (Titanium) for null null null", product code **S-AU/TI/6H**, with no price and a "find a reseller" route only. "Evolution Line" is Akrapovič's naming for its fuller systems, which may not match our "Slip-On" label. Needs a human to load it in a browser, confirm the product name and C7 S6/S7 fitment, and relabel if needed. The QA lists the entry twice, so check whether that's another duplicate id.

### A5. Summit Racing, Russell product line (3 entries: -6/-8/-10AN fuel lines): **Human check (may be dead)**
- `https://www.summitracing.com/search/product-line/russell-performance-products` rendered **"No Results Found … 0 results"** to my fetch. That could be a JS-rendered page that a fetch can't see, or the search URL may be dead. If it shows zero results in a real browser, swap to Summit's Russell brand page or to a specific -AN hose listing, labelled as a category link.

---

## B. The 24 "Unverified" links: click-through checklist (for a human in a real browser)

These vendors block scripted clients, so the AC's "manual click-through in a real browser" has to be done by a person (Darrell or Sofia). I tried again from here: ECS 403, AEM 403, Vivid 403, and Injector Dynamics failed on its incomplete TLS chain. **None of these are confirmed broken.**

For each: open it in a normal browser at 375px and desktop. Record **(a)** loads Y/N, **(b)** lands on the right product, or on a labelled search/category page, **(c)** C7 4.0T fitment shown Y/N, **(d)** price seen.

| # | Variant (QA label) | URL host / path | My re-check 2026-11-29 | a | b | c | d |
|---|---|---|---|---|---|---|---|
| 1 | AEM Methanol Injection | aemelectronics.com /products/water-methanol-injection-systems/ | 403 | | | | |
| 2–3 | Akrapovič Slip-On Titanium (×2) | akrapovic.com /en/car/product/14915/… | Loads. Label in question (A4) | | | | |
| 4–7 | NGK SILFER8C7ES ×3, NGK HR9 | ecstuning.com …/Spark_Plugs/NGK/ | 403 | | | | |
| 8 | Denso IKH01-27 | ecstuning.com …/Spark_Plugs/Denso/ | not retried | | | | |
| 9 | ECS Performance Intake | ecstuning.com …/Air_Intakes/ | not retried | | | | |
| 10 | ECS Catless Race DP | ecstuning.com …/Downpipe/ | not retried | | | | |
| 11, 13 | ECS Valved Cat-Back (×2) | ecstuning.com …/Cat_Back/ECS/ | not retried | | | | |
| 12 | ECS Competition A2A FMIC | ecstuning.com /b-ecs-parts/…012711lakt/ | not retried | | | | |
| 14–15 | APR Stage 1+ / Stage 2+ | goapr.com …/ECU-40T-EA824-S67 | QA: confirmed in a browser 2026-07-30. Re-confirm | | | | |
| 16–17 | APR DSG Tune / ZF8 TCU Tune | goapr.com …/TCU-DL501-MLB | QA: confirmed in a browser. **Check: a DL501 (DSG) page used for a "ZF8 TCU Tune"** | | | | |
| 18 | ID1050x Port Kit | injectordynamics.com /injectors/id1050-xds/ | TLS chain error | | | | |
| 19 | Hawk HPS 5.0 | jhmotorsports.com …hawk-hps-street-for-400mm-c7… | not retried (HTTP 450 in QA) | | | | |
| 20–22 | Russell/Earls -6/-8/-10AN | summitracing.com …/russell-performance-products | "0 results" (A5) | | | | |
| 23 | Brembo GT 6-Pot Kit | vividracing.com …-p-152460269.html | 403. Also note: the URL says "8piston" but the label says "6-Pot" | | | | |
| 24 | Whiteline Adjustable Set | whiteline.com.au /products/vehicle/audi | not retried | | | | |

Two **label-accuracy questions** came up while building this list. They're product facts for Jun/Priya, not link health:
- **#17:** "ZF8 TCU Tune" links to APR's `TCU-DL501-MLB` page. The DL501 is the 7-speed S tronic, not the ZF8. Confirm APR has a ZF8HP TCU product for the 4.0T, or relabel or remove.
- **#23:** The Brembo URL slug reads "8piston", while the catalogue label says "GT 6-Pot Kit" and the notes say "6-piston". One of them is wrong.

---

## C. Where this leaves the AC
- AC (1), a verified URL/price/fitment or a removal recommendation for each flagged item: **done for StopTech, KW and Milltek**, with KW's price and fitment pending a human browser check. **Two new items raised** (Akrapovič label, Summit search).
- AC (2), Jun dedupes `milltek_res` without orphaning saved builds: the recommendation is above (A3). The link is also wrong, so this is more than housekeeping.
- AC (3), manual click-through of the 24: the checklist is ready (section B). It needs a human.

## D. Partnership note (pipeline input, nothing sent)
NGP (New German Performance), Milltek US and Achtuning all came up here. The cleanest first contact with any vendor is a **fitment/accuracy question** ("which KW part fits the S6/S7?"), not a commercial ask. It shows we care about getting their product right on the page, and it puts no pressure on the leaderboard. I'll carry this into `pipeline.md`.

---

## E. Brand/name string checks (2026-11-30)
Catalogue lines refer to `src/lib/catalog.js` (agent-a5452d worktree). Research only, no code changed.

| # | Entry (line) | Current | Correct string | Verdict |
|---|---|---|---|---|
| E1 | `nos_port` (L808) | brand `NOS / Nitrous Outlet`, short `NOS` | brand **`Nitrous Outlet`**, short **`Nitrous Outlet`** | **Fix.** The buy link is Nitrous Outlet's own X-Series Core EFI kit (part 22-CORE1). Nitrous Outlet is an independent Texas maker (CEO David "Nitro Dave" Vasser, own-brand systems since 2005). NOS is Holley's brand. Using "NOS" names a company whose product isn't at the link, which is a trademark/accuracy risk (legal flag). |
| E2 | `motul_xclean_5w40` (L195), `motul_xpower_10w60` (L216) | `8100 X-Clean…` / `Motul X-Clean`; `8100 X-Power…` / `Motul X-Power` | **`8100 X-clean`** / **`Motul X-clean`**; **`8100 X-power`** / **`Motul X-power`** | **Fix (casing).** Motul's own pages put product names in all caps ("MOTUL 8100 X-CLEAN GEN2 5W-40", "MOTUL 8100 X-POWER 10W-60"). Where Motul uses mixed case (its technical data sheet text and file names, e.g. "8100 X-power 10W-60 (GB).pdf", "MOTUL 8100 X-clean 5W-40"), the second word is lower-case. That matches our existing `X-cess`. Also change "X-Clean" in the notes at L191/L198. **Also:** the product is "X-clean **Gen2** 5W-40" (SKU 109761), and the notes already say Gen2. **New finding:** the `motul_xpower_10w60` buyUrl searches Amazon for "Motul 300V Power 10W-60", which is a different Motul product line. It should search "Motul 8100 X-power 10W-60". |
| E3 | `id1050_port` (L803) | `ID1050x Port Kit` / `ID1050x` | **`ID1050x`** (lower-case x) | **No change.** Injector Dynamics writes it with a lower-case x ("ID1050x", X-Series). The release text reproduced by DSPORT uses "ID1050x". Retailers vary (Summit and Full-Race use "ID1050X"), so don't follow them. I couldn't read injectordynamics.com directly because of its TLS chain error, so a human glance at the page is a nice-to-have. |
| E4 | `xona_5657` (L261) | id `xona_5657`, label/boardTurbo `XR5756` | **`XR5756`** (X2C family) | **The label is right and the id is wrong.** Xona sells an X2C XR5756 (300–600 hp, listed at Realstreet Performance and Motorsport Calibrations). I found no Xona "XR5657" / "56-57" anywhere. The id is a transposition, but the L258 comment says it stays for saved-build compatibility (Darrell, D14 item 3). That's fine: ids aren't shown to users. If it's ever renamed, it needs a read-time alias. One retailer lists a 53mm compressor inducer, so don't read the name as wheel mm. |

Sources: Nitrous Outlet buy link (https://nitrousoutlet.com/products/x-series-core-efi-nitrous-kit, rate-limited 429 to my fetch; product confirmed via https://jegs.com/i/Nitrous-Outlet/971/22-80000/10002/-1 and https://www.hawksmotorsports.com/x-series-core-efi-single-nozzle-wet-nitrous-system-nitrous-outlet), company: https://hemirace.com/sponsors/nitrous-outlet/ , https://www.enginelabs.com/?p=280791 · Motul: https://motul.com/en-IS/products/17702 , https://motul.com/en-AU/products/17950 , https://motul.com/00/en/products/8100-x-clean-5w40 , https://azupim01.motul.com/media/motulData/DO/base/8100_x-clean_5w-40_en_fr_motul.pdf · ID: https://dsportmag.com/the-scene/injector-dynamics-releases-id1050x/ · Xona: https://www.realstreetperformance.com/xona-rotor-turbo-x2c-xr5756-htz-billet-53mm-ball-bearing-v-band-stainless-63-ar-300-600hp.html , https://www.motorsportcalibrations.co.uk/collections/xona-rotor-x2c-turbochargers?page=2
