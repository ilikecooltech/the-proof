// ── DATA INTEGRITY (09-data-integrity.md) ───────────────────────────────────
// The product's thesis is that a run with proof is real. A board whose order
// contradicts its own times, or whose entries cannot be reconciled with their
// own measured trap speeds, undoes that in one screen.
//
// Two mechanisms, deliberately separate:
//
//   RANKING       rank = ascending sort over VERIFIED runs only. No other
//                 input — not a stored rank column, not insertion order. If
//                 the displayed order and the displayed times ever disagree,
//                 that is a P0.
//
//   PLAUSIBILITY  a logged run outside the expected band for its own evidence
//                 is HELD, not ranked. Held entries still render — hiding one
//                 reads as censorship to the person who posted it — but they
//                 never displace a verified run.
//
// ── WHY THE BAND IS ANCHORED ON TRAP SPEED, NOT ON THE POWER MODEL ──────────
// Checked against the shipped board (see the investigation in the PR):
//   · The app's power model predicts 5.63s for a 1,000 hp RS6 and 5.88s for a
//     1,000 hp S8. The real population runs 4.0–4.4. The model over-predicts
//     above roughly 700 hp, so a band built on it would hold the entire top of
//     the board — the estimator would be indicting reality.
//   · Every board row that carries a trap speed sits a CONSISTENT ~0.5s faster
//     than the 60–130-vs-trap reference curve, which is drawn from a mostly
//     RWD population. That is a systematic offset, not scatter.
// So the band uses each run's OWN measured trap speed against the reference
// curve, with the population's systematic offset removed — both halves are
// measured quantities, and the offset self-calibrates as runs accumulate.
// The power model is the fallback for runs with no trap, where it is the only
// evidence available, and it gets a deliberately wide tolerance.

// Beyond this, the logged time and the logged trap speed are describing two
// different cars. The reference table resolves roughly 0.1s per 1–1.5 mph in
// this range, and DA, fuel and gearing account for a couple of tenths more.
export const TRAP_TOLERANCE_S = 0.6;

// Below this many trap-carrying runs there is no population to calibrate
// against, so the offset is not applied rather than being guessed from two
// points.
export const MIN_CALIBRATION_SAMPLE = 4;

// The power-model fallback. Wide on purpose: the estimator is known to
// over-predict at the top end, so this is sized to catch a units or
// decimal-place error, not to arbitrate a disagreement of a few tenths.
export function modelTolerance(modelTime) {
  return Math.max(1.2, 0.3 * modelTime);
}

// ── NULL IS NOT ZERO ────────────────────────────────────────────────────────
// Number(null) is 0 and 0 is finite, so a plain `Number.isFinite` guard reads
// every MISSING value as a real measurement of zero. On the live board that
// turned four quarter-mile-only entries (t60130 null, trap present) into runs
// "logged at 0.00s", which then (a) rendered as HELD with a blank time and
// (b) poisoned the population calibration badly enough to hold the two
// genuinely fastest cars. Every numeric read in this module goes through here.
const asNumber = v => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : null;
};
const asTrap = asNumber;

const median = xs => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/**
 * The population's systematic offset from the reference curve, in seconds.
 * Negative means the population runs FASTER than the curve predicts.
 * Median, not mean, so one bad entry cannot move the band that judges it.
 *
 * @param rows        entries with { t60130, mph }
 * @param timeForTrap (mph) => expected 60–130, or null
 */
export function trapOffset(rows, timeForTrap) {
  const deltas = [];
  (rows || []).forEach(r => {
    const t = asNumber(r.t60130), mph = asTrap(r.mph);
    if (t === null || mph === null) return;   // no time = nothing to calibrate on
    const expected = timeForTrap(mph);
    if (Number.isFinite(expected)) deltas.push(t - expected);
  });
  if (deltas.length < MIN_CALIBRATION_SAMPLE) return { offset: 0, sample: deltas.length };
  return { offset: +median(deltas).toFixed(3), sample: deltas.length };
}

// ── PER-DRIVETRAIN OFFSETS (D-3, plan §2.3 / §4.5) ─────────────────────────
// The pooled offset sits near whichever drivetrain has more rows. On a board
// that mixes drivetrains (the S58: RWD and xDrive) that leaves the band
// off-centre for the other one: honest minority runs held, or fakes passed.
// So on a mixed board a run is judged against its own drivetrain's offset:
//
//   1. pooled = trapOffset(all of the board's rows), exactly as before.
//   2. Guard: if the group's median over ALL its trap rows sits more than
//      TRAP_TOLERANCE_S (one band width) from pooled, that is bad data, not a
//      drivetrain effect: the group uses pooled and the board is flagged.
//      (Checked before step 3 on purpose. After step 3 every qualifying row
//      is within one band width of pooled, so their median always is too and
//      a guard placed there could never fire.)
//   3. A drivetrain's qualifying rows are its trap rows MINUS the rows the
//      pooled band holds (two passes: a few fast fakes can't drag their own
//      group's centre toward themselves). ≥ MIN_CALIBRATION_SAMPLE qualifying
//      rows → that group's median offset.
//   4. Fewer rows, an unknown drivetrain, or a single-drivetrain board
//      (`split` false): the pooled offset. The 4.0T is single-drivetrain, so
//      its offset and held set are exactly what they were.
//
// The offsets depend on the board's rows and each row's drivetrain only, never
// on a filter, so switching filters can never change who is held (A5).

