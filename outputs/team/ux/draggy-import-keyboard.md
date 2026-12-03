# UX spec: Keyboard-operable Dragy import (audit C5, P0-10)

Owner: Theo · Builder: Jun · Tester: Sofia · Audit ref: `outputs/accessibility-audit-wcag21aa.md` C5 (WCAG 2.1.1 Keyboard, A) · Related: `ux/evidence-labels.md` §5 (consequence block)

---

## 1. Problem (current code)

| # | Where | Issue | WCAG |
|---|---|---|---|
| 1 | `App.jsx:6450-6454` | Dragy `<input type="file">` is `style={{display:"none"}}`: out of the focus order. The only trigger is a `<label>` (`6456`), and labels aren't focusable. **Keyboard users can't import a screenshot**, and screenshot import is now the main verification path (D2). | 2.1.1 (A) |
| 2 | `6467` | `Change` is also a `<label>` for the same hidden input. Same failure. | 2.1.1 (A) |
| 3 | `6423`, `6439`, `6442` | **[new, not in the audit]** The datalog input is `.sr-only`, so it *is* in the tab order, but it's a 1×1 clipped box. The global `:focus-visible` ring (`2275`) draws on that invisible box, and the `.dl-attach` / `.dl-replace` labels show nothing. Focus lands somewhere the user can't see. | 2.4.7 Focus Visible (AA) |
| 4 | `6451` | `id="draggy-file"` is hard-coded (every other field uses `formUid`). Two mounted forms would collide. | 4.1.1 / robustness |
| 5 | `6459` | Camera emoji is not `aria-hidden`; screen readers announce "camera, Import Dragy Screenshot". | 1.1.1 (minor) |
| 6 | `6472` | `.draggy-error` has no live role, so errors aren't announced. Errors also render the raw API message (`5832`, `5885`), e.g. `API error 500`. | 4.1.3 (AA), 3.3.1 (A) |
| 7 | `6455-6471` | On success the label unmounts and the preview mounts, so focus drops to `<body>`. On Remove (`6468`), the same thing happens in reverse. | 2.4.3 Focus Order (A) |
| 8 | `6466` | `✓ Times imported` in green before plausibility or the edit check is known. Green/✓ means verified (evidence-labels §0). | Trust copy |

---

## 2. Pattern: a real button drives a hidden input

Use a native `<button type="button">` as the only control. The `<input type="file">` stays in the DOM but is removed from the tab order and the accessibility tree, and the button opens it with `.click()`. Native buttons give Enter/Space, a role, a name and the global focus ring with no extra CSS.

