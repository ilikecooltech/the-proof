# Spec: Pre-save build check for fast runs (P0-12, from Dani's GP-1)

Owner: Priya · Builder: Jun · Copy: Theo · Tester: Sofia · Status: **Spec'd.** Build it with P0-04, on P1-10's model. Source: `growth/marketing-psychology-plan.md` §2.4, GP-1.

## Problem (evidence)
- A 60-130 Draggy screenshot carries no trap, so `judgeTime` falls to the **model basis**. The tolerance is `max(1.2 s, 30% of model time)` (`lib/integrity.js:46`), and the model time is the p50 of the build the user has **entered**.
- Vehicle setup tops out at `Custom` (+170) plus E85 (+70) (`App.jsx:4249-4258`). There are no turbo, injector or pump options.
- Worked example (P1-10 constants, Sofia recomputes it with `timeModel.js`). An RS7 set up as Custom + E85 is ≈800 crank, ≈690 whp, p50 ≈6.0 s, with a tolerance of ≈1.8 s. **Any run quicker than ≈4.2 s is held.** That includes the top of the board (Level 4.03). The same car set up as STG 2 on 91 is held below ≈4.9 s, which also catches FE's 4.33.
- P0-04 freezes `car_snapshot` at submit (edge case 8), and a screenshot can't be re-submitted (edge case 4). So a board driver who logs first and adds parts later stays held **permanently**.
- These are our ~17 beta users, so the first impression is a false "held" on a real run.

## User
An owner with a built car who sets up quickly (stage + fuel), then imports a fast Dragy screenshot.

## Behaviour
1. **Trigger:** before save, the consequence block would show held, on `basis: "model"`, with `delta < 0` (the run is quicker than the model). Evidence is `draggy_ocr` or `datalog`. There's no prompt for claims (they don't rank), for trap-basis holds (those don't depend on the build), or for runs held as too *slow*, which keep today's copy.
2. **Prompt** (a row-3 variant of `ux/evidence-labels.md` §5; Theo finalises the copy): "Your Garage shows {whp} whp, so {t} s looks fast for it. If your car has more than that (turbos, tune, fuel), add it first. The check uses the build you've entered, and it's saved with the run."
3. **Primary button: Add my parts.** It opens Parts with the run draft kept: the OCR fields, `evidence_token`, `edited_after_ocr` and the form fields. The draft survives in-app navigation and a reload in the same session. When the user returns, the consequence is re-judged against the updated build. If the token has expired (more than 24 h), the user re-imports, with copy that says why.
4. **Secondary button: Save anyway.** It saves held with the current snapshot, exactly as today.
5. **Fix path for a run that's already held.** The owner can delete a held run, which is a soft delete (`deleted_at`). The `image_sha256` uniqueness rule (P0-04 edge case 4) applies to **non-deleted** runs only. A screenshot can be submitted at most **3 times per user**, deleted ones included. The 4th attempt gets "This screenshot has been submitted 3 times. Use Report or contact us."
6. **Never changes who is held.** The tolerance, `TRAP_TOLERANCE_S` and `judgeTime` are untouched. The prompt only tells the owner which input the check reads, before the snapshot freezes.

## Edge cases
1. **No parts at all (stock build):** same prompt, with stock whp.
2. **The user inflates the build to pass:** accepted risk. The guards are the model tolerance, the trap check where a trap exists, the 3-submission cap and the report path (P1-03). Watch `build_check_shown.action = add_parts` followed by a verified run with a >300 crank jump (see Metric).
3. **Parts added, still held:** show the normal held copy, with no second build prompt in the same draft.
4. **Signed out or anonymous (D10):** same behaviour. The draft is local to the session.
5. **D3 fallback A:** same behaviour. "Would place #N" is what's at stake.

## Acceptance criteria
- [ ] Set up an RS7 as Custom + E85 and import a 4.03 s 60-130 screenshot (no trap): the build prompt shows **before** save, with the shown whp equal to the Garage figure.
- [ ] **Add my parts** → add parts until the model passes → return: the draft is intact (same time, same evidence) and the run saves `✓ LOG · Draggy`, not held. Its `car_snapshot` is the updated build.
- [ ] **Save anyway** saves held. Delete it, then re-import the same screenshot after fixing the build: it saves verified. The 4th submission of the same screenshot is rejected with the cap copy.
- [ ] No prompt for: a claim, a trap-basis hold, a run held as too slow, or a run that isn't held.
- [ ] A reload mid-flow keeps the draft. An expired token asks for a re-import.
- [ ] `judgeTime`, `modelTolerance` and `TRAP_TOLERANCE_S` are unchanged (diff check). Every P0-04 integrity test still passes.
- [ ] Works at 375px. The prompt is announced (live region or focus moves to it), and both buttons are keyboard-reachable.

## Metric
- `build_check_shown {action: add_parts|save_anyway|abandon, installed_slots_bucket}` and `run_held {basis, delta, installed_slots_bucket}`. Buckets are `0`, `1-3`, `4-8`, `9+`. No PII.
- **Target:** `run_held / (run_verified + run_held)` under 20% (the G1 gate), and the held rate for `installed_slots_bucket = 0` not above the overall rate after 30 days.
- **Abuse watch:** share of `add_parts` flows whose saved snapshot jumps by >300 crank. Darrell reviews those by hand if they exceed 10%.

## Not in this item
Adding turbo/fuel-system options to vehicle setup (L-23). Changing tolerances (needs its own item). Moderator review (L-06).
