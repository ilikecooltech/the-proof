import { packedNoteLines, parseMarkerJson, stringifyMarkerJson } from "./noteMarkers.js";

// ── EDITING A RUN HONESTLY (verified-edits spec S1) ─────────────────────────
// A run can now be edited in place. The rule this file exists to keep:
// changing a MEASURED value on a verified run drops it to MISMATCH. It never
// stays verified, and it is never silently downgraded: the form says so first.
//
// Statuses (spec §2): "verified" | "unverified" | "mismatch".
//   verified   evidence is attached (datalog, Dragy splits or a slip/video:
//              the same test runProof() has always used) and nothing measured
//              was changed after it was read. Plausibility (held/unchecked) is
//              judged separately on top, as before.
//   unverified no evidence attached. Also a run whose video link was added
//              by an edit (BUG-088, Darrell's option b): video supports a run
//              but can't verify it, so that run stays a claim, and the link
//              never counts as evidence on it again (`videoNotEvidence`).
//   mismatch   evidence was attached, but a measured value was changed after
//              it was read. Counts as a claim everywhere: never a best, never
//              placed, never on a share card.
//
// The database enforces the same rule with a trigger on `runs`
// (outputs/team/eng/verified-edits-s1.sql). Until that SQL runs, the client
// records the edit in the run's note (the same marker mechanism as splits),
// so an edited run reads as a mismatch after a reload either way.

/** Fields whose change drops a verified run (spec §3; run_type + date per Q4). */
export const MEASURED_FIELDS = ["time", "mph", "trap", "et", "et8th", "splits", "type", "date"];
/** Fields whose change keeps the status (spec §3). airTemp isn't stored. */
export const CONTEXT_FIELDS = ["da", "surface", "fuel", "tires", "note", "videoUrl", "tuneType"];

// History labels, and the column names run_edits.field uses (the trigger logs
// DB column names; the client maps both to the same words).
const FIELD_LABEL = {
  time: "time", mph: "mph", trap: "trap", et: "1/4 ET", et8th: "1/8 ET",
  splits: "splits", type: "run type", date: "date",
  da: "DA", surface: "surface", fuel: "fuel", tires: "tires", note: "note",
  videoUrl: "video link", tuneType: "tune", datalog: "datalog",
};
const DB_FIELD_TO_CLIENT = {
  time_val: "time", time: "time", run_type: "type", video_url: "videoUrl",
  tune_type: "tuneType",
};
export const fieldLabel = f => FIELD_LABEL[DB_FIELD_TO_CLIENT[f] || f] || String(f);

// Free text never goes into the note marker (it is readable with the anon key
// until Phase B): the history line says the field changed, not what it said.
const TEXT_ONLY = new Set(["note", "videoUrl"]);

const NUMERIC_FIELDS = new Set(["time", "et", "et8th", "mph", "trap"]);

function toNum(v) {
  if (v == null || v === "") return null;
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : null;
}

function normSplits(s) {
  if (!s || typeof s !== "object") return "";
  const keys = Object.keys(s).filter(k => toNum(s[k]) != null).sort();
  return keys.map(k => `${k}=${toNum(s[k])}`).join(",");
}

/**
 * The comparable form of a field's value. Numbers compare by value, so "5.03",
 * 5.030 and "5.03s" are the same and a re-render can't invent an edit. There
 * is NO rounding tolerance here: 5.08 → 5.075 is an edit. (Spec §4.1's
 * tolerance comes with snapping to the read value, which is S2; without the
 * snap, a tolerance would let a verified run keep a shaved time.)
 * Empty, null and undefined are all "nothing".
 */
export function normaliseField(field, value) {
  if (field === "splits") return normSplits(value);
  if (NUMERIC_FIELDS.has(field)) { const n = toNum(value); return n == null ? "" : String(n); }
  if (value == null) return "";
  return String(value).trim();
}

/**
 * What changed between two runs (or a run and the form). One entry per
 * changed field: { field, from, to, measured }. `fields` limits the check
 * (used for the OCR baseline, which only vouches for what it read).
 */
