# UX spec: Pre-save build check and the held-run fix path (P0-12, Dani's GP-1)

Owner: Theo (copy, states) · Builder: Jun · Tester: Sofia · Behaviour: Priya's `specs/pre-save-build-check.md`, which wins on any rule. This file covers **copy, states, layout and acceptance only**.
Also reads: `ux/evidence-labels.md` §3, §5 (consequence rows) · `specs/whp-and-likely-times-model.md` R3, R9, R12 · `specs/run-verification-and-board-eligibility.md` edge cases 4, 8, 9 · BUG-029, BUG-013.

> **Why it works (theory of constraints + endowment):** the step that loses the most real users is a fast, real run held because the build on file is thin (Dani §1.1). The prompt fixes that step and nothing else. It also tells the owner the check is reading **their** build ("the check uses the build you've entered"), so fixing it feels like finishing their own car, not arguing with us. **Honest-use rule (Dani §2.4):** the prompt never changes the band or who is held. It says which input the check reads before the snapshot freezes. Inflating a build to pass stays an accepted risk, and the guards are the tolerance, the trap check, the 3-submission cap and the report path.

---

## 1. Where it sits

It's a variant of consequence row 3 (`ux/evidence-labels.md` §5) in the run form's `.rf-cons` block (`App.jsx:6605`, `role="status"`), directly above the buttons. It takes the place of the normal `▲ WILL BE HELD` row **only** when Priya's trigger holds:
`verdict.held && verdict.basis === "model" && delta < 0` and evidence is `draggy_ocr` or `datalog`.

There's no prompt for claims, trap-basis holds or runs that aren't held. Under R9, a model-basis run that's too *slow* isn't held at all, so it gets the slow note, not this prompt.

---

## 2. Copy

`{whp}` = the Garage figure, exactly (`toWhp(totalHp)`, the same call as the Garage tile) · `{lo}–{hi}` = the Garage's displayed 60-130 range (nearest 0.1, R3) · `{t}` = the form time at 2 dp.

| Part | Copy |
|---|---|
| Label (10px mono, `--caution`; consequence block border `--caution-bd`) | **`▲ WILL BE HELD · CHECK YOUR BUILD`** |
| Text, parts entered (`{whp} whp` and `{lo}–{hi}s` in Plex Mono `--model`, no chip, since the sentence says "estimate"; rest `--text-hi`) | **`Your Garage has this car at {whp} whp. We'd estimate {lo}–{hi}s for that, so {t}s would save as held. If the car has more (turbos, tune, fuel), add it first. The check uses the build you've entered, and it's saved with the run.`** |
| Text, stock (no parts) | **`Your Garage has this car as stock: {whp} whp. We'd estimate {lo}–{hi}s for that, so {t}s would save as held. If the car has more (turbos, tune, fuel), add it first. The check uses the build you've entered, and it's saved with the run.`** |
| Primary button | **`Add my parts`** |
| Secondary button | **`Save anyway`** |
| Under the buttons (10px mono `--text-3`) | **`SAVE ANYWAY SAVES IT AS HELD. TO RE-CHECK IT LATER, IMPORT THE SAME SCREENSHOT AGAIN (UP TO 3 TIMES).`** |

Word choices:
- "would save as held", not "will be rejected". Held runs are kept and shown (D2).
- "turbos, tune, fuel" are the three things vehicle setup can't express (`App.jsx:4249-4258`, L-23).
- No "are you sure", no red, and no repeat prompt. It's stated once, with a real way out either way (Dani's loss-framing rule).

**Buttons:** both are 48px, side by side at ≥ 360px and stacked under 360px. `Add my parts` is `--action` filled. `Save anyway` is outlined (1px `--line-control`, `--text-hi`; 3.03:1 boundary on `--surface-raised`). Neither is hidden or shrunk. The old `.rf-claim` button (`App.jsx:6620`) doesn't render in this state, because the run has evidence.

---

## 3. States

