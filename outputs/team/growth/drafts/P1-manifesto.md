# P1. Handle launch / manifesto: "Claims are free. Times aren't."

Owner: Dani (draft) · Theo (voice and visuals) · Darrell (publishes) · Status: **FINAL DRAFT, not posted**
Phase: days 1-7 of the private beta (D1 = A). Name per D6 = A: "The Proof", wordmark `the/proof`.
Source: `growth/social-growth-plan.md` §4 P1.

## Gates (all must be true before Darrell publishes)
- [ ] All handles registered and avatars set (`handle-registration-checklist.md`). P1 is the first post on every account.
- [ ] Theo has checked voice and visuals.
- [ ] **No in-post link.** This is a beta post with no signup CTA (plan §2a). Bio links are fine (see "Links" below).
- [ ] Before the bio link goes live, check the OG card. `public/og-image.png` still says "PROOF.BUILD" and shows the retired "✓ PROVEN" chip (`ux/evidence-labels.md` §0), so any link preview contradicts this post. If P1-07 (OG regen) hasn't landed, post P1 anyway: IG bio links don't unfurl. But leave the FB Page and X website fields empty until the regen ships.

## Accuracy notes (why the copy reads the way it does)
- The caption says "the rule we're building to" because the live site doesn't enforce it yet. P0-04 isn't shipped, and BUG-001/BUG-002 in `qa/bugs.md` still let a video URL "verify" a run. Saying the rule is already live would be false, and any owner who follows the bio link could prove it.
- The caption never says "ranked". Under D3 fallback A, user runs show "would place #N (unranked)" at launch.
- Community-sheet rows can rank but are never called verified, so the copy is about what gets the ✓, not about what "counts on the board".
- Slips aren't mentioned. Under D2, an OCR'd timeslip isn't verified evidence (Jun, 2026-11-29).

## Psychology notes (2026-11-29, `growth/marketing-psychology-plan.md` §2.1)
- **Curse of knowledge:** "plausibility check" is our word, not the scene's. Each variant now says it plainly ("the time has to make sense for the car's build"). The FB post keeps the term once, in brackets, so it matches P3 and the product.
- **Open loop (Zeigarnik / mere exposure):** the IG CTA names the next post, so following has a reason. It's conditional (see the caption notes).
- **Unity / similarity:** an optional `[IF TRUE]` line on FB says the founder runs a 4.0T. It stays out unless it's true.
- **Not used:** urgency ("limited beta spots"), counts of any kind, and "join the community". We have nothing real to count yet.

---

## Instagram: 3-slide carousel (1080x1350)

**Caption**
```
Claims are free. Times aren't.

the/proof is a build planner and a 60-130 board for the Audi 4.0T.

One rule: a time only gets the ✓ when there's a log behind it. That means an unedited Dragy screenshot or a matching datalog, and the time has to make sense for the car's build. Everything else is labelled for what it is: a claim.

That's the rule we're building to. We're opening it to a few owners first and building it in public here: what ships, what breaks, what we fix.

Follow for the build log. First up: a bug we caught in our own board.

#audi40t #rs7 #rs6 #s8 #dragy
```
- Hashtags: 5, all scene-relevant. Darrell, check that each one is actually used by 4.0T owners before posting, and drop any that aren't. No generic tags (#carsofinstagram etc.).
- Tag nobody. No drivers, tuners or the sheet maintainer (consent comes first, plan §5).
- **"First up: a bug we caught in our own board"** promises P2. Keep it only if P2's gates (P0-06 live on prod, BUG-001 and BUG-023 closed) will be met within about two weeks of P1. Otherwise end on "Follow for the build log." An open loop we don't close costs more trust than it gains.

**Slides**
| # | On-slide text | Alt text |
|---|---|---|
| 1 | `Claims are free.` / `Times aren't.` + `the/proof` wordmark | "Text on a near-black background: Claims are free. Times aren't. Below it, the wordmark the/proof with an orange slash." |
| 2 | `Typed in by hand` → `a claim.` / `Unedited Dragy screenshot or matching datalog, and the time makes sense for the build` → `verified.` | "Two lines compared. A time typed in by hand is a claim. A time from an unedited Dragy screenshot or a matching datalog, where the time makes sense for the car's build, is verified." |
| 3 | `Audi 4.0T · 60-130` / `Opening to a few owners first.` / `Building it in public.` / `theproof.build` | "Text: Audi 4.0T, 60-130. Opening to a few owners first. Building it in public. theproof.build." |

