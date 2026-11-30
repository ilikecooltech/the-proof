> **DRAFT — needs legal review. Do not publish as is.**
> Drafted by Marcus (BizDev) for Darrell, 2026-11-29. P0-09. This is not legal advice.
> Placeholders are in `[BRACKETS]`. The product name stays a placeholder until D6 is decided.
> The notes for the reviewer at the bottom are not part of the policy. Delete them before publishing.

# Privacy Policy

**[PRODUCT NAME]** · [SITE URL, currently theproof.build]
Last updated: [DATE]
Operated by: [LEGAL NAME OF OPERATOR / ENTITY], [COUNTRY / STATE]
Contact for privacy questions and removal requests: **[PRIVACY CONTACT EMAIL, a Darrell-owned address]**

## The short version

- You can use [PRODUCT NAME] without giving us your name or email. Your build and runs are saved under a random ID that your browser creates.
- If you sign in, we store your email so you can get back to your data from any device. We don't show your email to anyone and we don't sell it.
- Your profile, build and runs are **private unless you make your profile public**. A public profile can be seen by anyone who has the link.
- Most leaderboard rows come from a community spreadsheet. If your name is on the board and you want it removed, email us. See "Leaderboard names" below.
- If you import a Draggy screenshot, we send the image to an AI service, which reads the numbers off it. We don't keep the image.
- We use PostHog analytics to see which features people use. We have switched off automatic click recording.
- Clicking a parts link takes you to another company's website, and we record that the click happened. See our [Link Disclosure](./link-disclosure.md).

## 1. What we collect, and why

| What | When | Why we need it | Where it goes |
|---|---|---|---|
| **A random device ID** (a UUID stored in your browser's `localStorage` as `proof-user-id`) | The first time you open the app | It keeps your garage, build and runs together before you sign in, and it links your analytics events to the same anonymous visitor | Your browser. Our database ([Supabase]) as the owner of your rows. Our analytics provider (PostHog) as your visitor ID |
| **Email address** | Only if you sign in with a magic link | Sends the sign-in link, and lets you get your data back on another device | Our authentication and database provider ([Supabase]). It is stored on your profile record and never shown publicly |
| **Profile details**: display name, car, year, colour, nickname, tuner, a free-text note, and whether your profile is public | When you fill in or save Profile | Shows your build and, if you choose, your public page | Our database |
| **Build data**: installed parts and wishlist | When you choose parts | Saves your build and works out recommendations and conflicts | Our database |
| **Run data**: date, run type, times, splits, speeds, density altitude, surface, fuel, tyres, notes, and any video link you paste | When you log a run | Shows your times, works out where you would place, and checks the run is plausible | Our database |
| **Draggy screenshots** | Only if you use "Import from Draggy" | The image is reduced in size in your browser and sent to an AI service ([Anthropic]), which reads the times and speeds off it and fills in the run form for you | Sent through our server to [Anthropic] to be read. **We don't store the image.** [CONFIRM AT PUBLISH: if P0-04 ships as specified, we keep the extracted numbers and a fingerprint (hash) of the image so it can't be submitted twice, but not the image] |
| **Datalog files** (.csv / .txt) | Only if you attach one | Reads the 60–130 time and splits from the log | **Your browser reads the file. It isn't uploaded.** We save the file name, its size and the values taken from it, together with the run |
| **Part likes** | When you like a part | Shows like counts for each part | Our database |
| **Usage analytics**: pages viewed, when you leave a page, and named in-app actions such as "vehicle saved", "run logged" (with run type and times), "datalog attached" and "parts link clicked" (with the part, brand, price and link) | While you use the app | Shows us which features work and where people get stuck | PostHog (US cloud). We have turned off automatic capture of clicks and typing. PostHog also receives standard technical data from your browser: IP address, browser and device type, the page address and the referring site. [CONFIRM: whether IP/GeoIP capture is disabled in the PostHog project settings] |
| **App preferences**: fuel type, power goal, whether your runs are ranked, custom features, dismissed tips, your part likes | When you change them | Remembers your settings | Your browser's `localStorage` only |
| **Server logs** | Any request | Security and debugging | Our hosting provider ([Vercel]) |

We don't collect payment information. Nothing on [PRODUCT NAME] is paid at the moment.

We don't knowingly collect anything else. Please don't put sensitive personal information in free-text notes.

## 2. What is public

- **Private is the default.** Your profile, build and runs are visible only to you until you switch your profile to public.
- **When your profile is public**, anyone with the link can see your display name, car, build and the runs we show on public profiles (including any video link you added). Your email is never shown.
- **Leaderboard.** [CONFIRM AT PUBLISH, depends on D3/P0-04:] Runs that pass verification may appear on the public leaderboard with your display name, car and build details. If you switch your profile back to private or sign out, your runs come off the public board. They are hidden, not deleted.
- Like counts are shown as totals. We don't show who liked a part.

## 3. Leaderboard names from the community sheet

