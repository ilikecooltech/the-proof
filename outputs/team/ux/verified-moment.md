# UX spec: The verified-run moment (P1-15, Dani's GP-2)

Owner: Theo · Builder: Jun · Tester: Sofia · Status: **Ready for build after P0-02, P0-03, P0-04, P0-14** (backlog P1-15).
Sources: `growth/marketing-psychology-plan.md` §2.4 (peak-end), §2.5 (Fogg prompt at the peak, authority of evidence, default effect), §4 ethics check · `ux/evidence-labels.md` §2, §3, §6 · `ux/share-and-public-profile.md` §1-§3 · `specs/pre-save-build-check.md` (P0-12) · `specs/whp-and-likely-times-model.md` R9, R12 · DECISIONS D2, D3 (fallback A), D6, D13 (resolved: yes).
Names: product **The Proof**, timer **Dragy** in all user-facing copy. Internal ids (`draggy_ocr`, `draggy_import_started`) stay as they are.

> **Why it works (peak-end + Fogg prompt at the peak):** people remember an experience by its best moment and how it ends. The best moment here is the second a real run gets its ✓. That's also when motivation to share is highest, so that's where the one ask goes. **Honest-use rule (Dani §2.4-2.5):** the peak uses only the derived placement, never a rank the run doesn't have, never the percentile, and no confetti. Public stays off until the owner presses the button, and the screen says exactly what goes public before it happens.

---

## 0. What happens today (from code, 2026-11-29)

| # | Where | Today | Problem |
|---|---|---|---|
| 1 | `addRun()` `App.jsx:5668-5681` | The form closes at once, and the toast reads `{t}s logged ✓` for every run, claims included. | A claim and a verified run end the same way, and the ✓ shows before anything has been checked (breaks D2 and the evidence-labels colour rule). |
| 2 | `App.jsx:5720-5739` | The DB insert runs in the background. On failure it only does `console.warn`. | The run looks saved when it may not be. A peak screen can't sit on top of a save that might silently fail. |
| 3 | Profile `App.jsx:6717`, `6735-6740` | The share ask ("Share my build card") and the public switch are on Profile, three taps from the run. The switch flips with no consequence step. | The ask comes long after the peak. |
| 4 | Times hero `App.jsx:6402-6403` | "faster than N% of field" | Wrong while BUG-023 is open (P0-14). It must never appear on this screen. |

---

## 1. When it shows

- **Trigger:** the saved run comes back with its final label. That means `api/submit-run` returns `evidence_kind ∈ {draggy_ocr, datalog}` and a verdict, or, under the D3-A fallback, the client verdict is computed **after** the insert succeeds. It never shows on the pre-save prediction (consequence rows 7a/7b).
- **Shows for:** verified (§3.1-3.4) and held (§3.5).
- **Doesn't show for:** claims, video-only runs, edited-after-OCR runs, or a run the server downgrades to a claim (expired or reused token). Those close the form and use the toast from `ux/evidence-labels.md` §5, with no ✓:
  - Claim: **`Saved as a claim. Claims don't rank.`**
  - Downgraded: **`Saved as a claim. That screenshot was already used or has expired.`**
- **At most once per run.** Reopening the run later shows the normal run detail.
- **Replaces** the `{t}s logged ✓` toast for verified and held runs. Remove the ✓ from that toast for every case (evidence-labels colour rule).

---

## 2. Layout

### 2.1 375px (content width 339px, 18px gutters)
A full-height sheet over Times: `role="dialog"`, `aria-modal="true"`, `--bg` background. It's not a toast and not a small modal.

