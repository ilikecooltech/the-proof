// node --test — BUG-033: an unchecked run is a claim, never the best run.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEADERBOARD, timeForTrap } from "./boardData.js";
import { trapOffset, judgeTime, rankBoard } from "./integrity.js";
import { isUncheckedRun, bestCountableRun, judgeRunFor, presaveVerdictConsequence, UNCHECKED_CONSEQUENCE } from "./runChecks.js";

const board = LEADERBOARD;
const withLog = (time, extra = {}) => ({ id: `r${time}`, type: "60-130", time, splits: { "60-100": 1.1 }, datalog: { name: "x.csv" }, ...extra });

test("a 0.50 s run with a datalog on an A6 2.0T is a claim and never the best run", () => {
  const ctx = { modelId: "a6_20t", installedMap: {}, board };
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
    assert.equal(isUncheckedRun(withLog(2.0), { modelId: id, board }), true, id);
  }
});

test("a checkable run on an RS7 is unchanged", () => {
  const ctx = { modelId: "rs7", installedMap: {}, board };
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

test("other run types and empty times are not touched", () => {
  const ctx = { modelId: "a6_20t", board };
  assert.equal(isUncheckedRun({ type: "1/4", et: 12.1 }, ctx), false);
  assert.equal(isUncheckedRun({ type: "60-130", time: null }, ctx), false);
  assert.equal(isUncheckedRun(null, ctx), false);
});

test("board rows are unchanged (sheet rows are judged by the board, not here)", () => {
  const offset = trapOffset(board, timeForTrap).offset;
  const b = rankBoard(board, r => judgeTime({ t60130: r.t60130, mph: r.mph, offset, timeForTrap }));
  assert.deepEqual(b.ranked.map(j => j.row.driver), [
    "Level Performance", "Miguel Romero", "FE Performance", "Chris Clayton", "Adam Emm",
    "Daniel Trombley", "Neil Otis", "Matt Jones", "Marcus J. Maroney", "Nisse Jarnet",
    "Michael Calin", "Fdot",
  ]);
  assert.deepEqual(b.held.map(j => j.row.driver), ["Skip Hickey"]);
  assert.equal(b.noTime.length, 4);
});

test("BUG-036: the pre-save line for an unchecked run says claim, not WILL RANK", () => {
  // The exact form case: an A6 2.0T, 0.50 s, datalog attached, no trap.
  const unchecked = judgeRunFor(withLog(0.50), { modelId: "a6_20t", board });
  const c = presaveVerdictConsequence(unchecked, "held text");
  assert.equal(c, UNCHECKED_CONSEQUENCE);
  assert.equal(`${c.label} · ${c.text}`, "▲ SAVES AS A CLAIM · We can't check this time for this car yet, so it won't be placed.");
  assert.ok(!/RANK|#\d/.test(c.label + c.text));
  // Held still wins, and a run that checks out falls through to the placement line.
  const held = judgeRunFor(withLog(4.3), { modelId: "rs7", board });
  assert.equal(presaveVerdictConsequence(held, "held text").label, "▲ WILL BE HELD");
  assert.equal(presaveVerdictConsequence(judgeRunFor(withLog(8.5), { modelId: "rs7", board }), "x"), null);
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
