# P3. Claim vs Log explainer: "Same 4.9. One counts."

Owner: Dani (draft) · Theo (voice, label copy, recording) · Darrell (publishes) · Status: **FINAL DRAFT, not posted**
Phase: days 20-30, private beta (or the first week of launch if the gate slips). Series: Claim vs Log.
Source: `growth/social-growth-plan.md` §4 P3. Label copy: `ux/evidence-labels.md` §2, §5, §6.

> ## GATED ON THE P0-04 LABELS
> Publish only when the chips below are live in the product exactly as shown, and Theo has signed off the final label copy. Social must never show a label the product doesn't.

## Gates (all must be true before Darrell publishes)
- [ ] **P0-04 shipped.** The chip set from `ux/evidence-labels.md` §2 and the edited-after-OCR warning from §5 are live on prod, and Sofia's acceptance checks §9 #2-#6 pass.
- [ ] **BUG-001 and BUG-002 closed** (`qa/bugs.md`). Otherwise a video URL still turns a run "✓", and the post is false.
- [ ] **Spelling matches.** Theo's spec still renders the chip as `✓ LOG · DRAGGY`. This post (and all social) says **Dragy**. Either P1-07 changes the UI to `✓ LOG · DRAGY` before recording, or the recording shows "DRAGGY" while the caption says "Dragy", and owners will notice. **Recommendation: hold P3 until the UI says DRAGY.**
- [ ] **D3 fallback A wording.** User runs don't rank at launch. The screen shows `UNRANKED FOR NOW` / `would place #N (unranked)` (spec §5 row 7b, §6), and the copy below says "would place", never "ranks" or "ranked", for a user's run.
- [ ] Recorded on a **preview deploy or prod with a test account**, not the demo build (BUG-021: the demo serves `DEMO_LEADERBOARD`, not the synced board). Use a test profile name like `demo_rs7`. Use a Dragy screenshot Darrell owns or has written permission to use (log it in the consent log).
- [ ] Theo has checked voice and visuals. No in-post link (beta).

## What the post must not say
- That a timeslip is verified or ranked. It isn't under D2 (Jun, 2026-11-29). P3 doesn't mention slips at all.
- That a video link verifies anything. Video is `▲ CLAIM · VIDEO`, supporting only.
- That anything is "ranked" for a user run. Say "would place #N (unranked)".
- "Proven". That word is retired (`ux/evidence-labels.md` §0).

## Psychology notes (2026-11-29, `growth/marketing-psychology-plan.md` §2.4)
- **Loss framing, honestly:** "Edit it: back to claim" is a true consequence, shown before save with a one-tap Restore. We never dramatise it ("lose your verification!").
- **Authority of evidence:** the post lets the labels argue, so owners can point to it instead of arguing themselves. That's what the save CTA offers (it's useful to them, so it's a fair reciprocity ask).
- **Curse of knowledge:** "plausibility check" is glossed in plain words in every variant. The FB post keeps the term once so it matches the product.
- **The tip line ("enter your mods before you import")** is there because of the constraint in the psychology plan §1.1: the check uses the build you've entered, and once P0-04 ships (which this post is gated on) the run's car snapshot is frozen at save, so adding parts afterwards doesn't re-check it. The line is true under P0-04 with or without GP-1. If Priya rejects GP-1 and the check changes basis, re-check the line before publishing.

---

## Instagram Reel (20 s, screen recording, no voiceover)

**Caption**
```
Same 4.9. One counts.

Typed in by hand: ▲ CLAIM. It saves, it's labelled, it doesn't count.

Imported from a Dragy screenshot, left alone, and the time makes sense for the build: ✓ LOG. It shows where it would place on the 60-130 board.

Change the time after the import and it goes back to a claim. You get a warning before you save, and a button to put the screenshot's numbers back.

A video link on its own is still a claim. It's supporting evidence, not proof.

Tip: enter your mods before you import. The check compares your time with what your build should run.

That's the whole system. Save this for the next comment-section argument.

#audi40t #rs7 #s8 #dragy #60130
```

