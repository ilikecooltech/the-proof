# Spec: Share links and public profiles (P0-02)

Owner: Priya · Builder: Jun · States/copy: Theo · Tester: Sofia · Status: **Spec'd, ready once P0-03 (identity) lands. Handles need a stable owner.**

## Problem
- Profile → **Copy link** writes `https://theproof.build/@${handle}` (`src/App.jsx:6774`).
- That URL returns **HTTP 404** (checked `curl -I https://theproof.build/@test`, 2026-11-19). `vercel.json` has no SPA rewrite, so the runbook's assumption that it "loads the app root" is no longer true.
- `handle` is computed as `name/model` (`App.jsx:6667`). It contains a `/`, isn't unique, isn't stored, and changes when the user renames themselves.
- Every share is a dead link, and sharing is the growth loop Dani's plan depends on.

## Users
- **Owner:** wants to post their build in a forum or IG bio and have it open on anyone's phone.
- **Visitor (not signed in, on mobile):** taps the link and should see that build, plus a way to start their own.

## Behaviour

### Handle
- New column `profiles.handle`: unique, case-insensitive, `^[a-z0-9_]{3,24}$`. Reserved: `api`, `admin`, `about`, `privacy`, `terms`, `board`, `times`, `builds`, `garage`, `parts`, `profile`, plus brand handles so nobody can impersonate us at `/@theproof`: `theproof`, `theproofbuild`, `proof`, `official`, `support` (`growth/social-growth-plan.md` §1.4, added 2026-11-29). The check is case-insensitive, and the reserved list lives in one constant.
- Auto-suggested from the name (`darrell franklin` → `darrell_franklin`, `_2` suffix on collision) when the user first makes their profile public. Editable in Profile, and validated inline ("taken", "3–24 letters, numbers or _").
- Changing a handle frees the old one immediately. There's **no redirect from old handles** in v1, and the edit field says so ("Old links will stop working").
- Requires sign-in (identity spec). An anonymous user who taps Copy link gets the sign-in prompt first.

### URL and routing
- Canonical: `https://theproof.build/@<handle>`. One handle per user, showing their current car.
- `vercel.json` gets a rewrite: every path that isn't `/api/*` or a real static file goes to `/index.html`. `/robots.txt`, `/sitemap.xml`, `/og-image.png` and `/assets/*` must still be served as files.
- On load, the app reads `location.pathname`:
  - `/@handle` → fetch `profiles` where `handle = lower(:handle) and public = true`, then render the **visitor view** (below).
  - `/` → the app as today.
  - Anything else → app root with no error (no client 404 page in v1).
- Legacy `/@name/model` links (format shipped in `afb460a`): take the segment before `/` as the handle. If it doesn't match, show not-found.

### Visitor view
Reuse `PublicPageSheet`'s content as a full screen (it already renders a user's public page for preview). Read-only, no edit controls.
- Shows: name, handle, car, tuner, installed build, best **ranked** run with its evidence label (verification spec), and held/claim labels exactly as on the board.
- Primary CTA for a visitor: "Plan your own 4.0T build →", which opens the normal app at `/` (activation). For the owner viewing their own link: "Edit profile".
- Document title: `<name> · <car> · The Proof` (final name per D6). Site-level OG tags stay as they are; per-profile OG is Later (L-01).

### States (Theo owns the visuals and final copy)
| State | When | Shows |
|---|---|---|
| Loading | fetch in flight | skeleton of the visitor view. Fine on 3G at 375px. |
| Found | public profile | visitor view |
| Not found | no such handle, **or the profile is private** (same state, so we don't reveal that a private profile exists) | "No public build at @handle" + CTA to the app |
| Error | network/Supabase error | "Couldn't load this build" + Retry |

### Copy link (owner)
- Enabled only when the profile is public and has a handle. If it's private, the button reads "Make public to share". Tapping it shows the consequence first ("Your name, car, build and ranked runs will be visible to anyone with the link") and then toggles (`8464421` principle: consequence before submit).
- On copy: toast "Link copied" (existing `role="status"` toast), and fire `share_link_copied`.

## Edge cases
1. Handle with uppercase in URL → resolves case-insensitively and the URL is normalised to lowercase via `history.replaceState`.
2. Profile goes private after link is shared → Not-found state.
3. User signed out on another device → link still works (public data).
4. `/@` with empty handle → app root.
5. Deep path `/@handle/anything` → treated as `/@handle`.
6. Visitor with an existing local build taps a link → they see the visitor view. Their own garage is untouched and one tap away.
7. RLS: anon can `select` only public profiles' public columns. Email must never be selectable (`profiles.email` exists, `App.jsx:5560`).

## Acceptance criteria
- [ ] `curl -sI https://<preview>/@<known_handle>` → 200. `/robots.txt` and `/og-image.png` → 200 with the correct content type. `/api/parse-draggy` with GET → 405 (not index.html).
- [ ] On a fresh incognito phone (375px), a copied link opens that user's visitor view in ≤3 s on a normal connection.
- [ ] Unknown handle and private handle render the identical Not-found state.
- [ ] Two users can't hold the same handle (case-insensitive). Reserved words are rejected with inline copy.
- [ ] Copy link is disabled for private profiles, and the make-public step states the consequence before toggling.
- [ ] An anon `select email from profiles` is rejected (part of P0-07 test script).
- [ ] `share_link_copied` fires on copy. `public_profile_viewed {handle_hash, is_owner, referrer_domain}` fires once per visitor-view load (no raw handle or name in props).
- [ ] Keyboard: the visitor view has an `<h1>`, a visible focus order, and the CTA is reachable.

## Metrics
- `share_link_copied` → `public_profile_viewed` (non-owner) → `activation_start` from that session. Target for the first 30 days: ≥ 1 non-owner view per copied link.

## Not in v1
Per-profile OG images (L-01), handle redirects after rename, profile indexing in the sitemap, multiple cars per handle.
