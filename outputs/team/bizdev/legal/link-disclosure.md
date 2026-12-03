> **DRAFT: needs legal review. Do not publish as is.**
> Drafted by Marcus (BizDev) for Darrell, 2026-11-29. P0-09. This is not legal advice.
> There are two versions below. **Version A** is the one to publish if D5 = A (no revenue at launch, which is the current recommendation). **Version B** replaces it only if affiliate links or paid listings are ever switched on. Delete whichever isn't used, and the reviewer notes, before publishing.

---

# Version A: no revenue (publish at launch if D5 = A)

# How parts links work on [PRODUCT NAME]

**We don't earn anything from the parts links on [PRODUCT NAME].** No vendor, tuner or brand pays us, and none of the links carry an affiliate or referral tag.

**What happens when you click.** The link opens the vendor's website in a new tab. We record that the click happened (which part, brand, listed price and link) so we can see which parts people are interested in. That record isn't tied to your name or email. Once you're on the vendor's site, their terms and privacy policy apply. See our [Privacy Policy](./privacy-policy.md).

**Where the link goes.** We point to the vendor's own product page wherever one exists. When a vendor has no page for your exact car or part, we link to their search or category page and label it that way. Prices are what we last saw listed, and they can change. Check fitment and price with the seller before you buy.

**How parts are recommended.** A "Recommended" badge comes from the data: what's actually on logged builds and leaderboard cars, and where the part fits your build's next stage. A "Curator pick" is chosen by us, by hand, for editorial reasons, and it's labelled that way. No one pays for either.

**What no one can buy.** No vendor, tuner or sponsor can pay for or influence a leaderboard position, a "verified" label, the verification rules, a "Recommended" badge or a "Curator pick".

**If this changes**, we'll update this page *before* any paid or tagged link goes live, and label those links where they appear.

Questions: [CONTACT EMAIL]
Last updated: [DATE]

---

# Version B: if affiliate links are enabled (only after D5 changes)

# How parts links work on [PRODUCT NAME]

**Some parts links on [PRODUCT NAME] are affiliate links.** If you click one and buy something, the seller may pay us a commission. It doesn't cost you anything extra. Links that earn us money are marked **[LABEL, e.g. "affiliate link" or "we may earn a commission"]** next to the link.

[IF ANY AMAZON LINKS:] As an Amazon Associate, we earn from qualifying purchases.

**Commissions never decide what you see.**
- The leaderboard, the "verified" label and the verification rules are never paid for. A vendor can't buy a rank, a badge or a change to what counts as evidence.
- "Recommended" is calculated from build and leaderboard data, in the same way whether or not a part has an affiliate link. We don't rank, sort or recommend parts by commission.
- Where two links exist for the same part, we [show the vendor's own page first / show all of them], whether or not they pay us.
- [IF PAID LISTINGS:] Paid vendor or shop listings are labelled **"Sponsored"** and appear only in [AREA], never in the leaderboard or inside a build recommendation.

**What happens when you click.** The link opens the seller's site in a new tab. We record that the click happened, as described in our [Privacy Policy](./privacy-policy.md). An affiliate link adds a tag that identifies *us* to the seller so they can credit the sale. It doesn't send them your name or email.

**Our current partners:** [LIST OF PROGRAMMES, kept up to date]

Questions: [CONTACT EMAIL]
Last updated: [DATE]

---

## Notes for the reviewer (delete before publishing)

**Why the "no revenue" version still needs to exist.** The app already tracks `affiliate_click` (`src/App.jsx`, the props are slot, variant, brand, price and url). The event name alone could lead a user, or a vendor reading our network calls, to assume we're being paid. A plain "we don't earn from these" statement heads that off, and it builds credit for later.

**Items for legal review:**
1. **FTC Endorsement Guides (16 CFR Part 255, revised 2023)** and the FTC's ".com Disclosures" guidance. If Version B goes live, the disclosure must be *clear and conspicuous* and *next to the link*, not only on this page. Counsel should approve the in-line label and where it sits on the part sheet at 375px. Theo would own the visual (in `ux/`).
2. **Programme terms.** Each affiliate network (for example AvantLink, ShareASale/Awin, Impact, CJ, or a vendor's in-house programme) has its own required disclosure wording and rules on price display and trademarks. Many forbid showing "last seen" prices that differ from the live price. Read these before joining; joining is Darrell's call. **Nobody on the team signs up for anything.**
3. **Product ratings: please check before publish.** The code comment at `src/App.jsx:1937-1939` says catalog star ratings "are no longer surfaced in the UI", but `App.jsx:4082-4083` (variant card) and `App.jsx:4579` (part sheet meta row) still render `★ {rating}`. Those ratings (for example APR 4.9, COBB 4.7) have no stated source in the catalog. Showing unsourced star ratings next to outbound vendor links is a consumer-protection risk: the FTC's rule on consumer reviews and testimonials (16 CFR Part 465, in force since October 2024) targets misleading review and rating displays. And once any link earns money, the risk is far worse. **Recommendation:** Jun either removes the stars from the UI (matching the comment) or labels them with their source. Jun to confirm; I haven't changed any code. Some catalog notes also quote review counts (for example `App.jsx:1241`, "5.0/5.0 rating across 14 reviews"), which should be sourced or cut.
4. **"Curator pick".** This is editorial, and the copy says so. If a curator pick is ever given to a partner, it becomes a material connection and must be disclosed at the pick. The product rule is that it never is.
5. **Recording clicks.** The privacy draft discloses this. Confirm that the wording is consistent with whatever consent model is chosen for PostHog (privacy draft, reviewer note 2).
6. **Vercel Hobby plan is non-commercial** (migration plan §12 #7). Version B, or any paid listing, needs a paid Vercel plan first. That's a business rule, not a legal one, but it is a precondition.
