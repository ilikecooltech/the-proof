# UX spec: "An old Dragy screenshot counts" (P1-16, GP-3), plus the claim-your-row prefill (P1-17, GP-4)

Owner: Theo · Builder: Jun · Tester: Sofia · Gate: **P0-10 / BUG-013** (the Dragy import must be keyboard-reachable first) · P1-17 also needs P1-03, P0-08 and P1-13's mapper.
Sources: `growth/marketing-psychology-plan.md` §2.3, §2.9 · `growth/funnel.md` §3c, §6 · `specs/run-verification-and-board-eligibility.md` (token issued at parse) · `specs/featured-builds.md` §6.2 (mapper, preview, Undo) · BUG-012 (UTC date).

---

## Part 1: "An old screenshot counts" (P1-16)

> **Why it works (Fogg: ability, plus Zeigarnik):** owners want to log a run, but they think they need a *new* one. Telling them an old screenshot works removes the blocker at the moment they're looking at an empty screen. The Garage line leaves the loop visibly open ("your time isn't on it yet") without nagging. **Honest-use rule (Dani §2.3):** it's true because the token is issued when we read the screenshot, and the run keeps its own date. There's no progress meter, no reminder and no email. The line can be dismissed and stays dismissed.

### 1.1 Times empty state (replaces `App.jsx:6630-6636`)
Shown when `runs.length === 0`, not loading, and the form is closed.

```
No runs yet                                        ← h2, Titillium 700 17px --text-hi
Got a Dragy screenshot in your camera roll?        ← 14px --text-2, 1.5
An old one counts. Import it as it is;
don't retype it.
WE READ THE TIME, EXIT SPEED AND DATE FROM IT.     ← 10px mono --text-3
RETYPING IT MAKES IT A CLAIM.
[D13 slot: runs.where_line]                         ← 11px --text-3, renders nothing until D13
[ Import a Dragy screenshot ]                      ← 48px, --action fill, full width
  Enter a time by hand                             ← 44px text button, --text-2
```
- **Import a Dragy screenshot** opens the run form **and** the file picker in one action. That's the same control BUG-013 makes keyboard-operable (a visually hidden input with a visible focus ring on the label).
- **Enter a time by hand** opens the form with no picker. The form's claim consequence (evidence-labels §5 row 5) does the explaining.
- Loading keeps today's spinner, but replace the `⟳` glyph with a `--surface` 100%×44 skeleton row under `prefers-reduced-motion`. Add `aria-busy` on the list.
- The inline `style={{color:"var(--dim)", fontSize:12}}` goes. `--dim` at 12px isn't in the audited token set, so use the tokens above (`--text-2` / `--bg` 9.74:1, `--text-3` / `--bg` 6.71:1).

### 1.2 Garage import line (new; it sits where the "Run log" section renders, `App.jsx:6176`)
Shown when the vehicle is saved, `runs.length === 0` and `import_line_dismissed` isn't set.

```
┌──────────────────────────────────────────── ✕ ┐  --surface, 1px --line, --r-card, 14px pad
│ Your build is on here. Your time isn't yet.    │  14px Titillium 600 --text-hi
│ Import a Dragy screenshot ›                    │  13px --action, underlined, 44px hit area
│ AN OLD ONE COUNTS                              │  10px mono --text-3
└────────────────────────────────────────────────┘
```
- **✕** is 44×44 with `aria-label="Dismiss the import reminder"`. Dismissal is stored per user (profile, or `localStorage` while anonymous) and never comes back, even on a new session.
- **It disappears for good once any run exists**, claims included.
- It's one card, with no count, no "1 of 3 steps" and no percentage.
- **Import a Dragy screenshot ›** goes to Times, opens the form and opens the picker.

### 1.3 In the run form, after an old screenshot is read
Make it honest about what an old run is checked against (consequence before submit):
- **Date read from the screenshot and more than 30 days old**, a line above the consequence block (11px `--text-2`): **`This run is from {date}. It's checked against your build as it is today, so if you've added parts since, it may read slower than we'd expect.`** Under R9 a slow model-basis run isn't held, it just gets the note, so this is a heads-up, not a warning.
- **No date on the screenshot:** the Date field gets a 1px `--caution-bd` border (v4; the hint is 10px mono `--text-2`, since yellow text travels only with a ▲), plus a hint linked by `aria-describedby`: **`NO DATE ON THE SCREENSHOT · SET THE RUN DATE`**. The default must be the **local** date (BUG-012), not UTC.
- **Open question (Priya):** the `car_snapshot` for an old run is today's build. On a public page that pairs an old time with newer parts. v1 accepts it, and the line above discloses it. A "build at the time" option would be a separate item.

### 1.4 Events and metric
| Event | Props |
|---|---|
| `draggy_import_started` (`funnel.md` §3c; the internal id keeps `draggy`) | `from`: `times_empty` \| `garage_line` \| `run_form` · `input`: `file_picker` \| `keyboard` |
| `import_line_dismissed` *(proposed)* | `from: "garage"` |
| `run_logged` *(new prop, proposed)* | `run_age_bucket`: `lt_7d` \| `7_30d` \| `30_365d` \| `gt_365d` \| `unknown`, from the OCR date vs the import date |

