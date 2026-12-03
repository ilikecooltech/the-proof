# Handle registration checklist (for Darrell to do himself)

Owner: **Darrell** (do it yourself; no agent registers, logs in or holds credentials) · Drafted by Dani 2026-11-29
Approved basis: D-S1 (handle set), D-S2 (ownership and security), D6 = A ("The Proof", `the/proof`, theproof.build).
Time: about 2 hours in one sitting. Do every platform the same day, so a half-claimed set doesn't tip off a squatter.

**Rules for this session**
- Don't post anything yet. P1 is the first post (`drafts/P1-manifesto.md`), after every account is claimed and has its avatar.
- Don't follow, DM or comment from the brand accounts.
- Don't buy a handle or contact anyone who holds one.
- Don't connect any third-party scheduling or "growth" app.

---

## Step 0. Before you register anything (about 30 min)
- [ ] **Password manager** ready (one vault, yours alone). Every account below gets a unique generated password of 20+ characters.
- [ ] **Authenticator app** on your phone (any TOTP app; one that backs up to an encrypted account is safer if you lose the phone).
- [ ] **The account email.** Pick one and use it for every platform:
  - **Preferred: a domain mailbox**, e.g. `social@theproof.build`. It needs a real mailbox (Google Workspace, Zoho, Fastmail etc.) on the theproof.build DNS. A forward-only alias works, but then recovery depends on the inbox it forwards to. If you use one, secure that inbox the same way.
  - **Otherwise: a new dedicated Gmail**, e.g. `theproofbuild@gmail.com` (check it's free). Don't use your personal inbox, so the brand can be separated later.
- [ ] **Secure the email first.** It's the master key to every account below. Turn on 2-Step Verification with the authenticator app (or a passkey). Save its backup codes in the password manager. Set a recovery email or phone you control.
- [ ] **Your personal Facebook account** (Meta requires a person to create a Page): turn on 2FA with the authenticator app (Settings → Accounts Center → Password and security → Two-factor authentication), and save its recovery codes.
- [ ] **Check availability yourself, signed out**, by visiting each URL: `instagram.com/theproofbuild`, `facebook.com/theproofbuild`, `x.com/theproofbuild`, `youtube.com/@theproofbuild`, `tiktok.com/@theproofbuild`, `reddit.com/user/theproofbuild`. Note the results in the table below before choosing fallbacks.

## Step 1. Choose the handle set (the fallback rule)
Primary everywhere: **`theproofbuild`**. Don't use `proofbuild` or `proof.build`: they read as the domain we don't own (runbook §4).

| Platform | Primary | Fallback 1 | Fallback 2 | Available? (you fill in) | Final |
|---|---|---|---|---|---|
| Instagram | @theproofbuild | @theproof.build | @the.proof.build | | |
| Facebook Page | /theproofbuild | /theproof.build | /theproofbuildhq | | |
| Threads | inherits the IG handle | — | — | automatic | |
| X | @theproofbuild | @theproof_build | @theproofHQ | | |
| YouTube | @theproofbuild | @theproof.build | @theproof_build | | |
| TikTok | @theproofbuild | @theproof.build | @theproof_build | | |
| Reddit (reserve only) | u/theproofbuild | u/theproof_build | — | | |

**Rule:**
1. If `theproofbuild` is free on **Instagram and Facebook** (the two active accounts), use it everywhere it's free. Use a platform's fallback only where the primary is taken.
2. If it's taken on Instagram, take IG's first free fallback. Then use that **same** handle on every other platform where it's allowed, so people only need to remember one. X and Reddit don't allow dots, so use the `_` form there.
3. If both IG fallbacks are taken too, stop and tell Dani. Don't improvise a handle. We'll pick one that still matches the domain.

## Step 2. Names, bio, links (copy and paste)

**Display name**
| Platform | Name field |
|---|---|
| Instagram | `The Proof · Audi 4.0T times` (the IG name field is searchable, so the suffix helps 4.0T owners find it; IG limits name changes, so get it right once) |
| Facebook Page | `The Proof` · Category: **App page** (or "Software" if App page isn't offered) |
| X, YouTube, TikTok, Threads | `The Proof` |
| Reddit | No display name needed (reserve only) |

**Bio.** Use the beta version now and switch to the launch version on public launch day (D1 = A). The approved bio in the plan has a "log your run" CTA, which is the launch version. During the private beta there's no signup CTA (plan §2a). **Darrell: say if you'd rather use the launch version from day one.**

| Version | Text | Length |
|---|---|---|
| **Beta (use now)** | `Audi 4.0T builds and 60-130 times, with receipts. Private beta, built in public. ↓ theproof.build` | 97 |
| **Launch** | `Audi 4.0T builds and 60-130 times, with receipts. Log your Dragy run. See where you'd place. ↓ theproof.build` | 109 |
| **TikTok (80-character limit)** | Beta: `Audi 4.0T 60-130 times, with receipts. Private beta. ↓ theproof.build` · Launch: `Audi 4.0T 60-130 times, with receipts. ↓ theproof.build` | 69 / 55 |
| **YouTube description** | Beta bio now (launch bio later) + `Every time on The Proof says what it is. Verified means an unedited Dragy screenshot or a matching datalog, and the time passes a plausibility check. Community-sheet times are marked as sheet times. Typed-in times are claims.` | — |
| **FB Page "About"** | Same as the YouTube description. | — |
| **Reddit** | Leave empty (reserve only). | — |

Lengths fit IG (150), X (160), Threads (150) and the FB Page intro (101). The launch bio (109) is over the FB intro limit, so on launch day the FB intro uses: `Audi 4.0T builds and 60-130 times, with receipts. Log your Dragy run. ↓ theproof.build` (86).

**Website / link field (UTM'd, so PostHog can tell bio traffic apart)**
| Platform | Link |
|---|---|
| Instagram | `https://theproof.build/?utm_source=instagram&utm_medium=social&utm_campaign=bio` |
| Facebook Page | `https://theproof.build/?utm_source=facebook&utm_medium=social&utm_campaign=bio` |
| Threads | `https://theproof.build/?utm_source=threads&utm_medium=social&utm_campaign=bio` |
| X | `https://theproof.build/?utm_source=x&utm_medium=social&utm_campaign=bio` |
| YouTube (channel links) | `https://theproof.build/?utm_source=youtube&utm_medium=social&utm_campaign=bio` |
| TikTok (if the website field is offered) | `https://theproof.build/?utm_source=tiktok&utm_medium=social&utm_campaign=bio` |

**Hold the FB and X links until the OG image is regenerated (P1-07).** Those platforms unfurl links, and today's card says "PROOF.BUILD" with a retired "✓ PROVEN" chip. IG, Threads, TikTok and YouTube channel links don't show a big preview, so they're fine now.

## Step 3. Avatar and banner (Theo builds these from the specs; you upload)
Theo's design (plan §1.2): **avatar** = the orange slash `/` (or `t/p`) in `#FF6A16` on `#0A0A0C`, centred, kept inside the middle 70% so the circle crop doesn't clip it. **Banner** = the full `the/proof` wordmark (IBM Plex Mono 600, white, orange slash) + `Claims are free. Times aren't.` in Titillium Web + `theproof.build` in `#FF6A16`, on `#0A0A0C`. No car photos, no plates, no names.

Upload sizes (as of my last check; the upload dialog is the final word, so follow it if it differs):
| Platform | Avatar file to supply | Banner / cover to supply | Safe-zone note |
|---|---|---|---|
| Instagram (Threads inherits) | 1080x1080 PNG | none | Shown as a circle at about 110 px |
| Facebook Page | 1080x1080 PNG | 1640x624 PNG (desktop shows about 851x315) | Mobile crops the sides: keep text in the middle 1200x500 |
| X | 1080x1080 PNG (shown at 400x400) | 1500x500 PNG | The avatar covers the bottom-left on mobile: keep text right of centre |
| YouTube | 1080x1080 PNG (minimum 800x800) | 2560x1440 PNG, under 6 MB | Text only in the centre 1546x423 (the area every device shows) |
| TikTok | 1080x1080 PNG | none | Circle crop |
| Reddit | 1080x1080 PNG (optional) | skip | Reserve only |

Theo: export one 1080x1080 avatar and three banners (FB 1640x624, X 1500x500, YT 2560x1440), all in `growth/assets/` once built.

## Step 4. Register, in this order
The order follows Meta's dependencies (Page before the IG link) and the value of each handle (IG and FB first).

1. [ ] **Instagram.** Sign up with the account email (not phone). Handle per Step 1. Switch to a **Professional → Business** account (Settings → Account type and tools). Add the name, beta bio, avatar and website link.
2. [ ] **Facebook Page.** From your personal FB account (Step 0): Pages → Create → name "The Proof", category App page. Set the username per Step 1. Add the avatar, cover and About text. Leave the website field for after the OG regen.
3. [ ] **Meta Business Suite / Business portfolio** (`business.facebook.com`):
   - Create a business portfolio named "The Proof". Use the account email as the business email.
   - Add the FB Page and the Instagram account as assets. Link IG to the Page (in Business Suite settings or IG → Accounts Center).
   - **People: you are the only person, with full control.** Add no partners, no agencies, nobody else.
   - Security Center: turn on **"Require two-factor authentication" for everyone** in the portfolio.
4. [ ] **Threads.** In the Threads app, sign in with the IG account. The handle is inherited. Set the profile to public and add the bio.
5. [ ] **X.** Sign up with the account email. Set the handle per Step 1, the name "The Proof", the beta bio and the avatar/banner. Leave the website for after the OG regen.
6. [ ] **YouTube.** Sign in with the Google account for the account email (the Gmail, or a Google account created on the domain address). Create a channel ("The Proof"), set the handle per Step 1, the avatar, banner and description. Choose the option that creates a **channel with a business or other name** (a Brand Account), so ownership can be transferred later. You stay the only Primary owner, with no managers added.
7. [ ] **TikTok.** Sign up with the account email. Set the handle, name, TikTok bio and avatar. Switch to a **Business account** (Settings → Account), which uses the commercial music library only (plan §3.1).
8. [ ] **Reddit (reserve only).** Sign up with the account email. Usernames **can't be changed later**, so check the spelling. Don't post, comment, or join subs from it. Your community posts go out from **your own** Reddit account with disclosure (D-S3).
9. [ ] **Verify the email** on every account (click each confirmation link).

## Step 5. Lock down each account (do it right after creating it)
For **every** account above:
- [ ] Turn on 2FA with an **authenticator app**, not SMS. SMS can be hijacked by SIM-swap. If a platform only offers SMS or email, choose email (to the secured account email). Add a passkey too where the platform offers one.
- [ ] **Save the recovery / backup codes** in the password manager entry for that account. Also keep one offline copy (printed, or an encrypted file not on the same phone).
- [ ] Turn on **login alerts** (new device / new location) to the account email.
- [ ] Record in the password manager: platform, handle, account email, date created, 2FA method, where the codes are kept.
- [ ] A phone number for recovery is OK if the platform insists, but never as the 2FA method.
- [ ] Check the connected apps / sessions list is empty apart from you.

Platform pointers (menu names change; search the settings for "two-factor" if these move):
| Platform | Where 2FA lives |
|---|---|
| Instagram / Threads / Facebook | Accounts Center → Password and security → Two-factor authentication → Authentication app |
| Meta business portfolio | Business settings → Security Center → Two-factor authentication: "Everyone" |
| X | Settings → Security and account access → Security → Two-factor authentication → Authentication app (SMS 2FA is paid-only on X; the app method is free) |
| YouTube | It's the Google account: myaccount.google.com → Security → 2-Step Verification |
| TikTok | Settings → Security → 2-step verification (choose the authenticator app if offered, otherwise email) |
| Reddit | User settings → Safety and privacy (or Account) → Two-factor authentication |

## Step 6. After registration (5 min)
- [ ] Tell the team **only the final handles** (not emails, not passwords). Dani updates the drafts and the plan's handle table. Priya gets the final handles for the reserved-handle list in `specs/share-links-and-public-profiles.md` (`theproof`, `theproofbuild`, `proof`, `official`, `support`, plus any fallback you used).
- [ ] Nobody else gets a login. If Theo ever needs to schedule posts, add him as a limited-role person in Business Suite at that time, as a separate decision. Not now.
- [ ] Consent log created and stored privately (`growth/consent-log-template.md`), before any post that features a person.
- [ ] Then post P1 (`drafts/P1-manifesto.md`).