export function diffRun(before, after, fields = [...MEASURED_FIELDS, ...CONTEXT_FIELDS]) {
  const out = [];
  for (const f of fields) {
    const a = normaliseField(f, before?.[f]);
    const b = normaliseField(f, after?.[f]);
    if (a !== b) out.push({ field: f, from: a, to: b, measured: MEASURED_FIELDS.includes(f) });
  }
  return out;
}

export const measuredChanges = diff => (diff || []).filter(d => d.measured);

/** A datalog or Dragy splits attached (the evidence an edit can't add). */
const hasLogEvidence = run =>
  !!run && (!!run.datalog || !!(run.splits && Object.keys(run.splits).length > 0));

/**
 * Evidence attached, by the same test runProof() has always used. BUG-088: a
 * video link an edit added to a claim (`videoNotEvidence`) isn't evidence.
 */
export function hasEvidence(run) {
  if (!run) return false;
  return hasLogEvidence(run) || (!!run.videoUrl && !run.videoNotEvidence);
}

/** The run's stored status. Held/unchecked are separate and not decided here. */
export function runStatus(run) {
  if (!run) return "unverified";
  if (run.mismatch) return "mismatch";
  return hasEvidence(run) ? "verified" : "unverified";
}

/** Log evidence fields, as the diff names them. */
const LOG_EVIDENCE_FIELDS = ["splits", "datalog"];

/**
 * True when an edit attaches a datalog or splits to a run that had no
 * evidence (BUG-080). The edit form can't do this in S1 (the screenshot and
 * datalog can't be changed there); a direct write can, and the SQL treats it
 * the same way (mismatch, T6).
 */
export function evidenceAddedBy(before, after) {
  return !hasEvidence(before) && hasLogEvidence(after);
}

/**
 * True when an edit adds a video link to a claim (BUG-080/BUG-088). Video
 * supports a run but can't verify it, and an edit never raises a status: the
 * run stays a claim (not a mismatch: nothing measured changed and it was
 * never verified). A verified run that gains a video keeps its status
 * (BUG-089), and a mismatch stays a mismatch.
 */
export function videoAddedBy(before, after) {
  // Raw truthiness, the same test hasEvidence/runProof use (and the SQL's
  // video_url <> ''): a link of "  " would otherwise slip in unflagged and
  // read as evidence.
  return runStatus(before) === "unverified" && !before?.videoUrl && !!after?.videoUrl;
}

/**
 * True when an edit removes the video link that was a verified run's only
 * evidence (BUG-094). The run saves as a claim, and under BUG-088 (b) adding
 * the same link back later can't verify it again (videoAddedBy), so the form
 * warns first. Raw truthiness, the same test hasEvidence uses.
 */
export function videoEvidenceRemovedBy(before, after) {
  return runStatus(before) === "verified" && !hasLogEvidence(before)
    && !!before?.videoUrl && !after?.videoUrl;
}

/**
 * Status after a save. An edit can lower a run's status, never raise it.
 * Rule 1: a measured change on a verified run → mismatch.
 * Rule 2 (before S4): changing it back does NOT restore verified; mismatch
 * stays mismatch.
 * BUG-080: a datalog or splits added to an unverified run by an edit →
 * mismatch (the trigger does the same: SQL T6). A video link added to a
 * claim is NOT `evidenceAdded`: the run stays unverified (BUG-088).
 * Otherwise an unverified run stays unverified.
 */
export function statusAfterEdit(statusBefore, diff, evidenceAdded = false) {
  if (statusBefore === "mismatch") return "mismatch";
  if (statusBefore === "verified" && measuredChanges(diff).length > 0) return "mismatch";
  if (statusBefore !== "verified" && evidenceAdded) return "mismatch";
  return statusBefore;
}

/**
 * The changes in the form that would lower the run's status, for E2 (the
 * pre-save warning). Measured changes on a verified run, or a datalog or
 * splits an edit adds to an unverified run (flagged `evidence: true`), or the
 * removal of the video link a run was verified by (flagged `removed: true`,
 * BUG-094).
 * A video link added to a claim doesn't lower anything: see videoAddedBy and
 * VIDEO_CLAIM_* below (BUG-088).
 */
