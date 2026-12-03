// node --test: what's in the run form, and whether replacing it loses work.
import test from "node:test";
import assert from "node:assert/strict";
import { formFromRun, draftHasWork, editHasChanges } from "./runDraft.js";

const BLANK = { date: "2026-12-01", type: "60-130", time: "", mph: "", et8th: "", et: "", trap: "", da: "",
  surface: "Street", fuel: "", tires: "", note: "", videoUrl: "", splits: {}, tuneType: "", datalog: null, airTemp: "" };

const RUN = { id: 7, date: "2026-06-21", type: "60-130", time: 9.1, mph: null, et8th: null, et: null, trap: null,
  da: "1200", surface: "Prepped Strip", fuel: "93", tires: "", note: "first pass", videoUrl: "",
  splits: { "60-80": 2.1 }, tuneType: "ots", datalog: null, airTemp: 71 };

test("formFromRun gives the edit form's strings, with defaults for gaps", () => {
  const f = formFromRun(RUN);
  assert.equal(f.time, "9.1");
  assert.equal(f.mph, "");
  assert.equal(f.airTemp, "71");
  assert.equal(f.surface, "Prepped Strip");
  assert.deepEqual(f.splits, { "60-80": 2.1 });
  assert.notEqual(f.splits, RUN.splits);   // a copy, not the run's own object
  const g = formFromRun({ id: 1 });
  assert.equal(g.date, "");
  assert.equal(g.type, "60-130");
  assert.equal(g.surface, "Street");
  assert.equal(g.datalog, null);
});

test("a blank draft has no work", () => {
  assert.equal(draftHasWork(BLANK), false);
  assert.equal(draftHasWork({ ...BLANK, note: "   " }), false);
});

test("typed text, splits, a datalog, a read or a screenshot count as work", () => {
  assert.equal(draftHasWork({ ...BLANK, time: "9.10" }), true);
  assert.equal(draftHasWork({ ...BLANK, fuel: "E85" }), true);
  assert.equal(draftHasWork({ ...BLANK, splits: { "60-80": 2 } }), true);
  assert.equal(draftHasWork({ ...BLANK, datalog: { name: "log.csv" } }), true);
  assert.equal(draftHasWork({ ...BLANK, baseline: { source: "dragy" } }), true);
  assert.equal(draftHasWork(BLANK, { hasImage: true }), true);
});

test("editHasChanges: the untouched edit form has none", () => {
  assert.equal(editHasChanges(RUN, formFromRun(RUN)), false);
});

test("editHasChanges: any field the form changed counts, context included", () => {
  const f = formFromRun(RUN);
  assert.equal(editHasChanges(RUN, { ...f, fuel: "E85" }), true);      // Sofia's repro
  assert.equal(editHasChanges(RUN, { ...f, time: "9.0" }), true);
  assert.equal(editHasChanges(RUN, { ...f, date: "2026-06-20" }), true);
  assert.equal(editHasChanges(RUN, { ...f, surface: "Street" }), true);
  assert.equal(editHasChanges(RUN, { ...f, type: "0-60" }), true);
  assert.equal(editHasChanges(RUN, { ...f, note: "" }), true);
  assert.equal(editHasChanges(RUN, { ...f, splits: {} }), true);
});

test("editHasChanges: no run or no form is nothing to lose", () => {
  assert.equal(editHasChanges(null, BLANK), false);
  assert.equal(editHasChanges(RUN, null), false);
});

test("BUG-097 c: a chosen run type, surface or date is work; the defaults aren't", () => {
  const dates = { defaultDates: ["2026-12-01"] };
  assert.equal(draftHasWork(BLANK, dates), false);
  assert.equal(draftHasWork({ ...BLANK, type: "0-60" }, dates), true);
  assert.equal(draftHasWork({ ...BLANK, surface: "Prepped Strip" }, dates), true);
  assert.equal(draftHasWork({ ...BLANK, date: "2026-11-28" }, dates), true);
  assert.equal(draftHasWork({ ...BLANK, date: "" }, dates), true);   // cleared is a change too
});

test("BUG-097 c: a form blanked yesterday and left open isn't work just because the day changed", () => {
  const opts = { defaultDates: ["2026-12-01", "2026-12-02"] };   // blanked on the 1st, now the 2nd
  assert.equal(draftHasWork(BLANK, opts), false);
  assert.equal(draftHasWork({ ...BLANK, date: "2026-12-02" }, opts), false);
});

test("without defaultDates the date isn't judged (old callers)", () => {
  assert.equal(draftHasWork({ ...BLANK, date: "1999-01-01" }), false);
});
