// node --test: verified-edits S1. Editing a measured value drops verified.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  diffRun, normaliseField, runStatus, statusAfterEdit, applyEdit, applyOcrRead,
  datalogBaseline, changesSinceBaseline, parseEditMarker, serializeEditMarker,
  readEditMarker, editMarkerFor, editStateFromRow, historyLines, entriesFromRows,
  editedLabel, shortDate, e2Text, MEASURED_FIELDS, CONTEXT_FIELDS,
  evidenceAddedBy, downgradingChanges, hasEvidence, videoAddedBy,
  VIDEO_CLAIM_E2_TEXT, VIDEO_CLAIM_WORDS, videoEvidenceRemovedBy, VIDEO_REMOVED_E2_TEXT, VIDEO_REMOVED_E2_TAIL,
  fieldEdited, MISMATCH_LABEL, MISMATCH_WORDS,
  runName, EDIT_LOST_TEXT, editLostAwayText, editKeptAwayText, discardEditTitle, DISCARD_SCRIM_LABEL,
} from "./runEdits.js";

// Midday UTC so the local date is the same in every CI timezone.
const AT = "2026-12-01T12:00:00.000Z";
const NOW = new Date("2026-12-02T12:00:00.000Z");

const verifiedRun = (extra = {}) => ({
  id: "r1", date: "2026-11-30", type: "60-130", time: 5.08, mph: 131.2,
  et: null, et8th: null, trap: null, da: "-120ft", surface: "Street", fuel: "E30",
  tires: "PS4S", note: "", videoUrl: "", tuneType: "",
  splits: { "60_70": 0.51, "60_130": 5.08 }, datalog: null, ...extra,
});
// What the edit form holds: strings, as the inputs give them.
const formOf = run => ({
  ...run,
  time: run.time == null ? "" : String(run.time),
  mph: run.mph == null ? "" : String(run.mph),
  et: run.et == null ? "" : String(run.et),
  et8th: run.et8th == null ? "" : String(run.et8th),
  trap: run.trap == null ? "" : String(run.trap),
});

test("measured and context fields match the spec's lists", () => {
  assert.deepEqual(MEASURED_FIELDS.sort(), ["date", "et", "et8th", "mph", "splits", "time", "trap", "type"]);
  for (const f of ["da", "surface", "fuel", "tires", "note", "videoUrl"]) assert.ok(CONTEXT_FIELDS.includes(f), f);
});

test("normalising: typing slop and string/number round-trips are not edits", () => {
  assert.equal(normaliseField("time", "5.03"), normaliseField("time", 5.030));
  assert.equal(normaliseField("time", "5.03s"), "5.03");
  assert.notEqual(normaliseField("time", "5.075"), normaliseField("time", 5.08), "no rounding tolerance before S2's snap");
  assert.equal(normaliseField("mph", "131.20"), normaliseField("mph", 131.2));
  assert.equal(normaliseField("time", ""), normaliseField("time", null));
  assert.equal(normaliseField("splits", { b: 1, a: 2 }), normaliseField("splits", { a: 2.0, b: "1" }));
  assert.equal(diffRun(verifiedRun(), formOf(verifiedRun())).length, 0, "an untouched form is no change");
});

test("diff: one entry per changed field, measured flagged", () => {
  const d = diffRun(verifiedRun(), formOf(verifiedRun({ time: 5.03, fuel: "93" })));
  assert.deepEqual(d.map(x => [x.field, x.from, x.to, x.measured]), [
    ["time", "5.08", "5.03", true],
    ["fuel", "E30", "93", false],
  ]);
});

test("status: evidence → verified, none → unverified, flag → mismatch", () => {
  assert.equal(runStatus(verifiedRun()), "verified");
  assert.equal(runStatus(verifiedRun({ splits: {} })), "unverified");
  assert.equal(runStatus(verifiedRun({ splits: {}, datalog: { parsed: true } })), "verified");
  assert.equal(runStatus(verifiedRun({ mismatch: true })), "mismatch");
  assert.equal(runStatus(null), "unverified");
});

test("rule 1: a measured change on a verified run → mismatch (AC2, BUG-005)", () => {
  const { run, statusBefore, statusAfter, diff } = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03 })), AT);
  assert.equal(statusBefore, "verified");
  assert.equal(statusAfter, "mismatch");
  assert.equal(run.mismatch, true);
  assert.equal(run.id, "r1", "same row id (rule 5)");
  assert.equal(run.editedAt, AT);
  assert.equal(runStatus(run), "mismatch", "splits are still there, but they no longer verify it");
  assert.equal(diff.length, 1);
});

test("every measured field downgrades a verified run", () => {
  const changes = { time: 5.0, mph: 140, trap: 120, et: 9.9, et8th: 6.1, splits: { "60_70": 0.4 }, type: "0-60", date: "2026-11-29" };
  for (const [f, v] of Object.entries(changes)) {
    const { statusAfter } = applyEdit(verifiedRun(), formOf(verifiedRun({ [f]: v })), AT);
    assert.equal(statusAfter, "mismatch", f);
  }
});

test("AC3: context-only edits keep the status and don't set 'Edited'", () => {
  const { run, statusAfter } = applyEdit(verifiedRun(), formOf(verifiedRun({ note: "launch at 3k", fuel: "E40", tires: "MPS4S" })), AT);
  assert.equal(statusAfter, "verified");
  assert.equal(run.mismatch, false);
  assert.equal(run.editedAt, null);
  assert.equal(run.edits.length, 3, "still in the owner's history");
});

