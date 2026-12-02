// node --test — car photos: file checks, re-encode rules, EXIF/GPS removal,
// object paths and the 3-photo cap.
import test from "node:test";
import assert from "node:assert/strict";
import {
  checkPhotoFile, fitLongEdge, photoPath, canAddPhoto, slotsLeft, photosFromList, photoAlt,
  visibilityRow, focusAfterRemove, CAR_PHOTO_VISIBILITY_TABLE,
  initialPhotoVisibility, photoVisibilityReducer, photoVisibilityHint, previewPhotoState,
  visibilityWriteOutcome, busyHintFor, photoChangeOutcome, photoBusyFor,
  isJpeg, jpegSegments, hasExif, hasGps, stripJpegMetadata,
  MAX_CAR_PHOTOS, MAX_INPUT_BYTES, MAX_UPLOAD_BYTES, TARGET_UPLOAD_BYTES, LONG_EDGE, QUALITY_LADDER,
} from "./carPhotos.js";
import { reencodePhoto, PhotoError } from "./reencodePhoto.js";
import { uploadCarPhoto, removeCarPhoto, listCarPhotos, setPhotoVisibility, readPhotoVisibility } from "./carPhotosApi.js";

// ── FIXTURE: a JPEG carrying EXIF with a GPS block ──────────────────────────
// SOI · APP0 JFIF · APP1 Exif (IFD0 → GPSInfo → lat 51°30'N) · COM · APP13
// (IPTC) · DQT · SOS + "scan" bytes · EOI. Not a decodable picture, but every
// marker segment is well-formed, which is all the stripper and the checks read.
function seg(marker, payload) {
  const len = payload.length + 2;
  return [0xff, marker, len >> 8, len & 0xff, ...payload];
}
const ascii = s => [...s].map(c => c.charCodeAt(0));
function exifWithGps() {
  // Big-endian TIFF. IFD0 at 8 has 1 entry: GPSInfo (0x8825, LONG) → 26.
  const tiff = [
    ...ascii("MM"), 0x00, 0x2a, 0, 0, 0, 8,
    0, 1,                                   // IFD0: 1 entry
    0x88, 0x25, 0, 4, 0, 0, 0, 1, 0, 0, 0, 26,
    0, 0, 0, 0,                             // next IFD: none
    // GPS IFD at 26: GPSLatitudeRef = "N"
    0, 1,
    0, 1, 0, 2, 0, 0, 0, 2, ascii("N")[0], 0, 0, 0,
    0, 0, 0, 0,
  ];
  return seg(0xe1, [...ascii("Exif"), 0, 0, ...tiff]);
}
function fixtureJpeg({ exif = true } = {}) {
  return new Uint8Array([
    0xff, 0xd8,
    ...seg(0xe0, [...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...(exif ? exifWithGps() : []),
    ...seg(0xfe, ascii("shot on a phone at home")),
    ...seg(0xed, ascii("Photoshop 3.0\0IPTC")),
    ...seg(0xdb, new Array(65).fill(1)),
    ...seg(0xda, [1, 1, 0, 0, 0x3f, 0]),
    0x12, 0x34, 0xff, 0x00, 0x56,           // "scan data" with a stuffed FF00
    0xff, 0xd9,
  ]);
}
const bytesOf = n => { const b = fixtureJpeg({ exif: false }); const out = new Uint8Array(n); out.set(b); out.set([0xff, 0xd9], n - 2); return out; };

test("the fixture really carries EXIF and GPS (so the next tests mean something)", () => {
  const j = fixtureJpeg();
  assert.ok(isJpeg(j));
  assert.ok(hasExif(j));
  assert.ok(hasGps(j));
  assert.deepEqual(jpegSegments(j).map(s => s.marker), [0xe0, 0xe1, 0xfe, 0xed, 0xdb, 0xda]);
});

test("stripJpegMetadata drops EXIF/GPS, IPTC and comments, keeps JFIF, tables and scan data", () => {
  const j = fixtureJpeg();
  const out = stripJpegMetadata(j);
  assert.ok(isJpeg(out));
  assert.equal(hasExif(out), false);
  assert.equal(hasGps(out), false);
  assert.deepEqual(jpegSegments(out).map(s => s.marker), [0xe0, 0xdb, 0xda]);
  const text = Buffer.from(out).toString("latin1");
  for (const s of ["Exif", "shot on a phone", "Photoshop", "IPTC"]) assert.ok(!text.includes(s), `${s} gone`);
  // The scan tail survives byte-for-byte, EOI included.
  assert.deepEqual([...out.slice(-7)], [0x12, 0x34, 0xff, 0x00, 0x56, 0xff, 0xd9]);
});

test("checkPhotoFile: JPEG/PNG/WebP/HEIC in, everything else out, before decoding", () => {
  const ok = (type, name = "a") => checkPhotoFile({ type, name, size: 1000 }).ok;
  for (const t of ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"]) assert.ok(ok(t), t);
  for (const t of ["image/gif", "image/svg+xml", "application/pdf", "video/mp4", "text/html", "image/tiff"]) assert.equal(ok(t), false, t);
  // Empty type falls back to the extension.
  assert.ok(ok("", "IMG_0001.HEIC"));
  assert.ok(ok("", "car.jpeg"));
  assert.equal(ok("", "car.svg"), false);
  assert.equal(ok("", "noext"), false);
  assert.match(checkPhotoFile({ type: "application/pdf", name: "x.pdf", size: 10 }).message, /JPEG, PNG, WebP or HEIC/);
});

test("checkPhotoFile: over 20 MB and empty files are refused with a plain message", () => {
  assert.equal(checkPhotoFile({ type: "image/jpeg", size: MAX_INPUT_BYTES }).ok, true);
  const big = checkPhotoFile({ type: "image/jpeg", size: MAX_INPUT_BYTES + 1 });
  assert.equal(big.ok, false);
  assert.match(big.message, /over 20 MB/);
  assert.equal(checkPhotoFile({ type: "image/jpeg", size: 0 }).ok, false);
  assert.equal(checkPhotoFile(null).ok, false);
});

test("fitLongEdge: long edge ≤ 1600, aspect kept, never upscaled", () => {
  assert.equal(LONG_EDGE, 1600);
  assert.deepEqual(fitLongEdge(4032, 3024), { width: 1600, height: 1200 });
  assert.deepEqual(fitLongEdge(3024, 4032), { width: 1200, height: 1600 });
  assert.deepEqual(fitLongEdge(800, 600), { width: 800, height: 600 });
  assert.deepEqual(fitLongEdge(10000, 10), { width: 1600, height: 2 });
  assert.throws(() => fitLongEdge(0, 10));
});

test("photoPath: {uid}/{timestamp}-{random}.jpg, one folder level, refuses a missing or unsafe uid", () => {
  const uid = "3f1c2b9a-1111-4222-8333-444455556666";
  assert.equal(photoPath(uid, 1764460800000, "a1b2c3"), `${uid}/1764460800000-a1b2c3.jpg`);
  assert.match(photoPath(uid), new RegExp(`^${uid}/\\d{13}-[0-9a-f]{12}\\.jpg$`));
  assert.notEqual(photoPath(uid), photoPath(uid), "random part differs");
  assert.equal(photoPath(uid, 1, "../../x").split("/").length, 2, "random part can't add folders");
  for (const bad of [null, undefined, "", "a/b", "..", "a\\b"]) assert.throws(() => photoPath(bad), String(bad));
});

test("the 3-photo cap: canAddPhoto/slotsLeft, and upload refuses a 4th without calling Storage", async () => {
  assert.equal(MAX_CAR_PHOTOS, 3);
  assert.deepEqual([0, 1, 2, 3, 4].map(canAddPhoto), [true, true, true, false, false]);
  assert.deepEqual([0, 2, 3, 5].map(slotsLeft), [3, 1, 0, 0]);
  let calls = 0;
  const sb = { storage: { from: () => ({ upload: async () => { calls++; return { error: null }; } }) } };
  await assert.rejects(uploadCarPhoto(sb, "u1", new Uint8Array(1), 3), /up to 3 photos/);
  assert.equal(calls, 0);
  const path = await uploadCarPhoto(sb, "u1", new Uint8Array(1), 2);
  assert.match(path, /^u1\/\d+-[0-9a-f]+\.jpg$/);
  assert.equal(calls, 1);
});

test("photosFromList: only our files, oldest first, never more than 3", () => {
  const rows = [
    { name: ".emptyFolderPlaceholder" }, { name: "300-c.jpg" }, { name: "100-a.jpg" },
    { name: "notes.txt" }, { name: "200-b.jpg" }, { name: "400-d.jpg" },
  ];
  assert.deepEqual(photosFromList("u", rows).map(p => p.path), ["u/100-a.jpg", "u/200-b.jpg", "u/300-c.jpg"]);
  assert.deepEqual(photosFromList("u", null), []);
});

test("listCarPhotos signs each path and drops any photo without a URL", async () => {
  const sb = { storage: { from: () => ({
    list: async () => ({ data: [{ name: "2-b.jpg" }, { name: "1-a.jpg" }], error: null }),
    createSignedUrls: async paths => ({ data: paths.map(p => (p.endsWith("2-b.jpg") ? { path: p, error: "nope", signedUrl: null } : { path: p, signedUrl: `https://x/${p}?token=t` })), error: null }),
  }) } };
  const out = await listCarPhotos(sb, "u");
  assert.deepEqual(out.map(p => [p.path, p.url]), [["u/1-a.jpg", "https://x/u/1-a.jpg?token=t"]]);
  assert.deepEqual(await listCarPhotos(sb, null), []);
});

test("photoAlt: '{year} {car} photo {n}'", () => {
  assert.equal(photoAlt("2021", "RS3 Sportback", 2), "2021 RS3 Sportback photo 2");
  assert.equal(photoAlt("", "S3", 1), "S3 photo 1");
});

// ── reencodePhoto with the browser parts faked ──────────────────────────────
const fakeFile = (over = {}) => ({ type: "image/jpeg", name: "IMG_1.jpg", size: 3_000_000, ...over });
const fakeDecode = (w = 4032, h = 3024) => async () => ({ width: w, height: h, close() { this.closed = true; } });
const deps = (encodeAt, extra = {}) => ({
  decode: fakeDecode(),
  makeEncoder: (_d, width, height) => { extra.size = { width, height }; return async q => encodeAt(q); },
  toBlob: bytes => ({ type: "image/jpeg", size: bytes.length, bytes }),
  ...extra.over,
});

test("reencodePhoto: output is JPEG, resized to 1600, EXIF/GPS gone even if the encoder leaked it", async () => {
  const seen = {};
  const r = await reencodePhoto(fakeFile(), deps(() => fixtureJpeg(), seen));
  assert.deepEqual(seen.size, { width: 1600, height: 1200 });
  assert.equal(r.blob.type, "image/jpeg");
  assert.ok(isJpeg(r.bytes));
  assert.equal(hasExif(r.bytes), false);
  assert.equal(hasGps(r.bytes), false);
  assert.equal(r.quality, QUALITY_LADDER[0]);
  assert.equal(QUALITY_LADDER[0], 0.82);
});

test("reencodePhoto: steps quality down until under 500 KB", async () => {
  const sizes = { 0.82: 900_000, 0.72: 640_000, 0.62: 480_000, 0.5: 300_000 };
  const tried = [];
  const r = await reencodePhoto(fakeFile(), deps(q => { tried.push(q); return bytesOf(sizes[q]); }));
  assert.deepEqual(tried, [0.82, 0.72, 0.62]);
  assert.equal(r.quality, 0.62);
  assert.ok(r.bytes.length <= TARGET_UPLOAD_BYTES);
});

test("reencodePhoto: accepts 500 KB–1 MB at the lowest quality, refuses anything over 1 MB", async () => {
  const ok = await reencodePhoto(fakeFile(), deps(() => bytesOf(700_000)));
  assert.equal(ok.quality, 0.5);
  assert.ok(ok.bytes.length <= MAX_UPLOAD_BYTES);
  await assert.rejects(reencodePhoto(fakeFile(), deps(() => bytesOf(MAX_UPLOAD_BYTES + 1000))),
    e => e instanceof PhotoError && /too large/.test(e.message));
});

test("reencodePhoto: wrong type / over 20 MB never reach the decoder", async () => {
  let decoded = 0;
  const d = { decode: async () => { decoded++; throw new Error("should not run"); } };
  await assert.rejects(reencodePhoto(fakeFile({ type: "image/gif", name: "x.gif" }), d), /JPEG, PNG, WebP or HEIC/);
  await assert.rejects(reencodePhoto(fakeFile({ size: MAX_INPUT_BYTES + 1 }), d), /over 20 MB/);
  assert.equal(decoded, 0);
});

test("reencodePhoto: a HEIC the browser can't decode gets a HEIC-specific message", async () => {
  const d = { decode: async () => { throw new Error("no"); } };
  await assert.rejects(reencodePhoto(fakeFile({ type: "image/heic", name: "IMG.HEIC" }), d), /can't open HEIC/);
  await assert.rejects(reencodePhoto(fakeFile(), d), /couldn't open that photo/);
});

test("reencodePhoto: a non-JPEG from the encoder is refused", async () => {
  await assert.rejects(reencodePhoto(fakeFile(), deps(() => new Uint8Array([0x89, 0x50, 0x4e, 0x47]))), PhotoError);
});


// ── PHOTO VISIBILITY SYNC (BUG-071) ─────────────────────────────────────────
function fakeVisibilitySb(result) {
  const calls = [];
  return {
    calls,
    from(table) {
      return {
        upsert(row, opts) {
          calls.push({ table, row, opts });
          if (result instanceof Error) throw result;
          return Promise.resolve(result);
        },
      };
    },
  };
}
const quietWarn = async fn => {
  const orig = console.warn; const seen = [];
  console.warn = (...a) => seen.push(a);
  try { return { value: await fn(), seen }; } finally { console.warn = orig; }
};

test("visibilityRow: owner id, strict boolean, timestamp; needs an id", () => {
  const now = new Date("2026-11-30T12:00:00Z");
  assert.deepEqual(visibilityRow("u-1", true, now), { user_id: "u-1", is_public: true, updated_at: "2026-11-30T12:00:00.000Z" });
  assert.equal(visibilityRow("u-1", false, now).is_public, false);
  // Anything but literal true is private (the default).
  assert.equal(visibilityRow("u-1", "true", now).is_public, false);
  assert.equal(visibilityRow("u-1", undefined, now).is_public, false);
  assert.throws(() => visibilityRow("", true));
  assert.throws(() => visibilityRow(null, true));
});

test("setPhotoVisibility upserts the owner's own row on user_id", async () => {
  const sb = fakeVisibilitySb({ error: null });
  assert.equal(await setPhotoVisibility(sb, "u-1", true), true);
  assert.equal(sb.calls.length, 1);
  assert.equal(sb.calls[0].table, CAR_PHOTO_VISIBILITY_TABLE);
  assert.equal(sb.calls[0].table, "car_photo_visibility");
  assert.deepEqual(sb.calls[0].opts, { onConflict: "user_id" });
  assert.equal(sb.calls[0].row.user_id, "u-1");
  assert.equal(sb.calls[0].row.is_public, true);
  assert.equal(await setPhotoVisibility(sb, "u-1", false), true);
  assert.equal(sb.calls[1].row.is_public, false);
});

test("setPhotoVisibility: no session or no client → no write, false", async () => {
  const sb = fakeVisibilitySb({ error: null });
  assert.equal(await setPhotoVisibility(sb, null, true), false);
  assert.equal(await setPhotoVisibility(sb, "", true), false);
  assert.equal(await setPhotoVisibility(null, "u-1", true), false);
  assert.equal(sb.calls.length, 0);
});

test("setPhotoVisibility never throws: an error result or a thrown error → false, logged", async () => {
  const rls = await quietWarn(() => setPhotoVisibility(fakeVisibilitySb({ error: { message: "new row violates row-level security policy" } }), "u-1", true));
  assert.equal(rls.value, false);
  assert.equal(rls.seen.length, 1);
  const thrown = await quietWarn(() => setPhotoVisibility(fakeVisibilitySb(new Error("offline")), "u-1", false));
  assert.equal(thrown.value, false);
  assert.equal(thrown.seen.length, 1);
  const rejected = await quietWarn(() => setPhotoVisibility({ from: () => ({ upsert: () => Promise.reject(new Error("net")) }) }, "u-1", true));
  assert.equal(rejected.value, false);
});

// ── WHAT THE OWNER IS TOLD (BUG-074) ────────────────────────────────────────
const run = (actions, start = initialPhotoVisibility()) => actions.reduce(photoVisibilityReducer, start);
const hintFor = (profilePublic, vis) => photoVisibilityHint({ profilePublic, vis });

function fakeReadSb(result) {
  const calls = [];
  return {
    calls,
    from(table) {
      const q = { table, cols: null, filters: [] };
      calls.push(q);
      return {
        select(cols) { q.cols = cols; return this; },
        eq(col, val) { q.filters.push([col, val]); return this; },
        maybeSingle() {
          if (result instanceof Error) return Promise.reject(result);
          return Promise.resolve(result);
        },
        upsert() { q.wrote = true; throw new Error("a read must never write"); },
      };
    },
  };
}

test("readPhotoVisibility reads only the caller's own row; no row = private", async () => {
  const none = fakeReadSb({ data: null, error: null });
  assert.deepEqual(await readPhotoVisibility(none, "u-1"), { ok: true, isPublic: false });
  assert.equal(none.calls[0].table, "car_photo_visibility");
  assert.equal(none.calls[0].cols, "is_public");
  assert.deepEqual(none.calls[0].filters, [["user_id", "u-1"]]);
  assert.equal(none.calls[0].wrote, undefined);
  assert.deepEqual(await readPhotoVisibility(fakeReadSb({ data: { is_public: true }, error: null }), "u-1"), { ok: true, isPublic: true });
  assert.deepEqual(await readPhotoVisibility(fakeReadSb({ data: { is_public: false }, error: null }), "u-1"), { ok: true, isPublic: false });
  // Anything but literal true is private.
  assert.deepEqual(await readPhotoVisibility(fakeReadSb({ data: { is_public: "true" }, error: null }), "u-1"), { ok: true, isPublic: false });
});

test("readPhotoVisibility never throws: error result, rejection or no session → { ok: false }", async () => {
  const err = await quietWarn(() => readPhotoVisibility(fakeReadSb({ data: null, error: { message: "permission denied" } }), "u-1"));
  assert.deepEqual(err.value, { ok: false });
  assert.equal(err.seen.length, 1);
  const rej = await quietWarn(() => readPhotoVisibility(fakeReadSb(new Error("offline")), "u-1"));
  assert.deepEqual(rej.value, { ok: false });
  const thrown = await quietWarn(() => readPhotoVisibility({ from: () => { throw new Error("boom"); } }, "u-1"));
  assert.deepEqual(thrown.value, { ok: false });
  assert.deepEqual(await readPhotoVisibility(fakeReadSb({ data: null, error: null }), null), { ok: false });
  assert.deepEqual(await readPhotoVisibility(null, "u-1"), { ok: false });
});

test("hint: before the read answers, claim neither state", () => {
  assert.deepEqual(hintFor(true, initialPhotoVisibility("u-1")), { kind: "checking", action: null });
  assert.deepEqual(hintFor(true, run([{ type: "read_start", uid: "u-1" }])), { kind: "checking", action: null });
  assert.deepEqual(hintFor(true, undefined), { kind: "checking", action: null });
});

test("hint: no row + public profile → hidden, with the Show them action (BUG-074 a)", () => {
  const vis = run([{ type: "read_start", uid: "u-1" }, { type: "read_ok", uid: "u-1", since: 0, isPublic: false }]);
  assert.equal(vis.status, "known");
  assert.equal(vis.isPublic, false);
  assert.deepEqual(hintFor(true, vis), { kind: "hidden", action: "show" });
  // Same row, private profile: simply private, no action.
  assert.deepEqual(hintFor(false, vis), { kind: "private", action: null });
  assert.equal(previewPhotoState({ profilePublic: true, vis }), "hidden");
  assert.equal(previewPhotoState({ profilePublic: false, vis }), "until-public");
});

test("hint: profiles.public alone never makes the hint say public", () => {
  for (const vis of [initialPhotoVisibility("u-1"), run([{ type: "read_failed", uid: "u-1", since: 0 }]),
    run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: false }])]) {
    assert.notEqual(hintFor(true, vis).kind, "public");
    assert.notEqual(previewPhotoState({ profilePublic: true, vis }), "show");
  }
});

test("hint: a confirmed sync updates it; while in flight it claims nothing", () => {
  const hidden = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: false }]);
  const inFlight = run([{ type: "sync_start", uid: "u-1" }], hidden);
  assert.deepEqual(hintFor(true, inFlight), { kind: "checking", action: null });
  const done = run([{ type: "sync_ok", uid: "u-1", isPublic: true, seq: 1 }], inFlight);
  assert.equal(done.pending, 0);
  assert.equal(done.failed, null);
  assert.deepEqual(hintFor(true, done), { kind: "public", action: null });
  assert.equal(previewPhotoState({ profilePublic: true, vis: done }), "show");
  const priv = run([{ type: "sync_start", uid: "u-1" }, { type: "sync_ok", uid: "u-1", isPublic: false, seq: 2 }], done);
  assert.deepEqual(hintFor(false, priv), { kind: "private", action: null });
});

