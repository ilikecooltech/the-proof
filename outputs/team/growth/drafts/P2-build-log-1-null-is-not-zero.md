# P2. Build log #1: "We caught our leaderboard counting a time that didn't exist."

Owner: Dani (draft) · Theo (voice and visuals) · Darrell (publishes) · Status: **FINAL DRAFT, not posted**
Phase: days 1-14, private beta. Series: Build log. Allowed under D-S8 (fixed bugs may be mentioned publicly).
Source: `growth/social-growth-plan.md` §4 P2.

> ## PUBLISH ONLY AFTER P0-06 LANDS
> The fix this post describes (`myRank` ignores null 60-130 times, `src/App.jsx:6660-6665`) is now committed as `d88c852` on `data/leaderboard-sync-aug2026` (D9 → A, 2026-11-29). It **isn't pushed or live** yet, and Jun is doing the P0-06 follow-ups. If we post "fixed" before it's live on prod, the post is false.

## Gates (all must be true before Darrell publishes)
- [ ] **P0-06 done**, all four acceptance criteria in `BACKLOG.md`. That includes (3): prod actually reads the synced data. Prod reads the Supabase `leaderboard` table first (`App.jsx:5373`), so a fix in the constant alone may never reach prod.
- [ ] **BUG-001 closed as well (my recommendation, Darrell to confirm).** `qa/bugs.md` BUG-001: a user can still save a 60-130 time of **0** and get "#1" on the board, Profile and share card. That's the same 0.00 s failure through a different door. A post that says "no time means no place, not a zero" will send curious owners to try it. If they can still type 0 and be #1, the post backfires. BUG-001 is fixed under P0-04.
- [ ] **BUG-023 closed as well** (added 2026-11-29). The same null-as-zero bug still lives in "faster than N% of field" (`qa/bugs.md` BUG-023; `qa/integrity-plan.md` R1.5 FAIL). It goes live as soon as the quarter-mile-only rows reach the board. A post saying "no time means no place, not a zero" next to a wrong percentile is the pratfall that backfires.
- [ ] **Optional competence line** (marked [IF R1 PASSES] below): use it only if every R1 row in `qa/integrity-plan.md` reads PASS on publish day.
- [ ] Jun confirms **one fact**: did the null-as-zero rank ever reach prod, or was it caught before users saw it? The copy below is written to be true either way ("we caught"). If Jun confirms it was live, Darrell can add the optional line marked [IF LIVE].
- [ ] Theo has checked voice and visuals.
- [ ] No in-post link (beta, plan §2a). The CTA is a DM, and Darrell answers DMs himself.

## Fact basis
- Some sheet rows are quarter-mile only. In the synced constant that's 4 rows with `t60130: null` (`App.jsx:177-184`), all on the "overall" board. Re-check the count on prod on publish day. The copy says "some cars", so it stays true if the count changes.
- `Number(null)` is 0 in JavaScript, so each of those rows counted as faster than you in "your rank" (code comment at `App.jsx:6660-6661`). The effect: your rank showed lower than it really was.
- The same class of bug appeared before (`7235f17`). It's a regression, which is the honest reason this is now on Sofia's integrity plan (`qa/integrity-plan.md`).
- **Don't say** how many places anyone's rank was off, or name or show any real row (D4: drivers not cleared yet).

## Psychology notes (2026-11-29, `growth/marketing-psychology-plan.md` §2.1)
- **Pratfall:** this post works because the team admits a real, fixed mistake. It needs two things to stay honest: the fix is live everywhere the bug lived (hence the BUG-023 gate), and the competence is shown (the optional release-check line).
- **Not used:** no exaggerating the bug for drama ("our board was totally broken"). The copy describes exactly what happened and who it affected ("your rank showed lower than it really was").
- **CTA:** the DM ask stays low-pressure. It's a beta invitation, not a deadline.

---

## Instagram: 2-slide carousel (1080x1350). Optional: a 30 s talking-head Reel instead (script below)

