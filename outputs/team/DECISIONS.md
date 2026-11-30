# Decisions for Darrell

These are calls only you can make: launch date, brand, anything public or paid, and dashboard/account actions. For each one: options, my recommendation, and what it blocks. Reply with the letter. Anything marked "10-min action" is a dashboard click, not a debate.

**Top 3 I need first:** D2 + D3 (what "verified" means, and whether user runs join the board), D4 (names on the board), D1 (launch shape).

## Resolved (Darrell, 2026-11-29: "Accept all four")
- **D1 → A.** Private beta with the drivers on the board plus a handful of 4.0T owners first; public date set after Jun's estimates on P0-02/03/04.
- **D2 → A.** Verified = an unedited Draggy OCR result or a matching datalog that passes the plausibility band. Video links are supporting evidence only. Held runs visible, with a report path (P1-03).
- **D3 → B, with fallback to A.** Verified user runs rank on the same board. If Jun estimates server-side verification at more than 3 engineering days, ship A (pinned, unranked "would place #N") for launch. The fallback is pre-approved.
- **D4 → A, B as default.** Ask the sheet maintainer for permission and attribution (Marcus drafts, Darrell sends), with a "remove my name" route. Any driver not cleared by launch shows as car + tuner, "Driver (unclaimed)".

## Resolved (Darrell, 2026-11-29: "Approve all eight", social plan D-S1 to D-S8 in `growth/social-growth-plan.md` §7)
- **D-S1.** Handle set `theproofbuild` plus fallbacks. Darrell checks availability and registers all seven after D6.
- **D-S2.** Every account is owned by Darrell (domain email or a dedicated Gmail), with authenticator 2FA and Darrell as the only Meta admin.
- **D-S3.** Darrell publishes everything; Dani drafts; Theo checks voice. Community posts go out as Darrell, with disclosure.
- **D-S4 → D5 = A.** No revenue at launch; collabs stay unpaid.
- **D-S5 → D6 = A.** The name is "The Proof", wordmark `the/proof`, domain theproof.build. This unblocks P1-07 and the OG image regen.
- **D-S6.** Darrell keeps a consent log for anyone featured.
- **D-S7.** The receipt card / per-profile share image goes to Priya as a backlog proposal.
- **D-S8.** Build in public: fixed bugs may be mentioned publicly.

## Resolved (Darrell, 2026-11-29)
- **D9 → A** ("Yes, go ahead"). The leaderboard sync is committed as `d88c852` on `data/leaderboard-sync-aug2026` (not pushed). Jun is doing the P0-06 follow-ups.
- **D11 → all five as recommended** ("Approve all five"): (1) ask separately for consent to be featured, as one line in the D4 message, logged as `in_app_featured`; (2) uncleared sheet rows may appear as "Driver (unclaimed)", only to reach the minimum of 3; (3) no shop-owned cars in v1; (4) Darrell is the only curator; (5) the public name is "Featured builds".

