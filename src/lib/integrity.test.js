// node --test — who is held (lib/integrity.js), ruling R9 / BUG-030.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogFor } from "./catalog.js";
import { curveFor } from "./trapCurve.js";
import { timeModelFor } from "./timeModel.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const { models: MODELS, board: { rows: LEADERBOARD } } = P;
const { timeForTrap } = curveFor(P.trapTable);
const { buildCrankTotal } = catalogFor(P);
import { trapOffset, judgeTime, rankBoard, rankedView, modelTolerance, heldReason, heldSrText } from "./integrity.js";
const { likelyTimes } = timeModelFor(P);

const OFFSET = trapOffset(LEADERBOARD, timeForTrap).offset;
// The demo seed's S6 (demo/seed.js DEMO_INSTALLED_MAP), copied so the test
// doesn't depend on the untracked demo build.
const DEMO_S6 = {
  cai: "awe_cai", downpipe: "arm_dp", ecu_s2: "apr_s2", spark_plugs: "ngk_s2_tight", resx: "034_resx",
  catback: "awe_cb", intercooler: "ie_fmic", engine_oil: "motul_xcess_gen2", tires_street: "ps4s",
};
const s6 = MODELS.find(m => m.id === "s6");
const p50 = map => likelyTimes({ modelId: "s6", crankTotal: buildCrankTotal(map, "s6", s6.hp), offset: OFFSET, board: LEADERBOARD }).p50;

test("R9: on the model basis a slow run is never held, it carries `slow`", () => {
  // BUG-030's exact numbers at 84b2f5a: 8.92 s against a 6.77 s model, tol 2.03.
  const v = judgeTime({ t60130: 8.92, modelTime: 6.77, offset: OFFSET });
  assert.equal(v.basis, "model");
  assert.equal(v.held, false);
  assert.equal(v.slow, true);
  // Inside the tolerance on either side: neither held nor slow.
  const ok = judgeTime({ t60130: 7.5, modelTime: 6.77 });
  assert.equal(ok.held, false);
  assert.equal(ok.slow, false);
});

test("R9: the demo S6's 8.92 s run is not held; its slowest runs get the slow note", () => {
  const m = p50(DEMO_S6);
  const v = judgeTime({ t60130: 8.92, modelTime: m, offset: OFFSET });
  assert.equal(v.held, false);
  // With the P1-11 anchor (S6 11.5) this build's p50 is ~7.5 s, so 8.92 is
  // inside the tolerance. The demo's 10.41 s run is past it: noted, not held.
  const slow = judgeTime({ t60130: 10.41, modelTime: m, offset: OFFSET });
  assert.equal(slow.held, false);
  assert.equal(slow.slow, true);
});

test("R9: a run too FAST for the build is still held (4.30 s on a stock S6)", () => {
  const v = judgeTime({ t60130: 4.30, modelTime: p50({}), offset: OFFSET });
  assert.equal(v.basis, "model");
  assert.equal(v.held, true);
  assert.ok(v.delta < -modelTolerance(p50({})));
});

test("R9: the trap basis stays two-sided", () => {
  const exp = timeForTrap(140) + OFFSET;
  assert.equal(judgeTime({ t60130: exp + 0.7, mph: 140, offset: OFFSET, timeForTrap }).held, true);
  assert.equal(judgeTime({ t60130: exp - 0.7, mph: 140, offset: OFFSET, timeForTrap }).held, true);
});

test("R12: the model-basis held reason quotes the displayed range, never a 2-dp model time", () => {
  const v = judgeTime({ t60130: 4.30, modelTime: 9.8, offset: 0 });
  assert.equal(heldReason(v, { hp: 375, range: { lo: "9.1", hi: "10.5" } }),
    "5.5s quicker than the 9.1–10.5 s estimate for 375 whp");
  // Without a range it still never prints hundredths.
  assert.equal(heldReason(judgeTime({ t60130: 4.3, modelTime: 6.77 }), { hp: 569 }),
    "2.5s quicker than the 6.8 s estimate for 569 whp");
  // The trap-basis reason is unchanged.
  const t = judgeTime({ t60130: 4.71, mph: 140.57, offset: OFFSET, timeForTrap });
  assert.match(heldReason(t), /than its own [\d.]+s trap speed implies/);
});

test("R9: every sheet row keeps its status (Skip Hickey is the only held row)", () => {
  const b = rankBoard(LEADERBOARD, r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: OFFSET, timeForTrap }));
  assert.deepEqual(b.held.map(j => j.row.driver), ["Skip Hickey"]);
  assert.equal(b.ranked.length, 7);      // BUG-007: 5 no-trap rows are unchecked, not ranked
  assert.equal(b.unchecked.length, 5);
  assert.equal(b.noTime.length, 4);
});

// ── BUG-007: an unchecked time never ranks ──────────────────────────────────
const judgeSeed = r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: OFFSET, timeForTrap });

