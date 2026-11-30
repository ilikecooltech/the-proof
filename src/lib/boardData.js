// ── BOARD DATA ───────────────────────────────────────────────────────────────
// The board, the model table and the 60–130-vs-trap reference curve, as plain
// data with no React and no Vite in sight, so the calibration script and the
// unit tests can import exactly what the app ships (node scripts/…, node --test).
//
// The 4.0T's rows, models and trap curve now live in its platform entry
// (src/platforms/audi-40t/). This module re-exports them under their old names
// so every existing import keeps working, and keeps the curve lookups.
import { SHEET_SOURCE, LEADERBOARD } from "../platforms/audi-40t/board.js";
import { MODELS } from "../platforms/audi-40t/models.js";
import { TRAP_TABLE } from "../platforms/audi-40t/trapTable.js";

export { SHEET_SOURCE, LEADERBOARD, MODELS, TRAP_TABLE };

// Estimate 1/4-mile trap speed for ANY 60–130 time — including values that fall
// between table rows — via linear interpolation. Clamps to the table's covered
// range at both ends. Returns null for non-numeric input. This is the seam where
// the reference model can later be blended with observed data.
export function trapForTime(t60130) {
  const t = Number(t60130);
  if (!Number.isFinite(t)) return null;
  const rows = TRAP_TABLE;                  // descending t60130: rows[0] slowest, last fastest
  const slowest = rows[0];
  const fastest = rows[rows.length - 1];
  if (t >= slowest.t60130) return slowest.trap;   // clamp slow end
  if (t <= fastest.t60130) return fastest.trap;   // clamp fast end
  for (let i = 0; i < rows.length - 1; i++) {
    const hi = rows[i];        // larger time
    const lo = rows[i + 1];    // smaller time
    if (t <= hi.t60130 && t >= lo.t60130) {
      const span = hi.t60130 - lo.t60130;
      if (span === 0) return hi.trap;
      const frac = (hi.t60130 - t) / span;          // 0 at hi → 1 at lo
      return +(hi.trap + frac * (lo.trap - hi.trap)).toFixed(2);
    }
  }
  return null;
}

// The inverse: given a MEASURED trap speed, what 60–130 does the reference
// curve imply? This is the independent check the plausibility band runs on —
// both halves are measured quantities, neither is the power model's opinion.
// Same table, same interpolation, read the other way.
export function timeForTrap(trap) {
  const v = Number(trap);
  if (!Number.isFinite(v)) return null;
  const rows = TRAP_TABLE;                  // descending t60130 → ASCENDING trap
  if (v <= rows[0].trap) return rows[0].t60130;                      // clamp slow end
  const last = rows[rows.length - 1];
  if (v >= last.trap) return last.t60130;                            // clamp fast end
  for (let i = 0; i < rows.length - 1; i++) {
    const lo = rows[i], hi = rows[i + 1];   // lo.trap < hi.trap
    if (v >= lo.trap && v <= hi.trap) {
      const span = hi.trap - lo.trap;
      if (span === 0) return lo.t60130;
      const frac = (v - lo.trap) / span;
      return +(lo.t60130 + frac * (hi.t60130 - lo.t60130)).toFixed(3);
    }
  }
  return null;
}