---

## Facebook Page post (same 3 images as an album, or slide 1 alone)

```
Claims are free. Times aren't.

The Proof is a build planner and a 60-130 board for the Audi 4.0T: S6, S7, RS6, RS7, A8 and S8.

One rule: a time only gets the ✓ when there's a log behind it. That means an unedited Dragy screenshot or a matching datalog, and the time has to make sense for the car's build (we call that the plausibility check). Typed-in times are claims, and they're labelled that way.

[IF TRUE: Built by Darrell, who runs a [YEAR MODEL] himself.]

That's the rule we're building to. We're opening it to a few owners first. This Page is the build log: what ships, what breaks, what we fix.
```
- **The `[IF TRUE]` line:** include it only if Darrell owns a 4.0T, and name the actual car. Otherwise delete it. Don't replace it with a vaguer "we're enthusiasts" line.
- **No link in the post** (beta). Add alt text to each image (same as IG) under Edit photo → Alt text.
- The model list matches the 4.0T entries in `MODELS` (`src/App.jsx:193-198`). The app also lists A6/A7 2.0T and 3.0T, but those aren't 4.0T cars and are left out on purpose. If `MODELS` changes before publish day, update this line to match.

---

## X / Threads (one post, under 280 characters)

```
the/proof: a build planner and 60-130 board for the Audi 4.0T.

One rule: a time only gets the ✓ when there's a log behind it. An unedited Dragy screenshot or a matching datalog, checked against the car's build.

Opening it to a few owners first. Building in public.
```
- About 265 characters. Confirm in X's counter.
- Attach slide 1 (X shows 4:5 images uncropped in the timeline), with the alt text from slide 1.
- Threads: post the same text, or the longer FB text (Threads allows 500 characters).
- Pin this post on X and Threads, and pin it as the first post on the IG grid.

---

## Links (bio only, not in the post)
| Platform | Bio / website link |
|---|---|
| Instagram (website field) | `https://theproof.build/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Facebook Page (website field) | `https://theproof.build/?utm_source=facebook&utm_medium=social&utm_campaign=bio` |
| X (website field) | `https://theproof.build/?utm_source=x&utm_medium=social&utm_campaign=bio` |
| Threads (inherits from IG) | `https://theproof.build/?utm_source=threads&utm_medium=social&utm_campaign=bio` |

`utm_campaign=bio` is a new value next to the plan's `beta|launch|…`. It keeps standing bio traffic separate from per-post traffic. PostHog records it as `$initial_utm_campaign` with no code change (`funnel.md` §UTMs).

---

## Visual brief for Theo
- **Format:** 3 slides, 1080x1350 (4:5). Export PNG plus a JPG under 1 MB for FB.
- **Background:** `--bg #0A0A0C`. 1px hairline frame in `#22222E`, 48 px inset. Inner safe margin 96 px all sides (IG crops grid previews to about 3:4 in the centre).
- **Type:** hero lines in Titillium Web 700, about 120 px, white. Labels and the `Audi 4.0T · 60-130` line in IBM Plex Mono 600, uppercase, letter-spacing .08em, `--text-3 #9494B0`.
- **Colour = meaning (keep the app's rules):**
  - Slide 1: "Times aren't." stays white. (v4: numbers are white too; yellow `--caution` is only the ▲ flag, and there's no flag in P1.)
  - Slide 2: the word "claim." uncoloured in `--text-2 #B4B4CC`, with a dashed `#60607E` underline, not a chip (v4 V2 = A: claims get no colour). The word "verified." in `--verify #00E887`, with a ✓ glyph before it. **No app chips** (`✓ LOG · …`, `▲ CLAIM`). Those labels haven't shipped (P0-04), and social must never show a label the product doesn't.
  - Slide 3: `theproof.build` in `--action #FF6A16`. It's the only orange on the carousel apart from the wordmark slash.
- **Wordmark:** `the/proof`, IBM Plex Mono 600, white, slash `#FF6A16` (`App.jsx:7516-7533`). Bottom-left on slides 1 and 3, about 56 px tall.
- **No** car photos, no plates, no driver names, no screenshots of the board (the live board still shows retired labels).
- **Contrast:** all text pairs are from `ux/evidence-labels.md` §8 and pass AA. Avoid `--text-3` below 24 px on slide 3.