**Caption**
```
We caught our leaderboard counting a time that didn't exist.

Some cars on the 4.0T board only have a quarter-mile time. No 60-130. Our "your rank" math read that missing 60-130 as 0.00 s, so every one of those cars counted as faster than you.

A 0.00 s 60-130 would beat every car ever built. It also isn't a time.

Fixed: no 60-130 means no place in the 60-130 order, not a zero. Those cars still show their ET and trap. They just don't count against you.

This is why the whole thing runs on evidence, including the evidence that we got it wrong.

Build log #1. Run a 4.0T and want in on the beta? DM us.

#audi40t #rs7 #rs6 #dragy
```
- [IF LIVE], add after the "Fixed" paragraph: `If you looked at your rank before this week, it was lower than it should have been. Sorry about that.`
- [IF R1 PASSES], add after the "Fixed" paragraph (after [IF LIVE] if both are used): `We've added it to the checks we run before every release.` Admitting a mistake builds trust only when the fix is shown too. Without this line the post says "we got it wrong". With it, the post says "we got it wrong, and here's how we stop it happening again".
- Hashtags: as in P1, and Darrell checks they're live before posting.

**Slides**
| # | On-slide text | Alt text |
|---|---|---|
| 1 | `BUILD LOG #1` (mono label) / `We caught our leaderboard counting a time that didn't exist.` | "Build log number 1. Text: We caught our leaderboard counting a time that didn't exist." |
| 2 | Mock board row: `RS7 · QUARTER-MILE ONLY` · `60-130: —`. Under it, struck through: ~~`read as 0.00 s`~~ → `no 60-130, no place` / `Fixed.` | "A sample board row for a quarter-mile-only RS7 with no 60-130 time. The words 'read as 0.00 seconds' are crossed out, replaced by 'no 60-130, no place'. Fixed." |

**Optional Reel script (about 30 s, Darrell to camera, captions burned in, no music)**
> "Build log number one. We caught a bug in our own leaderboard.
> Some cars on the board only have a quarter-mile time, no 60-130. Our 'your rank' math read that missing time as zero point zero zero seconds. So every one of those cars counted as faster than you.
> A zero-second 60-130 isn't a time. It's a missing number.
> Fixed: no time, no place. They still show their ET and trap.
> This whole thing runs on evidence, and that includes owning it when we're wrong.
> Run a 4.0T and want in on the beta? DM us."
- Cover frame alt text (IG lets you add alt text to the Reel cover): "Darrell talking to camera. Caption: Build log #1, a time that didn't exist."

---

## Facebook Page post
```
Build log #1: we caught our leaderboard counting a time that didn't exist.

Some cars on the 4.0T board only have a quarter-mile time, no 60-130. Our "your rank" math read that missing 60-130 as 0.00 s, so every one of those cars counted as faster than you.

Fixed. No 60-130 now means no place in the 60-130 order, not a zero. Those cars still show their ET and trap. [IF R1 PASSES: We've added it to the checks we run before every release.]

We'll post these as we find them. A board about evidence has to show its own mistakes too.

Run a 4.0T and want in on the beta? Message the Page.
```
- Same 2 images (with alt text), or the Reel. No link.

---

## X / Threads (under 280 characters)
```
Build log #1: we caught our leaderboard counting a time that didn't exist.

Quarter-mile-only cars have no 60-130. Our "your rank" math read it as 0.00 s, so each one counted as faster than you.

Fixed: no time means no place, not a zero.
```
- About 245 characters. Attach slide 2 with its alt text.
- Threads: the same text, plus the DM line: `Run a 4.0T and want in on the beta? DM us.`

---

## Visual brief for Theo
- **Format:** 2 slides, 1080x1350, same frame and margins as P1. Reel option: 1080x1920, captions burned in (Titillium 600, about 54 px, white on a `#0A0A0C` 80% box). Keep captions in the centre 1080x1420 so the IG UI doesn't cover them. **No music**, or the platform's commercial library only.
- **Slide 1:** `BUILD LOG #1` in Plex Mono 600, uppercase, `--text-3`, top-left. Headline in Titillium 700, about 96 px, white. Wordmark bottom-left.
- **Slide 2, the mock row:** draw it in the board's row style (surface `#101017`, 1px `#22222E`, Plex Mono spec line), but **as an illustration, not a screenshot**:
  - Use a generic car only: `RS7 · QUARTER-MILE ONLY`, with no driver name, no tuner and no real time. D4 isn't cleared, and a real row is identifiable even without a name.
  - Rank cell: `—` in `--text-3`. Never a number.
  - Strikethrough `read as 0.00 s` in `--danger #FF3B5C` (the plan's "sparingly" use is this). Then `no 60-130, no place` in white.
  - `Fixed.` in white, Titillium 700. **Not green.** Green means verified, and a bug fix isn't a verified run.
- **Don't** show code, the repo, or a screenshot of the current board. The live board still has retired labels ("✓ PROVEN") and the BUG-003 rank mismatch.
