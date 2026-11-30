# The updated UX: psychology → screen map (one page)

Owner: Theo · 2026-11-29 · For Darrell. This is the index to "the UX updated with the marketing-psychology work".
Built from Dani's `growth/marketing-psychology-plan.md` (§2 models, §3 "model → where it lives", §4 ethics check) and Priya's triage (BACKLOG P0-12 to P0-14, P1-15 to P1-17, L-23 to L-25). Nothing here is built yet. Every row is a spec Jun can build from, or a reserved slot.

**The test applied to every row (Dani §4):** it's true, it leaves the owner better off, and it still works if the owner knows exactly how it works. **Vocabulary is fixed:** "verified" = D2, "ranked" only once D3-B ships, and everything else is "would place #N (unranked)", "sheet", "held" or "claim".

| # | Surface | Model applied | Honest-use guard | Backlog | Spec | Metric |
|---|---|---|---|---|---|---|
| 1 | **Run form: fast run on a thin build** | Theory of constraints; endowment ("the check uses the build you've entered") | Never changes the band or who is held. Inflation is an accepted risk, watched (>300 crank jumps). | **P0-12** | `ux/pre-save-build-check.md` §1-3 | `run_held/(verified+held)` < 20% |
| 2 | **Held run: fix path + 3-submission cap** | A fair ending (peak-end applied to the bad case) | The held run isn't removed until the new one saves. The cap is a real count, shown before submit. | **P0-12** | `ux/pre-save-build-check.md` §4 | `held_run_recheck {result}` |
| 3 | **Verified-run moment** (new screen) | **Peak-end**; Fogg prompt at the peak; authority of evidence | Derived "would place #N (unranked)" only. No percentile, confetti or "record". Public is off until pressed, with what goes public listed above the button. | **P1-15** | `ux/verified-moment.md` | `run_verified → share_link_copied` (1 day); **guard:** < 15% go private again within 7 days |
| 4 | **Held moment: "Held, not rejected"** | Peak-end (the ending) | No red and no share ask. The reason quotes the displayed range (R12). | P1-15 · P0-12 | `ux/verified-moment.md` §3.5 | `verified_moment_action {fix_build}` → verified |
| 5 | **Times empty state** | Fogg (ability): "an old one counts" | True: the token is issued at parse time and the run keeps its date. No reminders. | **P1-16** | `ux/old-screenshot-counts.md` §1.1 | `vehicle_setup_saved → run_logged` 50% |
| 6 | **Garage after setup, no runs** | Zeigarnik (an open loop) | One dismissible line that stays dismissed. No progress meter. | **P1-16** | `ux/old-screenshot-counts.md` §1.2 | same, plus `run_age_bucket` |
| 7 | **Run form: old screenshot read** | Consequence before submit | Says it's checked against today's build. | P1-16 | `ux/old-screenshot-counts.md` §1.3 | `edited_after_ocr` doesn't rise |
| 8 | **Activation card + "path" heading** | Social proof, **only if sourced**; otherwise an editorial "Our pick" | No count without a source line. No "builds like yours" and no "solved / settled". | **P0-13** | `ux/honest-stats-copy.md` §1-2 | `activation_start` per activation view |
| 9 | **Parts list, part sheet, Garage build map** | Same | 7 sites, not 5: two more found (`App.jsx:7383`, `4609`) | **P0-13** | `ux/honest-stats-copy.md` §1-2 | `mod_installed` on the pick, before vs after |
| 10 | **Times hero: percentile + field bands** | Social comparison (guarded) | Hidden until BUG-023 passes. When it returns: a count over ranked rows only. | **P0-14** | `ux/honest-stats-copy.md` §3 | regression test in `qa/integrity-plan.md` |
| 11 | **"Best" on Times, Profile, share card, public sheet** | Authority of evidence ("the card does the arguing") | Verified only, otherwise "No verified run yet". A claim is never green and never headlines. | **P0-14** | `ux/honest-stats-copy.md` §4-5 | `share_link_copied {has_ranked_run}` |
| 12 | **Garage, Parts, Planner estimates** | Anchoring, **on sourced anchors only** | Ranges, `est`, no "likely" (R8). About half of runs land inside. | P1-10 · P1-11 · P1-14 | `ux/whp-and-likely-times.md` (updated) | `projection_compared.in_range` 40-60% |
| 13 | **Featured shelf + detail** | Mimetic desire; Hick's law (one-tap copy) | Survivorship line: **"What this car runs, not a guarantee for yours. Your estimate is below."** No copy counts. FEATURED is never ✓. | P1-13 | `specs/featured-builds.md` (+ this line) | copied/viewed ≥ 20% |
| 14 | **Claim-your-row prefill** | Unity; endowment; activation energy | Only after Darrell confirms the claim. Each group is confirmed before writing, and nothing is guessed. Remove has equal weight. | **P1-17** | `ux/old-screenshot-counts.md` Part 2 | `row_claim_prefilled`; ring-0 counts |
| 15 | **Vehicle setup** | Hick's law: keep five fields | Built cars go to Parts (row 1), not more setup options | **L-23** | — (revisit if `build_check_shown.action=abandon` > 30%) | `app_loaded → vehicle_setup_saved` 45% |
| 16 | **Visitor view CTA** (`/@handle`) | Mimetic desire; liking/similarity | Reserved copy: **"Got a {model} too? See where yours would place ›"**. Only the model is preselected. Never "you're 1.2s slower". | **L-24** | — (public phase) | Loop funnel (`funnel.md` §7) |
| 17 | **Gap to next place** (Times) | Goal-gradient | **Gated on D13 + BUG-003.** Reserved copy: **"0.14s from would place #5."** + the D13 line, always. No streaks or countdowns. | **L-25** | — (Later) | 2nd verified run within 28 days |

