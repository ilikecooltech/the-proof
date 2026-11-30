#!/usr/bin/env node
// ── npm run calibrate [-- path/to/leaderboard.json] [--out path] ────────────
// Fits the 60–130 time model (specs/whp-and-likely-times-model.md §2) and
// writes src/lib/timeModel.calibration.json. No dependencies.
//
// Input: the board compiled into the app (src/lib/boardData.js), or a JSON
// export of the Supabase `leaderboard` table (an array of rows; only `driver`,
// `car`, `t60130`, `et` and `mph` are read). Nothing here talks to Supabase.
//
// Gate: n < 5, or b outside [0.75, 1.25] → exit 1 and leave the JSON alone.

import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { LEADERBOARD, MODELS } from "../src/lib/boardData.js";
import { fitCalibration, errorAtExponent, GATE } from "../src/lib/calibration.js";
import { toWhp, LOSS_LABEL } from "../src/lib/units.js";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let outPath = resolve(here, "../src/lib/timeModel.calibration.json");
let inPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") outPath = resolve(args[++i]);
  else inPath = resolve(args[i]);
}

let board = LEADERBOARD, source = "src/lib/boardData.js LEADERBOARD";
if (inPath) {
  const raw = JSON.parse(readFileSync(inPath, "utf8"));
  board = Array.isArray(raw) ? raw : raw.rows || raw.data || [];
  source = inPath;
}

const fit = fitCalibration(board, MODELS);
const r4 = x => +x.toFixed(4);
const f2 = x => x.toFixed(2).padStart(6);

console.log(`Source: ${source} (${board.length} rows)`);
console.log(`C = mean(ET × trap) = ${fit.C?.toFixed(1)}  σ ${(fit.sigmaC * 100).toFixed(1)}%  n ${fit.nC}`);
console.log("");
console.log("driver               model    t   trap  trap0   pred    err");
fit.rows.forEach(r => console.log(
  `${String(r.driver).padEnd(20).slice(0, 20)} ${r.modelId.padEnd(4)} ${f2(r.t60130)} ${r.mph.toFixed(1).padStart(6)} ${r.trap0.toFixed(1).padStart(6)} ${f2(r.pred)} ${f2(r.err)}`));
console.log("");
const today = errorAtExponent(fit.rows, 0.65);
console.log(`today  b 0.650  RMS ${today.rms.toFixed(3)} s  bias ${today.bias.toFixed(3)} s`);
console.log(`fitted b ${fit.b.toFixed(3)}  RMS ${fit.rmsS.toFixed(3)} s  bias ${fit.bias.toFixed(3)} s  log σ ${fit.sigma.toFixed(4)} (n−1; /n RMS ${fit.sigmaRms.toFixed(4)})  n ${fit.n}`);
// The loss model is NOT fitted: the board has no dyno figures, and the trap
// ratio cancels it. This line is the one independent reference check.
console.log(`loss   ${LOSS_LABEL}: stock RS7 560 crank → ${toWhp(560)} whp (reference 476)`);

if (!fit.ok) {
  console.error(`\nGATE FAILED: ${fit.reason} (needs n ≥ ${GATE.minRows}, b in [${GATE.bMin}, ${GATE.bMax}]). ${outPath} left unchanged.`);
  process.exit(1);
}

const rows = fit.rows.map(r => [r.driver, r.modelId, r.t60130, r.mph]);
const dataHash = createHash("sha256").update(JSON.stringify({ rows, C: r4(fit.C) })).digest("hex").slice(0, 16);
const out = {
  b: r4(fit.b), sigma: r4(fit.sigma), C: +fit.C.toFixed(1), sigmaC: r4(fit.sigmaC),
  n: fit.n, nC: fit.nC, rows, dataHash, fittedAt: new Date().toISOString(),
};
writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
console.log(`\nWrote ${outPath}`);
