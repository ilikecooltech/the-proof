> **DRAFT for Darrell to edit and send. Nothing has been sent.** Marcus, 2026-11-29. D4 = A, with B as the default.
> Placeholders are in `[BRACKETS]`. The product name stays `[PRODUCT NAME]` until D6.

# D4: Permission and attribution request to the "Audi 4.0T Drag Racing Leaderboard" maintainer

## First: who to send it to (this needs you)

I couldn't find a public owner or maintainer for the sheet. The sheet itself (`docs.google.com/spreadsheets/d/1TDiEgneJfZaGbl3e6lSyOnUFGZA8ljMi`, cited at `src/App.jsx:138`) is view-only and shows no owner name, contact line, submission form or credit (checked 2026-11-29). Web searches for the sheet's title turn up no forum thread that hosts it. The 4.0T threads on Audizine and the Audi Revolution dragstrip database are separate, older efforts. **You got the `.xlsx` from somewhere, and that place is the right channel.** In order of preference:

1. **Where you found the sheet** (a group post, forum thread or DM link). Reply there, or message the person who posted it, using that platform's normal messaging. This is a public contact route because they shared the sheet in that space.
2. **Ask in that community who maintains it**, using the "community post" version below. It doesn't name any driver.
3. **Ask a business named on the board** (for example a tuning shop, through its public business contact page) whether they know the maintainer. Only use businesses' published contact routes, never a driver's personal account.
4. **Google Sheets "Request access" button: last resort.** It shows the owner your Google account name and email, and it asks for *edit* access, which isn't what we want. Only use it if you're happy to share that address. Use the short version, and switch to a project address first if you have one.

Don't email drivers individually before the maintainer replies. The board shows "Driver (unclaimed)" for anyone not cleared (D4 = B default), so nothing is lost by waiting.

---

## Version 1: direct message or email to the maintainer (primary)

**Subject:** Your 4.0T leaderboard sheet: OK to credit it on a new site?

Hi [NAME / HANDLE],

I'm Darrell, and I'm building [PRODUCT NAME] ([SITE URL]), a free build planner and times board for Audi 4.0T owners. You plan your parts, log your 60-130 and quarter-mile runs, and see where you'd place against cars built like yours.

Your "Audi 4.0T Drag Racing Leaderboard" sheet is the best record of what these cars actually run, and I've used it as the starting data for the board. Before I share the site any further, I'd like your OK, and to credit you properly. Specifically:

1. **Permission** to show the rows from your sheet (car, tuner, turbo, fuel, supporting mods, times, DA and driver name) on the board.
2. **Credit, the way you want it.** By default it's a line on the board reading "Source: Audi 4.0T Drag Racing Leaderboard, maintained by [your name/handle]", with a link to the sheet. Or no name, if you'd prefer.
3. **Driver names.** Anyone who hasn't agreed is shown only as car + tuner, with the driver as "Driver (unclaimed)", until they claim their row. Every row will carry a "remove my name" link, and I'll act on removal requests within [7] days. If you'd rather I show *no* driver names at all for now, that's fine too.
4. **Featured builds (a separate yes/no):** if your own car is on the sheet, are you OK with it being named on the site's "Featured builds" shelf, with its build details? A yes to the board doesn't mean a yes here, and you can say no to one and yes to the other.

What I won't do: change your times, sell the data, or let anyone pay to rank. Times from the sheet are labelled as coming from the sheet, and they're kept separate from runs that have been checked on our side.

If it's useful, I'm happy to send you any corrections people submit, or to link back so new runs end up in your sheet as well. And if you'd rather I didn't use the sheet at all, just tell me and I'll take the rows down.

You can see what it looks like before anyone else does: [PREVIEW LINK]. Any questions, reply here.

Thanks for keeping this going. The community wouldn't have a real benchmark without it.

Darrell
[PRODUCT NAME] · [SITE URL] · [PROJECT CONTACT EMAIL]

---

## Version 2: short note (fits the Google "Request access" message box, or a first DM)

Hi, I'm Darrell, building [PRODUCT NAME] ([SITE URL]), a free 4.0T build and times board. I'd like your permission to show rows from this sheet, with credit to you and a link back, and with a "remove my name" option for every driver. I don't need edit access, just a way to reach you. Could you reply to [PROJECT CONTACT EMAIL]? Thanks.

---

## Version 3: community post (to find the maintainer; no driver names)

> Who maintains the "Audi 4.0T Drag Racing Leaderboard" sheet? I'm building a free 4.0T build planner and times board ([SITE URL]). I'd like to ask permission to use the sheet and credit it properly before I share the site. If that's you, or you know who it is, please reply or message me. Thanks.

---

## Replies and what we do with each

| Reply | Action | Owner |
|---|---|---|
| Yes, names and credit | Attribution line plus link on the board, "remove my name" on every row. Mark D4 cleared for all sheet rows. P0-08 AC (2) | Darrell confirms. Jun builds, Theo writes the copy |
| Yes, but no driver names | Keep car + tuner, all drivers "unclaimed". Drivers claim their rows themselves | Same |
| Yes, but no credit | No maintainer name. Keep a neutral "community sheet" source line, because a source line is still needed for evidence labels (`SHEET`) | Same |
| No | Remove the sheet rows before any promotion (D4 = C for those rows). Tell Dani, because the launch plan changes | Darrell |
| No reply in [14] days | Launch on the D4 = B default (car + tuner, "Driver (unclaimed)"), with a source line and a removal route. Follow up once | Darrell |

| Any answer to item 4 (Featured builds) | Log it as its **own** consent-log row with `post_ref = in_app_featured`, plus `ok_name`, `ok_build_details` and `credit_as` (`growth/consent-log-template.md`). Board clearance (D4) never implies featured consent (D11 Q1). No answer means not featured by name; the shelf may use "Driver (unclaimed)" only to reach its minimum of 3 (D11 Q2) | Darrell (private log; the repo holds only the consent id, `specs/featured-builds.md`) |

**The same item-4 line goes in every per-driver claim message** (the "This is me / remove" follow-ups, `growth/marketing-psychology-plan.md` §2.9), and is logged the same way.

**Keep a copy** of whatever permission you get (a screenshot or saved email), with its date. Counsel may want it (privacy draft, reviewer note 3).

## Legal flags
- The legal basis for republishing third-party names collected by someone else is in the privacy draft, reviewer note 3. The maintainer's permission covers the *compilation*, but it doesn't amount to each driver's consent. That's why every row keeps a removal route.
- Facts such as times generally aren't copyrightable in the U.S., but a curated compilation can carry thin protection, and the EU has database rights. Asking resolves both questions in practice. Counsel to confirm if the maintainer says no.
