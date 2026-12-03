# P0-10: Accessibility re-check (WCAG 2.1 AA)

Owner: Sofia · 2026-11-29 · Baseline: `outputs/accessibility-audit-wcag21aa.md` (Jul 30, 4,664-line build)

## Environment
- **Build:** the current working tree on `leaderboard-sync`, including Darrell's uncommitted `src/App.jsx` diff, served through `vite.demo.config.js` (Supabase and PostHog stubbed, no `.env`, network guard on) at `http://127.0.0.1:5199`.
- **Why not the `.claude/launch.json` configs:** both `dev` and `prod-preview` load the real `.env` (real Supabase anon key and PostHog key), and neither is the stubbed demo. There's no demo entry in `launch.json`, and I'm not allowed to write outside `qa/`. So I started Vite with a QA-only config in my scratchpad that extends `vite.demo.config.js` and opened it in the preview pane with `preview_start({url})`. The server is stopped. Recommendation for Jun: add a `demo` entry to `launch.json` (`npx vite --config vite.demo.config.js`).
- **Stale demo file:** `outputs/the-proof-demo.html` was built Aug 9 and doesn't reflect current code, so I didn't use it.
- **axe-core:** 4.10.2, loaded in-page from cdn.jsdelivr.net. Tags `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`.
- **Viewports:** 1024×768 desktop and 375×812 mobile.
- **Keyboard pass:** Tab and Shift+Tab, with a focus logger that records the element and its computed outline. Escape on dialogs. I also zoomed screenshots to check focus visibility.

## axe-core results (P0-10 AC 2)

| Screen / state | Desktop | 375px | "Incomplete" (needs-review) items |
|---|---|---|---|
| Garage | 0 | 0 | color-contrast ×5 on `aria-hidden` ✓ glyphs and the stat suffix (`.gh-stat-sfx`) |
| Parts | 0 | 0 | none |
| Parts + part sheet open | 0 | 0 | color-contrast ×2 (`.sheet-x` glyph, `.vc-rating` glyph) |
| Times (My runs) | 0 | 0 | color-contrast ×6 (`.tm-refresh`, `.run-del` glyph, proof-chip glyphs) |
| Times + run form open | 0 | 0 | same as Times |
| Times → Leaderboard (not on the AC list) | not scanned | 0 | color-contrast ×1 (`.lb-rank-held` ▲) |
| Builds | 0 | 0 | color-contrast ×2 (`.cmt-next-arr`, aria-hidden) |
| Profile | 0 | 0 | color-contrast ×2 (`.pfx-chev`, aria-hidden) |
| Profile + public-page sheet | 0 | 0 | color-contrast ×1 (`.pub-flogo`) |

**AC 2: PASS.** There are 0 WCAG A/AA violations on every required screen at both sizes (baseline had 2–4 per screen). The "incomplete" items are mostly `aria-hidden` glyphs. The two that need a human look are `.tm-refresh` (an icon button, 1.4.11) and `.lb-rank-held` (▲ in the rank slot). Neither is blocking, because both have text alternatives.

## Keyboard pass (P0-10 AC 3)
- **Run form, Shift+Tab from Cancel:** Sort select → Save as claim → Cancel → Save run → Notes → Video → Tires → Air temp → DA → Tune type → Fuel → Surface → Exit speed → 60-130 time → Run type → Date (3 segments) → **`#…-datalog` input**. The Draggy input is **never reached**. Forward Tab from datalog goes straight to Date.
- **Draggy import by keyboard: FAIL** (confirms C5). `<input type="file" id="draggy-file" style={{display:"none"}}>` (`App.jsx` ~6452), triggered only by a `<label>`. The "Change" re-upload label has the same problem.
- **New finding, datalog attach:** the `sr-only` file input *is* focusable (good), but the visible "↥ Attach datalog" label shows **no focus indicator** when it has focus. The outline is drawn on a 1×1 clipped input (zoomed screenshot shows no change). That fails 2.4.7 and is invisible to axe. Fix it the same way as C5 (a `:focus-visible + label` rule).
- **Part sheet:** opening moves focus to Close (yellow 1.6px outline). Shift+Tab wraps to the last control in the sheet ("View at vendor", so the trap works). Escape closes the sheet and focus returns to the triggering row. PASS.
- **Public-page sheet:** opening moves focus to "Close build preview". Escape closes it and focus returns to the "Preview what others see" row. PASS.
- **Focus visibility:** buttons and links get a yellow `#FFD000` outline. Inputs and selects get a yellow border on focus. All visible.

