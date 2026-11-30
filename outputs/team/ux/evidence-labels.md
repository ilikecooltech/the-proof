# UX spec: Evidence labels, held runs, the board header, unranked placement and unclaimed drivers

Owner: Theo · Builder: Jun · Tester: Sofia · Sources: `specs/run-verification-and-board-eligibility.md` (P0-04), DECISIONS D2/D3/D4 (resolved 2026-11-29), P0-08.
Product name: **The Proof** (D6 = A). Timer brand is spelled **Dragy** in all user-facing copy; internal ids (`draggy_ocr`, `.draggy-*`, `/api/parse-draggy`) stay as they are (see `ux/brand-naming-copy-pass.md` §3).

---

## 0. The rules this spec enforces

**D2, word for word:** *Verified = an unedited Dragy OCR result or a matching datalog that passes the plausibility band. Video links are supporting evidence only.*

That gives four words. Each has exactly one meaning, and no screen uses any of them loosely:

| Word | Means | Never used for |
|---|---|---|
| **Verified** | Evidence (`draggy_ocr` or server-checked `datalog`) **and** plausible. Only these runs get ✓ and green. | Sheet rows, video, held runs, "handle available", "link copied" |
| **Claim** | A time with no qualifying evidence: typed by hand, edited after OCR, or video only | — |
| **Held** | Evidence-backed (or a sheet row) but outside the plausibility band. Shown, not ranked. | Claims (a claim isn't held, it just doesn't rank) |
| **Sheet** | A row imported from the community sheet. We hold no log for it. It can rank if plausible, but it is **never** called verified. | — |

**Retired:** "Proven" / "✓ PROVEN" (`App.jsx:3781, 4949, 6126, 6733, 7301`), "Verified by time slip" (`App.jsx:3767`), "DATALOG REQUIRED" (`App.jsx:7040`), "VERIFIED BAND" (`App.jsx:7097, 7190`), "REVIEW" (`App.jsx:7102, 7195`). There is no reviewer under D2-A, so "REVIEW" promises something that doesn't happen.

**Colour rule:** `--verify` #00E887 and the ✓ glyph appear **only** on verified runs. A run with Dragy evidence that fails plausibility is Held, so it shows ▲ in `--caution`, not ✓. (v4, approved 2026-11-30: measured times are white `--readout`, claims are uncoloured, estimates are `--model` blue; full chip styling in `visual-direction-v4.md` §9.1, which supersedes the colour columns below where they differ.) This is the main change from today's `runProof()`, which equates "has evidence" with "proven".

---

## 1. What the code does today that breaks D2

| # | Where | Today | Required |
|---|---|---|---|
| 1 | `runProof()` `App.jsx:3756–3769` | `proven = hasDatalog \|\| hasSlip`, so any `videoUrl` gives "✓ LOG" / "Verified by time slip" | Derive the label from `evidence_kind` + verdict (§2 table). Video alone gives `▲ CLAIM · video`. |
| 2 | `getRunConsequence()` `App.jsx:6307` | `proven` includes `videoUrl`, so a video-only 60–130 says **WILL RANK — "Datalog attached"** | Video is supporting only, so the result is **WON'T RANK** (§5). |
| 3 | Same function | No edited-after-OCR branch | Add one, ahead of every other branch except "no time" (§5). |
| 4 | Board ranked rows `App.jsx:7076` | Every ranked row says `✓ LOG`, including sheet rows | Sheet rows say `SHEET`. Only `draggy_ocr`/`datalog` rows say `✓ LOG · …`. |
| 5 | `.run-card.run-claim` `App.jsx:2760` | `opacity:.75` on the whole card | `--text-3` text at 75% over `--bg` is **4.19:1**, under AA 4.5:1 for 10px text (WCAG 1.4.3). Remove the opacity. Make it "quieter" with dashed border + transparent fill + `--text-2` value colour (§2). |
| 6 | `.draggy-ok` `App.jsx:2396, 6466` | "✓ Times imported" in green on a green strip, before plausibility is known | Neutral: no ✓, no green (see `draggy-import-keyboard.md` §4). |
| 7 | Builds cards `App.jsx:4949, 7301` | `✓ PROVEN` on any sheet row with a 60–130 time, plus `#{r.rank} on the board` from the **stored** rank column | Show `SHEET` for sheet rows and the evidence chip for user builds. Show the derived rank from `rankBoard`, never `r.rank`. |
| 8 | Profile Rank stat `App.jsx:6662` | Counts every faster sheet row, held rows included | Use the same derived placement as the board (§6). |
| 9 | Board ranked rows `App.jsx:7054` | `<button>` with no `onClick` | It's a no-op control. Either make it a `<div>` (v1) or wire it to the row detail + "Report this time" (P1-03). Don't ship a button that does nothing. |
| 10 | Row keys `App.jsx:7054, 7087, 7285` | `run.driver + run.t60130`, `lb-${r.driver}` | Once drivers are anonymised (§7) many rows share "Driver (unclaimed)", so keys collide. Key on a stable row id. |