test("hint: a failed sync keeps the last confirmed value (BUG-074 b)", () => {
  const pub = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: true }]);
  // The switch goes off (profile now private) but the write fails.
  const failed = run([{ type: "sync_start", uid: "u-1" }, { type: "sync_failed", uid: "u-1", source: "switch" }], pub);
  assert.equal(failed.isPublic, true);
  assert.equal(failed.failed, "switch");
  // Never "Only you can see these" while the server still shows them.
  assert.deepEqual(hintFor(false, failed), { kind: "exposed", action: "hide" });
  assert.equal(previewPhotoState({ profilePublic: false, vis: failed }), "show");
  // A failed "Show them" keeps it hidden and says which control failed.
  const hid = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: false },
    { type: "sync_start", uid: "u-1" }, { type: "sync_failed", uid: "u-1", source: "show" }]);
  assert.equal(hid.failed, "show");
  assert.deepEqual(hintFor(true, hid), { kind: "hidden", action: "show" });
  // A new attempt clears the failure.
  assert.equal(run([{ type: "sync_start", uid: "u-1" }], hid).failed, null);
});

test("hint: a read failure claims neither state and offers no action", () => {
  const vis = run([{ type: "read_start", uid: "u-1" }, { type: "read_failed", uid: "u-1", since: 0 }]);
  assert.equal(vis.status, "error");
  assert.equal(vis.isPublic, null);
  assert.deepEqual(hintFor(true, vis), { kind: "unknown", action: null });
  assert.deepEqual(hintFor(false, vis), { kind: "unknown", action: null });
  assert.equal(previewPhotoState({ profilePublic: true, vis }), "unknown");
  // A failed re-read keeps a value that was already confirmed.
  const known = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: true },
    { type: "read_start", uid: "u-1" }, { type: "read_failed", uid: "u-1", since: 0 }]);
  assert.deepEqual(hintFor(true, known), { kind: "public", action: null });
});