**AC 3: FAIL** (C5 and the datalog label focus ring).

## Finding-by-finding mapping

| ID | Finding (baseline) | Result now | Evidence |
|---|---|---|---|
| **C1** | Part-slot headers were `<div onClick>` | **PASS** | Slot rows are `<button class="sp-row">` (StagedParts). Keyboard focus reached a row and Escape restored focus to it. axe: 0. |
| **C2** | 23/24 form controls unlabeled | **PASS** | Every run-form field is a `<label htmlFor>` pair (`${formUid}-*`). The sort select is named "Sort runs by". axe `label` and `select-name`: 0 on the run form and Profile. |
| **C3** | Sheets lacked dialog semantics and focus management | **PASS** (part sheet and public sheet live). Admin panel PASS by code only. | `role="dialog" aria-modal="true"` at `App.jsx` 4174/4816/4986, `inert` on header and main while open. Focus moves in, traps, closes on Escape and restores. I didn't open the admin panel live (`?admin`). |
| **C4** | Div-based run cards, community cards, admin rows | **PASS** | `button.run-toggle[aria-controls]`, `button.cmt-card`, admin variants with `aria-pressed`. All keyboard-reachable in the pass. |
| **C5** | Draggy file input `display:none` | **FAIL (confirmed open)** | See the keyboard pass. Logged as BUG-013. |
| **S1** | White on orange fails contrast | **PASS** | Primary buttons now use dark text on orange (Save run, Share card). axe color-contrast: 0 everywhere. |
| **S2** | Zero headings | **PASS** (note) | 24 `<h2>`/`<h3>` in App.jsx (sections, sheets, setup, Profile). There's no `<h1>` on any screen, which is axe best-practice, not AA. Suggest the per-screen title as h1. |
| **S3** | No landmarks or bypass | **PASS** | `<header>`, `<main class="body">` and `<nav aria-label="Primary">`. No skip link (the landmarks satisfy 2.4.1, but a skip link is cheap). |
| **S4** | Icon-only buttons unnamed | **PASS** | "Delete the 60-130 run logged …", "Remove imported screenshot", "Close build preview", "Close admin panel", "Refresh runs", "Close options". |
| **S5** | Header stats strip scrollable with no keyboard access | **PASS (resolved by removal)** | The strip no longer exists. axe `scrollable-region-focusable`: 0. |
| **S6** | Toggle and tab groups have no state semantics | **PASS** | `aria-pressed` on category, sort, class, Installed/Wishlist, My runs/Trap/Leaderboard, setup and sheet tabs. `aria-current="page"` on the bottom nav. The sheet tabs use `aria-pressed` rather than tablist, which is acceptable. |
| **S7** | No status messages announced | **PARTIAL → FAIL** | Fixed: hp/60-130 live region, likes, run-form consequence (`role=status`), datalog error (`role=status`), setup heads. Still silent: **`.save-toast`** (including the validation "⚠ Enter a time before saving" and "Link copied ✓") and **`.draggy-error`** (no role). Logged as BUG-015. |
| **S8** | Trap Chart SVG unnamed | **FAIL** | `<svg className="tc-svg">` has no `role="img"`, `aria-label` or `<title>`. Mitigation: the visible summary line ("7 real runs plotted · …") and the reference-table `<details>`. The plotted real runs still have no text equivalent. BUG-016. |
| **M1** | Slot expanded state by chevron only | **PASS (n/a)** | Slots now open a dialog sheet instead of expanding in place. |
| **M2** | Status orbs glyph-only | **PASS** | `[✓]` marks are `aria-hidden`, with sr text ("In your build. Opens options."). |
| **M3** | `.admin-search:focus{outline:none}` with a 6% tint | **FAIL** (admin-only surface) | Still at `App.jsx:2584`. Code only, not opened live. BUG-016. |
| **M4** | `outline:none` on inputs, weak indicator | **PASS** | Inputs and selects show a clear yellow (`--measure`) border on focus (zoomed screenshot). |
| **M5** | Control boundaries below 3:1 | **FAIL** | `--border: var(--line) = #22222E` measures 1.15–1.26:1 against `--bg`, `--surface` and `--surface-raised` (computed). Inputs get some help from a 5% white fill, but the boundary is still under 3:1. BUG-016. |
| **M6** | Page title was the repo name | **PASS** | `<title>PROOF.BUILD — Audi 4.0T build tracker</title>`. The naming question itself is P1-07 / D6. |
| **M7** | Emoji in accessible names | **PARTIAL → FAIL** | The nav emoji are gone. Still exposed: `📷 Import Draggy Screenshot` (label) and `📹 View Slip / Video` (run detail link). BUG-016. |
| **M8** | Nav count badges unlabeled | **PASS** | "parts, 13 items" and "times, 8 items". |
| **M9** | ~100 identical "View at vendor" links, no new-tab notice | **FAIL** | `<a className="vc-buy" target="_blank">View at vendor ↗</a>` (`App.jsx:4124`) has no `aria-label` with brand and part, and no "opens in a new tab". The same applies to the Scorpion source link. BUG-016. |
| N1 | Target sizes (2.2 readiness) | Not re-measured | L-07, not a launch bar. |
| N2 | `prefers-reduced-motion` | **PASS** | `@media (prefers-reduced-motion: reduce)` at `App.jsx:3092`. |
| N3 | Tap highlight removed | Not re-checked | Quality item. |
| **NEW-1** | Datalog attach label has no visible focus | **FAIL** | 2.4.7 AA. BUG-014. |

