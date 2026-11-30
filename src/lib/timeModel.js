// ── THE TIME MODEL (P1-10, specs/whp-and-likely-times-model.md §2–3) ────────
// The ONLY place the app turns power into a time. Garage, Profile, the part
// card and the plausibility check all read from here; nothing else may hold a
// power→time formula. (There used to be three, and they disagreed.)
//
//   p50   = t0 × (whp0 / whp)^b      anchored on the model's OWN stock
//                                    (whp0, t0), so stock times never move
//   range = p50 × exp(∓0.674·σ·k)    P25–P75; k = 1 where the board has real
//                                    runs near this time, 1.5 where it
//                                    doesn't ("Few real runs at this power yet")
//   trap  = trapForTime(p50 − offset)   integrity's own curve and offset, so a
//   ET    = C / trap                    shown (time, trap) pair can never be
//                                       held by the band that judges the board
//
// b, σ and C come from each platform's timeModel.calibration.json, written by
// `npm run calibrate -- --platform <id>`. Never edit the JSON by hand.
//
// Nothing here reads a platform at import (L-13): `timeModelFor(platform)`
// binds the model table, trap curve, loss entries, catalog and calibration of
// ONE platform, so a board's estimates can never use another board's numbers.

import { curveFor } from "./trapCurve.js";
import { lossModel, lossFor, drivetrainOfModel } from "./units.js";
import { catalogFor } from "./catalog.js";

const validCalibration = c =>
  c && [c.b, c.sigma, c.C].every(v => typeof v === "number" && Number.isFinite(v) && v > 0);

let warned = false;
/**
 * A platform's fit, or its compiled-in fallback (spec edge case 5: the
 * committed JSON values, used only if the JSON is unusable, and said once in
 * the console rather than silently). A new platform runs on its stated
 * fallback until `npm run calibrate` passes its gate.
 */
export function resolveCalibration(c, fallback) {
  if (validCalibration(c)) return c;
  if (!warned) {
    warned = true;
    console.warn("timeModel: calibration JSON missing or invalid, using the compiled-in fallback", fallback);
  }
  return fallback;
}

// z for the 25th/75th percentile of a normal distribution.
const Z_QUARTILE = 0.674;
// "Near this time": a board run within this many seconds of the projection.
export const NEAR_S = 0.75;
// Fewer than this many board runs near the projection → wider range and the
// "few runs" copy; fewer trap-carrying runs → no ET/trap estimate.
export const MIN_NEARBY = 3;
export const WIDE_FACTOR = 1.5;

const num = v => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const boardTimes = board => (board || []).map(r => num(r.t60130)).filter(t => t !== null);
const boardTrapTimes = board => (board || [])
  .filter(r => num(r.mph) !== null).map(r => num(r.t60130)).filter(t => t !== null);


// A null anchor is "no sourced stock time", never 0 s (the 7235f17 class:
// Number(null) is 0, and 0 is a finite, impossibly fast time).
export const hasAnchor = model => typeof model?.t60130 === "number" && model.t60130 > 0;

/**
 * The time model for one platform.
 * @returns {{ CALIBRATION, FALLBACK_CALIBRATION, boardModels, resolveCalibration,
 *   p50AtWhp, specRangeAtWhp, likelyTimesAtWhp, likelyTimes, partGain, swapGain }}
 */
