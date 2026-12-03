# Activation funnel (P1-02)

Owner: Dani (defines) · Jun (builds) · Sofia (verifies "fires once per action") · Last updated: 2026-11-29
Status: **Ready for Jun.** D2/D3 are resolved, so "verified" and "ranked" now have fixed meanings (see `specs/run-verification-and-board-eligibility.md`). The product name (D6) is still open. Nothing in this doc depends on it.

---

## 1. What "activated" means

The product promise is *proof*: your time, verified, compared with cars like yours. A user who saved a car and typed a number has not had that experience yet. So activation is defined at the verified run, not at signup.

> **Activated user** = `vehicle_setup_saved` and then `run_verified` (evidence `draggy_ocr` or `datalog`, plausible) within **14 days** of their first `app_loaded`.

> **Loop-complete user** = activated, plus `share_link_copied`, plus at least one `public_profile_viewed` with `is_owner=false` on their profile within 14 days of the copy.

Why 14 days: 4.0T owners log runs when the weather, the road and the fuel allow it. A 7-day window would count "it rained" as churn. We can revisit this once we have 30 days of data.

### The funnel, step by step

| # | Step | Event (✓ exists · ✗ missing) | Where it fires (today, or proposed) |
|---|---|---|---|
| 0 | Arrived | ✓ `app_loaded` (+ auto `$pageview`) | `App.jsx:5256` |
| 1 | Vehicle saved | ✓ `vehicle_setup_saved {model, year, stage, fuel, goal}` | `App.jsx:6920` |
| 2 | First run logged (any evidence) | ✓ `run_logged`, **needs new props** (§3) | `App.jsx:5682` |
| 3 | First verified run | ✗ `run_verified` / ✗ `run_held` | after server verification (`api/submit-run.js`, P0-04), or client-side under the D3-A fallback |
| 4 | Signed in (identity is durable) | ✗ `sign_in_requested` / ✗ `signed_in` | `App.jsx:5548` (`signInWithOtp`) / `App.jsx:5535` (`onAuthStateChange`) |
| 5 | Profile public | ✓ `profile_public_toggled {public}`, **needs new props** | `App.jsx:6722` |
| 6 | Link shared | ✗ `share_link_copied` | **two** copy buttons: `App.jsx:6774` (Profile) and `App.jsx:4881` (public-page sheet footer). Neither tracks today. |
| 7 | Non-owner view | ✗ `public_profile_viewed` | visitor view load (P0-02) |
| 8 | Loop closes | ✓ `activation_start` / `vehicle_setup_saved` in a session whose entry was step 7 | needs the `entry` super-property (§4) |

Step 4 sits in the middle and not at the end on purpose. Under P0-03 a user can't make their profile public or copy a link without signing in, so sign-in is a gate in front of steps 5 and 6. If the funnel drops between 3 and 5, look at step 4 first.

---

## 2. Existing events (25 names, from `grep track( src/App.jsx`)

`app_loaded`, `tab_viewed`, `times_view`, `vehicle_setup_saved`, `vehicle_setup_leave`, `power_goal_set`, `planner_opened`, `planner_orphans_skipped`, `part_sheet_opened`, `parts_sorted`, `part_like_toggled`, `reco_slot_clicked`, `mod_installed`, `affiliate_click`, `run_logged`, `draggy_parsed`, `datalog_attached`, `attach_datalog_prompt`, `rank_runs_toggled`, `activation_start`, `activation_nudge_dismissed`, `community_builds_opened`, `publish_prompt`, `profile_public_toggled`, `logo_home`.

PostHog config (`App.jsx:19-25`): `autocapture: false`, `capture_pageview: true`, `capture_pageleave: true`, `person_profiles: "identified_only"`, and `posthog.identify(getUserId())` on load (`App.jsx:5255`).

---

## 3. What to instrument (exact names and props)

The rules for every prop: **no email, no name, no raw handle, no free text.** Enums and booleans are preferred. Numbers are allowed where they're the measurement itself (time, mph).

### 3a. Missing events from the backlog (P1-02 AC)