export function downgradingChanges(before, form) {
  const status = runStatus(before);
  if (status === "verified") {
    const out = measuredChanges(diffRun(before, form));
    // BUG-094: taking away the video link a run was verified by.
    if (videoEvidenceRemovedBy(before, form)) {
      out.push({ field: "videoUrl", from: normaliseField("videoUrl", before.videoUrl), to: "",
        measured: false, removed: true });
    }
    return out;
  }
  if (status === "unverified" && evidenceAddedBy(before, form)) {
    return diffRun(before, form, LOG_EVIDENCE_FIELDS)
      .filter(d => d.from === "" && d.to !== "")
      .map(d => ({ ...d, evidence: true }));
  }
  return [];
}

// ── EVIDENCE BASELINE FOR A NEW RUN (BUG-005, BUG-006, BUG-026) ────────────
// When a screenshot or datalog fills the form, those values are what the
// evidence vouches for. Changing any of them before saving is the same act as
// editing a saved run: the run saves as a mismatch, and the form says so.

export const RUN_TYPES = ["60-130", "0-60", "1/8 Mile", "1/4 Mile", "Roll Race"];

// Measured fields an import always speaks for: a field the reader returned as
// null still counts (typing a time where the screenshot showed none is the
// BUG-006 case). Date only counts if the screenshot showed one.
const IMPORT_FIELDS = ["type", "time", "mph", "trap", "et", "et8th", "splits"];

const cleanNum = v => (v == null || v === "" ? "" : String(v).replace(/[^\d.-]/g, ""));
function cleanSplits(raw) {
  if (!raw || typeof raw !== "object") return {};
  const out = {};
  for (const [k, v] of Object.entries(raw)) {
    const n = parseFloat(String(v).replace(/[^\d.-]/g, ""));
    if (!Number.isNaN(n)) out[k] = n;
  }
  return out;
}

/**
 * Apply a Draggy read to the run form. Every measured field is REPLACED, not
 * merged, so a run never mixes typed and read numbers: a read with no time
 * clears a typed time (BUG-006). Returns { form, baseline }.
 */
export function applyOcrRead(prevForm, parsed) {
  const p = parsed || {};
  const type = RUN_TYPES.includes(p.type) ? p.type : prevForm.type;
  const form = {
    ...prevForm,
    type,
    time: cleanNum(p.time),
    mph: cleanNum(p.mph),
    et8th: cleanNum(p.et8th),
    et: cleanNum(p.et),
    trap: cleanNum(p.trap),
    splits: cleanSplits(p.splits),
    ...(p.da      ? { da: String(p.da) } : {}),
    ...(p.date    ? { date: String(p.date) } : {}),
    ...(p.fuel    ? { fuel: String(p.fuel) } : {}),
    ...(p.surface ? { surface: String(p.surface) } : {}),
    ...(p.note    ? { note: String(p.note) } : {}),
  };
  const fields = p.date ? [...IMPORT_FIELDS, "date"] : [...IMPORT_FIELDS];
  return { form, baseline: { source: "dragy", fields, values: pick(form, fields) } };
}

/**
 * The baseline a parsed datalog vouches for (its 60-130 and splits).
 * BUG-082: attaching a datalog over an earlier read (a Dragy screenshot) adds
 * to that baseline instead of replacing it. The log's own fields take its
 * values; every field the screenshot read and the log didn't (mph, trap, ET…)
 * is still compared against the screenshot, so a typed mph can't ride in as
 * verified.
 */
export function datalogBaseline(form, prev = null) {
  const own = ["type", "time", "splits"];
  if (!prev) return { source: "datalog", fields: own, values: pick(form, own) };
  const fields = [...new Set([...(prev.fields || []), ...own])];
  return {
    source: `${prev.source}+datalog`,
    fields,
    values: { ...(prev.values || {}), ...pick(form, own) },
  };
}

function pick(obj, fields) {
  const out = {};
  for (const f of fields) out[f] = f === "splits" ? { ...(obj[f] || {}) } : obj[f];
  return out;
}

/** Measured changes made to the form since the evidence filled it. */
export function changesSinceBaseline(baseline, form) {
  if (!baseline) return [];
  return measuredChanges(diffRun(baseline.values, form, baseline.fields));
}

