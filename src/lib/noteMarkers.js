// ── USER NOTES VS PACKED MARKERS (BUG-079) ─────────────────────────────────
// runs.note holds the user's free text AND machine lines packed after it
// (`__tune__:`, `__splits__:`, `__datalog__:`, `__edit__:`). Splits and a
// datalog are evidence: they make a run verified. So free text must never be
// read as a marker, or typing `__splits__:{"60_130":8.1}` in Notes verifies a
// claim.
//
// Two layers:
//   1. On save, escapeUserNote() puts one backslash in front of any user line
//      that looks like a marker (`__word__:`). The DB never stores a
//      user-typed marker line from this app again. unescapeNoteLine() takes
//      exactly one backslash back off when reading, so the note round-trips
//      as the text the user typed.
//   2. On read, packedNoteLines() only trusts marker lines in the trailing
//      block. packNote has always written the user's note FIRST and the
//      markers after it, so a marker-looking line above any user text was
//      typed, not packed; it is returned escaped (plain text). A legacy row
//      whose whole note is a typed marker line can't be told apart from a real
//      one here; that needs a DB audit (eng/notes.md).
// The SQL trigger's marker regexes anchor on (^|\n)__name__: so an escaped
// line isn't evidence there either.

/** Any line that is, or would be after unescaping, a marker. */
const LOOKS_LIKE_MARKER = /^\\*__\w+__:/;
/** A line that has been escaped by escapeUserNote (one or more backslashes). */
const ESCAPED_MARKER = /^\\+__\w+__:/;
/** A bare marker-shaped line (what a reader could take as a marker). */
const BARE_MARKER = /^__\w+__:/;
/** The markers packNote writes (the trusted tail is made only of these). */
const PACKED_MARKER = /^__(tune|splits|datalog|edit)__:/;

/** The user's note, safe to pack: marker-looking lines get one more "\". */
export function escapeUserNote(note) {
  if (note == null || note === "") return note;
  return String(note)
    .split("\n")
    .map(line => (LOOKS_LIKE_MARKER.test(line) ? "\\" + line : line))
    .join("\n");
}

/** Inverse of escapeUserNote for one line of note text. */
export function unescapeNoteLine(line) {
  return ESCAPED_MARKER.test(line) ? line.slice(1) : line;
}

/**
 * The lines of a packed note, in order, where only the trailing block of
 * packNote markers is left bare. Any bare marker-shaped line above the last
 * line of user text is escaped, so a reader's marker checks skip it and
 * unescapeNoteLine() restores the text.
 */
export function packedNoteLines(raw) {
  const lines = String(raw ?? "").split("\n");
  let tail = lines.length;
  while (tail > 0 && PACKED_MARKER.test(lines[tail - 1])) tail--;
  return lines.map((line, i) => (i < tail && BARE_MARKER.test(line) ? "\\" + line : line));
}

// ── MARKER JSON THE DATABASE CAN READ TOO (BUG-093 a) ─────────────────────
// The SQL reads marker values as jsonb. JSON.parse accepts "\u0000" and lone
// surrogates ("\ud800"); jsonb rejects both, so SQL skips the line while the
// client would read it (`__datalog__:"\u0000"` was datalog evidence here and
// nothing there). The client now rejects those values too, so both sides
// skip the same lines. Only a direct API write can produce one.

/** A lone UTF-16 surrogate: half of a pair with no other half. */
const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const NUL = String.fromCharCode(0);
const REPLACEMENT_CHAR = String.fromCharCode(0xfffd);   // U+FFFD
const LONE_SURROGATES = new RegExp(LONE_SURROGATE.source, "g");
const jsonbCantHold = s => s.includes(NUL) || LONE_SURROGATE.test(s);

/**
 * JSON.parse for a packed marker's value that also rejects what jsonb can't
 * hold: a NUL or a lone surrogate in any string value or key, at any depth.
 * Throws a SyntaxError like JSON.parse, so callers' existing catch skips the
 * line exactly as it skips malformed JSON.
 */
export function parseMarkerJson(text) {
  return JSON.parse(text, (key, value) => {
    if (jsonbCantHold(key) || (typeof value === "string" && jsonbCantHold(value))) {
      throw new SyntaxError("marker value jsonb can't hold (NUL or lone surrogate)");
    }
    return value;
  });
}

/**
 * JSON.stringify for a packed marker's value that never writes what
 * parseMarkerJson (and jsonb) would reject: a NUL or lone surrogate in a
 * string value becomes U+FFFD. Without this, a stray character in a logged
 * fuel or tires value would make this run's whole __edit__ line unreadable,
 * and a mismatch would read as verified again.
 */
export function stringifyMarkerJson(value) {
  return JSON.stringify(value, (key, v) => (typeof v === "string" && jsonbCantHold(v)
    ? v.split(NUL).join(REPLACEMENT_CHAR).replace(LONE_SURROGATES, REPLACEMENT_CHAR)
    : v));
}