## Verdict for P0-10
- AC 1 (mapping): **done** (this file).
- AC 2 (axe 0 on the listed screens): **PASS** at desktop and 375px.
- AC 3 (keyboard Draggy import with a visible focus ring): **FAIL**. C5 is open.
- Remaining AA failures to close before launch bar #6: **C5, NEW-1, S7 (toast and Draggy error), S8, M5, M7, M9**, and M3 (admin-only, lower priority). Theo owns the fix spec, Jun the build. C5 and NEW-1 are one small CSS/markup change.
- I haven't done a real screen-reader run (NVDA/VoiceOver). That's recommended before public launch.

---

## Session 2: independent re-run (2026-11-29)

**Setup:** QA harness `outputs/team/qa/harness/` (`.claude/launch.json` → `demo-qa`, `http://localhost:5180`), using the demo entry, stubs and no `.env`. **axe-core 4.12.1 from the local `node_modules`** (no CDN), tags `wcag2a/2aa/21a/21aa`, with the harness panel and demo badge excluded. Triggered by Alt+Shift+A so focus isn't moved.

| State | 1024 | 375 |
|---|---|---|
| Garage | 0 | 0 |
| Parts | 0 | 0 |
| Parts + part sheet (opened by keyboard: Tab to row, Enter) | 0 | 0 |
| Times (My runs) | 0 | 0 |
| Times + run form | 0 | 0 |
| Times → Leaderboard | 0 | 0 |
| Times → Trap Chart | 0 | — |
| Builds | 0 | 0 |
| Profile | 0 | 0 |
| Profile + public sheet | 0 | 0* |
| Admin panel (`?admin`) | 0 | — |

\* At 375px a scan during the sheet's fade-in reported `color-contrast` ×29 (foregrounds mid-opacity, e.g. `#30303a`). A re-scan after it settled gave 0. It's an animation artefact, not a defect, but anyone re-running axe should wait about 1 s after opening a sheet.

**Agreement with session 1:** every row matches. Results that add to session 1:
- **C3 admin panel, now tested live:** opens with focus on "Close admin panel". `role="dialog"`, `aria-modal`, `aria-labelledby`. Rows are `button[aria-pressed]` with descriptive `aria-label`s. **PASS.**
- **M3, now tested live:** Tab to the admin search shows `outline: none` plus a faint tint. **FAIL** confirmed (admin-only).
- **C5, confirmed independently:** Tab from the datalog input lands on Date. "Import Draggy Screenshot" is never focused. **Still open.**
- **NEW-1, confirmed:** the focus logger reports the datalog input as focused with `visible=false` (1×1). The label shows no ring.
- **Part sheet and public sheet focus trap:** 4× Tab from Close wraps back to Close. Escape restores focus to the trigger row. Visible `#FFD000` outline on `:focus-visible`. PASS.
- **1.4.10 Reflow at 320px:** Times → Leaderboard and the run list reflow without horizontal scroll. Row specs truncate with an ellipsis. PASS.
- **M5, recomputed:** `--line #22222E` measures 1.17–1.26:1 against the four surfaces; `--line-strong` 1.34–1.44; `--line-dashed` 1.52–1.64. **None reaches 3:1.** Note: the backlog parks `--border-strong` under L-07 ("AA 2.1 is the launch bar"), but 1.4.11 **is** 2.1 AA. P0-10's bar is "0 axe violations", and axe doesn't test 1.4.11. **Decision for Darrell/Priya:** fix M5 for launch, or record it as a known AA gap.