test("hint: a read that started before a confirmed write can't overwrite it", () => {
  const vis = run([
    { type: "read_start", uid: "u-1" },
    { type: "sync_start", uid: "u-1" },
    { type: "sync_ok", uid: "u-1", isPublic: true, seq: 1 },
    { type: "read_ok", uid: "u-1", since: 0, isPublic: false },   // stale
  ]);
  assert.equal(vis.isPublic, true);
  assert.equal(run([{ type: "read_ok", uid: "u-1", since: 1, isPublic: false }], vis).isPublic, false);
});

test("hint: results for another user are dropped; a new user's read starts clean", () => {
  const a = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: true }]);
  assert.equal(run([{ type: "sync_ok", uid: "u-2", isPublic: false, seq: 5 }], a), a);
  const b = run([{ type: "read_start", uid: "u-2" }], a);
  assert.equal(b.uid, "u-2");
  assert.equal(b.status, "loading");
  assert.equal(b.isPublic, null);
  assert.deepEqual(run([{ type: "reset", uid: null }], a), initialPhotoVisibility());
});

// ── FOCUS AFTER REMOVE (BUG-073) ────────────────────────────────────────────
test("focusAfterRemove: Add photo first, whenever it's showing", () => {
  assert.deepEqual(focusAfterRemove({ removedIndex: 2, remaining: 2, canAdd: true }), { kind: "add" });
  assert.deepEqual(focusAfterRemove({ removedIndex: 0, remaining: 0, canAdd: true }), { kind: "add" });
});