## Resolved (Darrell, 2026-11-29: "ship quietly now")
- **D12 → A.** Ship P1-10 (new whp, time ranges and owner-Dragy stock anchors) quietly as "estimate method updated", once Jun's combined pass is done and Sofia's re-test passes. Announce (B) after P1-11 lands. The R9 change (runs held only when too fast on the estimate basis) ships with it.
  - **Sequencing note (Priya, 2026-11-29; spec R19): P1-10 must not reach users before P0-12, the pre-save build check.** The slower, sourced anchors raise the estimate, so the fast-run cut-off (about 0.7 × estimate) holds *more* real fast runs on thin builds. Sofia's case: an S6 with only a G40 entered is held at 4.30 s. Those are the beta drivers. P1-10 can be merged once it passes re-test, but it shouldn't deploy to prod until P0-12 is in the same release. Darrell, say so if you want to override this.
  - **R9 result (Sofia, final re-test at `2709772`):** one run released (the demo S6's 10.41 s, which was held on the slow side at baseline), no real user run newly held, and the board unchanged (Skip is still the only held row).
  - **BUG-033 → Darrell (2026-11-29): "treat unchecked runs as claims".** Any run whose plausibility can't be checked (no stock time and no trap, or anything else that leaves `judgeTime` unable to check it) is a ▲ CLAIM. It is never ✓ verified or proven, never the best run on Garage, Profile or the share card, and never placed. This also covers BUG-007. Recorded as R23 in the WHP spec.
    - **Scope (Darrell, 2026-11-30: "Yes"):** quarter-mile and 0-60 runs, which `judgeTime` doesn't check, are unchecked claims too. Sheet board rows aren't changed yet: their label (▲ CLAIM vs SHEET · UNCHECKED) is still open, with P0-04.
- **D14 item 3 → XR5756** (recorded under D14).
- **D13 → yes** ("add the closed-course line to the run form"). It's committed on `feat/closed-course-line`: "Log runs made at a drag strip, a sanctioned roll-race event or a closed course. Never on public roads." Wording pending counsel review. The same line is now in `bizdev/legal/terms.md` (the short version and §2), with both drafts pending counsel review.

## Resolved (Darrell, 2026-11-30: "Approve V1–V3")
- **V1 → A.** A measured time is a white readout. Yellow is only the ▲ flag colour (held runs, pre-save warnings).
- **V2 → A.** Claims get no colour: grey text (`--text-2`) and a dashed border.
- **V3 → A.** Blue (`--model`) means "computed for your car": est. whp, ranges, gains, planned parts, the YOU row. `whp-and-likely-times.md` rule 6 is amended to match.
- Source: `ux/visual-direction-v4.md` §11. No light theme for launch. Theo fixes the 6 cross-spec conflicts (§10.1). Jun builds it on a branch stacked on `feat/whp-likely-times`. Sofia checks it against §12.

## Resolved (Darrell, 2026-11-30: "Go with S58 second")
- **PX-1 → S58 second.** Platform order after the 4.0T: **BMW S58 → B58 → Audi 2.5T**. Why: the 2.5T needed both §1.1 checks. Marcus passed the parts check (10 of our brands sell 2.5T parts, `bizdev/catalog-25t.md`), but Dani's browser check failed the seed check (the Audizine 60-130 Database's last post was Jan 2023, the starter is unreachable, and the sheet has 1 row; `growth/platform-community-research.md` §6). The unopened "Audizine's Official 60-130 and Standing Mile List" was not checked first; if it turns out to be live, the 2.5T can be re-scored. Platform work still waits on G0/G1 except the research and design Darrell asked for early (Theo's `ux/multi-platform-design.md`, Marcus's catalogs).

## Resolved (Darrell, 2026-11-30: "proceed with the multi platform design")
Theo's recommendations in `ux/multi-platform-design.md` §10 are taken as approved:
- **MP-1 → A.** Board names are `{Make} {engine} board` ("BMW S58 board"); the B58 is "B58 board", with BMW and Toyota named in the picker.
- **MP-2 → A.** The board switcher lives in the header, next to the wordmark, on every tab.
- **MP-3 → A.** Rank numbers under a filter stay the whole-board rank (gaps visible). One run, one rank, everywhere.
- **Start the engineering groundwork before G0**, but invisibly: Jun sizes plan §4.4 (incl. Q9) and moves the 4.0T's constants into a platform registry with no user-visible change (`feat/platform-registry`). No new board goes live before the plan's gates.

## Resolved (Darrell, 2026-11-30: "fix BUG-008", "fix BUG-007 too")
- **BUG-008 → sheet rows are labelled as sheet rows.** No sheet row shows ✓ or green: checked rows read `SHEET`, uncheckable rows `SHEET · UNCHECKED`, held rows `▲ HELD`. The board header no longer claims datalogs, and the board links the source sheet (D4-A attribution). Jun, `feat/visual-v4` @ `4c1eaa2`.
- **BUG-007 → unchecked sheet rows don't rank.** A sheet row with a 60-130 time but nothing to check it against (no trap speed) is shown unranked, "not enough data to check", and ranks close up. This settles the P0-04 ruling for sheet rows (evidence-labels §9.1); user-run rules are unchanged. Jun, `feat/visual-v4` @ `6ccb7fb`. Live board after the fix: 7 ranked, 5 unchecked, 1 held, 4 with no 60-130 time.