```
┌───────────────────────────────────────────────┐
│                                          [ ✕ ] │ 48px top bar, ✕ 44×44
│                                                │ 24px
│ [✓ LOG · DRAGY]                                │ hero chip, 10px mono, --verify on --verify-bg
│                                                │ 12px
│ Verified                                       │ h2, Titillium 700 22px --text-hi  ← focus lands here
│ 4.31s                                          │ Plex Mono 600 64px --readout (white); "s" 24px
│ 60–130 · 28 NOV 2026 · DA 1,850 FT             │ 11px Plex Mono .06em --text-3
│ How we verify ›                                │ <details>, 12px --text-2 underlined, 44px hit area
│                                                │ 16px
│ ┌───────────────────────────────────────────┐ │ placement card: --surface, 1px --line, --r-card, 14px pad
│ │ Would place #6 on the 60–130 board         │ │ 15px Titillium 600 --text-hi
│ │ Unranked: user runs don't rank yet.        │ │ 12px --text-2
│ │ CHECKED AGAINST: RS7 · 690 WHP EST.        │ │ 10px mono --text-3, 8px top
│ │ SAVED WITH THE RUN                         │ │
│ └───────────────────────────────────────────┘ │
│ [R9 slow note, only if slow_flag]              │ 12px --text-2, 8px top
│                                                │ 20px
│ Anyone with your link will see:                │ 12px Titillium --text-2, 1.5 line-height
│  · your name and handle                        │
│  · your car, tuner and installed parts         │
│  · your verified and held runs, labelled       │
│ Never shown: your email.                       │
│ [handle field, only if handle is null]         │ share spec §2, prefilled
│ [D13 slot: runs.where_line, see §6]            │
│                                                │ 16px
│ [ Make it public and copy my link ]            │ 48px, full width, --action fill, --on-action text
│ [ Not now ]                                    │ 44px text button, --text-2
│                                                │ 16px + safe-area
└───────────────────────────────────────────────┘
```

- The time uses the measured-number rule (`ux/whp-and-likely-times.md` rule 1): one number, 2 dp. A 5-character time (`10.92`) at 64px Plex Mono is about 195px wide, so it fits.
- The only green on the screen is the chip. The time is `--readout` (white), as on every other screen (v4 V1 = A). The primary button is action orange because it's an action (button colour means SELECTED, and nothing here is selected).
- **No confetti, no animation beyond a 150ms fade-in**, and no fade under `prefers-reduced-motion`. No "record", "new best", "PR" or "#1!" copy, even when the placement is #1.

### 2.2 Desktop (≥ 900px)
Centred dialog, max-width 480px, 32px padding, scrim `rgba(0,0,0,.6)`. Same order and copy. The time drops to 56px.

---

## 3. States