/**
 * @param rows         the board's rows (one platform's, unfiltered)
 * @param timeForTrap  the platform's curve
 * @param drivetrainOf (row) => drivetrain id, or null when unknown
 * @param split        true when the platform has two or more drivetrains
 * @returns {{ pooled: {offset, sample}, groups: {[dt]: {offset, sample, used, reason?}}, flagged: string[] }}
 */
export function boardOffsets(rows, { timeForTrap, drivetrainOf = () => null, split = false } = {}) {
  const pooled = trapOffset(rows, timeForTrap);
  const out = { pooled, groups: {}, flagged: [] };
  if (!split) return out;

  const byDt = new Map();
  (rows || []).forEach(r => {
    const dt = drivetrainOf(r);
    if (!dt) return;
    if (!byDt.has(dt)) byDt.set(dt, []);
    byDt.get(dt).push(r);
  });

  for (const [dt, list] of byDt) {
    const raw = trapOffset(list, timeForTrap);
    if (raw.sample >= MIN_CALIBRATION_SAMPLE && Math.abs(raw.offset - pooled.offset) > TRAP_TOLERANCE_S) {
      out.groups[dt] = { ...raw, used: false, reason: "guard" };
      out.flagged.push(dt);
      continue;
    }
    // Held under pooled: never feeds a group.
    const qualifying = list.filter(r => !judgeTime({ t60130: r.t60130, mph: r.mph, offset: pooled.offset, timeForTrap }).held);
    const g = trapOffset(qualifying, timeForTrap);
    out.groups[dt] = g.sample < MIN_CALIBRATION_SAMPLE ? { ...g, used: false, reason: "thin" } : { ...g, used: true };
  }
  return out;
}

/** The offset a row or run with this drivetrain is judged with. */
export function offsetFor(offsets, drivetrain) {
  const g = drivetrain ? offsets?.groups?.[drivetrain] : null;
  return g?.used ? g.offset : offsets.pooled.offset;
}

/**
 * Judge one 60–130 time against whatever evidence it carries.
 *
 * @returns {
 *   checked   false when there is nothing to check it against — an unverifiable
 *             run is never held; we do not hold what we cannot check.
 *   held      true when it falls outside the band
 *   expected  the time its own evidence implies
 *   delta     logged − expected (negative = faster than expected)
 *   basis     "trap" | "model"
 * }
 */
export function judgeTime({ t60130, mph, modelTime, offset = 0, timeForTrap }) {
  const t = asNumber(t60130);
  // No time is not a slow time. An entry with nothing in this metric is
  // neither plausible nor implausible — it is simply not a 60–130 run.
  if (t === null) return { checked: false, held: false, noTime: true };

  const trap = asTrap(mph);
  if (trap !== null && typeof timeForTrap === "function") {
    const raw = timeForTrap(trap);
    if (Number.isFinite(raw)) {
      const expected = +(raw + offset).toFixed(2);
      const delta = +(t - expected).toFixed(2);
      return {
        checked: true, basis: "trap", expected, delta,
        tolerance: TRAP_TOLERANCE_S,
        held: Math.abs(delta) > TRAP_TOLERANCE_S,
      };
    }
  }

  // ── MODEL BASIS IS ONE-SIDED (P1-10 ruling R9, BUG-030) ──────────────────
  // The model's only input is the parts the owner entered, and real cars
  // often run slower than their parts list suggests (DA, traction, an
  // optimistic part claim). A run that is too SLOW can only push its own owner
  // down the board, so it is never held: it carries `slow` and the UI shows a
  // note. Only a run too FAST for the build is held. The trap basis above
  // stays two-sided: a time and a trap that disagree is a measured
  // inconsistency.
  const m = asNumber(modelTime);
  if (m !== null) {
    const tol = modelTolerance(m);
    const delta = +(t - m).toFixed(2);
    return {
      checked: true, basis: "model", expected: +m.toFixed(2), delta,
      tolerance: +tol.toFixed(2),
      held: delta < -tol,
      slow: delta > tol,
    };
  }

  return { checked: false, held: false };
}

