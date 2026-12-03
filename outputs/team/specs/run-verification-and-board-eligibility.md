# Spec: Run verification and board eligibility (P0-04)

Owner: Priya · Builder: Jun · Tester: Sofia · Copy: Theo · Status: **Spec'd. The verification bar is pending D2 (default below = my recommendation, Option A).**

## Problem
"Verified" currently means three different things, and none of them is enforced:
- `runProof()` (`src/App.jsx:3756`) calls a run **proven** if it has Draggy splits *or any* `videoUrl`. A pasted YouTube link renders "Verified by time slip".
- OCR values land in editable form fields (`App.jsx:5856`). A user can import a 5.40 screenshot, type 4.40, and keep the splits, so it stays "proven".
- Proof is computed **client-side** from fields the client writes (`runs.note` packs splits/datalog via `packNote`, `App.jsx:5703`). With the anon key, anyone can insert a "proven" run.
- `rankBoard` (`src/lib/integrity.js`) ranks every row that isn't held, including rows that couldn't be checked at all (`judgeTime` → `checked:false, held:false`).
- The board is built only from the hardcoded `LEADERBOARD` or the Supabase `leaderboard` table (`App.jsx:5373`, `7019`). **User-submitted runs never reach it**, yet the header reads "DATALOG REQUIRED" (`App.jsx:7031`) and the user sees "you'd be #N" (`App.jsx:6663`).

Credibility is the product, so this is the one area where we can't let Jun guess.

## Users
- **Owner logging a run:** wants to know, before saving, whether this run will rank.
- **Board reader:** wants every ranked number to be backed by something they could inspect.
- **Named driver:** wants a wrong or disputed number to be fixable.

## Definitions (single source of truth: put these in `src/lib/integrity.js`)

| Evidence kind | How it's set | Label | Can rank? |
|---|---|---|---|
| `draggy_ocr` | `/api/parse-draggy` parsed the screenshot **and** the saved `time` and `mph` equal the OCR values exactly (after unit-strip) | `✓ LOG · Draggy` | Yes, if plausible |
| `datalog` | An attached datalog file parsed (`lib/datalog.js`) **and** its 60-130 matches the saved time within ±0.02 s | `✓ LOG · datalog` | Yes, if plausible |
| `video` | Only a video/slip URL | `▲ CLAIM · video` | **No** (supporting evidence only; becomes rankable only if D2 picks manual review) |
| `none` | Typed by hand, or OCR values edited after parse | `▲ CLAIM` | No |

- **Edited after OCR:** if the user changes `time` or `mph` after a successful parse, the run is downgraded to `none` with `edited_after_ocr = true`. Before save, the form says: *"You changed the time from the screenshot. This run will save as a claim and won't rank."* (Theo owns the final copy.) Changing non-measured fields (fuel, tires, note) does **not** downgrade.
- **Plausible:** `judgeTime(...)` with `checked:true, held:false`. **An unchecked run cannot rank.** User runs always have a model time (hp is known), so in practice they are always checked. For sheet rows, an unchecked row is shown unranked with "not enough data to check".
- **Ranked:** evidence ∈ {`draggy_ocr`, `datalog`}, and plausible, and `run_type = 60-130`, and the car is a 4.0T, and the owner's profile is public and signed in (see identity spec).
- **Held:** evidence-backed but implausible. Shown in the held section with `heldReason()`. No rank.
- **Claims:** never on the board. The board footer reads "N claimed times not shown".

## Who is allowed to set "verified" (the integrity core)
The client must not be able to mint a verified run.
1. `/api/parse-draggy` (after P0-01) returns the parsed fields **plus** `evidence_token = HMAC(server_secret, user_id|time|mph|run_type|image_sha256|issued_at)`.
2. Runs are inserted through a new server function `api/submit-run.js` (service role). It recomputes the HMAC and sets `evidence_kind`. Tokens are valid for ≤ 24h and single-use (unique `image_sha256` per user).
3. RLS: clients can't insert or update `evidence_kind`, `verified`, or `ocr_raw` on `runs` (they can still insert claims via the function or directly with `evidence_kind='none'`).
4. Datalog verification follows the same pattern if the datalog is parsed server-side. **If that's too big for v1, datalog-only runs save as `datalog_unverified` (label `✓ LOG · datalog`, not ranked)** until it's moved server-side. Jun: say which you'd ship.
5. Schema: replace the `packNote` hack with real columns `splits jsonb`, `evidence_kind text`, `edited_after_ocr bool`, `ocr_raw jsonb`, `image_sha256 text`, `car_snapshot jsonb`. Jun writes the migration, Darrell runs it. Keep reading old `note`-packed rows (treat them as `none` unless re-verified).

