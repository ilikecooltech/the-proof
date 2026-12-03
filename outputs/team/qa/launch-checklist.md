# Launch regression checklist

Owner: Sofia · Draft 1 · 2026-11-29 · Run it in full before the private beta (D1 → A) and again before going public.

**How to use it:** sections 1–6 run on the **demo build** (stubbed, local) at **375×812 and desktop**. Section 7 is the **production** check, which **Darrell runs** (QA never touches prod or real accounts). Record each run as a dated column, and log failures in `bugs.md`.

**Session 1 result column (2026-11-29, demo build at `127.0.0.1:5199`, working tree including the uncommitted App.jsx diff):** ✅ pass · ❌ fail (bug ID) · ⏳ not testable yet · — not run this session.

## 0. Build health
| # | Check | How | S1 |
|---|---|---|---|
| 0.1 | `npm run build` succeeds | Local | ✅ (939 KB chunk warning, L-02) |
| 0.2 | `npm run lint` is clean | Local | ❌ BUG-019 (10 errors) |
| 0.3 | A fresh clone builds with tracked config only | `git clone` → `npm ci && npm run build` | ⏳ P1-01 (`vite.config.js` untracked) |
| 0.4 | No console errors on load or on any core flow, either size | DevTools console (demo records `window.__demoErrors`) | ✅ 0 app errors or warnings across all flows below |
| 0.5 | The demo build is current and has a launch config | Rebuild `the-proof-demo.html` and add a `demo` entry to `.claude/launch.json` | ❌ BUG-021 (stale file). S2: a `demo-qa` entry (QA harness, stubs, port 5180) now exists in `.claude/launch.json` |
| 0.6 | Integrity unit tests pass | `node --test` on `integrity.js`, `datalog.js` and (P1-10) `timeModel.js` | ⏳ no runner yet (integrity-plan G2) |

## 1. Core loop (launch bar #2)
| # | Flow | Expected | S1 375 | S1 desk |
|---|---|---|---|---|
| 1.1 | First load to Garage | Car, est. whp, 60-130 and power bar render, with no overlap | ❌ BUG-017 | ✅ |
| 1.2 | Vehicle setup or edit (Edit car) | Saves and recomputes estimates. Old runs keep their verdict | — | ❌ BUG-011 (code) |
| 1.3 | Parts: browse category, open part sheet, add to build or wishlist | The sheet opens as a dialog, Escape closes it, and the build updates | ✅ open/close | ✅ |
| 1.4 | Planner / goal | Goal bar and "what to do next" agree (one `nextRec`) | — | — |
| 1.5 | Log a run by hand | Saves with the local date. Claim labelled `▲ CLAIM`. 0, negative and absurd values rejected | ❌ BUG-001, BUG-012 | ❌ BUG-001 |
| 1.6 | Log a run from a Draggy screenshot | Fields fill. Edits downgrade to claim. Keyboard-operable | ⏳ P0-01 / ❌ BUG-013 | ⏳ / ❌ BUG-013 |
| 1.7 | Attach a datalog | A parsed log fills time and splits. A failed parse does **not** verify | — | ❌ BUG-004 (code) |
| 1.8 | Pre-save consequence line | Truthful: "won't rank" for claims and video, "held" for implausible | ✅ held | ❌ BUG-002 (video says "Datalog attached") |
| 1.9 | Delete a run | Gone from the list, the board and Profile at once | — | ✅ (code) |
| 1.10 | Data survives reload, cleared storage and a second device after sign-in | Same runs and build | ⏳ P0-03 | ⏳ P0-03 |