test("AC4: run type 0-60 → 60-130 on an imported run drops it (BUG-026)", () => {
  const before = verifiedRun({ type: "0-60", time: 3.1 });
  assert.equal(applyEdit(before, formOf({ ...before, type: "60-130" }), AT).statusAfter, "mismatch");
});

test("an unverified run stays unverified; a mismatch stays a mismatch (rule 2)", () => {
  const claim = verifiedRun({ splits: {} });
  assert.equal(applyEdit(claim, formOf({ ...claim, time: 4.0 }), AT).statusAfter, "unverified");
  const mm = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03 })), AT).run;
  const back = applyEdit(mm, formOf({ ...mm, time: 5.08 }), "2026-12-01T13:00:00.000Z");
  assert.equal(back.statusAfter, "mismatch", "changing it back doesn't restore verified before S4");
  assert.equal(statusAfterEdit("mismatch", []), "mismatch");
});

test("a save with no changes changes nothing", () => {
  const r = verifiedRun();
  const out = applyEdit(r, formOf(r), AT);
  assert.equal(out.diff.length, 0);
  assert.equal(out.run, r);
});

test("free text never goes into the history values", () => {
  const { run } = applyEdit(verifiedRun(), formOf(verifiedRun({ note: "at Dave's on Elm St", videoUrl: "https://x" })), AT);
  for (const e of run.edits) { assert.equal(e.o, null); assert.equal(e.n, null); }
});

// ── New-run form: the evidence baseline ─────────────────────────────────────
const blankForm = { date: "2026-12-01", type: "60-130", time: "7.50", mph: "", et8th: "", et: "", trap: "", da: "", surface: "Street", fuel: "", tires: "", note: "", videoUrl: "", splits: {}, tuneType: "", datalog: null };

test("BUG-006: a read with no time clears the typed time", () => {
  const { form } = applyOcrRead(blankForm, { type: "60-130", time: null, splits: { "60_70": "0.51s" } });
  assert.equal(form.time, "");
  assert.deepEqual(form.splits, { "60_70": 0.51 });
});

test("BUG-006: typing a time after a read with no time is a mismatch", () => {
  const { form, baseline } = applyOcrRead(blankForm, { type: "60-130", time: null, splits: { "60_70": 0.51 } });
  assert.equal(changesSinceBaseline(baseline, form).length, 0);
  const typed = { ...form, time: "4.90" };
  assert.deepEqual(changesSinceBaseline(baseline, typed).map(c => c.field), ["time"]);
});

test("BUG-005: editing the read time before saving is a mismatch; context isn't", () => {
  const { form, baseline } = applyOcrRead(blankForm, { type: "60-130", time: "5.08", mph: "131.2", splits: { "60_130": 5.08 } });
  assert.equal(form.time, "5.08");
  assert.equal(changesSinceBaseline(baseline, { ...form, fuel: "E30", note: "x" }).length, 0);
  assert.equal(changesSinceBaseline(baseline, { ...form, time: "5.080" }).length, 0, "same value, different typing");
  assert.equal(changesSinceBaseline(baseline, { ...form, time: "5.075" }).length, 1, "half a hundredth is still an edit");
  assert.deepEqual(changesSinceBaseline(baseline, { ...form, time: "4.90" }).map(c => c.field), ["time"]);
});

test("BUG-026: changing type after an import is a mismatch", () => {
  const { form, baseline } = applyOcrRead(blankForm, { type: "60-130", time: "5.08", splits: { "60_130": 5.08 } });
  assert.deepEqual(changesSinceBaseline(baseline, { ...form, type: "1/4 Mile" }).map(c => c.field), ["type"]);
});

test("date counts only when the screenshot showed one", () => {
  const noDate = applyOcrRead(blankForm, { type: "60-130", time: "5.08" });
  assert.equal(changesSinceBaseline(noDate.baseline, { ...noDate.form, date: "2026-11-01" }).length, 0);
  const withDate = applyOcrRead(blankForm, { type: "60-130", time: "5.08", date: "2026-11-30" });
  assert.equal(withDate.form.date, "2026-11-30");
  assert.deepEqual(changesSinceBaseline(withDate.baseline, { ...withDate.form, date: "2026-11-01" }).map(c => c.field), ["date"]);
});

test("an unknown run type from the reader is ignored, not stored", () => {
  assert.equal(applyOcrRead(blankForm, { type: "drag race lol", time: "5" }).form.type, "60-130");
});

test("datalog baseline: its 60-130 and splits", () => {
  const form = { ...blankForm, time: "9.24", type: "60-130", splits: { "60_130": 9.24 } };
  const b = datalogBaseline(form);
  assert.equal(changesSinceBaseline(b, form).length, 0);
  assert.deepEqual(changesSinceBaseline(b, { ...form, time: "8.24" }).map(c => c.field), ["time"]);
});

test("no baseline, no changes", () => {
  assert.deepEqual(changesSinceBaseline(null, blankForm), []);
});

// ── Note marker ────────────────────────────────────────────────────────────
test("marker round-trips and is one line", () => {
  const { run } = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03 })), AT);
  const line = serializeEditMarker(editMarkerFor(run));
  assert.ok(!line.includes("\n"));
  const back = parseEditMarker(line);
  assert.equal(back.mismatch, true);
  assert.equal(back.at, AT);
  assert.equal(back.log.length, 1);
  assert.equal(readEditMarker(`hello\n__splits__:{}\n${line}`).mismatch, true);
});

