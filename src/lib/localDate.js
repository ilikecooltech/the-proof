// BUG-012: the run date is the user's calendar day, not UTC's.
// `new Date().toISOString().slice(0,10)` is the UTC date, so from mid-afternoon
// to midnight in the Americas it reads as tomorrow (and in the morning in
// New Zealand / Australia it reads as yesterday). Every "today" the run form
// offers comes from here.
//
// Only for building a NEW date. Stored run dates are plain "YYYY-MM-DD"
// strings and are read as-is; timestamps (updated_at, edited_at) stay ISO/UTC.

const pad = n => String(n).padStart(2, "0");

/** "YYYY-MM-DD" for the local calendar day of `now` (default: right now). */
export function localDateISO(now = new Date()) {
  return `${String(now.getFullYear()).padStart(4, "0")}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}