**Deliberately not used anywhere (Dani §4.2):** urgency, countdowns, streaks, "this weekend" · referral rewards · copy counts or "X owners joined" before real counts exist · public by default · confetti on "would place" · fake scarcity ("founding spots left") · loss aversion aimed at named drivers ("claim it before someone else does").

**The D13 slot** (`runs.where_line`). **Update: D13 is resolved = yes (Darrell, 2026-11-29).** The line is committed on `feat/closed-course-line` (`e2eeaa6`) at the top of the run form: **"Log runs made at a drag strip, a sanctioned roll-race event or a closed course. Never on public roads."** (counsel to confirm). It's also in `bizdev/legal/terms.md`. It still needs to go on the other slot surfaces: the board header, the Times empty state, the verified-moment screen and the L-25 gap line. **Surface default:** `60450df` relabels the stored `"Street"` as **"Unprepped surface"** everywhere it's shown (the stored value is unchanged). My stronger recommendation, no default and a required pick, is still open as a follow-up.

**Found while specifying (not yet in anyone's AC):**
1. Run saves fail silently (`App.jsx:5731`, `console.warn` only). Fixed by `verified-moment.md` §3.7.
2. Delete Run has no confirm, and it now costs a submission (`pre-save-build-check.md` §4.3).
3. Garage held CTA "Attach datalog to verify" is wrong for a model-basis hold (`pre-save-build-check.md` §4.1).
4. `FieldBands` has the same null-as-0 bug as the percentile. **Priya:** add it to P0-14.
5. Profile switch "Rank my proven runs" uses a retired word and promises a rank D3-A doesn't give (`honest-stats-copy.md` §4).
6. `specs/featured-builds.md` §6.2 says `Likely on your {model}`. Under R8 it becomes `Est. on your {model}`. **Priya:** amend it.
7. `share-and-public-profile.md`: "No verified runs yet" → "No verified run yet" (edited, to match P0-14).

## Visual direction v4 (2026-11-30, approved, not built yet)

| What | File | Status |
|---|---|---|
| The visual direction ("colour as evidence"): audit, tokens with hex and computed contrast, type, spacing, motion, icons, component styling for chips, ranges, the progression bar, cards and buttons | `ux/visual-direction-v4.md` | **Approved** (Darrell, 2026-11-30: V1-V3 = A, `DECISIONS.md`). Ready for build; migration map in §3.4 |
| Mockups: rows 1, 3, 4, 6, 8, 11, 12, 13 of the table above, plus the public profile and receipt card, at 375px with a token legend | `ux/mockups/psych-ux-v4.html` | Static, self-contained, dark |

One-line summary: each colour gets one job. White is the readout, green is ✓ verified only, yellow is a ▲ flag (held and pre-save warnings), blue is "computed for your car" (estimates, whp, the YOU row), orange is what you can press, and claims get no colour (dashed and grey). It's an evolution: same surfaces, fonts, wordmark, orange and green. V1-V3 were approved as recommended (A) on 2026-11-30. The 6 cross-spec conflicts in §10.1 were applied to the source specs the same day (see §10.1 for the one still open).

**Decisions that change this UX (Darrell):** ~~V1-V3~~ (resolved 2026-11-30: all A) · **D14 item 1** (where the 63 builds came from: it picks Outcome A or B in row 8-9) · ~~D13~~ (resolved: the line is in; row 17 is still gated on BUG-003) · **D7** (magic link on theproof.build: row 3's signed-out path depends on it).