## 2. Board integrity (launch bar #3). Full detail in `integrity-plan.md`
| # | Check | S1 |
|---|---|---|
| 2.1 | Order follows times, never a stored rank (4.10 above 4.33) | ✅ |
| 2.2 | Same rank number on Board, Profile, share card and the pre-save line | ❌ BUG-003 |
| 2.3 | Held rows: ▲, REVIEW, reason, no number. Held own run has no rank anywhere | Board ✅ / Profile ❌ BUG-003 |
| 2.4 | Quarter-mile-only rows: NO 60–130 TIME bucket, never 0.00, not counted in your rank | ✅ (code). Demo can't show it, BUG-021 |
| 2.5 | Only `draggy_ocr` / `datalog` + plausible rank. Video and claims never do | ❌ BUG-001/002/004/005 |
| 2.6 | Sheet rows say `SHEET` + source. Header text is true | ❌ BUG-008 |
| 2.7 | Unchecked rows don't rank | ❌ BUG-007 |
| 2.8 | Names on the board are cleared under D4, otherwise "Driver (unclaimed)". Attribution line plus "Remove my name" | ⏳ P0-08 |
| 2.9 | "Report this time" on every row | ⏳ P1-03 |
| 2.10 | Builds "From the leaderboard" cards and Trap Chart tooltips use the derived rank; held rows never say "#N" or PROVEN | ❌ BUG-022 (S2) |
| 2.11 | "Faster than N% of field" ignores rows with no 60-130 time | ❌ BUG-023 (S2, latent until P0-06 lands) |
| 2.12 | Share card, public sheet and Profile "best" never show an unverified claim as the best run | ❌ BUG-024 (S2) |
| 2.13 | Every ranked row can be inspected (no unreachable "N MORE") | ❌ BUG-027 (S2, question) |
| 2.14 | P1-10 likely times: a projection is never held for its own build, and the held set on the board is unchanged | ⏳ P1-10 (integrity-plan §E) |

## 3. Share links and public profile (launch bar #4)
| # | Check | Expected | S1 |
|---|---|---|---|
| 3.1 | Copy link writes `https://theproof.build/@<handle>` | The host is theproof.build (not proof.build, www or vercel.app). The handle has no `/` | ❌ handle is `name/model` (shows `theproof.build/@alex_reyner/s6`). Known, P0-02 |
| 3.2 | The copied link opens that person's public build on a fresh device | 200 + build | ⏳ P0-02 (prod `/@test` is 404) |
| 3.3 | Private or unknown handle | One neutral not-found state | ⏳ P0-02 |
| 3.4 | Public preview sheet | Dialog, focus in, Escape closes, focus restored | ✅ |
| 3.4b | Both copy-link buttons (Profile and the public sheet) write the same `https://theproof.build/@…` and confirm | ❌ BUG-028 (S2) |
| 3.5 | Vendor links return 200 or are labelled as search or category pages | Click-through of the 24 unverified links | ⏳ P1-06 |
| 3.6 | `share_link_copied` / `public_profile_viewed` fire once | Demo stub logs | ⏳ P1-02 |

## 4. Accessibility (launch bar #6). Full detail in `a11y-recheck.md`
| # | Check | S1 |
|---|---|---|
| 4.1 | axe: 0 wcag2a/2aa/21a/21aa on Garage, Parts + sheet, Times + form, Builds, Profile + public sheet (both sizes) | ✅ |
| 4.2 | Keyboard-only core loop, including Draggy import with a visible focus ring | ❌ BUG-013, BUG-014 |
| 4.3 | Status messages announced (save, errors, copy link) | ❌ BUG-015 |
| 4.4 | Remaining AA items S8, M5, M7, M9 | ❌ BUG-016 |
| 4.5 | Screen-reader smoke test (NVDA + Chrome, VoiceOver iOS) | — |

## 5. Privileged surfaces (launch bar #5)
| # | Check | S1 |
|---|---|---|
| 5.1 | `/api/parse-draggy` ignores client model, max_tokens, messages and system. Non-image or >4 MB gives 400. Rate limit gives 429. Response has parsed fields only | ⏳ P0-01 (Jun in progress, not tested) |
| 5.2 | Anon key can't write `admin_picks` or `leaderboard`, or another user's `runs`/`builds`/`profiles` | ⏳ P0-07 (Darrell runs the script on a branch) |
| 5.3 | `?admin` doesn't open the admin panel for a non-allow-listed user | ⏳ P0-07 |
| 5.4 | Anthropic spend cap set | ⏳ D8 (Darrell) |

## 6. Measurement and legal
| # | Check | S1 |
|---|---|---|
| 6.1 | Funnel events fire once per action. `run_logged` carries `evidence_kind`. No email or name in props | ⏳ P1-02. Note: `run_logged` currently sends time/mph/da etc. but no `evidence_kind` |
| 6.2 | Privacy, terms and affiliate disclosure linked from Profile and the sign-in form, and they load at 375px | ⏳ P0-09 |
| 6.3 | About copy has no "Coming soon" at launch (`App.jsx:6858` "theproof.build · Coming soon") | ❌ flag to Theo (P1-07) |

