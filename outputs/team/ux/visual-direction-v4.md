# Visual direction v4: colour as evidence (for Darrell's approval)

Owner: Theo · 2026-11-30 · Status: **APPROVED (Darrell, 2026-11-30: V1-V3 = A, recorded in `DECISIONS.md`). Ready for build. Jun builds from §3 (tokens + migration map §3.4) and §9 (components).**
Asked for by Darrell (2026-11-30): "the UX design with the marketing psychology skill findings. also update the visual design to match. Use the best color style and design for this audience."
Mockups: `ux/mockups/psych-ux-v4.html` (8 screens at 375px, plus the token legend). Index: `ux/psychology-ux-map.md` § "Visual direction v4".
Reads with: `ux/psychology-ux-map.md`, `ux/evidence-labels.md`, `ux/verified-moment.md`, `ux/pre-save-build-check.md`, `ux/honest-stats-copy.md`, `ux/whp-and-likely-times.md`, `ux/old-screenshot-counts.md`, `ux/social-templates.md`, `ux/brand-naming-copy-pass.md`, `ux/share-and-public-profile.md`, `growth/marketing-psychology-plan.md`, `growth/positioning.md`, `growth/social-growth-plan.md` §1.2, and the tokens in `src/App.jsx:1952-2017`.
Decisions honoured: D2 (verified), D3 fallback A ("would place #N (unranked)"), D4 ("Driver (unclaimed)"), D6 (The Proof, `the/proof`), D11 (no shop cars on the shelf), D12 (estimate method ships quietly), D13 (closed-course line), R8 (no "likely"), R23 (unchecked = ▲ CLAIM).

---

## 0. The direction in one paragraph

**This is an evolution, not a rebrand.** The near-black surfaces, the `the/proof` wordmark with its orange slash, Titillium Web with IBM Plex Mono, action orange and verify green all stay. One thing changes, and it's the one the psychology work depends on: **colour now means evidence.** Today green is used for verified runs *and* for prices, installed parts, gains, DA, the public switch and success toasts (about 60 of 65 `--verify` uses in `App.jsx`). Yellow is the hero number, the estimate, the claim *and* the held run. So the colours can't do the arguing ("authority of evidence", Dani §2.5), because they mean too many things. v4 gives each colour exactly one job, and works like a timing screen does: **white is the readout, green is checked, yellow is a flag, blue is the model, orange is what you can press.** Anything without evidence gets no colour at all.

---

## 1. Who this is for, and what they trust

Audi 4.0T owners and tuners. They read Dragy screens, datalogs, dyno sheets, timeslips and forum threads, often on a phone, in a garage or at the strip at night. From the growth research (`positioning.md` §1, `social-growth-plan.md` §1.1):

| They trust | They distrust | What it means visually |
|---|---|---|
| Telemetry and timing screens: dark, dense, monospaced numbers, units and conditions on every number | Generic SaaS: pastel gradients, big rounded cards, stock illustration, "Get started" | Dark-first, tight grid, mono numerals, conditions line under every time (DA, fuel, surface) |
| Evidence you can check: the Dragy screen, the log, the slip | Hype brands: flames, "beast mode", confetti, trophies, neon glow | No celebratory motion, no trophies or flames, no glow behind numbers |
| The scene's own words: 60–130, DA, E-blend, W2A, port inj. | Rounded-up numbers, "almost a 4" | 2 dp for measured, ranges at 1 dp for estimates, never mixed |
| Being told plainly when something doesn't add up | Being scolded | Held is a flag (yellow ▲), never red; red is for errors only |

**What the current system already gets right:** the near-black (`#0A0A0C`) reads well at night and on OLED, the contrast floor (`--text-3` at 6.4:1+) is better than most apps in the category, Plex Mono numbers look like instrument readouts, and the orange slash is a distinctive mark at avatar size.

---

## 2. Audit: what stays, what changes, and why

### 2.1 Stays
| Element | Why |
|---|---|
| Surfaces `--bg #0A0A0C`, `--surface #101017`, `--surface-raised #14141A`, `--nav #0D0D12`, hairlines `#22222E` / `#2C2C3C` / `#34344A` | Right for the audience and the environment. Contrast already computed against them everywhere. |
| Text ramp `#FFFFFF` / `#DEDEEA` / `#B4B4CC` / `#9494B0` (floor) | All pass AA at 10px+. Keeps every existing contrast figure in the specs valid. |
| `--action #FF6A16` with `--on-action #0A0A0C` (6.90:1) | The brand colour. Rule unchanged: **orange = you can press it, or it's selected.** |
| `--verify #00E887` | The trust colour. Rule tightened (§2.2). |
| `--danger #FF3B5C` | Errors and orphaned spend only. Never on a held run. |
| Titillium Web (UI) + IBM Plex Mono (numbers, labels, wordmark) | Already telemetry-flavoured. Both OFL, already loaded. |
| `the/proof` wordmark, Plex Mono 600, slash in `--action` | D6. Untouched. |
| Radii 3 / 6 / 8 / 22 / 16, the 10px text floor, 44px targets | Already audited. |