// ── THE NOTE MARKER (fallback until the SQL runs) ──────────────────────────
// One line in runs.note, like __splits__. It can only ever say "this run is a
// mismatch" (a downgrade); a forged or stripped marker can't make a run
// verified, because verified comes from the evidence, not from the marker.
// Once the trigger is live, runs.edited_after_ocr is the sticky copy.

export const EDIT_MARKER = "__edit__:";
const HISTORY_CAP = 20;

export function parseEditMarker(line) {
  if (!line || !line.startsWith(EDIT_MARKER)) return null;
  try {
    const o = parseMarkerJson(line.slice(EDIT_MARKER.length));   // BUG-093 a
    if (!o || typeof o !== "object") return null;
    return {
      mismatch: o.mm === true,
      videoNotEvidence: o.nv === true,
      at: typeof o.at === "string" ? o.at : null,
      log: Array.isArray(o.log) ? o.log.filter(e => e && typeof e === "object" && typeof e.f === "string") : [],
    };
  } catch { return null; }
}

export function serializeEditMarker(edit) {
  if (!edit || (!edit.mismatch && !edit.videoNotEvidence && !edit.at && !(edit.log || []).length)) return "";
  return EDIT_MARKER + stringifyMarkerJson({   // BUG-093 a
    mm: !!edit.mismatch,
    // BUG-088: only written when set, so existing markers are unchanged.
    ...(edit.videoNotEvidence ? { nv: true } : {}),
    at: edit.at || null,
    log: (edit.log || []).slice(-HISTORY_CAP),
  });
}

/**
 * Just the edit marker from a packed note (community rows, no splits parse).
 * Same rule as unpackNote (BUG-079/BUG-087): only the trailing block of
 * packed markers counts, and the last match wins.
 */
export function readEditMarker(note) {
  let found = null;
  for (const line of packedNoteLines(note)) {
    const m = parseEditMarker(line);
    if (m) found = m;
  }
  return found;
}

/**
 * The run after a save: its new values, its new status, and one history entry
 * per changed field. `at` is an ISO timestamp. Returns { run, diff,
 * statusBefore, statusAfter }. A save with no changes returns diff = [].
 */
export function applyEdit(before, formRun, at) {
  const diff = diffRun(before, formRun);
  const statusBefore = runStatus(before);
  if (!diff.length) return { run: before, diff, statusBefore, statusAfter: statusBefore };
  const evidenceAdded = evidenceAddedBy(before, formRun);
  const videoAdded = videoAddedBy(before, formRun);
  const mismatch = statusAfterEdit(statusBefore, diff, evidenceAdded) === "mismatch";
  const measured = measuredChanges(diff).length > 0;
  const base = {
    ...formRun,
    id: before.id,
    mismatch,
    // BUG-088: sticky. Removing the link later leaves a plain claim, and
    // adding one again still can't verify the run (the SQL keeps
    // evidence_kind = 'none' the same way).
    videoNotEvidence: !!before.videoNotEvidence || videoAdded,
    // "Edited {date}" is about the numbers (or log evidence an edit added): a
    // note or fuel fix doesn't set it. VE-4 (Darrell, 2026-12-02, after
    // Theo's run-edit copy sign-off): neither does a video link added to a
    // claim. The owner's history still records it and "nv" still sticks.
    editedAt: measured || (mismatch && evidenceAdded) ? at : (before.editedAt || null),
  };
  // The status the run will DISPLAY is the one history records (BUG-080,
  // BUG-088). It can only be lower than before: removing the only video link
  // of a video-verified run makes it unverified, and history says so; a
  // claim that gains a video stays "unverified" (CLAIM) in history too.
  const statusAfter = runStatus(base);
  const entries = diff.map(d => ({
    at, f: d.field,
    o: TEXT_ONLY.has(d.field) ? null : d.from,
    n: TEXT_ONLY.has(d.field) ? null : d.to,
    sb: statusBefore, sa: statusAfter,
  }));
  const run = { ...base, edits: [...(before.edits || []), ...entries].slice(-HISTORY_CAP) };
  return { run, diff, statusBefore, statusAfter };
}