| Event | Fires when (exactly once per action) | Props |
|---|---|---|
| `sign_in_requested` | `signInWithOtp` returns without error (`App.jsx:5550`, the `setAuthSent(true)` branch) | `from`: `nudge` \| `profile` \| `share_gate` \| `publish_gate` · `has_runs`: bool |
| `signed_in` | `onAuthStateChange` with event `SIGNED_IN` and a session. **Not** on `INITIAL_SESSION` or `TOKEN_REFRESHED`, or every reload counts as a sign-in. | `method`: `magic_link` · `was_anonymous`: bool · `claimed_legacy`: bool |
| `run_verified` | the server (or the client under D3-A) assigns `evidence_kind ∈ {draggy_ocr, datalog}` and the run is plausible | `evidence_kind`: `draggy_ocr` \| `datalog` · `basis`: `trap` \| `model` (from `judgeTime`) · `run_type` · `ranked`: bool (true only if public + signed in + 60-130 + 4.0T) · `would_place_bucket`: `top3` \| `top10` \| `outside` \| `null` |
| `run_held` | evidence-backed but implausible | `evidence_kind` · `basis` · `delta_bucket`: `lt_5pct` \| `5_15pct` \| `gt_15pct` (bucketed, see note) · `run_type` |
| `share_link_copied` | the clipboard write succeeds, on either copy button | `surface`: `profile` \| `public_sheet` · `has_ranked_run`: bool · `has_build`: bool |
| `public_profile_viewed` | the visitor view reaches the Found state, once per load | `handle_hash` (see §5) · `is_owner`: bool · `referrer_domain`: e.g. `facebook.com`, `audizine.com`, `direct` · `state`: `found` (send `profile_not_found` as a separate event for the not-found state, no handle) |

Note on `run_held.delta`: the spec says `delta`. I've bucketed it because a precise delta plus a precise time is a fingerprint for a named row on a small board. Jun can keep the raw number in the DB.

### 3b. Props to add to existing events

| Event | Add | Why |
|---|---|---|
| `run_logged` | `evidence_kind`: `draggy_ocr` \| `datalog` \| `datalog_unverified` \| `video` \| `none` · `edited_after_ocr`: bool · `from_ocr`: bool | Backlog AC #3, and the spec's two health metrics (≥60% `draggy_ocr` share; edit-after-OCR rate under 15%) can't be computed without them. `has_video` stays. |
| `draggy_parsed` | change `error: e.message` to `error_code`: `network` \| `http_4xx` \| `http_5xx` \| `no_time_found` \| `unit_kmh` \| `parse_failed` · add `unit`: `mph` \| `kmh` | `e.message` is free text from the server (`App.jsx:5884`). Free text is how PII and raw payloads leak into analytics, and it can't be grouped anyway. |
| `profile_public_toggled` | `has_handle`: bool · `from`: `profile` \| `share_gate` | Shows whether the consequence step (share spec) costs us people. |

### 3c. Proposed beyond the backlog (Priya to accept or defer)

| Event | Props | Why |
|---|---|---|
| `draggy_import_started` | `input`: `file_picker` \| `keyboard` | Today we only see the result (`draggy_parsed`), so a user who opens the picker and gives up is invisible. `keyboard` also measures the C5 fix (P0-10). |
| `ocr_edit_warning_shown` | `field`: `time` \| `mph` · `kept_edit` (sent on save): bool | Tells us whether people edit because OCR is wrong (P1-05) or because they want a better number. |
| `anon_data_claimed` | `runs`: int · `has_build`: bool | Named in the identity spec metrics. Confirms that P0-03 doesn't lose anyone's data. |
| `handle_claimed` | `auto_suggested`: bool · `collided`: bool | Share-spec health. |
| `report_time_opened` / `remove_name_opened` | `row_source`: `sheet` \| `user` | P1-03. A spike in either during beta is a trust problem, and that matters more than any conversion number. |

---

## 4. Attribution: knowing where people came from (no PII)

- **UTMs on every link we hand out.** PostHog stores `utm_*` from the landing URL as `$initial_utm_*` automatically, so this needs no code. Each draft in `growth/drafts/` will carry its own link, e.g. `https://theproof.build/?utm_source=audizine&utm_medium=forum&utm_campaign=beta`. For beta invites use `utm_source=beta_invite&utm_content=board_driver` or `=owner`, never a per-person id.
- **`entry` super-property.** On the first load of a session, `posthog.register_once({ entry: "shared_profile" })` if the path is `/@…`, else `"direct"`. Step 8 of the funnel ("a visitor from a shared link started their own build") becomes a simple filter.
- Share links stay clean: no UTMs on `/@handle` (people paste them in bios). `referrer_domain` on `public_profile_viewed` covers it.

