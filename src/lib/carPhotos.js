// ── CAR PHOTOS: PURE RULES ───────────────────────────────────────────────────
// Everything here is plain JS with no DOM, so the node --test suite can pin it.
// The browser-only half (decode → canvas → JPEG) is reencodePhoto.js; the
// Supabase Storage calls are carPhotosApi.js.
//
// Storage design (eng/car-photos-storage.sql): private bucket `car-photos`,
// object path `{auth.uid()}/{timestamp}-{random}.jpg`. The folder name is what
// the RLS policies check, so the path builder below is load-bearing.

export const CAR_PHOTO_BUCKET   = "car-photos";
export const MAX_CAR_PHOTOS     = 3;
export const MAX_INPUT_BYTES    = 20 * 1024 * 1024;  // refuse before decoding
export const MAX_UPLOAD_BYTES   = 1024 * 1024;       // = the bucket's file_size_limit
export const TARGET_UPLOAD_BYTES = 500 * 1024;       // what the quality ladder aims for
export const LONG_EDGE          = 1600;
export const QUALITY_LADDER     = [0.82, 0.72, 0.62, 0.5];
export const SIGNED_URL_SECONDS = 60 * 60;

// Types we accept. HEIC/HEIF only get through if the browser can decode them
// (Safari can; most others can't), which reencodePhoto finds out by trying.
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/jpg", "image/pjpeg", "image/png", "image/webp", "image/heic", "image/heif"]);
const ACCEPTED_EXT   = /\.(jpe?g|png|webp|heic|heif)$/i;

export const HEIC_TYPE = /^image\/hei[cf]$|\.hei[cf]$/i;

// File-like check BEFORE any decoding: { ok: true } or { ok: false, message }.
// Some platforms hand over an empty `type` (HEIC on Windows, some Android
// pickers), so the extension is the fallback, never the only check.
export function checkPhotoFile(file) {
  if (!file) return { ok: false, message: "No photo was picked." };
  const type = String(file.type || "").toLowerCase();
  const name = String(file.name || "");
  const typeOk = type ? ACCEPTED_TYPES.has(type) : ACCEPTED_EXT.test(name);
  if (!typeOk) {
    return { ok: false, message: "That file isn't a photo we can use. Pick a JPEG, PNG, WebP or HEIC image." };
  }
  if (!(file.size > 0)) return { ok: false, message: "That photo is empty. Try picking it again." };
  if (file.size > MAX_INPUT_BYTES) {
    return { ok: false, message: "That photo is over 20 MB. Pick a smaller one." };
  }
  return { ok: true };
}

// Scale (w, h) so the long edge is at most `max`. Never upscales.
export function fitLongEdge(w, h, max = LONG_EDGE) {
  if (!(w > 0) || !(h > 0)) throw new Error("image has no size");
  const long = Math.max(w, h);
  if (long <= max) return { width: Math.round(w), height: Math.round(h) };
  const k = max / long;
  return { width: Math.max(1, Math.round(w * k)), height: Math.max(1, Math.round(h * k)) };
}

// `{uid}/{timestamp}-{random}.jpg`. The uid must be a single path segment, or
// the RLS folder check would be looking at the wrong thing.
export function photoPath(uid, now = Date.now(), rand = randomToken()) {
  const id = String(uid || "");
  if (!id || /[/\\]/.test(id) || id === "." || id === "..") throw new Error("photoPath needs a signed-in user id");
  const r = String(rand).replace(/[^a-z0-9]/gi, "").slice(0, 16) || "x";
  return `${id}/${Math.floor(now)}-${r}.jpg`;
}