Why not "focusable hidden input + style the label via `:has()`" (the audit's suggestion): it splits the focus target (input) from the visible control (label), so the ring and the click target are two different elements. It depends on `:has()` and sibling order that changes between the empty and preview states, and screen readers announce "Choose file, no file chosen", which is browser-default text we can't localise. The button pattern avoids all three problems.

```jsx
const draggyInputRef = useRef(null);
const draggyBtnRef   = useRef(null);
const draggyStatusRef = useRef(null);

<input ref={draggyInputRef} type="file" accept="image/*"
  id={`${formUid}-draggy`} className="sr-only" tabIndex={-1} aria-hidden="true"
  onChange={e => { const f = e.target.files?.[0]; if (f) parseDraggyScreenshot(f); e.target.value = ""; }} />

<button ref={draggyBtnRef} type="button" className="draggy-btn"
  aria-describedby={`${formUid}-draggy-hint ${draggyError ? `${formUid}-draggy-err` : ""}`}
  aria-disabled={draggyParsing || undefined}
  onClick={() => { if (!draggyParsing) draggyInputRef.current?.click(); }}>
  …
</button>
```

- Keep `.sr-only` (not `display:none` or `hidden`) on the input. Programmatic `.click()` on a `display:none` file input is unreliable on older iOS Safari.
- `tabIndex={-1}` + `aria-hidden="true"` is valid. It's not sequentially focusable, so axe `aria-hidden-focus` passes.
- Use `aria-disabled` while reading, **not** `disabled`. `disabled` throws focus to `<body>` mid-action.
- Apply the same pattern to **Change** (preview state) and to the datalog **Attach** / **Replace** controls (issue 3). One hidden input + ref per evidence type; every visible trigger is a `<button>`.

CSS: no new focus CSS. `.draggy-btn`, `.draggy-reupload`, `.dl-attach`, `.dl-replace` pick up the global `:focus-visible{outline:2px solid var(--focus);outline-offset:2px}` (v4: white focus ring). Add `font:inherit` and `background` resets where they're `<label>` today: `.draggy-reupload` and `.dl-replace` need `background:transparent` and `border` as now. `.dl-attach` needs `font-family:var(--font-mono)` restated because buttons don't inherit font.

---

## 3. Layout (375px)

Evidence block, in this order (Dragy first: it's the path most 4.0T owners have, and D2 makes it the primary verification):

```
TO VERIFY: DRAGY SCREENSHOT OR DATALOG      ← h3, existing .rf-h3 (heading copy per evidence-labels §5, D3-A)
┌───────────────────────────────────────────┐
│  ↥  IMPORT DRAGY SCREENSHOT              │  ← .draggy-btn, 100% width, min-height 46px
└───────────────────────────────────────────┘
READS THE TIME AND SPLITS FROM THE IMAGE. UNEDITED, IT CAN RANK.   ← hint, 10px mono --text-3, 6px top
┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐
   ↥  ATTACH DATALOG (.CSV / .TXT)            ← .dl-attach, min-height 56px (secondary)
└ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘
```

- 12px between the Dragy hint and the datalog control.
- Replace the camera emoji with `↥` (matches the datalog control), `aria-hidden="true"`.
- Button text stays uppercase via CSS; the source string is sentence case (`Import Dragy screenshot`), so screen readers don't spell it out.

---

## 4. States and copy

Status line (`.draggy-status`) replaces `.draggy-ok`. It's **neutral**: no ✓, no green. Whether the run ranks is said once, in the consequence block (evidence-labels §5), after the edit and plausibility checks.

| State | Button / preview | Status line (10px mono caps) | Live announcement |
|---|---|---|---|
| **Idle** | Button `Import Dragy screenshot` | Hint only (§3) | — |
| **Reading** | Button text `Reading screenshot…`, `aria-disabled="true"`, spinner `aria-hidden`; under `prefers-reduced-motion`, no rotation (static `…`) | — | polite: `Reading screenshot` |
| **Read, full** | Preview: thumbnail (max-height 160px, `alt="Your Dragy screenshot"`), then actions row: status, `Change`, `Remove` | `SCREENSHOT READ · CHECK THE VALUES BELOW` in `--text-2`; row background `--surface`, top border `--line-strong` | polite: `Screenshot read. 60 to 130, 5.12 seconds, 131.4 miles per hour. Check the values below.` |
| **Read, partial** (time but no mph, or no splits) | Preview as above | `READ THE TIME, NOT THE EXIT SPEED · CHECK THE SCREENSHOT` in `--text-hi` (v4: no yellow without a ▲) | polite: same sentence |
| **Read, not 60–130** (0–60, 1/8, 1/4) | Preview | `READ A 0–60 RUN · THE BOARD RANKS 60–130` in `--text-2` | polite |
| **Read, km/h** (100–200 km/h) | Preview | `READ 100–200 KM/H · SAVED AS THAT RUN, NOT CONVERTED` in `--text-2` | polite |
| **Couldn't read** | Button stays (idle text), error below | — | assertive (`role="alert"`), copy below |

Error copy (`.draggy-error`, `role="alert"`, `id={formUid}-draggy-err`, linked from the button via `aria-describedby`). **Never render the server or Anthropic message.** Map by cause:

| Cause | Copy |
|---|---|
| Not an image / over 4 MB (400 from P0-01) | `That file won't work. Use a PNG or JPG screenshot under 4 MB.` |
| No timing data found / parse failed | `Couldn't find Dragy times in that image. Try the full, uncropped results screen. You can also type the time, but it'll save as a claim.` |
| Rate limited (429) | `Too many screenshots in a minute. Wait a moment and try again.` |
| Network / 5xx / timeout | `Couldn't reach the screenshot reader. Check your connection and try again. Nothing in the form changed.` |
| Same screenshot already saved (edge case 4) | `This screenshot is already on your runs (12 Oct).` + text button `Open that run` |

On an error, the form fields are **not** touched (today's code already doesn't merge on failure; keep it that way).

`Remove` (`.draggy-clear`): accessible name `Remove screenshot` (today: "Remove imported screenshot", which is fine to keep). It clears the image **and** the OCR values it filled (time, mph, splits), because leaving the numbers would turn them into typed claims silently. Toast: `Screenshot removed. Its times were cleared.`

---

## 5. Focus management

| Event | Focus goes to |
|---|---|
| User presses Enter/Space on the button | OS file picker opens; focus stays on the button |
| Picker cancelled (Esc) | Stays on the button. No state change, no announcement. |
| Reading starts | Stays on the button (`aria-disabled`, still focused) |
| Read succeeds (preview mounts, button unmounts) | The status line (`tabIndex={-1}`, `ref=draggyStatusRef`), focused in a `useEffect` keyed on the parse result. Next Tab goes to `Change`, then `Remove`, then the first form field. |
| Read fails | Stays on the button; the `role="alert"` error is announced and is in the button's description. |
| `Change` → new file → success | Status line again |
| `Remove` | The Import button (re-mounted), via `useEffect` on `draggyImage` going null |

Run-form tab order (complete, top to bottom):
`Import Dragy screenshot` → (preview: status line [programmatic only] → `Change` → `Remove`) → `Attach datalog` / `Replace` → Date → Run type → Time → Exit speed (and the 1/8, 1/4 and trap fields when shown) → Surface → Fuel → Tune → DA → Air temp → Tires → Video link → Note → `Restore {value}` (only when the edited warning shows) → Save → Cancel.
The consequence block is `role="status"`, not focusable.

---

## 6. Desktop

Same controls. Nice-to-have, not required for C5: accept a dropped image file on `.draggy-btn` (`dragover` sets `border-style:solid` + `--action-bg`; drop calls `parseDraggyScreenshot`). If shipped, the hint adds `· OR DROP IT HERE` at ≥ 900px only.

---

## 7. Contrast and targets

| Element | Foreground / background | Ratio |
|---|---|---|
| `.draggy-btn` text `--action` #FF6A16 on `rgba(255,106,22,.04)` over `--surface` | | ≈6.4:1 ✔ |
| Focus ring `--focus` #FFFFFF vs `--surface` (non-text, 3:1 needed) | | 18.94:1 ✔ |
| Status `--text-2` on `--surface` | | 9.3:1 ✔ |
| Partial-read status `--text-hi` on `--surface` | | 18.94:1 ✔ |
| Hint `--text-3` on `--surface` | | 6.4:1 ✔ |
| Error `--danger` #FF3B5C on `rgba(255,59,92,.06)` over `--surface` | | ≈5.1:1 ✔ |

Targets: `.draggy-btn` 46px (existing), `.draggy-reupload` and `.draggy-clear` 44px (existing floor, `App.jsx:3073`, `3078`), `.dl-replace` 44px (existing). Add `.draggy-open-dup` (Open that run) to the 44px floor list.

---

## 8. Acceptance checks (Sofia)

1. Keyboard only, from the Times tab: Tab to `Import Dragy screenshot`; a visible white `--focus` ring shows on the button itself; Enter opens the picker; Space opens the picker.
2. Esc in the picker: focus is still on the button.
3. After a successful read, focus is on the status line, and the screen reader reads the parsed values. Tab moves to `Change`, then `Remove`.
4. `Change` and `Remove` operate by keyboard. After `Remove`, focus is on the Import button, and time/mph/splits are empty.
5. Datalog `Attach` and `Replace` show a visible focus ring on the visible control (not an invisible 1px box).
6. axe on Times + run form open, both empty and preview states: 0 violations, including `aria-hidden-focus`, `label`, `button-name`.
7. Each error cause in §4 shows its mapped copy; none shows `API error`, a status code, or any Anthropic text. Errors are announced (`role="alert"`).
8. During reading, pressing Enter again doesn't open a second picker or start a second parse.
9. The status line never shows ✓ or green, for any result.
10. `grep 'display:"none"' src/App.jsx` returns no file input.
11. 375px: no horizontal scroll; the hint wraps onto two lines at most.
12. VoiceOver iOS + Safari: double-tap on the button opens the photo picker (confirms `.click()` on the `.sr-only` input works on device).
