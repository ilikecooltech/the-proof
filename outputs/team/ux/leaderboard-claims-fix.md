# UX spec: Leaderboard claims in the parts catalog (data accuracy)

Owner: Theo · Builder: Jun · Research: Marcus (part-name matching) · Tester: Sofia · Raised by: Dani (`growth/social-growth-plan.md` §5.4)
Ties to: D4 (names), P0-06 / D9 (which board data prod reads), `ux/evidence-labels.md` (SHEET chip).

---

## 1. Recount (verified from code, 2026-11-29)

Source: the `LEADERBOARD` constant, `src/App.jsx:157-185`, **working tree** (includes Darrell's uncommitted sync, P0-06). Top 10 = the ten fastest 60–130 rows (ranks 1–10 by time; all ten are plausible under `judgeTime`, so the derived order matches).

| # | Driver row | 60–130 | `supFuel` | Port inj.? | `manifolds` | SRM manif.? |
|---|---|---|---|---|---|---|
| 1 | Level Performance | 4.03 | Port/Meth | ✓ | Billet | — |
| 2 | Miguel Romero | 4.10 | Port/NOS | ✓ | SRM | ✓ |
| 3 | FE Performance | 4.33 | Port | ✓ | Unknown | ? |
| 4 | Chris Clayton | 4.49 | Port | ✓ | SRM | ✓ |
| 5 | Skip Hickey | 4.71 | Meth | ✗ | Klassen | — |
| 6 | Adam Emm | 4.80 | Port | ✓ | Unknown | ? |
| 7 | Daniel Trombley | 4.91 | Port | ✓ | SRM | ✓ |
| 8 | Neil Otis | 4.96 | Port | ✓ | FRA | — |
| 9 | Matt Jones | 4.97 | Port | ✓ | SRM | ✓ |
| 10 | Marcus J. Maroney | 5.04 | Meth | ✗ | SRM | ✓ |

**Port injection: 8 of 10. SRM manifolds: 5 of 10 (2 unknown).** Dani is right. The app says 9/10 and 7/10.
"SRM port injection on 7 of 10" (`App.jsx:529`, `1133`) **can't be checked at all**: the data records "Port", not the port-injection brand.
Catless downpipe: 10 of 10 (Dani's social example is correct).

(Names appear here only because this is an internal working doc. None of them may appear in app copy; see §2.4.)

---

## 2. It's not just two numbers

Nearly every rank-numbered claim in the catalog matches an **older** board. The current #1 (4.03) isn't mentioned anywhere, and several times cited don't exist in the data:

| Line | Claim | Data today |
|---|---|---|
| 500, 1045-1046 | Xona `XR5657S`: "leaderboard #1 turbo (4.10s)", "#6 (4.97s)" | 4.10 is #2 and 4.97 is #9, and both list turbo **`XR5756`**, not 5657. Different part or a typo on one side: **Marcus/Jun to confirm**. |
| 502, 1050-1051 | "leaderboard #2 at 4.49s", "built engine" | 4.49 is #4 (Xona 6564, trans Stock, engine not recorded) |
| 503, 1065 | G40: "proven on two leaderboard cars", "#8 (5.11s) and #9 (5.23s)" | No 5.11 or 5.23 row. G40-1150 appears once, on a 1/4-mile-only row with no 60–130 time. |
| 515, 875-876 | Load Logic: "tuner on #1 and #3", "(#1, #3, #8)" | Load Logic appears once, on #5. |
| 880 | C4: "Appears on #2, #4, #6, #9" | C4 is on #3, #4, #6, #7, #9. |
| 519, 890 | Self-tune: "leaderboard #5, 4.96s" | 4.96 is #8. |
| 1055 | TS1: "#7 (5.04s)" | 5.04 is #10. |
| 1060 | TS2+: "#10 (5.24s, [named driver])" | No 5.24 row, and that driver isn't in the data. |
| 1070 | G45: "#4 (4.80s)" | 4.80 is #6. |
| 1143 | Meth: "#3, #7, #8 use meth" | Meth is on #1 (with port), #5 and #10. |
| 1357 | Klassen: "#3 (…4.71s)" | 4.71 is #5. |
| 1362, 1495 | FRA / Sean East: "#5 (…4.96s)" | #8. |
| 1576 | "9 of 10 leaderboard builds" (a second port-injection entry) | 8 of 10. |
| 1592-1593, 1707 | "Leaderboard #1 ([named driver]) runs Port+NOS", tyre note "#1, 4.10s" | That driver is #2. |
| 1111, 1128, 1347, 1577 (styled by the tag map at `3393`) | Tag `LEADERBOARD MUST` | Port injection is on 8/10. "Must" is advice the data contradicts for 2 of the top 10. |

Root cause: rank, count, time and name are **hand-typed into prose**, while the board is derived (`rankBoard`) and re-synced. Every sync makes the catalog drift. Fixing the numbers by hand again would drift again at the next sync (P0-06 is about to change the data).

### 2.4 Names (D4)
Lines 1055, 1060, 1070, 1357, 1362, 1495, 1592, 1707 (and the `why` strings at 500–529) name drivers in catalog prose. D4 says names appear only with consent and with attribution, and uncleared drivers show as "Driver (unclaimed)". Catalog prose has no consent path and no attribution line, so **no driver names in the catalog, ever**. Names live only on board rows, where D4's rules apply. P0-08 AC (4) ("no name appears that D4 didn't clear") fails today because of these strings, not just the board.

---

## 3. The fix

### 3.1 Strip (v1, required)
Remove every hand-written **rank, count, time and driver name** from catalog `desc`, `notes`, `pros`, `why` and `tag` (all lines in §2, plus any more found by the §5 grep). Replacement prose describes the part, not the board:

| Line | New text |
|---|---|
| 1127 `port_inj.desc` | `Adds port injectors alongside the factory direct injection, so fuelling keeps up at high power on ethanol.` |
| 1133 `srm_port.notes` | `SRM's port-injection kit. Pairs with SRM manifolds and the SRM W2A intercooler.` |
| 1134 `srm_port.pros[0]` | Remove `Leaderboard dominant` (the derived line in §3.2 replaces it). Pros become `["SRM ecosystem fit","Full kit"]`. Same treatment for every `Leaderboard proven` / `Leaderboard #N…` pro (876, 881, 950, 1024, 1041, 1046, 1051, 1071, 1358, 1363, 1496, 1593). |
| 1346 `manifolds.desc` | `Replaces the restrictive factory exhaust manifolds. Needed for SRM turbo kits; helps packaging for port injection and W2A intercoolers.` |
| 1352 `srm_mani.notes` | drop the final sentence `Appears on 7 of 10…`. |
| 1143 meth | `Water-methanol injection cools the intake charge. Cheaper than full port injection.` |
| 529 `srm_port.why` | `Port injection is what lifts the OEM direct-injection fuel limit.` |
| All `Leaderboard #N (time, name). …` prefixes | Delete the prefix; keep the sentence that follows. |
| `LEADERBOARD MUST` tag | Retire. Use the derived tag (§3.2) or no tag. |

### 3.2 Derive (v1 if Jun has time, otherwise first post-launch)
One function, the same population the board shows: `boardShare(match)` over `board.ranked.slice(0, k)`, `k = min(10, board.ranked.length)`, with `board` from `rankBoard` (so held rows never count, and the D3-B board automatically includes verified user runs).

Each catalog slot/variant gets an optional `boardMatch: { field, values[] }` (e.g. `{ field:"supFuel", values:["Port","Port/Meth","Port/NOS"] }`, `{ field:"manifolds", values:["SRM"] }`, `{ field:"turbo", values:["XR5756"] }`). Marcus owns the mapping; exact-string match, case-insensitive. `Unknown` and null are counted separately, never as a match or a miss.

Display (10px Plex Mono, `--text-2`, on slot header and part card, under the price line):
- Slot: `PORT INJECTION ON 8 OF THE TOP 10 60–130 CARS`
- With unknowns: `SRM MANIFOLDS ON 5 OF THE TOP 10 · 2 UNKNOWN`
- Variant: `ON 3 OF THE TOP 10 · QUICKEST 4.10s` and the `SHEET` chip when the quickest is a sheet row (`✓ LOG · DRAGY` when it's a verified user run).
- Zero: show nothing (don't advertise absence).
- Fewer than 5 ranked rows (`k < 5`): show nothing. Too small to say "top N".
- Tag: `ON 8 OF TOP 10` only when n ≥ 6 of 10 (a clear majority). No tag otherwise. Never "MUST".
- Screen reader: "Port injection is on 8 of the 10 quickest 60 to 130 cars on the board."

Copy rule: this is **what the fast cars run, not what makes a car fast**. Never "you need", "must" or "proven" next to these numbers. The part card's own copy can still give the technical reason (fuel limit, backpressure).

### 3.3 If 3.2 slips past launch
Ship 3.1 only. Do **not** hand-type the recounted 8/10 and 5/10 back in; they'll be wrong after the P0-06 sync.

---

## 4. Social and growth copy
Dani's guardrail stands: social uses numbers recomputed from the board on the day of posting, with the source line from `ux/social-templates.md` §4.3. The app no longer contains a number social could copy wrongly.

---

## 5. Acceptance checks (Sofia)

1. `grep -nE "of (the )?(top )?10|[Ll]eaderboard #[0-9]|#[0-9]+, #[0-9]|LEADERBOARD MUST|leaderboard cars|leaderboard entries" src/App.jsx` returns no catalog strings (comments and the board's own render code are OK).
2. For each driver name in `LEADERBOARD`, `grep` of the catalog section (`App.jsx` parts arrays and the `why` map) returns nothing.
3. If 3.2 ships: on the demo seed, the port-injection slot shows `8 OF THE TOP 10` and manifolds `5 OF THE TOP 10 · 2 UNKNOWN` (with the current constant). Add a seeded faster row with `supFuel:"Meth"`: the count changes to 7 without a code change. Make a top-10 row implausible (held): it drops out of the count.
4. `k < 5` (seed a board with 4 ranked rows): no board-share lines render.
5. No board-share line or tag contains "must", "need" or "proven".
