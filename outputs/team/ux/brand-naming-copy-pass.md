# UX spec: Brand naming copy pass, Dragy spelling, OG image regen (P1-07)

Owner: Theo · Builder: Jun · Tester: Sofia · Decision: **D6 = A** (DECISIONS.md, D-S5): name **The Proof**, wordmark `the/proof`, domain **theproof.build**. D5 = A (no revenue), so no copy mentions affiliates, partners or sponsors.
Related: `ux/leaderboard-claims-fix.md` (data claims in the catalog), `ux/social-templates.md`, `ux/evidence-labels.md`.

---

## 1. Naming rules

| Form | Use it for | Never |
|---|---|---|
| **The Proof** | The product's name in any sentence, title, heading, alt text, meta tag or accessible name. Capital T even mid-sentence ("About The Proof", "on The Proof"). | `PROOF.BUILD`, `Proof.Build`, `proof.build`, `the-proof`, `TheProof`, `THE PROOF` (except where a label style is already all caps via CSS) |
| **`the/proof`** | The wordmark only: header logo, public-page footer, OG image, avatars, social templates. Always IBM Plex Mono 600, lowercase, ASCII slash in `--action` #FF6A16, rest `#FFFFFF`. | In running text. Never re-typed in another font. |
| **theproof.build** | URLs only. Lowercase. When copied or linked, always with `https://`. | As the name of the product ("Welcome to theproof.build") |
| **Dragy** | The timer brand, everywhere a user can read it. | `Draggy`, `DRAGGY`, `Dragy's app` |

The wordmark's accessible name is **The Proof**. Screen readers read `the-proof` inconsistently ("the hyphen proof").

Internal identifiers **don't change** in this pass, because renaming them breaks things users never see:
- `package.json` `"name": "the-proof"`, `vite.demo.config.js` `the-proof-demo.html`, code comments.
- `/api/parse-draggy` (route; P0-01 is mid-change on this file), `draggy_parsed` (PostHog event: renaming splits the funnel history), `draggy_ocr` (`evidence_kind` value in Priya's spec and Jun's migration), `.draggy-*` CSS classes, `draggyImage` state, `DEMO_DRAGGY_PARSE`.
Jun may rename those later in a no-behaviour-change PR. It isn't part of P1-07.

---

## 2. String inventory: name (file:line → new text)

