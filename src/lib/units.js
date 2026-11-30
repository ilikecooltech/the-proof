// ── POWER UNITS: ONE ASSUMPTION, STATED ONCE ────────────────────────────────
// The app SHOWS wheel horsepower. It THINKS in crank horsepower, because that
// is the unit the parts catalog, the OEM figures and the power model are all
// authored in — converting the model would mean re-deriving every one of them
// against numbers nobody published.
//
// So the rule is: crank is internal, whp is displayed, and the boundary is
// this file. Nothing else in the app may compute a wheel figure.
//
// Before this existed the conversion lived in three places that disagreed:
//   · calcWhp()                      crank * 0.85
//   · the product card               an inline Math.round(hp * 0.85)
//   · the tune-comparison module     a "15–18% drivetrain loss" range
// Three copies of one assumption is how an app called the-proof ends up
// showing two different answers for the same car.
//
// ── THE LOSS MODEL: 10% + 30 hp (P1-10, specs/whp-and-likely-times-model.md)
// Real drivetrain loss is a fixed parasitic part plus a proportional part, so
// wheel hp = crank × 0.90 − 30, on a Mustang AWD dyno basis (ZF8 + Torsen
// quattro). It reproduces the one independent reference pair, a stock RS7 at
// 560 crank measuring ~476 whp, at 474. The SRM1000 "992 whp ≈ 1,167 crank"
// pair does not validate it: that crank figure was back-derived from 992 with
// the old flat 15%, so it is circular. The 30 hp is a stated assumption until
// someone brings a real crank/wheel pair (spec U2).
//
// TCU tune, built transmission and dyno type do NOT move the loss in v1: a TCU
// tune changes shift logic and torque limits, not friction, and dyno type is a
// measuring convention, not a property of the car.
//
// TOTALS vs GAINS. The fixed 30 hp is paid once per car, never once per part.
// So a car's total goes through toWhp() and a part's gain goes through
// toWhpGain(). Feeding a gain to toWhp() would knock 30 hp off every part.
//
// The constants are the current platform's (src/platforms/audi-40t, loss.awd).
// One platform and one drivetrain today, so they stay module constants.
import { getPlatform } from "../platforms/index.js";
const LOSS = getPlatform().loss.awd;
export const LOSS_PCT = LOSS.pct;
export const LOSS_FIXED_HP = LOSS.fixedHp;

const KEEP = 1 - LOSS_PCT;

/** A car's TOTAL crank hp → wheel hp. The ONLY place a total is converted. */
export const toWhp = crankHp => {
  const n = Number(crankHp);
  return Number.isFinite(n) ? Math.round(n * KEEP - LOSS_FIXED_HP) : null;
};

/** A crank-hp GAIN (a part, a stage, a delta) → its wheel-hp gain. Proportional only. */
export const toWhpGain = crankDelta => {
  const n = Number(crankDelta);
  return Number.isFinite(n) ? Math.round(n * KEEP) : null;
};

/** Wheel hp → crank hp, for turning a displayed target back into model input. */
export const toCrank = whp => {
  const n = Number(whp);
  return Number.isFinite(n) ? Math.round((n + LOSS_FIXED_HP) / KEEP) : null;
};

/** "10% + 30 hp" — for stating the assumption wherever a converted number is shown. */
export const LOSS_LABEL = `${Math.round(LOSS_PCT * 100)}% + ${LOSS_FIXED_HP} hp`;

/**
 * A crank-hp ceiling restated in whp, keeping its name.
 * The community's ceilings (750 daily, 850 hybrid, 1040 big single) are crank
 * figures; a bar that mixes a whp fill with a crank tick is the exact unit
 * confusion this change exists to remove, so the ticks convert too. A ceiling
 * is a whole-car total, so it goes through toWhp().
 */
export const whpCeiling = c => ({ hp: toWhp(c.hp), label: c.label });

// Rounding is monotonic over a positive scale factor (and a constant offset),
// so converting a set of crank gains to whp can never reorder them — it can
// only tie two adjacent values. That is what lets the parts list keep sorting
// on the number it displays without the order and the figures disagreeing.
// Asserted in src/lib/timeModel.test.js rather than assumed here.