| # | State | What shows | Focus / announce |
|---|---|---|---|
| S0 | **Not triggered** | Normal consequence rows (evidence-labels §5) | — |
| S1 | **Prompt** (OCR or datalog parse done, trigger true) | §2 | `role="status"` announces the label + text once. **Focus doesn't move**: the owner may be mid-form. Tab order: consequence text → `Add my parts` → `Save anyway` → `Cancel`. |
| S2 | **Adding parts** (draft kept) | Parts opens. A sticky **draft bar** sits above the bottom nav (56px, `--surface-raised`, 1px top `--line-strong`): line 1 `RUN DRAFT · {t}s 60–130` (10px mono `--text-3`), line 2 `Garage now {whp} whp` (13px `--text-hi`, the number in Plex Mono `--model`, updating as parts are added), and the button **`Back to my run`** (44px, `--action` text, underlined). The bar shows on Garage, Parts and Planner, but not on Times (the form is there). | The bar is a `role="region"` with `aria-label="Run draft"`. When `{whp}` changes, a polite announcement: `Garage now {whp} wheel horsepower.` |
| S3a | **Back, now passes** | Normal row 7b: **`UNRANKED FOR NOW · Would place #{N} (unranked). User runs don't rank yet.`** Above it, 10px mono `--text-3`: **`RE-CHECKED AGAINST {whp} WHP`**. Button: **`Save run`**. | Focus goes to the consequence block (`tabIndex=-1`). It announces `Re-checked against {whp} wheel horsepower. Would place {N}th, unranked.` |
| S3b | **Back, still held** | The normal row 3: **`▲ WILL BE HELD`** + `{Δ}s quicker than the {lo}–{hi}s estimate for {whp} whp. It saves, but won't rank until it checks out.` Button: **`Save run`**. There's no second build prompt in the same draft (spec edge case 3). | As S3a |
| S4 | **Token expired** (draft older than 24 h) | Label **`▲ SCREENSHOT NEEDS RE-IMPORT`**. Text **`We read this screenshot more than 24 hours ago, so it can't verify as it is. Import it again and it's checked the same way. Saving now makes it a claim.`** Primary **`Import again`** (opens the file picker; must be keyboard-reachable, BUG-013). Secondary **`Save as claim`**. | `role="status"` |
| S5 | **Draft lost** (storage cleared, new tab) | Times shows the form empty, plus an inline note: **`Your run draft is gone. Import the screenshot again.`** | `role="status"` |
| S6 | **Saved anyway** | The verified-moment screen, held state (`ux/verified-moment.md` §3.5) | Per that spec |

**Draft storage:** `sessionStorage.run_draft` holds the form fields, the OCR values, `evidence_token`, `edited_after_ocr`, `issued_at` and a `from_build_check: true` flag. It survives a reload and in-app navigation in the same tab (spec AC). It's cleared on save, on Cancel and on expiry.

---

## 4. Fix path for a run that's already held

Spec §Behaviour 5: soft delete, re-import, a cap of 3 submissions per screenshot per user, with deleted ones counted.

### 4.1 Entry points
- Verified-moment held state → **`Fix my build`**.
- Garage run log (`App.jsx:6190-6200`): replace `▲ CHECK` with `▲ HELD` (evidence-labels §3), and for a model-basis fast hold replace **`Attach datalog to verify`** with **`Fix my build`**. That label is wrong for a Dragy run, because a datalog doesn't change a model-basis check.
- The run detail of a held run: the same **`Fix my build`**, plus **`Re-check this run`** once the build has changed since the run was saved.

### 4.2 Flow
1. **Fix my build** opens Parts in **re-check mode**: the S2 draft bar, reading `HELD RUN · {t}s 60–130` / `Garage now {whp} whp` / **`Re-check this run`**.
2. **Re-check this run** opens an inline panel on the run detail. It's a consequence step, so it comes before any change:
   > **Re-check with your updated build?**
   > Import the same screenshot again. We check it against {whp} whp. If you save, the new result replaces this held run.
   > `SCREENSHOT SUBMISSIONS: {k} OF 3 USED`
   > [ **Import the screenshot** ]   Not now
3. **Import the screenshot** opens the file picker. The new parse fills the form, and the consequence row shows the new result **before** save.
4. **Save** = soft-delete the held run and insert the new one in the same submit. **The held run isn't deleted until the new one is saved**, so cancelling the picker or the form loses nothing.
   *Note for Priya/Jun:* the spec says "delete, then re-import". This is the same rule in a safer order, and the cap counting is unchanged. Tell me if the server can't make it atomic, in which case step 4 becomes an explicit `Delete and re-import` confirm, below.