/** The marker to store for a run (null when it has never been edited). */
export const editMarkerFor = run =>
  run && (run.mismatch || run.videoNotEvidence || run.editedAt || (run.edits || []).length)
    ? { mismatch: !!run.mismatch, videoNotEvidence: !!run.videoNotEvidence,
        at: run.editedAt || null, log: run.edits || [] }
    : null;

/**
 * Edit fields from a DB row: the trigger's columns when they exist, else the
 * note marker. Either source can only make the run a mismatch, or take away
 * a video link's weight as evidence.
 * BUG-088: the trigger sets evidence_kind = 'none' on a client edit that
 * changes a measured value or adds a video to a claim; the SQL's status_of
 * then ignores video_url on that row, and so does the client. (The app never
 * writes evidence_kind itself, so a new row reads null.)
 * BUG-092: that column is only trusted once the SQL is live (`sqlLive`, from
 * VITE_VERIFIED_EDITS_SQL in App.jsx). loadRuns selects "*", and prod's runs
 * may already have an evidence_kind column holding 'none' (or defaulting to
 * it) that this SQL never wrote; read with the flag off, every video-verified
 * run would show CLAIM with false words. Flag off: only the note marker's
 * "nv" decides. Defaults to off, so a caller that forgets the flag is safe.
 * BUG-095: the same goes for edited_after_ocr and edited_at. A prod column
 * this SQL never wrote (a `true` row, or a now() default) would show
 * MISMATCH or "Edited {date}" on runs nobody edited. Flag off: only the
 * note's __edit__ marker decides all three.
 */
export function editStateFromRow(row, marker, { sqlLive = false } = {}) {
  const cols = sqlLive ? row : null;
  const mismatch = cols?.edited_after_ocr === true || !!marker?.mismatch;
  const videoNotEvidence = cols?.evidence_kind === "none" || !!marker?.videoNotEvidence;
  const editedAt = cols?.edited_at || marker?.at || null;
  return { mismatch, videoNotEvidence, editedAt, edits: marker?.log || [] };
}

// ── DISPLAY ────────────────────────────────────────────────────────────────
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "1 Dec" this year, "1 Dec 2025" otherwise (E5). Local time. */
export function shortDate(iso, now = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const base = `${d.getDate()} ${MONTHS[d.getMonth()]}`;
  return d.getFullYear() === now.getFullYear() ? base : `${base} ${d.getFullYear()}`;
}

const show = (f, v) => {
  if (v == null || v === "") return "—";
  if (f === "splits") return "set";
  return String(v);
};

/**
 * E5 history lines, oldest first:
 *   "1 Dec · time 5.08 → 5.03 · verified → mismatch"
 * Free-text fields read "note edited". The status part only appears when the
 * status changed.
 */
export function historyLines(entries, now = new Date()) {
  return (entries || [])
    .slice()
    .sort((a, b) => String(a.at).localeCompare(String(b.at)))
    .map(e => {
      const f = DB_FIELD_TO_CLIENT[e.f] || e.f;
      const what = TEXT_ONLY.has(f) || f === "splits" || f === "datalog"
        ? `${fieldLabel(f)} edited`
        : `${fieldLabel(f)} ${show(f, e.o)} → ${show(f, e.n)}`;
      const status = e.sb && e.sa && e.sb !== e.sa ? ` · ${e.sb} → ${e.sa}` : "";
      return `${shortDate(e.at, now)} · ${what}${status}`;
    });
}

/**
 * True when the history has an entry for this field (client name; the
 * trigger's DB column names map onto it). BUG-084 h: a DA edited after the
 * run was saved loses the "✓" next to it. The marker log keeps the last 20
 * entries, so a DA edit older than that is forgotten (known limit).
 */
export function fieldEdited(entries, field) {
  return (entries || []).some(e => e && (DB_FIELD_TO_CLIENT[e.f] || e.f) === field);
}

/** run_edits rows (trigger-written) → the same entry shape as the marker log. */
export const entriesFromRows = rows => (rows || []).map(r => ({
  at: r.edited_at, f: r.field,
  o: r.old_value == null ? null : (typeof r.old_value === "string" ? r.old_value : JSON.stringify(r.old_value)),
  n: r.new_value == null ? null : (typeof r.new_value === "string" ? r.new_value : JSON.stringify(r.new_value)),
  sb: r.status_before, sa: r.status_after,
}));

