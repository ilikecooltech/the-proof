# Social branding + growth plan (for Darrell's approval)

Owner: Dani (Growth) · Drafted 2026-11-29 · Status: **PLAN ONLY.** No handles registered, no accounts created, nobody contacted, nothing posted.
Reads with: `DECISIONS.md` (D1-D4 resolved; D5-D10 open), `BACKLOG.md`. Sibling docs in progress (another Dani session; they didn't exist when this was written): `growth/positioning.md` (who, pitch, objections), `growth/funnel.md` (event definitions), `growth/platform-community-research.md` (which groups/subs/forums and their rules). **This doc doesn't repeat them.** It covers social brand, the growth loops and the calendar. The mental models behind each funnel step, the ethics check and the GP-1 to GP-7 proposals are in `growth/marketing-psychology-plan.md` (2026-11-29).

> **Name flag (D6 still open).** This plan uses the leading option: **The Proof**, wordmark `the/proof`, domain theproof.build. If D6 lands differently, sections 1 and 2 (handles, bio, visuals) change. Nothing else does.

---

## 0. The plan on one screen

- **Thesis:** in the 4.0T scene, anyone can claim a 4.9. The Proof is where the receipts live. Every post shows evidence (a Dragy screenshot, a label, a number with units), never adjectives.
- **The audience is tiny and that's fine.** The first 100 users are 4.0T owners (S/RS/A8/S8, B8-C7.5-D4.5). We win by being trusted by roughly 17 board drivers and a few named tuners, not by going viral.
- **Holiday, modernised:** (1) don't push until the board doesn't lie; (2) seed the ~17 drivers and the tuners by hand, in public, with consent; (3) make every verified run produce a shareable artifact that links back; (4) measure in PostHog weekly and fix the leakiest step before posting more.
- **Phasing:** Days 1-30 private beta: claim handles, build in public, no product CTA. Days 31-60 public launch, gated on v1 "done". Days 61-90 challenges, tuner co-posts, IRL.
- **Time budget:** about 4-5 hrs/week of Darrell's posting time. Drafts come from me, Theo checks the brand and Darrell publishes.

---

## 1. Brand on social

### 1.1 Voice: "proof over claims"
| We are | We are not |
|---|---|
| Numbers first, with units and conditions (`4.91 s 60-130 · DA -514 ft · Dragy`) | "Insane gains", "beast mode", any 🔥 hype |
| Dry and confident; let the time do the talking | Snarky about other people's cars or claims |
| Credit everyone: driver (with consent), tuner, parts | Implying a tuner or vendor endorses us |
| Honest about limits ("held", "claim", "not ranked yet") | Rounding up, "almost a 4", "basically a 9" |
| Scene-literate (60-130, DA, E-blend, W2A, port inj., catless DP) | Generic car-influencer language |
| Lowercase wordmark, plain sentences | ALL-CAPS shouting, except in data labels the app already uses |

**Do / don't examples**
- ✅ "4.96 s 60-130. Stock trans, self-tuned, XRC5357S. Logged from a Dragy screenshot, unedited." ❌ "This A8 is an absolute WEAPON 🚀🚀"
- ✅ "That's a claim until there's a log. Upload the Dragy screenshot and it's a ✓ LOG." ❌ "Pics or it didn't happen, bro" (sounds like gatekeeping, and it's aimed at a person)
- ✅ "Of the 10 fastest 60-130 rows on the community sheet, 10 list a catless downpipe." ❌ "Catless downpipes make you faster" (correlation in 10 rows isn't a claim we can make)
- ✅ "We found a bug: a missing 60-130 was being read as 0.00 s. Fixed." ❌ Hiding mistakes. Owning them publicly is the brand.
- ✅ "Would place #6 on the 60-130 board." (only if that's what the product shows) ❌ "Ranked #6" before D3 ranking ships (see 5.2)

**Spelling flag (for Theo, P1-07):** the timer brand is **Dragy**. The app UI says "Draggy" (e.g. "Import Draggy Screenshot", `src/App.jsx:6459`). Owners will notice, so social copy uses "Dragy" and the UI should match.

### 1.2 Visual system (from the app, not invented)
| Element | Spec (source) | Social use |
|---|---|---|
| Wordmark | `the/proof` in IBM Plex Mono 600, white, slash in `#FF6A16` (`App.jsx:7516-7533`) | Avatar: the slash alone, or `t/p`, in orange on `#0A0A0C` (it reads at 110 px). Banners: the full wordmark. |
| Background | `--bg #0A0A0C`, surfaces `#101017` / `#14141A`, hairlines `#22222E` | Every template sits on near-black |
| Colour = meaning (keep it on social) | `--action #FF6A16` = CTA only · `--readout #FFFFFF` = the hero number · `--verify #00E887` = ✓ verified only · `--caution #FFD000` = the ▲ held flag only · `--model #5CC8FF` = computed for your car (estimates) · claims uncoloured (grey, dashed) · `--danger #FF3B5C` = sparingly. (v4, approved 2026-11-30, `ux/visual-direction-v4.md`) | A time is white, a ✓ LOG badge is green, a claim is grey and dashed, the CTA line is orange. Green or yellow never goes on a CLAIM. |
| Type | Titillium Web (UI/body), IBM Plex Mono (data, labels, wordmark) | Numbers and labels in Mono, captions in Titillium |
| Labels | `✓ LOG · Dragy`, `✓ LOG · datalog`, `▲ CLAIM`, `▲ CLAIM · video`, `SHEET`, Held (verification spec; Theo finalising in `ux/evidence-labels.md`) | Reuse exactly. Social must never show a label the product wouldn't. |
| OG image | `public/og-image.png`: progress bar, "60-130 ✓ PROVEN" chip, `theproof.build` in orange | Template for the link-preview look. **It says "PROOF.BUILD"**, which conflicts with D6 option A. Regenerate it after D6 (P1-07, `outputs/make_og.py`) **before** any public push. |

**Templates to build (Theo, after D6), 4 total:** (1) "Receipt" card 1080x1350: hero time in white Mono (v4), evidence label, car · tuner · DA, `theproof.build/@handle`. (2) Story/Reel cover 1080x1920. (3) Data carousel slide. (4) "Build log" text slide for build-in-public.

### 1.3 Recurring series
| Series | What it is | Cadence | Gated on |
|---|---|---|---|
| **Receipts** | One verified run, consented: Dragy screenshot → ✓ LOG card → build | Weekly from public launch | P0-04, consent (section 5) |
| **The Board** | What moved this week: new entries, new #1 in a class, held runs explained | Weekly | P0-04 / D3, D4 |
| **What the fast ones run** | Aggregate data stories from the board (parts share, no names) | Every 2 weeks | D4 maintainer OK, data reconciliation (5.3) |
| **Claim vs Log** | 20-40 s explainers: DA, why edited OCR = claim, what "held" means | Every 2 weeks | Labels final (Theo) |
| **Build log** | Building in public: what shipped, what the beta broke, what we fixed | Weekly, from day 1 | None (this is the pre-launch content) |
| **Stock turbo club** | Spotlights the stock-turbo boards, so the top-10 builds aren't the only story | Monthly | P0-04 |
| **Tuner's choice** | An unpaid tuner co-post explaining one build decision | Monthly, day 61+ | Tuner opt-in (3.4) |

### 1.4 Handles and platforms
**Primary: `theproofbuild`** everywhere. It matches the domain, it's 13 characters (fits X's 15-character limit), and it has no dots or underscores to mistype.
**Don't use `proofbuild` / `proof.build`.** It reads as the domain we don't own, which is the D6/runbook §4 problem.

| Platform | Handle | Fallback 1 | Fallback 2 | Priority | Role |
|---|---|---|---|---|---|
| Instagram | @theproofbuild | @theproof.build | @the.proof.build | **Claim + active** | Main visual home; Reels, carousels, Collab posts with tuners |
| Facebook Page | "The Proof" · /theproofbuild | /theproof.build | /theproofbuildhq | **Claim + active** | Needed to post *as a page* in 4.0T FB groups that allow it; most 4.0T owners are in FB groups |
| YouTube | @theproofbuild | @theproof.build | @theproof_build | Claim + cross-post | Shorts (cross-post); longer explainers later |
| TikTok | @theproofbuild | @theproof.build | @theproof_build | Claim + cross-post | Shorts/Reels cross-post; low expected yield for this niche |
| Threads | inherits IG | — | — | Claim (automatic) | Cross-post text from build log |
| X | @theproofbuild | @theproof_build | @theproofHQ | Claim + light | Build log, replies; small 4.0T presence expected |
| Reddit | u/theproofbuild | u/theproof_build | — | **Reserve only** | Don't post from the brand account. Darrell posts as himself with disclosure (3.5). The brand account exists so nobody else takes it. |

- **Availability: not checked.** Running a search would send the project name to a third party. Darrell, please check the handles yourself when you approve (D-S1).
- **The app's own namespace:** ask Jun/Priya to add `theproof`, `theproofbuild`, `proof`, `official`, `support` to the reserved-handle list in `specs/share-links-and-public-profiles.md`, so nobody can impersonate us at `theproof.build/@theproof`. I'm handing this to Priya, not editing the spec.
- **Bio (all platforms, under 150 characters):** `Audi 4.0T builds and 60-130 times, with receipts. Log your Dragy run. See where you'd place. ↓ theproof.build`

---

## 2. Holiday's growth-hacker framework, modernised

Holiday (2013): product-market fit first → find your growth hack → make it viral → retain and optimise. The 2026 update: the "hack" is rarely a trick now. It's **community-led growth plus creator seeding plus a product that makes an artifact people want to post**, and analytics tight enough to know which of those is working.

### 2a. Product-market fit first: what must be true before we push
Social stays at "build in public, no CTA to sign up" until these are done. Each maps to the backlog.

| Must be true | Why it matters for social | Backlog |
|---|---|---|
| A shared link opens a real public build | Every post's CTA and every user share is `/@handle`. Today it 404s. | **P0-02** |
| A run labelled ✓ is actually evidence-backed; edited OCR = claim | One screenshot of a fake "verified" run kills the brand in this scene | **P0-04** (D2) |
| Verified user runs rank (or "would place #N" is clearly unranked) | "See where you'd place" is the hook. The copy must match what ships. | **P0-04**, D3 (B, fallback A) |
| Every name on the board has consent or shows "Driver (unclaimed)" | We'll be tagging and pointing these exact people at the board | **P0-08**, D4 |
| A real fast run isn't held just because the owner hadn't entered their build yet: a pre-save prompt says which power the check is using, and a held run has a fix path | Board drivers' cars are heavily modified. A 4.3 s run judged against tune + fuel power alone gets held, and once P0-04 ships, `car_snapshot` freezes it at submit. A "HELD" on a founding driver's real run is the worst possible first share. | **P0-04** + proposed **GP-1** (`marketing-psychology-plan.md` §2.4) |
| Data survives a second device / sign-in | Users who come from social are on phones and will lose their runs otherwise | **P0-03** |
| The OCR endpoint can't be abused | Traffic from social makes an open Claude proxy expensive fast | **P0-01**, D8 |
| One domain, redirects done, magic link works | Links from bios and posts must land and sign in | **P0-05**, D7 |
| Privacy/terms live | Public profiles plus social traffic; FB/IG ad policies later need them | **P0-09** |
| Funnel visible in PostHog, with UTMs | Otherwise we can't tell which channel works (2d) | **P1-02** |
| One name everywhere (title, OG, wordmark) | The OG card in every shared link currently says PROOF.BUILD | **P1-07**, D6 |
| Report-a-time / remove-my-name path | Public scrutiny starts on launch day | **P1-03** |
| Dragy OCR measured | "Verified" rests on the OCR being right | **P1-05** |

**PMF signal before public launch (from the private beta, D1):** at least 8 of the invited drivers log a run without help, and at least 3 share their link unprompted. If we miss that, fix the product, not the posting schedule.

### 2b. Find your growth hack: the narrow early adopters
Holiday's Dropbox/Airbnb lesson: go where the first users already gather and serve them there. `platform-community-research.md` will list the specific groups and their rules. The plan for each segment:

| Segment | Size | Hack | Modern equivalent |
|---|---|---|---|
| **The ~17 board drivers** | 17 | Personal invite (Marcus drafts, Darrell sends), after the D4 ask. Their row is already there; "claim your row" is the hook. | Community-led growth: they're the founding members, credited publicly (with consent) as "founding drivers" |
| **Named tuners** (on the sheet: C4, Slavov, ET Spec, Load Logic, Level Performance, Leistune and others) | ~10 | Show them their cars on the board, offer an unpaid co-post | Creator seeding without payment (3.4) |
| **4.0T FB groups / forums / subreddits** | Largest pool | One founder post per community, with admin/mod permission and disclosure, then useful replies | Community-led: answer "what's a good 60-130 for stage 2?" with board data, not links |
| **Dragy users in general** | Broad | "Your Dragy screenshot already counts as proof here" | Piggyback on an existing habit (posting Dragy screens) |
| **Everyone watching** | — | Build in public from day 1 | Founder-led content: Darrell's weekly build log, mistakes included |

### 2c. Virality built into the product
Holiday's "Hotmail signature" equivalent: **every verified run should produce something the owner wants to post, and it should link home.**

| Loop | How it works | Status | Owner / next step |
|---|---|---|---|
| **Share link → public build** | Owner copies `/@handle`; viewer sees build + ✓ run; CTA "log yours" | Spec'd, P0-02 | Jun |
| **Receipt card (story-size image)** | One-tap 1080x1920 image of the time, label, car and `theproof.build/@handle`. IG/FB stories don't unfurl links well, so an image is what actually gets posted. | **Not in backlog.** L-01 (per-profile OG) is P2. | **Propose to Priya as P1/P2:** the highest-leverage growth feature after P0-02 |
| **"Would place #N"** | The bragging line, and the reason to upload a second, faster run | Exists (`App.jsx:6340`, `6692`). Copy depends on D3. | Theo makes sure "would place" vs "ranked" is accurate. A "0.14 s from would place #N" gap line (proposed GP-6) ships only with the closed-course line and after the street-use stance and BUG-003. We reward verified runs, never speed itself. |
| **Verified-run moment** | After the server confirms a run: one screen with time, label, DA and "would place #N (unranked)", and one primary button, "Make it public and copy my link". Held runs get a "Held, not rejected" ending with the fix. | **Not in backlog.** | Propose to Priya as **GP-2** (`marketing-psychology-plan.md` §2.4-2.5). The receipt card (P1-12) attaches to it later. |
| **Class boards** | Stock-turbo high/low comp boards give non-top-10 cars a podium | Exists in data (`board` field) | Feature in "Stock turbo club" |
| **Tuner leaderboards** | "Fastest verified cars per tuner": tuners share it themselves | **Not built.** Proposal only. | Later. Opt-in per tuner; never rank tuners on sheet-only data. |
| **Challenges** | e.g. "DA Season": best verified 60-130 logged in a calendar month, per class | Content only, no product work | Day 61+ (section 4) |
| **UGC Dragy reposts** | Owners already post Dragy screens. We ask to repost and ask them to log it. | Content only | Written consent each time (section 5) |
| **Referral** | **No incentives at launch.** "Send this to the guy who says he runs 4.8s" is the referral. A rewards scheme next to a trust board invites gaming. | Content only | Revisit at day 90 |

### 2d. Retention and optimisation
Event definitions live in `funnel.md` (in progress). This section covers only what social adds and the weekly review.
- **Attribution:** every link we publish carries UTMs: `?utm_source={instagram|facebook|reddit|tiktok|youtube|x|forum|irl}&utm_medium={social|group|qr}&utm_campaign={beta|launch|receipts|board|challenge-xx}`. PostHog stores first-touch UTMs on the person by default. `public_profile_viewed` already plans to carry a `referrer_domain` (share spec). IRL QR codes use `utm_source=irl&utm_campaign=<event>`.
- **Weekly review (Monday, 20 min, Dani writes, Darrell reads):**
  1. Funnel conversion by first-touch source: visit → `vehicle_setup_saved` → `run_logged` → `run_verified` → `profile_public_toggled` → `share_link_copied` → `public_profile_viewed` (non-owner) → new visitor's `vehicle_setup_saved`. Also the `run_held` rate broken down by `installed_slots_bucket` (proposed prop): if thin builds are being held, that's the constraint (GP-1).
  2. **The K-loop number:** new signups per `share_link_copied`. This is the virality coefficient that matters.
  3. Weekly cohort: % of each week's signups who log a second run within 28 days (retention = coming back with a faster time).
  4. Content: saves and shares per post (not likes), link clicks per post, and DMs asking how to join.
  5. Pick **one** fix: the leakiest step goes to Priya as a backlog item, or one content change.
- **Rule:** if the funnel leaks below verified, posting more is wasted effort. Fix the product step first.

---

## 3. Common tactics

### 3.1 Short-form video formats (vertical, 15-40 s, captions burned in, no copyrighted music)
1. **Screen-record proof:** Dragy screenshot → import → ✓ LOG → "would place #N". 15 s, no voiceover.
2. **Data carousel → Reel:** 5 slides from "What the fast ones run", with a voiceover in Darrell's voice.
3. **POV explainer:** "Why your 4.9 and his 4.9 aren't the same run" (DA). Talking head plus overlay.
4. **Build log selfie:** 30 s of "here's what broke this week". Founder-led, low production.
5. **Receipt reaction (with consent):** owner's onboard or Dragy clip, cut with their ✓ card.
**Music:** brand/business accounts must use the platforms' commercial-licensed libraries only (IG/TikTok business libraries). Never trending copyrighted tracks.

### 3.2 Platform playbooks (yield is my estimate; `launch-plan.md` will rank channels by signups/hour)
| Platform | Expected yield | Playbook | Cadence (public phase) |
|---|---|---|---|
| FB groups (as Darrell, or as the Page where allowed) | **Highest** | Admin permission first; one founder post per group; then answer questions with board data; never drop bare links | 1 post per group, ever; replies as useful |
| Instagram | High | Receipts + carousels; Collab posts with consenting drivers/tuners (both audiences); Stories for "board moved" | 3 feed/Reels + 3-5 stories per week |
| Forums (Audizine, AudiWorld, RS246, as researched) | Medium-high, long tail | One build thread–style post "I built a 4.0T times board", disclosed, in the right subforum; update the thread with fixes | 1 thread, update weekly |
| Reddit | Medium | Darrell's own account, maker disclosure, check each sub's self-promo rule; comment helpfully for weeks before the one post | 1 post per sub at launch |
| YouTube Shorts / TikTok | Low-medium | Cross-post the IG Reels; don't make platform-specific content until data says so | Same 3/week, reposted |
| X / Threads | Low | Build log and replies; useful for tuners/vendors who are there | 2-3/week |

### 3.3 Cadence and workload
- **Days 1-30:** 2 posts/week (build log) on IG + FB Page, cross-posted. About 1.5 hrs/week.
- **Days 31-60:** 3/week plus stories, plus community posts in launch week. About 5 hrs/week.
- **Days 61-90:** 3/week, plus a monthly challenge and a monthly tuner co-post. About 4 hrs/week.
- Batch-create on one day. I draft into `growth/drafts/`, Theo checks voice and visuals, Darrell publishes.

### 3.4 Tuner/vendor collabs: unpaid at launch, and why
- **Model:** co-posts (IG Collab), a tuner explaining a build choice, tuners re-sharing *their customers'* verified runs. No money, no free parts, no affiliate links, no "official partner" badges.
- **Why (D5 rec A):** the product is a board that ranks cars and tuners compete on results. If any tuner pays us, or we take parts or affiliate money, every ranking becomes "pay to rank" in the comments, and we can't disprove it. Trust is the asset; we can monetise later, once it's earned (Marcus's `bizdev/revenue.md` sets the model).
- **Fairness rules:** offer the same co-post to every tuner on the board; never imply endorsement; a tuner's post may only feature runs whose drivers consented.
- **Disclosure:** if anything of value ever changes hands (incl. free parts), the post carries a clear paid-partnership label / #ad (FTC Endorsement Guides, plus each platform's branded-content tool). At launch the answer is "nothing changes hands", so nothing needs disclosing.

### 3.5 Reddit / forum / FB group etiquette
- **Disclose every time:** "I built this" / "Disclosure: I made The Proof." In the first line, not a footnote.
- **One account per person.** No sock puppets, no friends asked to upvote, no "anyone tried theproof.build?" posts from people who know us. That is astroturfing and is banned (Reddit content policy on vote manipulation; FB inauthentic-behaviour rules).
- **Ask mods/admins first** where rules restrict promotion. Many 4.0T FB groups ban promo outright: respect the "no". `platform-community-research.md` records each community's rule.
- **Earn before asking:** weeks of useful comments from Darrell's own account before the one launch post. Answer with numbers, link only when asked.
- **Handle criticism in public, calmly.** "Fair, that run's a claim, not a log; here's how verification works." Never argue about anyone's car.

### 3.6 IRL tie-ins
- **Where:** sanctioned roll-race / airstrip events (where 60-130 is legal), drag strip test-and-tune nights, Audi Cars & Coffee meets, track days.
- **What:** a small printed QR card ("Log tonight's Dragy run. See where you'd place.", UTM `irl`), and a photo or Dragy screen of consenting owners for the next "Receipts".
- **Answered by Jun (2026-11-29):** an OCR'd timeslip is **not** verified evidence under D2, and quarter-mile-only runs don't rank in v1. Meet and track-day copy, verbatim: **"Log your track slips: ET and trap show on your build. The 60-130 board ranks Dragy-verified runs."** Never call slips "verified" or "ranked".
- **Safety:** we never film, post or encourage public-road speed runs (section 5).

---

## 4. 30/60/90 calendar
Day 0 = Darrell approves this plan. Phase changes are **gates, not dates** (D1: public date set after Jun's estimates).

| Phase | Gate to enter | Social | Community / partners | Product dependency |
|---|---|---|---|---|
| **Days 1-30: private beta** | This plan approved; D6 answered | Register handles (Darrell); update avatars/banners after the OG regen; post 2x/week **Build log** (P1-P2 below); no signup CTA | Marcus: D4 maintainer ask → driver invites; Darrell starts commenting helpfully (personal account) in 2-3 communities; collect beta feedback | P0-01..P0-11 in progress; P1-07 name pass |
| **Days 31-60: public launch** | All six "v1 done" checks in `BACKLOG.md` pass | Launch-week burst: launch post (P10) per channel with permission; **Receipts** and **The Board** weekly; Claim vs Log; Stock turbo club | One founder post per community; reply to every comment within 24 h in launch week | P1-02 (funnel), P1-03 (report path) |
| **Days 61-90: loops** | ≥30 verified user runs (or Darrell overrides) | First monthly challenge; first Tuner's choice co-post; first IRL event; consider the receipt-card feature | Tuner co-post offers (same offer to all); 1-2 events | Receipt card / per-profile OG (propose), tuner board (proposal) |

### First 10 post concepts (drafts, for Theo's voice check and Darrell's edit)

**P1. Handle launch / manifesto** · Days 1-7 · IG carousel (3 slides) + FB Page + X/Threads text
- Hook: *"Claims are free. Times aren't."*
- Draft caption: "the/proof is a build planner and a 60-130 board for the Audi 4.0T. The rule is simple: a time counts when there's a log behind it. Dragy screenshot, unedited, or a datalog. We're testing it with a few owners first. Building it in public here."
- CTA: Follow for the build log. (No link push.)

**P2. Build log #1: the bug we found in our own board** · Days 1-14 · 30 s talking head or 2-slide carousel
- Hook: *"Our leaderboard was ranking a time that didn't exist."*
- Draft: "Some drivers on the board only have a quarter-mile time, no 60-130. Our 'your rank' math was reading their missing 60-130 as 0.00 s, which is faster than anyone alive. Fixed: no time means no rank, not a zero. This is why the whole thing runs on evidence."
- Fact basis: repo history (`7235f17`, and the `myRank` fix in the pending P0-06 diff). **Publish only after P0-06 lands.**
- CTA: "Run a 4.0T and want in on the beta? DM us." (Darrell answers DMs.)

**P3. Claim vs Log explainer** · Days 20-30 · 20 s screen recording
- Hook: *"Same 4.9. One counts."*
- Draft: "Typed in by hand: ▲ CLAIM. Imported from a Dragy screenshot and left alone: ✓ LOG. Edit the OCR'd time and it goes back to claim, with a warning before you save. That's the whole system."
- Gate: P0-04 labels shipped, final label copy from Theo.
- CTA: Save this for the next comment-section argument.

**P4. What the fast ones run (data carousel)** · Days 31-45 · IG carousel, 5 slides
- Hook: *"The 10 fastest 60-130 4.0Ts on the community sheet. What they have in common."*
- Draft slides, from the `LEADERBOARD` constant as synced 10 Aug 2026 (re-check against the live sheet on publish day):
  - "10 of 10 list a catless downpipe."
  - "8 of 10 run port injection (one with NOS, one with meth)."
  - "At least 7 of 10 list a stock transmission."
  - "3 of 10 run an XR5756. The other 7 run 7 different turbos."
  - "All 10 on an ethanol blend or race fuel."
  - Closing slide: "Source: the Audi 4.0T Drag Racing Leaderboard sheet, maintained by [MAINTAINER, with permission]. Correlation, not a shopping list."
- Gate: **D4 maintainer permission + attribution**. No driver names.
- CTA: "Where would yours land? Link in bio."

**P5. "Would you place?" demo** · Launch week · 15 s screen recording, no voiceover
- Hook: *"Dragy screenshot → board position in 15 seconds."*
- Draft on-screen text: "1. Import your Dragy screenshot. 2. Don't touch the numbers. 3. See where you'd place." Ends on the `/@handle` page.
- **D3 fallback A applies for launch (confirmed 2026-11-29):** the copy says "would place #N (unranked)", never "ranked #N".
- CTA: "theproof.build, link in bio" (UTM `campaign=launch`).

**P6. DA explainer** · Days 31-60 · 30 s talking head + overlay
- Hook: *"A 4.9 at -500 ft and a 4.9 at 2,000 ft are not the same pull."*
- Draft: "Density altitude is how thick the air feels to your engine. Thinner air means less power, slower times. That's why every time on the board shows its DA next to it. Compare like with like." (Illustrative numbers only. **No correction formula is claimed**, because the app doesn't apply one.)
- CTA: "Log your DA with your run."

**P7. Receipts #1 (template)** · Weekly from launch · Receipt card + owner's clip
- Hook: *"[TIME] s 60-130. [CAR], [TUNER]. ✓ LOG · Dragy."*
- Draft: "[FIRST NAME OR HANDLE, as they approved] logged this one unedited from a Dragy screenshot, at DA [X] ft. Build: [TURBO], [FUEL], [TRANS]. Currently [#N / would place #N] on the 60-130 board."
- Gate: **written consent** from the owner (section 5), tuner tagged only if the owner agrees.
- CTA: "Tag the friend who says he's faster."

**P8. Stock turbo club** · Days 45-60 · IG carousel / FB group post (where allowed)
- Hook: *"You don't need a G42 to be on the board."*
- Draft: "The board has separate classes for stock-turbo cars, high comp and low comp. Right now those classes are close to empty. If you're on stock turbos with a Dragy, your time could be one of the first verified entries in your class." (Be honest about the numbers: say "few entries" if it's few, never invent activity.)
- CTA: "Log it. Link in bio."

**P9. Tuner's choice (template)** · Day 61+ · IG Collab Reel, 30-45 s
- Hook: *"Why [TUNER] picked [PART] for this car."*
- Draft: the tuner speaks to camera or in text; we add the car's verified card. Caption ends: "Unpaid. We offer every tuner on the board the same slot."
- Gate: tuner opt-in; the driver's consent for their car.
- CTA: "Their customers' verified runs are on the board."

**P10. Public launch post** · Launch day · Cross-channel; full per-community variants go in `growth/drafts/` per the launch plan
- Hook: *"I built a 60-130 board for the 4.0T where every time says what it is: verified, sheet or claim."* (The earlier hook, "every ranked time has a log behind it", is false under D3 fallback A: the only ranked rows at launch are sheet rows, and we hold no logs for those.)
- Draft (Reddit/forum/FB-group variant, Darrell's own account): "Disclosure: I made this. It's a free build planner and 60-130 board for the Audi 4.0T at theproof.build. Upload an unedited Dragy screenshot or a datalog and the run is verified and shows where it would place on the board (user runs don't rank yet at launch). Hand-typed runs show as claims. Drivers from the community sheet are [credited, with the maintainer's permission / shown as 'Driver (unclaimed)' until they claim their row]. It's early: tell me what's wrong with it. If a time on the board looks off, every row has a report link."
- CTA: try it / report what's broken. (Free, no revenue, per D5 A if approved.)

---

## 5. Guardrails (non-negotiable)

1. **Consent before featuring anyone.** Name, handle, face, car, build or plate: written consent (a DM reply is fine; screenshot it into a consent log Darrell owns) before posting. This applies to board drivers too, since being on the sheet isn't consent to be on our social (ties to **D4**: uncleared drivers are "Driver (unclaimed)" in posts as well). Blur plates and VINs by default.
2. **UGC:** ask before reposting any screenshot or clip; credit the creator; remove on request within 24 h.
3. **No claims beyond verification.**
   - Say "✓ LOG" or "verified" only for `draggy_ocr`/`datalog` evidence (D2). Video-only runs and sheet rows are "claim" or "from the community sheet".
   - Say "ranked" only if D3 B shipped; otherwise "would place".
   - Don't say "the fastest 4.0T in the world"; say "fastest on this board".
   - Never quote whp or gains as measured. The app *estimates* whp.
4. **No invented stats or testimonials.** No user counts we can't see in PostHog. **Data mismatch found:** app copy says "9 of 10 top 60-130 builds run port injection" (`App.jsx:1127`) and "SRM manifolds on 7 of 10" (`App.jsx:1133`, `1346`, `1352`), but the current `LEADERBOARD` top 10 gives **8 of 10** port injection and **5 of 10** SRM manifolds. Social uses the recomputed numbers. Flagged to Theo/Jun to reconcile in-app (it may be stale copy or a different snapshot).
5. **No street racing.** We never post, repost or encourage public-road speed runs. We prefer strip, airstrip or roll-race events, or plain screenshots with no road footage. Captions never say "on the highway". This is a legal and platform-policy risk (dangerous-acts rules on IG, TikTok and YouTube).
6. **Platform ToS:** no bought followers or engagement pods; no automation that posts or DMs; one account per person; respect each community's promo rule; licensed music only; branded-content tools if anything is ever paid.
7. **No agent touches accounts.** Drafts are written into `outputs/team/growth/drafts/`. Darrell holds the credentials and publishes.
8. **Psychology tactics must pass three tests** (`marketing-psychology-plan.md` §4): the tactic is true (real scarcity, real counts from PostHog or Supabase), it leaves the owner better off, and it would still work if the owner understood how it works. Specifically banned: fake urgency, deadlines or counts; "ranked" or "verified" beyond D2/D3; any pressure aimed at a named driver who hasn't consented (D4/D11), including "claim it before someone else does"; referral rewards; streaks, countdowns or "beat your time this weekend" mechanics that reward speed rather than evidence; public-by-default profiles. Every "what the fast ones run" piece keeps the correlation caveat (survivorship bias).

---

## 6. Metrics and targets
Targets are **hypotheses** for a small niche, not benchmarks. Revisit at day 30.

| Metric | Day 30 (beta) | Day 60 | Day 90 |
|---|---|---|---|
| Board drivers who logged a run | ≥8 of ~17 invited | ≥10 | ≥12 |
| 4.0T owners with a saved vehicle | 20 | 100 (the "first 100") | 175 |
| Verified runs (cumulative) | 10 | 40 | 80 |
| Share links copied → non-owner views | track only | ≥3 views per copy | ≥3 |
| New signups per `share_link_copied` (K-loop) | track only | 0.2 | 0.3 |
| % of signups logging a 2nd run within 28 days | track only | 25% | 30% |
| Social: saves + shares per post (IG) | baseline | +50% vs baseline | +100% |
| Followers (IG, the main account) | not a goal | ~300 | ~600 |
| Communities posted in **with permission** | 0 (beta) | 4-6 | 6-8 |

The primary KPI (north star) is **owners with a new verified run this week**, counted as people, not runs. Verified runs per week stays as a secondary count. *(Changed 2026-11-29: a run count can be inflated by one person re-submitting (BUG-010), and counting people keeps the number honest. See `marketing-psychology-plan.md` §4 F6.)* Followers are a vanity metric here: a 4.0T owner who logs a run is worth more than 100 followers.

---

## 7. Decisions and actions for Darrell
| # | Decision / action | My recommendation |
|---|---|---|
| **D-S1** | Approve the handle set (`theproofbuild` + the fallbacks in 1.4). Check availability yourself and register all seven, including the reserve-only Reddit and TikTok accounts. | Approve. Register right after D6, before any public post. |
| **D-S2** | **Account ownership:** create everything under a Darrell-owned address (ideally `@theproof.build`, which needs domain email set up; otherwise a dedicated Gmail). Authenticator-app 2FA (not SMS), recovery codes in your password manager, Meta Business Suite with you as the only admin. | Approve. No one else holds passwords. |
| **D-S3** | **Who posts:** you publish everything; I draft; Theo checks voice. Reddit/forum/FB-group posts go out as you personally, with disclosure. | Approve |
| **D-S4** | Confirm **D5 = A (no revenue)**, so all collabs stay unpaid and we can say so publicly | Approve D5 A |
| **D-S5** | Answer **D6** (name), then Theo regenerates the OG image and avatars (P1-07) | A: "The Proof" |
| **D-S6** | Keep a consent log (a simple doc or sheet you own) for anyone featured | Approve |
| **D-S7** | OK to propose the **receipt card / per-profile share image** to Priya as a backlog item (pulling forward L-01) | Approve |
| **D-S8** | Build-in-public: OK to publicly mention bugs and fixes (e.g. P2) once they're fixed | Approve |

---

## Hand-offs (no edits made outside `outputs/team/growth/`)
- **Priya:** the receipt-card proposal (2c); reserved app handles (1.4); attribution needs (2d: UTMs, `referrer_domain`).
- **Theo:** "Dragy" vs "Draggy" spelling (1.1); OG regen after D6 (1.2); 4 social templates; reconcile the "9 of 10 / 7 of 10" copy with Jun (5.4).
- **Jun:** confirm whether an OCR'd timeslip counts as `draggy_ocr` under D2 (3.6).
- **Marcus:** the founding-driver invite follows the D4 ask; tuner co-post offer wording (3.4), unpaid, same for all.