### 2.2 Changes
| # | Today | v4 | Why (audience + psychology) |
|---|---|---|---|
| C1 | **Green on ~60 non-run things**: price (`.vc-price` 2149, `.act-card-price` 2701, `.rfy-price` 2173), installed marks (2092, 2351, 2563, 3044, 3163), gains (`.gh-gain` 2329, `.act-hero-ready` 2695, `.pbar-wish-lbl-gain` 2680), DA on the board (`.lb-da` 2994), the goal tick (`.pbar-tick` 2669), the public switch (2619-2621), success toasts (2412, 2610), the pre-save `WILL RANK` label (`.rf-cons-ok` 3234), Plug & Play difficulty (`.d-plug` 2189), the share-card best time (inline, 6769) and public-page best (4842) | **Green and ✓ only on a verified run's chip** (and the ✓ suffix on a verified time in the Garage tile). Everything else moves to white, neutral or blue (§3.3 migration table). | Authority of evidence only works if green is scarce. If a $449 price is green, the ✓ on a 6.31 means less. It's also D2's colour rule (`evidence-labels.md` §0) applied to the whole app, not just the chips. |
| C2 | **Yellow `--measure` does four jobs**: hero number, estimate, claim chip, held chip | **Yellow becomes `--caution`, one job: a flag.** Held runs and pre-save warnings (`▲ WILL BE HELD`, `▲ EDITED · WON'T RANK`). Measured numbers go white (`--readout`). | A claimed time and a verified time shouldn't share a colour. Today a yellow 4.80 claim and a yellow 6.31 verified run look like the same kind of thing. |
| C3 | Claim chip `▲ CLAIM` in yellow, dashed | **Claim is uncoloured**: `--text-2` text, 1px **dashed** `--line-control` border, no fill. Time in `--text-2`. | "Colour is earned by evidence." A claim isn't bad, it just isn't backed, so it gets no colour. It's also the fix for colour-blind users: under deuteranopia `#00E887` and `#FFD000` both read as light yellow (simulated ≈ `#C4C48C` vs `#E0E000`), so today's green-vs-yellow is the weakest pair in the system. Green vs grey stays distinct in hue *and* saturation. |
| C4 | Estimates in `--measure` yellow (`whp-and-likely-times.md` rule 6) | **Estimates in `--model` blue** (today's `--relevant #5CC8FF`), with a **dotted** border language. Blue's single job becomes "computed for your car": est. whp, est. ranges, part gains, planned parts, the "you" row outline. | Telemetry convention: the measured trace and the predicted trace are different colours. It makes "est" visible before you read it (anchoring on sourced anchors only, Dani §2.2). Blue survives every common colour-vision deficiency. |
| C5 | Hero time 64px `--measure` on the verified moment, Titillium 240-300px `#FFD000` on the receipt card | **Times are white Plex Mono everywhere**, app and social. The ✓ chip under it is the only green. | A timing screen shows the number plainly and puts the judgement next to it. One font for every time means a 6.31 on the board, the Garage, the share card and Instagram is visibly the same object. |
| C6 | Focus ring: `--measure` yellow outline | **White 2px outline, 2px offset** (19.8:1 on `--bg`) | Yellow now means "flag". A focus ring that looks like a warning is noise. |
| C7 | Input and secondary-button borders `#2C2C3C` / `#34344A` (1.5-1.8:1) | **New `--line-control #60607E`** (3.27:1 on `--bg`, 3.13:1 on `--surface`, 3.03:1 on `--surface-raised`) for inputs, selects and outlined buttons | WCAG 1.4.11: a field's boundary is the only cue that it's a field. Matters most in sunlight at the strip. |
| C8 | ✓ and ▲ typed as text | **Inline SVG glyphs** (8×8 in chips, `currentColor`, `aria-hidden`) | Google Fonts' latin subset doesn't include U+2713 or U+25B2, so today they render from whatever fallback font the phone has, at a different weight and baseline on Android vs iOS. These are the most important glyphs in the product. |
| C9 | `PLUG-IN · REVERSIBLE ✓` (`App.jsx:4590`), `★ 4.7` (4589) on the activation card | No ✓, no ★: `DIY FRIENDLY INSTALL · +12 WHP EST` | ✓ means verified. Ratings were retired (comment at 1946) but still render here. |
| C10 | Difficulty as traffic lights: Plug green, DIY yellow, Pro red (`.d-plug/.d-diy/.d-pro` 2189) | Neutral text, the word carries it | Green and yellow are taken, and red on "Pro install" reads as danger. |
| C11 | The `[→]` mark in orange on the activation heading and the current path step (`App.jsx:4572`, `4609`) | `--text-2` on the heading, `--text-hi` on the current step | Neither is pressable. Orange means "you can press it", so a decorative orange arrow teaches people to tap things that do nothing. |

### 2.3 What I considered and rejected
- **A full rebrand** (new palette or typeface). Not justified: the problems are about *meaning*, not taste, and the wordmark, OG image and social templates are already being produced against the current look.
- **Keep the yellow scoreboard number.** Strip scoreboards are amber 7-segment, and that's a real cultural anchor. But keeping yellow for the hero time means a claim warning, a held run and a verified time all share it. This is a genuine trade-off, so it's decision **V1** (§11).
- **Purple for claims.** Clear in hue, but purple means "fastest overall" on F1-style timing screens, which this audience watches. A claim must never look like a personal best.
- **Red for held.** Rejected in every earlier spec. Held isn't an error ("Held, not rejected").
- **A light theme for launch.** See §4.

---

## 3. Colour system (tokens)

### 3.1 Tokens
All hex values are final. Alpha fills are composited over the surface named in the contrast table.

| Token | Hex | One job | Never |
|---|---|---|---|
| `--bg` | `#0A0A0C` | App background, sheet scrim base | — |
| `--surface` | `#101017` | Rows, resting cards | — |
| `--surface-raised` | `#14141A` | Primary card, draft bar, consequence panel | — |
| `--nav` | `#0D0D12` | Tab bar | — |
| `--line` | `#22222E` | Hairlines | Control boundaries |
| `--line-strong` | `#2C2C3C` | Card borders | Control boundaries |
| `--line-dashed` | `#34344A` | Empty slots (decorative) | — |
| **`--line-control`** *(new)* | `#60607E` | Input, select, outlined-button borders; the dashed border on claim chips and claim cards | Decoration |
| `--track` | `#3A3A54` | Progress bar track | — |
| `--text-hi` = **`--readout`** *(new alias)* | `#FFFFFF` | Headings, **every measured number** (times, mph, ET, prices, counts) | — |
| `--text` | `#DEDEEA` | Body | — |
| `--text-2` | `#B4B4CC` | Secondary text, **claim text and claim times**, SHEET chip | — |
| `--text-3` | `#9494B0` | Meta, micro-labels, held times. **Floor.** | Anything dimmer |
| `--verify` | `#00E887` | ✓ and the verified chip. Nothing else. | Prices, installed, gains, toasts, switches, "available", pre-save predictions |
| `--verify-bg` | `rgba(0,232,135,.10)` | Hero verified chip fill | — |
| `--verify-bd` | `rgba(0,232,135,.40)` | Verified chip border | — |
| **`--caution`** *(renamed from `--measure`)* | `#FFD000` | ▲ HELD, ▲ WILL BE HELD, ▲ EDITED · WON'T RANK, the "N held runs" count | Hero numbers, estimates, claims, focus |
| `--caution-bg` | `rgba(255,208,0,.08)` | Held chip and held row fill | — |
| `--caution-bd` | `rgba(255,208,0,.45)` | Held chip / held row border, edited-field border | — |
| **`--model`** *(renamed from `--relevant`)* | `#5CC8FF` | Computed for your car: est. whp, est. ranges, part gains, planned parts, progress fill, the YOU row outline | Measured times, verification |
| `--model-bg` | `rgba(92,200,255,.08)` | Estimate panel fill (Planner "At the goal") | — |
| `--model-bd` | `rgba(92,200,255,.45)` | Dotted EST chip border, YOU row outline | — |
| `--action` | `#FF6A16` | Buttons, links, the active tab, selected chips, the wordmark slash, the share URL | Status or meaning |
| `--on-action` | `#0A0A0C` | Text on orange | — |
| `--action-bg` | `rgba(255,106,22,.12)` | Selected chip fill | — |
| `--danger` | `#FF3B5C` | Errors (`role="alert"`), orphaned spend | Held runs, claims, "Pro install" |
| `--focus` *(new)* | `#FFFFFF` | `:focus-visible` outline 2px, offset 2px | — |

**Border language (works in greyscale and for every colour-vision type):**
- **Solid** = we checked it: `✓ LOG`, `▲ HELD`, `SHEET`.
- **Dashed** = nothing to check it with: `▲ CLAIM`, `▲ CLAIM · EDITED / VIDEO / UNCHECKED`, `SHEET · UNCHECKED`.
- **Dotted** = we computed it: `EST`.

### 3.2 Contrast (WCAG 2.1 relative luminance, computed for every pair used in v4)

Text pairs need 4.5:1 (all v4 text is ≤ 18.66px bold-equivalent except the hero numbers, but every pair passes 4.5 anyway). Non-text needs 3:1.

| Foreground | Background | Ratio | Use | AA |
|---|---|---|---|---|
| `#FFFFFF` readout | `--bg` | **19.78** | times, headings | ✔ |
| `#FFFFFF` | `--surface` / `--surface-raised` | 18.94 / 18.35 | row times, card titles | ✔ |
| `#FFFFFF` | `--action-bg` over `--bg` | 17.40 | selected chip text alt | ✔ |
| `#DEDEEA` text | `--bg` / `--surface` | 14.83 / 14.20 | body | ✔ |
| `#B4B4CC` text-2 | `--bg` / `--surface` / `--surface-raised` | 9.74 / 9.33 / 9.03 | claims, SHEET, secondary | ✔ |
| `#B4B4CC` text-2 | held fill (`.06` over `--surface`) | 8.39 | held row name | ✔ |
| `#9494B0` text-3 | `--bg` / `--surface` / `--surface-raised` | 6.71 / 6.42 / 6.22 | meta, labels | ✔ |
| `#9494B0` text-3 | held fill (`.06` over `--surface`) | 5.78 | held time, held spec line | ✔ |
| `#00E887` verify | `--bg` / `--surface` / `--surface-raised` | 12.15 / 11.63 / 11.26 | chip text | ✔ |
| `#00E887` verify | `--verify-bg` over `--bg` / over `--surface` | **10.47 / 9.78** | hero chip (closes the "not computed" item in `verified-moment.md` §4.4) | ✔ |
| `#FFD000` caution | `--bg` / `--surface` / `--surface-raised` | 13.45 / 12.88 / 12.47 | held, warnings | ✔ |
| `#FFD000` caution | `--caution-bg` over `--bg` / held fill over `--surface` | 11.82 / 11.58 | held chip, held reason line | ✔ |
| `#5CC8FF` model | `--bg` / `--surface` / `--surface-raised` | 10.51 / 10.07 / 9.75 | estimates, whp | ✔ |
| `#5CC8FF` model | `--model-bg` over `--surface` | 8.83 | Planner estimate panel | ✔ |
| `#FF6A16` action (links) | `--bg` / `--surface` / `--surface-raised` | 6.90 / 6.61 / **6.40** | links, Restore, Back to my run (closes the "not computed" item in `pre-save-build-check.md` §5) | ✔ |
| `#FF6A16` action | `--action-bg` over `--bg` | 6.07 | selected chip | ✔ |
| `#0A0A0C` on-action | `--action` | 6.90 | primary buttons | ✔ |
| `#FF3B5C` danger | `--bg` / `--surface` | 5.68 / 5.44 | alerts | ✔ |
| **Non-text** | | | | |
| `--focus` `#FFFFFF` | `--bg` | 19.78 | focus ring | ✔ 3:1 |
| `--line-control` `#60607E` | `--bg` / `--surface` / `--surface-raised` | 3.27 / 3.13 / 3.03 | field + outlined button boundaries | ✔ 3:1 |
| `--model` fill | `--track` `#3A3A54` | 5.83 | progress fill vs track | ✔ 3:1 |
| `--model` fill | `--surface` | 10.07 | progress fill vs card | ✔ 3:1 |
| `--line` / `--line-strong` / `--line-dashed` | `--bg` | < 2 | decorative only | n/a |

Method: sRGB → linear (IEC 61966-2-1), L = 0.2126R + 0.7152G + 0.0722B, ratio (L1+0.05)/(L2+0.05), alpha composited before conversion. Sofia: spot-check five rows with axe or the Chrome picker; they should match to ±0.05.

### 3.3 Migration steps for Jun (approved 2026-11-30; I haven't touched `src/`; the selector-level map is §3.4)
1. Add `--readout`, `--caution`, `--model`, `--line-control`, `--focus` to `:root`. Keep `--measure` and `--relevant` as **temporary aliases** so nothing breaks on day one.
2. Classify each of the 61 `var(--measure|--yellow)` uses: hero/measured number → `--readout`; estimate → `--model`; held/warning → `--caution`; claim → `--text-2` + dashed `--line-control`.
3. Classify each of the 65 `var(--verify|--green)` uses (`grep -n "var(--verify)\|var(--green)" src/App.jsx`; the clusters, with line numbers, are in §2.2 C1). Only `.proof-log`, the hero `ProofBadge`, the Garage tile ✓ suffix and the board/run-card verified chip keep `--verify`. Prices, gains and installed marks go to `--readout` / `--model` / `--text-hi`. Toasts go neutral (`--surface-raised`, `--text-hi`). The public switch "on" state uses `--action` (it's a selected control).
4. Remove the aliases once a grep finds no `--measure`, `--relevant`, `--green` or `--yellow`.
5. Acceptance: `grep -n "var(--verify)" src/App.jsx` returns only the evidence-chip and ✓-suffix rules.

### 3.4 Migration map: `src/App.jsx` selector → v4 token (build from this)

Source: `feat/whp-likely-times` (`App.jsx`, `:root` at **859-924**). Line numbers are hints only and will drift (the numbers in §2.2 are from an older build), so **match on the selector**. Token names in §3.1 are final and won't be renamed. "Neutral chip" = `--text-2` text, 1px `--line` border, no fill (the `FEATURED` style). "Text button" and "Secondary" are §9.6.

**A. `:root` (859-924)**
| Old | New | Note |
|---|---|---|
| `--measure: #FFD000` | add `--caution: #FFD000`; set `--measure: var(--caution)` | Temporary alias (§3.3 step 1) |
| `--measure-bg: rgba(255,208,0,.05)` / `--measure-bd: …,.30` | add `--caution-bg: rgba(255,208,0,.08)` / `--caution-bd: rgba(255,208,0,.45)`; aliases point at them | **Alpha changes** (.05→.08, .30→.45). `--caution-bd` is ≈3.4:1 on `--surface`, so it works as the edited-field border |
| `--relevant: #5CC8FF` | add `--model: #5CC8FF`; set `--relevant: var(--model)` | Alias |
| `--relevant-bg: …,.07` / `--relevant-bd: …,.35` | add `--model-bg: rgba(92,200,255,.08)` / `--model-bd: rgba(92,200,255,.45)`; aliases | Alpha changes |
| `--verify-bg: …,.08` / `--verify-bd: …,.35` | `--verify-bg: rgba(0,232,135,.10)` / `--verify-bd: rgba(0,232,135,.40)` | Same names, new values (contrast §3.2 computed on these) |
| — | add `--readout: var(--text-hi)`, `--line-control: #60607E`, `--focus: #FFFFFF` | New |
| `--yellow: var(--measure)` · `--blue: var(--relevant)` · `--green: var(--verify)` | `--yellow: var(--caution)` · `--blue: var(--model)` · `--green` unchanged | Delete all legacy aliases at §3.3 step 4 |
| Comment block 878-881 (`--verify proven / safe / installed / price`) | Replace with the §3.1 "one job" list | So the next edit doesn't re-spread green |
| — | `:root{color-scheme:dark}` | §4 |

**B. Stays `--verify` (the complete list after migration)**
| Selector | Line | Note |
|---|---|---|
| `.proof-log` | 1685 | Verified chip |
| `.proof-link` | 1684 | Hero `ProofBadge`, only when the run is verified (held/claim heroes use their own chip) |
| `.lb-log` | 2217 | Becomes the verified `EvidenceChip` on board rows |
| `.cmt-proven` | 1819-1820 | Becomes `EvidenceChip`: verified variant only; sheet rows get `SHEET` (neutral) |
| **new** `.gh-verified` | — | **Split from `.gh-gain`**: today `.gh-gain` colours both the whp gain (JSX 5130) and the ✓ suffix (5148). The ✓ span gets `.gh-verified{color:var(--verify)}`; `.gh-gain` goes to `--model` (C below) |

**C. `--verify` / `--green` → something else**
| Selector | Line | What it is | New |
|---|---|---|---|
| `.hdr-slug-verify` | 959 | No JSX use found | Delete |
| `.cbtn-dot` | 979 | "Has installed parts" dot on a category pill | `--text-hi` |
| `.slot-card.sel` | 987 | Open/selected slot card border | `--line-control` (if `.sel` means "the user picked this variant", `--action` instead) |
| `.slot-mark-inst`, `.sp-mark-inst`, `.bmap-marker-inst`, `.dot-inst`, `.sp-h2-done .sp-h2-lbl` | 999, 2082, 1963, 1482, 2054 | Installed marks | `--text-hi` |
| `.mod-row.installed`, `.mo-inst` | 1268, 1270 | Installed row tint / label | border `--line-strong`, no tint; label `--text-hi` |
| `.slot-install` | 1031-1033 | Install button (green tint) | Secondary: transparent, 1px `--line-control`, `--text-hi` |
| `.vc-price`, `.rfy-price`, `.act-card-price` | 1056, 1080, 1620 | Prices | `--readout` |
| `.vc-pros` | 1095 | Pros list | `--text` |
| `.d-plug` (+ `.d-diy` `--measure`, `.d-pro` `--danger`) | 1097 | Difficulty traffic light (C10) | all three `--text-2` |
| `.t-pop` | 1037 | Part tags POPULAR / HANDLING / START HERE / FEEL IT | Neutral chip |
| `.v-alert.rec` | 1049 | Recommendation callout | `--surface-raised`, `--text`, 2px left `--line-strong` |
| `.vcard.vactive::before` | 1053 | Active variant stripe (selected) | `--action` |
| `.gcost` | 1139 | Cost gauge gradient | solid `--fill-neutral` |
| `.spd-val.green`, `.spd-delta` | 1145, 1147 | Estimated speed / delta | `--model` |
| `.bok` | 1154 | Build-item OK orb | `--text-2`, no fill |
| `.lc-fuel` | 1171 | Board fuel chip | Same as `.lc-turbo` (neutral) |
| `.gh-gain` | 1248 | Garage whp gain (after the B split) | `--model` |
| `.run-time-big` | 1309 | Run card time | `--readout`; claim card `--text-2`; held `--text-3` |
| `.draggy-ok`, `.draggy-preview-actions` | 1325, 1324 | "✓ Times imported" strip | `.draggy-status` `--text-2`; strip `--surface`, top 1px `--line-strong` (`draggy-import-keyboard.md` §4) |
| `.save-toast` | 1331 | Toast | `--surface-raised`, 1px `--line-strong`, `--text-hi` (§9.7) |
| `.tc-you-dot`, `.tc-you-line`, `.tc-sw-you`, `.tc-you-note strong` | 1342-1343, 1349, 1360 | Your run on the trap chart | dot/swatch `--readout`; line `--text-2` dashed; note `--text-hi` |
| `.tcmp-delta-val.good` (+ `.bad` `--red`) | 1388-1389 | Tune comparison gain | both `--model` (no alarm colour) |
| `.tcmp-headline`, `.tcmp-headline strong` | 1397-1398 | Tune comparison headline panel | `--surface-raised`, 1px `--line-strong`; strong `--model` |
| `.tcmp-ref-gain` | 1403 | Reference gain | `--model` |
| `.splits-table td.split-val` | 1456 | Dragy splits (measured) | `--readout` |
| `.pf-saved` | 1473 | Saved state on profile button | `--surface-raised`, `--text-hi` |
| `.share-copy` | 1474 | Copy link button | Primary: `--action` fill, `--on-action` text |
| `.mtbtn.active.inst` (+ `.mtbtn.active.wish` blue) | 1479-1480 | Installed / Wishlist toggle | both `--action-bg` + `--action` (selected) |
| `.admin-var.on`, `.admin-check`, `.admin-toast` | 1522-1529 | Admin only | `--action` for checked; toast as §9.7. Low priority |
| `.pub-toggle-pill.on`, its thumb | 1538, 1540 | Public switch | track `--action-bg`, border + thumb `--action` |
| `.pub-mod-dot` | 1561 | Public Runs tab dot (BUG-037) | Remove; render `EvidenceChip` |
| `.pbar-ceiling-lbl` | 1575 | "1400+ TOP END" | `--text-3` (§9.4) |
| `.pbar-tick` | 1588 | Goal tick | `--text-hi` |
| `.pbar-wish-gain` | 1587 | Planned hatch (green) | `repeating-linear-gradient(45deg, rgba(92,200,255,.5) 0 4px, transparent 4px 8px)` (`--model` at 50%) |
| `.pbar-wish-lbl-gain` | 1599 | `+109 PLANNED` | `--model` |
| `.act-hero-ready`, `.act-step-now .act-gain`, `.setup-hero-delta` | 1614, 1641, 1703 | Gains | `--model` |
| `.act-safe` | 1631-1633 | `PLUG-IN · REVERSIBLE ✓` chip (C9) | Neutral chip, no ✓ |
| `.setup-tick` | 1708 | Goal tick | `--text-hi` |
| `.setup-ceil` | 1711 | WHP ceiling label | `--text-3` |
| `.setup-cta.saved` | 1776 | Saved CTA | `--surface-raised`, 1px `--line-strong`, `--text-hi` |
| `.lb-da` (in-row) | 1913 | DA on the board | `--text-3` |
| `.lb-req` | 1933-1935 | Board requirement chip | Replaced by the `evidence-labels.md` §4 header line (`--text-3`, no chip) |
| `.hchip-ok` | 1984 | Health chip OK | Neutral chip |
| `.dl-card`, `.dl-tick` | 2138-2139 | Datalog attached (green, ✓ before any server check) | `--surface`, 1px `--line-strong`; replace ✓ with the file glyph in `--text-2` |
| `.rf-cons-ok`, `.rf-cons-ok .rf-cons-lbl` | 2149, 2153 | `WILL RANK` / `UNRANKED FOR NOW` / `WILL SAVE` (§10.1 #5) | border `--line-strong`, bg `--surface-raised`, label `--text-hi` |
| `.pfx-acct-ok`, `.pfx-acct-hd-ok`, `.pfx-acct-sent` | 2266-2271 | Account linked / link sent | border `--line-strong`, `--text-hi` |
| inline `style={{color:"var(--green)"}}` on `.pub-stat-val` (public best) and `.sc-stat-val` (share card best) | JSX 3793, 5838 | Best time (§10.1 #1) | Remove the inline style; class colour `--readout` |

**D. `--measure` / `--yellow` → split by meaning**
| Selector | Line | New |
|---|---|---|
| **→ `--readout` (measured):** `.tm-hero-val`, `.grun-time`, `.lb-you-time`, `.bt-val`, `.bt-val.blue` | 1836, 2195, 1941, 1283-1284 | `--readout` (claim `--text-2`, held `--text-3` via modifiers) |
| `.lb-row-you .lb-rank, .lb-row-you .lb-time` | 1917 | rank `--text-3` (renders `—`); time `--readout` |
| `.lb-row-you` (old hex), `.lb-you`, `.lb-you-hd` | 1916, 1936-1939 | **YOU row (§9.5):** `--surface`, `border:1px solid var(--model-bd)`, no yellow tint; heading `--text-2` |
| `.lb-rank-top` | 1903 | `--text-hi` (#1 isn't coloured) |
| inline `--measure` on `.run-time-big` (mph 5028, trap 5034) and `--blue` (ET 5016, 1/8 5022) | JSX | Remove inline styles; `--readout` |
| inline `--measure` on `.pub-stat-val` (mods 3797) / `.sc-stat-val` (5842); inline `--blue` (fuel 3801, 5846) | JSX | Remove; `--readout` for the count, `--text-hi` for fuel |
| `.pfx-measure` | 2241 (JSX 5763, 5768, 5771) | **Split:** default `.pfx-stat-val` = `--readout` (best time, 5768); whp (5763) and the range (5771) get `.pfx-est{color:var(--model)}` |
| `.gh-stat-val` | 1236 | Default `--readout`; add `.gh-stat-val.est{color:var(--model)}` for whp and ranges (`whp-and-likely-times.md` §4.1) |
| **→ `--model` (computed for your car):** `.t-est-val`, `.vcstat-val`, `.spd-val`, `.act-hero-hp`, `.plan-hero-hp`, `.setup-hero-hp`, `.cmt-stat-hp`, `.sp-gain` | 1110, 1092, 1144, 1612, 1656, 1702, 1817, 2094 | `--model`; also Titillium → Plex Mono 600 per §5 when touched |
| `.tc-ref-line`, `.tc-sw-ref`, `.tc-stat strong`, `.tc-lookup-out`, `.tc-table td:last-child` | 1340, 1347, 1351, 1358, 1370 | `--model` (model curve and lookups). Real sheet points `.tc-real-dot`, `.tc-sw-real` (blue today) → `--text-3` |
| `.tcmp-col.custom .tcmp-big`, `.tcmp-empty strong`, `.tcmp-empty-note strong` | 1381, 1392, 1394 | `--model` |
| `.tcmp-anchor strong` | 1396 | `--readout` if it shows a sourced stock time, `--model` if computed. Jun: check the string |
| `.fb-lbl-mine`, `.fb-you` | 1853, 1857 | `--model` (your car on the field bands) |
| `TIER_COLOR.Transformative` / `TIER_BG.Transformative` | 2348-2349 | `--model` / `--model-bg` |
| `.pbar-tick-goal`, `.pbar-goal-lbl` | 1589, 1600 | `--text-hi` (§9.4) |
| **→ `--caution` (▲ flags only; each must render a ▲, or go neutral):** `.slot-card.warn` (border `--caution-bd`), `.slot-mark-warn`, `.v-alert.warn`, `.ai-warn`, `.bwarn`, `.bwicon`, `.hchip-caution`, `.setup-heads`/`-lbl` (has ▲ HEADS UP), `.grun-check`, `.grun-flag` (top border `--caution-bd`), `.grun-flag-lbl`, `.lb-rank-held`, `.lb-held-why`, `.rf-cons-warn`, `.rf-cons-warn .rf-cons-lbl`, `.pfx-acct`, `.pfx-acct-hd` | 988, 1001, 1047, 1163, 1151, 1154, 1985, 2170-2173, 2193, 2200-2202, 2212, 2214, 2150, 2154, 2264-2268 | `--caution` / `--caution-bg` / `--caution-bd` |
| `.lb-row-held` | 2211 | `border:1px solid var(--caution-bd);background:var(--caution-bg)` (was dashed; solid = we checked it) |
| `.lb-review` | 2216 | Becomes the `▲ HELD` chip (`evidence-labels.md` §3) |
| **→ claim (uncoloured):** `.proof-claim` | 1686 | `color:var(--text-2);background:transparent;border:1px dashed var(--line-control)` |
| `.run-card.run-claim` | 1689 | `border:1px dashed var(--line-control);background:transparent;` **remove `opacity:.75`**; time `--text-2` |
| **→ neutral:** `.t-uni`, `.t-inert`, `.lc-port` | 1042, 1995, 1174 | Neutral chip |
| `.setup-unsaved` | 2169 | `--text-2` |
| `.rfy-note` | 1086 | `--text-2`, drop `opacity:.9` |
| `.dl-error` | 2147 | It's an error: `--danger`, `role="alert"` |
| **→ focus:** `:focus-visible` | 1194 | `outline:2px solid var(--focus);outline-offset:2px` |
| `.rf-input:focus`, `.pf-input:focus`, `.run-ctrl-select:focus`, `.tc-lookup-input:focus` | 1299, 1469, 1438, 1356 | `border-color:var(--text-hi)` and keep the global outline (**don't** keep `outline:none` on `.tc-lookup-input`). Resting borders on the same inputs: `var(--border)` → `var(--line-control)` (C7) |

**E. `--relevant` / `--blue` / old blue hex `rgba(68,153,255,…)`, `#0080ff`, `#00e4ff` → split**
| Selector | Line | New |
|---|---|---|
| **Keep `--model` (planned / computed):** `.slot-mark-wish`, `.dot-wish`, `.sp-enabler-lbl` | 1000, 1483, 2099 | `--model` |
| `.mod-row.wishlist`, `.mtbtn.active.wish` (old hex) | 1269, 1480 | row border `--model-bd`, no tint; toggle per C (`--action`) |
| `.gtq`, `.bt-card.strip-card::before` (gradients) | 1138, 1281 | solid `--model` (gauge) / `--line-strong` (card stripe) |
| **→ neutral:** `.vc-rec-chip`, `.vc-fyb`, `.rfy-badge`, `.t-lb`, `.lc-tuner`, `.cmt-tag-rel` | 1062, 2108, 1077, 1041, 1169, 1813 | Neutral chip. "Fits your build" and "recommended" aren't estimates, and colour mustn't read as a recommendation |
| `.rfy`, `.rfy-alts` | 1075, 1082 | `--surface-raised`, 1px `--line-strong`; divider `--line` |
| `.plan-donor`, `.plan-donor-tag`, `.cmt-next`, `.cmt-next-tag` | 1661-1664, 1864-1867 | `--surface`, 1px `--line-strong`; tag `--text-2`. The donor's time is measured: `--readout` + its chip |
| `.act-card-proof` | 1626 | `--text-2` (and the count itself goes, per `honest-stats-copy.md` Outcome B) |
| `.g-tertiary`, `.act-browse` | 1255, 1642 | Text button: `--text-2`, underlined |
| `.lc-mani` (purple `#c080ff`), `.lc-dp` (`--red`) | 1172-1173 | Neutral chip (purple reads as "fastest overall", red as danger, §2.3) |

**F. Done when** (adds to §12): `grep -nE "var\(--(measure|yellow|relevant|blue|green)" src/App.jsx` returns only the alias lines, then nothing after step 4. `grep -nE "rgba\((0,232,135|255,208,0|68,153,255)" src/App.jsx` returns only the `:root` token definitions. `grep -n "var(--verify" src/App.jsx` returns only the rows in B.

---

## 4. Light and dark

**Dark-only for launch, and no light theme is warranted yet.**
- The audience uses this at night, in garages and in the staging lanes. Dark UIs on OLED phones also don't light up the cabin.
- The data-dense board and readouts were tuned for dark. A light theme would double the contrast work for little gain.
- **Daylight at the strip** is the real risk, and the answer is contrast rather than a theme: v4's floor is 5.78:1 (held-row meta) and every control boundary is ≥ 3:1.
- Set `color-scheme: dark` on `:root`, so native date pickers, selects and scrollbars render dark even when the OS is light.
- `prefers-contrast: more`: `--text-3` → `#B4B4CC`, `--line` → `--line-control`, chip borders 1.5px.
- `forced-colors: active`: chips keep a 1px border in `CanvasText`, SVG glyphs use `currentColor`, so the word and glyph carry the meaning without any of our colours.
- **Revisit** if two or more beta owners report sunlight readability, with a "high-sun" variant (light surface, same semantic hues darkened to pass on white). Not before.
- Social images stay dark (`#0A0A0C`), matching the app.

---

## 5. Type

| Role | Font | Size / line-height | Weight | Colour | Notes |
|---|---|---|---|---|---|
| Readout XL (verified moment) | Plex Mono | 64 / 1 (desktop 56); unit `s` 24 | 600 | `--readout` | Held moment: 48, `--text-2` |
| Readout L (Times hero, profile best) | Plex Mono | 40 / 1; unit 16 | 600 | `--readout` | — |
| Readout M (Garage tiles) | Plex Mono | 22 / 1.1; 19 if > 7 chars (R11) | 600 | `--readout`, or `--model` for estimates | `white-space:nowrap`. At 22px a 7-char range (`6.1–6.6`) is ~92px, so the tile row splits `1fr 1.3fr .9fr` (WHP · 60–130 · ¼ mile), giving the range tile ~115px of content at 375 |
| Readout S (board rows, run cards) | Plex Mono | 17 / 1.2 | 600 | `--readout`; claim `--text-2`; held `--text-3` | — |
| H1 | Titillium | 26 / 1.15 | 700 | `--text-hi` | Profile name, screen titles |
| H2 | Titillium | 22 / 1.2 | 700 | `--text-hi` | Moment headings ("Verified", "Held, not rejected") |
| H3 / row name | Titillium | 15 / 1.3 | 600 | `--text-hi` | — |
| Body | Titillium | 14 / 1.5 | 400 | `--text` | — |
| Small | Titillium | 12 / 1.5 | 400 | `--text-2` | Explainers, consequence text 13 |
| Label | Plex Mono | 10 / 1.4, uppercase, +.08em | 600 | `--text-3` or semantic | **Floor: nothing under 10px** |
| Meta line | Plex Mono | 11 / 1.4, uppercase, +.06em | 400 | `--text-3` | `60–130 · 28 NOV 2026 · DA 410 FT` |
| Wordmark | Plex Mono | 14 (header), 40-56 (social) | 600 | `#FFF` + `/` in `--action` | Unchanged |

**Numbers:** every time, speed, ET, DA, whp and price is in Plex Mono, which is fixed-width, so columns line up without depending on `tnum` support in Titillium. Add `font-variant-numeric: tabular-nums` anyway for any number that falls back. Measured = 2 dp (`6.31`). Estimates = 1 dp range with an en dash and no spaces (`6.1–6.6`) plus an `EST` chip. **No count-up animation on any number**: a time that rolls up from 0.00 shows values that never happened.
**Social change:** the receipt card hero moves from Titillium to Plex Mono, white (C5). `ux/social-templates.md` §1-§4 were amended on 2026-11-30 after V1 = A.

---

## 6. Spacing, radius, elevation

- **Base 4px, grid 8px.** Steps: 4 · 8 · 12 · 16 · 20 · 24 · 32 · 48.
- **375px:** 18px gutters (339px content), as today. Card padding 14px. Row height ≥ 52px for board rows (two lines), 44px minimum for anything tappable.
- **Desktop:** the header scales to 1400px. Content columns: Garage/Parts 720px, Times board 720px, profile 640px, verified-moment dialog 480px, centred.
- **Radius (unchanged):** chip 3, row/button 6, card 8, filter pill 22, sheet top 16. No radius above 8 on data surfaces; rounded "bubbly" cards read as SaaS.
- **Elevation:** no drop shadows. Depth comes from surface steps (`--bg` → `--surface` → `--surface-raised`) and 1px borders, like an instrument panel.
- **No glows** behind numbers or chips in the app. The OG image's corner glows stay on social only, never behind text under 40px (`social-templates.md` §1).

---

## 7. Motion

| Allowed | Duration / easing | Under `prefers-reduced-motion: reduce` |
|---|---|---|
| Verified-moment sheet fade-in (the one peak) | 150ms, ease-out, opacity only | None |
| Consequence block swap (pre-save) | 120ms opacity | None |
| Progress bar fill change | 200ms ease-out on `transform: scaleX` | None (jump) |
| Disclosure (`<details>`) open | Native, no animation | — |
| Skeletons | Static `--surface` blocks. No shimmer. | Static |

**Never:** confetti, particles, bounce, shake, count-up numbers, pulsing ✓, haptics on "would place". Nothing celebratory anywhere except the calm peak of the verified moment (Dani §4.2: "a calm, specific peak"). The held screen gets the same 150ms fade, so the two endings feel equally fair.

---

## 8. Iconography

- **Glyphs as SVG, not text** (C8): ✓ check (verified only), ▲ triangle (held, claim, warnings), › chevron (opens something), ↗ (opens a new tab), ✕ (close / dismiss), ↥ (import). 8px in chips, 16px standalone, 1.5px stroke, `currentColor`, `aria-hidden="true"`. The chip's sr-only sentence carries the meaning (`evidence-labels.md` §2).
- **Bracket marks stay** (`[→]`, `[ ]`): they're part of the current look and read like a terminal.
- **No emoji** anywhere in the UI (the 📷 on the import button goes, per `brand-naming-copy-pass.md` §3).
- **No trophies, medals, flames, rockets, crowns or stars.** A placement is a number in a sentence.
- Car imagery: none in the app chrome. Owner photos only on a public page, with plates blurred.

---

## 9. Components

### 9.1 Evidence chips (supersedes the colour column of `evidence-labels.md` §2; text and sr sentences unchanged)
Base: Plex Mono 600, 10px, uppercase, +.08em, padding 2px 6px, radius 3px, 1px border, `white-space:nowrap`, glyph SVG 8px with 4px gap.

| Chip | Text | Border | Fill | Text colour |
|---|---|---|---|---|
| Verified | `✓ LOG · DRAGY` / `✓ LOG · DATALOG` | solid `--verify-bd` | none; hero: `--verify-bg` | `--verify` |
| Held | `▲ HELD` / `▲ HELD · DRAGY` | solid `--caution-bd` | `--caution-bg` | `--caution` |
| Sheet | `SHEET` | solid `--line-dashed` | none | `--text-2` |
| Claim | `▲ CLAIM` · `▲ CLAIM · EDITED` · `▲ CLAIM · VIDEO` · **`▲ CLAIM · UNCHECKED`** (R23, user runs) | **dashed** `--line-control` | none | `--text-2` |
| Sheet, unchecked | `SHEET · UNCHECKED` | **dashed** `--line-control` | none | `--text-2` |
| Estimate | `EST` | **dotted** `--model-bd` | none | `--model` |
| Featured / Our pick | `FEATURED` · `OUR PICK` | solid `--line` | none | `--text-2` |

**R23 open detail (resolved here, Priya/Sofia to confirm):** a user run that can't be checked shows **`▲ CLAIM · UNCHECKED`** (sr: "Claim. We couldn't check this time against the car, so it doesn't rank."). A sheet row that can't be checked keeps **`SHEET · UNCHECKED`**, because the word "sheet" is its provenance, but it now wears the claim styling (dashed, uncoloured) and never ranks. Same family, honest source.

### 9.2 Range readout (estimate)
`6.1–6.6` Plex Mono 600 in `--model`, `s` once after the range, then the `EST` chip (dotted) under or after it. Sub-line 10px mono `--text-3` for qualifiers (`FEW REAL RUNS AT THIS POWER YET`). Inline in sentences ("We'd estimate **6.4–7.0s** for that"), the range is mono `--model` with no chip, since the sentence already says "estimate". Screen reader: "Estimated 60 to 130 between 6.1 and 6.6 seconds." (R8). A verified time next to its estimate: the time in `--readout` with the ✓ suffix in `--verify`, the range below in `--model` (`EST 6.1–6.6 FOR THIS BUILD`).

### 9.3 Measured readout
`6.31` Plex Mono 600 `--readout`, unit `s` at ~40% size, conditions line under it (11px mono `--text-3`: `60–130 · 28 NOV 2026 · DA 410 FT`), then the evidence chip. A claim's number uses `--text-2`; a held number uses `--text-3`. Colour never upgrades a number; only the chip says what it is.

### 9.4 Progression bar
8px tall, radius 2, `--track` base. **Now** = solid `--model` fill with label `501 WHP NOW` (10px mono `--text-hi`). **Planned** = `--model` 45° hatch at 50% from now to planned, label `+109 PLANNED` in `--model`. **Goal** = 2px × 14px `--text-hi` tick with `GOAL 650` above it (was green). **Top end** = `1400+ TOP END`, the quietest label (`--text-3`). Fill vs track 5.83:1. `role="img"` with the existing `ariaLabel` sentence. No animation under reduced motion. No percentage anywhere on the bar (no fake progress meter, Dani §2.3).

### 9.5 Cards
- **Resting:** `--surface`, 1px `--line`, radius 8, padding 14.
- **Primary / consequence:** `--surface-raised`, 1px `--line-strong`. When the consequence block is a flag (`▲ WILL BE HELD`, `▲ EDITED · WON'T RANK`), its border becomes `--caution-bd`. For a claim outcome it's dashed `--line-control`, and for `WILL SAVE` / `UNRANKED FOR NOW` it stays `--line-strong` with a `--text-hi` label (no green before the server checks).
- **Verified run card:** resting card, time `--readout`, chip verified. No green border or fill on the card itself.
- **Claim run card:** transparent, 1px **dashed** `--line-control`, time `--text-2`. No opacity (fixes the 4.19:1 failure).
- **Held row/card:** `--caution-bg` over `--surface`, 1px solid `--caution-bd`, ▲ in the rank cell, time `--text-3`, reason line 10px mono `--caution`.
- **YOU row (would place):** `--surface`, 1px solid `--model-bd` (blue = your car), rank cell `—`, third line `WOULD PLACE #10 · UNRANKED · …` in 10px mono `--text-2` with `#10` in `--text-hi`. (Was yellow outline and yellow text, which now means "flag".)

### 9.6 Buttons
| Kind | Spec |
|---|---|
| Primary | 48px, full width at 375, `--action` fill, `--on-action` text, Titillium 700 15px, radius 6. One per state. |
| Secondary | 48px, transparent, 1px `--line-control`, `--text-hi` text. Side by side with the primary at ≥ 360px, stacked below. |
| Text | 44px hit area, `--text-2`, underlined, Titillium 600 13px. |
| Inline link | `--action`, underlined, 44px hit area via padding. |
| Disabled | `aria-disabled="true"`, `--surface-raised` fill, `--text-3` text, reason linked by `aria-describedby`. Never `opacity` below 1 on text. |
| Focus | 2px `--focus` outline, 2px offset, on everything. |

### 9.7 Bars, sheets and toasts
- **Draft bar** (pre-save S2): 56px, `--surface-raised`, 1px top `--line-strong`; `Garage now 520 whp` with the number in `--model`.
- **Toasts:** neutral, `--surface-raised`, 1px `--line-strong`, `--text-hi`, no ✓ and no green (`Saved as a claim. Claims don't rank.`). Errors use `role="alert"` in `--danger` text.
- **Header:** unchanged (40px, wordmark left, build chip right).

---

## 10. Screen notes (what each mockup proves)

| # | Screen (mockup) | v4 says | Specs it renders |
|---|---|---|---|
| 1 | Garage, no runs | WHP and the range in blue with `EST`, the static loss line, one dismissible import card, the bar with a white goal tick | `whp-and-likely-times.md` §3-4, `old-screenshot-counts.md` §1.2 |
| 2 | Run form + pre-save build check | Closed-course line at the top (D13 wording), screenshot read with no ✓, the yellow ▲ prompt with `520 whp` and `6.4–7.0s` in blue, two equal buttons | `pre-save-build-check.md` §2, `evidence-labels.md` §5 |
| 3 | Verified moment | White 6.31, green chip as the only green, placement card in neutral, the consequence list above the one orange button | `verified-moment.md` §2-3.1 |
| 4 | Held, not rejected | Yellow ▲ chip, grey 4.30, the R12 reason quoting the blue range, the fix path and the real submission count, no red and no share | `verified-moment.md` §3.5 |
| 5 | Times + board | White best with the ✓ badge, the neutral quicker-claim line, a dashed claim card, SHEET rows with "Driver (unclaimed)", the one real held row, the pinned blue YOU row "would place #10 (unranked)", footers, and a reference strip for the unchecked/claim row styles | `evidence-labels.md` §2-7, `honest-stats-copy.md` §4-5 |
| 6 | Activation "Our pick" | Outcome B: no count, an `OUR PICK` chip, the reversibility line, the price in white, no ✓ and no ★ | `honest-stats-copy.md` §2 |
| 7 | Featured shelf + detail | `FEATURED` and `SHEET` as separate neutral chips, no shop cars (D11), one stock-turbo build, the survivorship line, their time vs your estimate | `specs/featured-builds.md` §4-6, map row 13 |
| 8 | Public profile + share card | "Alex Reyner's S6", white best + green chip + "would place #10 (unranked)", receipt card in Plex Mono white | `share-and-public-profile.md` §4, `social-templates.md` §2 |

**Data used:** board rows are the 60–130 rows from `LEADERBOARD` (`App.jsx:159-175`). **No driver is in the consent log**, so every sheet row reads "Driver (unclaimed)" with car and tuner (D4). The owner on screens 1, 3, 5 and 8 is the demo persona from `demo/seed.js` (Alex Reyner, 2016 S6, Stage 2), which is fictional. Screens 2 and 4 use an unnamed "you" with a 2015 RS7 entered thinly, which is Sofia's GP-1 test shape. The held row (D4.5 S8, 4.71) is the one row Sofia's R9 re-test reports as held. "Would place #10" counts the 9 ranked rows quicker than 6.31 in that data; the build uses `myPlacement()`. Estimates on screens 1, 2 and 7 are **illustrative** until Jun's `timeModel.js` produces them.

### 10.1 Copy and spec conflicts found while drawing (please fix in the source specs)

**Status 2026-11-30:** #1-#5 applied in the source specs (`share-and-public-profile.md` §2, §4.2; `honest-stats-copy.md` §4; `social-templates.md` §1; `evidence-labels.md` §4, §5; `draggy-import-keyboard.md` §3). #5 is a code change (Jun, §3.4 row `.rf-cons-ok`); `evidence-labels.md` §5 already said "no ✓". **#6 is still open:** the wording change in `verified-moment.md` §6 was not applied this pass (legal copy, pending counsel; needs Darrell/Priya to OK the edit). `old-screenshot-counts.md` §1.1 only references the `runs.where_line` key, so it needs no change.
1. **Best time in green** on the share card and public page (`share-and-public-profile.md` §4.2, `honest-stats-copy.md` §4 share-card row) contradicts `verified-moment.md` §2.1 ("the only green on the screen is the chip"). v4: the time is white, the chip is green.
2. **`✓ Available` in `--verify`** for the handle field (`share-and-public-profile.md` §2) breaks the green rule. v4: `Available · theproof.build/@{value}` in `--text-hi`, no ✓.
3. **`social-templates.md` §1 "Numbers"** says estimates carry "likely". R8 removed "likely". It should be `est`.
4. **Board CTA sub-line** `Dragy screenshot or datalog to rank` (`evidence-labels.md` §4) and the form heading `To rank: Dragy screenshot or datalog` (§5) promise a rank that D3-A doesn't give a user run. v4 copy: **`Dragy screenshot or datalog to verify`** and **`To verify: Dragy screenshot or datalog`**. Switch back to "rank" when D3-B ships.
5. **`.rf-cons-ok` paints `WILL RANK` / `UNRANKED FOR NOW` green** (`App.jsx:3234`) before the server has checked anything. v4: neutral `--text-hi` label, no ✓.
6. **The D13 line wording** in `verified-moment.md` §6 and `old-screenshot-counts.md` §1.1 is the older draft. The mockups use the committed line (`e2eeaa6`): "Log runs made at a drag strip, a sanctioned roll-race event or a closed course. Never on public roads."

---

## 11. Decisions for Darrell (visual direction): DECIDED

**Decided 2026-11-30 (Darrell, "Approve V1–V3"): V1 = A, V2 = A, V3 = A**, all as recommended. Recorded in `DECISIONS.md` under "Resolved (Darrell, 2026-11-30)". The table below is kept as the record.

| # | Decision | Options | My recommendation | What it changes |
|---|---|---|---|---|
| **V1** | **What colour is a measured time?** | **A.** White readout; yellow becomes the flag colour only. **B.** Keep the yellow scoreboard number for verified times; claims and estimates still move off yellow; held keeps yellow too (so it shares a colour with the hero). | **A.** One colour, one job. The ✓ chip under the number is what makes it trustworthy, not the number's colour. | Verified moment, Times hero, profile, receipt card, OG copy. Social templates §1 updated after you pick. |
| **V2** | **Claims are uncoloured** (grey text, dashed border) instead of yellow | **A.** Uncoloured (recommended). **B.** Keep yellow dashed. | **A.** "Colour is earned by evidence", it's the clearest pair for colour-blind owners, and it lets "held" own yellow. P3's "Same time. One counts." cover still works: one label is green and solid, the other grey and dashed. | Every claim chip and card, P3 drafts, the social Claim-vs-Log cover |
| **V3** | **Blue means "computed for your car"** (est. whp, ranges, gains, planned parts, the YOU row) | **A.** Blue for estimates (recommended). **B.** Estimates neutral white with the `EST` chip only. | **A.** It separates measured from modelled at a glance, like a predicted line on a datalog, and it's the anchoring guard from the psychology plan made visible. | Garage, Parts cards, Planner, the YOU row; `whp-and-likely-times.md` rule 6 is amended |

Not a decision, just a heads-up: **no light theme for launch** (§4), and the **green audit (C1)** follows from D2 whichever way V1-V3 go.

---

## 12. Acceptance checks (Sofia, once built)
1. `grep -n "var(--verify)" src/App.jsx` matches only evidence-chip and ✓-suffix rules. No price, gain, installed mark, toast, switch or DA is green (screenshot every tab at 375px).
2. No yellow on a measured number or an estimate (if V1 = A). Yellow appears only with a ▲.
3. Every estimate on Garage, Parts and Planner is blue with `EST` or inside a sentence that says "estimate".
4. Claims: dashed border, `--text-2`, no colour, no opacity < 1. axe `color-contrast` passes on Times with a claim card.
5. Focus ring is white and visible on the orange primary, on inputs and on chips (`ProofBadge`).
6. Input borders measure ≥ 3:1 against their background (Chrome picker).
7. ✓ and ▲ render identically on Android Chrome and iOS Safari (SVG), and no glyph is read aloud.
8. Reduced motion: no fade, no fill animation. No count-up on any number in any mode.
9. 375 × 812: no horizontal page scroll on any screen; the Garage range fits on one line (R11).
10. Greyscale screenshot of Times: verified, held, claim and sheet rows are still distinguishable by glyph, word and border style alone.