/**
 * Rank a board. Rank is an ascending sort over verified rows ONLY — a stored
 * rank column is never trusted, because that is exactly how the shipped board
 * came to place 4.33 above 4.10.
 *
 * @param rows    entries carrying at least { t60130 }
 * @param judge   (row) => the judgeTime result for that row
 * @returns { ranked, unchecked, held, noTime, all }
 *   ranked     rows that PASSED the check, in time order, carrying their derived rank
 *   unchecked  rows with a time nothing could check (no trap, no model time):
 *              BUG-007 / R23, an unchecked time never ranks. No rank, so they
 *              displace nothing, and the ranks close up over them.
 *   held       implausible rows — no rank, so they displace nothing
 *   noTime  rows with no 60–130 time at all. NOT held: a quarter-mile-only
 *           entry has not made an implausible claim, it has made none. It is
 *           kept as its own bucket so the caller can be honest about it
 *           instead of flagging it or silently dropping it.
 */
export function rankBoard(rows, judge) {
  const judged = (rows || []).map(r => ({ row: r, verdict: judge(r) }));
  const t = j => asNumber(j.row.t60130) ?? Infinity;
  const asc = (a, b) => t(a) - t(b);

  const timed = judged.filter(j => !j.verdict.noTime);
  const noTime = judged.filter(j => j.verdict.noTime)
    .map(j => ({ ...j, rank: null, held: false, noTime: true }));

  const ranked = timed.filter(j => j.verdict.checked && !j.verdict.held).sort(asc)
    .map((j, i) => ({ ...j, rank: i + 1, held: false }));
  const unchecked = timed.filter(j => !j.verdict.checked && !j.verdict.held).sort(asc)
    .map(j => ({ ...j, rank: null, held: false, unchecked: true }));
  const held = timed.filter(j => j.verdict.held).sort(asc)
    .map(j => ({ ...j, rank: null, held: true }));

  return { ranked, unchecked, held, noTime, all: [...ranked, ...unchecked, ...held, ...noTime] };
}

/**
 * MP-3 → A (P1-20): a filtered view of a ranked board. The board is ranked
 * ONCE, over every row; a filter only chooses which of those rows show, so
 * each keeps its whole-board rank (the list can read 3, 7, 12) and the held
 * and unchecked sets are the whole board's. One run, one rank, everywhere.
 *
 * @param board  a rankBoard() result over the whole board
 * @param keep   (row) => true to show it
 */
export function filterBoard(board, keep) {
  const f = list => (list || []).filter(j => keep(j.row));
  const ranked = f(board.ranked), unchecked = f(board.unchecked), held = f(board.held), noTime = f(board.noTime);
  return { ranked, unchecked, held, noTime, all: [...ranked, ...unchecked, ...held, ...noTime] };
}

/**
 * BUG-027: what the board shows of its ranked list. The top `top` rows, or all
 * of them once expanded; `more` is how many ranked rows sit behind the
 * "N MORE RANKED" control (0 means no control). Only ranked rows are counted:
 * unchecked, held and no-time rows are never folded behind it.
 */
export function rankedView(ranked, { top = 3, expanded = false } = {}) {
  const list = ranked || [];
  const more = Math.max(0, list.length - top);
  return { shown: expanded ? list : list.slice(0, top), more };
}

/**
 * The reason line, in the user's terms rather than the model's.
 * Model basis: "4.6s quicker than the 9.1–10.5 s estimate for 465 whp" (R12)
 */
export function heldReason(verdict, { hp, range, owner = true } = {}) {
  if (!verdict?.checked) return "";
  const gap = Math.abs(verdict.delta).toFixed(verdict.delta % 1 === 0 ? 0 : 1);
  const dir = verdict.delta < 0 ? "faster" : "slower";
  if (verdict.basis === "model") {
    // R12 (BUG-032): quote the estimate the user was SHOWN, a range at 0.1 s,
    // never a lone 2-dp model number. Interim copy; Theo owns the final.
    // Under R9 only a too-fast run is held on this basis.
    // BUG-098: never "for undefined whp". No hp, no reason (callers fall
    // back to "Held, not ranked.").
    if (hp == null) return "";
    const est = range ? `${range.lo}–${range.hi} s` : `${verdict.expected.toFixed(1)} s`;
    const quick = verdict.delta < 0 ? "quicker" : "slower";
    return `${gap}s ${quick} than the ${est} estimate for ${hp} whp`;
  }
  // The instruction is for the run's owner only (evidence-labels §3); someone
  // else's sheet row gets the reason alone ({ owner: false }).
  const why = `${gap}s ${dir} than its own ${verdict.expected}s trap speed implies`;
  return owner ? `${why} — verify units or attach a datalog` : why;
}

/**
 * BUG-098: the screen-reader words for a held run. "Held, not ranked." alone
 * when there's no reason to give.
 */
export function heldSrText(verdict, opts) {
  const reason = heldReason(verdict, opts);
  return reason ? `Held, not ranked. ${reason}.` : "Held, not ranked.";
}
