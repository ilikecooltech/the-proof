# Spec: Featured builds (P1-13)

Owner: Priya · Builder: Jun · States/copy: Theo · Tester: Sofia · Curator: Darrell · Status: **Spec'd. Build after P0-02, P0-04, P0-08 land (and P0-07 Phase A for v2).**
Ask (Darrell, 2026-11-29): "add to the product featured builds."
Interpretation: a small, hand-picked shelf of real 4.0T builds (parts → estimated whp → times, each time with its own evidence label) that a new visitor or an owner can open and **copy into their own plan**.

---

## 1. What exists today (evidence)

| What | Where | Problem for featuring |
|---|---|---|
| Builds tab: published user builds + "From the leaderboard" sheet cards | `renderBuilds()` `App.jsx:7222-7321`; `lbAsBuilds` `7221` | No curation; order is mod count. Sheet cards show `✓ PROVEN` (`7301`) and the **stored** `#{r.rank}` (`7302`). Both banned by `ux/evidence-labels.md` §1 row 7. |
| User build cards | `CommunityBuildCard` `4909-4963` | `bestT60130` is the fastest run **of any kind**, claims included (`loadCommunityBuilds` `5336`), and shows `✓ PROVEN` (`4949`). A claim would headline a featured card. |
| Build detail | `viewedBuild` → `PublicPageSheet` `7626-7633` | Read-only. No "copy this build". Same any-run best time. |
| "Has your next part" relevance line | `CommunityBuildCard` `4920-4958` | Good pattern for "builds like yours"; reuse, don't duplicate. |
| Activation hook | "See builds like yours ›" `4609` → Builds (`6249-6252`, `community_builds_opened {from:"activation"}`) | The obvious entry point for new visitors. Today it lands on an uncurated list. |
| Curator pick | `admin_picks` (`5296-5305`), chip `4063`, `AdminPanel` `4967` | Per **part slot**, not per build. Writable by anyone with the anon key via `?admin` (P0-07, `eng/rls-audit.md` row `admin_picks`: **High**). Must not be the mechanism for featuring until Phase A is verified in prod. |
| "Your rank" / would place | `myRank` `6662-6665`; derived placement spec `ux/evidence-labels.md` §6 | Featured cards must use the same derived placement (`rankBoard`), never `r.rank`. |
| Sheet rows | `LEADERBOARD` `157-185` | Parts are free text (`turbo`, `manifolds`, `supFuel`, `dp`, `tuner`), not catalog variant ids. Several don't exist in the catalog (G30-990a, XR5756, G42, "Billet" manifolds, custom tunes like "C4 / ET Spec"). Copying a sheet build is **always partial**. |
| Planner state | `wishlistMap` + `saveBuild(installed, wishlist)` `5394-5397`; fitment gate `fitBlocksModel` `573` | Copy target exists. Fitment check exists. |

Conclusion: the pieces exist, but the current Builds surface would leak two trust bugs into anything we "feature". Those fixes are already owned by P0-04 / evidence-labels §1 row 7. **Featured builds ships on top of them, not instead of them.**

---

## 2. Users and job

- **New visitor (not signed in, 375px):** "Show me real builds that ran real times, and let me start from one." Success = they copy a build and their Garage shows a planned build in under a minute.
- **Owner with a car set up:** "What did people with my car and my stage do next?" Success = they add the next part from a featured build to their plan.
- **Featured person:** "If you put my car up front, say it's mine only if I agreed, and let me take it down."

---

## 3. Sources: decision

