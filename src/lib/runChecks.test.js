// node --test — BUG-033: an unchecked run is a claim, never the best run.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { curveFor } from "./trapCurve.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const LEADERBOARD = P.board.rows;
const { timeForTrap } = curveFor(P.trapTable);
import { trapOffset, judgeTime, rankBoard } from "./integrity.js";
import { isUncheckedRun, bestCountableRun, bestVerifiedRun, judgeRunFor, presaveVerdictConsequence, UNCHECKED_CONSEQUENCE, latestQuarterMileClaim,
  formTimeField, formRunTime, editRunConsequence, EDIT_NO_TIME, EDIT_STAYS_CLAIM, EDIT_STAYS_UNCHECKED, EDIT_STAYS_VERIFIED } from "./runChecks.js";
import { heldReason } from "./integrity.js";

const board = LEADERBOARD;
const withLog = (time, extra = {}) => ({ id: `r${time}`, type: "60-130", time, splits: { "60-100": 1.1 }, datalog: { name: "x.csv" }, ...extra });

test("a 0.50 s run with a datalog on an A6 2.0T is a claim and never the best run", () => {
  const ctx = { platform: P, modelId: "a6_20t", installedMap: {}, board };
  const fake = withLog(0.50);
  assert.equal(judgeRunFor(fake, ctx).checked, false);
  assert.equal(judgeRunFor(fake, ctx).held, false, "not held either: nothing judged it");
  assert.equal(isUncheckedRun(fake, ctx), true);
  assert.equal(bestCountableRun([fake], ctx), null);
  // Even beside a slower run that CAN be checked (it carries a trap), the
  // unchecked 0.50 never becomes the best.
  const trapped = withLog(9.40, { trap: 121 });
  assert.equal(isUncheckedRun(trapped, ctx), false);
  assert.equal(bestCountableRun([fake, trapped], ctx), trapped);
  for (const id of ["a6_30t", "a7_20t", "a7_30t"]) {
    assert.equal(isUncheckedRun(withLog(2.0), { platform: P, modelId: id, board }), true, id);
  }
});

test("a checkable run on an RS7 is unchanged", () => {
  const ctx = { platform: P, modelId: "rs7", installedMap: {}, board };
  const run = withLog(8.5);
  const offset = trapOffset(board, timeForTrap).offset;
  const v = judgeRunFor(run, ctx);
  assert.equal(v.checked, true);
  assert.equal(v.basis, "model");
  assert.equal(v.held, false);
  assert.equal(isUncheckedRun(run, ctx), false);
  assert.equal(bestCountableRun([run, withLog(9.1)], ctx), run);
  // A too-fast RS7 run is still checked and held, exactly as before.
  const fast = withLog(4.3);
  assert.equal(judgeRunFor(fast, ctx).held, true);
  assert.equal(isUncheckedRun(fast, ctx), false);
  assert.equal(judgeTime({ t60130: 8.5, modelTime: 8.7, offset }).checked, true);
});

test("quarter-mile, 0-60 and any other run type are claims, on every car (Darrell, 2026-11-30)", () => {
  for (const modelId of ["rs7", "s8", "a6_20t"]) {
    const ctx = { platform: P, modelId, board };
    // Evidence attached or not, a run judgeTime doesn't check is a claim.
    assert.equal(isUncheckedRun({ type: "1/4", et: 11.6, trap: 124, videoUrl: "https://x" }, ctx), true, modelId);
    assert.equal(isUncheckedRun({ type: "0-60", time: 3.61, splits: { a: 1 } }, ctx), true, modelId);
    assert.equal(isUncheckedRun({ type: "100-200", time: 9.0, datalog: {} }, ctx), true, modelId);
    // A 60-130 with no time is nothing to check either.
    assert.equal(isUncheckedRun({ type: "60-130", time: null, et: 11.6 }, ctx), true, modelId);
    // ...and none of them is ever a best.
    assert.equal(bestCountableRun([{ type: "0-60", time: 1.0 }, { type: "1/4", et: 9.0, time: 9.0 }], ctx), null);
  }
  assert.equal(isUncheckedRun(null, { platform: P, modelId: "rs7", board }), false);
});