Some leaderboard rows are based on the community spreadsheet "Audi 4.0T Drag Racing Leaderboard". [IF THE MAINTAINER AGREES: We show these rows with the maintainer's permission and credit the sheet on the board.] Where we haven't been able to confirm that a driver is happy to be named, we show only the car and tuner and list the driver as **"Driver (unclaimed)"**.

**If you are on the board** and want your name removed, corrected or claimed, email [PRIVACY CONTACT EMAIL] or use the "This is me / remove" link on your row once it's live. We aim to act within [7] days.

## 4. Who we share data with

We don't sell your personal information and we don't share it for advertising. We use these service providers, and each one sees only what it needs to do its job:

- **[Supabase]**: sign-in emails and the database.
- **[Vercel]**: website hosting and the server function that forwards Draggy screenshots.
- **[Anthropic]**: reads Draggy screenshots. [CONFIRM current terms: commercial API inputs are not used to train models by default, and the retention period.]
- **PostHog**: product analytics.

We may also disclose information if the law requires it, or to protect the safety of users or the integrity of the leaderboard (for example, when investigating a disputed time).

**Parts links.** When you click a parts link you leave [PRODUCT NAME]. The vendor's own privacy policy applies from then on. [IF AFFILIATE LINKS ARE ADDED, D5:] Some links may carry a tracking tag so the vendor can tell that the sale came from us. That tag identifies us, not you.

## 5. Cookies and browser storage

We use your browser's `localStorage` to keep your device ID and preferences. PostHog stores its own identifier in your browser (in a cookie and/or `localStorage`) so that it can count visits. We don't use advertising cookies. [LEGAL: decide whether a consent banner is needed for EU/UK visitors before PostHog loads.]

To clear everything stored on your device, clear this site's data in your browser settings. Before you sign in, doing this permanently separates you from the build and runs saved under your old device ID.

## 6. How long we keep data

- Account, profile, build and run data: until you delete it or ask us to.
- Draggy screenshots: not stored by us. The AI service receives each image only to read it.
- Analytics: [PostHog project retention setting, CONFIRM].
- Server logs: according to our hosting provider's standard retention.

## 7. Your choices and rights

- **Make your profile private** at any time in Profile.
- **Delete a run** from your Times list.
- **Delete your account and all your data**: email [PRIVACY CONTACT EMAIL] from the address you sign in with. We aim to finish within [30] days. (There isn't a self-serve delete button yet.)
- **Access, correct or export your data**: email us and we'll send you a copy.
- Depending on where you live (for example under GDPR in the EU/UK, or CCPA/CPRA in California), you may have further rights, including the right to object and the right to complain to a regulator. [LEGAL: confirm applicability and add the required wording.]

## 8. Children

[PRODUCT NAME] is not intended for anyone under [16]. We don't knowingly collect data from children. If you think a child has signed up, contact us and we'll delete the account.

## 9. Security

Access to your data is restricted to your account. [CONFIRM AT PUBLISH: only once P0-07 (database access rules) is verified.] No system is perfectly secure. If a breach affects your data, we'll tell you as the law requires.

## 10. International transfers

Our providers may process data in the United States and elsewhere. [LEGAL: transfer mechanism wording if serving EU/UK users.]

## 11. Changes

If we change this policy in a way that matters, we'll update the date at the top. If you've signed in, we'll also let you know in the app [or by email].

## 12. Contact

[LEGAL NAME OF OPERATOR] · [POSTAL ADDRESS, if required] · [PRIVACY CONTACT EMAIL]

---

## Notes for the reviewer (delete before publishing)

What each claim rests on in the code as of 2026-11-29 (`src/App.jsx`, uncommitted working tree on `leaderboard-sync`):

| Claim | Evidence |
|---|---|
| Device ID in localStorage | `getUserId()` L66–69, key `proof-user-id` |
| Device ID sent to PostHog | `posthog.identify(getUserId())` L5255 |
| PostHog config | L17–25: `api_host us.i.posthog.com`, `capture_pageview`, `capture_pageleave`, `autocapture:false`, `person_profiles:"identified_only"` |
| Email magic link | `sb.auth.signInWithOtp` L5548 |
| Email stored on the profile row | `profiles.upsert({... email: authUser?.email ...})` L5557–5562. **It must not be readable publicly.** P0-07 / the identity spec require RLS to exclude `email` from public reads. Until that's verified, the "never shown publicly" claim isn't guaranteed |
| Run fields stored | `runs.insert` L5700–5706 (datalog metadata packed into `note`) |
| Run details sent to PostHog | `track("run_logged", {...})` L5682–5695 (times, DA, fuel, surface, model). These aren't PII, but the policy discloses them |
| `affiliate_click` props | L5595–5597: slot, variant, brand, price, url |
| Draggy image goes to Anthropic | `fetch("/api/parse-draggy")` L5782 → `api/parse-draggy.js` forwards to `api.anthropic.com/v1/messages`. The image is only held in React state (`draggyImage`) and isn't written to Supabase |
| Datalog stays local | `attachDatalog` L5600–5615 reads the file with `file.text()`. Only name, size and derived values are stored |
| Other localStorage keys | `proof-power-goal`, `proof-fuel`, `proof-rank-runs`, `proof-custom-features`, `proof-activation-nudge`, `proof-liked-parts` |
| Tables | `runs`, `builds`, `profiles`, `part_likes`, `admin_picks`, `leaderboard` |

**Items for legal review:**
1. **Jurisdiction and entity.** Who is the data controller (Darrell personally or an entity)? This decides the GDPR/UK GDPR and CCPA wording, and whether a postal address is required.
2. **Consent for analytics.** PostHog sets a browser identifier before any interaction. EU/UK ePrivacy rules may require opt-in consent first, which means a banner or cookieless mode.
3. **Republishing names from the sheet.** The legal basis for showing third-party names that weren't collected from those people (legitimate interest + attribution + opt-out). This sits with D4 and is consistent with it.
4. **Anthropic as a processor.** Confirm the current commercial terms on training and retention before stating them.
5. **Children's age threshold** (13 for COPPA versus 16 for some EU states).
6. **The security sentence** must not be published until P0-07 is verified.
7. **The account-deletion promise** is a manual process for now (the identity spec makes self-serve deletion P1). Darrell needs to be able to meet the stated time frame.