test("focusAfterRemove: no Add → the next photo's Remove, else the previous one", () => {
  // Removed the first of 3 (and something else filled the slot): the next one moved up to 0.
  assert.deepEqual(focusAfterRemove({ removedIndex: 0, remaining: 3, canAdd: false }), { kind: "remove", index: 0 });
  assert.deepEqual(focusAfterRemove({ removedIndex: 1, remaining: 2, canAdd: false }), { kind: "remove", index: 1 });
  // Removed the last one: there's no next, so the previous.
  assert.deepEqual(focusAfterRemove({ removedIndex: 2, remaining: 2, canAdd: false }), { kind: "remove", index: 1 });
  // Index unknown (-1) → the first remaining.
  assert.deepEqual(focusAfterRemove({ removedIndex: -1, remaining: 1, canAdd: false }), { kind: "remove", index: 0 });
});

test("focusAfterRemove: nothing left to focus (e.g. the reload failed) → the heading", () => {
  assert.deepEqual(focusAfterRemove({ removedIndex: 0, remaining: 0, canAdd: false }), { kind: "heading" });
  assert.deepEqual(focusAfterRemove(), { kind: "heading" });
});

// ── BUG-077: a Show/Hide them write belongs to the user who tapped it ───────
test("visibility write: only the user who started it hears about it (BUG-077)", () => {
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: "u-a", ok: true }), "confirmed");
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: "u-a", ok: false }), "failed");
  // B signed in while A's write was in flight: no status, focus or event.
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: "u-b", ok: true }), "drop");
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: "u-b", ok: false }), "drop");
  // Signed out meanwhile.
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: null, ok: true }), "drop");
  // No user at the start, or anything but literal true, never confirms.
  assert.equal(visibilityWriteOutcome({ startedFor: null, currentUser: null, ok: true }), "drop");
  assert.equal(visibilityWriteOutcome({ startedFor: "u-a", currentUser: "u-a", ok: "yes" }), "failed");
  assert.equal(visibilityWriteOutcome(), "drop");
});

