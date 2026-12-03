# UX spec: Four social templates (growth plan §1.2)

Owner: Theo · Requested by: Dani (`growth/social-growth-plan.md` §1.2, §1.3) · Publisher: Darrell only (D-S3). No agent touches social accounts.
Brand: The Proof, wordmark `the/proof` (D6 = A). No revenue (D5 = A), so no sponsor, affiliate or "partner" marks on any template.
Labels and colour meaning come from `ux/evidence-labels.md`; social must never show a label the product wouldn't.

---

## 1. Shared rules (all four)

**Canvas and grid**
- 1080 px wide. Margins 72 px left/right. 8 px baseline grid; every block's top lands on a multiple of 8.
- Background `#0A0A0C`. Cards inside a template use `#101017` with a 1 px `#22222E` border, radius 16 px.
- Optional: the OG image's two corner glows (green top-left, orange bottom-right) at the same low alpha. Never behind text that's under 40 px.

**Type** (scale from the app, ×2.88 for 1080 vs 375)
| Role | Font | Size | Colour |
|---|---|---|---|
| Hero number | IBM Plex Mono 600 | 240–300 px | `#FFFFFF` (`--readout`; v4 V1 = A, 2026-11-30) |
| Headline | Titillium Web 700 | 64–88 px, line-height 1.1 | `#FFFFFF` |
| Body | Titillium Web 400 | 40 px, line-height 1.4 | `#DEDEEA` |
| Labels / data lines | IBM Plex Mono 500–600, uppercase, +0.06em | 28–34 px | `#B4B4CC` or `#9494B0` |
| Wordmark | IBM Plex Mono 600 | 40 px (56 px on story) | `the` `proof` `#FFFFFF`, `/` `#FF6A16` |