export function timeModelFor(platform) {
  const MODELS = platform.models;
  const TRAP_TABLE = platform.trapTable;
  const { trapForTime } = curveFor(TRAP_TABLE);
  const { buildCrankTotal } = catalogFor(platform);
  const FALLBACK_CALIBRATION = platform.calibrationFallback;
  const CALIBRATION = resolveCalibration(platform.calibration, FALLBACK_CALIBRATION);
  // The board runs are this platform's boardModels. For anything else the board says nothing about
  // the spread, so the range is always the wide one and ET/trap is never shown.
  const FOUR_LITRE = new Set(platform.boardModels);

  // Wheel hp uses the model's OWN drivetrain loss (design §6.4); null when the
  // drivetrain can't be told, and then there is no estimate rather than a guess.
  const whpFor = model => {
    const loss = lossFor(platform, model.id);
    return loss ? lossModel(loss).toWhp : null;
  };
  // C feeds the ET estimate only (D-3): a drivetrain's own C when the fit
  // carries one (≥ 5 ET + trap rows on a mixed board), else the board's C.
  const cFor = (model, cal) => cal.byDrivetrain?.[drivetrainOfModel(platform, model.id)]?.C ?? cal.C;

  /** p50 only, from wheel hp. */


  function p50AtWhp(model, whp, cal = CALIBRATION) {
    if (!hasAnchor(model)) return null;
    const toWhp = whpFor(model);
    if (!toWhp) return null;
    const whp0 = toWhp(model.hp);
    if (!(whp > 0) || !(whp0 > 0)) return null;
    return model.t60130 * Math.pow(whp0 / whp, cal.b);
  }

  // The spec's range at exactly this whp: the hard count, the hard switch.
  function pointwise(model, whp, times, cal) {
    const p50 = p50AtWhp(model, whp, cal);
    if (p50 === null) return null;
    const nearby = times.filter(t => Math.abs(t - p50) <= NEAR_S).length;
    const wide = !FOUR_LITRE.has(model.id) || nearby < MIN_NEARBY;
    const half = Z_QUARTILE * cal.sigma * (wide ? WIDE_FACTOR : 1);
    return { p50, nearby, wide, lo: p50 * Math.exp(-half), hi: p50 * Math.exp(half) };
  }

  // ── WHY THE SHOWN RANGE IS A HULL ──────────────────────────────────────────
  // The spec's widening is a switch: fewer than 3 runs within ±0.75 s → ×1.5 σ.
  // Applied pointwise, the lower bound jumps UP by ~2.4% the moment a build
  // crosses into well-covered territory, so adding 1 whp would make the
  // "quickest likely" time slower, which breaks the spec's own monotonic
  // criterion. So the shown P25 is the lowest pointwise P25 over the few whp
  // just below this one, and P75 the highest over the few just above: the
  // smallest range that contains the spec's range AND never moves the wrong way
  // as power rises. Away from a switch point it IS the spec's range; near one
  // it is up to ~2.4% wider on one side, never narrower. The `wide` flag and
  // its copy use the spec's hard count at this whp, unchanged.
  // Ruling R2 bounds this, and the tests hold it to them: never narrower than
  // the pointwise range; at most 2.5% wider, on one side only, and only within
  // 3% whp of a switch point; monotonic in the displayed (rounded) values too.

  /** The spec's pointwise range at this whp, before the hull. For the R2 tests. */
  function specRangeAtWhp({ model, whp, board = [], calibration = CALIBRATION }) {
    return pointwise(model, whp, boardTimes(board), calibration);
  }

  function hull(model, whp, times, cal) {
    const here = pointwise(model, whp, times, cal);
    if (!here) return null;
    // Beyond this window the pointwise bound can't win: p50 has already moved
    // further than the largest possible jump in half-width.
    const jump = Z_QUARTILE * cal.sigma * (WIDE_FACTOR - 1);
    const span = Math.ceil(whp * (Math.exp(jump / cal.b) - 1)) + 1;
    let lo = here.lo, hi = here.hi;
    for (let i = 1; i <= span; i++) {
      const below = whp - i > 0 ? pointwise(model, whp - i, times, cal) : null;
      if (below && below.lo < lo) lo = below.lo;
      const above = pointwise(model, whp + i, times, cal);
      if (above && above.hi > hi) hi = above.hi;
    }
    return { ...here, lo, hi };
  }

  /**
   * Likely times for one model at one wheel-hp figure.
   * @returns {{p25,p50,p75,wide,nearby,et,trap,whp,whp0}|null}
   */
  function likelyTimesAtWhp({ model, whp, offset = 0, board = [], calibration = CALIBRATION }) {
    if (!model) return null;
    // No sourced stock time (P1-11 S2): whp only. No p50, no range, no ET.
    const toWhp = whpFor(model);
    if (!toWhp) return null;
    if (!hasAnchor(model)) return { none: true, whp, whp0: toWhp(model.hp) };
    const h = hull(model, whp, boardTimes(board), calibration);
    if (!h) return null;

    // ET and trap: only where real trap-carrying runs sit near this time, and
    // only inside the reference curve (it clamps at both ends, and a clamped
    // value is not an estimate).
    let et = null, trap = null;
    const trapNearby = boardTrapTimes(board).filter(t => Math.abs(t - h.p50) <= NEAR_S).length;
    const tq = h.p50 - offset;
    const fastest = TRAP_TABLE[TRAP_TABLE.length - 1].t60130, slowest = TRAP_TABLE[0].t60130;
    if (FOUR_LITRE.has(model.id) && trapNearby >= MIN_NEARBY && tq > fastest && tq < slowest) {
      trap = trapForTime(tq);
      et = cFor(model, calibration) / trap;
    }
    return { p25: h.lo, p50: h.p50, p75: h.hi, wide: h.wide, nearby: h.nearby, et, trap, whp, whp0: toWhp(model.hp) };
  }

  /**
   * The app's entry point. crankTotal is the build's normalised crank total;
   * it is floored at the model's own stock, because no part list makes a car
   * slower than the factory did.
   */
  function likelyTimes({ modelId, crankTotal, offset = 0, board = [], calibration = CALIBRATION }) {
    const model = MODELS.find(m => m.id === modelId);
    if (!model) return null;
    const crank = Math.max(model.hp, Number(crankTotal) || 0);
    const toWhp = whpFor(model);
    if (!toWhp) return null;
    return likelyTimesAtWhp({ model, whp: toWhp(crank), offset, board, calibration });
  }

  /**
   * What one part takes off this build, for the part card (spec §2, ruling R4):
   * p50(build without anything in that slot) − p50(build with this variant).
   * The "before" side empties the slot, so a fitted part shows what it is doing
   * (not 0.0), and a part that would REPLACE another in its slot shows what it
   * does on its own rather than a negative swap. By R6a, filling an empty slot
   * never raises p50, so this is never negative; it is clamped at 0 anyway.
   */
  function partGain({ modelId, map = {}, slotId, variantId, offset = 0, board = [], calibration = CALIBRATION }) {
    const model = MODELS.find(m => m.id === modelId);
    if (!model) return null;
    const before = { ...map };
    delete before[slotId];
    const at = m => likelyTimes({ modelId, crankTotal: buildCrankTotal(m, modelId, model.hp), offset, board, calibration });
    const a = at(before), b = at({ ...before, [slotId]: variantId });
    if (!a || !b) return null;
    if (a.none || b.none) return { none: true };
    return {
      t60130: Math.max(0, a.p50 - b.p50),
      // Hidden when either end has no ET estimate (spec §2 Output).
      et: a.et != null && b.et != null ? Math.max(0, a.et - b.et) : null,
    };
  }

  /**
   * A swap card (ruling R10): the slot already holds ANOTHER variant, so the
   * card says what swapping does: p50(current) − p50(current with this variant
   * replacing the fitted one). Signed: positive is quicker, negative slower.
   * The fitted part's own card and empty-slot cards keep partGain (R4).
   * Returns null when the slot is empty or holds this same variant.
   */
  function swapGain({ modelId, map = {}, slotId, variantId, offset = 0, board = [], calibration = CALIBRATION }) {
    const fitted = map[slotId];
    if (!fitted || fitted === variantId) return null;
    const model = MODELS.find(m => m.id === modelId);
    if (!model) return null;
    const at = m => likelyTimes({ modelId, crankTotal: buildCrankTotal(m, modelId, model.hp), offset, board, calibration });
    const a = at(map), b = at({ ...map, [slotId]: variantId });
    if (!a || !b) return null;
    if (a.none || b.none) return { none: true, fitted };
    return {
      fitted,
      t60130: a.p50 - b.p50,
      et: a.et != null && b.et != null ? a.et - b.et : null,
    };
  }

  return {
    CALIBRATION, FALLBACK_CALIBRATION, boardModels: FOUR_LITRE,
    resolveCalibration: c => resolveCalibration(c, FALLBACK_CALIBRATION),
    p50AtWhp, specRangeAtWhp, likelyTimesAtWhp, likelyTimes, partGain, swapGain,
  };
}

