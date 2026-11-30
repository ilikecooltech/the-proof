// ── WHOSE ROW IS THIS, AND WHAT DRIVES IT (L-13, D-1, D-3) ───────────────────
// Pure helpers over a platform passed in; nothing here reads the registry.
//
//   rowsForPlatform  the rows that belong to one board. A row with no
//                    `platform` is a legacy row and belongs only to the
//                    platform marked `legacyRows: true` (D-1: the client reads
//                    a missing value as audi-40t).
//   modelIdForCar    a sheet row's `car` string → a model id, via the
//                    platform's `carTokens`.
//   rowDrivetrain    the drivetrain a BOARD ROW is judged with: from its
//                    `car_snapshot.model` when it has one, else from its sheet
//                    `car` string. Null (pooled) when neither names a model.
//   runDrivetrain    the drivetrain a USER RUN is judged with: from its
//                    `car_snapshot.model` ONLY (D-3). Never from a board filter
//                    or a run-form field, and never from the car as it is saved
//                    today, so re-saving the car never re-judges a run (A4).
import { drivetrainOfModel } from "./units.js";
import { boardOffsets } from "./integrity.js";
import { curveFor } from "./trapCurve.js";

export function rowsForPlatform(rows, platform) {
  return (rows || []).filter(r => (r?.platform != null ? r.platform === platform.id : platform.legacyRows === true));
}

// Board `car` strings are chassis-code + model ("C7.5 RS7P", "D4.5 A8L"). On
// the 4.0T only the 4.0T models map: an A6/A7 badge alone doesn't say 2.0T or
// 3.0T, and S5/A5 rows are engine swaps with no model entry.
export function modelIdForCar(car, platform) {
  if (typeof car !== "string") return null;
  const tokens = car.toUpperCase().split(/\s+/);
  for (const raw of tokens) {
    const t = raw.replace(/(L|P)$/, "");
    if (platform.carTokens?.[t]) return platform.carTokens[t];
  }
  return null;
}

const snapshotModel = x => (typeof x?.car_snapshot?.model === "string" ? x.car_snapshot.model : null);
const known = (platform, id) => !!id && platform.models.some(m => m.id === id);

export function rowDrivetrain(platform, row) {
  const id = snapshotModel(row) ?? modelIdForCar(row?.car, platform);
  return known(platform, id) ? drivetrainOfModel(platform, id) : null;
}

export function runDrivetrain(platform, run) {
  const id = snapshotModel(run);
  return known(platform, id) ? drivetrainOfModel(platform, id) : null;
}

/**
 * One board's held-check offsets (D-3): its own rows only (never another
 * platform's, A8), its own curve, each row's drivetrain from rowDrivetrain,
 * split by drivetrain only when the platform has more than one.
 */
export function boardOffsetsFor(platform, rows) {
  const own = rowsForPlatform(rows, platform);
  return boardOffsets(own, {
    timeForTrap: curveFor(platform.trapTable).timeForTrap,
    drivetrainOf: r => rowDrivetrain(platform, r),
    split: platform.drivetrains.length >= 2,
  });
}
