// node --test: BUG-079. Text typed in Notes never becomes evidence.
import test from "node:test";
import assert from "node:assert/strict";
import { escapeUserNote, unescapeNoteLine, packedNoteLines } from "./noteMarkers.js";

// The same pack/unpack App.jsx does (packNote / unpackNote), reduced to the
// marker handling. If App.jsx changes how it packs, change this too.
function pack(note, splits, tuneType, datalog) {
  const parts = [];
  if (note) parts.push(escapeUserNote(note));
  if (tuneType) parts.push("__tune__:" + tuneType);
  if (splits && Object.keys(splits).length) parts.push("__splits__:" + JSON.stringify(splits));
  if (datalog) parts.push("__datalog__:" + JSON.stringify(datalog));
  return parts.join("\n");
}
function unpack(raw) {
  let splits = {}, tuneType = "", datalog = null;
  const noteLines = [];
  for (const line of packedNoteLines(raw)) {
    if (line.startsWith("__splits__:")) {
      try { splits = JSON.parse(line.slice(11)); } catch { /* ignore */ }
    } else if (line.startsWith("__tune__:")) {
      tuneType = line.slice(9);
    } else if (line.startsWith("__datalog__:")) {
      try { datalog = JSON.parse(line.slice(12)); } catch { /* ignore */ }
    } else if (line.startsWith("__edit__:")) {
      /* edit marker: read elsewhere */
    } else {
      noteLines.push(unescapeNoteLine(line));
    }
  }
  return { note: noteLines.join("\n").trim(), splits, tuneType, datalog };
}

const MARKER_NOTES = [
  '__splits__:{"60_130":8.1}',
  '__datalog__:{"name":"x.csv","t60_130":8.1}',
  "__tune__:stage2",
  '__edit__:{"mm":false}',
  "__anything__:else",
];

for (const typed of MARKER_NOTES) {
  test(`BUG-079: a note that IS "${typed.slice(0, 12)}…" round-trips as plain text and adds no evidence`, () => {
    const raw = pack(typed, {}, "", null);
    assert.ok(!raw.startsWith("__"), "stored line must not start like a marker");
    const out = unpack(raw);
    assert.equal(out.note, typed);
    assert.deepEqual(out.splits, {});
    assert.equal(out.datalog, null);
    assert.equal(out.tuneType, "");
  });
}

test("BUG-079: the exact gate repro (claim + typed splits) stays a claim", () => {
  const out = unpack(pack('__splits__:{"60_130":8.1}', {}, "", null));
  assert.equal(Object.keys(out.splits).length, 0);
  assert.equal(out.datalog, null);
});

test("BUG-079: a typed marker in a multi-line note, alongside real splits, can't replace them", () => {
  const real = { "60_130": 9.24 };
  const typed = 'went well\n__splits__:{"60_130":8.1}\nE40';
  const out = unpack(pack(typed, real, "", null));
  assert.deepEqual(out.splits, real);
  assert.equal(out.note, typed);
});

test("BUG-079: a typed marker as the LAST note line, with real splits after it", () => {
  const real = { "60_130": 9.24 };
  const typed = 'hi\n__splits__:{"60_130":8.1}';
  const out = unpack(pack(typed, real, "", null));
  assert.deepEqual(out.splits, real);
  assert.equal(out.note, typed);
});

test("BUG-079: escaping is reversible for notes that already start with backslashes", () => {
  for (const typed of ["\\__splits__:{}", "\\\\__datalog__:x", "a\n\\__tune__:y"]) {
    assert.equal(unpack(pack(typed, {}, "", null)).note, typed);
  }
});

test("BUG-079: pack → unpack → pack is stable (editing a run doesn't grow backslashes)", () => {
  const typed = '__splits__:{"60_130":8.1}\nnote';
  const once = pack(typed, { a: 1 }, "s1", null);
  const back = unpack(once);
  assert.equal(pack(back.note, back.splits, back.tuneType, back.datalog), once);
});

test("BUG-079 (read side): a legacy row with a bare marker line above user text isn't evidence", () => {
  // Written before the fix: packNote put the note first, so a marker line
  // with user text below it was typed, not packed.
  const legacy = '__splits__:{"60_130":8.1}\nfelt quick';
  const out = unpack(legacy);
  assert.deepEqual(out.splits, {});
  assert.equal(out.note, legacy);
});

test("legit packed notes still read as before", () => {
  const splits = { "60_70": 0.51, "60_130": 5.08 };
  const datalog = { name: "log.csv", t: 5.08 };
  const raw = pack("good pull", splits, "stage2", datalog);
  assert.equal(raw, 'good pull\n__tune__:stage2\n__splits__:{"60_70":0.51,"60_130":5.08}\n__datalog__:{"name":"log.csv","t":5.08}');
  assert.deepEqual(unpack(raw), { note: "good pull", splits, tuneType: "stage2", datalog });
  // Legacy: markers only, no note.
  assert.deepEqual(unpack('__splits__:{"60_130":5.08}').splits, { "60_130": 5.08 });
});

test("ordinary notes are untouched", () => {
  for (const n of ["", "plain", "__ not a marker", "_splits_:x", " __splits__:{} (leading space)", "a__splits__:{}"]) {
    assert.equal(escapeUserNote(n), n);
  }
  assert.equal(escapeUserNote(null), null);
  assert.equal(unescapeNoteLine("plain"), "plain");
});

test("SQL agreement: an escaped line doesn't match the trigger's marker regex", () => {
  // run_edits_private.note_json / status_of use (^|\n)__(splits|datalog)__:
  const sqlLike = /(^|\n)__(splits|datalog)__:/;
  assert.equal(sqlLike.test(pack('__splits__:{"60_130":8.1}', {}, "", null)), false);
  assert.equal(sqlLike.test(pack('ok\n__datalog__:{}', {}, "", null)), false);
});
