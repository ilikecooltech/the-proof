// ── TIME-MODEL CALIBRATION (specs/whp-and-likely-times-model.md §2) ─────────
// Pure: no React, no Vite, no I/O. scripts/calibrate-times.mjs runs this over
// the board and writes the result to timeModel.calibration.json; the tests run
// it over fixtures. The app never fits anything at runtime, it reads the JSON.
//
// The board carries no dyno numbers. The only measured power proxy is trap
// speed, so the fit uses Hale's cube law: whp / whp0 = (trap / trap0)^3. Weight
// and the drivetrain-loss model both cancel out of that ratio, which is why
// the fitted exponent does not depend on units.js.
//
//   trap0 = C / et0           et0 = the model's stock ET (MODELS)
//   C     = mean(ET × trap)   over every board row that has both
//   X     = 3·ln(trap0/trap)  Y = ln(t / t0)
//   b     = ΣXY / ΣX²         least squares through the origin
//   σ     = RMS(Y − bX)       log residual, drives the likely range

// The gate. Constant power with no drag gives b = 1; a fit far from that is a
// data problem, not physics, and must not ship.
export const GATE = { minRows: 5, bMin: 0.75, bMax: 1.25 };

import { modelIdForCar, rowDrivetrain } from "./boardRows.js";

export { modelIdForCar };

const num = v => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};

/** C = mean(ET × trap) over every row carrying both, and its relative σ. */
export function etTrapConstant(board) {
  const prods = (board || [])
    .map(r => [num(r.et), num(r.mph)])
    .filter(([et, mph]) => et !== null && mph !== null)
    .map(([et, mph]) => et * mph);
  if (!prods.length) return { C: null, sigmaC: null, n: 0 };
  const C = prods.reduce((a, b) => a + b, 0) / prods.length;
  const sd = Math.sqrt(prods.reduce((a, p) => a + (p - C) ** 2, 0) / prods.length);
  return { C, sigmaC: sd / C, n: prods.length };
}

/**
 * Fit b and σ. Returns the fit plus a per-row residual table; `ok` is false
 * (with `reason`) when the gate fails.
 */
export function fitCalibration(board, models, platform) {
  if (!platform) throw new Error("fitCalibration needs the platform (car tokens, drivetrains)");
  const byId = new Map(models.map(m => [m.id, m]));
  const { C, sigmaC, n: nC } = etTrapConstant(board);
  const rows = [];
  (board || []).forEach(r => {
    const t = num(r.t60130), mph = num(r.mph);
    const id = modelIdForCar(r.car, platform);
    const m = id && byId.get(id);
    // A model with no sourced anchor (t60130 null, P1-11 S2) can't calibrate.
    if (t === null || mph === null || !m || !C || num(m.t60130) === null || num(m.et) === null) return;
    const trap0 = C / m.et;
    rows.push({
      driver: r.driver ?? "", car: r.car, modelId: id, t60130: t, mph,
      t0: m.t60130, trap0,
      X: 3 * Math.log(trap0 / mph),
      Y: Math.log(t / m.t60130),
    });
  });
  // Stable order so the hash and the printed table never depend on input order.
  rows.sort((a, b) => a.t60130 - b.t60130 || a.mph - b.mph || String(a.driver).localeCompare(String(b.driver)));

  const sxy = rows.reduce((a, r) => a + r.X * r.Y, 0);
  const sxx = rows.reduce((a, r) => a + r.X * r.X, 0);
  const b = sxx > 0 ? sxy / sxx : NaN;
  rows.forEach(r => {
    r.resid = r.Y - b * r.X;
    r.pred = r.t0 * Math.exp(b * r.X);
    r.err = r.t60130 - r.pred;
  });
  // One parameter is fitted, so the residual σ uses n − 1 degrees of freedom
  // (the standard error of the regression). With n = 6 that is √(6/5) ≈ 10%
  // wider than the plain /n RMS: the honest choice on a small sample, and the
  // one that reproduces the spec's hand-fit σ of 0.070.
  const sigma = rows.length > 1 ? Math.sqrt(rows.reduce((a, r) => a + r.resid ** 2, 0) / (rows.length - 1)) : NaN;
  const sigmaRms = rows.length ? Math.sqrt(rows.reduce((a, r) => a + r.resid ** 2, 0) / rows.length) : NaN;
  const rmsS = rows.length ? Math.sqrt(rows.reduce((a, r) => a + r.err ** 2, 0) / rows.length) : NaN;
  const bias = rows.length ? rows.reduce((a, r) => a + r.err, 0) / rows.length : NaN;

  let ok = true, reason = "";
  if (rows.length < GATE.minRows) { ok = false; reason = `n = ${rows.length} < ${GATE.minRows}`; }
  else if (!(b >= GATE.bMin && b <= GATE.bMax)) { ok = false; reason = `b = ${b.toFixed(3)} outside [${GATE.bMin}, ${GATE.bMax}]`; }

  return { ok, reason, b, sigma, sigmaRms, C, sigmaC, nC, n: rows.length, rmsS, bias, rows,
    byDrivetrain: cByDrivetrain(board, platform) };
}

// D-3: a drivetrain's own C, only on a board that mixes drivetrains and only
// when that drivetrain has at least this many ET + trap rows. It feeds the ET
// estimate alone, never rank or the held check. A single-drivetrain board
// (the 4.0T) never gets one, so its JSON and its estimates don't change.
export const MIN_DRIVETRAIN_C_ROWS = 5;

/** `{ [drivetrain]: { C, sigmaC, n } }` for drivetrains at ≥ 5 rows, or null. */
export function cByDrivetrain(board, platform) {
  if (!platform || platform.drivetrains.length < 2) return null;
  const out = {};
  for (const { id: dt } of platform.drivetrains) {
    const rows = (board || []).filter(r => rowDrivetrain(platform, r) === dt);
    const c = etTrapConstant(rows);
    if (c.n >= MIN_DRIVETRAIN_C_ROWS) out[dt] = c;
  }
  return Object.keys(out).length ? out : null;
}

/** Error of an arbitrary exponent on the same rows (the "today" comparison). */
export function errorAtExponent(rows, b) {
  const errs = rows.map(r => r.t60130 - r.t0 * Math.exp(b * r.X));
  const rms = Math.sqrt(errs.reduce((a, e) => a + e * e, 0) / (errs.length || 1));
  const bias = errs.reduce((a, e) => a + e, 0) / (errs.length || 1);
  return { rms, bias };
}