/** "0.4s quicker than your X" / "0.4s slower than your X" / "about the same as your X". */
export function swapText(d, fittedName) {
  if (!Number.isFinite(d) || Math.abs(d) < 0.05) return `about the same as your ${fittedName}`;
  return `${Math.abs(d).toFixed(1)}s ${d > 0 ? "quicker" : "slower"} than your ${fittedName}`;
}

// ── DISPLAY ─────────────────────────────────────────────────────────────────
/** A part card's gain: 0.1 s, never negative, "under 0.1s" below 0.05 s. */
export function gainText(d) {
  return Number.isFinite(d) && d >= 0.05 ? `${d.toFixed(1)}s quicker` : "under 0.1s";
}

// An estimate is a range at 0.1 s; a measured run is one number at 0.01 s.
// Two decimals on an estimate is what makes it read like a timeslip.
const tenth = x => Math.round(x * 10) / 10;
/** {lo, hi, text} at 0.1 s; never collapses to a single value. */
export function rangeText(t) {
  if (!t || t.none) return null;
  let lo = tenth(t.p25), hi = tenth(t.p75);
  if (lo === hi) { lo = tenth(lo - 0.1); hi = tenth(hi + 0.1); }
  return { lo: lo.toFixed(1), hi: hi.toFixed(1), text: `${lo.toFixed(1)}–${hi.toFixed(1)}` };
}

/**
 * Did a run land inside the range the user was SHOWN (ruling R3)? Measured
 * against the displayed, rounded bounds, endpoints included, so the metric
 * measures the number on screen rather than the raw P25/P75.
 */
export function inShownRange(t, actual) {
  const r = rangeText(t);
  const a = Number(actual);
  if (!r || !Number.isFinite(a)) return false;
  return a >= Number(r.lo) && a <= Number(r.hi);
}