| # | Where | Today | New |
|---|---|---|---|
| 1 | `index.html:10` `<title>` | `PROOF.BUILD — Audi 4.0T build tracker` | `The Proof · Audi 4.0T build tracker` |
| 2 | `index.html:16` `og:site_name` | `PROOF.BUILD` | `The Proof` |
| 3 | `index.html:18`, `:25` `og:title`, `twitter:title` | `PROOF.BUILD — Audi 4.0T build tracker` | `The Proof · Audi 4.0T build tracker` |
| 4 | `index.html:23` `og:image:alt` | `PROOF.BUILD — Audi 4.0T build tracker` | `The Proof wordmark above a build progress bar and a 60–130 ✓ LOG label. theproof.build` |
| 5 | `index.html:11`, `:19`, `:26` description | `Track your Audi 4.0T build: log real runs, compare parts against what the community actually runs, and prove the gains.` | `Plan your Audi 4.0T build, log your Dragy runs and see where you'd place. Only an unedited Dragy screenshot or a matching datalog counts as verified.` (148 chars; under 160) |
| 6 | `App.jsx:4880` public-page footer `.pub-flogo` | `PROOF.BUILD` with an orange-free grey dot | The wordmark component used in the header (`the/proof`, Mono 600, 12px, slash `--action`). Give it `aria-label="The Proof"`. |
| 7 | `App.jsx:7530` header `<h1 aria-label>` | `the-proof` | `The Proof` |
| 8 | `App.jsx:7532` logo button `aria-label` | `the-proof — go to your garage` | `The Proof, go to your garage` |
| 9 | `App.jsx:6853` About heading | `About Proof.Build` | `About The Proof` |
| 10 | `App.jsx:6854` About body | `Proof.Build is a performance build platform … backed by real community data, real vendor specs, and a verified leaderboard.` | `The Proof is for Audi 4.0T owners: set up your car, plan the build, log your times and see what the fast cars run. A time ranks only when it's backed by an unedited Dragy screenshot or a matching datalog, and passes a plausibility check.` |
| 11 | `App.jsx:6857` | `Parts data: Verified against SRM, TGK Motorsport, …` | `Parts data: checked against the makers' and sellers' own listings (SRM, TGK Motorsport, 034 Motorsport, Autotech, IE, ECS, ARM, JXB Performance).` Reason: "verified" is reserved for runs (evidence-labels §0), and P1-06 still lists 24 vendor links as unchecked. |
| 12 | `App.jsx:6856` | `Leaderboard data: Real community runs from the Audi 4.0T Drag Racing Leaderboard.` | `Sheet times: the Audi 4.0T Drag Racing Leaderboard, a community Google Sheet. Used with attribution.` (Use "with permission" only once Darrell has the maintainer's yes, D4.) |
| 13 | `App.jsx:6858` | `theproof.build · Coming soon` | `theproof.build` (it's live; "Coming soon" is stale) |
| 14 | `App.jsx:4812`, `4881` public-page slug | `theproof.build/@name/model`, no scheme | Owned by `ux/share-and-public-profile.md` §3.4 (one URL builder). |
| 15 | `demo/index.html:16` | `PROOF.BUILD — Demo (sample data)` | `The Proof · Demo (sample data)` |
| 16 | `demo/index.html:21` (CSS `content:`) | `"PROOF.BUILD"` | `"The Proof"` |
| 17 | `demo/demo-boot.js:101` banner | `Offline review copy of PROOF.BUILD.` | `Offline review copy of The Proof.` |
| 18 | `public/og-image.png` | `PROOF.BUILD` wordmark | §4 |

`public/favicon.svg` and `public/icons.svg` contain no name text (Jun: confirm on open; if the favicon is a "P" or a dot, replace it with the orange slash on `#0A0A0C`, matching the social avatar).

---

## 3. String inventory: Dragy

| # | Where | Today | New |
|---|---|---|---|
| 1 | `App.jsx:6459` button | `Import Draggy Screenshot` (with a camera emoji) | `Import Dragy screenshot` (`↥` glyph, `aria-hidden`; see `ux/draggy-import-keyboard.md` §3) |
| 2 | `App.jsx:6464` img alt | `Draggy screenshot` | `Your Dragy screenshot` |
| 3 | `App.jsx:5640` toast | `⚠ Enter a time before saving — or import a Draggy screenshot` | `Add a time first, or import a Dragy screenshot.` (no ⚠ glyph in a `role="status"` toast; it's read aloud) |
| 4 | `App.jsx:6626` empty state | `…to record your first Draggy result or strip slip.` | `…to log your first Dragy run or timeslip.` |
| 5 | `App.jsx:5797` OCR prompt (moves server-side in P0-01) | `…reading a Draggy GPS performance timer screenshot…` | `…reading a Dragy GPS performance meter screenshot…`. The correct brand name may help the model. Sofia: re-run the P1-05 accuracy set after the change. |
| 6 | `demo/seed.js:365` run note (shown in the demo's run card) | `Demo import — sample Draggy screenshot parse…` | `Demo import: a sample Dragy screenshot read. No API call was made.` |
| 7 | All `ux/` specs | — | Already updated to `Dragy` / `DRAGY` in chips and copy (`✓ LOG · DRAGY`, `▲ HELD · DRAGY`). |

Code comments that say "Draggy" (`App.jsx:2387`, `3754`, `3757`, `6448`, `api/parse-draggy.js:1`, `src/lib/datalog.js:4`) are optional. Fix them if the file is already open.

---

## 4. OG image regen (`public/og-image.png`, generator `outputs/make_og.py`)

### 4.1 What's wrong with the current image (viewed 2026-11-29)
1. Wordmark reads `PROOF.BUILD` (D6).
2. Green pill reads `60–130 ✓ PROVEN`. "Proven" is retired (evidence-labels §0).
3. Bar labels `850 GOAL` and `1040+ TOP END` are crank-era. The app's bar is 0–1400 **whp** with `1400+ TOP END` (`App.jsx:1841-1844`), so the image disagrees with the product.
4. Sub-tagline "prove the gains" promises measured gains; the app estimates them.

### 4.2 Changes to the script (Jun runs it; output goes to `public/og-image.png` on his branch)

Keep: canvas 1200×630, tokens (lines 8–19), corner glows, inner frame, eyebrow, bar motif and footer layout.

| Script line(s) | Change |
|---|---|
| 21 `FD = "/tmp/fontpull/package"` | Make it a CLI argument or env var (`OG_FONT_DIR`). The path doesn't exist on Darrell's Windows machine. Fonts: Titillium Web and IBM Plex Mono, both OFL, from Google Fonts or the `@expo-google-fonts` packages the original used. |
| 80–86 wordmark | Draw `the` + `/` + `proof`: `mono_sb(132)`, `the`/`proof` in `TEXT_HI`, `/` in `ACTION`. Width ≈ 9 × 0.6 × 132 ≈ 713px, well inside the 1040px frame. Remove the `PROOF.BUILD` segments. |
| 90 tagline | Keep `Audi 4.0T build tracker` (`ti_bd(46)`). |
| 91 sub-tagline | `Plan the build · log your Dragy runs · see where you'd place.` (`ti_r(25)`, `TEXT3`). |
| 101 fill | `0.40` (≈ a Stage 2 car at ~560 whp on a 1400 scale), not 0.58. |
| 113 goal tick | `0.52` (723 whp, the 850-crank big-turbo goal in whp). |
| 118 | `STAGE 2 NOW` stays ("Stage" names a tune level, which is correct here). |
| 120 | `gl = "723 WHP GOAL"` |
| 123 | `"1400+ TOP END"` |
| 129–139 pill | Text `60–130   ✓ LOG · DRAGY`, keeping the hand-drawn check between `60–130` and `LOG`. Recompute `gap_x` on the new string: `"60–130  "`. Pill width grows ~110px; it's right-aligned to `bx1`, so check it doesn't collide with `theproof.build` (left, ends ≈ x 330). |
| 127 footer URL | Keep `theproof.build` in `ACTION`. |
| 141–142 output | Write to a path argument (default `./og-image.png`), not `/tmp`. |

Contrast on `#0A0A0C`: `TEXT3` #9494B0 6.7:1, `MEASURE` 13.5:1, `GREEN` 12.1:1, `ACTION` 6.9:1. All pass, and nothing in the image is below 20px at 1200 wide.

### 4.3 After regen
- Update `og:image:alt` (§2 row 4) in the same PR.
- Social caches: Facebook/LinkedIn/X cache OG images by URL. Either rename the file (`/og-image-v2.png`, and update both meta tags), or Darrell re-scrapes in each platform's debugger after deploy. **Recommend the rename**: it needs no account action.
- `outputs/og-preview.png` (the old preview) is stale. Regenerate it alongside, or delete it once Darrell approves.

---

## 5. Acceptance checks (Sofia)

1. `grep -rni "proof\.build" src/ index.html demo/ | grep -vi "theproof\.build"` returns nothing. `grep -rn "PROOF.BUILD\|Proof.Build" src/ index.html demo/ public/*.svg` returns nothing.
2. `grep -rn "Draggy\|DRAGGY" src/ demo/` matches only identifiers and comments listed in §1/§3, and no JSX text, `aria-label`, `alt`, toast or placeholder.
3. VoiceOver/NVDA on the header reads "The Proof, heading level 1" and "The Proof, go to your garage, button".
4. The page `<title>` and the share preview (paste the deploy URL in a DM to yourself, or use each platform's card validator) show "The Proof · Audi 4.0T build tracker" and the new image.
5. The new OG image shows `the/proof`, `✓ LOG · DRAGY`, `723 WHP GOAL`, `1400+ TOP END`, and no "PROVEN".
6. About card: no "verified" except in the sentence about how times rank. No "Coming soon".
7. Demo build banner and tab title say The Proof.