---

## 2. The chip set

One component, `EvidenceChip({ kind, verdict, editedAfterOcr, size })`. All variants share the `.proof-chip` base (`App.jsx:2751`): Plex Mono 600, uppercase, letter-spacing .08em, padding 2px 6px, `--r-chip` 3px, `white-space:nowrap`.
**Size: raise to 10px from 9.5px.** 9.5px is flagged in the CSS itself as under the 10px floor, and these are the trust-critical labels.

The glyph is always `aria-hidden="true"`, and every chip carries an `sr-only` sentence (the "Screen reader" column), so the glyph and colour are never the only signal (WCAG 1.4.1).

| Variant | When | Visible text | Text colour | Border | Fill | Screen reader |
|---|---|---|---|---|---|---|
| **LOG · Dragy** | `draggy_ocr`, unedited, plausible | `✓ LOG · DRAGY` | `--verify` | 1px solid `--verify-bd` | none (hero badge: `--verify-bg`) | Verified. Unedited Dragy screenshot, passes the plausibility check. |
| **LOG · datalog** | `datalog`, server-matched ±0.02 s, plausible | `✓ LOG · DATALOG` | `--verify` | 1px solid `--verify-bd` | as above | Verified. Datalog matches the time and passes the plausibility check. |
| **Datalog, unchecked** *(only if Jun ships `datalog_unverified`, spec §4)* | datalog attached, parsed client-side only | `DATALOG · UNCHECKED` | `--text-2` | 1px solid `--line-dashed` | none | Datalog attached but not checked by the server yet. Doesn't rank. |
| **Claim** | `none`: typed by hand | `▲ CLAIM` | `--text-2` | 1px dashed `--line-control` | none | Claim. No screenshot or datalog, so it doesn't rank. |
| **Claim · edited** | `none` + `edited_after_ocr` | `▲ CLAIM · EDITED` | `--text-2` | 1px dashed `--line-control` | none | Claim. Time was changed after the screenshot was read, so it doesn't rank. |
| **Claim · video** | `video` only | `▲ CLAIM · VIDEO` | `--text-2` | 1px dashed `--line-control` | none | Claim with a video link. Video is supporting evidence. It doesn't verify or rank a run. |
| **Held** | evidence-backed (or sheet) but `verdict.held` | `▲ HELD` (run lists add the basis: `▲ HELD · DRAGY`) | `--caution` | 1px solid `--caution-bd` | `--caution-bg` | Held, not ranked. {heldReason}. |
| **Sheet** | `external_sheet`, checked | `SHEET` | `--text-2` | 1px solid `--line-dashed` | none | From the community sheet. We hold no log for this time. |
| **Sheet · unchecked** | `external_sheet`, `verdict.checked === false` | `SHEET · UNCHECKED` | `--text-2` | 1px dashed `--line-control` | none | From the community sheet. Not enough data to check, so it doesn't rank. |

