// node --test — L-13 slice 3: the libs take a platform, nothing 4.0T leaks into
// another board, and Priya's mixed-drivetrain cases A1–A10 (plan §2.3, D-3).
// The second board is a test fixture (__fixtures__/testV8x.js), never in the
// registry. A10 pins the 4.0T to what feat/visual-v4 (d35411e) computed.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { getPlatform } from "./index.js";
import { TEST_V8X as F, fixtureRow } from "./__fixtures__/testV8x.js";
import { boardOffsets, offsetFor, trapOffset, judgeTime, rankBoard, filterBoard } from "../lib/integrity.js";
import { boardOffsetsFor, rowDrivetrain, runDrivetrain, rowsForPlatform } from "../lib/boardRows.js";
import { judgeRunFor } from "../lib/runChecks.js";
import { curveFor } from "../lib/trapCurve.js";
import { timeModelFor } from "../lib/timeModel.js";
import { catalogFor } from "../lib/catalog.js";
import { lossModel, lossFor, soleLoss } from "../lib/units.js";
import { fitCalibration, cByDrivetrain } from "../lib/calibration.js";

const here = dirname(fileURLToPath(import.meta.url));
const hash = x => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
const A = getPlatform("audi-40t");
const { timeForTrap: fTime } = curveFor(F.trapTable);

// ── The fixture board: 10 xDrive + 4 RWD trap rows (Priya's default) ────────
// xDrive cars run ~0.30 s quicker than the fixture curve, RWD ~0.20 s slower:
// a 0.5 s gap, inside the 0.6 s guard, so both group offsets are used.
const XD = [-0.35, -0.33, -0.32, -0.31, -0.30, -0.30, -0.30, -0.29, -0.28, -0.27];
const RW = [0.18, 0.20, 0.22, 0.20];
const xdRows = XD.map((d, i) => fixtureRow(`x${i}`, "G80 ALPHAX", 130 + 2 * i, d));
const rwRows = RW.map((d, i) => fixtureRow(`r${i}`, "G80 ALPHA", 128 + 3 * i, d));
const ROWS = [...xdRows, ...rwRows];
const run = (delta, trap, model) => {
  const t = +(12 - (trap - 100) / 8 + delta).toFixed(2);
  return { id: `run${delta}@${trap}`, type: "60-130", time: t, trap, ...(model ? { car_snapshot: { model } } : {}) };
};
const ctx = (board, extra = {}) => ({ platform: F, modelId: "alpha_rwd", installedMap: {}, board, ...extra });