## 7. Production checks: **Darrell runs these** (P0-05 / D7)
QA doesn't run anything against prod. These are read-only `curl` checks plus one real sign-in by you. Paste the outputs back and I'll record them.

### 7a. Canonical host and redirects
```bash
# 1. www -> apex (expect 307 or 308, Location: https://theproof.build/)
curl -sI https://www.theproof.build/ | grep -iE "^HTTP|^location"
# 2. old vercel host -> apex (expect 307/308, Location: https://theproof.build/)
curl -sI https://the-proof-omega.vercel.app/ | grep -iE "^HTTP|^location"
# 3. apex is 200 from Vercel
curl -sI https://theproof.build/ | grep -iE "^HTTP|^server"
# 4. deep path redirect keeps the path (expect Location: https://theproof.build/@test)
curl -sI https://www.theproof.build/@test | grep -iE "^HTTP|^location"
# 5. http -> https (expect 308 to https://theproof.build/)
curl -sI http://theproof.build/ | grep -iE "^HTTP|^location"
```
Pass = (1), (2) and (5) redirect to the apex. (4) keeps the path. (3) is 200. Checked 2026-11-19: (1) and (2) returned **200**, so not done yet (D7).

### 7b. Magic-link sign-in on theproof.build (runbook §5, §7)
1. Supabase → Auth → URL config: **Site URL** = `https://theproof.build`, **Redirect URLs** include `https://theproof.build/**`. Keep `.vercel.app` until L-10.
2. In a private window on **https://theproof.build**, Profile → Account → enter **your own** email → open the link on the same device.
3. Expected: you land on `https://theproof.build/` **signed in**, not on `.vercel.app` or `localhost`, and Profile shows the account state.
4. Note: the app sends `emailRedirectTo: window.location.origin` (`App.jsx:5548`). If anyone signs in from `www` or `.vercel.app` before the redirects in 7a are live, the link comes back to *that* host, or Supabase falls back to the Site URL. Do 7a first, then 7b.
5. Repeat step 2 on your phone (375px). Then confirm your runs are still there after sign-in (P0-03, once built).

### 7c. API on the new host
```bash
# Expect a JSON error, not a 404/HTML page. After P0-01 ships, expect HTTP 400 with no Anthropic payload.
curl -s -o /dev/null -w "%{http_code}\n" -X POST https://theproof.build/api/parse-draggy -H "content-type: application/json" -d '{}'
```

### 7d. SEO and social
```bash
curl -s https://theproof.build/ | grep -iE 'og:(title|url|image)|twitter:card|rel="canonical"'
curl -sI https://theproof.build/og-image.png | grep -iE "^HTTP|content-type"        # 200 image/png
curl -s https://theproof.build/robots.txt                                           # Allow: / + Sitemap line
curl -s https://theproof.build/sitemap.xml | grep -i "<loc>"                        # https://theproof.build/
curl -sI https://www.theproof.build/robots.txt | grep -iE "^HTTP|^location"         # redirects to apex
```
Expected from source (`index.html`, `public/`): canonical and `og:url` = `https://theproof.build/`, `og:image` = `https://theproof.build/og-image.png` (1200×630), `twitter:card=summary_large_image`, robots `Allow: /` with a sitemap line, sitemap `<loc>https://theproof.build/</loc>`. Then paste the URL into the LinkedIn Post Inspector or the X card validator and confirm the preview image renders. Note: the title and OG text still say "PROOF.BUILD" (P1-07 / D6).

### 7e. PostHog
In PostHog → Activity, filter `$host = theproof.build` and confirm events arrive (`app_loaded`, `tab_viewed`). Expect no new events on `the-proof-omega.vercel.app` once 7a redirects.

## Sign-off
Private beta can start when sections 0–5 have no ❌ on a P0 or P1 item and 7a–7c pass. Current state (S1): **not ready.** Three P0 integrity bugs (BUG-001/002/004) and eight P1 integrity or OCR bugs are open, plus the P0-10 keyboard failure (BUG-013/014), and P0-01/02/03/05/07/08 still pending.
