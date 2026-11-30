# UX spec: Share links and public profile (P0-02)

Owner: Theo · Builds on: `specs/share-links-and-public-profiles.md` (Priya), `specs/account-identity-and-data-ownership.md` · Builder: Jun · Tester: Sofia
Status: **Ready for build once P0-03 lands.** `{Name}` below = **The Proof** (D6 = A, resolved). Full naming rules: `ux/brand-naming-copy-pass.md`.

Where this differs from or adds to Priya's spec, it's marked **[adds]**.

---

## 0. What's wrong today (from code, 2026-11-29)

| # | Where | Problem | Fixed by |
|---|---|---|---|
| 1 | `App.jsx:6666`, `6709`, `6774` | Handle is `name/model`, computed, not stored. Copied URL 404s. | §2, §3 |
| 2 | `App.jsx:4812`, `4881` (PublicPageSheet footer) | **[adds]** A second **Copy link** writes `theproof.build/@name/model` with no scheme, and works even when the profile is private. No toast, no event. | §3.4: one copy action, one URL builder |
| 3 | `App.jsx:6718-6723` | "Show my build publicly" flips immediately. No consequence stated (breaks the consequence-before-submit rule). | §3.2 |
| 4 | `App.jsx:4809-4810`, `6656` | **[adds]** Public "Best 60–130" is the fastest run of any kind, in green. A typed claim shows as the headline on a public page. | §4.2: ranked best only, with evidence label |
| 5 | `App.jsx:6688` | **[adds]** Profile "60–130" stat falls back to the model estimate with no "est" marker. | `ux/whp-and-likely-times.md` §5 |
| 6 | `App.jsx:4880` | Footer logo reads `PROOF.BUILD`. | Covered by `ux/brand-naming-copy-pass.md` (P1-07). |

---

## 1. Owner states in Profile

Profile → **Public page** section. One row group, top to bottom: handle, visibility switch, copy link. The state machine:

| State | Condition | Handle row | Visibility switch | Copy button |
|---|---|---|---|---|
| **A. Anonymous** | `is_anonymous` (no email linked) | `Sign in to get your link` (row, chevron). Opens the existing sign-in form. Fires `sign_in_requested {from:"share"}`. | Disabled look, `aria-disabled="true"`. Sub: `Sign in first. Public builds need an account.` Tapping it opens sign-in. | `Sign in to share` → opens sign-in |
| **B. Signed in, private, no handle** | email-linked, `public=false`, `handle=null` | `theproof.build/@{suggested}` in `--text-3`, sub `Your link, once you go public` | Off | `Make public to share` → §3.2 |
| **C. Signed in, private, has handle** | `public=false`, `handle` set | `theproof.build/@{handle}` in `--text-3`, sub `Not live. Shows "No public build" to anyone who opens it.` | Off | `Make public to share` → §3.2 |
| **D. Public** | `public=true`, `handle` set | `theproof.build/@{handle}` in `--text`, sub `Live · Edit` (Edit opens §2) | On | `Copy link` (enabled) |
| **E. Saving** | toggle/handle write in flight | unchanged | `aria-busy="true"`, thumb at target position, pill at 50% fill | disabled (`aria-disabled`) until resolved |
| **F. Save failed** | Supabase error | unchanged | reverts to previous position | unchanged. Inline error under the group, `role="alert"`: `Couldn't save. Check your connection and try again.` + `Retry` text button |

Rules
- The **Preview** row (`Preview what others see`) stays in all states. In A–C it opens the preview with a banner at the top of the sheet: `Preview only. This page isn't public yet.` (`--text-2` on `--surface-raised`, 1px `--line-strong` bottom, 10px mono caps; v4: neutral, since yellow is only the ▲ flag).
- The share card's **Copy link** (`App.jsx:6770`) and the preview sheet's footer **Copy link** (`4881`) render the **same component** with the same state as the Profile copy button. In A–C the sheet footer button reads `Make public to share` and runs §3.2.

---

## 2. Handle field

Opened from `Edit` in state D, or automatically as step 1 of §3.2 when `handle=null`.

Layout (375px): label above, input with a fixed `@` prefix inside the field, helper below. Field height 44px, 12px horizontal padding, prefix in `--text-3`.

```
Your handle
[ @ darrell_franklin              ]
theproof.build/@darrell_franklin
```