| Source | v1? | Why |
|---|---|---|
| **Sheet rows** (consented or unclaimed) | **Yes** | They are the board, they have real times, and featuring them is also outreach to the ~17 drivers (D1-A beta). Shown with `SHEET` label only. |
| **Public user builds** | **Yes** | The product's own proof. Only with a verified run (below). Few will exist in week 1, which is why sheet rows carry the shelf at launch. |
| **Tuner/shop builds** (a tuner's own car, or a car submitted by a shop) | **No → Later (L-21)** | D5 = A (no paid or promotional placement), social plan §3.4 fairness ("same offer to every tuner", "never imply endorsement"). A curated shop car on the home screen reads as endorsement. Sheet rows whose driver *is* a shop (`Level Performance`, `FE Performance`, `157-161`) count as tuner builds and are excluded from v1. Tuner *name* on a driver's car stays, as on the board. |

---

## 4. Selection rules

### 4.1 Who picks
- **Curator = Darrell only** at launch (the single allow-listed admin in P0-07's `public.admins`). Dani or Theo may propose; Darrell approves.
- **v1 mechanism: a reviewed data file, not the admin panel.** `FEATURED` lives next to `LEADERBOARD` today and moves to `src/platforms/40t/featured.json` with the registry refactor (L-12). Each change is a PR Darrell approves, which is also where the consent check happens (§4.3). No new table, no new RLS, no write surface.
  *Why:* `admin_picks` is anon-writable today (P0-07). Shelf size is ≤ 6. A PR per change is cheaper and safer than a new admin surface at launch.
- **v2 (Later, L-19):** a `featured_builds` table, select for all, insert/update/delete only `public.is_admin()`, plus owner self-delete. Only after P0-07 Phase A passes its test script in prod.

### 4.2 Eligibility bar (all must hold; the client re-checks live, every load)
1. **Platform** = `40t` (§8).
2. **A 60–130 time that holds up:**
   - Sheet row: it **ranks** on the derived board (`rankBoard`), so not held, not `SHEET · UNCHECKED`, not quarter-mile-only (`181-184`).
   - User build: a **verified** run (`evidence_kind ∈ {draggy_ocr, datalog}`, unedited, plausible; P0-04). Ranked is not required (D3-A fallback makes "verified, would place #N (unranked)" valid).
3. **Consent (D4):** see §4.3.
4. **A copyable build:** at least 3 parts that map to catalog variants (§6.2). Otherwise there's nothing to copy, so it isn't featured.
5. **User builds:** profile is public and has a handle (P0-02).

**If a live check fails** (profile goes private, run becomes held after recalibration, row removed under D4), the entry silently drops from the shelf. No error, no gap.

### 4.3 Consent and naming
| Case | Name shown | Requirement |
|---|---|---|
| Sheet row, driver cleared under D4 **and** a consent-log row with `post_ref = in_app_featured`, `ok_name = yes`, `ok_build_details = yes` | Real name / credit exactly as `credit_as` | Darrell's private log (`growth/consent-log-template.md`). The repo file holds only the consent id (`C-00xx`), never the person's details. |
| Sheet row, not cleared | **Driver (unclaimed)**, car + tuner | Shown exactly as the board shows it (`ux/evidence-labels.md` §7). Name must be `null` in shipped data (P0-08 AC 4). See Q2. |
| User build | Their display name + `@handle` | Public profile (they already agreed to "appears in Builds", `ux/share-and-public-profile.md` §3.2) **plus** a one-line ask from Darrell (consent log, `in_app_featured`). See Q1. |

**Removal:** owner sees `Your build is featured · Remove` in Profile (user builds); sheet drivers use the P1-03 "This is me / remove" route. Target: removed within 24 h (consent template col 32). In v1, removal = a PR; going private removes it instantly.

### 4.4 Shelf composition
- 3 to 6 entries. **Fewer than 3 eligible → the shelf doesn't render** (no half-empty "Featured" box).
- At most **1 entry per tuner** at a time (fairness, social plan §3.4).
- At least **1 stock-turbo or Stage 1–2 build** when one is eligible (`board: stock-low|stock-high`, `171-175`). A G30-990a build is not useful to most new owners.
- Order: same model as the viewer first, then same stage, then curator order. Never sorted by "fastest" (the board already does that).

### 4.5 "Featured" never means "verified"
- The word **Featured** is a curation label. It's not one of the four evidence words (evidence-labels §0).
- Chip `FEATURED`: neutral (`--text-2`, solid `--line` border, no fill, no glyph). **Never** `--verify`, never ✓.
- Every time on a featured card or detail carries its own `EvidenceChip` exactly as on the board (`SHEET`, `✓ LOG · DRAGY`, `✓ LOG · DATALOG`). The `FEATURED` chip and the evidence chip are never merged into one.
- Shelf sub-line (Theo to finalise): `Picked for how complete the build is. Each time keeps its own label.`

---

## 5. Placement

| Surface | v1? | Behaviour |
|---|---|---|
| **Builds tab** | **Yes** | Horizontal shelf above `cmt-list` (below "Your build"). Heading `Featured builds`, sub-line §4.5. Cards reuse `CommunityBuildCard` layout + `FEATURED` chip. Featured entries are not repeated lower in the list. |
| **Activation (Garage, no car/mods)** | **Yes** | "See builds like yours ›" (`4609`) opens Builds scrolled to the shelf. Analytics: `surface: activation`. |
| **Empty states** | **Yes** | Builds "No {model} builds yet" block (`7257-7268`) shows the top 2 featured entries under its copy, then "Publish my build". Planner with an empty wishlist: one line `Start from a featured build ›`. |
| **Garage home card for owners** ("A build like yours ran 4.97") | Later (L-20) | Adds a promotional element to the core screen before we know the shelf converts. |
| **Parts: "builds like yours" on a part sheet** ("2 featured builds run this part") | Later (L-20) | Needs per-variant joins and more entries than v1 will have. The existing "Has your next part" line already covers the Builds side. |

---

## 6. The loop

### 6.1 Featured detail
Opens the existing build sheet (`PublicPageSheet`), plus:
- Header: name per §4.3, car, tuner, `FEATURED` chip.
- **Their time:** best 60–130 in white `--readout` Plex Mono with its evidence chip (v4: the chip carries the meaning; only a ✓ chip is green). Derived placement only (`#4 on the board` for sheet rows that rank; `would place #4 (unranked)` for verified user runs under D3-A). Never `r.rank`.
- **Est. whp:** same estimator as Garage (P1-10 when it lands), labelled `est.`, number in `--model` blue (v4 V3), per `ux/whp-and-likely-times.md` §3. For sheet rows the catalog map is partial, so summing catalog hp would under-read: show `≈ {n} whp · from trap speed` (P1-10's cube law) when a trap exists, else `—`.
- **Parts list:** mapped parts (brand + part, with fitment for the viewer's car) then a **Not in our catalog** group listing the free-text items (e.g. `Billet manifolds`, `Custom tune · C4 / ET Spec`).
- Primary CTA: **Copy to my plan**. Secondary for user builds: `Copy link` (their `/@handle`).

### 6.2 Copy to my plan
- **Writes only to the wishlist (planned), never to installed.** Installed parts are what the user owns.
- **Preview first** (consequence before submit, `8464421`), an inline panel:
  `Adds 5 parts to your plan · Replaces 2 planned parts · Skips 3 you already have · 2 aren't in our catalog`
  Each group is expandable. `Copy to my plan` / `Cancel`.
- Per slot:
  - Viewer has that slot **installed** → skip.
  - Viewer has a **different** variant planned → replace, listed under "Replaces".
  - Variant fails `fitBlocksModel` for the viewer's model → skip, listed `Not a fitment for your {model}`.
  - Tune slots: at most one stage in the plan (same rule as `saveVehicle`). Custom/unknown tunes go to "Not in our catalog".
- On confirm: write via `saveBuild`, toast `Added 5 parts to your plan · Undo` (`role="status"`), open the Planner showing **your** likely range with the copied build (`ux/whp-and-likely-times.md` §4.3). Label it `Likely on your {model}`, distinct from **their** time. Styling (v4 V3): your range in `--model` blue with the dotted `EST` chip; their time stays white `--readout` with its evidence chip.
- **Undo** restores the exact previous wishlist (snapshot taken at confirm). Available until the toast closes or the next build change.
- **No sign-in needed.** Anonymous users copy into their local/anon build (P0-03).
- **No car set up yet:** run vehicle setup first (not prefilled with the featured car), then show the preview.
- **Sheet row map:** authored by the curator in the data file, one entry per sheet field that names a catalog part unambiguously (e.g. `turbo:"Xona 6564"` → `turbo_upgrade:xona_6564`, `turbo:"TS1"` → `ts1`, `manifolds:"SRM"` → `srm_mani`). **No inferred parts:** if the sheet says `dp:"Catless"` with no brand, it goes to "Not in our catalog: catless downpipe (brand not listed)", not to a guessed variant. We don't put words in a driver's mouth.

### 6.3 Sharing
- User builds: `Copy link` shares the owner's `/@handle` (P0-02). Fires `share_link_copied {surface:"featured"}`.
- Sheet rows: **no share link in v1** (no page to land on). `/featured/<id>` is Later (L-21).
- **Receipt card (P1-12) is owner-only.** Nobody can generate a receipt card of someone else's run from a featured entry. A featured owner's own card is unchanged.

### 6.4 Events (no PII)
| Event | When | Props |
|---|---|---|
| `featured_shelf_seen` | shelf enters viewport, once per session per surface | `surface`: `builds` \| `activation` \| `empty_state` \| `planner_empty` · `count` |
| `featured_build_viewed` | detail opens | `featured_id` (opaque, e.g. `f-007`) · `source`: `sheet` \| `user` · `surface` · `position` · `same_model`: bool · `evidence_kind` |
| `featured_build_copied` | copy confirmed | `featured_id` · `source` · `surface` · `parts_added` · `parts_replaced` · `parts_skipped` · `parts_unmapped` · `same_model` · `had_plan`: bool · `is_anonymous`: bool |
| `featured_build_copy_undone` | Undo | `featured_id` |

Never: name, handle, `user_id` of the featured person, driver, tuner free text. `featured_id` is our own key. `platform` super-property applies once L-14 lands.

---

## 7. Edge cases

1. **Viewer *is* the featured owner:** card shows `Your build is featured`; `Copy to my plan` is hidden.
2. **Featured build is on a different model:** copy allowed; fitment skips listed; hp gains use the viewer's model (variant hp is keyed by model id).
3. **Copy twice:** the second preview shows `Nothing new to add` when everything is already planned; the confirm button is disabled.
4. **Every mapped part already installed:** same as 3, with `You already run every catalog part on this build`.
5. **Curator file references a variant id that's been removed or deduped** (e.g. P1-06 `milltek_res`): the part moves to "Not in our catalog"; a unit test fails the build so the curator fixes it.
6. **Unclaimed sheet row whose driver later clears:** name appears on next deploy. A driver who opts out under D4: entry drops on the next load of `leaderboard` data.
7. **Sheet re-sync changes a time** (as in `d88c852`): eligibility is recomputed live, so a row that becomes held or unchecked drops off.
8. **Two unclaimed entries:** keyed by `featured_id`, never by driver (evidence-labels §1 row 10).
9. **Offline / Supabase error:** sheet entries still render from the bundled data; user entries are skipped. If < 3 remain, hide the shelf.
10. **Reduced motion:** shelf scroll has no snap animation under `prefers-reduced-motion`.

---

## 8. Platform registry fit (`specs/platform-expansion-plan.md` §4.2)

- Featured is **platform data**: one optional `featured` file per registry entry (`src/platforms/<id>/featured.json`), same review rules as `seed` (no entry without a recorded permission).
- Every entry carries `platform`. Copy is allowed only when the viewer's platform = the entry's platform. Variant ids are globally unique (plan §4.2), so a cross-platform map fails the registry test rather than copying wrong parts.
- A platform with fewer than 3 eligible entries hides the shelf, which is the normal state for a new `beta` platform.
- No new registry field is required for v1 beyond the optional file. This spec doesn't change the platform plan.

---

## 9. Priority: decision

**P1-13, launch week. Not a v1 "done for launch" item.** If it slips, we launch without it.

Why P1 and not Later:
- It's the answer for the empty states and the activation hook (`4609`) at the point when there are few user builds. Copying a real build is a faster route to "planned build" (v1 check 2) than picking 10 slots by hand.
- In the D1-A beta it's also outreach: "your car is featured, OK to name you?" is the same DM as D4.
- It's small. The data file + shelf + preview + undo come to about 1.5–2 engineering days (Jun to confirm), with no server function and no new table.

Why it's narrower than the default suggestion:
- **No tuner/shop builds** (§3), **no Garage home card and no Parts placement** (§5), **no sheet-row share page** (§6.3). Each one adds endorsement or promotion risk before the board has earned trust.
- **Hard gates:** P0-04's chip set and the `✓ PROVEN` / any-run-best fixes on Builds (`4949`, `5336`, `7301-7302`) must ship first. P0-08 data must have null names for uncleared drivers. P0-02 must work for user entries. Without them, featuring amplifies exactly what v1 check 3 forbids.
- **Ships only with ≥ 3 eligible entries.** If consent comes back slow, the code can ship dark.

---

## 10. Acceptance criteria (Sofia)

Seed: 4 sheet rows (1 cleared + consent id, 1 unclaimed, 1 held, 1 quarter-mile only), 1 shop-driver row, 2 user builds (1 public with an unedited Dragy run, 1 public with only a claim), 1 private user build.

- [ ] **Eligibility.** Only the cleared row, the unclaimed row and the public Dragy user build appear. Held, quarter-mile-only, shop-driver, claim-only and private entries never appear, even if listed in the data file.
- [ ] **< 3 eligible hides the shelf.** Remove one eligible entry and there's no shelf and no heading on Builds, Activation or the empty states.
- [ ] **Never verified by association.** `FEATURED` chip is neutral (no ✓, no `--verify` colour; check computed style). Sheet times show `SHEET`; the user run shows `✓ LOG · DRAGY`. `grep -n "PROVEN" src/App.jsx` has no user-facing hits.
- [ ] **Placement is derived.** Each "#N on the board" equals the board's derived rank, and editing a row's stored `rank` changes nothing.
- [ ] **Names.** The unclaimed row reads `Driver (unclaimed)` on card, detail and screen reader. The uncleared driver's real name isn't in the built bundle (grep `dist/`).
- [ ] **Tuner fairness.** With two eligible entries on the same tuner, only one renders.
- [ ] **Copy preview before write.** Network tab: no `builds` write until `Copy to my plan` is confirmed. Counts in the preview match the groups.
- [ ] **Copy semantics.** Installed parts untouched; conflicting planned parts replaced and listed; a non-fitting variant skipped with the fitment reason; unmapped items listed under "Not in our catalog"; at most one tune stage in the plan.
- [ ] **Undo** restores the exact prior wishlist (compare `wishlist_map` before/after).
- [ ] **Anonymous copy** works on a fresh incognito phone at 375px and survives a reload.
- [ ] **Own build:** owner viewing their featured entry sees `Your build is featured`, no copy button, and Profile shows `Remove`.
- [ ] **Their time vs your likely range** are labelled differently in the Planner after copy.
- [ ] **No share for sheet rows**; user entries' `Copy link` copies `https://theproof.build/@<handle>`. No receipt-card control on anyone else's run.
- [ ] **Events.** `featured_shelf_seen`, `featured_build_viewed`, `featured_build_copied`, `featured_build_copy_undone` fire once per action with the props in §6.4; no name, handle, driver, tuner or user id in any payload (inspect PostHog debug).
- [ ] **A11y.** Shelf is a labelled list (`<section aria-labelledby>`), cards reachable by Tab and operable with Enter, preview panel takes focus on open and returns it on Cancel; axe 0 AA violations on Builds with the shelf.
- [ ] **Data test.** A unit test fails if any featured entry references a missing variant id, lacks `platform`, or (sheet, named) lacks a consent id.

---

## 11. Metric

- **Primary:** `featured_build_copied` / `featured_build_viewed` (copy rate). **My threshold:** ≥ 20% in the first 30 days; under 10% means the builds aren't relevant to viewers (check the `same_model` breakdown).
- **Activation lift:** sessions with `featured_build_copied` → `run_logged` within 14 days, vs sessions without.
- **Guardrail:** `report_time_opened` / `remove_name_opened` on featured rows. Any removal request on a featured entry is reviewed by Darrell the same day.

---

## 12. Questions for Darrell (also D11 in `DECISIONS.md`)

1. **Naming consent:** is D4 board clearance enough to name someone on the featured shelf, or do we ask separately? *Rec: one separate line in the same DM, logged as `in_app_featured`. Featuring promotes a person, which is more than listing them.*
2. **Unclaimed rows:** may we feature a sheet row as "Driver (unclaimed)"? *Rec: yes, but only to reach the minimum of 3, and prefer cleared rows. In a 17-car community, car + tuner identifies people.*
3. **Shop-owned cars on the sheet** (Level Performance, FE Performance): excluded in v1 as tuner builds? *Rec: yes, exclude until the tuner programme (L-21) has one fair rule for all shops.*
4. **Curator:** you alone, with Dani/Theo proposing? *Rec: yes.*
5. **The word:** "Featured builds" (public copy). *Rec: yes; Theo may propose an alternative in his copy pass.*

## Not in v1
`featured_builds` table + admin UI (L-19) · Garage home card and Parts "builds like yours" (L-20) · tuner/shop builds and `/featured/<id>` share page (L-21) · featured receipt cards · per-featured OG images (L-01).