`{t}` = time (2 dp) · `{N}` = `myPlacement()` (evidence-labels §6, the same function as the board's "you" row and the Profile stat) · `{whp}` = `toWhp(car_snapshot.total)`, the same figure the Garage showed at submit · `{lo}–{hi}` = the displayed Garage range at submit (nearest 0.1, R3).

### 3.1 Verified, signed in, private (the main state)
As in §2.1.
- **Placement card**, line 1: **`Would place #{N} on the 60–130 board`**. Line 2 (D3-A): **`Unranked: user runs don't rank yet.`**
- If 0 ranked board rows exist: line 1 **`No ranked 60–130 times to compare with yet.`** and no line 2.
- **Non-60-130 run** (0-60, ¼-mile from a Dragy screen): the card reads **`The board ranks 60–130 only. This run goes on your page with its label.`** The share ask stays.
- **Under D3-B later** (`ranked: true`): line 1 **`Ranked #{N} on the 60–130 board`**, with no line 2. If it isn't eligible yet, use the evidence-labels §6 reasons in sentence case, e.g. **`Would place #{N} (unranked). Make your build public to rank.`** This spec doesn't ship D3-B. The copy is listed so nobody improvises it.
- **Slow note** (R9: `slow_flag: true`, model basis only): **`Slower than we'd expect for {whp} whp. Check the run type and your parts.`** Use `--text-2` with no ▲, no alarm and no colour, because it's a note and not a hold.
- **Primary:** **`Make it public and copy my link`**. **Secondary:** **`Not now`**.
- If `handle` is null, the handle field (`ux/share-and-public-profile.md` §2) sits above the button with the suggestion prefilled. The primary is `aria-disabled` until the handle is valid, and the helper says why.

Pressing the primary button counts as the confirmation in the share spec's §3.2. The consequence list is already on this screen, above the button, so no second panel opens. The order is: write the handle + `public=true`, then copy `https://theproof.build/@{handle}`, then §3.6.

### 3.2 Verified, signed out (anonymous, P0-03 / D10)
Same screen, with one line under the primary button (11px `--text-3`): **`You'll sign in with your email first. No password.`**

| Step | What the owner sees | Notes |
|---|---|---|
| 1. Press **Make it public and copy my link** | An inline email field opens directly under the consequence list. Label **`Email for your sign-in link`**, `type="email"`, `autocomplete="email"`. The primary becomes **`Send my sign-in link`** and the secondary stays **`Not now`**. | Focus moves to the email field. Store the intent before sending: `localStorage.pending_share = {run_id, at}`, expiring after 1 hour. The magic link can open in a new tab, so `sessionStorage` won't do. |
| 2. Link sent | **`Check your email. Open the link on this phone to finish.`** plus the text button **`Use a different email`**. | `sign_in_requested {from:"share_gate", has_runs:true}` |
| 3. Back, signed in | The screen reopens for the same run (from `pending_share`). A status line above the consequence list reads **`You're signed in. This run is on your account now.`** The primary is **`Make it public and copy my link`**, which needs a second tap. | The second tap is required: clipboard writes need a fresh user gesture, and the owner should see the consequence list again under their real account. Clear `pending_share` when it's used or has expired. |
| Error | `role="alert"`: **`Couldn't send the link. Check the email address and try again.`** | The email stays in the field. |

### 3.3 Verified, already public
- The consequence list is replaced by one line: **`Your build is public at theproof.build/@{handle}.`** (12px `--text-2`).
- **Primary:** **`Copy my link`**. **Secondary:** **`Done`**.
- Nothing is written. It copies, then goes to §3.6.

### 3.4 Checking (loading)
Pressing **Save run** opens this screen straight away, so feedback is instant even on a slow server.
- The chip slot is a 96×18 skeleton (`--surface`). The heading reads **`Checking your run…`**. The time shows as soon as it's known from the form. No placement card, no buttons apart from ✕.
- The dialog has `aria-busy="true"`. Focus goes to the heading.
- When the result arrives, the heading text changes to the result and the live region (§4.3) announces it once. Focus stays on the heading.
- After more than 10 s, add: **`Still checking. Your run is saved on this device.`** That line may only appear once the local save has actually succeeded.

### 3.5 Held ("Held, not rejected")
| Element | Copy / style |
|---|---|
| Chip | `▲ HELD · DRAGY` (or `· DATALOG`), evidence-labels §2 held variant |
| Heading (h2, focus) | **`Held, not rejected`** |
| Time | `{t}s`, 48px Plex Mono, `--text-2`. It's quieter than a verified time, and there's no green. |
| Body | **`Your run is saved and you can see it. It won't place on the board until it checks out.`** |
| Reason (R12 form) | Model basis, fast: **`{Δ}s quicker than the {lo}–{hi}s estimate for {whp} whp.`** Trap basis: **`{Δ}s {quicker\|slower} than its {mph} mph exit speed supports.`** |
| P1-18 interim (trap basis, `mph < 118`) | Replaces the trap reason: **`Our trap check has little data for cars this speed, so it may have this one wrong. Your run stays saved.`** |
| Fix path, model basis fast (P0-12) | **`If the car has more than your Garage shows (turbos, tune, fuel), add it, then re-check this run with the same screenshot.`** Then 10px mono `--text-3`: **`SCREENSHOT SUBMISSIONS: {k} OF 3 USED`** |
| Fix path, trap basis | **`Check the screenshot was 60–130 in mph, not km/h.`** |
| Primary | Model basis: **`Fix my build`**, which opens Parts in re-check mode (`ux/pre-save-build-check.md` §4). Trap basis: **`Check the run`**, which opens the run detail. |
| Secondary | **`Back to my runs`** |
| Not shown | No share button, no placement and no receipt card (P1-12 AC 2). The owner can still go public from Profile, where held runs show labelled. |

The ending is fair, not a failure. It says what happened, why, and the one thing that would change it, in that order. Use no red: `--danger` is for errors, and a held run isn't an error.

### 3.6 After a successful copy
- The live region announces **`Public. Link copied.`** (or **`Link copied.`** in §3.3).
- The consequence list is replaced by:
  - **`Your link: theproof.build/@{handle}`** (12px Plex Mono `--text-hi`)
  - **`It shows this run with its ✓ LOG · DRAGY label, so nobody has to take your word for it.`** (12px `--text-2`)
- **Primary:** **`Done`**. **Secondary**, only if `navigator.share` exists: **`Share…`** (`aria-label="Share link"`).
- **Later (P1-12):** a secondary **`Save receipt card`** goes here, above `Share…`. Leave the slot empty in v1.
- **Copy note vs Dani's caption:** her draft said "the Dragy-verified run". Dragy doesn't verify anything; The Proof does, against D2. The line names the label instead, which is exactly what a viewer will see.

### 3.7 Errors
| Case | Copy (`role="alert"`, inside the dialog, above the buttons) | Recovery |
|---|---|---|
| Run save failed (insert error) | **`Couldn't save your run. It's still in the form. Check your connection and try again.`** Heading: **`Not saved`**. | Primary **`Try again`** (re-submits the same draft). Secondary **`Back to the form`**, with the draft intact. Fixes today's silent `console.warn`. |
| Make public failed | **`Couldn't make it public. Nothing changed. Try again.`** | The switch stays off, and the primary stays the same. |
| Handle taken during the write | The handle field's taken state (share spec §2) | — |
| Copy blocked | A read-only URL field, pre-selected: **`Copy failed. Press and hold to copy.`** | Share spec §3.4. The profile is public by this point, so say so: the status reads **`Public. Copy the link below.`** |

---

## 4. Accessibility

### 4.1 Focus order
On open, focus moves to the **h2** (`tabIndex={-1}`), which is P1-15 AC 5. Tab order from there:
1. h2 (programmatic focus only)
2. `How we verify ›` summary
3. Handle input → suggestion button (only if the handle is null)
4. Email input (§3.2 step 1 only)
5. Primary button
6. Secondary button
7. ✕ close (it's first in the DOM, so Shift+Tab from the h2 reaches it, and Tab wraps to it)

- Focus is trapped in the dialog. **Esc** = `Not now` (or `Back to my runs` when held).
- **On close:** focus returns to the new run's card in Times → My runs, and that card is in view.
- The dialog uses `aria-labelledby` (the h2) and `aria-describedby` (an sr-only summary, §4.2).

### 4.2 Accessible names and sr-only text
- Dialog description (sr-only), verified: **`4.31 seconds, 60 to 130, verified from an unedited Dragy screenshot. Would place 6th on the 60 to 130 board. Unranked: user runs don't rank yet.`**
- Held: **`4.31 seconds, 60 to 130. Held, not rejected. 0.8 seconds quicker than the 5.6 to 6.2 second estimate for 690 wheel horsepower.`**
- The chip glyph is `aria-hidden`. The chip carries its evidence-labels §2 sr sentence.
- The visible time is `aria-hidden` inside the description, so it isn't read twice.
- Primary button, signed out: the accessible name is the visible label, with the sign-in line linked by `aria-describedby`.

### 4.3 Live region (one polite `role="status"` inside the dialog)
Every message is announced once. Nothing is announced on open, because the focused heading and description already cover it.

| Moment | Text |
|---|---|
| Checking → verified | `Verified. 4.31 seconds. Would place 6th, unranked.` |
| Checking → held | `Held, not rejected. 0.8 seconds quicker than the estimate for your build.` |
| Making public | `Making your build public…` |
| Public + copied | `Public. Link copied.` |
| Copied (already public) | `Link copied.` |
| Sign-in link sent | `Sign-in link sent. Check your email.` |
| Back signed in | `You're signed in. Press Make it public and copy my link to finish.` |
Errors use `role="alert"` (§3.7), never this region.

### 4.4 Contrast (values from `ux/evidence-labels.md` §8 and `ux/share-and-public-profile.md` §6)
| Pair | Ratio |
|---|---|
| `--readout` time / `--bg` | 19.78:1 |
| `--text-hi` heading / `--bg` | 19.3:1 |
| `--text-2` body / `--bg` | 9.74:1 |
| `--text-3` meta / `--bg` | 6.71:1 · on `--surface` 6.42:1 |
| `--verify` chip text / `--surface` | 11.6:1 |
| `--on-action` / `--action` (primary) | 6.90:1 |
| `--danger` alert / `--surface` | 5.44:1 |
| `--verify` on `--verify-bg` (hero chip) | 10.47:1 over `--bg` · 9.78:1 over `--surface` (computed in `visual-direction-v4.md` §3.2; Sofia spot-checks) |

Targets are ≥ 44×44 (✕, Not now, the summary, Share…). The focus ring is the global `:focus-visible` `--focus` outline (white 2px, 2px offset).

---

## 5. Events (no PII: no email, handle, name or free text)

| Event | When | Props |
|---|---|---|
| `verified_moment_shown` *(new, P1-15)* | The screen leaves Checking with a result, once per run | `state`: `verified` \| `held` · `evidence_kind` · `basis`: `trap` \| `model` · `run_type` · `would_place_bucket`: `top3` \| `top10` \| `outside` \| `null` · `profile_state`: `anonymous` \| `private` \| `public` · `has_handle`: bool · `slow_flag`: bool |
| `verified_moment_action` *(new, P1-15)* | Any button | `action`: `public_copy` \| `copy` \| `not_now` \| `close` \| `fix_build` \| `check_run` \| `share_native` \| `retry` · `profile_state` |
| `sign_in_requested` *(funnel §3a)* | §3.2 step 2 | `from: "share_gate"`, `has_runs: true` |
| `profile_public_toggled` | The write succeeds | `public: true`, `has_handle`, `from: "share_gate"` |
| `share_link_copied` | The clipboard write succeeds | `surface: "verified_moment"` **(new enum value: Dani to add to `funnel.md` §3a)**, `method`: `clipboard` \| `native`, `has_ranked_run`, `has_build` |

**Metric** (Dani §2.4-2.5): `run_verified` → `profile_public_toggled {public:true}` within 1 day, and `run_verified` → `share_link_copied` within 1 day, before vs after. Report counts while beta steps have fewer than 30 people (`funnel.md` §6).
**Honesty guardrail (mine):** the share of owners who go public from this screen and then go **private again within 7 days**. Above 15% means the ask is landing as pressure rather than pride, and the copy gets revisited.

---

## 6. The D13 slot (street-use line)

**D13 is resolved = yes (Darrell, 2026-11-29).** `runs.where_line` renders here, under the consequence list, at 11px `--text-3`: **`Log runs made at a drag strip, a sanctioned roll-race event or a closed course. Never on public roads.`** This is the same line committed on the run form (`e2eeaa6`) and in `bizdev/legal/terms.md`; the wording is pending counsel review under P0-09. The same key is used in the run form, the board, the Times empty state and the Garage import line (`ux/psychology-ux-map.md`). This screen never says "go faster", "beat it" or "next time".

---

## 7. Acceptance checks (Sofia)

Demo build, 375 × 812 and 1280 wide. Seed: one unedited plausible Dragy 60-130, one implausibly fast Dragy run on a Custom + E85 RS7 (model basis), one trap-basis held run at 113 mph, one typed claim, one expired token. Run it as anonymous, private and public.

1. **Trigger.** A verified run opens the screen after the save resolves. A claim, a video-only run, an edited run and an expired-token run never open it, and they show the claim toasts in §1. No toast anywhere contains ✓.
2. **Placement is derived.** The N here equals the board's "you" row and the Profile stat. Changing a sheet row's stored `rank` changes nothing. The text contains "unranked" under D3-A. `grep` of the dialog DOM finds no `%`, no "faster than", no "rank #" and no "record".
3. **Public stays off** until the primary button is pressed (network: no `profiles` write before then). `Not now` leaves `public=false` and fires `verified_moment_action {action:"not_now"}`.
4. **The consequence list** is visible above the button in §3.1 and §3.2 and lists exactly: name and handle; car, tuner and installed parts; verified and held runs, labelled; email never shown.
5. **Copy** writes exactly `https://theproof.build/@<lowercase handle>`. Clipboard denied shows the fallback field and "Public. Copy the link below."
6. **Signed out.** The button goes through sign-in. After the magic link is opened in a new tab, the same run's screen reopens with the status line, and a second press completes. `pending_share` older than 1 h is ignored.
7. **Already public.** It shows `Copy my link`, with no write.
8. **Held, model basis.** Heading "Held, not rejected", the reason quotes the displayed range (R12), the fix path appears with "SCREENSHOT SUBMISSIONS: 1 OF 3 USED", **Fix my build** opens Parts in re-check mode, and there's no share button.
9. **Held, trap basis under 118 mph** shows the P1-18 interim line instead of the implausible-run reason.
10. **Slow note.** A run with `slow_flag` is verified, shows the R9 note in `--text-2` with no ▲, and still shows the share ask.
11. **Save failure.** Kill the network on save: the "Not saved" state shows, the draft is intact, and Try again resubmits it.
12. **Focus.** On open, `document.activeElement` is the h2. The Tab order matches §4.1, Esc closes, and focus returns to the new run card.
13. **Screen reader** (VoiceOver iOS, NVDA): the description reads as in §4.2, each live message in §4.3 is read once, and no glyph name is read.
14. **Reduced motion:** no fade.
15. **Events** fire once per action with the §5 props. PostHog debug shows no email, handle or name.
16. **D13:** the slot renders the committed line, word for word identical to the run form.