export function randomToken() {
  const c = globalThis.crypto;
  if (c?.getRandomValues) {
    const b = c.getRandomValues(new Uint8Array(6));
    return [...b].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  return Math.random().toString(36).slice(2, 14);
}

// The cap the UI enforces (the insert policy enforces it again server-side).
export const canAddPhoto = count => count < MAX_CAR_PHOTOS;
export const slotsLeft   = count => Math.max(0, MAX_CAR_PHOTOS - count);

// Storage `list()` rows → the photos we show, oldest first (the timestamp
// prefix makes name order = upload order). Ignores anything that isn't one of
// ours, e.g. the `.emptyFolderPlaceholder` the dashboard creates.
export function photosFromList(uid, rows) {
  return (rows || [])
    .filter(r => r && /^\d+-[a-z0-9]+\.jpg$/i.test(r.name || ""))
    .map(r => ({ path: `${uid}/${r.name}`, name: r.name }))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .slice(0, MAX_CAR_PHOTOS);
}

export function photoAlt(year, carLabel, n) {
  return `${[year, carLabel].filter(Boolean).join(" ")} photo ${n}`.trim();
}

// ── JPEG METADATA ───────────────────────────────────────────────────────────
// Canvas re-encoding already drops EXIF in every browser we know of. This is
// the belt to that braces: walk the JPEG's marker segments and drop every APPn
// except APP0 (JFIF) and APP14 (Adobe colour transform), plus COM comments.
// EXIF, GPS, XMP, IPTC and maker notes all live in APP1/APP13, so none survive.

const SOI = 0xd8, SOS = 0xda, EOI = 0xd9, COM = 0xfe;
const isApp = m => m >= 0xe0 && m <= 0xef;

export function isJpeg(bytes) {
  return !!bytes && bytes.length > 3 && bytes[0] === 0xff && bytes[1] === SOI && bytes[2] === 0xff;
}

// [{ marker, start, end }] for each header segment up to (not including) SOS.
export function jpegSegments(bytes) {
  if (!isJpeg(bytes)) throw new Error("not a JPEG");
  const out = [];
  let i = 2;
  while (i < bytes.length) {
    if (bytes[i] !== 0xff) throw new Error(`bad JPEG marker at ${i}`);
    let m = bytes[i + 1];
    while (m === 0xff) { i++; m = bytes[i + 1]; }       // fill bytes
    if (m === SOS || m === EOI) { out.push({ marker: m, start: i, end: bytes.length }); break; }
    if (m >= 0xd0 && m <= 0xd7) { i += 2; continue; }   // RSTn: no length
    if (i + 3 >= bytes.length) throw new Error("truncated JPEG");
    const len = (bytes[i + 2] << 8) | bytes[i + 3];
    if (len < 2 || i + 2 + len > bytes.length) throw new Error("truncated JPEG segment");
    out.push({ marker: m, start: i, end: i + 2 + len });
    i += 2 + len;
  }
  return out;
}

const segText = (bytes, s, n) => String.fromCharCode(...bytes.subarray(s.start + 4, Math.min(s.end, s.start + 4 + n)));

export function hasExif(bytes) {
  return jpegSegments(bytes).some(s => s.marker === 0xe1 && segText(bytes, s, 6) === "Exif\0\0");
}

// Any APP1 Exif block whose IFD0 carries the GPSInfo pointer tag (0x8825).
export function hasGps(bytes) {
  for (const s of jpegSegments(bytes)) {
    if (s.marker !== 0xe1 || segText(bytes, s, 6) !== "Exif\0\0") continue;
    const tiff = bytes.subarray(s.start + 10, s.end);
    const le = tiff[0] === 0x49;
    const u16 = o => (le ? tiff[o] | (tiff[o + 1] << 8) : (tiff[o] << 8) | tiff[o + 1]);
    const u32 = o => (le ? (tiff[o] | (tiff[o + 1] << 8) | (tiff[o + 2] << 16)) + tiff[o + 3] * 2 ** 24
                         : tiff[o] * 2 ** 24 + ((tiff[o + 1] << 16) | (tiff[o + 2] << 8) | tiff[o + 3]));
    const ifd = u32(4);
    const n = u16(ifd);
    for (let k = 0; k < n; k++) if (u16(ifd + 2 + k * 12) === 0x8825) return true;
  }
  return false;
}

export function stripJpegMetadata(bytes) {
  const segs = jpegSegments(bytes);
  const keep = [bytes.subarray(0, 2)];
  for (const s of segs) {
    const drop = (isApp(s.marker) && s.marker !== 0xe0 && s.marker !== 0xee) || s.marker === COM;
    if (!drop) keep.push(bytes.subarray(s.start, s.end));
  }
  const total = keep.reduce((n, b) => n + b.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const b of keep) { out.set(b, o); o += b.length; }
  return out;
}

// ── WHO CAN SEE THE PHOTOS ──────────────────────────────────────────────────
// The read policy trusts public.car_photo_visibility, not profiles.public:
// until Phase B anyone can overwrite a profiles row, but only the owner can
// write their own visibility row (owner-only RLS). Private is the default
// when there's no row. The Profile switch writes this row as well.
export const CAR_PHOTO_VISIBILITY_TABLE = "car_photo_visibility";

export function visibilityRow(uid, isPublic, now = new Date()) {
  const id = String(uid || "");
  if (!id) throw new Error("visibilityRow needs a signed-in user id");
  return { user_id: id, is_public: isPublic === true, updated_at: now.toISOString() };
}

// ── WHAT THE OWNER IS TOLD (BUG-074) ────────────────────────────────────────
// The owner's hint follows the visibility row the server enforces, never
// profiles.public. `isPublic` only ever holds a *confirmed* value: one read
// from the owner's own row (no row = private), or a write that came back OK.
// A failed write leaves it as it was. Nothing here writes or backfills a row.
//
// status: "idle" (not read yet) | "loading" | "known" | "error" (read failed)
// pending: writes in flight. failed: which write last failed, or null.
// confirmSeq: the sequence number of the last confirmed write. Reads carry
// `since` (the latest write sequence when they started), so a read that began
// before a write confirmed can't overwrite it with older data. Callers keep
// one ever-increasing counter for `seq` / `since`.
export function initialPhotoVisibility(uid = null) {
  return { uid: uid || null, status: "idle", isPublic: null, pending: 0, failed: null, confirmSeq: 0 };
}

export function photoVisibilityReducer(state, action) {
  let s = state || initialPhotoVisibility();
  const a = action || {};
  // A different (or no) signed-in user starts from nothing.
  if (a.type === "reset") return initialPhotoVisibility(a.uid);
  if (a.uid !== undefined && a.uid !== s.uid) {
    // Results for someone else (e.g. after a sign-out) are dropped.
    if (s.uid !== null && a.type !== "read_start") return s;
    s = initialPhotoVisibility(a.uid);
  }
  switch (a.type) {
    case "read_start":
      // Re-reads keep showing the last confirmed value until they answer.
      return s.status === "known" ? s : { ...s, status: "loading" };
    case "read_ok":
      if (a.since < s.confirmSeq) return s;            // a write confirmed meanwhile; it's newer
      return { ...s, status: "known", isPublic: a.isPublic === true };
    case "read_failed":
      if (a.since < s.confirmSeq) return s;
      // Keep a value we already confirmed; otherwise claim nothing.
      return s.status === "known" ? s : { ...s, status: "error", isPublic: null };
    case "sync_start":
      return { ...s, pending: s.pending + 1, failed: null };
    case "sync_ok":
      return { ...s, pending: Math.max(0, s.pending - 1), status: "known", isPublic: a.isPublic === true,
        confirmSeq: Number.isFinite(a.seq) ? a.seq : s.confirmSeq + 1 };
    case "sync_failed":
      return { ...s, pending: Math.max(0, s.pending - 1), failed: a.source || "switch" };
    default:
      return s;
  }
}

// → { kind, action } for the owner's hint line.
//   kind: "checking" | "unknown" | "public" | "private" | "hidden" (build
//   public, photos not) | "exposed" (build hidden, photos still public)
//   action: null | "show" | "hide" — the one-tap fix for a mismatch.
export function photoVisibilityHint({ profilePublic, vis } = {}) {
  const v = vis || initialPhotoVisibility();
  if (v.pending > 0 || v.status === "loading" || v.status === "idle") return { kind: "checking", action: null };
  if (v.status !== "known") return { kind: "unknown", action: null };
  const pagePublic = profilePublic === true;
  if (v.isPublic === true) return pagePublic ? { kind: "public", action: null } : { kind: "exposed", action: "hide" };
  return pagePublic ? { kind: "hidden", action: "show" } : { kind: "private", action: null };
}

// BUG-077: a Show/Hide them write belongs to the user who tapped it. When it
// comes back, only that same user (still signed in) is told about it: the
// status line, the focus move and car_photos_visibility_fixed. If the user
// changed meanwhile (or signed out), the result is dropped here; the reducer
// already keeps it off the new user's row state.
//   → "confirmed" | "failed" | "drop"
export function visibilityWriteOutcome({ startedFor, currentUser, ok } = {}) {
  if (!startedFor || startedFor !== currentUser) return "drop";
  return ok === true ? "confirmed" : "failed";
}

// The editor's "Showing…/Hiding…" state is only shown to the user whose write
// it is. → the mismatch being fixed, or null.
export function busyHintFor(visBusy, userId) {
  return visBusy && userId && visBusy.uid === userId ? visBusy.hint : null;
}

// BUG-096: a photo add or remove belongs to the user who started it, the same
// way BUG-077 treats Show/Hide them. After each await, the editor goes on (and
// says "Photo added." / shows an error / fires car_photo_added or
// car_photo_removed / moves focus) only if that same user is still signed in.
//   → "report" | "drop"
export function photoChangeOutcome({ startedFor, currentUser } = {}) {
  return startedFor && startedFor === currentUser ? "report" : "drop";
}

// The editor's "Preparing…/Uploading…/Removing…" state ({ uid, kind }) is
// only shown to the user whose change it is. → the kind, or null.
export function photoBusyFor(busy, userId) {
  return busy && userId && busy.uid === userId ? busy.kind : null;
}

// The owner's preview of their public page: show the photos only when the row
// is confirmed public; otherwise say why not, without guessing.
//   → "show" | "until-public" | "hidden" | "checking" | "unknown"
// "checking" while the read hasn't answered yet (BUG-078); "unknown" only
// once it has actually failed.
export function previewPhotoState({ profilePublic, vis } = {}) {
  const v = vis || initialPhotoVisibility();
  if (v.status === "known" && v.isPublic === true) return "show";
  if (v.status === "idle" || v.status === "loading") return "checking";
  if (v.status !== "known") return "unknown";
  return profilePublic === true ? "hidden" : "until-public";
}

// ── FOCUS AFTER A REMOVE ────────────────────────────────────────────────────
// Where keyboard focus goes once the list has reloaded after a remove:
// "Add photo" if it's showing, else the photo that took the removed one's
// place (or the one before it, if the last was removed), else the heading.
export function focusAfterRemove({ removedIndex = 0, remaining = 0, canAdd = false } = {}) {
  if (canAdd) return { kind: "add" };
  if (remaining > 0) {
    const i = Math.min(Math.max(0, Math.floor(removedIndex) || 0), remaining - 1);
    return { kind: "remove", index: i };
  }
  return { kind: "heading" };
}