test("the pre-save line for a quarter-mile or 0-60 run says it saves as a claim", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  const fn = app.slice(app.indexOf("function getRunConsequence"), app.indexOf("TIMES · ONE COMPETITIVE SURFACE"));
  const notRoll = fn.slice(fn.indexOf("if (!isRoll)"), fn.indexOf("// Which board"));
  assert.ok(/▲ SAVES AS A CLAIM/.test(notRoll) && /won't be placed/.test(notRoll), notRoll);
  assert.ok(!/WILL SAVE|WILL RANK/.test(notRoll));
});

test("the Garage's quarter-mile is the LATEST claim, never the fastest", () => {
  const runs = [
    { type: "1/4", et: 11.63, trap: 123.9, date: "2026-06-30" },
    { type: "1/4", et: 12.08, trap: 119.4, date: "2026-07-20" },
    { type: "60-130", time: 8.9, date: "2026-08-01" },
  ];
  assert.equal(latestQuarterMileClaim(runs).et, 12.08);
  assert.equal(latestQuarterMileClaim([]), null);
});

test("App shows quarter-mile/0-60 runs only as claims: no ET best, no trap best, no tune-compare best", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  assert.ok(!/sort\(\(a,\s*b\)\s*=>\s*parseFloat\(a\.et\)\s*-\s*parseFloat\(b\.et\)\)/.test(app), "no fastest-ET pick");
  assert.ok(!/bestRun14/.test(app));
  assert.ok(/latestQuarterMileClaim\(runs\)/.test(app));
  assert.ok(/<TuneComparison runs=\{runs\.filter\(r => !isUncheckedRun\(r, myCheckCtx\)\)\}/.test(app));
  assert.ok(/bestTrapRun = userRuns\s*\n?\s*\.filter\(r => r\.trap != null && !isUncheckedRun/.test(app));
  // The run-detail chart still names an unproven run a claim (BUG-045 added "held").
  assert.ok(/<TrapChart leaderboard=\{boardRows\} bestRun60130=\{run\}\s*\n\s*kind=\{held \? "held" : !proof\.proven \? "claim" :/.test(app));
});

test("BUG-045: the trap chart only calls the verified best \"Your best\"", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  // The Trap chart tab plots the verified best (nothing when there is none).
  assert.ok(/<TrapChart leaderboard=\{boardRows\} bestRun60130=\{verifiedBest\} \/>/.test(app));
  assert.ok(!/bestRun60130=\{bestRun60130/.test(app), "no chart is fed the held-inclusive best");
  // An opened run is "best" only when it IS the verified best; held runs say held.
  assert.ok(/: verifiedBest && run\.id === verifiedBest\.id \? "best" : "run"\} \/>/.test(app));
  const chart = app.slice(app.indexOf("function TrapChart"), app.indexOf("function TrapChart") + 6000);
  assert.ok(/kind === "held" \? "This held"/.test(chart));
  // BUG-047: a build with no verified run shows "—", never "—s".
  assert.ok(/\{proven \? <>\{build\.bestT60130\}<span className="cmt-unit">s<\/span><\/> : "—"\}/.test(app));
});

test("board rows are unchanged (sheet rows are judged by the board, not here)", () => {
  const offset = trapOffset(board, timeForTrap).offset;
  const b = rankBoard(board, r => judgeTime({ t60130: r.t60130, mph: r.mph, offset, timeForTrap }));
  // BUG-007: rows with no trap can't be checked, so they don't rank.
  assert.deepEqual(b.ranked.map(j => j.row.driver), [
    "Level Performance", "Miguel Romero", "FE Performance", "Neil Otis",
    "Marcus J. Maroney", "Nisse Jarnet", "Fdot",
  ]);
  assert.deepEqual(b.unchecked.map(j => j.row.driver), [
    "Chris Clayton", "Adam Emm", "Daniel Trombley", "Matt Jones", "Michael Calin",
  ]);
  assert.deepEqual(b.held.map(j => j.row.driver), ["Skip Hickey"]);
  assert.equal(b.noTime.length, 4);
});