// ── No lib reads a platform at import (replaces slice 1's one-platform guard) ─
test("L-13: no module in src/lib imports the registry or a platform folder", () => {
  const lib = join(here, "../lib");
  for (const f of readdirSync(lib).filter(f => f.endsWith(".js") && !f.endsWith(".test.js"))) {
    const src = readFileSync(join(lib, f), "utf8");
    assert.ok(!/from\s+["'][^"']*platforms\//.test(src), `${f} imports from src/platforms`);
    assert.ok(!/getPlatform\s*\(/.test(src), `${f} calls getPlatform()`);
  }
});

test("L-13: the fixture's estimates, totals, offsets and verdicts carry nothing from the 4.0T", () => {
  const tm = timeModelFor(F);
  const cat = catalogFor(F);
  const out = {
    lt: F.models.map(m => tm.likelyTimes({ modelId: m.id, crankTotal: m.hp + 60, offset: -0.3, board: ROWS })),
    gain: tm.partGain({ modelId: "alpha_rwd", map: {}, slotId: "ecu_s1", variantId: "v8x_tune_one", board: ROWS }),
    totals: cat.calcTotals({ ecu_s1: "v8x_tune_one", downpipe: "v8x_pipe" }, "alpha_x"),
    crank: cat.buildCrankTotal({ ecu_s1: "v8x_tune_one" }, "alpha_rwd", 500),
    offsets: boardOffsetsFor(F, [...ROWS, ...A.board.rows]),
    verdict: judgeRunFor(run(0.1, 140, "alpha_x"), ctx([...ROWS, ...A.board.rows])),
    loss: F.drivetrains.map(d => lossModel(F.loss[d.id]).LOSS_LABEL),
  };
  const text = JSON.stringify(out);
  for (const bad of ["4.0T", "Audi", "86%", "Mustang"]) assert.ok(!text.includes(bad), bad);
  for (const id of [...A.models.map(m => m.id), ...A.catalog.flatMap(s => s.variants.map(v => v.id))]) {
    assert.ok(!text.includes(`"${id}"`), `4.0T id ${id} leaked`);
  }
  // Its own calibration and its own loss, not the 4.0T's.
  assert.equal(tm.CALIBRATION.C, 1350);
  assert.equal(out.lt[0].whp0, lossModel(F.loss.rwd).toWhp(500));
  assert.equal(out.lt[1].whp0, lossModel(F.loss.xdrive).toWhp(500));
  assert.equal(out.lt[2], null, "bravo has no drivetrain on a mixed board: no estimate rather than a guess");
  assert.equal(out.crank, 560, "no 4.0T block normalisation on a platform without one");
  assert.throws(() => soleLoss(F), /mixes drivetrains/);
  assert.equal(lossFor(F, "bravo"), null);
});

test("L-13: two boards get separate offsets; a 4.0T offset never judges a fixture run", () => {
  const mixed = [...ROWS, ...A.board.rows];
  assert.equal(rowsForPlatform(mixed, F).length, ROWS.length);
  assert.equal(rowsForPlatform(mixed, A).length, A.board.rows.length, "legacy rows (no platform) are the 4.0T's only");
  const fOff = boardOffsetsFor(F, mixed), aOff = boardOffsetsFor(A, mixed);
  assert.deepEqual(fOff, boardOffsetsFor(F, ROWS));
  assert.deepEqual(aOff, boardOffsetsFor(A, A.board.rows));
  assert.notEqual(fOff.pooled.offset, aOff.pooled.offset);
});

// ── A1–A10 ───────────────────────────────────────────────────────────────────
const OFF = boardOffsets(ROWS, { timeForTrap: fTime, drivetrainOf: r => rowDrivetrain(F, r), split: true });
const POOLED = OFF.pooled.offset;

test("setup: pooled sits near xDrive, each group has its own offset, no flag", () => {
  assert.equal(OFF.pooled.sample, 14);
  assert.ok(POOLED < -0.25 && POOLED > -0.32, `pooled ${POOLED}`);
  assert.ok(OFF.groups.xdrive.used && Math.abs(OFF.groups.xdrive.offset + 0.30) < 0.01);
  assert.ok(OFF.groups.rwd.used && Math.abs(OFF.groups.rwd.offset - 0.20) < 0.01);
  assert.deepEqual(OFF.flagged, []);
  assert.deepEqual(boardOffsetsFor(F, ROWS), OFF, "boardOffsetsFor is the same computation");
});

test("A1 (R-S3b): an honest RWD run, inside the RWD band and outside the pooled band, is not held; the pooled-only code held it; the at-median control is never held", () => {
  // R-S3b wording: the run sits on the side of the RWD offset away from pooled,
  // |Δ to RWD offset| ≤ 0.6 s and |Δ to pooled| > 0.6 s, with the fixture's
  // RWD and pooled offsets ≥ 0.15 s apart (here ~0.5 s).
  assert.ok(Math.abs(OFF.groups.rwd.offset - POOLED) >= 0.15);
  const r = run(0.20 + 0.35, 140, "alpha_rwd");
  assert.equal(judgeRunFor(r, ctx(ROWS)).held, false, "judged on the RWD offset");
  assert.equal(judgeRunFor(r, ctx(ROWS, { offset: POOLED })).held, true, "was held under the pooled offset");
  const atMedian = run(0.20, 140, "alpha_rwd");
  assert.equal(judgeRunFor(atMedian, ctx(ROWS)).held, false, "control: not held on the RWD offset");
  assert.equal(judgeRunFor(atMedian, ctx(ROWS, { offset: POOLED })).held, false, "control: not held by pooled either");
});

test("A2: a RWD fake too fast for the RWD band but inside the pooled band is held", () => {
  const r = run(0.20 - 0.70, 140, "alpha_rwd");
  assert.equal(judgeRunFor(r, ctx(ROWS, { offset: POOLED })).held, false, "pooled would pass it");
  assert.equal(judgeRunFor(r, ctx(ROWS)).held, true);
});

test("A3: a thin RWD group (3 rows) uses pooled; RWD verdicts equal the pooled-only code", () => {
  const thin = [...xdRows, ...rwRows.slice(0, 3)];
  const o = boardOffsetsFor(F, thin);
  assert.equal(o.groups.rwd.used, false);
  assert.equal(o.groups.rwd.reason, "thin");
  const pooledOnly = boardOffsets(thin, { timeForTrap: fTime });
  for (const d of [-0.9, -0.5, 0, 0.2, 0.5, 0.9]) {
    const r = run(d, 140, "alpha_rwd");
    assert.deepEqual(judgeRunFor(r, ctx(thin)), judgeRunFor(r, ctx(thin, { offset: pooledOnly.pooled.offset })), `delta ${d}`);
  }
});

test("A4: a mislabelled car is judged on its car_snapshot drivetrain, and re-saving the car doesn't re-judge", () => {
  // Really an xDrive car (−0.30 off the curve), saved as the RWD configuration.
  const r = run(-0.30, 140, "alpha_rwd");
  assert.equal(runDrivetrain(F, r), "rwd");
  const before = judgeRunFor(r, ctx(ROWS, { modelId: "alpha_rwd" }));
  const after = judgeRunFor(r, ctx(ROWS, { modelId: "alpha_x" }));       // the car re-saved as xDrive
  assert.deepEqual(after, before);
  // Recorded outcome: on the RWD offset (+0.20) it is 0.50 s quick, inside the
  // 0.6 s band, so it is NOT held. A mislabel this size passes; a bigger one
  // (an xDrive car well past its own band) would be held.
  assert.equal(before.held, false);
  assert.ok(Math.abs(before.delta + 0.50) < 0.02, `delta ${before.delta}`);
});

test("A5: the held set and the rank numbers don't move with drivetrain, chassis or class filters (P1-20)", () => {
  const board = [...ROWS, fixtureRow("fakeR", "G80 ALPHA", 140, -0.6, { turbo: "big" }),
    fixtureRow("fakeX", "G80 ALPHAX", 150, 0.5)];
  const offs = boardOffsetsFor(F, board);
  const judge = r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: offsetFor(offs, rowDrivetrain(F, r)), timeForTrap: fTime });
  const all = rankBoard(board, judge);
  const heldAll = new Set(all.held.map(j => j.row.driver));
  assert.deepEqual([...heldAll].sort(), ["fakeR", "fakeX"]);
  const filters = [
    r => rowDrivetrain(F, r) === "rwd", r => rowDrivetrain(F, r) === "xdrive",
    r => /ALPHAX/.test(r.car), r => F.classifyRun(r) === "big", r => F.classifyRun(r) === "stock", () => true,
  ];
  for (const keep of filters) {
    // Offsets come from the whole board; a filter only chooses what is shown.
    const shown = rankBoard(board.filter(keep), judge);
    assert.deepEqual(shown.held.map(j => j.row.driver).sort(), [...heldAll].filter(d => keep(board.find(r => r.driver === d))).sort());
  }
  // Rank half (P1-20, MP-3 → A): rank the whole board once, then filter; every
  // shown row keeps its whole-board rank, and the held set is the same.
  const rankOf = new Map(all.ranked.map(j => [j.row.driver, j.rank]));
  for (const keep of filters) {
    const f = filterBoard(all, keep);
    for (const j of f.ranked) assert.equal(j.rank, rankOf.get(j.row.driver), j.row.driver);
    assert.deepEqual(f.held.map(j => j.row.driver).sort(), [...heldAll].filter(d => keep(board.find(r => r.driver === d))).sort());
  }
  const rwdRanks = filterBoard(all, filters[0]).ranked.map(j => j.rank);
  assert.notDeepEqual(rwdRanks, rwdRanks.map((_, i) => i + 1), `gaps visible: ${rwdRanks}`);
});

test("A6: two fast fake RWD rows can't move the RWD offset; a held RWD run stays held", () => {
  const heldRun = run(0.20 - 0.70, 140, "alpha_rwd");
  assert.equal(judgeRunFor(heldRun, ctx(ROWS)).held, true);
  const poisoned = [...ROWS, fixtureRow("p1", "G80 ALPHA", 150, -1.5), fixtureRow("p2", "G80 ALPHA", 152, -1.6)];
  const o = boardOffsetsFor(F, poisoned);
  assert.ok(!o.groups.rwd.used || o.groups.rwd.offset === OFF.groups.rwd.offset, "unchanged, or guarded to pooled");
  assert.equal(o.groups.rwd.offset, OFF.groups.rwd.offset, "the fakes were held under pooled, so they never fed the group");
  assert.equal(judgeRunFor(heldRun, ctx(poisoned)).held, true);
});

test("A6 guard: a group more than 0.6 s from pooled falls back to pooled and flags the board", () => {
  const far = [...xdRows, ...[0.40, 0.42, 0.45, 0.41].map((d, i) => fixtureRow(`f${i}`, "G80 ALPHA", 128 + 3 * i, d))];
  const o = boardOffsetsFor(F, far);
  assert.equal(o.groups.rwd.used, false);
  assert.equal(o.groups.rwd.reason, "guard");
  assert.deepEqual(o.flagged, ["rwd"]);
  assert.equal(offsetFor(o, "rwd"), o.pooled.offset);
});

test("A7: an unknown drivetrain (swap, unmapped car, no snapshot) uses the pooled offset", () => {
  assert.equal(rowDrivetrain(F, { car: "G80 SWAPPED" }), null);
  assert.equal(rowDrivetrain(F, { car: "G80 BRAVO" }), null, "a model with no drivetrain on a mixed board");
  assert.equal(runDrivetrain(F, run(0, 140)), null, "no car_snapshot: never guessed from the saved car");
  assert.equal(runDrivetrain(F, run(0, 140, "bravo")), null);
  assert.equal(offsetFor(OFF, null), POOLED);
  const r = run(0.3, 140);
  assert.deepEqual(judgeRunFor(r, ctx(ROWS)), judgeRunFor(r, ctx(ROWS, { offset: POOLED })));
});

test("A8: a fixture run next to 4.0T rows is judged on the fixture's curve and offset only", () => {
  const mixed = [...A.board.rows, ...ROWS];
  const r = run(0.1, 140, "alpha_x");
  const v = judgeRunFor(r, ctx(mixed, { modelId: "alpha_x" }));
  const expected = +(fTime(140) + OFF.groups.xdrive.offset).toFixed(2);
  assert.equal(v.expected, expected);
  const aCurve = curveFor(A.trapTable).timeForTrap;
  const aPooled = trapOffset(A.board.rows, aCurve).offset;
  assert.notEqual(v.expected, +(aCurve(140) + aPooled).toFixed(2));
  // And the time model reads the fixture's calibration, never the 4.0T's.
  assert.notEqual(timeModelFor(F).CALIBRATION.C, timeModelFor(A).CALIBRATION.C);
});

test("A9: a RWD C appears at 5 ET + trap rows, not 4, feeds ET only, and never moves held or rank", () => {
  const withEt = (n) => [...xdRows.map(r => ({ ...r, et: "11.2" })),
    ...Array.from({ length: n }, (_, i) => fixtureRow(`e${i}`, "G80 ALPHA", 130 + 2 * i, 0.2, { et: (1300 / (130 + 2 * i)).toFixed(3) }))];
  assert.equal(cByDrivetrain(withEt(4), F)?.rwd, undefined, "4 rows: board C");
  const c5 = cByDrivetrain(withEt(5), F);
  assert.ok(c5.rwd && c5.rwd.n === 5 && Math.abs(c5.rwd.C - 1300) < 0.5, "5 rows: RWD C");
  assert.equal(fitCalibration(withEt(5), F.models, F).byDrivetrain.rwd.n, 5);
  assert.equal(cByDrivetrain(withEt(5), A), null, "a single-drivetrain board never gets one");

  const board = withEt(5);
  const offs = boardOffsetsFor(F, board);
  const judge = r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: offsetFor(offs, rowDrivetrain(F, r)), timeForTrap: fTime });
  const before = rankBoard(board, judge);
  const tmBoard = timeModelFor(F);
  const tmRwdC = timeModelFor({ ...F, calibration: { ...F.calibration, byDrivetrain: c5 } });
  const after = rankBoard(board, judge);
  assert.deepEqual(after, before, "held set and ranks don't read C");
  // The ET estimate does: same p50, a different C.
  const args = { modelId: "alpha_rwd", crankTotal: 560, offset: offsetFor(offs, "rwd"), board };
  const a = tmBoard.likelyTimes(args), b = tmRwdC.likelyTimes(args);
  assert.equal(a.p50, b.p50);
  assert.ok(a.trap != null, "the fixture board has trap rows near this time, so ET is estimated");
  assert.ok(Math.abs(b.et - c5.rwd.C / b.trap) < 1e-9, "RWD C");
  assert.ok(Math.abs(a.et - F.calibration.C / a.trap) < 1e-9, "board C");
});

