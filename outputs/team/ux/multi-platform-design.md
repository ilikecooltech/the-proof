# UX spec: more than one board (multi-platform design, L-05)

Owner: Theo · Builder: Jun · Tester: Sofia · Plan owner: Priya · 2026-11-30
Status: **Design spec, written ahead of G0 at Darrell's request (2026-11-30). MP-1..3 approved (A) by Darrell, 2026-11-30 (`DECISIONS.md`). Nothing here is built, and no user-visible part starts before G0/G1** (`specs/platform-expansion-plan.md` §3); Jun's invisible registry groundwork is the approved exception. It covers the refactor (registry with only `audi-40t`) and the first new board, the BMW S58 (PX-1).
**Revision 2026-11-30 (Theo, later):** Priya's registry rulings D-1..D-4 (plan §4.5). Platform ids are the registry id `{make}-{engine}` (`audi-40t`, `bmw-s58`), never the URL slug (§2.1); folder `src/platforms/audi-40t/` (§7.3); old rows read as `audi-40t` (§8.3, AC 12); `requestable[]` uses D-2 ids and gains `bmw-s58` until the S58 is `beta` (§1.4); D-4 About line voice-checked (§7.1). Slugs stay open under PX-5 (Darrell).
Mockup: `ux/mockups/multi-platform-v4.html` (12 screens at 375px, dark, self-contained, v4 tokens).
Reads with: `specs/platform-expansion-plan.md` (§4 registry, §4.3 routing, §5 kit, §6 edge cases and AC, §9 PX-5), `ux/visual-direction-v4.md` (approved, V1–V3 = A), `ux/evidence-labels.md`, `ux/whp-and-likely-times.md`, `ux/honest-stats-copy.md`, `ux/psychology-ux-map.md` row 15, `bizdev/platform-expansion-research.md`, `growth/platform-community-research.md`.

**PX-1 is resolved: the S58 is second** (Darrell, 2026-11-30, `DECISIONS.md`). Order after the 4.0T: **BMW S58 → B58 → Audi 2.5T** (plan §1, §2.3). Every screen here is still written as `{platform.*}`, so the same spec serves each board in turn. Where the S58 needs something specific, it's called out (§2.5, §5.1). The mockup uses the S58 and B58 because they show the hardest cases (mixed drivetrains, chassis filter, km/h).

**Data rule for this spec and the mockup.** I haven't invented any platform facts. Stock times, loss constants, weights, ceilings, stage hp, class rules and catalog fitment for new platforms come from K2 (Marcus, catalog), K3 (anchors and calibration) and K5 (classes). None of those exist yet. Wherever a new platform's number would show, the mockup prints a placeholder (`###`, `#.#–#.#`) and this spec names the registry field. The only numbers shown are the user's own example run values, which are labelled illustrative.

---

## 0. The rules this design keeps

1. **A board is an engine.** Its name is the make plus the engine code ("BMW S58 board"). Chassis and model are filters on a board, never a board of their own.
2. **Platforms get no colour.** No accent per board, no make colours, no logos, no badges. BMW's M tricolour would collide with v4 anyway: blue is "computed for your car", red is "error", and purple was rejected for claims. Colour stays evidence (`visual-direction-v4.md` §0). A board is told apart by **words**: its name in the header, the Times heading and the page title.
3. **Nothing changes for a 4.0T owner** until a second board is `live`. With the registry holding only `audi-40t`, every screen in this spec renders exactly as today (plan §6 AC 1), with one deliberate copy change: the Times heading reads `60–130 · AUDI 4.0T BOARD` (§2.5). The picker, the header switcher and the grouped model list appear only when `live` platforms ≥ 2.
4. **Thin-data rules key off counts, not status.** A board can be `live` and still thin. "Wide" ranges, the hidden ET/trap estimate and hidden "% of builds" follow the counts in §4, on every board, including the 4.0T.
5. **Existing vocabulary is unchanged:** verified, held, claim, sheet, est, "would place #N (unranked)". "Stage" names a tune level and nothing else (turbo product names that contain "Stage", such as a vendor's "Stage 2" turbo, appear only as the part's name, never as our class or stage label). Wheel hp comes from one stated assumption per drivetrain per board, and the same car shows the same whp on every screen. Consequences are stated before submit.
6. **Hick's law in setup** (`ux/psychology-ux-map.md` row 15): five fields, no more. The engine family is a **group heading inside the Model field**, not a sixth field.

---

## 1. Getting onto the right board: `/`, the picker and vehicle setup

### 1.1 Routing (what `/` does)

| Who arrives at `/` | `live` platforms = 1 (today, and through private beta) | `live` platforms ≥ 2 |
|---|---|---|
| Signed in, car saved | Garage, 4.0T (as today) | Garage on **their car's** platform. No picker. |
| Signed out, car in local storage | Garage (as today) | Garage on that car's platform. No picker. |
| New visitor | 4.0T (as today) | **Platform picker** (screen 01) |
| Deep link `/s58` etc. | That board if `live` or `beta`; else not-found | Same |

- `beta` boards are reachable by URL and never listed in the picker (plan §4.2). `hidden` boards return the not-found state, so they don't leak.
- Slugs are lower-case. `/S58` 301s to `/s58` (client redirect is fine until L-01).
- Unknown slug (`/xyz`): screen 12. H1 **"No board at /xyz"**, body **"Boards are named by engine, like /40t."**, primary button **"See all boards"** (to `/`). No auto-redirect: a silent redirect to the 4.0T would put a BMW owner on an Audi board with no explanation.
- `/@handle` is unchanged (plan §4.3).

### 1.2 Platform picker (screen 01, new, `/` with ≥ 2 live boards)

