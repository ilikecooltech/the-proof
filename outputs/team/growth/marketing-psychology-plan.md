# Marketing psychology plan: applying the mental models to the 4.0T launch

Owner: Dani (Growth) · Drafted 2026-11-29 · Asked for by Darrell ("use the marketing psychology skill for building the marketing plan") · Status: **PLAN ONLY.** Nothing posted, registered or sent, and nobody contacted.
Reads with: `social-growth-plan.md` (approved, D-S1 to D-S8), `positioning.md`, `funnel.md`, `platform-community-research.md`, `drafts/P1-P3`, `DECISIONS.md` (D1-D6, D9, D11 resolved; **D3 ships fallback A**, so a user's run shows "would place #N (unranked)"), `specs/featured-builds.md`, `specs/whp-and-likely-times-model.md`, `qa/bugs.md`.
Scope: this doc applies the models to the plan we already have. It doesn't replace the social plan, the positioning or the funnel. Product changes are **proposals for Priya** (IDs `GP-1`...`GP-7`, §6). I haven't edited the backlog.

**How to read it:** §1 finds the real bottleneck first (theory of constraints and inversion). §2 goes through the eight target behaviours: for each one, what the owner believes beforehand, the 2-4 models that fit, the specific change, how to apply it honestly and how to test it. §3 is the one-page "model → where it lives" table. §4 is the ethics check. §5 is the top 5 for the first 30 days. The changelog is at the end.

---

## 0. On one screen

- **The bottleneck isn't attention. It's the moment a real run becomes a verified run.** On my read of the code, a big-turbo car that was set up only through vehicle setup is judged against the power from its tune and fuel alone. A real 4.3 s run then looks too fast for that power and is **held**. Today the app re-judges old runs against the current car (BUG-011), but P0-04 freezes a `car_snapshot` at submit, so on the launch build adding the parts afterwards won't fix it. The people this hits hardest are the ~17 board drivers, who are our beta, our credibility and our first share posts. **Fix this before tuning anything else (GP-1).** Sofia should confirm it with a test case. I've reasoned from `lib/integrity.js` and `SETUP_STAGES`, not reproduced it in the UI.
- **The second constraint is the sign-in gate** between "verified" and "shared". D7 (the magic link on theproof.build) is still open and is a 10-minute action for Darrell.
- **The strongest honest models for this audience:** *authority of evidence* (the ✓ label does the arguing so the owner doesn't have to), *unity* (4.0T owners, the people who built the sheet), *peak-end* (the moment a verified run lands), *mimetic desire* (real cars with real times, shown with the correlation caveat) and *the Fogg model* (ask for the share at the peak, when motivation is highest).
- **Models I tested and rejected or limited:** urgency, countdowns and streaks (no real deadline exists, and a "go faster" streak rewards street pulls); referral rewards (the cobra effect on a trust board, already rejected in plan §2c); loss aversion aimed at named drivers ("claim it before someone else does"), which is pressure on people who haven't consented (D4/D11); copy-count social proof ("37 owners copied this") until real counts exist.
- **Three honesty problems already in the product**, flagged in §4: "**{n} out of 10 builds like yours** start here" (`App.jsx:4572`) is computed over all 63 seed builds, not builds like yours, and the source of the 63 isn't documented; "faster than N% of field" is wrong while BUG-023 is open; a hand-typed claim becomes the green "BEST RUN" on the share card (BUG-024).
- **Top 5 for the first 30 days** (§5): GP-1 pre-save build check · D7 + sign-in events · GP-2 the verified-run moment · GP-3 "an old Dragy screenshot counts" · GP-4 claim-your-row prefill for board drivers.

---

## 1. Foundations first: theory of constraints and inversion

### 1.1 Where the constraint is, phase by phase

Theory of constraints, in plain language: a funnel moves only as fast as its narrowest step. Improving any other step just piles people up in front of the narrow one. The plan's own rule says the same thing: "if the funnel leaks below verified, posting more is wasted effort" (social plan §2d).

| Phase | Narrowest step | Evidence | What unblocks it | Owner |
|---|---|---|---|---|
| Today (no public push) | **There's nothing safe to send people to.** The share link 404s (P0-02), and a 0 s time plus any URL verifies and ranks #1 (BUG-001/002). | `qa/bugs.md`, `BACKLOG.md` P0s | The P0s. The plan already gates on them (§2a). No psychology tactic beats a broken link. | Jun |
| Beta: invite → `app_loaded` | **Reaching the board drivers.** The D4 note has no recipient yet. Marcus couldn't find the sheet's maintainer (`bizdev/outreach/d4-sheet-maintainer-permission.md`, "who to send it to"). | Marcus's draft | Darrell names where the `.xlsx` came from. That one fact opens the whole ring-0 path. | Darrell |
| Beta: `run_logged` → `run_verified` | **Real fast runs get held on thin builds** (GP-1), plus OCR accuracy that hasn't been measured (P1-05) and a Dragy import that isn't keyboard-reachable (BUG-013). | `modelTolerance` = max(1.2 s, 30% of the model time) (`lib/integrity.js:46`). Vehicle setup tops out at a custom tune plus fuel (`SETUP_STAGES`, `App.jsx:4249`). From P0-04, the snapshot is frozen at submit (spec edge case 8, the fix for BUG-011). | GP-1, P1-05, P0-10 | Jun, Sofia |
| Beta: `run_verified` → `signed_in` → public | **The magic link has never been tested end to end on theproof.build** (P0-05 AC 3, blocked on D7). Sign-in is required before a profile can go public or a link can be copied (`funnel.md` §1). | `DECISIONS.md` D7 still open | Darrell's D7 action, then the `sign_in_requested` / `signed_in` events | Darrell, Jun |
| Public: share → new owner | **The board doesn't grow from user runs under D3-A.** A user's run doesn't make the board more useful to the next visitor, so the board-level network effect is off. Only the share-link loop runs. | D3 fallback A | Ship D3-B after launch. See §2.6 and decisions. | Priya, Jun |

**What this means for the calendar:** in the first 30 days, my effort goes to the steps from verified to shared, not to more posts. The build-in-public posts (P1-P3) keep going because they cost about 1.5 hrs/week and build familiarity, but they don't carry a signup ask.

### 1.2 Inversion: how would we guarantee this fails?

Inversion means asking "what would make this fail for certain?" and then guarding against each answer. Every row below is already a risk in our own files.

| To fail for certain, we would... | Guard (where it lives) |
|---|---|
| Let one screenshot of a fake "✓ verified" run circulate | BUG-001/002/004 closed before any post that mentions ✓ (P3 gate, plan §2a) |
| Hold a board driver's real 4.3 s run in front of him | **GP-1** (new) |
| Name a driver who never agreed, then tag him | D4/D11 consent log; "Driver (unclaimed)" by default |
| Say "ranked #6" when the product says "would place #6 (unranked)" | Plan §5.3, the P5/P7 wording, and the §4 checklist below |
| Show an invented or stale number ("9 of 10 run port injection", "8 out of 10 builds like yours") | §4 flags. Social uses only recomputed numbers (plan §5.4). |
| Reward speed in a way that encourages public-road pulls | No streaks, countdowns or "beat it this weekend". Gap-to-next-place copy always carries the closed-course line (GP-6, §2.7). |
| Pay or reward people for referrals or tuner placement | Rejected (plan §2c, §3.4; D5 = A) |
| Send traffic to a 404 or a sign-in that lands signed out | P0-02, P0-05/D7 |
| Pad thin numbers ("join hundreds of owners") | Counts come only from PostHog/Supabase. "13 ranked times" stays the honest pitch (positioning objection 9). |

---

## 2. The eight target behaviours

Format for each one: **behaviour** · **what the 4.0T owner believes beforehand** · **where they are** (awareness / consideration / decision) · **what's blocking it now** · then the 2-4 models that fit, each with plain-language psychology, a specific application, honest use and a test. Events come from `funnel.md` unless marked *proposed*.

### 2.1 Follow / notice the account

- **Behaviour:** a 4.0T owner scrolling IG or FB stops on a post and follows, or saves it.
- **Belief beforehand:** "Another car page. It'll be hype or a tuner ad. Dragy already has leaderboards."
- **Stage:** awareness.
- **Blocker now:** there's no account yet (D-S1 registration), nothing to look at, and an expected hype voice.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Pratfall** | Admitting a real, fixed mistake makes a competent team more likeable and more believable. It only works if the competence is visible too. | P2 (build log #1) stays the second post. **Edit:** add the line about the release checks *only if* `qa/integrity-plan.md` R1 passes on publish day, so the admission is paired with proof of the fix. Add BUG-023 (the same bug class) to P2's gates. | Real, fixed bugs only (D-S8). Never stage a mistake for the effect. | IG saves + shares per post on P2 vs P1; DMs asking to join (plan §2d item 4) |
| **Unity** (shared identity) | People trust and help those they see as "one of us" more than people who are merely similar. | Use the scene's own words and its own measure: "Audi 4.0T", "60-130", "DA", "the community sheet". **Edit to P1:** an optional `[IF TRUE]` line saying that Darrell runs a 4.0T himself. I don't know whether he does, so it stays bracketed. | Only identity claims that are true. Never "we're all brothers here" from a brand account. | Follows per 1,000 reach, P1 vs later posts |
| **Mere exposure + rule of 7** | Familiarity breeds trust. Most people act only after several touches. | The cadence is already right: 2 build logs/week for 30 days is about 8-9 touches for a follower, plus Darrell's helpful replies in groups. **Edit to P1:** the CTA names the next post ("First up: a bug we caught in our own board"), so the follow has a reason. Use it only if P2's gates will be met. | Consistency, not volume. No engagement pods or bought followers (plan §5.6). | Repeat-viewer share of reach (IG insights); IG profile visits → bio link clicks (`utm_campaign=bio`) |
| **Authority (of evidence, not people)** | We believe sources that show their working. In this scene, the working is the Dragy screen. | Every post shows a label, a number with units and conditions (plan §1.1 already). P3 is the explainer. | Labels on social match the product exactly (plan §1.2). | P3 saves (it asks to be saved) |

### 2.2 First visit → vehicle saved

- **Behaviour:** on the first visit, the owner picks model, year, stage, fuel and goal, and saves (`vehicle_setup_saved`).
- **Belief beforehand:** "Is this a parts shop? Will it want my email? Is my car even on here?"
- **Stage:** consideration.
- **Blocker now:** setup friction at 375px (P1-04, BUG-017), and the payoff for saving isn't visible until after you save.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Zero-price + activation energy** (Fogg: ability) | "Free, no email" removes the biggest small cost. The fewer steps, the more people start. | The landing promise: "No sign-in to try. You sign in only to go public." True once P0-03 and D10 ship (positioning objection 6). Keep setup to the five existing fields (Hick's law: it's already small; don't add fields). | Don't say "no email" until anonymous sign-in actually works. Say "free" only while D5 = A holds. | `app_loaded` → `vehicle_setup_saved` (target 45%), before vs after D10 |
| **Anchoring** (stock vs likely) | The first number we see sets the scale for the next. "Stock 8.4 → likely 6.9-7.8" makes the plan feel concrete. | After save, show the likely range next to stock (P1-10 ships the range). | **Anchor only on sourced stock times.** P1-11 found the stock RS7 8.4 s looks optimistic (published tests suggest about 9.1-9.6). An anchor that's wrong misleads people even when the maths is right. Use ranges, never a single number, and keep `est.` on them. | `power_goal_set` and `planner_opened` per `vehicle_setup_saved`, before and after P1-10 |
| **Social proof** (needs a fix first, see §4 F1) | We copy what people like us do. | The activation card says "**{n} out of 10 builds like yours** start here" (`App.jsx:4572`). **It isn't filtered to "like yours"**: it's the share of all 63 seed builds (`MOD_PATH_TOTAL`, `App.jsx:343`). Change it to the true denominator, e.g. "48 of 63 logged 4.0T builds run an intake", with a source line (**GP-7**, via P1-07 / L-04). | Ask Darrell where the 63 builds came from (like the whp spec's U1). If it can't be sourced, drop the number and keep the recommendation. | `activation_start` per activation screen shown, before/after the copy change |

### 2.3 First logged run

- **Behaviour:** the owner logs any run (`run_logged`).
- **Belief beforehand:** "I don't have a fresh run. The weather's wrong. I'll do it next time I'm at the strip."
- **Stage:** decision.
- **Blocker now:** the belief that it has to be a *new* run, the file picker can't be reached by keyboard (BUG-013), and the screen doesn't say what counts. `funnel.md` §6 already names the fix: "Prompt 'import an old Draggy screenshot'".

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Fogg model** (motivation × ability × prompt) | People act when motivation, ability and a prompt all show up at the same moment. Motivation here is fine. Ability is the problem: "I don't have a run". | **GP-3:** on the Times empty state and the Garage after setup: "**Got a Dragy screenshot in your camera roll? An old one counts.** Import it as it is. Don't retype it." | It's true: the evidence token is issued when the screenshot is parsed (≤24 h), not when the run happened (P0-04 spec, step 2). The run keeps its real date (BUG-012 fixes the default date). | `vehicle_setup_saved` → `run_logged` (target 50%); *proposed* `draggy_import_started` |
| **Zeigarnik** (open loops) | An unfinished task stays on our mind more than a finished one. | Garage, after setup, one line: "**Your build is on here. Your time isn't yet.** Import a Dragy screenshot ›". Make it dismissible, and let it disappear once a run exists. | No fake progress meters ("Profile 40% complete") that make logging seem required. No email or push reminders (we don't have them, and shouldn't add them for this). | Share of users who saw the line and logged within 14 days vs those who dismissed it |
| **Foot-in-the-door** | A small yes makes the next, bigger yes easier. | Ask for the import first, not the full build. The bigger asks (going public, sharing) come only after a verified run (§2.5). | The small ask has to be useful in itself: the owner sees their run labelled and placed, even if they stop there. | `run_logged` → `profile_public_toggled` share, by whether the first run came from OCR |

### 2.4 First verified run (an unedited Dragy import)

- **Behaviour:** the run saves as `✓ LOG · DRAGY` (`run_verified`), not as a claim and not held.
- **Belief beforehand:** "If I type it in it's the same thing." "My real time will look fake to this thing." "Screenshots get edited anyway, so what's the point?"
- **Stage:** decision.
- **Blocker now:** **GP-1** (a fast run on a thin build is held, and frozen that way), unmeasured OCR (P1-05), the temptation to "tidy" the number, and the fact that "verified" earns only "would place", not a rank, under D3-A.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Theory of constraints → GP-1** | Fix the one step that throws away the most real users. | **GP-1, pre-save build check.** When the consequence block would show `▲ WILL BE HELD` on the *model* basis with the time *faster* than the model, add a variant of row 3 (`ux/evidence-labels.md` §5): "**Your Garage shows {whp} whp, so {t} s looks fast for it.** If your car has more than that (turbo, tune, fuel), add it first. The check uses the build you've entered, and it's saved with the run." Primary button: **Add my parts** (keeps the form draft). Secondary: **Save anyway**, which saves it held. **And a fix path:** a held run can be deleted and the same screenshot imported again after the build is corrected (the `image_sha256` uniqueness rule should apply to live runs only). | This never changes the band or who is held (whp spec: "Changing who is held needs its own item"). It tells the owner, before the snapshot freezes, which input the check is reading. A user could inflate the build to pass. The 30% model tolerance, the trap check and the report path (P1-03) are the guard, as they are today. | `run_held` / (`run_verified` + `run_held`) under 20%. *Proposed* prop on `run_held`: `installed_slots_bucket` (`0`, `1-3`, `4-8`, `9+`). Sofia adds a test: a 1,000 hp car set up as "Custom + E85" logs 4.4 s. |
| **Loss aversion, as plain framing** | People weigh a loss more heavily than an equal gain. "Edit it and it won't place" lands harder than "leave it and it will". | Already specced and honest: `▲ EDITED · WON'T RANK`, with **Restore 5.40** (evidence-labels §5 row 2). P3 shows it. Keep the consequence *before* save. | It's a true consequence, stated once, with a one-tap undo. No red alarms, no "are you sure you want to lose your verification?" loops. | `edited_after_ocr` rate under 15%; `ocr_edit_warning_shown.kept_edit` (*proposed*) |
| **Peak-end** | We remember an experience by its best moment and its ending, not its average. For us, the peak is the second the ✓ appears. | **GP-2, the verified-run moment.** After the server confirms, show one screen, not a toast: the time in white Mono (v4), `✓ LOG · DRAGY`, DA, and "**Would place #6 on the 60-130 board (unranked: user runs don't rank yet)**". One next step (§2.5). For a held run, make the ending fair, not a failure: "**Held, not rejected.** {reason}. Here's how to fix it ›". | Use only the derived placement (`myPlacement`). Leave out "faster than N% of field" until BUG-023 is fixed. No confetti that makes a "would place" feel like a rank. | `run_verified` → `profile_public_toggled (public)` within 1 day, before vs after GP-2 |

### 2.5 Profile public + share

- **Behaviour:** the owner makes the profile public (`profile_public_toggled {public:true}`) and copies the link (`share_link_copied`), or saves a receipt card (P1-12).
- **Belief beforehand:** "I'll look like a show-off." "People will tear my time apart in the comments." "Will my name or plate end up out there?"
- **Stage:** decision.
- **Blocker now:** sign-in (D7 untested), copy that doesn't say what becomes public, and nothing worth posting until the receipt card ships (P1-12). BUG-024 (a claim becomes the green "BEST RUN") makes the current share card unsafe to encourage.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Fogg: prompt at the peak** | Ask when motivation is highest, not three screens later. | On the GP-2 screen, the only primary button is **Make it public and copy my link** (it goes through sign-in if needed). Secondary: **Not now**. Once P1-12 ships: **Save receipt card**. | Public stays **off by default** (default effect). The screen shows exactly what becomes public: display name, car, build, verified runs. It never shows email. Going private is one tap from Profile. | `run_verified` → `share_link_copied` within 1 day; `sign_in_requested {from:"share_gate"}` → `signed_in` completion |
| **Authority of evidence** ("the card does the arguing") | People share more readily when they don't have to defend the claim themselves. The label pre-empts "pics or it didn't happen". | The receipt card (P1-12) carries the label exactly as the board shows it, plus DA and the `/@handle` link. Caption suggestion on the GP-2 screen: "Your link shows the Dragy-verified run, so nobody has to take your word for it." | Held runs and claims can't make a card (P1-12 AC 2). Fix BUG-024 first, so a claim never appears as the green "best run". | `receipt_card_created` per `run_verified` |
| **Endowment / IKEA effect** | We value what we built or own more highly. A build page you assembled is "yours". | The profile header reads "**{name}'s RS7**", not "Profile". The share CTA says "your build" rather than "your account". | Don't use endowment to create switching costs. Data stays the owner's, and the remove/private routes stay obvious (identity spec). | `profile_public_toggled` per `run_verified`, by `installed_slots_bucket` |

### 2.6 A non-owner views a shared link → signs up

- **Behaviour:** someone opens `theproof.build/@handle` (`public_profile_viewed {is_owner:false}`) and then saves their own vehicle (`vehicle_setup_saved`, with `entry = shared_profile`).
- **Belief beforehand:** "His car's way more built than mine." "Is this legit or did he edit it?" "Not my model."
- **Stage:** awareness to consideration, in one screen.
- **Blocker now:** the page is someone else's story, the CTA is generic ("log yours"), and under D3-A the board doesn't grow from user runs, so there's no "join the board" promise to make.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Mimetic desire** | We want what peers want, especially peers we see as close to us. A verified time from someone with the same car makes "what would mine do?" urgent. | Above the fold on the visitor view: the owner's verified time with its chip, then "**Where would yours land?**" | The peer is real and their run is real. Never show a comparison that shames ("you're 1.2 s slower"). The visitor hasn't logged anything. | Loop funnel: `public_profile_viewed (is_owner=false)` → `vehicle_setup_saved` within 1 day |
| **Liking / similarity + activation energy** | "People like me" convert better, and one fewer step matters. | **GP-5:** CTA "**Got a {model} too? See where yours would place ›**". It opens setup with *only the model* preselected (not the owner's build, mirroring featured-builds §6.2: "not prefilled with the featured car"). | Preselect the model, nothing else. No copying of another person's build from their share page in v1. | A/B or before/after: generic CTA vs the model CTA, on the Loop funnel |
| **Contrast** | Things are judged against what's beside them. A ✓ LOG next to a CLAIM explains itself. | If the owner's page also shows claims, keep them visibly different (evidence-labels §2). The contrast is the credibility. | Never hide the owner's claims to make the page look cleaner. Their own labelled claims are honest. | `report_time_opened` from visitor views stays near zero |
| **Network effects** (structural, not copy) | A board becomes more valuable with each entry. Under D3-A, user runs don't enter the board, so this effect is off. | Not a copy fix. **Decision for Darrell/Priya:** after launch, put D3-B (server verification, user runs rank) next in line after the P1s. It's the missing piece of the flywheel. | Never imply the board grows from user runs while it doesn't ("join 40 owners on the board"). | Post D3-B: verified user rows on the board per week |

### 2.7 A second, faster run

- **Behaviour:** the owner returns and logs another verified run within 28 days, ideally faster (plan §6: 25% at day 60).
- **Belief beforehand:** "I logged it. Done." "Season's over." "Next time I'm at an event."
- **Stage:** retention.
- **Blocker now:** no reason to come back, the season, and the real risk that any "go faster" mechanic encourages pulls on public roads.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Goal-gradient** | The closer we are to a goal, the harder we push. A visible gap ("0.14 s to the next place") feels reachable. | **GP-6:** on Times, under the pinned "you" row: "**0.14 s from would place #5.**" Always followed by: "**Log runs from the strip, a roll-race event or a closed course.**" (the terms draft, §1, lines 18-19). Optionally the power bar: "Your verified run sits inside / outside the likely range for your build" (P1-10). | **Gated** on the street-use stance (positioning §5, still a decision) and on BUG-003 (one rank formula), so the gap is real. No countdowns, streaks, "this weekend" or leaderboards of improvement. | Weekly cohort: % logging a 2nd verified run within 28 days; `projection_compared.in_range` |
| **Commitment and consistency** | Once we've stated a goal, we tend to act in line with it. | Setup already asks for a power goal (`power_goal_set`). Show it back honestly: "Goal: 800 whp. Your build: 690 whp est. Likely at goal: 4.7-5.1 s." That points to parts, not to driving faster. | The goal is the owner's own, editable, and never framed as a failure. | `planner_opened` / `featured_build_copied` among users with a goal |
| **Cobra effect** (the guard) | Rewarding a number makes people chase the number, sometimes the wrong way. | Rewarding "faster" could push people to edit times (they become claims, which is safe) or to run on the street (unsafe). So we reward *verified* runs, not *faster* runs. No badges for improvement, and the north star counts people, not runs (social plan §6 edit). | That's the honest use. | Edit-after-OCR rate and duplicate-screenshot rejections don't rise after GP-6 |

### 2.8 Copying a featured build

- **Behaviour:** a visitor or owner opens a featured build and taps **Copy to my plan** (`featured_build_copied`).
- **Belief beforehand:** "That's a $25k build, not mine." "Is this a tuner ad?" "Do those parts actually make it fast?"
- **Stage:** consideration (planning).
- **Blocker now:** P1-13 isn't built, its gates (P0-02/04/08) aren't met, and sheet builds only partly map to the catalog.

| Model | The psychology, plainly | Application | Honest use | Test |
|---|---|---|---|---|
| **Mimetic desire + social proof** | A real car with a real time is a stronger reason than any spec sheet. | Already in the spec: real cars, each time with its own chip, same model first (featured §4.4), at least one stock-turbo or Stage 1-2 build. Shelf sub-line: "Picked for how complete the build is. Each time keeps its own label." | **Survivorship bias:** the fast builds are the ones that survived, not proof that their parts caused the time. Add one line to the detail view: "**What this car runs, not a guarantee for yours. Your likely range is below.**" (it fits the existing "their time vs your likely range" split). No copy counts in v1. | `featured_build_copied` / `featured_build_viewed` ≥ 20% (spec §11) |
| **Paradox of choice / Hick's law** | 18 part slots with several variants each is a lot of decisions. A finished build is one decision. | "Copy to my plan" is the shortcut. It writes only to the wishlist, with a preview and Undo (spec §6.2). | The preview shows what's skipped and what isn't in our catalog. Nothing is hidden to make the copy look complete. | Activation lift: copied → `run_logged` within 14 days vs not |
| **IKEA effect** | We value plans we've shaped ourselves. A copied plan becomes "mine" once it's edited. | After copying, the Planner opens on *your* likely range with the copied build, labelled `Likely on your {model}` (spec §6.2). Invite edits: "Swap anything that's not your style." | Their time and your estimate stay visibly different (spec AC). | Share of copies followed by a `mod_installed` or a plan edit within 7 days |

### 2.9 The D4 / founding-driver outreach (a behaviour inside ring 0)

This isn't a funnel step, but it's where pressure tactics would do the most harm, because these 17 people are named on the product.

- **Belief beforehand:** "Who is this guy, and why is my name on his site?"
- **Models that fit:** **reciprocity** (we give first: credit, a link back, corrections passed to the maintainer, a removal route; Marcus's draft already does this) and **unity** ("the people who built this board").
- **Models deliberately not used:** loss aversion ("your row will be removed unless...", "claim it before someone else does"), scarcity or deadlines, and any follow-up beyond Marcus's single follow-up.
- **Pattern for the founding-driver invite** (for Marcus to draft from; Darrell sends after D4):
  > "Your [TIME] on the community sheet is on our 60-130 board as **Driver (unclaimed)**, car and tuner only. You can claim it to add your name and your current build, update it with a new Dragy run, or have it removed. All three take a minute, and none is the 'right' answer. [D11: and, separately, whether you're OK being named on the Featured builds shelf: yes / no.]"
  - The three options carry equal weight. "Remove" isn't buried.
  - **GP-4 (claim-your-row prefill):** once Darrell confirms a "This is me" claim (P1-03), offer the sheet row's mapped parts as the driver's starting build, with the featured-builds preview ("These are the parts the sheet lists for your car. Untick anything that's changed."). This removes the biggest piece of work for exactly the people GP-1 is about.
- **Test:** counts, not rates (ring 0 is 17 people): invites sent → `app_loaded` (`utm_content=board_driver`) → claims → verified runs. Any `remove_name_opened` from this group is read by Darrell the same day.

---

## 3. Model → where it lives (one page)

`—` means it's deliberately not used there. **Bold** means it's live in the first 30 days.

| Model | Social | Onboarding (setup, Garage) | Run form | Share card / verified moment | Featured shelf | D4 outreach message |
|---|---|---|---|---|---|---|
| Unity | **P1 voice: 4.0T words, the sheet as "ours"** | "Built for the Audi 4.0T" | — | — | Sheet drivers first, credited with consent | **"The people who built this board"** |
| Authority (of evidence) | **P3: labels, units, DA** | — | **The chip it will get, before save** | **Label exactly as the board; the card does the arguing** | Each time keeps its own chip; FEATURED is never ✓ | Sheet times labelled SHEET, never "verified" |
| Pratfall | **P2 build log (fixed bugs only)** | — | — | — | — | Admit what's not ready ("rows unclaimed until you say") |
| Mere exposure / rule of 7 | **2 build logs/week, same templates** | — | — | — | — | — (one message, one follow-up) |
| Zero-price / activation energy | Bio: "Log your Dragy run" | **No sign-in to try (after D10)**; five fields only | **"An old screenshot counts" (GP-3)** | — | Copy without sign-in (spec §6.2) | GP-4 prefill from the row |
| Anchoring | — | Stock → likely range (after P1-11 sourcing) | — | Later, option: sourced stock time beside theirs | Their time vs your likely range | — |
| Social proof | "13 ranked times", honestly small | **Fix "{n} of 10 builds like yours" (GP-7)** | — | — | Real builds, no copy counts | — |
| Mimetic desire | P7 Receipts (consented) | — | — | **Visitor view: "Where would yours land?"** | **Same-model builds first** | — |
| Zeigarnik | P1 CTA names the next post | **"Your time isn't on it yet" (GP-3)** | — | — | Planner empty: "Start from a featured build" | — |
| Foot-in-the-door | Follow, then DM for the beta | Setup first, build later | **Import first, build later** | Public only after a verified run | Copy goes to the plan, not installed | Claim the row, then log a run |
| Loss aversion (framing only) | P3: "Edit it: back to claim" | — | **`▲ EDITED · WON'T RANK` + Restore** | — | — | **— (not used)** |
| Peak-end | P5 / P7 show the moment | — | — | **GP-2 verified moment; "Held, not rejected" ending** | — | — |
| Fogg prompt at peak | — | — | — | **"Make it public and copy my link"** | Copy link on user builds | — |
| Endowment / IKEA | — | Your car, your goal | **GP-1: the check uses your build** | "{name}'s RS7" | "Swap anything" after copy | GP-4: your row becomes your build |
| Goal-gradient | — | Power bar to your goal | — | GP-6 gap line (gated, with the closed-course line) | — | — |
| Commitment & consistency | — | Power goal at setup | — | Goal shown back on Times | — | — |
| Reciprocity | Useful replies with board data, no links (plan §3.5) | — | — | — | — | **Credit, link back, corrections to the maintainer** |
| Paradox of choice / Hick | — | Five setup fields | One primary action per state | One primary button | **One-tap copy** | Three equal options |
| Scarcity (real only) | P8: "few entries in your class", counted on the day | — | — | — | — | — (none) |
| Contrast | P3 claim vs log | — | Claim vs ✓ consequence | Visitor sees ✓ vs ▲ | SHEET vs ✓ LOG | — |
| Survivorship-bias guard | **P4 "Correlation, not a shopping list"** | — | — | — | **"Not a guarantee for yours"** | — |
| Cobra-effect guard | No referral rewards, no speed challenges until the street stance is set | — | Reward verified, not faster | No "improved by" badges | No copy counts | No incentives to claim |

---

## 4. Ethics check

**The test applied to every tactic:** (1) Is it true: real scarcity, real social proof, real counts from PostHog or Supabase? (2) Does it leave the owner better off? (3) Would it still work if the owner understood exactly how it works? A tactic that fails any of the three is out.

### 4.1 Problems already in the product or the plan (flagged plainly)

| # | What | Where | Why it fails the test | Honest alternative | Who |
|---|---|---|---|---|---|
| F1 | "**{n} out of 10 builds like yours** start here" | `App.jsx:4572`, from `RECOMMENDED_BY_SLOT` (`371`) over `MOD_PATH_TOTAL = 63` (`343`) | Not filtered to "like yours": it's every seed build. And the source of the 63 builds isn't documented anywhere in the repo or `outputs/` that I found. Fails test 1. | "48 of 63 logged 4.0T builds run an intake" + a source line. If the 63 can't be sourced, drop the number and keep the pick (**GP-7**). | Theo (P1-07), Priya (L-04), Darrell (source) |
| F2 | "The path is settled; you are not experimenting." | `App.jsx:4573-4574` | Certainty this data can't give (correlation, a seed list). Mild, but it's the survivorship trap in one sentence. | "This is where most logged builds started." | Theo |
| F3 | "Faster than N% of field" | BUG-023 | Wrong while null rows count as 0. A false social comparison at the peak moment. | Keep it off GP-2 until BUG-023 is closed. | Jun |
| F4 | A claim becomes the green "BEST RUN" on the share card | BUG-024 | Implies "verified" beyond D2. | Public "best" uses verified, plausible runs only. A claim, if shown, is labelled ▲ and never green. | Jun |
| F5 | Held run shows "#1 RANK" on Profile | BUG-003 | Implies "ranked" beyond D3. | One derived placement everywhere (`myPlacement`). | Jun |
| F6 | Primary KPI "verified runs per week" | social plan §6 | A run count can be inflated by one person re-submitting (BUG-010). It's a mild cobra risk for us as the team, not for users. | **Owners with a new verified run this week** as the north star; runs as a secondary count. (Edited in the plan.) | Dani |

### 4.2 Tactics considered and rejected (with the honest version)

| Tempting tactic | Why it's out | Honest version |
|---|---|---|
| "Only 3 founding-driver spots left" | Fake scarcity. The 17 are fixed by the sheet, not by us. | "Founding driver" is an opt-in credit for the people already on the sheet, offered once, with no deadline. |
| "Claim your row before someone else does" / "unclaimed rows will be removed" | False, and pressure on people who haven't consented (D4/D11) | Three equal options: claim, update, remove (§2.9). |
| "X owners joined this week" before we can count it | Invented social proof | Show counts only from PostHog/Supabase, and only once they're not trivially small. Until then, say "early" (P10 already does). |
| "Ranked #6" on social or the share card | Beyond D3-A | "Would place #6 (unranked)" (evidence-labels §6). |
| Weekend speed challenges, streaks, "beat your time" countdowns | Encourages public-road pulls; cobra effect | Challenges only at day 61+, tied to sanctioned events, after the street-use stance is set (plan §3.6). |
| Referral rewards or a "top referrer" board | Cobra effect on a trust board (plan §2c) | "Send this to the guy who says he runs 4.8s." The proof is the incentive. |
| Public by default after a verified run | The default effect used against the owner's interest | Off by default; one clear button at the peak (§2.5). |
| Copy counts on featured builds ("37 copied this") | Not real yet; social proof by inflation | No counts in v1. |
| Confetti or "NEW RECORD!" on a "would place" | Makes an unranked run feel ranked | A calm, specific peak: time, label, "would place #N (unranked)". |
| Featuring a named driver to prompt him to join | Pressure on a named person without consent (D11 Q1) | Featured only with `in_app_featured` consent, or as "Driver (unclaimed)" only to reach the minimum of 3. |

### 4.3 Standing rules (added to social plan §5 as guardrail 8)
1. Every number on social or in the product comes from the board, PostHog or Supabase, recomputed on the day.
2. "Verified" means D2. "Ranked" means D3-B shipped. Everything else is "would place (unranked)", "sheet" or "claim".
3. No tactic aimed at a named person without their consent.
4. Nothing rewards speed itself. We reward evidence.
5. Survivorship caveat on every "what the fast ones run" piece.
6. Defaults protect the owner: private by default, no email to try, easy to remove.

---

## 5. Top 5 changes for the first 30 days (private beta)

Effort figures are my estimates for Jun/Theo to confirm. "Moves" is the `funnel.md` step that the change should improve.

| # | Change | Effort (est.) | Moves | Why it's in the top 5 | ID |
|---|---|---|---|---|---|
| 1 | **Pre-save build check for fast runs, plus a fix path for held runs.** Row-3 variant copy, an "Add my parts" button that keeps the draft, and re-importing the same screenshot after deleting a held run. | Theo 1 h copy · Jun about 0.5 day · Sofia one test case | Step 2 → 3 (`run_logged` → `run_verified`); `run_held` rate | It's the constraint (§1.1). It protects ring 0's first impression. | **GP-1** (joins P0-04) |
| 2 | **Test the magic link on theproof.build (D7), and ship `sign_in_requested` / `signed_in`.** | Darrell 10 min · Jun about 1-2 h for the events (part of P1-02) | Step 3 → 4 → 5 (verified → signed in → public) | Sign-in is a hard gate in front of sharing. If it lands signed out, nothing after it works. | D7, P0-05, P1-02 |
| 3 | **The verified-run moment:** one screen with time, label, DA and "would place #N (unranked)", and one primary button "Make it public and copy my link". A "Held, not rejected" ending for held runs. | Theo 0.5 day · Jun about 0.5-1 day | Step 3 → 5 → 6 (verified → public → `share_link_copied`) | Peak-end plus a prompt at the peak. The receipt card (P1-12) bolts on later. | **GP-2** (after P0-02/04) |
| 4 | **"An old Dragy screenshot counts"** on the Times empty state, plus the dismissible "Your time isn't on it yet" Garage line. Depends on BUG-013 (keyboard import). | Theo 1 h · Jun about 2-3 h | Step 1 → 2 (`vehicle_setup_saved` → `run_logged`) | `funnel.md` §6 already names this as the fix for the 50% step. It's cheap. | **GP-3** (with P0-10) |
| 5 | **Claim-your-row prefill** for board drivers: after Darrell confirms a claim, offer the row's mapped parts as the starting build, with a preview and Undo. | Jun about 0.5-1 day (reuses the featured-builds mapper, §6.2) | Ring 0: invite → `vehicle_setup_saved` → `run_verified` | It removes the biggest piece of work for the 17 people who matter most, and it feeds GP-1. | **GP-4** (after P1-03, P1-13 mapper) |

**Also do in the first 30 days, though not in the top 5 because it isn't a funnel lever:** GP-7 (fix "{n} of 10 builds like yours"). It's an honesty item, takes about an hour of copy, and needs Darrell's answer on the source.

**Not in the first 30 days:** GP-5 (visitor CTA) comes with the public launch, after P0-02. GP-6 (gap to next place) waits for the street-use stance and BUG-003. D3-B comes after launch.

---

## 6. Proposals for Priya (new IDs; I haven't edited the backlog)

| ID | Proposal | Suggested priority | Depends on | Acceptance idea | Event / metric |
|---|---|---|---|---|---|
| **GP-1** | Pre-save build check for a fast run on the model basis (variant of evidence-labels §5 row 3), "Add my parts" keeps the draft, and a held run can be deleted and re-imported once the build is fixed | **P0-04 scope** (it's about the board's fairness to real runs) | P0-04, P1-10 | A 1,000 hp car set up as "Custom + E85" logging 4.4 s sees the build prompt before save. After adding a turbo, the same screenshot saves verified. The band and `judgeTime` don't change. | `run_held {installed_slots_bucket}` (*proposed prop*) |
| **GP-2** | The verified-run moment (screen, not toast) with a single primary next step; "Held, not rejected" ending | P1, launch week | P0-02, P0-04, P0-03 | Shows derived placement only, never `r.rank`. Public stays off until the button is pressed. Works at 375px; focus moves to the screen heading. | *proposed* `verified_moment_shown`, `verified_moment_action {action: public_copy \| receipt \| not_now}` |
| **GP-3** | "An old Dragy screenshot counts" empty-state copy, plus the dismissible Garage open loop | P1 | P0-10 (BUG-013) | The line disappears after the first run and stays dismissed once dismissed. | *proposed* `draggy_import_started {from}` (already in `funnel.md` §3c) |
| **GP-4** | Claim-your-row prefill from the sheet row's mapped parts (preview + Undo), after a confirmed claim | P1 | P1-03, P0-08, P1-13 mapper | Only after Darrell confirms the claim. Writes to installed only after the driver confirms each group. Unmapped parts are listed, never guessed. | *proposed* `row_claim_prefilled {parts_added, parts_unmapped}` |
| **GP-5** | Visitor-view CTA "Got a {model} too? See where yours would place" → setup with the model preselected | P1, with P0-02 | P0-02 | Only the model is preselected. No copying of the owner's build. | Loop funnel (`funnel.md` §7) |
| **GP-6** | "0.14 s from would place #N" line on Times, always with the closed-course line | P2 | The street-use decision; BUG-003 | Gap computed from `myPlacement`. Hidden when the user is #1 or held. Never shows a countdown or streak. | 2nd verified run within 28 days |
| **GP-7** | Honest social-proof copy on the activation card ("48 of 63 logged 4.0T builds...") + source line, or drop the number | P1-07 copy pass / L-04 | Darrell: source of the 63 | No "builds like yours" unless the count is actually filtered by model and stage. | `activation_start` per activation view |

---

## 7. Decisions and answers needed from Darrell

1. **Where did the sheet `.xlsx` come from?** That's the D4 recipient, and the ring-0 path waits on it (§1.1).
2. **D7** (10 min): finish the cutover and do one real magic-link sign-in on theproof.build.
3. **Street-use stance** (positioning §5, still open): add "Log runs from the strip, a roll-race event or a closed course" to the run form. The terms draft already says it (`bizdev/legal/terms.md` lines 18-19). I recommend yes. GP-6 and any challenge wait on it.
4. **The 63 "logged builds"** behind the activation card (`App.jsx:343`): where are they from? If you don't know, GP-7 drops the number.
5. **Do you drive a 4.0T?** If yes, P1 carries one optional line saying so (unity/similarity). If no, it stays out.
6. **D3-B after launch:** OK to ask Priya to queue server-side verification right after the P1s, since it's what switches the board-level network effect back on?

---

## Changelog (edits made in this session, `growth/` only)

| File | Section | Edit | Why (model) |
|---|---|---|---|
| `growth/marketing-psychology-plan.md` | new | This document | Darrell's ask |
| `growth/social-growth-plan.md` | Header "Reads with" | Added this doc | Cross-reference |
| `growth/social-growth-plan.md` | §2a "must be true" table | New row: a real fast run on a thin build isn't held without a pre-save prompt and a fix path (P0-04 + GP-1) | Theory of constraints |
| `growth/social-growth-plan.md` | §2c loops table | "Would place #N" row: gap line only with the closed-course line, gated (GP-6). New row: the verified-run moment (GP-2) | Goal-gradient with a cobra guard; peak-end + Fogg |
| `growth/social-growth-plan.md` | §2d weekly review | Item 1 adds `run_held` rate by `installed_slots_bucket` | Watch the constraint |
| `growth/social-growth-plan.md` | §5 guardrails | New guardrail 8: psychology tactics must be true, leave the owner better off, and work if understood; the specific bans | Ethics check |
| `growth/social-growth-plan.md` | §6 metrics | Primary KPI changed from "verified runs per week" to "owners with a new verified run this week" (runs kept as secondary) | North star / cobra effect |
| `growth/drafts/P1-manifesto.md` | Caption, FB, X, slide 2 | "Plausibility check" glossed in plain words ("the time has to make sense for the car's build") | Curse of knowledge |
| `growth/drafts/P1-manifesto.md` | CTA | Optional open-loop CTA naming the next post, used only if P2's gates will be met | Zeigarnik / mere exposure |
| `growth/drafts/P1-manifesto.md` | FB post | Optional `[IF TRUE]` line that Darrell runs a 4.0T | Unity / similarity |
| `growth/drafts/P1-manifesto.md` | New "Psychology notes" | Why the copy reads the way it does | Changelog trace |
| `growth/drafts/P2-build-log-1-null-is-not-zero.md` | Gate box | D9 is resolved (`d88c852` on `data/leaderboard-sync-aug2026`, not pushed); the gate is still "live on prod" | Accuracy |
| `growth/drafts/P2-build-log-1-null-is-not-zero.md` | Gates | Added BUG-023 (the same bug class, in "faster than N% of field") | Pratfall only works if the fix is real everywhere |
| `growth/drafts/P2-build-log-1-null-is-not-zero.md` | Caption, FB | Optional competence line ("We've added it to the checks we run before every release"), only if `qa/integrity-plan.md` R1 all PASS on publish day | Pratfall needs visible competence |
| `growth/drafts/P3-claim-vs-log.md` | Caption, FB, X | "Plausibility check" glossed; new tip line "Enter your mods before you import: the check compares your time with what your build should run" | Curse of knowledge; GP-1 constraint |
| `growth/drafts/P3-claim-vs-log.md` | New "Psychology notes" | Loss framing (true consequence, one-tap restore), authority of evidence, save-CTA as reciprocity | Changelog trace |

---

## Status (2026-11-29)
- **Done:** marketing psychology plan (constraint + inversion, 8 behaviours, model map, ethics check, top 5, GP-1 to GP-7); targeted edits to the social plan and P1-P3, all listed above.
- **In progress:** nothing mid-edit. The GP proposals wait for Priya; GP-1's held-run risk waits for Sofia's test case.
- **Blocked:** ring-0 invites (D4 recipient unknown); every share-side tactic (P0-02, P0-04, D7); GP-6 (street-use stance, BUG-003).
- **Decisions needed from Darrell:** the sheet's source · D7 · street-use line · the source of the 63 builds · whether you drive a 4.0T · D3-B next after launch.
- **Next:** hand GP-1 to GP-7 to Priya and the GP-1 test case to Sofia; Theo checks the edited P1-P3 copy; after D7, I verify the sign-in events against `funnel.md` §3a.
