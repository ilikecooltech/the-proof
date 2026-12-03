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
// Other run types (1/4 mile, 0-60, …) are never checked by judgeTime, so they
// are always claims too (Darrell, 2026-11-30): shown, labelled, never a best.

import { catalogFor } from "./catalog.js";
import { judgeTime, offsetFor } from "./integrity.js";
import { timeModelFor } from "./timeModel.js";
import { curveFor } from "./trapCurve.js";
import { boardOffsetsFor, runDrivetrain } from "./boardRows.js";

/**
 * The same judgeTime call the Garage makes for this car and build, on the
 * car's platform (`ctx.platform`, required: L-13, never a default board).
 * The offset is `ctx.offset` when the caller fixes one, else the run's own
 * drivetrain offset from `ctx.offsets` (D-3; the drivetrain comes from the
 * run's car_snapshot only), computed from `ctx.board` when not given.
 */
export function judgeRunFor(run, { platform, modelId, installedMap = {}, board = [], offset, offsets } = {}) {
  if (!platform) throw new Error("judgeRunFor needs ctx.platform");
  const { timeForTrap } = curveFor(platform.trapTable);
  const { likelyTimes } = timeModelFor(platform);
  const { buildCrankTotal } = catalogFor(platform);
  const model = platform.models.find(m => m.id === modelId);
  const off = typeof offset === "number" ? offset
    : offsetFor(offsets ?? boardOffsetsFor(platform, board), runDrivetrain(platform, run));
  const p = model ? likelyTimes({ modelId, crankTotal: buildCrankTotal(installedMap, modelId, model.hp), offset: off, board }) : null;
  return judgeTime({
    t60130: run?.time,
    mph: run?.type === "60-130" ? (run.trap ?? null) : null,
    modelTime: p && !p.none ? p.p50 : null,
    offset: off, timeForTrap,
  });
}

const is60130Time = run => !!run && run.type === "60-130" && run.time != null && run.time !== "";

/**
 * True for any run nothing could check: a 60-130 time judgeTime couldn't
 * check, and EVERY other run type (1/4 mile, 0-60, …), because judgeTime only
 * checks 60-130 (Darrell, 2026-11-30). Such a run may still be shown, but as
 * a claim: never ✓/proven, never a best, never placed.
 */
export function isUncheckedRun(run, ctx) {
  if (!run) return false;
  if (!is60130Time(run)) return true;
  return !judgeRunFor(run, ctx).checked;
}

/** The user's most recent quarter-mile, shown as a claim (never "best"). */
export function latestQuarterMileClaim(runs) {
  return (runs || []).filter(r => r.et != null && r.et !== "")
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))[0] || null;
}

// ── WHAT SAVING THIS RUN WOULD DO (pre-save line, BUG-036) ─────────────────
// One string; Theo owns the final copy.
export const UNCHECKED_CONSEQUENCE = {
  tone: "claim", label: "▲ SAVES AS A CLAIM",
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

/**
 * BUG-098 a: the run form keeps a run's time in the field it shows for that
 * type. A 1/4-mile run's time is its ET (`et`), a 1/8-mile run's is `et8th`,
 * everything else uses `time`. Returns the parsed number, or NaN when empty.
 */
export function formTimeField(type) {
  return type === "1/4 Mile" ? "et" : type === "1/8 Mile" ? "et8th" : "time";
}
export function formRunTime(form) {
  const raw = form?.[formTimeField(form?.type)];
  if (raw == null || raw === "") return NaN;
  return parseFloat(String(raw).replace(/[^\d.-]/g, ""));
}

// BUG-098 a: the consequence lines for an EDIT (Theo, run-edit-copy-signoff,
// "BUG-098 copy"). App checks the E2 / video-added / mismatch lines first;
// these follow, first match wins. No new-run wording ("saves as", "attach",
// "enters the board", "WON'T RANK") in any of them.
export const EDIT_NO_TIME = { tone: "muted", label: "NO TIME", text: "Enter a time to save this run." };
export const EDIT_STAYS_CLAIM = { tone: "claim", label: "▲ STAYS A CLAIM",
  text: "No Dragy screenshot or datalog, so this run stays a claim and doesn't rank." };
export const EDIT_STAYS_UNCHECKED = { tone: "claim", label: "▲ STAYS A CLAIM",
  text: "We can't check this time for this car yet, so this run stays a claim." };
export const EDIT_STAYS_VERIFIED = { tone: "ok", label: "✓ STAYS VERIFIED",
  text: "Nothing measured changed, so this run stays verified." };
const EDIT_HELD_TAIL = "Nothing measured changed, so it stays held and doesn't rank.";

/**
 * `hasTime`: a time in the type's own field. `isRoll`: the type is 60-130.
 * `proven`: the form carries evidence. `verdict`: judgeTime's call on the
 * 60-130 time. `reason`: heldReason for that verdict (the owner's wording).
 * Returns null for a non-60-130 run: nothing on it ranks or changes status.
 */
export function editRunConsequence({ hasTime, isRoll, proven, verdict, reason = "" }) {
  if (!hasTime) return EDIT_NO_TIME;
  if (!isRoll) return null;
  // A claim is never held, so this comes before the verdict.
  if (!proven) return EDIT_STAYS_CLAIM;
  if (verdict && verdict.checked === false) return EDIT_STAYS_UNCHECKED;
  if (verdict?.held) {
    return { tone: "warn", label: "▲ STAYS HELD",
      text: reason ? `${reason}. ${EDIT_HELD_TAIL}` : EDIT_HELD_TAIL };
  }
  return EDIT_STAYS_VERIFIED;
}

/**
 * BUG-038: the best VERIFIED 60-130, the only run that may headline as a best
 * (Times hero, Profile, share card, public page, build cards). Verified is the
 * same predicate the board uses for your row: evidence (`isProven`, the
 * caller's runProof) AND checked AND not held. A held run or a claim is never
 * returned, even when it is the fastest; the next verified run is, or null.
 * `judge` defaults to judgeRunFor; App passes its own judgeMyRun so the held
 * call is the exact one the Garage and the board make.
 */
export function bestVerifiedRun(runs, ctx, { isProven, judge } = {}) {
  if (typeof isProven !== "function") throw new Error("bestVerifiedRun needs isProven");
  const verdictOf = judge || (r => judgeRunFor(r, ctx));
  return (runs || [])
    .filter(r => is60130Time(r) && !isUncheckedRun(r, ctx) && isProven(r))
    .filter(r => { const v = verdictOf(r); return v.checked !== false && !v.held; })
    .sort((a, b) => parseFloat(a.time) - parseFloat(b.time))[0] || null;
}

/**
 * The 60-130 the Garage tile and Run log card lead with: checked (held or
 * not, as before), and
 *   - never a mismatch (spec §2: a mismatch never headlines as a best), and
 *   - BUG-081: when there is a verified best (`verifiedBest`, from
 *     bestVerifiedRun), never a faster claim. Only the verified best, or a
 *     held run (surfaced with CHECK and "Attach datalog to verify", never as
 *     a best), can lead.
 * `judge` defaults to judgeRunFor; App passes judgeMyRun.
 */
export function bestCountableRun(runs, ctx, { verifiedBest = null, judge } = {}) {
  const verdictOf = judge || (r => judgeRunFor(r, ctx));
  return (runs || [])
    .filter(r => is60130Time(r) && !r.mismatch && !isUncheckedRun(r, ctx))
    .filter(r => !verifiedBest || r === verifiedBest || verdictOf(r).held)
    .sort((a, b) => parseFloat(a.time) - parseFloat(b.time))[0] || null;
}