Still open: D7, D8, D10, D14 (items 1, 2, 4).

---

## D1. Launch shape and date
**Blocks:** P1-08 launch plan (Dani), outreach timing (Marcus), and how hard we push on P0s.
- **A. Private beta first.** Invite the ~17 drivers already on the board plus a handful of 4.0T owners. Fix what they find, then go public in 4.0T forums/groups.
- **B. Public launch** in 4.0T communities as soon as P0s close.
- **C. Fixed date now**, with scope cut to fit.

**Recommendation: A.** Set the public date only once Jun has estimated P0-02/03/04, which I'll bring you within one session of his. The people on the board are both our best testers and our biggest credibility risk; they should see it before the forums do.

## D2. What counts as "verified" (the public claim)
**Blocks:** P0-04, board copy, Dani's positioning ("your times, verified").
- **A. Evidence + plausibility, automatic.** An unedited Draggy OCR result, or a matching datalog, that passes the plausibility band. A video link is supporting evidence only.
- **B. A + manual review.** Video-only runs and held runs go to you to approve. Needs a moderator queue (L-06) and your time every week.
- **C. Manual review of every run.** This is the most trustworthy option but doesn't scale, and every user waits on you.

**Recommendation: A** for launch, with held runs visible and a report path (P1-03). Revisit B at 30 days if disputes appear. Full rules are in `specs/run-verification-and-board-eligibility.md`.

## D3. Do user-submitted runs join the leaderboard at launch?
**Blocks:** P0-04 scope (the biggest engineering item).
Today the board is only the imported sheet. Users see "would place #N" but are never ranked.
- **A. Curated board only.** The user's best evidence-backed run shows pinned and unranked ("would place #N"). Smallest build.
- **B. Verified user runs rank on the same board** as sheet rows. This needs server-side verification (`api/submit-run.js`, HMAC token, RLS), roughly 3+ engineering days (Jun to confirm).
- **C. Separate "community" board** next to the sheet board.

**Recommendation: B.** "Ranked against cars like yours" is the pitch, and a board nobody can join is a spreadsheet mirror. **Fallback to A** if Jun estimates more than 3 days. I'd like your OK on that fallback now, so we don't stall.

## D4. Real names from the community sheet
**Blocks:** P0-08, any public promotion, P1-03.
The board republishes driver names from the "Audi 4.0T Drag Racing Leaderboard" Google Sheet (`src/App.jsx:136`).
- **A. Ask the sheet maintainer for permission** (Marcus drafts, you send). Attribute the sheet on the board, and offer "remove my name".
- **B. Anonymise:** show car + tuner, with drivers as "unclaimed" until they claim their row.
- **C. Launch without sheet rows.** An empty board on day one.

**Recommendation: A, with B as the default for any driver who hasn't agreed by launch.** These are the first 17 people we want as users, so asking is also our best outreach.

## D5. Monetisation at launch
**Blocks:** L-03 affiliate tagging, the Vercel plan, the disclosure wording in P0-09.
- **A. No revenue at launch.** Keep tracking `affiliate_click` to measure intent.
- **B. Affiliate links on vendor parts from day one.**
- **C. Paid vendor/tuner listings.**

**Recommendation: A.** Any paid placement next to a "verified" board invites "pay to rank" suspicion before we've earned trust. Note: the migration plan flags that **Vercel Hobby is non-commercial**, so B or C also means moving to a paid Vercel plan. Marcus's `bizdev/revenue.md` (P1-09) will recommend the 30-day model.