Why this works visually:
- **Solid green with ✓** = settled fact. **Dashed grey with ▲, no colour** = take it with salt (claim). **Solid yellow with ▲ + tint** = we looked and it doesn't add up (held). **Neutral grey, solid, no glyph** = someone else's record (sheet).
- Claim vs Held: claim is uncoloured (`--text-2`, dashed `--line-control`) and held is `--caution` (solid, tinted), so they differ in colour, border style and word, and stay distinguishable in greyscale and to colour-blind users.
- Sheet is deliberately un-coloured. It isn't a judgement either way, and colouring it green would claim a verification we didn't do.

**Interactive chip** (`ProofBadge`, the Times hero `App.jsx:3774`): same text + ` ›`, so `✓ LOG · DRAGY ›`. It keeps the `<a>`, min-height 44px (`.proof-link`), and the sr sentence + "Open run detail."

**Where each chip goes:**
- Times → My runs → `.run-card` top row (replaces `proof.label`).
- Times hero `ProofBadge`.
- Garage `.gh-stat` 60–130 suffix: `✓` (verified) / `est` / `claim` stays, but its sr-only text changes from "proven" to "verified".
- Board rows, right column under the time (replaces `.lb-log` "✓ LOG" and `.lb-review` "REVIEW").
- Public page best time + Runs tab (see `share-and-public-profile.md` §4).
- Builds cards (replaces `.cmt-proven`).

**Run card for a claim** (replacing `opacity:.75`): `border:1px dashed var(--line-control); background:transparent;` time value `--text-2` (not `--text-hi`), every other text token unchanged. Contrast: `--text-2` on `--bg` 9.7:1, `--text-3` on `--bg` 6.7:1.

---

## 3. Held rows

Held rows keep today's shape (`.lb-row-held`: 1px solid `--caution-bd`, `--caution-bg` fill over `--surface` (v4 §9.5; solid = we checked it), `▲` in the rank cell, time in `--text-3`), with three changes:

1. **Change the right-column label** from `REVIEW` to the chip **`▲ HELD`**.
2. **Make the reason line specific.** Replace `HELD — {t}s IS OUTSIDE THE VERIFIED BAND` with a short, upper-case form of `heldReason`, in `.lb-held-why` (10px mono `--caution`, wraps; don't truncate):
   - Trap basis (sheet rows and runs with mph): **`HELD · 0.6S FASTER THAN ITS 139 MPH EXIT SUPPORTS`**
   - Model basis (user runs): **`HELD · 0.8S FASTER THAN THE MODEL FOR 520 WHP`**
   - "Slower" variants use the same pattern with `SLOWER`.
3. **Make the full `heldReason` actionable for the right person.** Today it ends "verify units or attach a datalog", which only the owner can do.
   - On **your own** held run (Garage `.grun-flag`, the run detail, and your pinned board row): keep the full sentence, then the CTA **Check the run** (opens it). If the run is a Dragy import, add the line **Check the screenshot was 60–130 in mph, not km/h.**
   - On **someone else's** row (the board, a public page): sr-only text = `Held, not ranked. {gap}s {faster|slower} than {basis}.` with no instruction. The P1-03 control **Report this time** is added there when that ticket lands.

Held entries sit below the ranked rows in time order, as today (`rankBoard`), and never carry a rank number.

---

## 4. Board header line, footer and CTA

### Header (replaces `App.jsx:7040`)
Two lines, `.lb-req-line` style (Plex Mono 10px, .06em, `--text-3`, padding 10px 0 0), with a 2px gap between them:

```
60–130 · AUDI 4.0T
RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK  ·  HOW WE VERIFY ›
```

- At 375px, line 2 wraps after "TIME" (the link sits on its own line). That's fine and expected. Don't truncate.
- It's true under both D3-B (log + sheet rows rank) and the D3-A fallback (only sheet rows rank). It never calls sheet rows "verified".
- **Drop "CATLESS DOWNPIPES".** Not every row has been confirmed catless, and we can't claim it for user runs. (Priya: if it's a real eligibility rule, it belongs in the check, not the header.)
- **HOW WE VERIFY ›** is a tertiary link in `--text-2`, underlined, with a 44px-tall hit area. It opens a small disclosure directly under the header (`<details>`/`<summary>`, so no new dialog). Body (12px Titillium `--text-2`, 1.5 line-height, 8px padding):