**On-screen beats (burned-in captions in quotes; app labels exactly as the product renders them)**
| Time | Screen | Caption overlay |
|---|---|---|
| 0-2 s | Title card | "Same 4.9. One counts." |
| 2-6 s | Run form: type `4.90` by hand, consequence block shows `▲ CLAIM · WON'T RANK`, button reads **Save as claim** | "Typed in: claim." |
| 6-11 s | Import a Dragy screenshot, fields fill in, consequence shows `UNRANKED FOR NOW` · "Would place #N (unranked)." Save. The run card shows `✓ LOG · DRAGY` | "Unedited Dragy screenshot: verified." |
| 11-16 s | Edit the time `4.90 → 4.80`. Block flips to `▲ EDITED · WON'T RANK`, field hint `SCREENSHOT READ 4.90`, then tap **Restore 4.90** | "Edit it: back to claim." |
| 16-20 s | Board: pinned "you" row `WOULD PLACE #N · UNRANKED · USER RUNS DON'T RANK YET` and the wordmark | "That's the whole system." |

- Use whatever time the real screenshot shows. "4.9" in the hook is illustrative. If the screenshot reads 5.12, the hook stays "Same 4.9" only if a 4.9 screenshot is used. Otherwise change the hook to match, e.g. "Same 5.1. One counts."
- `#N` is whatever the product shows on the day. Never edit it in post.
- **Cover alt text:** "Title card: Same 4.9. One counts. Screen recording of the/proof app comparing a typed-in claim with a verified Dragy import."
- **Accessibility:** turn on IG auto-captions as well as the burned-in text. The beats table is the transcript. Paste it into the FB/YouTube description if cross-posting.

---

## Facebook Page post (upload the same video natively, not as a link)
```
Same 4.9. One counts.

On The Proof, every time carries a label:
▲ CLAIM: typed in by hand, or edited after the screenshot was read, or backed only by a video link. It saves, it doesn't count.
✓ LOG · DRAGY: imported from an unedited Dragy screenshot, and the time makes sense for the car's power or trap speed (the plausibility check).

A ✓ run shows where it would place on the 60-130 board. Edit the number after import and you'll get a warning before it saves as a claim.

Enter your mods before you import: the check compares your time with what your build should run.

That's the whole system.
```
- Add the transcript (beats table captions) as the video description, for accessibility.

---

## X / Threads (under 280 characters, with the video)
```
Same 4.9. One counts.

Typed in by hand: ▲ CLAIM.
From an unedited Dragy screenshot, with a time that fits the build: ✓ LOG, and it shows where it would place.
Edit the time after import: back to claim, with a warning first.

That's the whole system.
```
- About 250 characters. Confirm in X's counter (the glyphs may count double).
- Video alt text on X (Media → Add description): use the cover alt text above.

---

## Visual brief for Theo
- **Format:** 1080x1920 vertical, 20 s, 30 fps. Screen-record at 375 px wide (the iPhone viewport Sofia tests on) and scale it into a 1080 px frame with 48 px side margins on `#0A0A0C`. No phone mockup chrome.
- **Captions:** Titillium 700, about 64 px, white, in the top third (y 220-520), clear of the IG bottom UI (bottom 340 px) and right-rail icons (right 140 px).
- **Highlights:** a 2 px rounded outline around the chip being discussed. Its colour and style match the chip's meaning: **dashed** `--line-control #60607E` for ▲ CLAIM / EDITED (claims are uncoloured, v4 V2 = A), solid `--verify` for ✓ LOG. Never put a green or yellow outline on a claim.
- **Title card (0-2 s) and the Reel cover:** "Same 4.9." in white `--readout #FFFFFF` Plex Mono 600 (it's a number, so white; v4 V1 = A). If the cover shows the chips, `▲ CLAIM` is grey `#B4B4CC` with a dashed `#60607E` border and `✓ LOG · DRAGY` is green, solid. "One counts." in white Titillium. Wordmark bottom-left.
- **No music**, or the commercial library only. No voiceover, so the post works muted.
- **Privacy in the recording:** test account only. Blur any email, any real driver name on the board (unless cleared under D4), the device status bar, and any notification. If the Dragy screenshot shows location or GPS map tiles, crop or blur them.