test("visibility write: the Showing…/Hiding… state is only shown to its own user (BUG-077)", () => {
  const hint = { kind: "hidden", action: "show" };
  const busy = { uid: "u-a", hint };
  assert.equal(busyHintFor(busy, "u-a"), hint);
  assert.equal(busyHintFor(busy, "u-b"), null);
  assert.equal(busyHintFor(busy, null), null);
  assert.equal(busyHintFor(null, "u-a"), null);
  assert.equal(busyHintFor({ uid: null, hint }, null), null);
});

// ── BUG-078: the preview says "couldn't check" only after a real failure ────
test("preview: a pending read is 'checking', never 'unknown' (BUG-078)", () => {
  assert.equal(previewPhotoState({ profilePublic: true, vis: initialPhotoVisibility("u-1") }), "checking");
  assert.equal(previewPhotoState({ profilePublic: true, vis: run([{ type: "read_start", uid: "u-1" }]) }), "checking");
  assert.equal(previewPhotoState({ profilePublic: false, vis: undefined }), "checking");
  // The case Sofia hit: the first read failed, then a re-read is in flight.
  const failed = run([{ type: "read_start", uid: "u-1" }, { type: "read_failed", uid: "u-1", since: 0 }]);
  assert.equal(previewPhotoState({ profilePublic: true, vis: failed }), "unknown");
  const retrying = run([{ type: "read_start", uid: "u-1" }], failed);
  assert.equal(previewPhotoState({ profilePublic: true, vis: retrying }), "checking");
  // …and it answers.
  assert.equal(previewPhotoState({ profilePublic: true, vis: run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: true }], retrying) }), "show");
  assert.equal(previewPhotoState({ profilePublic: true, vis: run([{ type: "read_failed", uid: "u-1", since: 0 }], retrying) }), "unknown");
  // A re-read after a confirmed value keeps showing that value, not "checking".
  const known = run([{ type: "read_ok", uid: "u-1", since: 0, isPublic: false }]);
  assert.equal(previewPhotoState({ profilePublic: true, vis: run([{ type: "read_start", uid: "u-1" }], known) }), "hidden");
  // Pending never shows the photos.
  for (const p of [true, false]) assert.notEqual(previewPhotoState({ profilePublic: p, vis: initialPhotoVisibility("u-1") }), "show");
});