Layout at 375 (18px gutters):
- Header: wordmark only (no switcher, no build chip: there's no board yet).
- H1 26/700 **"Pick your engine"**, 16px below the header.
- Sub 14/400 `--text`: **"Each engine has its own board. A time only lines up against cars with the same engine."**
- List (`<ul>`, 8px gap, 20px below the sub). One row per `live` platform, in registry order (not by size or run count: the picker shouldn't anchor on popularity).
  - Row = a link (`<a href="/{slug}">`), min-height 72px, `--surface`, 1px `--line-strong`, radius 8, padding 14. Chevron › 16px in `--action` on the right (the "you can press this" cue; the row itself isn't orange because nothing is selected yet).
  - Line 1: `{platform.label}` H3 15/600 `--text-hi`, e.g. **"BMW S58"**.
  - Line 2: `{platform.modelsLine}` 12/400 `--text-2`, e.g. "M3 · M4 · M2 · X3 M · X4 M". Model names here are **descriptive** (nominative use, Marcus §7.2), in plain text, never stylised.
  - Line 3: meta 11px mono `--text-3`: `60–130 MPH BOARD`. **No counts on the picker.** Counts belong on the board, where they come with their labels.
- Text button below the list (§9.6 Text, 44px): **"My car isn't listed ›"** → §1.4.
- Footer 10px mono `--text-3`: **"NOT AFFILIATED WITH AUDI, BMW OR TOYOTA."** (makes = the union of `live` platforms' `makes[]`; counsel to confirm wording, K8/PX-6).

Picking a row goes to `/{slug}` (that board's Times board, read-only for a visitor). It saves nothing. The visitor sets up a car from there ("Set up my car" on the board, or the Garage tab).

States: **loading** is not a state (the registry is bundled JSON). **One live board** never shows the picker. **Error** n/a.

### 1.3 Vehicle setup, grouped by engine family (screen 02)

The five fields stay: **Model → Year → Tune → Fuel → Where it ends up.**

| Change | Today (4.0T only) | Multi-platform | Why |
|---|---|---|---|
| Field order | Year → Model | **Model → Year** (only when `live` ≥ 2; unchanged with one board) | Years differ by model (C7 2012–2019, G8x 2021+). Asking year first would show years the car can't have. |
| Model field | 6 cards, each noting `4.0T TFSI` | **One engine group shown** (the board you came from, or your car's), heading `{platform.label}` 10px mono label + the models as cards. Card note = chassis + years (`G80 · 2021+`), because the group heading already names the engine. | Hick's law: 5–8 choices, not 20+. |
| Other engines | n/a | Text button under the grid: **"Different engine ›"** expands the other `live` groups in place (each with its heading). One level only, no nested menus. | A wrong-board arrival is one tap from fixed. |
| Not listed | n/a | Text button: **"My car isn't listed ›"** (§1.4) | L-17 |
| Engine swap | n/a | Last card in each group: **"Other car with this engine"** → reveals one optional text field, **"Chassis (optional)"**, max 40 chars (§8.1) | Plan §6 edge case 1 |
| Year pills | `SETUP_YEARS` 2012–2019 + "86% of members" under 2016 | `models[].years` from the registry. The "% of members" note shows only when `communityStats` exists **and** N ≥ 20 (§4). | It's a 4.0T stat. On a new board it'd be invented. |
| Tune | Stock / STG 1 / STG 2 / Custom, hp from `SETUP_STAGES` | Same four labels on every board; hp per model from the registry (K3). | "Stage" = tune level, everywhere. |
| Fuel | 91/93 · E30 · E85 | ≤ 3 chips from `platform.fuels[]` (K2). Stock still dims fuel. | Some boards will want E50 instead of E30; that's data. |
| Where it ends up | Reliable daily / Big turbos / Big single, from `CEILINGS` | Labels and ceilings from `platform.goalPresets` (K2). Labels name hardware ("Upgraded turbos"), never "Stage 3". | 750/850/1040 are 4.0T numbers. |

- **B58 is the stress case** (a dozen BMW chassis plus the Supra, Marcus §4.2). If a group has more than 8 models, show the 6 with the most saved vehicles (or registry order before there's data) and a **"More {platform.label} cars (N) ›"** text button. Still one field.
- **The hp readout before a model is picked** reads **"Pick your car to see an estimate"** (14/400 `--text-2`), no number and no bar. Today it always has a model, so this state is new.
- **Changing model to one on another platform** after a car is saved triggers the consequence in §8.2 before save.
- **Unsaved-change guard** (`App.jsx:4284`, "Leaving a vehicle edit mid-change must ASK") is unchanged.

A11y: each group is a `<fieldset>` with `<legend>` = `{platform.label}`; model cards stay `aria-pressed` buttons (the current pattern). "Different engine ›" is a `<button aria-expanded>` controlling the extra groups. Focus stays on the button after expanding; the new groups follow it in DOM order.

### 1.4 "My car isn't listed" → `platform_requested` (screen 03)

A bottom sheet (`role="dialog"`, `aria-modal`, sheet-top 48px, title **"Which engine is it?"**).
- Sub 13/400: **"We add engines where owners already log 60–130. Tell us yours and it counts toward the next board."**
- Radio list (`<fieldset>`, legend = the title, visually hidden duplicate), rows min-height 48px (a label may wrap to two lines at 375; it never truncates), one per family in the global `requestable[]` enum (owned by Priya; ids per plan §4.5 D-2), shown in enum order:

  | `family` id (sent) | Label (shown) | Stays until |
  |---|---|---|
  | `bmw-s58` | BMW S58 (M3, M4, M2, X3 M, X4 M) | The S58 goes `beta` (its count sizes the beta invite list) |
  | `bmw-b58` | BMW/Toyota B58 | The B58 goes `beta` (demand trigger, plan §1.1) |
  | `audi-25t` | Audi 2.5T | The 2.5T goes `beta` (demand trigger, plan §1.1) |
  | `mercedes-m177-m178` | Mercedes-AMG M177/M178 | Priya edits the enum |
  | `nissan-vr38` | Nissan VR38 (GT-R) | " |
  | `porsche-992-turbo` | Porsche 992 Turbo | " (the one id that isn't `{make}-{engine}`: no single engine code is unambiguous) |
  | `hyundai-33t` | Kia/Genesis 3.3T | " |
  | `vw-ea888` | VW/Audi EA888 | " |
  | `ford-coyote` | Ford Coyote | " |
  | `gm-lt` | GM LT | " |
  | `nissan-vr30` | Nissan VR30 | " |
  | `subaru-fa24` | Subaru FA24 | " |
  | `other` | **Something else** | Always, always last (reserved; never a registry id) |

  The id's make is the engine's maker, so a label can name more makes than its id (`bmw-b58` = "BMW/Toyota B58", `hyundai-33t` = "Kia/Genesis 3.3T"). Labels are what owners call the engine; ids are for joins and never render. A family whose id is a `live` or `beta` platform is not listed (beta boards aren't public yet, and live ones are in the picker). Ids are **frozen from the first `platform_requested` event**. Selected radio = `--action` ring + `--action-bg` row fill (orange = selected).
- Consequence line above the button (10px mono `--text-3`): **"SENDS ONE ANONYMOUS COUNT. NO EMAIL, NO ACCOUNT."**
- Primary: **"Count my engine"**. Disabled (`aria-disabled`, reason "Pick an engine first") until a radio is chosen.
- Done state (same sheet): H3 **"Counted."** Body **"No date promised. Boards open where owners already log runs. You can read every board in the meantime."** Text button **"Close"**.
- Fires `platform_requested {family}` (the id from the table, so it joins straight to `platform` the day that family gets a board) once per family per device (local flag). No free text, no PII, no email capture (we have no way to notify, so we don't promise to).
- **Something else** sends `family: "other"`. No text field. If `other` becomes a large share, Priya adds families to the enum.

---

## 2. Board identity and switching (screen 04)

### 2.1 Ids, names and URLs (names: MP-1 = A, approved; slugs: PX-5, still Darrell's)

**Id vs slug (plan §4.5 D-1).** The registry `id` is `{make}-{engine}` (lower-case ASCII, hyphens, no dots). It's the folder name under `src/platforms/`, the `platform` value in every table and `car_snapshot`, and every analytics property. It's immutable once any row or event carries it, and it never renders. The **slug** is URL-only, mapped to the id through the registry, and is PX-5 (open). The slugs below are PX-5 recommendation A and change only in the URL column if Darrell picks otherwise.

| Registry id (stored) | Slug (PX-5, rec. A) | Board name (UI, titles) | Short (header) | `modelsLine` (picker, descriptive only) |
|---|---|---|---|---|
| `audi-40t` | `/40t` | Audi 4.0T board | AUDI 4.0T | S6 · S7 · RS6 · RS7 · A8 · S8 |
| `audi-25t` | `/25t` | Audi 2.5T board | AUDI 2.5T | RS3 · TT RS |
| `bmw-s58` | `/s58` | BMW S58 board | BMW S58 | M3 · M4 · M2 · X3 M · X4 M |
| `bmw-b58` | `/b58` | B58 board | B58 | BMW M240i · M340i · M440i · Z4 M40i · Toyota Supra … |

- **B58 has no make in its name** because it's two makes; the picker's line 2 names both. "BMW/Toyota B58 board" was the alternative; it reads as a co-brand.
- **Never:** "M3 board", "Supra board", "Official", "The S58 record book", make fonts, logos, roundels, stripes or the make's colours. Model names appear only as plain descriptive text (picker line 2, model cards, chassis filter, board row spec lines).
- Page `<title>`: **"BMW S58 board · The Proof"**. OG stays the site OG until L-01 (plan §4.3).

### 2.2 The header

Today: 40px, wordmark left, build chip right (`visual-direction-v4.md` §9.7). With `live` ≥ 2:
- Height **44px** (so the switcher meets our 44px target; this is the one v4 header change, §9).
- Left: wordmark, then 12px gap, then the **board switcher**: a button, Plex Mono 600 10px uppercase +.08em, `--text-hi`, padding 0 10px, height 28px visible / 44px hit area, radius 3, 1px solid `--line-control` (3.27:1 on `--bg`, it's a control), trailing ▾ chevron 8px `--text-2`. Text = `{platform.short}`.
  Accessible name: **"Board: BMW S58 board. Change board"**, `aria-haspopup="dialog"`, `aria-expanded`.
- Right: the build chip as today (`M3 · STG 2`), decorative, `--line-dashed`. Hidden for a visitor with no car.
- At 320px: the build chip drops first (the switcher is the more important cue). Nothing truncates mid-word.

### 2.3 The Boards sheet

Opens from the switcher. Sheet-top title **"Boards"**, close ✕ 44px.
- One row per `live` board (plus the current board if it's `beta`), 56px, `--surface`, 1px `--line`, radius 6:
  - Line 1 `{boardName}` 15/600; line 2 meta: `60–130 MPH · {n} RANKED RUNS` (real count; the plural rule from `evidence-labels.md` §4).
  - **Current board**: `aria-current="page"`, `--action-bg` fill, 1px `--action` border, name `--text-hi` (orange = selected; 6.07:1 for orange text on `--action-bg`, but the name stays white at 17.40:1).
  - **Your car's board**: neutral chip `YOUR CAR` (solid `--line`, `--text-2`), so a visitor to another board can see the way home.
  - Beta (only when it's the current board): neutral chip `BETA`.
- Below the list: text button **"My car isn't listed ›"**.
- Choosing a row navigates to `/{slug}`, keeps the current tab where it exists (Times → Times), closes the sheet and returns focus to the switcher.

### 2.4 Viewing a board that isn't your car's

A strip under the header (`--surface`, 1px bottom `--line`, 36px, 10px mono `--text-2`):
**"VIEWING THE BMW S58 BOARD · YOUR CAR IS ON THE AUDI 4.0T BOARD"** + inline link **"Back to mine ›"** (`--action`, 44px hit area).
On that board:
- **No YOU row** and no "would place #N": a time only places against the same engine.
- The CTA isn't "Log a run" (runs belong to your car). It's a secondary button **"Set up a {platform.label} car"** for visitors with no car, and nothing for owners of another platform.
- **Parts** for that board render as a catalog: no "fits your build", no estimates, no install buttons. Header line: **"Browsing {platform.label} parts. Estimates need a car on this engine."**
- **Garage** is always your car. The Garage tab takes you to your car's board.

### 2.5 Times heading on every board
Replaces the hardcoded line at `App.jsx:7057` (and the line in `evidence-labels.md` §4):
```
60–130 · BMW S58 BOARD
RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK  ·  HOW WE VERIFY ›
```
- "SHEET" appears in line 2 only if the board has seed rows (K1). Otherwise: `RANKED = DRAGY OR DATALOG TIME THAT PASSES THE CHECK`.
- The "How we verify" body's sheet sentence names `{platform.seed.attribution}` or is omitted.
- Line 3 (new, only on boards with ≥ 2 drivetrains): `WHEEL HP: AWD {pct}% + {hp} HP · RWD {pct}% + {hp} HP` (§6.4). **The S58 shows it from beta** (two `loss` entries, `rwd` and `xdrive`, both starting assumptions; plan §2.3): `WHEEL HP: XDRIVE {pct}% + {hp} HP · RWD {pct}% + {hp} HP`.

---

## 3. Beta: banner, honest empty board, no placeholder rows (screen 05)

### 3.1 Banner (status `beta` only)
- Under the header (and under the "viewing" strip if both show), full width, `--surface`, 1px bottom `--line`, min-height 36px, 10px mono uppercase `--text-2`, no colour, no icon: **"BETA BOARD · NEW ENGINE, FEW RUNS YET"** + `<details>` summary **"How beta works ›"** (44px hit area).
- Body (12/400 `--text-2`): **"This board is new. It ranks the same way as every board here: an unedited Dragy screenshot or a datalog, checked against the car's power or its exit speed. Until there are enough runs, estimates are wide and some stats stay hidden."**
- Not dismissible: it describes the data, and the data doesn't change when you close a banner. It goes when the status goes `live` (G3).
- Not `role="alert"` or `status` (it's static). It's a `<section aria-label="Beta board">`.

### 3.2 The empty board
When a board has **zero ranked rows**:
- Times heading as §2.5, then an empty card (resting card, 20px padding, centred-left text):
  - H3 **"No verified runs yet."**
  - Body 13/400 `--text`: **"Yours could be the first. It's checked the same way as every board: an unedited Dragy screenshot or a datalog."**
  - Owner of this platform: primary **"Log a run"** with sub-line **"Dragy screenshot or datalog to verify"** (or "to rank" once D3-B ships, which is a G1 gate, so on a new board it will be "to rank"). Visitor: secondary **"Set up a {platform.label} car"**.
- **Never** a fake, sample, ghost or "Your name here" row. **Never** skeleton rows once loading is done.
- Footer still renders real counts: `▲ 2 CLAIMED TIMES NOT SHOWN · CLAIMS DON'T RANK` if any. Held rows still show (they're real), under a sub-heading **"Held · not ranked"**, and the empty card heading becomes **"No ranked runs yet."**
- Shop or vendor record claims (Marcus §7.4) **never** appear as rows on any board. If they're shown anywhere it's as `▲ CLAIM` in an article or seed note, not on the board.
- The D13 line (`runs.where_line`) appears under the empty card, as on every board.

### 3.3 Loading and error
- **Loading:** one static `--surface` block, 52px, with **"Loading the board…"** in 12px `--text-3` and `aria-busy="true"` on the list. Not five row-shaped skeletons: on an empty board that flashes a fake full board.
- **Error:** `role="alert"` line in `--danger`: **"Couldn't load the board."** + body `--text-2` **"Your runs are safe. Check your connection and try again."** + secondary **"Try again"**.

### 3.4 Few rows
- Rank numbers show from the first ranked row (a #1 of 1 is true).
- **Class chips with < 3 rows are hidden** (K5) and their rows stay in "All". A class chip never leads to an empty list.
- The "would place #N" line works as today.

---

## 4. Thin data (screen 06)

| Signal | Threshold | Below it | Copy |
|---|---|---|---|
| Calibration rows (60–130 + trap) on this board | **n ≥ 5** (P1-10 `npm run calibrate` gate, plan §4.2) | Fallback constants. The 60–130 range is always the **wide** version. The **¼-mile ET and trap estimates are hidden.** | Range qualifier under the `EST` chip: **`FEW RUNS ON THIS ENGINE YET`** (replaces `FEW REAL RUNS AT THIS POWER YET` when the reason is the board, not the power). ¼ tile: `—` + **"Not enough real runs on this engine yet"**. |
| Builds on this board with a part list | **N ≥ 20** (Priya's threshold, plan §4.2 `communityStats`) | No "% of builds", "% run this", "share of N builds", "% of members", "builds like yours". Use the `honest-stats-copy.md` Outcome B copy (`our pick`, `OUR PICK FOR YOUR BUILD`, "Our suggested order"). | — |
| Ranked rows on this board | **N ≥ 20** (***my threshold, Priya to confirm***) | Field percentile and field bands hidden (they're already hidden until BUG-023, P0-14). | — |
| Stock anchor for the model (K3) | ≥ 2 sources (P1-11) | No stock 60–130. whp shows; times show `—`. | **"No sourced stock time yet"** (existing copy, `whp-and-likely-times.md` S2) |
| Loss constants for this drivetrain (K3) | Fitted from a crank/wheel dyno pair | Starting constants, stated as such | "How we estimate" adds: **"Wheel hp on this engine uses a starting assumption until we have a dyno pair for it."** |

- **The "How we estimate" disclosure** adds one sentence when calibration n < 5: **"This engine has fewer than 5 runs with an exit speed, so the range uses starting numbers and stays wide. It narrows as verified runs come in."**
- **Ranges keep v4 §9.2** (`--model`, dotted `EST`). Wide doesn't get a new colour or a warning glyph: it isn't a flag, it's an honest estimate.
- These rules apply to **every** board, including the 4.0T (for example, a filter that leaves the 4.0T with < 20 builds still hides the %).
- **Garage tile at 375** keeps the R11 fit: the range is `#.#–#.#` (7 chars), so the 1fr / 1.3fr / .9fr tile split still holds. A wide range at 1 dp can reach 9 chars (`10.2–12.9`): drop to the 19px fallback (v4 §5 Readout M rule).

---

## 5. Board filters (screen 07, 08)

### 5.1 What's a filter
From `platform.boardClasses[]` and `platform.filters[]`. One board per engine; everything else is a filter:

| Dimension | Example values | Boards likely to need it (K5 decides) |
|---|---|---|
| Class (turbo hardware) | Stock turbos · Upgraded turbos · Big turbos | All (today's "OEM turbo / Big single") |
| Drivetrain | AWD · RWD (S58: `rwd` / `xdrive`, shown RWD · xDrive) | S58, B58 |
| Transmission | Manual · Auto (`manual` / `auto`) | S58, B58. **Closed** for the S58: 6MT or ZF8, no DCT on any S58 model (plan §2.3). |
| Chassis | grouped by make | B58 (Marcus §4.2: chassis is a filter, never a split board), S58 (M3 · M4 · M2 · X3 M / X4 M) |
| Fuel | Pump · E30–E50 · E85+ | All |
| Gen / port | Gen 1 · Gen 2 · 2-port · 6-port | B58 (K2 fitment) |

**A dimension shows only if it has ≥ 2 values with ≥ 3 ranked rows each.** On today's 4.0T that's class (and maybe fuel), so the 4.0T looks the same as today.

**S58 (plan §2.3):** class, plus **drivetrain, transmission, chassis and fuel** filters. **No weight filter**: the chassis filter already separates the X3 M / X4 M, and weight stays on each model row for plausibility. **S58 classes are set by a named turbo list in the registry** (`turboClasses`), never by location, vendor stage name or claimed hp: `stock` = Stock turbos (factory twins), `upgraded` = Upgraded turbos (Pure Stage 2 / 2+, CTS Stage 2), `big` = Big turbos (Pure1000, stock-location twins rated ≥ 1000 hp, Turner Big Boost, every single). A turbo not on the list shows under "All" only.

### 5.2 Layout at 375
- Row 1: **class chips**, single-select, as today (`.csbtn`, pill radius 22, 36px visible / 44px hit). Unselected: transparent, 1px `--line-control`, `--text-2`. Selected: `--action-bg` fill, 1px `--action`, `--action` text (6.07:1). `aria-pressed`.
- At the end of row 1: **"Filters ›"** chip (same unselected style) with a count when any are applied: `Filters · 2`. Opens the filter sheet. If the board has no extra dimensions, it doesn't render.
- Row 2 (only when filters are applied): removable chips, one per applied value: `XDRIVE ✕`, `A90/A91 ✕`. Style = selected chip. The ✕ is part of one button, accessible name **"Remove filter: xDrive"**, 44px hit area. Last item: text button **"Clear all"**.
- Result line 10px mono `--text-3`: **`14 OF 52 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD`**, in an `aria-live="polite"` region.
- **Rank numbers stay the whole-board rank** under any filter, so the list can read 3, 7, 12. One run has one rank everywhere (board, profile, share card). Decision MP-3.
- **Filters never change who's held** (the offset is per board, computed on all its rows, `App.jsx:7042` comment). Nothing to show; it's an AC.
- **Empty result:** card **"No ranked runs match these filters."** + text button **"Clear filters"**. Never a bare empty list.
- Filters are in the query string (`/b58?drivetrain=rwd&chassis=a90`), so a filtered board can be shared. Values are enum ids, no PII.

### 5.3 Filter sheet
- Sheet-top **"Filters"**, ✕. Body: one `<fieldset>` per dimension with a `<legend>` (10px mono label).
  - Drivetrain, transmission, fuel, gen, port: **single-select** segmented rows with "All" first (radio semantics).
  - Chassis: **multi-select** checkbox list, grouped by make sub-heading, 44px rows, each with its ranked count in `--text-3` (`G20 M340i · 6`). Values with 0 rows aren't listed.
- Footer bar (sticky, `--nav`, 1px top `--line`): primary **"Show 14 runs"** (live count; **"No runs match"** + `aria-disabled` when 0, with **"Clear all"** next to it as a secondary).
- Changes apply on the button, not on each tap (a moving list behind a sheet is disorienting on a phone).
- Focus: opens to the sheet title; Esc and ✕ close without applying; focus returns to "Filters ›".

### 5.4 Board rows on mixed boards
The spec line under the driver name gets the chassis and drivetrain first: `G80 M3 · XDRIVE · {tuner} · {turbo} · {fuel}` (10px mono `--text-3`, wraps, never truncates). The chassis is plain text, never a logo.

---

## 6. Units and metrics (screens 09, 10)

All boards in this plan rank **60–130 mph** (`platform.metric.primary`). Anything else is saved, shown with its metric, and unranked.

### 6.1 km/h Dragy screen on an mph board
| OCR returns | What happens | Run form consequence (`.rf-cons`, above Save) | Saved chip |
|---|---|---|---|
| `unit: "kmh"` and a 60–130 mph-equivalent run (the board's metric) | Speeds converted for display and the check; the time is unchanged. The read card says **"Read in km/h · shown in mph"** under the values. | As today (`WILL RANK` / `UNRANKED FOR NOW` / `▲ WILL BE HELD`) | As today |
| `unit` missing or unclear (Jun Q7 not landed, or OCR can't tell) | Saves as a claim | `▲ CHECK UNITS · WON'T RANK` (border dashed `--line-control`, label `--text-2`: a claim, not a flag). Text: **"We couldn't tell whether this screen reads mph or km/h, so it saves as a claim. Import a screen that shows the unit, or switch Dragy to mph for your next run."** | **`▲ CLAIM · CHECK UNITS`** (claim family: dashed, uncoloured). sr: "Claim. We couldn't tell if this screen is in mph or km/h, so it doesn't rank." |

- **No manual unit picker.** Picking a unit by hand would be an edit after OCR, which is a claim anyway (`evidence-labels.md` §5 row 2). Saying so up front is kinder than a toggle that can't verify.
- This is never "held": nothing was found wrong with the run.

### 6.2 100–200 km/h is its own metric
- Stored with `run_type = "100-200kmh"`. **Never converted to 60–130** (not convertible, plan §4.2) and never ranked on a 60–130 board.
- Run card: time `--readout` (it's measured), meta line **`100–200 KM/H · 28 NOV · DA 410 FT`**, chip **`DRAGY · 100–200 KM/H`** in the neutral provenance style (solid `--line-dashed`, `--text-2`, like `SHEET`). sr: "Dragy screenshot, 100 to 200 kilometres per hour. This board ranks 60 to 130 miles per hour, so it isn't ranked or checked."
- No ✓ (✓ means it passed the plausibility check, and there's no check for this metric yet), no ▲, no yellow.
- Pre-save consequence: `WILL SAVE` (neutral, `evidence-labels.md` §5 row 6), text: **"Saved with its screenshot. This board ranks 60–130 mph, so 100–200 km/h runs show on your profile but don't rank."**
- Same pattern for a ¼-mile-only or 0–60 run on a 60–130 board: `DRAGY · ¼ MILE`, `DRAGY · 0–60`.

### 6.3 Wrong metric is unranked, never held
Held means "we checked it and it doesn't add up". A run in another metric was never checked, so it can't be held. Sofia's AC 9 covers this.

### 6.4 Wheel hp per drivetrain (one assumption per drivetrain per board)
- `platform.loss` = `{pct, fixedHp, label, basis}` per drivetrain. The Garage loss line, the "How we estimate" body and the tune-comparison disclaimer all read from it.
- Garage line: **`Crank less {pct}% and {fixedHp} hp · {drivetrain} · {basis}`** (today: `Crank less 10% and 30 hp · Mustang-dyno basis`).
- On a board with one drivetrain the drivetrain word is dropped (the 4.0T line stays byte-identical).
- On a mixed board, the board heading's line 3 states both (§2.5), and a car's whp always uses **its own** drivetrain.

---

## 7. Copy inventory: the 71 "4.0T" lines in `src/App.jsx`

`grep -c "4\.0T" src/App.jsx` = **71 lines** (79 occurrences, 8 lines have two) on the main checkout, 2026-11-30. Line numbers are hints and will drift; match on the text.

### 7.1 Becomes `{platform.*}` (7 lines, user-facing)
| Line | Today | Becomes |
|---|---|---|
| 757 | `Popularity data comes from 4.0T builds — treat it as directional on this engine.` | Gated by §4 (N ≥ 20). If shown: `Popularity data comes from {n} {platform.label} builds.` The "directional on this engine" case disappears: with a registry, every model belongs to its own platform's data. |
| 6871 | About: `…platform for the Audi 4.0T community…` | `…for owners of {live platform labels, joined "and"}…` |
| 6873 | About: `Leaderboard data: Real community runs from the Audi 4.0T Drag Racing Leaderboard.` | One line per board with seed rows: `{platform.seed.attribution}`. No line for boards without K1 permission. |
| 7057 | `60–130 · AUDI 4.0T · CATLESS DOWNPIPES · DATALOG REQUIRED` | §2.5 heading (`60–130 · {BOARDNAME}`). "Catless" and "datalog required" were already dropped by `evidence-labels.md` §4. |
| 7247 | Builds filter `All 4.0T` | `All {platform.label}` |
| 7276 | `No {model} 4.0T builds yet` | `No {model} builds yet` |
| 7278 | `Showing all 4.0T instead — N builds share your engine…` | `Showing all {platform.label} instead: N builds share your engine…` (count only if N ≥ 20; otherwise `Showing every {platform.label} build instead.`) |

**About card "Platform:" line (plan §4.5 D-4, new in slice 2; voice-checked, accepted as written).**
```
Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8
```
Token form `Platform: {engine} ({chassis}) · {modelsLine}`, new registry field `chassis: "C7, D4"`.
- **Why it stands:** every word is true and checkable. "C7, D4" covers both facelifts and both chassis the engine sits in; no years, because six models' US years can't share one true range (setup shows them per model). The models run in the same order as `modelsLine` in the picker (§2.1), so the two never disagree. "Platform" is what a 4.0T owner calls the engine-plus-chassis family on the forums, and the About card is the one place the word reads naturally. Nothing shorter keeps both chassis codes: "C7/D4" saves one character and reads as one chassis.
- **375 fit (build rule):** 56 characters wraps once in the About card. It must break only after a "·", never inside a token: `&nbsp;` between "C7," and "D4)", and between each item and the "·" that follows it (`S6&nbsp;· S7`), so a line never starts with a dot or splits "(C7, / D4)". Titillium, not Plex Mono (these are names, not numbers). No truncation, no ellipsis.
- **When a second board goes `live` (not slice 2):** the About card is site-wide, so it becomes one `Platform:` line per `live` board in registry order. `({chassis})` is optional and dropped when the field is absent; the B58 omits it (a dozen BMW chassis plus the A90 won't fit, and `modelsLine` already carries both makes).

### 7.2 Becomes per-drivetrain loss copy (1 line, plus the spec strings)
| Line | Today | Becomes |
|---|---|---|
| 3695 | `Wheel figures are crank less {LOSS_LABEL} drivetrain loss (4.0T AWD).` | `Wheel figures are crank less {loss.pct}% and {loss.fixedHp} hp drivetrain loss ({platform.label} {drivetrain}, {loss.basis}).` 4.0T output stays `(4.0T AWD, Mustang-dyno basis)` per `whp-and-likely-times.md` line 65. |

Same treatment for the "10% + 30 hp" strings in specs (not code): the Garage loss line and the "Wheel hp" explainer in `ux/whp-and-likely-times.md` (its §"How we estimate" and the Tune comparison row), and the mockup's `Crank less 10% and 30 hp`. **I haven't edited those docs**; Priya/Jun take the token form from here.

### 7.3 Stays 4.0T-only: moves into `src/platforms/audi-40t/` (63 lines)
- **46 lines of 4.0T data** that render to users but are facts about this engine: `MODELS` engine/labels (193–198, incl. the model label `A8 4.0T`, which is a real model name and stays), `TUNE_GAINS` platform rows (293, 295), recommendation reasons (507, 522, 539), and catalog text, notes, pros/cons and vendor URLs (900–984 plugs and oil; 1023, 1034, 1083–1099 HPFP, 1204–1222 intakes, 1267–1272 downpipes, 1321, 1429–1430 mounts, 1484 intercooler, 1579 port injection, 1628). They're correct copy for the 4.0T and wrong anywhere else, so they belong in the `audi-40t` entry. Nothing is reworded.
- **17 lines of code comments** (136, 137, 158, 170, 173, 449, 793, 896, 956, 958, 1481, 1811, 4255, 5099, 5431, 6883, 7243). They move with their code or become generic ("the platform's population").

### 7.4 4.0T facts the grep won't find (the risky ones)
These render on screen and contain no "4.0T":
- `"86% of members"` under 2016 (`App.jsx:4400`) → `communityStats`, N ≥ 20.
- `SETUP_YEARS` 2012–2019 (4258), `SETUP_STAGES` hp (4259–4264), `SETUP_FUELS` hp (4265–4269), `SETUP_ENDS` labels/notes (4272–4278) → registry.
- `LB_CLASSES` labels "Full weight / OEM turbo / Big single" (4901–4905) and the `lbClassOf` regex → `platform.boardClasses`.
- `HP_SCALE_TOP` "1400+ TOP END", `CEILINGS`, goal presets → registry.
- `MOD_PATH` "63 logged builds" sites (`honest-stats-copy.md` §1, 7 sites) → `communityStats`.
- Spec strings: `See real 4.0T builds ›` (honest-stats #7) → `See real {platform.label} builds ›`; the evidence-labels §4 attribution line → `{platform.seed.attribution}`; honest-stats source line `COUNTS: 63 4.0T BUILDS…` → `{n} {platform.label} BUILDS`.

**AC for Jun's refactor:** with a test fixture platform loaded, a text search of the rendered DOM for "4.0T", "Audi" and "86%" on every fixture screen returns nothing (§10 AC 3).

---

## 8. Engine swaps, two cars, old rows

### 8.1 Engine swaps (plan §6 edge case 1)
- The car joins **its engine's** board. In setup it's the **"Other car with this engine"** card (§1.3), with an optional **"Chassis (optional)"** text field, max 40 chars, plain text, shown on the board row and the public page only if the profile is public. Hint: **"For swaps. For example: B8 S5."**
- Board row spec line: `{chassis text} · SWAP · {tuner} · …` (`SWAP` as a word, not a chip).
- Estimates: no model anchor, so the range is **wide** with the qualifier **`NO STOCK ANCHOR FOR THIS CAR`** and the ¼ tile is `—` (P1-10 "not in this item"). The whp uses the engine's loss for the drivetrain the owner picks (AWD/RWD toggle appears only for swap cars, because the drivetrain can't be inferred). That's one extra question only for swaps, and it's inside the Model field's card, not a sixth field.
- Existing 4.0T sheet rows for B8 S5 / A5 swaps keep rendering as today.
- Chassis filter: swaps sit under **"Other / swap"**.

### 8.2 Changing the car to one on another platform (one car per profile)
Two cars on different platforms are **out of scope** (plan §6 edge case 7; multi-car garage is Later). One car per profile. What we do need is the moment someone changes their car across boards. Consequence before save (screen 11), `.rf-cons`-style panel, border `--line-strong` (it's not a flag):
- Label **`MOVES YOUR CAR TO THE BMW S58 BOARD`**
- **"Your 4 runs stay on the Audi 4.0T board with the car they were run in."**
- **"Your installed parts are 4.0T parts, so they come off this car."** (**Open:** what happens to `installed_map` is Jun's Q4 / Priya. If it's kept and hidden instead, change the sentence to "…they're kept with your old car's runs.")
- **"Your public page will show the M3 as your car."** (only if public)
- Buttons: primary **"Change car"**, secondary **"Keep my S6"**.
- Past runs: meta line adds the car when it differs from the current one: `60–130 · 28 NOV · S6 (PREVIOUS CAR)`. The run keeps its `car_snapshot` platform (plan §6 edge case 2) and stays on that board. Its chip is unchanged.

### 8.3 Old rows with no `platform`
Read as `audi-40t`, the registry id (plan §6 edge case 8, §4.5 D-1), until Jun's backfill has run; after it, no row has a null `platform`. **No visual marker**: no "unknown", no "legacy". AC 12.

---

## 9. Design impact on v4

### 9.1 Reused as-is
Evidence chips (§9.1), range and measured readouts (§9.2–9.3), progression bar (§9.4, scale from the registry), cards incl. held/claim/YOU (§9.5), all button kinds (§9.6), sheets and toasts (§9.7), `<details>` disclosures, the consequence block, filter pills, the D13 line, empty-state card styling.

### 9.2 New component states (all built from v4 tokens; no new colours)
| # | Component / state | Built from | Screen |
|---|---|---|---|
| N1 | **Board switcher** (header control) | `--line-control` outlined control, Plex Mono label | 04 |
| N2 | **Boards sheet** rows incl. current (selected) and `YOUR CAR` / `BETA` neutral chips | Sheet + selected-chip rule + neutral chip | 04 |
| N3 | **Platform picker** link rows | Resting card + `--action` chevron | 01 |
| N4 | **Beta banner** | Neutral strip, `<details>` | 05 |
| N5 | **Empty board** card | Resting card + primary/secondary | 05 |
| N6 | **"Viewing another board"** strip | Neutral strip + inline link | 04 (described), 07 |
| N7 | **Grouped model field**, "Different engine ›", "Other car with this engine", the pre-model hp state | Setup cards + text buttons | 02 |
| N8 | **"My car isn't listed"** radio sheet + done state | Sheet + radios (selected = orange) | 03 |
| N9 | **Filters chip + filter sheet + removable applied chips + whole-board-rank result line** | Pills, fieldsets, sticky footer | 07, 08 |
| N10 | **`▲ CLAIM · CHECK UNITS`** chip and **`▲ CHECK UNITS · WON'T RANK`** consequence | Claim family (dashed, uncoloured) | 09, 10 |
| N11 | **`DRAGY · 100–200 KM/H`** (and `· ¼ MILE`, `· 0–60`) provenance chip | `SHEET` style (solid `--line-dashed`, `--text-2`) | 10 |
| N12 | **Range qualifiers** `FEW RUNS ON THIS ENGINE YET`, `NO STOCK ANCHOR FOR THIS CAR` | v4 §9.2 sub-line | 06 |
| N13 | **Cross-board car change** consequence | Consequence block, neutral border | 11 |
| N14 | **Not-found** (`/xyz`) | H1 + body + primary | 12 |

### 9.3 What changes in v4 (none of it breaks the colour rules)
1. **Header** (v4 §9.7 says "unchanged, 40px"): becomes **44px** with the board switcher when `live` ≥ 2. One-board installs stay 40px. This is the only v4 component that changes shape.
2. **v4 §1 "Who this is for"** names Audi 4.0T owners. The audience analysis holds for the BMW and Toyota scenes too (the same Dragy, datalog and forum habits; Dani §2.1–2.2), so no visual change follows.
3. **Social templates and the receipt card** (`ux/social-templates.md`): a time is meaningless without its board once there are two. The card needs a board line (`BMW S58 BOARD · 60–130`). **Flag for the social-templates owner; I haven't edited it.**
4. **The `evidence-labels.md` §4 header and attribution strings** become templates (§2.5, §7.4). Not edited here.
5. **What doesn't change:** no per-platform accents, no make colours, no logos or car imagery in chrome (v4 §8 already says none), no new tokens.

---

## 10. Acceptance checks (Sofia) and decisions

### 10.1 Acceptance checks
Run at 375 × 812 and desktop. "Fixture" = the test-only fixture platform from plan §6 AC 3 (1 model, 3 slots, 6 board rows), plus a second fixture with 0 board rows and `status: beta`.

1. **One board, nothing changes.** Registry = `audi-40t` only: no picker, no switcher, header 40px, setup order Year → Model, Times heading `60–130 · AUDI 4.0T BOARD` (the one copy change from §2.5), screenshots otherwise identical to before.
2. **Picker.** Two `live` boards: `/` as a new visitor shows the picker; signed in with a saved car, `/` opens that car's Garage. The picker shows no counts, no logos and no `beta` board. The footer's "not affiliated" line lists exactly the makes of `live` boards.
3. **No leaked 4.0T copy.** On every fixture screen, a DOM text search for `4.0T`, `Audi`, `86%` and `63` returns nothing.
4. **Setup is still five fields.** Count the field headings in setup on any board: 5. Arriving from `/s58`, only the S58 group's models show; "Different engine ›" reveals the rest; the year pills only offer the chosen model's years.
5. **platform_requested.** Choosing an engine and pressing "Count my engine" fires exactly one `platform_requested {family}` with an enum value and no other properties beyond the super-properties. A second press for the same family on the same device fires nothing. No text input exists in the sheet. The list matches §1.4 in ids and order, `bmw-s58` included while the S58 isn't `beta`, `other` ("Something else") last, and no listed id equals a `live` or `beta` platform id. At 375 the longest label ("BMW S58 (M3, M4, M2, X3 M, X4 M)") wraps or fits, never truncates.
6. **Board identity.** `/40t`, `/s58` (fixture), `/S58` → `/s58`, `/xyz` → "No board at /xyz", `/@handle` unaffected. Page title = `{boardName} · The Proof`. No model name appears in a slug, board name or title.
7. **Switcher.** Keyboard only: Tab to the switcher, Enter opens the Boards sheet with focus on its title, the current board has `aria-current="page"`, Esc closes and focus returns to the switcher. Switching from Times lands on Times.
8. **Beta + empty.** The 0-row beta fixture shows the banner, "No verified runs yet. Yours could be the first.", and **zero** list items in the board `<ol>` after loading. Loading shows one block, not row skeletons.
9. **Wrong metric is never held.** A verified-format 100–200 km/h run and a ¼-mile-only run on a 60–130 board save as `DRAGY · 100–200 KM/H` / `DRAGY · ¼ MILE`: unranked, no ✓, no ▲, no yellow, and they don't change the held count.
10. **km/h.** A km/h screen with `unit: "kmh"` shows "Read in km/h · shown in mph" and is judged on converted mph (verify with the TRAP_TABLE offset). With `unit` absent the run saves as `▲ CLAIM · CHECK UNITS` and the pre-save panel said so before Save.
11. **Thin data.** Fixture board with 4 calibration rows: range shows with `FEW RUNS ON THIS ENGINE YET`, the ¼ tile is `—`, and no ET or trap estimate appears anywhere (Garage, Planner, part sheet). Add a 5th row and re-run calibrate: the qualifier goes. A board with 19 builds shows no `%` anywhere; 20 shows it (only if `communityStats` is sourced).
12. **Old rows.** Rows with `platform = null` are read as `audi-40t`: they render on the 4.0T board with no marker, and on no other board.
13. **Filters.** A dimension with < 2 values of ≥ 3 rows isn't offered. Applying `RWD` leaves ranks as whole-board numbers (gaps visible), the result line updates in the live region, the held set is identical before and after, and the URL carries the filter. An empty result shows "Clear filters". Every applied chip's remove button has the name "Remove filter: {value}" and a 44px target.
14. **Viewing another board.** As a 4.0T owner on `/s58`: the strip shows with "Back to mine ›", there's no YOU row and no "would place", no "Log a run", and Parts shows no estimates or install buttons.
15. **Cross-board car change.** Changing an S6 with 4 runs to an M3 shows the consequence before save; after "Change car", the 4 runs still appear on the 4.0T board and in your runs with `(PREVIOUS CAR)`, and the S58 board doesn't show them.
16. **Colour.** No platform-specific colour anywhere: `grep` the registry JSON for `#` hex values returns nothing, and screenshots of two boards differ only in text. axe `color-contrast` passes on screens 01–12.
17. **375 fit.** No horizontal page scroll on any screen; the header (wordmark + switcher + build chip) fits at 375 and drops the build chip at 320; the B58 spec line wraps and never truncates.

### 10.2 Decisions for Darrell: MP-1..3 approved (A), 2026-11-30
Darrell: "proceed with the multi platform design" (`DECISIONS.md`). All three went to my recommendation, A. Kept below for the reasoning. Still open and Darrell's: **PX-5 slugs** (§2.1); MP-1 settled the names, not the URLs.

| # | Decision | Options | Recommendation → **ruling** |
|---|---|---|---|
| **MP-1** (PX-5 copy) | Board names | **A.** `{Make} {engine} board` ("BMW S58 board"), B58 as "B58 board" with BMW and Toyota named in the picker · **B.** "BMW/Toyota B58 board" · **C.** Model names ("M3/M4 board") | **A.** Nominative, short, matches the slug, and avoids the endorsement read Marcus flags (§7.2). C fails K8. → **A, approved.** |
| **MP-2** | Where the board switcher lives | **A.** In the header, next to the wordmark (header grows 40 → 44px) · **B.** Only in the Times heading | **A.** The board also scopes Parts, estimates and Builds, so the switch belongs where it's visible on every tab. B hides it on the screens where a wrong board does the most damage (Parts fit and estimates). → **A, approved.** |
| **MP-3** | Rank numbers under a filter | **A.** Whole-board rank, gaps visible · **B.** Re-numbered 1…n inside the filter | **A.** One run, one rank, on the board, profile and share card. B would let a share card say "#1" for a filter of three cars. → **A, approved.** |

**For Priya (not Darrell): answered in plan §4.2.** The UI registry fields (`short`, `boardName`, `makes[]`, `modelsLine`, `models[].years`, `fuels[]`, global `requestable[]`) are confirmed, and so is N ≥ 20 ranked rows for the percentile/field bands (§4). `requestable[]` keeps the B58 and Audi 2.5T until each is `beta`, and (plan §4.5 D-2) uses `{make}-{engine}` ids and carries `bmw-s58` until the S58 is `beta` (§1.4). Still open: what happens to `installed_map` on a cross-board car change (§8.2) stays with **Jun Q4**.

### 10.3 Open dependencies (not invented here)
- **K2, catalog (Marcus, not started):** per-platform slots, variants, fitment fields (gen, port count, chassis), fuel options and end-state ceilings. The Parts list and part sheet for a new board are **not specified** beyond §2.4 until K2 exists. The fitment fields decide whether "Fits your build" needs a gen/port sub-line.
- **K3, anchors + calibration:** stock times, ET, trap, weights, loss constants per drivetrain. Every `###` in the mockup.
- **K5, classes:** class names and rules per board (§5.1). The S58's are set (plan §2.3, mirrored in §5.1); other boards' labels here are placeholders in the hardware-not-Stage style.
- **K1/PX-4, seed permission:** decides whether a board has a SHEET line and attribution.
- **K8/PX-6, counsel:** the "not affiliated" footer wording; the emissions-parts policy before any Parts list ships on a new board.
- **Jun Q7:** OCR `unit` (§6.1). Until it lands, every km/h screen saves as `▲ CLAIM · CHECK UNITS`, which will be most B58 screens from Europe.
- **D3-B:** the G1 gate. The empty-board CTA says "to rank" only once it ships.
- **L-01:** per-board OG previews.

---

## 11. Top 3 design risks
1. **Hidden 4.0T facts that don't say "4.0T".** The 71-line grep misses the ones that do the most damage: "86% of members", year ranges, stage hp, class labels, ceilings, the 63-build counts (§7.4). A new board that inherits any of them shows invented data with our trust language around it. Mitigation: AC 3 (DOM search on a fixture platform), and all of §7.4 into the registry.
2. **A wrong board looks right.** With no colours or logos, the only cue for "you're on the S58 board" is text. A 4.0T owner browsing the S58 board, or a B58 owner who lands on `/s58`, could read estimates or a "would place" against the wrong engine. Mitigation: the header switcher on every tab (MP-2), the "viewing another board" strip, no YOU row and no estimates off your own board (§2.4).
3. **Thin new boards read as dead, or the thin-data rules get relaxed to look busy.** An empty board, wide ranges and hidden stats are honest, and they're also the first thing a Bimmerpost visitor sees. The temptation will be placeholder rows, seeded shop claims or "% of builds" from 5 cars. Mitigation: §3.2 bans all three, AC 8 and AC 11 test them, and K1 permissioned seed rows (with a real attribution line) are the only honest way to start a board with rows.

---

## Status (Theo, 2026-11-30)
- **Done:** this spec and `ux/mockups/multi-platform-v4.html` (12 screens). MP-1..3 approved (A). Later revision: D-1..D-4 applied (ids `{make}-{engine}`, `src/platforms/audi-40t/`, D-2 `requestable[]` with `bmw-s58`, D-4 About line accepted with no-break rules).
- **In progress:** nothing.
- **Blocked:** Parts/part-sheet detail for new boards (K2); every new-board number (K3); class labels for boards after the S58 (K5).
- **Decisions needed from Darrell:** PX-5 (URL slugs) only. None before G0.
- **Next:** when K2 lands, spec the fitment sub-lines on Parts; update `evidence-labels.md` §4, `whp-and-likely-times.md` and `social-templates.md` to the token forms in §2.5, §6.4 and §9.3 once their owners agree.