test("marker: malformed or missing reads as no edit; never edited writes nothing", () => {
  assert.equal(parseEditMarker("__edit__:{nope"), null);
  assert.equal(parseEditMarker("note text"), null);
  assert.equal(readEditMarker(""), null);
  assert.equal(editMarkerFor(verifiedRun()), null);
  assert.equal(serializeEditMarker(null), "");
});

test("a forged marker can't verify anything: it only ever says mismatch", () => {
  const forged = parseEditMarker('__edit__:{"mm":false,"status":"verified"}');
  const claim = { ...verifiedRun({ splits: {} }), ...editStateFromRow({}, forged) };
  assert.equal(runStatus(claim), "unverified");
});

test("DB columns win when the trigger has run; either source can only downgrade", () => {
  const LIVE = { sqlLive: true };
  assert.equal(editStateFromRow({ edited_after_ocr: true }, null, LIVE).mismatch, true);
  assert.equal(editStateFromRow({ edited_after_ocr: false }, { mismatch: true }, LIVE).mismatch, true);
  assert.equal(editStateFromRow({ edited_after_ocr: false }, { mismatch: true }).mismatch, true);
  assert.equal(editStateFromRow({ edited_at: AT }, null, LIVE).editedAt, AT);
  assert.equal(editStateFromRow({}, null).mismatch, false, "no columns, no marker: unchanged behaviour");
});

// ── Display ────────────────────────────────────────────────────────────────
test("E5 history lines", () => {
  const { run } = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03, fuel: "93" })), AT);
  assert.deepEqual(historyLines(run.edits, NOW), [
    "1 Dec · time 5.08 → 5.03 · verified → mismatch",
    "1 Dec · fuel E30 → 93 · verified → mismatch",
  ]);
  const ctx = applyEdit(verifiedRun(), formOf(verifiedRun({ note: "x" })), AT).run;
  assert.deepEqual(historyLines(ctx.edits, NOW), ["1 Dec · note edited"]);
});

test("history from run_edits rows (DB column names)", () => {
  const rows = [
    { edited_at: "2026-12-01T13:00:00Z", field: "run_type", old_value: "0-60", new_value: "60-130", status_before: "verified", status_after: "mismatch" },
    { edited_at: "2026-12-01T12:00:00Z", field: "time_val", old_value: 5.08, new_value: 5.03, status_before: "verified", status_after: "mismatch" },
  ];
  assert.deepEqual(historyLines(entriesFromRows(rows), NOW), [
    "1 Dec · time 5.08 → 5.03 · verified → mismatch",
    "1 Dec · run type 0-60 → 60-130 · verified → mismatch",
  ]);
});

test("public label: 'Edited {date}' only after a measured edit", () => {
  assert.equal(editedLabel({ editedAt: AT }, NOW), "Edited 1 Dec");
  assert.equal(editedLabel({ editedAt: null }), "");
  assert.equal(shortDate("2025-06-15T12:00:00Z", NOW), "15 Jun 2025");
  assert.equal(shortDate("garbage"), "");
});

test("E2 copy names what changed", () => {
  assert.equal(e2Text([{ field: "time", measured: true }]),
    "You changed the time. It saves as a mismatch and won't count as verified.");
  assert.equal(e2Text([{ field: "time", measured: true }, { field: "mph", measured: true }, { field: "type", measured: true }, { field: "fuel", measured: false }]),
    "You changed the time, mph and run type. It saves as a mismatch and won't count as verified.");
});

// ── BUG-080: an edit never raises a run's status ───────────────────────────
const claimRun = (extra = {}) => verifiedRun({ splits: {}, time: 9.6, mph: 130, ...extra });

test("BUG-080/088: claim + new time + video link stays a claim, never verified", () => {
  const before = claimRun();
  assert.equal(hasEvidence(before), false);
  const out = applyEdit(before, formOf(claimRun({ time: 8.8, videoUrl: "https://example.com/x" })), AT);
  assert.equal(out.statusBefore, "unverified");
  assert.equal(out.statusAfter, "unverified", "a claim, not verified and not a mismatch");
  assert.equal(out.run.mismatch, false);
  assert.equal(out.run.videoNotEvidence, true);
  assert.equal(hasEvidence(out.run), false, "the added video isn't evidence");
  assert.equal(runStatus(out.run), "unverified", "what's displayed");
  for (const e of out.run.edits) { assert.equal(e.sb, "unverified"); assert.equal(e.sa, runStatus(out.run)); }
});

test("BUG-088: adding only a video link to a claim keeps it a claim, never a mismatch", () => {
  const out = applyEdit(claimRun(), formOf(claimRun({ videoUrl: "https://example.com/x" })), AT);
  assert.equal(out.statusAfter, "unverified");
  assert.equal(out.run.mismatch, false);
  assert.equal(out.run.videoNotEvidence, true);
  assert.equal(out.run.editedAt, null, "VE-4: not dated");
  assert.deepEqual(historyLines(out.run.edits, NOW), ["1 Dec · video link edited"], "no status change to report");
  assert.equal(statusAfterEdit("unverified", [], true), "mismatch", "log evidence added by an edit still is");
  assert.equal(statusAfterEdit("unverified", [], false), "unverified");
});