| State | Helper text (12px, below field) | Colour | Save |
|---|---|---|---|
| Untouched (suggested) | `theproof.build/@{value}` | `--text-3` | enabled |
| Typing, valid format, checking | `Checking…` | `--text-3` | disabled |
| Available | `Available · theproof.build/@{value}` (no ✓: ✓ and green mean a verified run, v4 §10.1 #2) | `--text-hi` | enabled |
| Taken | `@{value} is taken. Try @{value}_2.` (suggestion is a button that fills it) | `--danger` | disabled |
| Bad format | `3–24 characters: lowercase letters, numbers or _` | `--danger` | disabled |
| Reserved | `@{value} is reserved. Pick another.` | `--danger` | disabled |
| Editing an existing live handle | Persistent second line: `Old links to @{old} stop working when you change this.` | `--text-hi` (v4: no yellow without a ▲) | — |

- Input: `autocapitalize="none" autocorrect="off" spellcheck="false" inputmode="text"`. Lowercase as typed (don't reject uppercase, convert it).
- Availability check debounced 400 ms after last keystroke. Helper line has `aria-live="polite"`.
- `<label for>` wired; helper is `aria-describedby` on the input; on error set `aria-invalid="true"`.
- Buttons: `Save handle` (primary) and `Cancel`.

---

## 3. Going public (consequence before submit)

### 3.1 Trigger
Any of: turning the visibility switch **on**, tapping `Make public to share`, or the sheet footer button in A–C.

### 3.2 The consequence step
An **inline panel** expands directly under the visibility switch (not a modal: it stays in reading order and works at 375px without a scroll trap). Focus moves to the panel heading (`tabIndex=-1`).

```
┌ Make your build public? ─────────────────────────┐
│ Anyone with your link can see:                   │
│  · your name and handle (@darrell_franklin)      │
│  · your car, tuner and installed parts           │
│  · your verified and held runs, labelled         │
│ Never shown: your email.                         │
│ Your build also appears in Builds.               │
│                                                  │
│ [ Make public ]   Not now                        │
└──────────────────────────────────────────────────┘
```

Copy, exactly:
- Heading: `Make your build public?`
- Body: `Anyone with your link can see:` then the three bullets above, then `Never shown: your email.` then `Your build also appears in Builds.`
- If `handle=null`, the handle field (§2) is shown inside the panel above the buttons with the suggestion prefilled. `Make public` is disabled until the handle is valid.
- Primary: `Make public`. Secondary (text button): `Not now`.

Bullet 3 must say "verified and held", not "ranked", because under the D3-A fallback nothing of theirs is ranked, but verified runs still show. Claims are **not** listed as visible, because the public page doesn't show them (§4.2). If Priya decides claims should appear on public pages, add the bullet `· times you typed in, marked ▲ CLAIM`.

Visuals: panel `--surface-raised`, 1px `--line-strong`, `--r-card`, 14px padding, 10px between bullets. Primary is `--action` fill with `--on-action` text (6.90:1). It's an action button, so not green.

On `Make public`: write handle + `public=true` (state E), then collapse the panel and show the toast `Public. Your link is live.` and move focus to `Copy link`. Fire `profile_public_toggled {public:true}`.
On `Not now`: collapse, switch stays off, focus returns to the switch.

### 3.3 Going private
Turning the switch **off** needs no confirmation (it reduces exposure), but say what happens. Toast: `Private. Your link now shows "No public build".` Ranked runs leave the public board at next load (verification spec, edge case 10). Add a second toast line only if the user has a ranked run: `Your runs are off the board until you go public again.`

### 3.4 Copy link
- One URL builder: `https://theproof.build/@${handle}` (lowercase). No other string anywhere copies a link.
- On success: existing `role="status"` toast `Link copied`. Remove the `✓` glyph in today's string (`App.jsx:6774`) or wrap it `aria-hidden`. Fire `share_link_copied`.
- Clipboard blocked or unavailable: show the URL in a read-only, pre-selected input under the button with `Copy failed. Press and hold to copy.` Don't fail silently (today's `catch {}` does).
- If `navigator.share` exists (mobile), the button label stays `Copy link`, and a secondary `Share…` icon button (`aria-label="Share link"`) opens the native sheet. Fire `share_link_copied {method:"native"}`.

---

## 4. Visitor view (`/@handle`)

Full screen, reuses PublicPageSheet content. No bottom nav (it's not the visitor's garage). The header bar shows the wordmark only.

### 4.1 Layout, 375px, top to bottom
1. Header bar (existing, 48px), wordmark links to `/`.
2. `<h1>` = display name (Titillium 700, 28px, `--text-hi`). Above it, the handle `@darrell_franklin` (10px mono, `--text-3`).
3. Car line: `2019 Audi RS7 · APR · Daytona Grey` (13px, `--text-2`). Driver from the unclaimed sheet (D4 default): never applies here, because a visitor view only exists for a signed-in owner.
4. Stats row, 3 cells: **Best 60–130** · **WHP** · **Mods**. Best 60–130 rules in §4.2.
5. Tabs `Build` / `Runs (N)`: real `role="tablist"`, `role="tab"`, `aria-selected`, `aria-controls` (fixes audit S6 for this surface).
6. Content list.
7. Sticky footer CTA (56px, safe-area padded): `Plan your own 4.0T build →` (visitor) or `Edit profile` (owner, detected by `auth.uid() = profile.user_id`).
8. Below the CTA, in the scrolling area: `Times marked ✓ LOG were checked by {Name}. How we verify ›` (link opens the same explainer text as the board header, `ux/evidence-labels.md` §4).

All chips on this page are the shared `EvidenceChip` from `ux/evidence-labels.md` §2 (same text, colours, sr sentences). Don't restyle them here.

Desktop (≥ 900px): content column max 640px centred; stats row stays 3 across; footer CTA becomes an inline button under the stats, not sticky.

### 4.2 What shows as "Best 60–130"
- The owner's fastest **verified** run (evidence `draggy_ocr` or `datalog`, plausible). Shown in `--readout` (white; v4 V1 = A, the chip is the only green), 2 dp, with the chip `✓ LOG · DRAGY` or `✓ LOG · DATALOG` under it. Under the D3-A fallback this is still the right number: it's verified, just not ranked. Add the sub `would place #N (unranked)` (evidence-labels §6).
- If they have no verified run but have a held run: `—` with sub `1 held run` (`--caution`).
- If they have only claims, or nothing: `—` with sub `No verified run yet` (`--text-3`). (Singular since 2026-11-29, to match P0-14 and `ux/honest-stats-copy.md` §4.)
- **Never** a claim time, never the model estimate.
- Runs tab: verified and held runs only, each with its chip (`✓ LOG · DRAGY`, `▲ HELD · DRAGY`). Claims are listed in the owner's own Times, not here. Footer line when claims exist: `{N} claimed times not shown`.

### 4.3 States

| State | Visual | Copy | Focus / a11y |
|---|---|---|---|
| **Loading** | Skeleton: handle bar 80×10, name bar 200×28, car bar 240×13, 3 stat blocks 96×48, 4 list rows 100%×44. `--surface` blocks on `--bg`, no shimmer under `prefers-reduced-motion`. | Visually none. SR: `aria-busy="true"` on main and a polite live region `Loading build`. | Document title `Loading · {Name}` |
| **Found** | §4.1 | Title `{display name} · {car} · {Name}` | Focus starts at top; skip link to `#main` works |
| **Not found** (unknown or private, identical) | Centred block, 40% from top. | `<h1>No public build at @{handle}</h1>` · body `It may be private, or the link may be mistyped.` · primary `Plan your own 4.0T build →` · text link `Go to {Name}` | Title `Not found · {Name}`. Must render **byte-identical** for unknown and private (Sofia: compare DOM). |
| **Error** (network / Supabase) | Same block layout | `<h1>Couldn't load this build</h1>` · body `Check your connection and try again.` · primary `Retry` (refetch, back to Loading) · text link `Go to {Name}` | Focus moves to `<h1>` on render. Retry keeps focus on itself while loading. |
| **Owner viewing own link** | Found + a top banner (`--surface-raised`, `--text-2` 11px; v4: blue is only "computed for your car"): `This is your public page.` | CTA `Edit profile` | — |
| **Owner viewing own link while private** | Not found layout, but banner `Only you can see this message. Your page is private.` + button `Make public` (runs §3.2) | — | The anon/visitor DOM must not include this; it's gated on the owner session. |

Handle in URL with capitals: normalise silently (`replaceState`). `/@` alone: app root.

### 4.4 Visitor with their own local build (edge case 6)
No change to their garage. The footer CTA reads `Back to your garage →` instead of `Plan your own…` when a local vehicle exists.

---

## 5. Microcopy table (final)

| Key | Copy |
|---|---|
| `share.signin_row` | Sign in to get your link |
| `share.switch_label` | Show my build publicly |
| `share.switch_sub_off` | Appears in Builds and at your link |
| `share.switch_sub_anon` | Sign in first. Public builds need an account. |
| `share.copy` | Copy link |
| `share.copy_private` | Make public to share |
| `share.copy_anon` | Sign in to share |
| `share.copied` | Link copied |
| `share.copy_failed` | Copy failed. Press and hold to copy. |
| `share.public_on` | Public. Your link is live. |
| `share.public_off` | Private. Your link now shows "No public build". |
| `share.confirm_h` | Make your build public? |
| `share.confirm_cta` | Make public |
| `share.confirm_cancel` | Not now |
| `handle.label` | Your handle |
| `handle.taken` | @{h} is taken. Try @{h}_2. |
| `handle.format` | 3–24 characters: lowercase letters, numbers or _ |
| `handle.reserved` | @{h} is reserved. Pick another. |
| `handle.rename_warn` | Old links to @{old} stop working when you change this. |
| `visitor.cta` | Plan your own 4.0T build → |
| `visitor.cta_returning` | Back to your garage → |
| `visitor.cta_owner` | Edit profile |
| `visitor.notfound_h` | No public build at @{h} |
| `visitor.notfound_body` | It may be private, or the link may be mistyped. |
| `visitor.error_h` | Couldn't load this build |
| `visitor.error_body` | Check your connection and try again. |
| `visitor.best_none` | No verified run yet |

---

## 6. Accessibility specs

- Visibility control stays `role="switch"` with `aria-checked`; its accessible name is the label + sub (`aria-describedby` the sub).
- Focus order in Profile → Public page: Preview row → Handle row/Edit → Visibility switch → (consequence panel: heading → handle field → Make public → Not now) → Copy link → Share….
- Visitor view focus order: skip link → wordmark → tabs → tab panel items → How ranking works → footer CTA.
- All text pairs used: `--text-hi`/`--bg` 19.3:1 · `--text-2`/`--bg` 9.74:1 · `--text-3`/`--bg` 6.71:1 · `--text-3`/`--surface` 6.42:1 · `--readout`/`--bg` 19.78:1 · `--verify`/`--surface` 11.63:1 · `--caution`/`--surface` 12.88:1 · `--danger`/`--surface` 5.44:1 · `--on-action`/`--action` 6.90:1. All pass 4.5:1.
- Targets ≥ 44×44 (existing floor rule, `App.jsx:3068`). Add `.pfx-copy`, `.handle-suggest` and `.pub-retry` to that list.

---

## 7. Acceptance checks (Sofia)

1. Anonymous user: every share control routes to sign-in; nothing is copied.
2. Private, signed in: no control on any surface copies a URL. The PublicPageSheet footer button shows `Make public to share`.
3. Turning public shows the consequence panel **before** any write (network tab: no `profiles` update until `Make public`).
4. `Make public` with an empty or invalid handle is disabled and says why.
5. Copied text is exactly `https://theproof.build/@<lowercase handle>`, from all three copy buttons.
6. Clipboard denied: URL field appears with fallback copy. No silent failure.
7. Unknown handle and private handle: identical DOM in the Not-found state.
8. Visitor "Best 60–130" never shows a claim or a model estimate (seed a user with a 4.50 claim and a 5.10 Dragy run: page shows 5.10 `✓ LOG · DRAGY`).
9. Owner on own private link sees the owner-only banner; incognito on the same URL does not.
10. Keyboard: Tab reaches every control in §6 order with a visible `--focus` ring (white 2px, 2px offset); consequence panel receives focus when it opens and returns it on `Not now`.
11. 375px: no horizontal scroll; sticky CTA doesn't cover the last list row (bottom padding = CTA height + 16px).
12. Events: `share_link_copied` once per copy; `public_profile_viewed` once per visitor-view load, no raw handle or name in props.