test("A10: the 4.0T's offset, held set, board order, estimates and verdicts are what d35411e computed", () => {
  const { timeForTrap } = curveFor(A.trapTable);
  const offs = boardOffsetsFor(A, A.board.rows);
  assert.deepEqual(offs.pooled, { offset: -0.322, sample: 8 });
  assert.deepEqual(offs.groups, {}, "single drivetrain: never split");
  const judge = r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: offsetFor(offs, rowDrivetrain(A, r)), timeForTrap });
  const B = rankBoard(A.board.rows, judge);
  assert.deepEqual(B.held.map(j => j.row.driver), ["Skip Hickey"]);
  const order = B.all.map(j => [j.row.driver, j.rank, j.held, !!j.unchecked, !!j.noTime, j.verdict.expected ?? null, j.verdict.delta ?? null]);
  assert.equal(hash(order), "303def2fcea055fb");

  // The same 480-point grid of estimates and run verdicts, hashed on d35411e.
  const tm = timeModelFor(A), cat = catalogFor(A);
  const maps = [{}, { ecu_s2: "apr_s2", downpipe: "arm_dp" }, { turbo_upgrade: "ts1", ecu_custom: "ds1_srm", flex_fuel: "cobb_flex" }];
  const out = [];
  for (const m of A.models) for (const map of maps) {
    out.push(["lt", m.id, tm.likelyTimes({ modelId: m.id, crankTotal: cat.buildCrankTotal(map, m.id, m.hp), offset: -0.322, board: A.board.rows })]);
    for (const t of [4, 6, 8, 10, 12]) for (const trap of [null, 120, 140])
      out.push(["j", m.id, t, trap, judgeRunFor({ type: "60-130", time: t, trap }, { platform: A, modelId: m.id, installedMap: map, board: A.board.rows })]);
  }
  assert.equal(out.length, 480);
  assert.equal(hash(out), "3378e7af9bf3939f");
});