test("BUG-036: the pre-save line for an unchecked run says claim, not WILL RANK", () => {
  // The exact form case: an A6 2.0T, 0.50 s, datalog attached, no trap.
  const unchecked = judgeRunFor(withLog(0.50), { platform: P, modelId: "a6_20t", board });
  const c = presaveVerdictConsequence(unchecked, "held text");
  assert.equal(c, UNCHECKED_CONSEQUENCE);
  assert.equal(`${c.label} · ${c.text}`, "▲ SAVES AS A CLAIM · We can't check this time for this car yet, so it won't be placed.");
  assert.ok(!/RANK|#\d/.test(c.label + c.text));
  // Held still wins, and a run that checks out falls through to the placement line.
  const held = judgeRunFor(withLog(4.3), { platform: P, modelId: "rs7", board });
  assert.equal(presaveVerdictConsequence(held, "held text").label, "▲ WILL BE HELD");
  assert.equal(presaveVerdictConsequence(judgeRunFor(withLog(8.5), { platform: P, modelId: "rs7", board }), "x"), null);
  // App's pre-save line routes the 60-130 verdict through this helper.
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  const fn = app.slice(app.indexOf("function getRunConsequence"), app.indexOf("TIMES · ONE COMPETITIVE SURFACE"));
  assert.ok(/presaveVerdictConsequence\(verdict/.test(fn));
  assert.ok(fn.indexOf("presaveVerdictConsequence") < fn.indexOf('"WILL RANK"'));
});

test("every own-run proof label in App.jsx goes through the unchecked check", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  const bare = app.split("\n").filter(l => /runProof\(\s*\w+\s*\)/.test(l));
  assert.deepEqual(bare, [], "a bare runProof(run) would label an unchecked run as proven");
  assert.ok(!/\.filter\(r\s*=>\s*r\.type\s*===\s*"60-130"\s*&&\s*r\.time\s*!=\s*null\)\.sort/.test(app),
    "best-run picks go through bestCountableRun");
});

test("BUG-038: a held run is never picked as the best, however fast", () => {
  const ctx = { platform: P, modelId: "rs7", installedMap: {}, board };
  const isProven = r => !!r.datalog || !!r.videoUrl;
  const held = withLog(4.3);                                  // datalog attached, outside the band
  const slipHeld = { id: "slip", type: "60-130", time: 0.5, videoUrl: "https://x" };
  const verified = withLog(8.5);
  const claim = { id: "c", type: "60-130", time: 8.2 };       // checked, no evidence
  assert.equal(judgeRunFor(held, ctx).held, true);
  assert.equal(judgeRunFor(slipHeld, ctx).held, true);
  // Alone, a held run gives no best at all ("No verified run yet").
  assert.equal(bestVerifiedRun([held], ctx, { isProven }), null);
  assert.equal(bestVerifiedRun([slipHeld, held], ctx, { isProven }), null);
  // Beside a slower verified run, the verified run is the best.
  assert.equal(bestVerifiedRun([held, slipHeld, verified], ctx, { isProven }), verified);
  // A quicker claim never headlines either.
  assert.equal(bestVerifiedRun([claim, verified], ctx, { isProven }), verified);
  // An unchecked run (A6 2.0T, no trap) is never verified.
  assert.equal(bestVerifiedRun([withLog(0.5)], { platform: P, modelId: "a6_20t", board }, { isProven }), null);
  // The caller's own held verdict is honoured (App passes judgeMyRun).
  assert.equal(bestVerifiedRun([verified], ctx, { isProven, judge: () => ({ checked: true, held: true }) }), null);
  // bestCountableRun is unchanged: it still returns the checked run, held or not.
  assert.equal(bestCountableRun([held, verified], ctx), held);
});

test("BUG-038: the Times hero, Profile, share card and public page headline the verified best only", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  assert.ok(/const verifiedBest = bestVerifiedRun\(runs, myCheckCtx, \{ isProven: r => myProof\(r\)\.proven, judge: judgeMyRun \}\)/.test(app));
  assert.ok(/<ProofBadge run=\{verifiedBest\}/.test(app), "hero badge is the verified best");
  assert.ok(!/<ProofBadge run=\{bestRun60130\}/.test(app));
  assert.ok(/No verified run yet/.test(app));
  assert.ok(/const best = verifiedBest;/.test(app), "Profile and share card");
  assert.ok(/bestRun60130=\{verifiedBest\}/.test(app), "own public page");
  // BUG-007: Profile counts the board's ranked rows only (boardAll.ranked).
  assert.ok(/myBoardRuns\.proven && !myRunVerdict\.held\s*\n\s*\? boardAll\.ranked\.filter/.test(app), "no Profile rank for a held run");
});

