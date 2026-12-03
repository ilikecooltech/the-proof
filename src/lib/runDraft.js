// What's in the run form, and whether replacing it would lose work.
// BUG-084 c / BUG-097: the form is shared by "Log a run" (a new-run draft)
// and "Edit run" (one saved run). Opening an edit replaces whatever is in
// it, so App asks first when this says there's something to lose.

const str = v => (v == null ? "" : String(v));

// Free-text and number fields: anything typed counts as work.
export const DRAFT_TEXT_FIELDS = ["time", "mph", "et8th", "et", "trap", "da", "fuel", "tires", "note", "videoUrl", "tuneType", "airTemp"];

/** The edit form's values for a saved run. */
export function formFromRun(run) {
  return {
    date: run.date || "", type: run.type || "60-130",
    time: str(run.time), mph: str(run.mph), et8th: str(run.et8th), et: str(run.et), trap: str(run.trap),
    da: str(run.da), surface: run.surface || "Street", fuel: str(run.fuel), tires: str(run.tires),
    note: str(run.note), videoUrl: str(run.videoUrl), splits: { ...(run.splits || {}) },
    tuneType: run.tuneType || "", datalog: run.datalog || null, airTemp: str(run.airTemp),
  };
}

/**
 * True when a new-run draft has anything in it worth asking about: a
 * screenshot (hasImage), a read or datalog, splits, or typed text.
 */
export function draftHasWork(form, { hasImage = false } = {}) {
  const f = form || {};
  return !!hasImage || !!f.baseline || !!f.datalog
    || Object.keys(f.splits || {}).length > 0
    || DRAFT_TEXT_FIELDS.some(k => str(f[k]).trim() !== "");
}

const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/**
 * BUG-097 a: true when the edit form differs from the run it's editing, so
 * opening a different run would throw those changes away.
 */
export function editHasChanges(run, form) {
  if (!run || !form) return false;
  const saved = formFromRun(run);
  return Object.keys(saved).some(k =>
    k === "splits" || k === "datalog" ? !sameJson(saved[k], form[k]) : str(saved[k]) !== str(form[k]));
}
