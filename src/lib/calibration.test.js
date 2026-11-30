// node --test — no test framework dependency (P1-10 build note 4).
import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const { models: MODELS, board: { rows: LEADERBOARD } } = P;
import { fitCalibration, modelIdForCar, etTrapConstant } from "./calibration.js";

const here = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(here, "../../scripts/calibrate-times.mjs");
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
const tmp = () => mkdtempSync(join(tmpdir(), "calib-"));

test("car strings map to 4.0T models only", () => {
  assert.equal(modelIdForCar("C7.5 RS7P", P), "rs7");
  assert.equal(modelIdForCar("D4.5 A8L", P), "a8");
  assert.equal(modelIdForCar("D4 S8", P), "s8");
  assert.equal(modelIdForCar("C7.5 RS6", P), "rs6");
  assert.equal(modelIdForCar("B8.5 S5", P), null);
  assert.equal(modelIdForCar("B8.5 A5", P), null);
  assert.equal(modelIdForCar(null, P), null);
});

test("current board, owner-Dragy anchors (P1-11 S1): b ≈ 1.01, σ ≈ 0.10", () => {
  const f = fitCalibration(LEADERBOARD, MODELS, P);
  assert.equal(f.ok, true);
  assert.equal(f.n, 6);
  assert.ok(Math.abs(f.b - 1.01) <= 0.05, `b ${f.b}`);
  assert.ok(Math.abs(f.sigma - 0.10) <= 0.01, `σ ${f.sigma}`);
  assert.ok(Math.abs(f.C - 1401) <= 5, `C ${f.C}`);
  assert.equal(etTrapConstant(LEADERBOARD).n, 12);
});

test("a missing 60-130 is not a zero", () => {
  const f = fitCalibration(LEADERBOARD.map(r => ({ ...r, t60130: r.t60130 ?? null })), MODELS, P);
  assert.ok(f.rows.every(r => r.t60130 > 0));
});

test("npm run calibrate is byte-identical apart from fittedAt", () => {
  const d = tmp();
  const a = join(d, "a.json"), b = join(d, "b.json");
  assert.equal(run("--out", a).status, 0);
  assert.equal(run("--out", b).status, 0);
  const strip = p => { const j = JSON.parse(readFileSync(p, "utf8")); delete j.fittedAt; return JSON.stringify(j); };
  assert.equal(strip(a), strip(b));
});

test("the committed calibration matches the current board", () => {
  const d = tmp(), out = join(d, "c.json");
  assert.equal(run("--out", out).status, 0);
  const fresh = JSON.parse(readFileSync(out, "utf8"));
  const committed = JSON.parse(readFileSync(join(here, "../platforms/audi-40t/timeModel.calibration.json"), "utf8"));
  assert.equal(committed.dataHash, fresh.dataHash, "board changed: run npm run calibrate");
  assert.equal(committed.b, fresh.b);
  assert.equal(committed.sigma, fresh.sigma);
});

function gateFails(rows) {
  const d = tmp();
  const input = join(d, "board.json"), out = join(d, "out.json");
  writeFileSync(input, JSON.stringify(rows));
  const sentinel = '{"untouched":true}\n';
  writeFileSync(out, sentinel);
  const r = run(input, "--out", out);
  assert.notEqual(r.status, 0, "gate should fail");
  assert.equal(readFileSync(out, "utf8"), sentinel, "JSON must be left unchanged");
}

const fitRows = LEADERBOARD.filter(r => r.t60130 && r.mph && modelIdForCar(r.car, P));

test("gate: n = 4 exits non-zero and leaves the JSON alone", () => {
  const etOnly = LEADERBOARD.filter(r => !(r.t60130 && r.mph && modelIdForCar(r.car, P)));
  gateFails([...fitRows.slice(0, 4), ...etOnly]);
});

test("gate: b outside [0.75, 1.25] exits non-zero and leaves the JSON alone", () => {
  // Same traps, but every time's distance from stock squared in log terms → b ≈ 1.8.
  const byId = new Map(MODELS.map(m => [m.id, m]));
  const warped = LEADERBOARD.map(r => {
    const m = byId.get(modelIdForCar(r.car, P));
    if (!(r.t60130 && r.mph && m)) return r;
    return { ...r, t60130: +(m.t60130 * Math.pow(r.t60130 / m.t60130, 2)).toFixed(2) };
  });
  const f = fitCalibration(warped, MODELS, P);
  assert.ok(f.b > 1.25, `fixture b ${f.b}`);
  gateFails(warped);
});