test("BUG-022: Builds leaderboard cards and trap tooltips use the board's derived rank, never the stored one", () => {
  // The board's own judge and rankBoard over the whole (unfiltered) board.
  const offset = trapOffset(board, timeForTrap).offset;
  const all = rankBoard(board, r => judgeTime({ t60130: r.t60130, mph: r.mph, offset, timeForTrap }));
  const byDriver = Object.fromEntries(all.all.map(j => [j.row.driver, j]));
  // Skip Hickey (stored rank 5) is held: no rank, held treatment.
  assert.equal(byDriver["Skip Hickey"].row.rank, 5, "fixture: the stored column says #5");
  assert.equal(byDriver["Skip Hickey"].held, true);
  assert.equal(byDriver["Skip Hickey"].rank, null);
  // Stored 4.33 = #3 here and the derived order agrees with the times. Cars
  // after the held and unchecked rows close up (stored Otis #8 → derived #4).
  assert.equal(byDriver["Neil Otis"].row.rank, 8);
  assert.equal(byDriver["Neil Otis"].rank, 4);
  // BUG-007: an unchecked row (stored Emm #6) has no derived rank at all.
  assert.equal(byDriver["Adam Emm"].row.rank, 6);
  assert.equal(byDriver["Adam Emm"].rank, null);
  const times = all.ranked.map(j => j.row.t60130);
  assert.deepEqual(times, [...times].sort((a, b) => a - b));

  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  // One board for every surface outside Times: same rankBoard, same judge.
  assert.ok(/const boardAll = rankBoard\(liveLeaderboard, judgeBoardRow\);/.test(app));
  assert.ok(/const lbAsBuilds = boardAll\.all\.filter\(/.test(app));
  assert.ok(/lbAsBuilds\.map\(\(\{ row: r, rank, held, verdict \}\)/.test(app));
  // No rendered surface reads the stored column.
  assert.ok(!/\{r\.rank\}|#\$\{d\.rank\} \$\{d\.driver\}/.test(app), "stored rank rendered");
  // Held → ▲ HELD, checked → SHEET, unchecked → SHEET · UNCHECKED: the board's
  // own chip (BUG-008), never ✓ PROVEN on a sheet row.
  const cards = app.slice(app.indexOf("const lbAsBuilds"), app.indexOf("More builds"));
  assert.ok(/<SheetChip held=\{held\} checked=\{verdict\.checked\}/.test(cards));
  assert.ok(!/✓ PROVEN/.test(cards));
});

test("BUG-081: the Garage tile and Run log never lead with a mismatch or a claim above the verified best", () => {
  const ctx = { platform: P, modelId: "rs7", installedMap: {}, board };
  const isProven = r => !r.mismatch && (!!r.datalog || !!r.videoUrl);
  const verified = withLog(9.24);
  const mismatch = withLog(8.5, { id: "mm", mismatch: true });   // the gate repro: 8.92 edited to 8.50
  const claim = { id: "c", type: "60-130", time: 8.6 };          // checked, no evidence
  const held = withLog(4.3);                                      // #7a: surfaced with CHECK, not as a best
  const vb = bestVerifiedRun([verified, mismatch, claim], ctx, { isProven });
  assert.equal(vb, verified);
  assert.equal(bestCountableRun([verified, mismatch, claim], ctx, { verifiedBest: vb }), verified);
  // A mismatch never leads, even with nothing verified.
  assert.equal(bestCountableRun([mismatch], ctx), null);
  assert.equal(bestCountableRun([mismatch, claim], ctx), claim, "no verified run: the claim leads, labelled claim");
  // A held run is still surfaced (CHECK + attach a datalog), as before.
  assert.equal(bestCountableRun([verified, held, claim], ctx, { verifiedBest: verified }), held);
  // The caller's judge is honoured.
  assert.equal(bestCountableRun([verified, claim], ctx, { verifiedBest: verified, judge: r => ({ checked: true, held: r === claim }) }), claim);
});

test("BUG-081: App passes the verified best to the Garage pick", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  assert.ok(app.includes("const bestRun60130 = bestCountableRun(runs, myCheckCtx, { verifiedBest, judge: judgeMyRun })"));
  assert.ok(app.indexOf("const verifiedBest = bestVerifiedRun(") < app.indexOf("const bestRun60130 = bestCountableRun("));
});

// ── BUG-098 a ────────────────────────────────────────────────────────────────
const appSrc = () => readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
const consequenceFn = () => { const a = appSrc(); return a.slice(a.indexOf("function getRunConsequence"), a.indexOf("TIMES · ONE COMPETITIVE SURFACE")); };

test("BUG-098 a: the form reads a run's time from the field it shows for that type", () => {
  assert.equal(formTimeField("1/4 Mile"), "et");
  assert.equal(formTimeField("1/8 Mile"), "et8th");
  for (const t of ["60-130", "0-60", "Roll Race"]) assert.equal(formTimeField(t), "time");
  // A NEW 1/4-mile run with an ET typed has a time (the form's `time` is empty).
  const newQuarter = { type: "1/4 Mile", time: "", et: "9.67", et8th: "", trap: "143" };
  assert.equal(formRunTime(newQuarter), 9.67);
  assert.equal(formRunTime({ type: "1/8 Mile", time: "", et8th: "6.28" }), 6.28);
  assert.equal(formRunTime({ type: "60-130", time: "8.5", et: "9.67" }), 8.5);
  // Cleared, or a time only in another type's field: no time.
  assert.ok(Number.isNaN(formRunTime({ type: "1/4 Mile", time: "8.5", et: "" })));
  assert.ok(Number.isNaN(formRunTime({ type: "60-130", time: "", et: "9.67" })));
  // App's pre-save line reads the time through it, never runForm.time directly.
  const fn = consequenceFn();
  assert.ok(/const t = formRunTime\(runForm\)/.test(fn), "getRunConsequence uses formRunTime");
  assert.ok(!/runForm\.time\b/.test(fn), "no direct runForm.time read");
  // So a new 1/4 run with an ET never reaches NO TIME YET: that line is only
  // returned when t isn't a number.
  assert.ok(/if \(!Number\.isFinite\(t\)\) \{\s*return \{ tone: "muted", label: "NO TIME YET"/.test(fn));
});

test("BUG-098 a: edit lines, in Theo's order", () => {
  const ctx = { platform: P, modelId: "rs7", board };
  const held = judgeRunFor(withLog(4.3), ctx);
  const ok = judgeRunFor(withLog(8.5), ctx);
  const unchecked = judgeRunFor(withLog(0.50), { platform: P, modelId: "a6_20t", board });
  assert.ok(held.held && !ok.held && ok.checked && unchecked.checked === false);
  // E-1: the user cleared the time, any type.
  assert.equal(editRunConsequence({ hasTime: false, isRoll: true, proven: true, verdict: null }), EDIT_NO_TIME);
  assert.equal(editRunConsequence({ hasTime: false, isRoll: false, proven: false }), EDIT_NO_TIME);
  assert.equal(`${EDIT_NO_TIME.label} · ${EDIT_NO_TIME.text}`, "NO TIME · Enter a time to save this run.");
  // E-2: a 1/4 run with an ET, or a 0-60 claim: no line at all.
  assert.equal(editRunConsequence({ hasTime: true, isRoll: false, proven: false }), null);
  assert.equal(editRunConsequence({ hasTime: true, isRoll: false, proven: true }), null);
  // E-3: a 60-130 claim stays a claim, slow or fast. Never WILL BE HELD.
  for (const v of [held, ok, unchecked]) {
    const c = editRunConsequence({ hasTime: true, isRoll: true, proven: false, verdict: v, reason: "x" });
    assert.equal(c, EDIT_STAYS_CLAIM);
  }
  assert.equal(`${EDIT_STAYS_CLAIM.label} · ${EDIT_STAYS_CLAIM.text}`,
    "▲ STAYS A CLAIM · No Dragy screenshot or datalog, so this run stays a claim and doesn't rank.");
  // E-4: evidence, but nothing can check it.
  const u = editRunConsequence({ hasTime: true, isRoll: true, proven: true, verdict: unchecked });
  assert.equal(`${u.tone} ${u.label} · ${u.text}`,
    "claim ▲ STAYS A CLAIM · We can't check this time for this car yet, so this run stays a claim.");
  // E-5: held, nothing measured changed (a fuel-only edit), with the owner's reason.
  const reason = heldReason(held, { hp: 569 });
  const h = editRunConsequence({ hasTime: true, isRoll: true, proven: true, verdict: held, reason });
  assert.equal(h.tone, "warn");
  assert.equal(h.label, "▲ STAYS HELD");
  assert.equal(h.text, `${reason}. Nothing measured changed, so it stays held and doesn't rank.`);
  // E-6: stays verified.
  const v = editRunConsequence({ hasTime: true, isRoll: true, proven: true, verdict: ok });
  assert.equal(v, EDIT_STAYS_VERIFIED);
  assert.equal(`${v.label} · ${v.text}`, "✓ STAYS VERIFIED · Nothing measured changed, so this run stays verified.");
  // No new-run wording in any edit line.
  for (const c of [EDIT_NO_TIME, EDIT_STAYS_CLAIM, EDIT_STAYS_UNCHECKED, EDIT_STAYS_VERIFIED, h]) {
    assert.ok(!/saves as|attach|enters the board|WON'T RANK|WILL BE HELD/i.test(`${c.label} ${c.text}`), c.text);
  }
});

test("BUG-098 a: App routes an edit through editRunConsequence after the E2 / video / mismatch lines", () => {
  const fn = consequenceFn();
  const at = s => fn.indexOf(s);
  const edit = at("editRunConsequence(");
  assert.ok(edit > 0);
  assert.ok(at("E2_LABEL") < edit && at("VIDEO_CLAIM_E2_LABEL") < edit && at("editingRun?.mismatch") < edit);
  // Before any new-run line (NO TIME YET, WILL BE HELD, WON'T RANK, SAVES AS A CLAIM, WILL RANK).
  for (const s of ['"NO TIME YET"', "presaveVerdictConsequence(verdict", `"▲ WON'T RANK"`, '"▲ SAVES AS A CLAIM"', '"WILL RANK"']) {
    assert.ok(edit < at(s), s);
  }
  assert.ok(!/STAYS VERIFIED/.test(fn), "the old inline placeholder is gone");
});