test("VE-4: a claim that only gains a video shows no 'Edited'; history and \"nv\" keep it", () => {
  const before = claimRun({ editedAt: null });
  const out = applyEdit(before, formOf(claimRun({ videoUrl: "https://example.com/x" })), AT);
  assert.equal(out.run.editedAt, null, "editedAt unchanged");
  assert.equal(editedLabel(out.run, NOW), "", "no public 'Edited {date}'");
  assert.equal(out.run.videoNotEvidence, true);
  assert.equal(runStatus(out.run), "unverified", "still a CLAIM");
  assert.deepEqual(out.run.edits.map(e => [e.f, e.at, e.sb, e.sa]), [["videoUrl", AT, "unverified", "unverified"]]);
  // A claim dated by an earlier measured edit keeps that date, not the video's.
  const earlier = "2026-11-20T12:00:00.000Z";
  const dated = applyEdit(claimRun({ editedAt: earlier }), formOf(claimRun({ editedAt: earlier, videoUrl: "https://v" })), AT).run;
  assert.equal(dated.editedAt, earlier);
  // The marker round-trip keeps "nv" and the log, still with no date.
  const m = parseEditMarker(serializeEditMarker(editMarkerFor(out.run)));
  assert.equal(m.videoNotEvidence, true);
  assert.equal(m.at, null);
  assert.equal(m.log.length, 1);
  assert.equal(editStateFromRow({}, m).editedAt, null);
  // A measured change in the same save is still dated.
  assert.equal(applyEdit(before, formOf(claimRun({ videoUrl: "https://v", time: 9.0 })), AT).run.editedAt, AT);
});

test("BUG-088: the flag is sticky; removing the link leaves a plain claim, re-adding can't verify", () => {
  const added = applyEdit(claimRun(), formOf(claimRun({ videoUrl: "https://example.com/x" })), AT).run;
  const removed = applyEdit(added, formOf({ ...added, videoUrl: "" }), AT).run;
  assert.equal(removed.videoNotEvidence, true);
  assert.equal(runStatus(removed), "unverified");
  assert.equal(removed.mismatch, false);
  const readded = applyEdit(removed, formOf({ ...removed, videoUrl: "https://example.com/y" }), AT).run;
  assert.equal(runStatus(readded), "unverified");
  // It survives a reload through the note marker, and through the SQL column.
  const m = parseEditMarker(serializeEditMarker(editMarkerFor(removed)));
  assert.equal(m.videoNotEvidence, true);
  assert.equal(editStateFromRow({}, m).videoNotEvidence, true);
  const LIVE = { sqlLive: true };
  assert.equal(editStateFromRow({ evidence_kind: "none" }, null, LIVE).videoNotEvidence, true);
  assert.equal(editStateFromRow({ evidence_kind: null }, null, LIVE).videoNotEvidence, false);
  assert.equal(runStatus({ ...claimRun({ videoUrl: "https://v" }), ...editStateFromRow({ evidence_kind: "none" }, null, LIVE) }), "unverified");
});

// ── BUG-092: evidence_kind is only read once the SQL is live ───────────────
test("BUG-092: flag off, a pre-existing evidence_kind = 'none' doesn't demote a video-verified run", () => {
  const videoRun = claimRun({ videoUrl: "https://example.com/v" });
  assert.equal(runStatus(videoRun), "verified", "fixture: a video run is verified");
  const row = { evidence_kind: "none", edited_after_ocr: null, edited_at: null };
  for (const opts of [undefined, {}, { sqlLive: false }]) {
    const st = editStateFromRow(row, null, opts);
    assert.equal(st.videoNotEvidence, false, `opts=${JSON.stringify(opts)}`);
    const shown = { ...videoRun, ...st };
    assert.equal(runStatus(shown), "verified");
    assert.equal(shown.mismatch, false);
    assert.equal(editedLabel(shown, NOW), "", "no 'Edited' label either");
  }
  // A brand-new video run read back from a table whose column defaults to 'none'.
  assert.equal(runStatus({ ...videoRun, ...editStateFromRow({ evidence_kind: "none" }, null) }), "verified");
});

test("BUG-092: flag off, the note marker's nv still decides (BUG-088 keeps working)", () => {
  const added = applyEdit(claimRun(), formOf(claimRun({ videoUrl: "https://example.com/x" })), AT).run;
  const m = parseEditMarker(serializeEditMarker(editMarkerFor(added)));
  for (const ek of [null, undefined, "none", "video"]) {
    const st = editStateFromRow({ evidence_kind: ek }, m);
    assert.equal(st.videoNotEvidence, true, `evidence_kind=${ek}`);
    assert.equal(runStatus({ ...added, ...st }), "unverified");
  }
  // A marker without nv (a measured edit) never sets it on its own.
  assert.equal(editStateFromRow({ evidence_kind: "none" }, { mismatch: true, at: AT, log: [] }).videoNotEvidence, false);
});

