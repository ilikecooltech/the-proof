#!/usr/bin/env node
// ── npm run calibrate [-- --platform <id>] [path/to/leaderboard.json] [--out path]
// Fits one platform's 60–130 time model (specs/whp-and-likely-times-model.md
// §2) and writes src/platforms/<id>/timeModel.calibration.json. No
// dependencies. --platform defaults to the app's current platform.
//
// Input: that platform's board compiled into the app (its registry entry), or
// a JSON export of the Supabase `leaderboard` table (an array of rows; only
// `driver`, `car`, `t60130`, `et`, `mph` and `platform` are read, and only the
// platform's own rows are fitted, L-13). Nothing here talks to Supabase.
//
// Gate: n < 5, or b outside [0.75, 1.25] → exit 1 and leave the JSON alone.

import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { getPlatform, CURRENT_PLATFORM_ID } from "../src/platforms/index.js";
import { fitCalibration, errorAtExponent, GATE } from "../src/lib/calibration.js";
import { lossModel } from "../src/lib/units.js";
import { rowsForPlatform } from "../src/lib/boardRows.js";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
let platformId = CURRENT_PLATFORM_ID;
let outPath = null;
let inPath = null;
for (let i = 0; i < args.length; i++) {
  if (args[i] === "--out") outPath = resolve(args[++i]);
  else if (args[i] === "--platform") platformId = args[++i];
  else inPath = resolve(args[i]);
}
const platform = getPlatform(platformId);
outPath ??= resolve(here, `../src/platforms/${platform.id}/timeModel.calibration.json`);

let board = platform.board.rows, source = `${platform.id} registry board`;
if (inPath) {
  const raw = JSON.parse(readFileSync(inPath, "utf8"));
  board = rowsForPlatform(Array.isArray(raw) ? raw : raw.rows || raw.data || [], platform);
  source = inPath;
}

const fit = fitCalibration(board, platform.models, platform);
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
for (const { id: dt } of platform.drivetrains) {
  const { LOSS_LABEL, toWhp } = lossModel(platform.loss[dt]);
  const ref = platform.loss[dt].reference;
  console.log(`loss   ${dt} ${LOSS_LABEL}` + (ref ? `: ${ref.label} ${ref.crank} crank → ${toWhp(ref.crank)} whp (reference ${ref.whp})` : ": no crank/wheel reference pair yet"));
}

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
// D-3: a drivetrain's own C, only on a mixed board with ≥ 5 ET + trap rows.
if (fit.byDrivetrain) {
  out.byDrivetrain = Object.fromEntries(Object.entries(fit.byDrivetrain)
    .map(([dt, c]) => [dt, { C: +c.C.toFixed(1), sigmaC: r4(c.sigmaC), n: c.n }]));
}
writeFileSync(outPath, JSON.stringify(out, null, 2) + "\n");
console.log(`\nWrote ${outPath}`);