test("BUG-007: an unchecked row is not ranked and carries no rank number", () => {
  const rows = [
    { driver: "A", t60130: 4.03, mph: 156.60 },   // checked, plausible
    { driver: "B", t60130: 4.20, mph: null },     // nothing to check it with
    { driver: "C", t60130: 4.33, mph: 153.33 },   // checked, plausible
  ];
  const b = rankBoard(rows, judgeSeed);
  assert.deepEqual(b.ranked.map(j => [j.row.driver, j.rank]), [["A", 1], ["C", 2]], "ranks close up over B");
  assert.deepEqual(b.unchecked.map(j => [j.row.driver, j.rank, j.held]), [["B", null, false]]);
  assert.deepEqual(b.all.map(j => j.row.driver), ["A", "C", "B"], "unchecked listed after the ranked rows");
});

test("BUG-007: ranks close up on the seed (Level 1, Romero 2, FE 3, then the next checked row)", () => {
  const b = rankBoard(LEADERBOARD, judgeSeed);
  assert.deepEqual(b.ranked.slice(0, 4).map(j => [j.row.driver, j.rank]),
    [["Level Performance", 1], ["Miguel Romero", 2], ["FE Performance", 3], ["Neil Otis", 4]]);
  assert.deepEqual(b.ranked.map(j => j.rank), b.ranked.map((_, i) => i + 1));
  assert.ok(b.ranked.every(j => j.verdict.checked && !j.verdict.held));
  assert.ok(b.unchecked.every(j => !j.verdict.checked && j.rank === null));
});

test("BUG-007: ranked, unchecked, held and noTime are disjoint and cover every row", () => {
  const b = rankBoard(LEADERBOARD, judgeSeed);
  const groups = [b.ranked, b.unchecked, b.held, b.noTime].map(g => g.map(j => j.row));
  const seen = new Set();
  for (const g of groups) for (const r of g) { assert.ok(!seen.has(r), `${r.driver} in two groups`); seen.add(r); }
  assert.equal(seen.size, LEADERBOARD.length);
  assert.equal(b.all.length, LEADERBOARD.length);
  // Only ranked rows carry a number.
  assert.ok([...b.unchecked, ...b.held, ...b.noTime].every(j => j.rank === null));
});

// ── BUG-027: "N MORE" folds ranked rows only, and expands in place ──────────
test("BUG-027: rankedView shows the top 3, counts only ranked rows behind N MORE, and expands to all", () => {
  const b = rankBoard(LEADERBOARD, judgeSeed);
  const closed = rankedView(b.ranked, { top: 3, expanded: false });
  assert.deepEqual(closed.shown.map(j => j.rank), [1, 2, 3]);
  assert.equal(closed.more, b.ranked.length - 3);           // 4 on the seed: #4–#7
  assert.equal(closed.more, 4, "unchecked/held/noTime rows are not counted");
  const open = rankedView(b.ranked, { top: 3, expanded: true });
  assert.deepEqual(open.shown.map(j => j.rank), [1, 2, 3, 4, 5, 6, 7], "revealed in rank order, in place");
  assert.equal(open.more, 4, "the control stays (as SHOW LESS)");
  // A short board has no control.
  assert.equal(rankedView(b.ranked.slice(0, 2), { top: 3 }).more, 0);
  assert.equal(rankedView([], {}).shown.length, 0);
});

// ── BUG-098: held screen-reader text ─────────────────────────────────────────
test("BUG-098: held sr text gives the reason; someone else's row gets no instruction", () => {
  const t = judgeTime({ t60130: 4.71, mph: 140.57, offset: OFFSET, timeForTrap });
  assert.equal(t.held, true);
  // Owner (default): the instruction stays.
  assert.match(heldReason(t), / — verify units or attach a datalog$/);
  // Someone else's row: reason only.
  const other = heldReason(t, { owner: false });
  assert.match(other, /^[\d.]+s (faster|slower) than its own [\d.]+s trap speed implies$/);
  assert.equal(heldSrText(t, { owner: false }), `Held, not ranked. ${other}.`);
  assert.ok(!/verify units/.test(heldSrText(t, { owner: false })));
  assert.equal(heldSrText(t), `Held, not ranked. ${heldReason(t)}.`);
  // Model basis for the owner's run.
  const m = judgeTime({ t60130: 4.30, modelTime: 9.8, offset: 0 });
  assert.equal(heldSrText(m, { hp: 375, range: { lo: "9.1", hi: "10.5" } }),
    "Held, not ranked. 5.5s quicker than the 9.1–10.5 s estimate for 375 whp.");
  // Fallbacks: no reason, or model basis with no hp. Never "undefined whp".
  assert.equal(heldReason(m), "");
  assert.equal(heldSrText(m, { owner: false }), "Held, not ranked.");
  assert.equal(heldSrText({ checked: false }), "Held, not ranked.");
  assert.equal(heldSrText(null), "Held, not ranked.");
});

test("BUG-098: no sr text in App says 'verified band'; the three held sr spots use heldSrText", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  assert.ok(!/verified band/.test(app), "no sr-only 'verified band'");
  // Owner run card: the owner's reason (hp + range).
  assert.ok(app.includes('{held ? heldSrText(verdict, { hp: toWhp(totalHp), range: likelyRange }) : chipWords}'));
  // Board held row and Builds sheet chip: someone else's row, no instruction.
  assert.ok(app.includes('<span className="sr-only">{heldSrText(verdict, { owner: false })}</span>'));
  assert.ok(app.includes('sr={held ? heldSrText(verdict, { owner: false }) : undefined}'));
});