// ── PUBLIC PAGES (decision VE-4, pending Darrell) ─────────────────────────
// B (Priya's recommendation, used now): visitors see "Edited {date}" plus the
// run's current status; the full history is owner-only.
// A: visitors see the full history too. To switch, set this to "full_history"
// (PublicPageSheet renders historyLines under the run).
export const PUBLIC_EDIT_VISIBILITY = "date_and_status";   // "date_and_status" | "full_history" | "none"

/** "Edited 1 Dec" for a run whose numbers were changed, else "". */
export function editedLabel(run, now = new Date()) {
  return run?.editedAt ? `Edited ${shortDate(run.editedAt, now)}` : "";
}

/** The E2 pre-save warning (copy: spec §6 E2, adapted for S1; Theo owns it). */
/**
 * BUG-097 (Theo, row 16-20): how a dialog or alert names a run, the way the
 * Edit run button does: "the {type} run from {date}", with `run.date` exactly
 * as the card shows it. "this run" when there's no date.
 */
export function runName(run) {
  return run?.date ? `the ${run.type} run from ${run.date}` : "this run";
}
export const EDIT_LOST_TEXT = "Couldn't save your changes, so the run is unchanged. Edit it again.";
export const editLostAwayText = run =>
  `Your edit to ${runName(run)} didn't save, so the run is unchanged. Edit it again on Times.`;
export const editKeptAwayText = run =>
  `Your edit to ${runName(run)} didn't save, so the run is unchanged. Your changes are still in the form on Times.`;
export const discardEditTitle = run => `Discard your changes to ${runName(run)}?`;
export const DISCARD_SCRIM_LABEL = "Close without discarding";

export const E2_LABEL = "▲ WILL LOSE VERIFIED";
export function e2Text(changes) {
  const added = (changes || []).filter(c => c.evidence);
  if (added.length && !measuredChanges(changes).length) {
    // BUG-080. Copy is Jun's placeholder; Theo owns it.
    const what = [...new Set(added.map(c => fieldLabel(c.field)))].join(" and ");
    return `You added a ${what}. An edit can't verify a run, so it saves as a mismatch and won't count as verified.`;
  }
  const removed = (changes || []).some(c => c.removed);
  const names = [...new Set(measuredChanges(changes).map(c => fieldLabel(c.field)))];
  if (removed && !names.length) return VIDEO_REMOVED_E2_TEXT;
  const list = names.length <= 1 ? (names[0] || "a measured value")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
  const text = `You changed the ${list}. It saves as a mismatch and won't count as verified.`;
  return removed ? `${text} ${VIDEO_REMOVED_E2_TAIL}` : text;
}

// BUG-094. A video-verified run losing its only link. Theo's copy
// (ux/run-edit-copy-signoff.md): says what the link does in the app without
// saying a video verifies anything (D2).
export const VIDEO_REMOVED_E2_TEXT =
  "The video link is the only thing backing this run. Without it, the run saves as a claim, and adding a link back later won't change that.";
export const VIDEO_REMOVED_E2_TAIL = "You also removed the video link, and adding one back later won't count.";
export const VIDEO_REMOVED_UNDO = "Put the video link back";
export const VIDEO_REMOVED_SAVED = "Changes saved. This run is now a claim.";

// BUG-088 (Darrell: option b). A claim that gained a video link in an edit.
// Placeholder copy, Jun; Theo owns it.
export const VIDEO_CLAIM_E2_LABEL = "▲ STAYS A CLAIM";
export const VIDEO_CLAIM_E2_TEXT =
  "You added a video link. A video supports a run but can't verify it, and an edit can't verify a run, so this run stays a claim.";
export const VIDEO_CLAIM_WORDS =
  "Claim: a video link was added in an edit. Video supports a run but can't verify it";
export const VIDEO_CLAIM_SAVED = "Changes saved. The video link doesn't verify this run, so it stays a claim.";

export const MISMATCH_LABEL = "▲ MISMATCH";
export const MISMATCH_WORDS = "Mismatch: a measured value was changed after it was verified, so it counts as a claim";