## D6. The product's name
**Blocks:** P1-07 copy pass, the OG image text, Dani's positioning.
Four names are in use today: "PROOF.BUILD" (title/OG), "the/proof" (wordmark), "Proof.Build" (about copy), and theproof.build (domain).
- **A. "The Proof"**, wordmark `the/proof`, domain theproof.build.
- **B. "PROOF.BUILD"** as the name.
- **C. "theproof.build"** as the name.

**Recommendation: A.** "PROOF.BUILD" reads as the domain we don't own, `proof.build`, which is exactly what caused the original dead share link (runbook §4).

## D7. Finish the cutover now (10-min action)
**Blocks:** P0-05.
DNS is already live: apex returns 200 from Vercel. But `www` and the old `.vercel.app` URL don't redirect yet.
- **A. Do it now:** Vercel → the-proof → Settings → Domains. Set `theproof.build` as primary, then set `www` to redirect to apex (307). Confirm that the Supabase Redirect URLs include `https://theproof.build/**` and the Site URL is `https://theproof.build` (runbook §3, §5). Then do one real magic-link sign-in on theproof.build.
- **B. Wait** until P0s ship.

**Recommendation: A.** It's safe now that DNS resolves, and it stops sessions splitting across hosts in PostHog.

## D8. Cap Anthropic spend (10-min action)
**Blocks:** nothing, but P0-01 shows the OCR endpoint can currently be used as a free Claude proxy on your key.
**Recommendation:** set a monthly spend limit and an alert in the Anthropic console today, before Jun's fix ships. Any small number works for now; this is a backstop, not a budget.

## D9. Approve committing the uncommitted leaderboard sync
**Blocks:** P0-06.
`src/App.jsx` on `leaderboard-sync` has your uncommitted sheet re-sync (+69/−16). It includes a real integrity fix: null 60-130 times are no longer counted as 0.00 s in "your rank".
- **A.** Jun commits it as-is onto a new feature branch, checks whether prod reads the Supabase `leaderboard` table instead of this constant, and writes seed SQL for you if needed.
- **B.** You commit it yourself first.

**Recommendation: A.** Right now it exists only in your working tree.

## D10. Enable Supabase Anonymous Sign-Ins (10-min action, after Jun confirms)
**Blocks:** P0-03, which P0-02 and P0-04 both sit on.
**Recommendation:** enable it when Jun's build is ready for preview. This lets people use the app with no email while every row is still owned by a real `auth.uid()`. Details: `specs/account-identity-and-data-ownership.md`.

## D11. Featured builds: who appears, and under what name
**Blocks:** P1-13 (`specs/featured-builds.md` §4.3, §12). The code can ship dark, so none of this blocks engineering.
Featuring a build promotes a person, which is more than listing them on the board. Answer each with yes or no.
1. **Separate consent to be named on the shelf?** *Rec: yes.* Add one line to the D4 DM and log it as `in_app_featured`.
2. **Feature uncleared sheet rows as "Driver (unclaimed)"?** *Rec: yes, but only to reach the minimum of 3 entries.* In a community of 17 cars, car + tuner can identify the driver.
3. **Exclude shop-owned cars (Level Performance, FE Performance) in v1?** *Rec: yes.* They wait for one fair tuner rule (L-21), which keeps D5-A clean.
4. **You are the only curator, with Dani and Theo proposing?** *Rec: yes.*
5. **Is "Featured builds" the public name?** *Rec: yes.* Theo may offer an alternative.

## D12. Ship the new wheel-hp and time estimates (P1-10)
**Blocks:** merging `feat/whp-likely-times`. QA can continue meanwhile.
The build changes numbers people see. Stock S6/S7 drop 8 whp and the A8 drops 9. A 1,000-crank build gains 20 whp. Every part's whp gain rises about 6%. Estimated 60-130 times become ranges. Most tuned RS estimates get quicker (a 1,000-crank RS7 goes from 5.74 to 4.7–5.1). The S8 anchor fix makes a Stage 1 S8 slower (8.07 → 8.2–9.5). Details are in `specs/whp-and-likely-times-model.md`.
**Updated 2026-11-29 (P1-11):** Marcus found every stock 60-130 was too fast (RS7 8.4 → 8.7; S6/S7 → 11.5; S8 9.0 → 10.5; A8 → 12.4, on the owner-Dragy basis). Jun applies them **on the same branch**, so stock times get slower too, and all ranges widen (σ ≈ 0.10 vs 0.07). The tuned figures above get regenerated by the script. The 2.0T/3.0T models stop showing a time ("No sourced stock time yet").
- **A. Ship quietly,** with "estimate method updated" in the copy and the explainer (P1-14) when it lands.
- **B. Ship and announce it** as a build-in-public post (D-S8): "our estimates were too optimistic; here's the fit".
- **C. Hold it** until P1-11 re-sources the stock anchors, so the numbers only change once.

