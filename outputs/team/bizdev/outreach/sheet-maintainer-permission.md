# D4: Permission request to the sheet maintainer, and the follow-up note for drivers

Drafted by Marcus for Darrell to edit and send, 2026-11-29. **Nothing has been sent and nobody has been contacted.**
Product name stays `[PRODUCT NAME]` until D6.

---

## Before you send: who and where

**Who maintains the sheet: not publicly identified.** The sheet (`docs.google.com/spreadsheets/d/1TDiEgneJfZaGbl3e6lSyOnUFGZA8ljMi`, "Audi 4.0T Drag Racing Leaderboard") loads view-only. It has no visible credit line, submission form, licence or contact link. A web search for the title found no thread or group that names the maintainer. The nearest public places are Audizine threads for C7 times, for example "C7 S6/S7/RS7 1/4 Mile and 60-130 Thread" (https://www.audizine.com/forum/showthread.php/560512). I didn't try to identify the person behind the Google account, and I won't.

**Recommended routes, in order:**
1. **Where you got the link.** You found the sheet somewhere: a forum post, a Facebook/Instagram group or a chat. Reply to, or message, whoever posted it, through that platform's own messaging and from your own account. This is the best route because it's where the maintainer already chose to share it.
2. **Ask in public**, if you don't know who posted it. A short post in the 4.0T community you're active in (or the Audizine C7 thread above): *"Does anyone know who keeps the Audi 4.0T Drag Racing Leaderboard sheet? I'd like to ask their permission for something I'm building."* Don't link the product yet (D1: private beta).
3. **Last resort:** Google's "Request edit access" box on the sheet does send a note to the owner, but it reads like asking to edit their sheet. Use it only with a one-line "not asking to edit, I'd love to reach you about permission to credit your sheet. How can I contact you?"

Whichever route you use: **no rows with real names go public before the maintainer replies.** Until then the D4 default applies (car + tuner, "Driver (unclaimed)"). Private beta invites are fine, but the board they see should already use the default.

---

## Message 1: full version (forum PM / email / long DM)

**Subject:** Your 4.0T leaderboard sheet: asking permission and offering credit

Hi [name or handle],

I'm Darrell. I own a [your car] and I've been building a small tool for 4.0T owners called [PRODUCT NAME]. You plan your build, log your runs, and see how you stack up against cars with similar parts. Your "Audi 4.0T Drag Racing Leaderboard" sheet is the best record of what these cars actually run. Thank you for keeping it going.

I should have asked before I started using it. I've been using the rows (car, mods, tuner, 60–130 and 1/4-mile times) as the starting point for the leaderboard in the app. Before anyone else sees it, I'd like your permission, and I'd like to credit you properly.

What I'm asking:
1. **OK to show the sheet's rows** in the app's leaderboard.
2. **How you'd like to be credited.** My plan is a line on the board: "Source: Audi 4.0T Drag Racing Leaderboard, maintained by [your name/handle, or just the sheet]", linking to your sheet. Happy to word it however you like, or to leave your name off.
3. **Your call on names.** Whatever you decide, any driver can have their name removed or corrected with one tap or an email, and I'll act on it within [7] days. If you'd rather I didn't show names at all, rows will show just the car and tuner, with "Driver (unclaimed)" until the owner claims their row.

How it works, so there are no surprises:
- **Private beta first.** The first people to see it will be the drivers already on your sheet and a few other 4.0T owners. It doesn't go public until they've had a look.
- **Verified means evidence.** A new run only counts as verified if it's backed by an unedited Draggy screenshot reading or a matching datalog, and the numbers pass a plausibility check. A video link supports a run but doesn't verify it on its own. Runs that can't be checked are shown as held, not ranked. Rows from your sheet are labelled as coming from your sheet, so they aren't passed off as verified by us.
- **Verified runs submitted in the app may rank next to your sheet's rows.** If you'd prefer your rows kept separate from app submissions, tell me and I'll do that.
- **Nobody can pay for rank.** It's free, and no vendor or shop can buy placement on the board.

If you're up for it, I'd love you to see it before the drivers do. I'll send you a private link. And if you'd rather I didn't use the sheet at all, just say so, no hard feelings. I'll take the rows down.

Thanks either way,
Darrell
[PRODUCT NAME] · [CONTACT EMAIL, a Darrell-owned project address]

---

## Message 2: short version (DM / character-limited)

Hi [name], are you the one who keeps the Audi 4.0T Drag Racing Leaderboard sheet? Thank you for it. I'm building a free 4.0T build and leaderboard app and used the sheet as its starting data. I should have asked first, so I'm asking now: could I show the rows with credit and a link to your sheet? Any driver can remove their name in one tap, and drivers not cleared show as "Driver (unclaimed)". It's a private beta for the drivers on the sheet first. New runs only count as verified with an unedited Draggy reading or a datalog, and nobody can pay for rank. Happy to send you a private preview, or take it all down if you'd prefer. – Darrell

---

## If the maintainer replies

| Reply | What we do | Backlog |
|---|---|---|
| **Yes, with credit** | Attribution line on the board, wording as agreed and linked to the sheet. Darrell records the date and wording in DECISIONS D4. Send Note A to drivers. | P0-08 AC (2), P1-03 |
| **Yes, but no names** | Car + tuner, "Driver (unclaimed)" for every row. Attribution line stays. Send Note B. | P0-08 AC (3) |
| **Keep sheet rows separate from app runs** | Tell Jun. It's a D3 scope change (a separate tab or label for sheet rows). | D3 |
| **No** | Remove the sheet rows. The board launches with app runs only (D4 option C). Don't argue the point. | D4 → C |
| **No reply by [DATE, e.g. 10 days]** | The D4 default stays for every row. One polite follow-up at most. | D4 default |

---

## Note A: to drivers, after the maintainer agrees

Send it through the same channel they use in the community. Don't look up personal contact details.

> Hi [name/handle], your [car] is on the Audi 4.0T Drag Racing Leaderboard sheet. With [maintainer's handle or "the sheet maintainer"]'s OK, I'm using that sheet as the starting board in [PRODUCT NAME], a free build planner and leaderboard for 4.0T cars. It's a private beta right now, for the people on the sheet first.
>
> Your row shows **[car, tuner, time as it appears]**, credited to the sheet.
> - **Happy to be named?** Nothing to do. Or claim your row to add your build and log new runs.
> - **Rather not?** Reply "remove" and your name comes off within [7] days. Your row will show as "Driver (unclaimed)".
> - **Something wrong?** Tell me and I'll fix it.
>
> New runs rank only with an unedited Draggy reading or a datalog, and nobody can pay for rank. Here's your private beta link if you'd like a look: [INVITE LINK]
> – Darrell

## Note B: to drivers, if names aren't cleared

> Hi [name/handle], I'm building [PRODUCT NAME], a free build planner and leaderboard for 4.0T cars. It starts from the community 4.0T leaderboard sheet. Your car is on it, but **your name isn't**: the row shows only **[car, tuner, time]** as "Driver (unclaimed)". If you'd like it under your name, claim it here: [INVITE LINK]. If not, you don't need to do anything. Private beta, free, and nobody can pay for rank. – Darrell

---

### Checks before sending (Darrell)
- [ ] The "Remove my name" route exists (P1-03) or there is a working [CONTACT EMAIL] you'll actually check. **Don't promise [7] days unless you can meet it.**
- [ ] The board in the beta build already shows the D4 default for uncleared rows (P0-08 AC 3).
- [ ] The privacy policy section 3 wording matches what you tell the maintainer.
- [ ] Your personal email/phone isn't in the signature. Use a project address.
- [ ] Note A/B only: some "drivers" on the sheet are shops (e.g. Level Performance). Contact them through their public business channel. They're a natural tuner partner as well (pipeline).
