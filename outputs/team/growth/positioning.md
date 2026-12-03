# Positioning: the first 100 users

Owner: Dani · Last updated: 2026-11-29 · Status: **Draft for Darrell.**
Product name: **[NAME]** (D6 is open. Priya recommends "The Proof", but nothing here commits to it). Dates: **[BETA DATE] / [PUBLIC DATE]** (D1-A: public date set after Jun's P0 estimates).
Decisions this depends on: D1-A (private beta first), D2-A (verified = unedited Draggy OCR or matching datalog, plausible), D3-B with pre-approved fallback to A, D4-A/B (ask the sheet maintainer; "Driver (unclaimed)" by default).

---

## 1. Who the first 100 are

All Audi 4.0T owners who already measure. "Users" here means people who reach `vehicle_setup_saved` (see `funnel.md`). Group sizes are **my estimates**, not counts.

| Ring | Who | Est. size | How we reach them | Why they come first |
|---|---|---|---|---|
| **0. The board** | The 17 rows in `LEADERBOARD` (`src/App.jsx:157-185`): 13 with a 60-130, 4 quarter-mile only. Two are shops (Level Performance, FE Performance). | 17 | Personal invite from Darrell after the D4 permission note (Marcus drafts). No forum post. | They're our best testers *and* our biggest trust risk. Their names are on the product. |
| **1. Private beta owners** | A handful of 4.0T owners Darrell knows or who post validated runs in the Audizine C7/C7.5 Dragy results thread. | ~10 | Direct invite, `utm_source=beta_invite` | D1-A. They catch what the board drivers won't, like a stock-turbo S7 that has never seen a 5-second pull. |
| **2. Tuner customers** | Owners tuned by the shops named on the board (C4, ET Spec, Slavov, Load Logic, Leistune, DS1 users, Kyle, self-tuned). | 20–40 | A tuner shares the board link with *their* customers. Marcus owns the tuner relationships. I only draft the message they could forward. | Tuners already want public proof of their results. The board shows tuner per row. |
| **3. 4.0T forum threads** | Posters in existing times threads: Audizine "C7 S6/S7/RS7 1/4 Mile and 60-130 Thread" ([t-560512](https://www.audizine.com/forum/showthread.php/560512)), "60-130 times!" ([t-935074](https://audizine.com/forum/showthread.php/935074-60-130-times!)), a pinned C7/7.5 Dragy results thread that asks for model, mods, fuel and *validated runs only* (search snippet, 2026-11-29; not opened because the site returns 403 to fetchers), plus AudiWorld S7/RS7. | 30–60 | One post per thread, at public launch, within each forum's rules (drafts in `growth/drafts/`). | They already post Dragy screenshots by hand. We're the place those screenshots go. |
| **4. Broader Audi** | r/Audi (~374K members per reddapi.dev, 2026-11; aggregator figure), 4.0T Facebook groups (names and sizes **not verified**; Darrell to check in a logged-out browser). | rest | Only after rings 0–3 have produced real profiles worth linking to. | A 4.0T-only board means little to a 2.0T owner. Low conversion, high noise. |

Rings 0–2 should get us to about 50 by the end of beta. Ring 3 is the public launch. We don't need ring 4 for the first 100.

**Data check before outreach (for Priya or Marcus):** three board rows list cars that didn't ship with a 4.0T (B8 S5, B8.5 S5, B8.5 A5; `App.jsx:160, 171, 183`). They're probably swaps, but if we invite Miguel Romero to "rank against 4.0Ts like yours" and his car is something else, we look careless in front of the exact people we need. Confirm with the sheet maintainer as part of the D4 note.

---

## 2. The one-line pitch

There are two versions, because D3 has a pre-approved fallback. **Use B only once Jun confirms server-side verification fits in 3 days. Until then, every draft uses A wording.**

- **If D3-B ships (user runs rank):**
  **"Your 60-130, verified from your Draggy screenshot, ranked against 4.0Ts built like yours."**
- **If the D3-A fallback ships (pinned, unranked):**
  **"Your 60-130, verified from your Draggy screenshot, next to the 4.0T board, so you can see exactly where you'd place."**

Short form for bios, the share card and the OG line: **"4.0T times, with proof."**

What we don't say: "the fastest", "official", "certified", "the definitive 4.0T board", or any claim that screenshots can't be faked (see objection 3).

**Spelling flag for Theo:** the device and app are **Dragy** (one g; `godragy.com`). Our code, specs and labels say "Draggy" (`✓ LOG · Draggy`). This community will notice. I've kept "Draggy" above to match the product, but recommend fixing it in P1-07 or `ux/evidence-labels.md`.

---

## 3. Three proof points

Each one is already true in the code or spec, so we never cite a stat we invented.

1. **It starts from the community's own board.** The 4.0T Drag Racing Leaderboard sheet, with attribution and a "remove my name" route (D4). We're the place that sheet's drivers can update themselves, not a rival to it. *(True once P0-08 lands; until then, rows show "Driver (unclaimed)".)*
2. **You can't type your way up.** An unedited Draggy screenshot becomes a verified run. Change the number after the scan, and it saves as a claim and doesn't rank (spec P0-04). Video links are supporting evidence, not proof.
3. **Every time is checked against the car.** Runs that are implausible for the stated power are shown as Held, with the reason, instead of being quietly ranked or hidden. Anyone can report a time (P1-03). The board shows turbo, fuel, trans and DA per row, so you're compared with cars built like yours.

A fourth, for later: **a link that proves it.** `theproof.build/@you` shows your build and best verified run on any phone. Use this only once P0-02 is verified. The share link is currently a 404.

---

## 4. Objections and answers

Answers are written for Darrell to use in replies. They're honest about limits.

| # | Objection (as people will put it) | Answer |
|---|---|---|
| 1 | "Dragy already has leaderboards." (It does: per-car pages on godragy.com.) | "Use Dragy, we're built on it. We add the 4.0T context Dragy doesn't track: turbo, fuel, tune, DA, and a check that the time fits the build. The B5 S4 crowd on Audizine said it themselves: until Dragy can search by make, model and year, 'it's tough to find what people have done' ([Audizine B5 S4 Dragy Results Thread](https://www.audizine.com/threads/b5-s4-dragy-results-thread.907936/))." *Don't knock Dragy. Their users are our users.* |
| 2 | "We already have the sheet." | "Yes, and it's the start of ours, with credit. The difference is that you add your own run and it's checked automatically, so the sheet maintainer doesn't have to type everyone's times." (Only say "with credit" after D4 permission. Otherwise: "rows stay unnamed until the driver claims them.") |
| 3 | "Screenshots can be photoshopped." | "True, and we don't pretend otherwise. We check every time against the car's power and show anything implausible as Held. Anyone can report a time, and a datalog beats a screenshot." (Spec edge case 5: pixel-edit detection is out of scope for v1, an accepted risk.) |
| 4 | "DA, slope and the road change everything." | "That's why DA is on every row and the board shows the setup. We don't adjust your time. We show what conditions it was set in." (Don't claim DA correction. The product doesn't do it.) |
| 5 | "60-130 is street racing. Mods will pull this." | "Times come from the same Dragy runs people already post here. We don't ask, or show, where a run happened." **This is the objection most likely to get a post removed.** See decision needed below. |
| 6 | "Why does it want my email?" | "It doesn't, to try it. You only sign in to rank publicly or share your link, so your runs follow you across devices. We never show your email." (True once D10 + P0-03 ship.) |
| 7 | "Is this a tuner ad? Who's paying?" | "Nobody, at launch. No paid placement and no affiliate money on the board" (D5-A recommended, **not yet decided**. Don't say this until Darrell picks D5). |
| 8 | "My name's on there and I didn't ask." | "Sorry, here's the remove link, it takes effect at [X]." (P1-03. Darrell owns the inbox.) |
| 9 | "Only 13 ranked times? That's nothing." | "It's every 4.0T 60-130 on the community sheet. It grows when you add yours." The honest small number is part of the pitch. Never pad it. |

---

## 5. What I need from Darrell

- **Street-use stance (new, before any public post).** Forums such as Audizine generally prohibit promoting street racing (to confirm, Darrell should read each forum's rules page before posting). Options: (a) add a line to the run form and terms: "Log runs from closed courses, roll-race events or the strip," which Marcus can fit into `bizdev/legal/terms.md`; (b) say nothing. **I recommend (a).** It's what AsyncRacing does ("Only closed-course runs count. Public roads are never scored", [asyncracing.com](https://asyncracing.com/learn/what-is-a-good-60-130-time)), and it gives forum mods a reason to leave our post up.
- **D6** for the pitch wording. **D5** before objection 7 is usable.