5. **A different screenshot** (hash doesn't match): **`That's a different screenshot. It saves as a new run, and the held one stays.`** Button: **`Save run`**.

### 4.3 Plain delete (the existing `Delete Run`, `App.jsx:6064`)
Today it deletes on a single tap. For any run with evidence, add a confirm first:
> **Delete this run?** It leaves your runs and the board. You can import this screenshot again later ({k} of 3 used).
> [ **Delete run** ]  Keep it

For claims (which have no screenshot): **`Delete this run? It leaves your runs.`**

### 4.4 The cap
- **Counter:** shown on the re-check panel, and above the consequence block when the form holds a screenshot that has been submitted before: **`SCREENSHOT SUBMISSIONS: {k} OF 3 USED`** (10px mono `--text-3`). It's a real count, stated before submit, not urgency. It isn't shown on a first submit.
- **The 4th attempt** (server rejects it): label **`▲ SUBMISSION LIMIT`**, text **`This screenshot has been submitted 3 times, the limit for one screenshot. If you think the check has it wrong, tell us: Report this run.`** `Report this run` goes to P1-03. Until P1-03 ships, it's a `mailto:` to the Darrell-owned address. The Save button is disabled, with `aria-disabled` and the reason as its description. A **`Save as claim`** secondary stays available, so the time isn't lost.

---

## 5. Accessibility
- The consequence block stays `role="status"` and is never `aria-live="assertive"`. A held prediction isn't an emergency.
- Both buttons are reachable by keyboard and named by their visible text. `Save anyway` gets `aria-describedby` → the under-button line.
- The draft bar never covers focused content: Parts' bottom padding = bar height + nav height + 16px.
- Contrast: `--caution` label / `--surface` 12.88:1 · `--model` numbers / `--surface` 10.07:1, / `--surface-raised` 9.75:1 · `--text-hi` / `--surface` ≥ 15:1 · `--text-3` / `--surface` 6.42:1 · `--on-action` / `--action` 6.90:1 · `--action` link text / `--surface-raised` 6.40:1 (computed in `visual-direction-v4.md` §3.2).
- 375px: the label `▲ WILL BE HELD · CHECK YOUR BUILD` is 33 characters at 10px mono (about 220px), so it fits on one line. The text wraps. The buttons stack under 360px.

---

## 6. Events
| Event | When | Props |
|---|---|---|
| `build_check_shown` (spec) | The owner chooses, or leaves | `action`: `add_parts` \| `save_anyway` \| `abandon` (the form was cancelled, or the session ended with the draft unsaved) · `installed_slots_bucket`: `0` \| `1-3` \| `4-8` \| `9+` |
| `held_run_recheck` *(proposed)* | §4.2 step 4 or the cap | `result`: `verified` \| `held` \| `mismatch` \| `capped` · `submission_n`: 1-3 · `installed_slots_bucket` |
| `run_held` / `run_verified` | As in `funnel.md` | Plus `installed_slots_bucket` and `from_build_check`: bool |

There's no PII, and no raw time in the new events. **Metric** (spec): `run_held / (run_verified + run_held)` under 20%. **Abuse watch:** `add_parts` flows whose snapshot jumps by more than 300 crank.

---

## 7. Acceptance checks (Sofia; these add to the spec's §Acceptance)
1. RS7 set up as Custom + E85, 4.03 s Dragy import: S1 shows before save, and `{whp}` and `{lo}–{hi}` equal the Garage tile exactly.
2. Stock car, same import: the stock text variant shows.
3. **Add my parts** → the draft bar is on Parts, and `Garage now` updates per part. Reload mid-flow: the bar and the draft survive. **Back to my run** → S3a with `RE-CHECKED AGAINST …`, then save → verified.
4. Add parts that aren't enough → S3b, with no second prompt.
5. **Save anyway** → the held verified-moment screen.
6. Held run → **Fix my build** → **Re-check this run** → cancel the picker: the held run is still there. Repeat and save: the held run is replaced, and the counter reads 2 of 3. Do a 4th attempt: the cap copy shows, Save is disabled and Save as claim works.
7. Different screenshot on re-check: the mismatch copy shows, and the held run stays.
8. Draft older than 24 h: S4 shows, and `Import again` is reachable with Tab and Enter.
9. Delete on any evidence run asks first. Deleting a claim asks with the short copy.
10. No prompt for a claim, a trap-basis hold, a slow run (R9) or a run that isn't held.
11. Screen reader: S1 is announced once, and S3a/S3b are announced on return.
12. `build_check_shown` fires exactly once per prompt, with the right `action` (including `abandon` on Cancel).