---

## 5. Privacy issues I found in the current setup (for Jun)

1. **Pageviews will leak handles.** `capture_pageview: true` sends `$current_url` and `$pathname`. Once P0-02 ships, those contain `/@darrell_franklin`, and handles are auto-suggested from real names. The spec's `handle_hash` prop doesn't help if the raw handle sits in every pageview. **Fix:** a `before_send` (or `sanitize_properties` on older SDKs) hook that rewrites `/@<anything>` to `/@:handle` in `$current_url`, `$pathname` and `$referrer` when the referrer is our own host.
2. **`handle_hash` should be keyed.** A plain SHA of a 3–24 char handle can be reversed by hashing a list of names. Use an HMAC with a constant app key, or drop the prop and count views per profile in Supabase. All we need is "same profile or not".
3. **Device id as the distinct id.** `posthog.identify(getUserId())` with `person_profiles: "identified_only"` makes every visitor an identified person keyed to a persistent device UUID. The identity spec already moves this to `identify(auth.uid())` plus `alias` on email link. Make sure the privacy policy (Marcus, `bizdev/legal/privacy-policy.md`) describes the device id, which it should already do per P0-09.
4. **`draggy_parsed.error`** is free text (§3b).
5. `run_logged` already sends `time`, `mph`, `et`, `da`. That's fine, since it's the product's own measurement and not PII. But don't add `driver`, `car` free text or `note`.

---

## 6. Target rates

**Caveat: these are planning targets I set, not benchmarks.** We have no historical data. Private beta (D1-A) is about 17 board drivers plus a handful of owners, so **report counts, not percentages,** until a step has 30 or more people in it. One person is 4% of the beta.

| Step | Beta target (counts, ~25 invited) | First 30 days public (rate) | If it misses, look at |
|---|---|---|---|
| Invited → `app_loaded` | 18 | n/a | invite wording, whether D4 outreach landed |
| `app_loaded` → `vehicle_setup_saved` | 15 | 45% | setup friction at 375px (P1-04) |
| → first `run_logged` | 12 | 50% of vehicle-saved | people without a fresh run. Prompt "import an old Draggy screenshot" |
| → first `run_verified` | 9 | 60% of run-logged (mirrors the spec's ≥60% `draggy_ocr` share) | OCR accuracy (P1-05), edit-after-OCR rate |
| → `signed_in` | 8 | 60% of `sign_in_requested` complete (identity-spec target) | magic-link deliverability on theproof.build (P0-05) |
| → profile public | 7 | 50% of verified | consequence-step copy |
| → `share_link_copied` | 5 | 40% of public | whether the visitor view is worth sharing |
| → non-owner `public_profile_viewed` | ≥1 per copied link | ≥1 per copied link (share-spec target) | broken links, i.e. P0-02 regressions |

Health metrics, watched weekly rather than funneled:
- `draggy_ocr` share of 60-130 `run_logged` ≥ 60% (spec).
- `edited_after_ocr` rate < 15% (spec). Above that, OCR is the problem (P1-05).
- `run_held` / (`run_verified` + `run_held`) under 20% *(estimate)*. Higher means the plausibility band is too tight for real modified cars, and those are exactly our users.
- `report_time_opened`: any at all during beta gets read by a human that day.

---

## 7. The PostHog insight to build (for Darrell or Jun, read-only setup)

Funnel insight, "Activation v1": `app_loaded` → `vehicle_setup_saved` → `run_logged` → `run_verified` → `signed_in` → `profile_public_toggled (public = true)` → `share_link_copied`. Conversion window 14 days, counted per person, broken down by `$initial_utm_source`. A second funnel, "Loop", runs from `public_profile_viewed (is_owner = false)` to `vehicle_setup_saved` within 1 day, filtered on `entry = shared_profile`.

**Definition of done for P1-02:** both insights render with stub events on the demo build, and Sofia confirms each new event fires once per action with no email, name or raw handle in any property, including `$current_url`.