// ── BUG-096: a photo add/remove belongs to the user who started it ──────────
test("photo add/remove: only the user who started it hears about it (BUG-096)", () => {
  assert.equal(photoChangeOutcome({ startedFor: "u-a", currentUser: "u-a" }), "report");
  // B signed in while A's upload/remove was out (or A's photo was still being
  // prepared): no "Photo added."/"Photo removed.", no error, no event, no focus.
  assert.equal(photoChangeOutcome({ startedFor: "u-a", currentUser: "u-b" }), "drop");
  // Signed out meanwhile.
  assert.equal(photoChangeOutcome({ startedFor: "u-a", currentUser: null }), "drop");
  assert.equal(photoChangeOutcome({ startedFor: null, currentUser: null }), "drop");
  assert.equal(photoChangeOutcome(), "drop");
});

test("photo add/remove: the Preparing/Uploading/Removing state is only shown to its own user (BUG-096)", () => {
  const busy = { uid: "u-a", id: {}, kind: "uploading" };
  assert.equal(photoBusyFor(busy, "u-a"), "uploading");
  // B must not see A's "Uploading…" tile, and keeps Add photo.
  assert.equal(photoBusyFor(busy, "u-b"), null);
  assert.equal(photoBusyFor(busy, null), null);
  assert.equal(photoBusyFor(null, "u-a"), null);
  assert.equal(photoBusyFor({ uid: null, kind: "removing" }, null), null);
});

test("removeCarPhoto: a delete storage refused (empty data, no error) is not a remove (BUG-096)", async () => {
  const sbWith = result => ({ storage: { from: () => ({ remove: async () => result }) } });
  // Removed: storage returns the deleted object.
  await removeCarPhoto(sbWith({ data: [{ name: "u1/a.jpg" }], error: null }), "u1/a.jpg");
  // RLS-refused (expired session, another user's folder) or already gone:
  // no error, nothing deleted. Must not say "Photo removed."
  await assert.rejects(removeCarPhoto(sbWith({ data: [], error: null }), "u1/a.jpg"), /not removed/);
  await assert.rejects(removeCarPhoto(sbWith({ data: null, error: null }), "u1/a.jpg"), /not removed/);
  // A real error is still passed through as-is.
  const err = new Error("network down");
  await assert.rejects(removeCarPhoto(sbWith({ data: null, error: err }), "u1/a.jpg"), e => e === err);
});