**Floor: no text under 28 px** at 1080 wide (≈ 10 px on a 375 px phone, the app's own floor). Lowest contrast used: `#9494B0` on `#0A0A0C` = 6.7:1.

**Colour = meaning (same as the app)**
- `#00E887` green and ✓ appear **only** on a verified run's chip (`✓ LOG · DRAGY` / `✓ LOG · DATALOG`). Not on "shipped" items, not on sheet times, not as decoration.
- `#FFFFFF` white = every measured number, including the hero time.
- `#FFD000` yellow = the ▲ flag only: `▲ HELD` where it's the subject. Never a number, never a claim.
- `▲ CLAIM` chip: uncoloured, `#B4B4CC` text, 1 px (2 px at story scale) **dashed** `#60607E` border, no fill.
- `#5CC8FF` blue = computed for your car (an estimate range, est. whp), only where an estimate is allowed (see Numbers).
- `#FF6A16` orange = the wordmark slash and the call-to-action line only.
- `SHEET` chip: `#B4B4CC` text, 1 px `#34344A` border, no fill.

**Numbers**
- Measured times: 2 dp, unit `s`, with conditions (`DA −95 FT`). Measured from evidence only.
- Never an estimate on a template, except in the Build log or a Claim-vs-Log explainer, and then always as a range with "est", in `#5CC8FF` (`ux/whp-and-likely-times.md` rules 2 and 6; R8 retired "likely").
- whp is always "est." and never presented as a dyno result.
- "Ranked #N" only if D3-B shipped and the run is actually ranked. Otherwise "Would place #N".

**People (guardrail §5.1, D4)**
- A named driver, face, car or handle needs a consent-log entry **before** export. Templates have a required `consent_ref` field; leave it empty and the template renders `Driver (unclaimed)` and no handle.
- Plates and VINs blurred (Gaussian, radius ≥ 24 px) in any photo or screenshot.

**Production**
- Build each template as a Figma frame or as a script that shares `outputs/make_og.py`'s tokens and font loader (preferred: one generator, four layouts, data from a JSON file, so numbers are never hand-typed).
- File name: `YYYY-MM-DD_{series}_{slug}_v{n}.png`, PNG, sRGB. Drafts go to `outputs/team/growth/drafts/` for Darrell.
- Every export ships with alt text (template per section) for IG/X/FB alt fields.

---

## 2. Receipt card (1080 × 1350, 4:5) — series "Receipts"

One verified run. **Only `draggy_ocr` or `datalog` runs qualify**: no claims, no held runs, no sheet rows (a sheet time goes in "The Board", labelled SHEET).

```
y 72   the/proof                               60–130 · AUDI 4.0T      ← wordmark 40px | mono 28px #9494B0
y 200  5.00s                                                            ← Plex Mono 600 280px #FFFFFF, "s" 96px
y 520  [✓ LOG · DRAGY]                                                  ← chip: mono 600 34px #00E887, 2px border rgba(0,232,135,.35), radius 6, padding 10×18
y 608  DA 400 FT · E85 · 1/4 9.80 @ 144.0                               ← mono 30px #B4B4CC
y 720  ┌ card #101017 ─────────────────────────────────────────────┐
       │ {Driver name}  or  Driver (unclaimed)                     │   ← Titillium 700 52px #FFF
       │ {Year model} · {Tuner} · {Turbo}                          │   ← Titillium 400 36px #B4B4CC
       │ PORT · SRM MANIFOLDS · W2A · STOCK TRANS                  │   ← mono 28px #9494B0, wraps ≤ 2 lines
       └───────────────────────────────────────────────────────────┘
y 1112 WOULD PLACE #9 ON THE 60–130 BOARD                               ← mono 600 32px #FFFFFF
y 1232 theproof.build/@handle                       Logged 14 Oct 2026  ← mono 30px #FF6A16 | mono 28px #9494B0
```
(Placeholder values for layout only. Real posts need a consent-log entry first.)

Fields (JSON): `time, evidence_kind, da, fuel, et, trap, driver|null, consent_ref, car, tuner, turbo, key_parts[≤4], placement{type:"ranked"|"would_place", n}, handle|null, date`.
States: no `handle` → footer shows `theproof.build`. No DA → drop it from the line (never "DA —"). No ET → line is `DA · fuel` only.
Alt text template: `Receipt card: {time} second 60 to 130, verified from an unedited Dragy screenshot. {car}, {tuner}. {Ranked|Would place} {n} on The Proof's 60 to 130 board.`

---

## 3. Story / Reel cover (1080 × 1920, 9:16) — Receipts, Claim vs Log

Safe zones: keep text out of the top 250 px and bottom 340 px (platform UI). The profile grid crops the cover to the centre, so the **hook and hero number sit inside y 285–1635** (the central 1080 × 1350).

```
y 288  RECEIPTS                                   ← series tag, mono 600 32px #9494B0
y 360  Stock trans. Self-tuned.                   ← hook, Titillium 700 88px #FFF, ≤ 3 lines, ≤ 40 characters total
       Five flat.
y 760  5.00s                                      ← Plex Mono 600 260px #FFFFFF
y 1048 [✓ LOG · DRAGY]                            ← same chip, 38px
y 1460 the/proof                                  ← wordmark 56px
y 1540 Full run on theproof.build                 ← Titillium 600 36px #FF6A16
```
- Claim vs Log variant: hero becomes the label pair, `▲ CLAIM` (uncoloured: `#B4B4CC` text, dashed 2 px `#60607E` border, no fill) above `✓ LOG · DRAGY` (green, solid), each 64 px mono. Hook e.g. `Same time. One counts.`
- No hero number on a Claim vs Log cover if the number is someone's real claim. Use a made-up round example and say so in small type: `EXAMPLE` (mono 28 px #9494B0) under it.
- Alt text template: `Cover: "{hook}" {time} second 60 to 130, verified from an unedited Dragy screenshot.`

---

## 4. Data carousel slide (1080 × 1350) — series "What the fast ones run"

One idea per slide; 4–7 slides. No driver names on any slide (series rule).

### 4.1 Cover slide
Headline (Titillium 700 80 px, ≤ 2 lines), e.g. `What the 10 quickest 4.0Ts on the board run`. Subline mono 30 px #9494B0: `60–130 BOARD · {DATE}`. Slide counter top-right, mono 28 px #9494B0: `1/6`.

### 4.2 Data slide
```
y 72   PORT INJECTION                                 2/6
y 168  8 of the top 10                                ← Plex Mono 600 96px #FFFFFF (a count is a readout, not a flag)
y 320  ██████████████████████████████░░░░░░░          ← 10 cells, 80×80 each, 12px gap:
                                                         run it = #C8C8DC fill; don't = #22222E outline; unknown = dashed #34344A + "?" mono
y 440  RUN IT  8   ·   DON'T  2   ·   UNKNOWN  0      ← mono 30px #B4B4CC
y 560  What the fast cars run, not what makes a       ← Titillium 400 36px #9494B0 (mandatory on every data slide)
       car fast.
y 1200 Source: … (see below)                         ← mono 28px #9494B0
```
- **Source line is mandatory** on every data slide, mono **28 px** `#9494B0`, bottom-anchored at y 1200: `Source: top 10 of the 60–130 board on The Proof, {DATE}. Sheet times from the Audi 4.0T Drag Racing Leaderboard.`
- Numbers come from the same `boardShare()` as the app (`ux/leaderboard-claims-fix.md` §3.2), exported to JSON on the day. Never typed.
- Unknowns are always shown. `5 of 10 · 2 unknown` is the honest form.
- The highlight colour for "run it" is neutral `#C8C8DC`, not green (green = verified run) and not orange (orange = action).
- Alt text: `Port injection: 8 of the 10 quickest cars on the 60 to 130 board run it, 2 don't. What the fast cars run, not what makes a car fast.`

### 4.3 Last slide
Wordmark 56 px centred, then `See where your car would place` Titillium 700 64 px, then `theproof.build` mono 36 px `#FF6A16`.

---

## 5. Build log slide (1080 × 1350) — series "Build log"

Plain text, building in public. Must survive being read without the caption.

```
y 72   BUILD LOG · WEEK 3                       the/proof   ← mono 600 32px #9494B0 | wordmark 40px
y 168  We found a bug and fixed it.                          ← headline Titillium 700 72px #FFF, ≤ 2 lines
y 360  A missing 60–130 time was being read as 0.00s,        ← body Titillium 400 40px/1.4 #DEDEEA, ≤ 60 words
       which put four quarter-mile-only cars ahead of
       everyone. Missing now means missing.
y 760  + SHIPPED   Share links that open on any phone         ← mono 30px: tag #B4B4CC, text #DEDEEA
       ↺ FIXED     Missing times no longer count as 0.00s
       ✕ BROKE     Sign-in on the new domain (fixing now)
y 1232 theproof.build                                       ← mono 30px #FF6A16
```
- Status tags are `+ SHIPPED`, `↺ FIXED`, `✕ BROKE`, `→ NEXT`, all in `#B4B4CC`. **No ✓ and no green**, even for good news. ✓ means a verified run.
- Max 4 status lines. Each ≤ 44 characters so it fits on one line at 30 px mono (≈ 18 px per character, 936 px usable).
- Bugs are posted only after they're fixed (D-S8), and never name the user who hit them.
- Alt text: the headline and body verbatim, then each status line.

---

## 6. Acceptance checks (Darrell / Dani before first use)

1. Each template renders at exact pixel size; no text under 28 px; all text pairs ≥ 4.5:1 (all use the tokens in §1).
2. Green and ✓ appear only on a verified-run chip. Search every export: a Build log or data slide with green fails.
3. A receipt card can't be produced for a claim, held run or sheet row (the generator refuses; Figma: checklist item).
4. An empty `consent_ref` renders `Driver (unclaimed)` and no handle.
5. Data slides carry the source line and the "not what makes a car fast" line, and their numbers match `boardShare()` on the export date.
6. Story covers: hook and number stay inside y 285–1635 (check in IG's cover-crop preview before posting).
7. Every export has filled alt text.
8. No "PROOF.BUILD", "Draggy", "proven", "ranked" (unless D3-B shipped and the run is ranked), "official" or "certified" anywhere.