**Fallback if Jun estimates more than 3 days for steps 1–3:** ship v1 with **D3 Option A**. The board stays the curated sheet, user runs are never ranked, and the user's best evidence-backed run shows as a pinned, unranked row "Your best: 5.12 s · would place #N". Labels and held logic above still apply to My Runs. Darrell must accept this fallback (see D3).

## Behaviour on the board
- Order = ascending time over ranked rows only (unchanged rule: `rankBoard`).
- Sheet rows (`LEADERBOARD`/`leaderboard` table) carry `evidence_kind = 'external_sheet'`, labelled `SHEET` with a source link (see D4). They rank only if plausible. They can't be labelled `✓ LOG`, because we hold no log for them.
- The header changes from "DATALOG REQUIRED" to text that is true for both sources, e.g. "60-130 · AUDI 4.0T · RANKED = EVIDENCE + PLAUSIBLE" (Theo to finalise).
- Car snapshot: ranking uses `car_snapshot` taken at submit, so editing your vehicle later doesn't re-class old runs (`8464421` added "safe vehicle edit").
- Deleting a ranked run removes it from the board at the next load. Ranks re-derive, with no gaps.

## Edge cases (Sofia: each one becomes a test in `qa/integrity-plan.md`)
1. Screenshot has no 60-130 (0-60 only): saves as that run type and never appears on the 60-130 board.
2. 60-130 missing/null: never treated as 0.00 (regression of `7235f17`).
3. km/h screen (100-200 km/h): OCR must return `unit` and the run is saved as that metric, **not** converted into a 60-130.
4. Same screenshot submitted twice (same `image_sha256`): second submit rejected with "This screenshot is already on your runs". **Amended 2026-11-29 (P0-12):** uniqueness applies to non-deleted runs only (soft delete). The cap is 3 submissions per screenshot per user, deleted runs included. See `specs/pre-save-build-check.md`.
5. Edited screenshot (pixel-edited time): out of scope to detect in v1. Plausibility band + report path (P1-03) are the mitigation. Document as accepted risk.
6. Time with >2 decimals or a units suffix ("5.03s"): normalised to 2 dp before compare.
7. OCR time differs from the 60-130 split in the same screenshot by >0.02 s: save the split value as `time` and flag it in `ocr_raw`.
8. Vehicle changed after submit: run keeps its snapshot class.
9. Expired or reused `evidence_token`: saves as claim, with copy explaining why.
10. Sign-out or private profile: their ranked runs disappear from the public board (not deleted).

## Acceptance criteria
- [ ] A Draggy import saved unedited shows `✓ LOG · Draggy` and, if plausible and public, appears on the board in time order.
- [ ] The same import with `time` edited by hand saves as `▲ CLAIM`. The warning appears **before** save. The run is not on the board.
- [ ] A run with only a video URL shows `▲ CLAIM · video` and is not on the board. Nowhere says "Verified by time slip" for it.
- [ ] A direct anon-key insert into `runs` with `evidence_kind='draggy_ocr'` is rejected by RLS (Darrell runs Jun's test script).
- [ ] A plausible-band violation shows in Held with the `heldReason` text and no rank number.
- [ ] Sheet rows show `SHEET` + source, never `✓ LOG`.
- [ ] Board footer count of hidden claims matches the number of claim runs in the dataset.
- [ ] All 10 edge cases above pass on the demo build (seeded data) and are recorded in `qa/integrity-plan.md`.

## Metrics (PostHog)
- `run_logged {evidence_kind, edited_after_ocr, run_type}`
- `run_verified {basis: trap|model}` and `run_held {basis, delta}`
- Watch: share of 60-130 runs that are `draggy_ocr` (target ≥60% in the first 30 days), and edit-after-OCR rate (if >15%, OCR accuracy is the problem; see P1-05).

## Open questions
- D2 (Darrell): is Option A the bar, or does video plus manual review also rank?
- D3 (Darrell): if steps 1–3 don't fit, accept the pinned-unranked fallback?
- Jun: estimate for server-side datalog parsing vs `datalog_unverified`.