**Also in this merge (FYI, my call, recorded in the spec as R9):** a run that's *slower* than the estimate for its build is no longer held. It gets a "check your run type and parts" note instead, and only implausibly *fast* runs are held on the estimate. This changes who is held, but only for user runs. No sheet row changes, and Sofia attaches the before/after table. Tell me if you want this to be your call instead.

**Recommendation: still A, and C's goal is now met as well.** P1-11 ships in the same merge, so the numbers change once. Every change moves towards slower and wider, which is the honest direction: the old figures flattered every car. In private beta (D1-A), being quiet is fine. Do B once beta drivers' stock Dragy runs (D14 item 4) confirm the anchors, because a post that has to be corrected later costs more than it earns. Also answer if you can:
- **U1:** do you know where the `MODELS` stock times came from? (RS7 8.4 s)
- **U2:** do you or any board driver have a dyno sheet with a known crank figure? That would pin the "30 hp" fixed loss.

## D13. Say where runs should come from (street-use line)
**Blocks:** L-25 (gap-to-next-place line), any speed challenge, and Dani's social copy. Nothing in v1 code.
The terms draft already discourages public-road runs (`bizdev/legal/terms.md`, "Don't record runs on public roads", flagged for legal review). The run form says nothing.
- **A. Add one line to the run form and the board:** "Log runs from the strip, a roll-race event or a closed course." It matches the terms draft.
- **B. Say nothing in product;** keep it in the terms only.
- **C. Wait for counsel** on the terms wording first.

**Recommendation: A, with the exact wording confirmed by counsel when P0-09 gets its legal review.** A board that ranks speed without saying this invites the worst reading of it. Until this is decided, no copy may reward going faster.

## D14. Facts only you know, and one ask (not choices)
**Blocks:** P0-13 (the activation stat), ring-0 outreach (Dani §1.1), the `xona_5657` label, and P1-11 confidence.
1. **Where did the "63 logged builds" come from?** (`MOD_PATH_TOTAL`, `App.jsx:343`.) If it's sourced, the copy says "{n} of 63 4.0T builds in {source}". If you don't know, P0-13 drops every count derived from it, which is my recommendation by default.
2. **Where did the sheet `.xlsx` come from?** That person is the D4 recipient, and Marcus couldn't find them.
3. **Which turbo is catalog `xona_5657` ("XR5657S")?** No such Xona SKU exists. Marcus thinks it's the **XR5756** (X2C) that Miguel, Trombley and Jones run on the board (or possibly XR5757S). The id stays, so saved builds don't break, and only the label changes. Its wrong "#1 turbo" copy is being fixed now regardless.
   **→ Resolved (Darrell, 2026-11-29): "XR5756".** The label becomes Xona XR5756, and the id stays `xona_5657`. Jun applies this in the P1-10 pass.
4. **The ask:** when you invite the beta drivers, ask anyone with a stock or near-stock S6, S7, S8, A8 or RS6 for one Dragy 60-130, plus a ¼-mile trap if they have one. Each run replaces a low-confidence stock anchor (P1-11) and feeds the trap-band fix (P1-18). It's your message to send, and the team won't contact anyone.

**Not raised as a decision:** queuing D3-B right after launch. You already chose B (D3), with A as a launch fallback, so this is sequencing. It's in the backlog as L-22, the first post-launch item.