test("BUG-092: flag on, evidence_kind = 'none' behaves exactly as before", () => {
  const videoRun = claimRun({ videoUrl: "https://example.com/v" });
  const st = editStateFromRow({ evidence_kind: "none" }, null, { sqlLive: true });
  assert.equal(st.videoNotEvidence, true);
  assert.equal(runStatus({ ...videoRun, ...st }), "unverified");
  assert.equal(editStateFromRow({ evidence_kind: "video" }, null, { sqlLive: true }).videoNotEvidence, false);
  assert.equal(editStateFromRow({ evidence_kind: null }, { videoNotEvidence: true }, { sqlLive: true }).videoNotEvidence, true);
  // The trigger's other columns count too once the SQL is live (BUG-095).
  assert.equal(editStateFromRow({ edited_after_ocr: true }, null, { sqlLive: true }).mismatch, true);
  assert.equal(editStateFromRow({ edited_at: AT }, null, { sqlLive: true }).editedAt, AT);
});

// ── BUG-095: edited_after_ocr / edited_at are only read once the SQL is live ─
test("BUG-095: flag off, a pre-existing edited_after_ocr = true doesn't make a run a mismatch", () => {
  const logRun = verifiedRun();
  assert.equal(runStatus(logRun), "verified", "fixture: a datalog run is verified");
  for (const opts of [undefined, {}, { sqlLive: false }]) {
    const st = editStateFromRow({ edited_after_ocr: true }, null, opts);
    assert.equal(st.mismatch, false, `opts=${JSON.stringify(opts)}`);
    assert.equal(runStatus({ ...logRun, ...st }), "verified");
  }
});

test("BUG-095: flag off, a pre-existing edited_at (or a now() default) shows no 'Edited' label", () => {
  for (const opts of [undefined, {}, { sqlLive: false }]) {
    const st = editStateFromRow({ edited_at: "2025-12-31T12:00:00.000Z" }, null, opts);
    assert.equal(st.editedAt, null, `opts=${JSON.stringify(opts)}`);
    assert.equal(editedLabel({ ...verifiedRun(), ...st }, NOW), "");
  }
});

test("BUG-095: flag off, the __edit__ marker alone decides mismatch and the date", () => {
  const edited = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03 })), AT).run;
  const m = parseEditMarker(serializeEditMarker(editMarkerFor(edited)));
  // Whatever the columns hold, the marker's state comes through unchanged.
  for (const row of [{}, { edited_after_ocr: false, edited_at: null }, { edited_after_ocr: true, edited_at: "2020-01-01T00:00:00Z" }]) {
    const st = editStateFromRow(row, m);
    assert.equal(st.mismatch, true);
    assert.equal(st.editedAt, AT);
    assert.equal(runStatus({ ...edited, ...st }), "mismatch");
  }
  // A genuine, never-edited row: identical with the flag off, columns or not.
  assert.deepEqual(editStateFromRow({ edited_after_ocr: true, edited_at: AT, evidence_kind: "none" }, null),
    { mismatch: false, videoNotEvidence: false, editedAt: null, edits: [] });
});

test("BUG-092: every editStateFromRow call in App.jsx passes the SQL flag", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  const calls = app.match(/editStateFromRow\([^)]*\)/g) || [];
  assert.equal(calls.length, 4);
  for (const c of calls) assert.ok(c.includes("{ sqlLive: VERIFIED_EDITS_SQL }"), c);
});

test("BUG-088: an unflagged run writes the same marker as before (no nv key)", () => {
  assert.ok(!serializeEditMarker({ mismatch: true, at: AT, log: [] }).includes('"nv"'));
  assert.equal(serializeEditMarker(null), "");
  assert.equal(serializeEditMarker({ videoNotEvidence: true }).startsWith("__edit__:"), true);
});

test("BUG-080: history status always equals the displayed status", () => {
  const cases = [
    [verifiedRun(), verifiedRun({ fuel: "E40" })],
    [verifiedRun(), verifiedRun({ time: 5.0 })],
    [claimRun(), claimRun({ time: 9.0 })],
    [claimRun(), claimRun({ videoUrl: "https://v" })],
    [claimRun(), claimRun({ videoUrl: "https://v", time: 8.8 })],
    [verifiedRun({ splits: {}, videoUrl: "https://v" }), verifiedRun({ splits: {}, videoUrl: "" })],
    [verifiedRun({ splits: {}, videoUrl: "https://v" }), verifiedRun({ splits: {}, videoUrl: "https://w" })],
  ];
  const rank = { mismatch: 0, unverified: 1, verified: 2 };
  for (const [b, a] of cases) {
    const out = applyEdit(b, formOf(a), AT);
    assert.equal(out.statusAfter, runStatus(out.run));
    for (const e of out.run.edits) assert.equal(e.sa, runStatus(out.run));
    if (out.statusBefore !== "verified") assert.ok(rank[out.statusAfter] <= rank[out.statusBefore], "never raised");
  }
});

test("BUG-080/089: a verified run keeps its status when a video link is added or changed", () => {
  const out = applyEdit(verifiedRun(), formOf(verifiedRun({ videoUrl: "https://v" })), AT);
  assert.equal(out.statusAfter, "verified");
  assert.equal(out.run.videoNotEvidence, false);
  assert.equal(out.run.editedAt, null, "a context edit isn't dated");
  assert.equal(evidenceAddedBy(verifiedRun(), verifiedRun({ videoUrl: "https://v" })), false);
  assert.equal(videoAddedBy(verifiedRun(), verifiedRun({ videoUrl: "https://v" })), false);
  assert.deepEqual(downgradingChanges(verifiedRun(), formOf(verifiedRun({ videoUrl: "https://v" }))), [], "no E2");
  const dl = verifiedRun({ splits: {}, datalog: { parsed: true } });
  assert.equal(applyEdit(dl, formOf({ ...dl, videoUrl: "https://v" }), AT).statusAfter, "verified");
});