**Metric:** `vehicle_setup_saved` → `run_logged` (target 50%, `funnel.md` §6). `run_age_bucket` shows whether old screenshots are what moved it. **Guard:** no rise in `edited_after_ocr`.

### 1.5 Acceptance checks
1. With no runs, Times shows §1.1. Tab reaches **Import a Dragy screenshot**, and Enter opens the picker (BUG-013).
2. A Garage with a saved vehicle and no runs shows the line. ✕ hides it, and it stays hidden after a reload and a new session. Logging a claim also removes it for good.
3. No progress meter, step count or reminder exists on either surface.
4. An old screenshot with a date shows the "checked against your build as it is today" line. One with no date flags the Date field, and the default date is local.
5. The D13 slot renders nothing while D13 is open.
6. `draggy_import_started` fires once per import with the right `from` and `input`.
7. All copy says "Dragy" (`grep -n "Draggy" src/App.jsx` finds no user-facing string on these surfaces).

---

## Part 2: Claim-your-row prefill (P1-17, GP-4): the preview

> **Why it works (unity + endowment + activation energy):** these are the people who built the board. Their row already describes their car, so the biggest setup job is already done for them, and the build they confirm is theirs. **Honest-use rule (Dani §2.9):** it's offered only after Darrell confirms the claim. Nothing is written to installed until the driver confirms each group. Unmapped parts are listed, never guessed. There's no pressure to claim, and "remove my name" keeps equal weight on the P1-03 route.

### 2.1 When
Once, after Darrell confirms a "This is me" claim (P1-03) and the driver is signed in. The entry point is a Garage card above the build map: **`Your sheet row is confirmed. Start your build from it? ›`**, with a ✕ to dismiss. It never shows to anyone else. It isn't a modal, so the driver can ignore it.

### 2.2 The preview (a full sheet, `role="dialog"`, focus on the h2)
```
Start from your sheet row                       ← h2, 22px --text-hi
These are the parts the sheet lists for your    ← 13px --text-2
car. Untick anything that's changed.

POWER                                           ← 10px mono --text-3, group heading (h3)
[✓] Xona XR5756 turbos
[✓] Stage 3 tune · tuner as listed
[ Add 2 to my build ]   Skip                    ← per group: 44px primary + text button

FUEL
[✓] Port injection
[ Add 1 to my build ]   Skip

ALREADY IN YOUR BUILD                            (only if there's a conflict)
Downpipes: you have {X} · the sheet lists {Y}
( ) Keep mine   ( ) Use the sheet's             ← radio, "Keep mine" preselected

NOT IN OUR CATALOG · WE DIDN'T GUESS            ← 10px mono --text-3
· Billet manifolds
· Catless downpipe (brand not listed)
· Custom tune (C4 / ET Spec)
Add them in Parts if we carry them.             ← 12px --text-2

[ Done ]
```
- **Groups** follow the catalog categories. Each group writes **only** when its **Add {n} to my build** is pressed. Afterwards the group collapses to **`Added {n} · Undo`**. Undo restores the exact installed state from before that group (a snapshot per group).
- **Skip** collapses the group to **`Skipped`** with **`Add them`** to reopen it.
- **The counts are real**, from the mapper. If every item is unticked, the button reads **`Add 0`** and is `aria-disabled`.
- **Conflicts:** a slot the driver already has installed defaults to **Keep mine**. We never overwrite their own entry silently.
- **The mapper is the featured-builds one** (`specs/featured-builds.md` §6.2). Exact matches only, the same "no inferred parts" rule.
- **Done** closes the sheet, opens the Garage with the new whp, and shows the toast **`Your build is updated. It's what the check uses for your runs.`** That line ties the prefill to P0-12, so the driver knows why it matters.
- **No time is copied.** The sheet time stays a `SHEET` row on the board. The driver logs their own Dragy run to get a ✓.

### 2.3 Accessibility
Each group is a `fieldset` with a `legend` (the group heading). Checkboxes and radios are native. Focus goes to the next group after Add or Skip, and back to the Garage card on Done. Contrast uses the existing pairs (`--text-hi`, `--text-2`, `--text-3` on `--surface`, all ≥ 6.42:1).

### 2.4 Event and checks
- `row_claim_prefilled {parts_added, parts_unmapped}` fires once, on **Done**, as integers. It carries no driver, name or row id.
- Checks: (1) the card never shows without a confirmed claim; (2) no `builds` write happens until a group's Add is pressed (network tab); (3) Undo per group restores the exact prior `installed_map`; (4) every unmapped item is listed, and none is mapped by guess; (5) a conflicting slot defaults to Keep mine; (6) keyboard and screen reader can complete the whole flow at 375px.