> **Verified** means an unedited Dragy screenshot, or a datalog that matches the time, and the time passes a plausibility check against the car's power or its exit speed.
> **Sheet** times come from the Audi 4.0T Drag Racing Leaderboard community sheet. They rank if they pass the same check, but we don't hold their logs.
> **Held** times are shown but not ranked because they don't add up.
> **Claims**, including times with only a video link, don't rank.

### Footer (replaces `App.jsx:7202–7206`)
`.lb-hidden` style (10px mono `--text-3`):
- **D3-B** (board-wide count): **`▲ 12 CLAIMED TIMES NOT SHOWN · CLAIMS DON'T RANK`**
- **D3-A fallback** (only the user's own claims are known): **`▲ 3 OF YOUR TIMES ARE CLAIMS · NOT SHOWN`**
- Singular forms: `1 CLAIMED TIME NOT SHOWN`, `1 OF YOUR TIMES IS A CLAIM`.

Then the attribution line (D4-A), directly below it, 10px mono `--text-3`:
**`SHEET TIMES: AUDI 4.0T DRAG RACING LEADERBOARD ↗ · REMOVE MY NAME`**. The sheet name links to the sheet (`target="_blank"`, `rel="noopener"`, `aria-label="Audi 4.0T Drag Racing Leaderboard, Google Sheet, opens in a new tab"`). "Remove my name" goes to the P1-03 route. Both have 44px hit areas.

### CTA (replaces `App.jsx:7208–7210`)
**`Log a run`**, with the sub-line inside the button on a second line, 10px: **`Dragy screenshot or datalog to verify`** (D3-A: a user run doesn't rank, so don't promise it; switch back to "to rank" when D3-B ships. `visual-direction-v4.md` §10.1 #4). Same `.lb-cta` (46px, filled `--action`).

---

## 5. The run form: consequence before save, and the edited-after-OCR warning

`getRunConsequence()` is re-ordered and re-worded. The first match wins. It keeps the `.rf-cons` block (`role="status"`) directly above the Save buttons.

| # | Condition | Tone | Label | Text |
|---|---|---|---|---|
| 1 | No time | muted | `NO TIME YET` | Import a Dragy screenshot or enter a time. |
| 2 | **OCR succeeded and `time` or `mph` differs from the OCR value** (compare after unit-strip, 2 dp) | warn | `▲ EDITED · WON'T RANK` | You changed the time from the screenshot (5.40 → 4.40). It'll save as a claim and won't rank. **Restore 5.40** |
| 3 | 60–130 and verdict held (evidence present) | warn | `▲ WILL BE HELD` | {heldReason}. It saves, but won't rank until it checks out. |
| 4 | Video only | warn | `▲ CLAIM · WON'T RANK` | A video link is supporting evidence. To rank, import the Dragy screenshot or attach a datalog. |
| 5 | No evidence | warn | `▲ CLAIM · WON'T RANK` | No screenshot or datalog, so it saves as a claim and stays off the board. |
| 6 | Evidence, not 60–130 | ok | `WILL SAVE` | Saved with its screenshot. The board ranks 60–130 only. |
| 7a | Evidence, 60–130, plausible, eligible (D3-B, signed in, public) | ok | `WILL RANK` | Enters the {class} board at #{place}. |
| 7b | Same, but not eligible yet | ok | `UNRANKED FOR NOW` | Would place #{place} (unranked). {reason from §6}. |

Rows 7a and 7b carry **no ✓**. Until the server has checked the evidence token (spec §"Who is allowed"), nothing is verified yet. The ✓ appears on the saved run only once `api/submit-run` returns `evidence_kind`. If the server downgrades the run (an expired or reused token, edge case 9), the saved run shows `▲ CLAIM` and a toast: **Saved as a claim. That screenshot was already used or has expired.**

**Edited-after-OCR detail (row 2):**
- Mph change copy: **You changed the exit speed from the screenshot (131.4 → 135.0).** If both changed: **You changed the time and exit speed from the screenshot.**
- **Restore 5.40** is an inline text button (`--action`, underlined, 44px hit area) that puts back both OCR values and clears the warning. Its accessible name: "Restore screenshot values: 5.40 seconds, 131.4 mph".
- **Field-level hint** under the edited input, linked by `aria-describedby`: **`SCREENSHOT READ 5.40`** (10px mono `--text-2`; yellow only travels with a ▲). The input border becomes 1px `--caution-bd` (≈3.4:1 on `--surface`).
- Editing fuel, tires, DA, notes, surface or date **doesn't** trigger this (spec §Definitions).
- **Save button label** follows the outcome: rows 2, 4 and 5 give **Save as claim**, rows 3, 6 and 7 give **Save run**. The separate underlined `.rf-claim` button (`App.jsx:6612`) is removed, since the main button already says it.
- **The saved run** shows `▲ CLAIM · EDITED`. Its detail adds **`TIME EDITED AFTER SCREENSHOT · SCREENSHOT READ 5.40`**, so the original value stays visible to the owner.

**Form heading and video field:**
- `Datalog · required to rank` (`App.jsx:6422`) becomes **`To verify: Dragy screenshot or datalog`** (D3-A wording; "To rank:" returns with D3-B).
- `Video / Slip URL` (`App.jsx:6578`) becomes **`Video link (optional)`**, with a hint linked by `aria-describedby`, 10px mono `--text-3`: **`SUPPORTING ONLY · DOESN'T VERIFY A RUN`**.

---

## 6. Your placement: ranked, or "would place #N (unranked)"

One function, `myPlacement()`, feeds the board's "you" row, the Profile Rank stat and the run-form 7a/7b line, so they can't disagree. Placement = 1 + the number of **ranked** board rows strictly faster (the same rule as `App.jsx:7157`, not the Profile version at 6662).

| State | Board (pinned "you" row, `.lb-row-you`, 1px solid `--model-bd` outline: blue = your car) | Profile Rank stat |
|---|---|---|
| **Ranked** (D3-B, verified, plausible, signed in, public) | Appears **inside** the ranked list at its rank (not pinned), with `YOU ·` before the name, `.lb-row-you` outline, and its evidence chip. | `#4` (value `--text-hi`), label `Rank` |
| **Unranked: D3-A fallback** | Pinned below the list. Rank cell: `—` (`--text-3`, `aria-hidden`). Name: `YOU · {NAME}`. Spec line: `{MODEL} · {TUNE}`. Third line (10px mono `--text-2`, `#4` in `--text-hi`): **`WOULD PLACE #4 · UNRANKED · USER RUNS DON'T RANK YET`**. Right column: time + `✓ LOG · DRAGY` chip. | `—` with sub **would place #4** (10px `--text-3`) |
| **Unranked: private** | As above, third line **`WOULD PLACE #4 · UNRANKED · MAKE YOUR BUILD PUBLIC TO RANK`**. The whole row opens Profile → Public page. | `—` + **would place #4** |
| **Unranked: signed out** | Third line **`WOULD PLACE #4 · UNRANKED · SIGN IN TO RANK`**. The row opens Profile → Account. | `—` + **would place #4** |
| **Held** | Today's held "you" row, with the §3 changes. No number anywhere. | `—` + **held** |
| **No verified run** | No "you" row. | `—` |

- **The "(unranked)" wording:** the visible form is `WOULD PLACE #4 · UNRANKED` (uppercase mono, matching the board). Where it's sentence case (Profile sub, run form) it's **would place #4 (unranked)**.
- **Never render a two-digit rank number** (`04`) in the rank cell for an unranked row, which is what `App.jsx:7163` does today. A number in that cell reads as a rank.
- **Screen reader** for the pinned row: "Your best, 5.12 seconds, verified. Would place 4th. Unranked: {reason}."
- **Gap line**: keep `0.04S TO #3` on the spec line in every state, because it's still useful when unranked.

---

## 7. "Driver (unclaimed)" (D4 default)

Applies to every sheet row whose driver hasn't cleared by launch.

- **Name cell** (`.lb-name`, 15px Titillium): `Driver` in `--text-2` weight 600, then ` (unclaimed)` in `--text-3` weight 400. Contrast on `--surface`: 9.3:1 and 6.4:1.
- **Spec line**: car + tuner as now (`2017 RS7 · APR · E85`). D4 says "car + tuner", so the tuner stays.
- **Screen reader**: "Unclaimed driver, 2017 RS7, APR tune."
- **Same treatment** on Builds "From the leaderboard" cards (`App.jsx:7288`), the trap chart tooltips, and anywhere else `run.driver` renders.
- **Interaction**: a tertiary **This is me** link on the row detail, routed through P1-03 (copy owned there). Until P1-03 ships, show no link rather than a dead one.
- **Data, not just display:** the uncleared name must be removed from the shipped data (the `LEADERBOARD` constant and the `leaderboard` table) and replaced by `null`, with the UI rendering `Driver (unclaimed)` for `null`. Hiding it with CSS or at render time still publishes the name in the JS bundle and the API response. This is P0-08 AC (4).
- **Dedupe logic**: `publishedDrivers` (`App.jsx:7220`) matches by name. With null names it must skip null rather than collapse every unclaimed row into one.
- **Cleared drivers** (D4-A yes): real name, plus the footer attribution line from §4.

---

## 8. Contrast (computed from `App.jsx:1945–1980`)

| Foreground | Background | Ratio | AA (4.5 text / 3.0 non-text) |
|---|---|---|---|
| `--verify` #00E887 | `--surface` #101017 | 11.6:1 | ✔ |
| `--verify` | `--bg` #0A0A0C | 12.1:1 | ✔ |
| `--caution` #FFD000 | `--surface` | 12.9:1 | ✔ |
| `--caution` | held fill (`--caution-bg` over `--surface`) | 11.58:1 | ✔ |
| `--text-2` (claim chip, claim time) | `--bg` / `--surface` | 9.74 / 9.33:1 | ✔ |
| `--line-control` #60607E (claim dashed border) | `--bg` / `--surface` | 3.27 / 3.13:1 | ✔ (non-text) |
| `--text-2` #B4B4CC (SHEET) | `--surface` | 9.3:1 | ✔ |
| `--text-3` #9494B0 (SHEET · UNCHECKED, header) | `--surface` / `--bg` | 6.4 / 6.7:1 | ✔ |
| `--text-3` at **opacity .75** (today's claim card) | `--bg` | **4.19:1** | ✘ fails 1.4.3 at 10px. Fixed by §2. |
| `--action` #FF6A16 (Restore link) | `--surface` | 6.6:1 | ✔ |

Chip borders are decorative (the text identifies the chip), so 1.4.11 doesn't apply to them. The interactive `ProofBadge` is identified by its text, and its focus ring is the global `:focus-visible` `--focus` outline (white 2px, 2px offset, 19.78:1 on `--bg`).

---

## 9. Acceptance checks (Sofia)

Use the demo build with seeded runs, one of each kind: OCR unedited plausible, OCR then edited time, OCR then edited mph, OCR implausible, video only, typed claim, datalog. Seeded sheet rows: plausible, implausible, no trap, no 60–130.

1. **No "proven".** `grep -n "Proven\|PROVEN\|Verified by time slip\|DATALOG REQUIRED\|VERIFIED BAND\|REVIEW" src/App.jsx` returns no user-facing strings (comments are OK).
2. **Unedited Dragy, plausible.** The run card and hero show `✓ LOG · DRAGY` in green, and the sr text begins "Verified."
3. **Edit time after OCR.** Before save, the consequence block reads `▲ EDITED · WON'T RANK` with old → new values, the field shows `SCREENSHOT READ x.xx`, and the button reads "Save as claim". **Restore** puts back both values and the block returns to WILL RANK / UNRANKED FOR NOW. Editing fuel/tires/notes doesn't trigger it.
4. **Edit mph only** shows the same warning with the exit-speed wording.
5. **Saved edited run** shows `▲ CLAIM · EDITED` and is absent from the board. The run detail shows the original screenshot value.
6. **Video only.** The consequence says `▲ CLAIM · WON'T RANK` with the "supporting evidence" sentence. The saved chip reads `▲ CLAIM · VIDEO`, never ✓, and never green. It's not on the board.
7. **Implausible Dragy run.** The chip reads `▲ HELD · DRAGY` (solid yellow, not green). The board row shows the specific reason line, `▲ HELD` on the right, and no rank number.
8. **Sheet rows.** Every plausible sheet row shows `SHEET` (grey), never `✓`. A no-trap row shows `SHEET · UNCHECKED` and no rank. Builds cards show `SHEET`, not `✓ PROVEN`, and their `#N` equals the board's derived rank.
9. **Header.** It reads exactly per §4 and wraps (doesn't truncate) at 375px. "HOW WE VERIFY ›" opens and closes by keyboard, and the text says video doesn't rank.
10. **Footer counts.** The claim count equals the number of claim runs in the seed (D3-B: all users; D3-A: yours) and uses correct singular/plural.
11. **Unranked fallback.** With D3-A (or a private profile), the "you" row shows `—` in the rank cell (no `04`) and `WOULD PLACE #N · UNRANKED · …` with the correct reason. Profile Rank shows `—` + "would place #N". **The N on Profile, board and run form is identical.**
12. **Held seeded rows don't change N.** Adding a faster *held* sheet row leaves "would place #N" unchanged (regression of the Profile count bug).
13. **Unclaimed.** Uncleared rows read "Driver (unclaimed)" on the board, in Builds, and in trap-chart tooltips. `grep` of the built bundle and the `leaderboard` API response for each uncleared driver's real name returns nothing. Two unclaimed rows with the same time both render (no key collision warning in the console).
14. **Claim card contrast.** axe `color-contrast` passes on Times → My runs with a claim card present. There's no `opacity` under 1 on `.run-claim`.
15. **Screen reader** (NVDA or VoiceOver): each chip variant announces its sr sentence, and no glyph is read aloud ("black up-pointing triangle", "check mark").
16. **Ranked board rows** are either non-interactive or open something. Tabbing to a row and pressing Enter never does nothing.

---

## 10. Open questions

- **Jun:** do you ship server-side datalog checking or `datalog_unverified` for v1? If the latter, use the `DATALOG · UNCHECKED` chip. I recommend **against** the spec's placeholder of labelling it `✓ LOG · datalog`, because a ✓ on something that can't rank breaks D2.
- **Priya:** an OCR'd **drag-strip timeslip** goes through the same endpoint. It can't produce a 60–130 so it never ranks, but its chip shouldn't say "DRAGY". I propose `✓ LOG · SLIP` with the same styling. Confirm.
- **Priya:** is "catless downpipes" an eligibility rule? If yes, it moves into the check and §4's explainer.