test("BUG-088: a video added to a claim isn't a downgrade; E2 copy never says it was verified", () => {
  const before = claimRun();
  const form = formOf(claimRun({ videoUrl: "https://example.com/x" }));
  assert.deepEqual(downgradingChanges(before, form), [], "not E2's 'will lose verified'");
  assert.equal(videoAddedBy(before, form), true);
  // "  " is truthy to runProof, so it's flagged too: it can never verify.
  const blank = applyEdit(before, formOf(claimRun({ videoUrl: "  " })), AT).run;
  assert.equal(runStatus(blank), "unverified");
  assert.equal(videoAddedBy(claimRun({ mismatch: true }), form), false, "a mismatch stays a mismatch");
  assert.ok(!/lose verified|was verified|mismatch/i.test(VIDEO_CLAIM_E2_TEXT), VIDEO_CLAIM_E2_TEXT);
  assert.ok(!/was verified|changed after/i.test(VIDEO_CLAIM_WORDS));
  assert.deepEqual(downgradingChanges(before, formOf(claimRun({ time: 9.0 }))), [], "a claim's time edit doesn't warn");
  assert.deepEqual(downgradingChanges(verifiedRun(), formOf(verifiedRun({ time: 5.0 }))).map(c => c.field), ["time"]);
});

test("BUG-080: splits added to a claim by a direct write still read as a mismatch", () => {
  const out = applyEdit(claimRun(), { ...formOf(claimRun()), splits: { "60_130": 8.1 } }, AT);
  assert.equal(out.statusAfter, "mismatch");
  assert.deepEqual(downgradingChanges(claimRun(), { ...formOf(claimRun()), splits: { "60_130": 8.1 } }).map(c => c.field), ["splits"]);
});

test("BUG-087: readEditMarker trusts only the trailing block, last match wins", () => {
  const typed = '__edit__:{"mm":false,"at":null,"log":[]}';
  const real = serializeEditMarker({ mismatch: true, at: AT, log: [] });
  assert.equal(readEditMarker(`${real}\nuser text`), null, "a marker above user text is text");
  assert.equal(readEditMarker(`note\n${typed}\n${real}`).mismatch, true, "last match");
  assert.equal(readEditMarker(`note\n${real}\n${typed}`).mismatch, false, "last match, either way");
});

// ── BUG-082: a second evidence source adds to the first one's baseline ─────
test("BUG-082: Dragy import, typed mph and time, then a datalog: mph is still a mismatch", () => {
  const { form, baseline } = applyOcrRead(blankForm, { type: "60-130", time: "8.87", mph: "130.0", splits: { "60_130": 8.87, "60_70": 0.6 } });
  const typed = { ...form, mph: "140", time: "8.10" };
  assert.deepEqual(changesSinceBaseline(baseline, typed).map(c => c.field).sort(), ["mph", "time"]);
  // What attachDatalog does: the log overwrites type/time and merges splits.
  const afterLog = { ...typed, time: "8.75", type: "60-130", splits: { ...typed.splits, "60_130": 8.75 } };
  const merged = datalogBaseline(afterLog, baseline);
  assert.deepEqual(changesSinceBaseline(merged, afterLog).map(c => c.field), ["mph"], "E2 stays: the typed mph");
  assert.equal(merged.values.mph, "130.0", "Undo puts the screenshot's mph back");
  assert.equal(merged.values.time, "8.75");
  assert.ok(merged.fields.includes("mph") && merged.fields.includes("time"));
});

test("BUG-082: a datalog alone still vouches only for type, time and splits", () => {
  const f = { ...blankForm, time: "5.08", mph: "131", splits: { "60_130": 5.08 } };
  const b = datalogBaseline(f);
  assert.deepEqual(b.fields, ["type", "time", "splits"]);
  assert.equal(changesSinceBaseline(b, { ...f, mph: "140" }).length, 0);
  assert.deepEqual(changesSinceBaseline(b, { ...f, time: "5.0" }).map(c => c.field), ["time"]);
});

// ── BUG-083: no new failed requests before the SQL / Phase B ───────────────
test("BUG-083: run_edits and the edited_at columns are only asked for once the SQL is live", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  assert.ok(app.includes('const VERIFIED_EDITS_SQL = import.meta.env.VITE_VERIFIED_EDITS_SQL === "1";'));
  const hist = app.slice(app.indexOf("function loadRunHistory"), app.indexOf("const historyFor"));
  assert.ok(hist.indexOf("if (!VERIFIED_EDITS_SQL || !authUser) return;") < hist.indexOf('sb.from("run_edits")'),
    "history read only for a signed-in user, with the SQL live");
  const runEditsCalls = app.split('sb.from("run_edits")').length - 1;
  assert.equal(runEditsCalls, 1, "loadRunHistory is the only run_edits read");
  const edited = app.indexOf('select("id,edited_at,edited_after_ocr")');
  assert.ok(edited > 0 && /VERIFIED_EDITS_SQL\s*\?\s*sb\.from\("runs"\)\.$/.test(app.slice(0, edited)),
    "the community edited_at read is behind the flag");
});

