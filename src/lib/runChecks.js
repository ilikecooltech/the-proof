// ── UNCHECKED RUNS ARE CLAIMS (BUG-033, Darrell's ruling) ───────────────────
// A 60-130 run that judgeTime can't check (no trap, and no model time to judge
// it against, e.g. a 2.0T/3.0T with no sourced stock time) is a CLAIM, whatever
// evidence is attached. It shows ▲ CLAIM, never ✓/proven/verified, it is never
// the best run on Garage, Profile, the share card or a public page, and it is
// never placed or ranked. It isn't held either: nothing judged it.
// judgeTime's thresholds are untouched; this only reads `checked`.
//
// Scope: a user's own 60-130 runs and the community builds' runs. Sheet board
// rows are judged by the board itself and are unchanged here (BUG-007 is P0-04).
// Other run types (1/4 mile, 0-60) aren't something judgeTime checks, so this
// doesn't apply to them.

import { MODELS, timeForTrap } from "./boardData.js";
import { buildCrankTotal } from "./catalog.js";
import { trapOffset, judgeTime } from "./integrity.js";
import { likelyTimes } from "./timeModel.js";

/** The same judgeTime call the Garage makes for this car and build. */
export function judgeRunFor(run, { modelId, installedMap = {}, board = [], offset } = {}) {
  const model = MODELS.find(m => m.id === modelId);
  const off = offset ?? trapOffset(board, timeForTrap).offset;
  const p = model ? likelyTimes({ modelId, crankTotal: buildCrankTotal(installedMap, modelId, model.hp), offset: off, board }) : null;
  return judgeTime({
    t60130: run?.time,
    mph: run?.type === "60-130" ? (run.trap ?? null) : null,
    modelTime: p && !p.none ? p.p50 : null,
    offset: off, timeForTrap,
  });
}

const is60130Time = run => !!run && run.type === "60-130" && run.time != null && run.time !== "";

/** True for a 60-130 time that nothing could check. */
export function isUncheckedRun(run, ctx) {
  return is60130Time(run) && !judgeRunFor(run, ctx).checked;
}

// ── WHAT SAVING THIS RUN WOULD DO (pre-save line, BUG-036) ─────────────────
// One string; Theo owns the final copy.
export const UNCHECKED_CONSEQUENCE = {
  tone: "warn", label: "▲ SAVES AS A CLAIM",
  text: "We can't check this time for this car yet, so it won't be placed.",
};

/**
 * The plausibility part of the pre-save line for a 60-130 time: held, or
 * unchecked (a claim, never placed), or null when the run checks out and the
 * caller goes on to the evidence and placement lines.
 */
export function presaveVerdictConsequence(verdict, heldText) {
  if (!verdict) return null;
  if (verdict.held) return { tone: "warn", label: "▲ WILL BE HELD", text: heldText };
  if (!verdict.checked) return UNCHECKED_CONSEQUENCE;
  return null;
}

/** The best 60-130 that can count as a best run: checked (held or not, as before). */
export function bestCountableRun(runs, ctx) {
  return (runs || [])
    .filter(r => is60130Time(r) && !isUncheckedRun(r, ctx))
    .sort((a, b) => parseFloat(a.time) - parseFloat(b.time))[0] || null;
}
