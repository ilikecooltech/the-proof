// node --test — who is held (lib/integrity.js), ruling R9 / BUG-030.
import test from "node:test";
import assert from "node:assert/strict";
import { LEADERBOARD, MODELS, timeForTrap } from "./boardData.js";
import { buildCrankTotal } from "./catalog.js";
import { trapOffset, judgeTime, rankBoard, modelTolerance, heldReason } from "./integrity.js";
import { likelyTimes } from "./timeModel.js";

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
  assert.equal(b.ranked.length, 12);
  assert.equal(b.noTime.length, 4);
});