// ── BUG-093 (a): the edit marker, the same rule ─────────────────────────────
test("BUG-093 a: an __edit__ line with NUL or a lone surrogate is skipped, like jsonb skips it", () => {
  const NUL = String.fromCharCode(0), HI = String.fromCharCode(0xd800);
  assert.equal(parseEditMarker("__edit__:" + JSON.stringify({ mm: true, at: null, log: [{ f: "fuel", o: NUL }] })), null);
  assert.equal(parseEditMarker("__edit__:" + JSON.stringify({ mm: true, x: HI })), null);
  // The earlier, readable marker still wins in readEditMarker (SQL: last parseable).
  const note = "__edit__:" + JSON.stringify({ mm: true, at: null, log: [] }) +
    "\n__edit__:" + JSON.stringify({ mm: false, x: NUL });
  assert.equal(readEditMarker(note).mismatch, true);
});

test("BUG-093 a: a stray character in a logged value can't make a mismatch unreadable", () => {
  const NUL = String.fromCharCode(0), HI = String.fromCharCode(0xd800);
  const edited = applyEdit(verifiedRun(), formOf(verifiedRun({ time: 5.03, fuel: "E30" + HI, tires: "x" + NUL })), AT).run;
  assert.equal(runStatus(edited), "mismatch");
  const m = parseEditMarker(serializeEditMarker(editMarkerFor(edited)));
  assert.ok(m, "the marker still parses");
  assert.equal(m.mismatch, true);
});

// ── BUG-094: removing a video-verified run's only link warns first ─────────
test("BUG-094: removing the only video link of a video-verified run is an E2 change", () => {
  const videoRun = claimRun({ videoUrl: "https://example.com/slip" });
  assert.equal(runStatus(videoRun), "verified", "fixture: verified by video");
  const form = formOf({ ...videoRun, videoUrl: "" });
  assert.equal(videoEvidenceRemovedBy(videoRun, form), true);
  const changes = downgradingChanges(videoRun, form);
  assert.deepEqual(changes.map(c => [c.field, !!c.removed, c.measured]), [["videoUrl", true, false]]);
  assert.equal(e2Text(changes), VIDEO_REMOVED_E2_TEXT);
  // D2: a video supports a run but can't verify it, so the copy never says it did.
  assert.ok(!/evidence|verif/i.test(VIDEO_REMOVED_E2_TEXT), VIDEO_REMOVED_E2_TEXT);
  assert.ok(!/evidence|verif/i.test(VIDEO_REMOVED_E2_TAIL), VIDEO_REMOVED_E2_TAIL);
  // The save does what the warning says: a claim, and re-adding can't verify it.
  const saved = applyEdit(videoRun, form, AT);
  assert.equal(saved.statusAfter, "unverified");
  const readded = applyEdit(saved.run, formOf({ ...saved.run, videoUrl: "https://example.com/slip" }), AT).run;
  assert.equal(runStatus(readded), "unverified");
});

test("BUG-094: a measured change plus the removal names both", () => {
  const videoRun = claimRun({ videoUrl: "https://example.com/slip" });
  const changes = downgradingChanges(videoRun, formOf({ ...videoRun, time: 9.1, videoUrl: "" }));
  assert.deepEqual(changes.map(c => c.field), ["time", "videoUrl"]);
  assert.equal(e2Text(changes),
    `You changed the time. It saves as a mismatch and won't count as verified. ${VIDEO_REMOVED_E2_TAIL}`);
});

test("BUG-094: no warning when the video wasn't the only evidence, or the run wasn't verified by it", () => {
  // Datalog/splits run with a video: removing the video keeps it verified.
  const both = verifiedRun({ videoUrl: "https://example.com/slip" });
  assert.equal(videoEvidenceRemovedBy(both, formOf({ ...both, videoUrl: "" })), false);
  assert.deepEqual(downgradingChanges(both, formOf({ ...both, videoUrl: "" })), []);
  // A claim whose video was added in an edit (nv): it was never verified by it.
  const nv = claimRun({ videoUrl: "https://example.com/x", videoNotEvidence: true });
  assert.equal(downgradingChanges(nv, formOf({ ...nv, videoUrl: "" })).length, 0);
  // A mismatch run: already a claim.
  const mm = claimRun({ videoUrl: "https://example.com/x", mismatch: true });
  assert.equal(downgradingChanges(mm, formOf({ ...mm, videoUrl: "" })).length, 0);
  // Changing the link to another link isn't a removal (status unchanged).
  const videoRun = claimRun({ videoUrl: "https://example.com/slip" });
  assert.deepEqual(downgradingChanges(videoRun, formOf({ ...videoRun, videoUrl: "https://example.com/other" })), []);
  // Unchanged form: nothing.
  assert.deepEqual(downgradingChanges(videoRun, formOf(videoRun)), []);
});

// ── BUG-084 (h): an edited DA loses its tick ───────────────────────────────
test("BUG-084 h: fieldEdited finds a DA edit in the marker log and in run_edits rows", () => {
  const edited = applyEdit(verifiedRun(), formOf(verifiedRun({ da: "300ft" })), AT).run;
  assert.equal(runStatus(edited), "verified", "DA is context");
  assert.equal(fieldEdited(edited.edits, "da"), true);
  assert.equal(fieldEdited(edited.edits, "fuel"), false);
  assert.equal(fieldEdited(verifiedRun().edits, "da"), false, "never edited");
  assert.equal(fieldEdited(entriesFromRows([{ edited_at: AT, field: "da", old_value: "1", new_value: "2" }]), "da"), true);
  assert.equal(fieldEdited(entriesFromRows([{ edited_at: AT, field: "video_url" }]), "videoUrl"), true);
  assert.equal(fieldEdited(null, "da"), false);
});

// ── BUG-098 b: one name for screenshot-read evidence ─────────────────────────
// runProof lives in App.jsx; load its exact source and run it.
function loadRunProof() {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  const start = app.indexOf("function runProof(");
  const end = app.indexOf("\n}\n", start) + 2;
  assert.ok(start > 0 && end > start);
  return new Function("MISMATCH_LABEL", "MISMATCH_WORDS", "VIDEO_CLAIM_WORDS",
    `${app.slice(start, end)}; return runProof;`)(MISMATCH_LABEL, MISMATCH_WORDS, VIDEO_CLAIM_WORDS);
}

test("BUG-098 b: a run with Dragy splits and no datalog is 'Verified by Dragy screenshot'", () => {
  const runProof = loadRunProof();
  const base = { type: "60-130", time: 8.5 };
  const dragy = runProof({ ...base, splits: { "60-100": 3.1 } });
  assert.equal(dragy.proven, true);
  assert.equal(dragy.label, "✓ LOG");
  assert.equal(dragy.words, "Verified by Dragy screenshot");
  // hasDatalog keeps its meaning (datalog OR splits) for other callers.
  assert.equal(dragy.hasDatalog, true);
  assert.equal(dragy.hasSplits, true);
  // A datalog run (with or without parsed splits) still says datalog.
  assert.equal(runProof({ ...base, datalog: { name: "x.csv" }, splits: { "60-100": 3.1 } }).words, "Verified by datalog");
  assert.equal(runProof({ ...base, datalog: { name: "x.csv" } }).words, "Verified by datalog");
  assert.equal(runProof({ ...base, datalog: { name: "x.csv" } }).hasSplits, false);
  // Video only: unchanged.
  assert.equal(runProof({ ...base, videoUrl: "https://example.com/v" }).words, "Verified by time slip");
  // Not proven: the screenshot never says verified.
  assert.ok(!/Verified/.test(runProof({ ...base, splits: { "60-100": 3.1 } }, { unchecked: true }).words));
  // The edit form names the same source for the same run.
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  assert.ok(app.includes("The splits read from this run's Dragy screenshot can't be changed here."));
});

// ── BUG-097 copy (Theo, rows 16-23) ──────────────────────────────────────────
test("BUG-097: dialogs and alerts name a run by type and date, or 'this run'", () => {
  const run = { type: "60-130", date: "2026-08-10" };
  assert.equal(runName(run), "the 60-130 run from 2026-08-10");
  assert.equal(runName({ type: "60-130", date: "" }), "this run");
  assert.equal(runName(null), "this run");
  // Row 16 (and acceptance 1-2).
  assert.equal(discardEditTitle(run), "Discard your changes to the 60-130 run from 2026-08-10?");
  assert.equal(discardEditTitle({ type: "60-130" }), "Discard your changes to this run?");
  // Row 19: changes kept.
  assert.equal(editKeptAwayText(run),
    "Your edit to the 60-130 run from 2026-08-10 didn't save, so the run is unchanged. Your changes are still in the form on Times.");
  // Row 20: changes lost.
  assert.equal(editLostAwayText(run),
    "Your edit to the 60-130 run from 2026-08-10 didn't save, so the run is unchanged. Edit it again on Times.");
  assert.equal(editLostAwayText({ type: "1/4 Mile" }),
    "Your edit to this run didn't save, so the run is unchanged. Edit it again on Times.");
  // Row 22: in-form text for the lost branch.
  assert.equal(EDIT_LOST_TEXT, "Couldn't save your changes, so the run is unchanged. Edit it again.");
  assert.equal(DISCARD_SCRIM_LABEL, "Close without discarding");
});

test("BUG-097: App uses the signed-off copy, and the placeholder notes are gone", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  assert.ok(!/pending Theo/.test(app), "no 'pending Theo' notes");
  assert.ok(!/Try again on Times/.test(app));
  assert.ok(!/so the run is unchanged\. Try again\./.test(app));
  const fail = app.slice(app.indexOf("const fail = () => {"), app.indexOf("update(payload)"));
  assert.ok(fail.includes("setEditError(EDIT_LOST_TEXT)"));
  assert.ok(fail.includes("editLostAwayText(before)") && fail.includes("editKeptAwayText(before)"));
  // The draft dialog: the scrim runs onCancel and says so, in both variants.
  const dlg = app.slice(app.indexOf("function DiscardDraftDialog("), app.indexOf("// ── ACTIVATION"));
  assert.ok(dlg.includes('aria-label={DISCARD_SCRIM_LABEL} onClick={onCancel}'));
  assert.ok(!/aria-label=\{keep\}/.test(dlg));
  assert.ok(dlg.includes("discardEditTitle(editingRun)"));
  // UnsavedDialog keeps "Keep editing" on its scrim (it runs onKeepEditing).
  const unsaved = app.slice(app.indexOf("function UnsavedDialog("), app.indexOf("function DiscardDraftDialog("));
  assert.ok(/aria-label="Keep editing" onClick=\{onKeepEditing\}/.test(unsaved), "UnsavedDialog scrim unchanged");
});
