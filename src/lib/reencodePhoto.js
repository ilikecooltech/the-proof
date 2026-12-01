// ── RE-ENCODE A CAR PHOTO BEFORE UPLOAD ──────────────────────────────────────
// Same idea as compressDraggyImage in App.jsx (draw into a canvas, export
// JPEG), made strict for photos other people can see:
//   - refuse wrong types and files over 20 MB BEFORE decoding;
//   - long edge ≤ 1600 px, JPEG quality 0.82, stepping down until < 500 KB;
//   - output is always image/jpeg, and never over the bucket's 1 MB limit;
//   - EXIF (including GPS location) is gone. The canvas drops it, and
//     stripJpegMetadata removes any APPn block a browser might still write.
//
// `deps` lets node --test swap the browser parts (decode, encode) for fakes;
// the app never passes it.

import {
  checkPhotoFile, fitLongEdge, stripJpegMetadata, isJpeg, HEIC_TYPE,
  LONG_EDGE, QUALITY_LADDER, TARGET_UPLOAD_BYTES, MAX_UPLOAD_BYTES,
} from "./carPhotos.js";

export class PhotoError extends Error {}

// Browser decode. createImageBitmap applies the EXIF orientation, so a
// portrait phone photo stays upright once its EXIF is gone; <img> is the
// fallback for browsers without the option.
async function browserDecode(file) {
  if (typeof createImageBitmap === "function") {
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
      return { source: bmp, width: bmp.width, height: bmp.height, close: () => bmp.close?.() };
    } catch { /* fall through to <img> */ }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode failed"));
      el.src = url;
    });
    return { source: img, width: img.naturalWidth, height: img.naturalHeight, close: () => {} };
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Returns a function (quality) => Promise<Uint8Array> of JPEG bytes.
function browserEncoder(decoded, width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext("2d");
  // JPEG has no alpha: a transparent PNG would otherwise go black.
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(decoded.source, 0, 0, width, height);
  return quality => new Promise((resolve, reject) => {
    canvas.toBlob(async blob => {
      if (!blob) return reject(new Error("encode failed"));
      resolve(new Uint8Array(await blob.arrayBuffer()));
    }, "image/jpeg", quality);
  });
}

const defaultDeps = {
  decode: browserDecode,
  makeEncoder: browserEncoder,
  toBlob: bytes => new Blob([bytes], { type: "image/jpeg" }),
};

// → { blob, bytes, width, height, quality }. Throws PhotoError with a plain
// sentence the UI can show as-is.
export async function reencodePhoto(file, deps = defaultDeps) {
  const d = { ...defaultDeps, ...deps };
  const check = checkPhotoFile(file);
  if (!check.ok) throw new PhotoError(check.message);

  let decoded;
  try {
    decoded = await d.decode(file);
  } catch {
    throw new PhotoError(HEIC_TYPE.test(file.type || "") || HEIC_TYPE.test(file.name || "")
      ? "This browser can't open HEIC photos. Pick a JPEG, or share it from your camera roll as \"Most compatible\"."
      : "We couldn't open that photo. Try a different one.");
  }

  try {
    const { width, height } = fitLongEdge(decoded.width, decoded.height, LONG_EDGE);
    const encode = d.makeEncoder(decoded, width, height);
    let best = null;
    for (const quality of QUALITY_LADDER) {
      const raw = await encode(quality);
      if (!isJpeg(raw)) throw new PhotoError("We couldn't convert that photo. Try a different one.");
      const bytes = stripJpegMetadata(raw);
      best = { bytes, width, height, quality };
      if (bytes.length <= TARGET_UPLOAD_BYTES) break;
    }
    if (best.bytes.length > MAX_UPLOAD_BYTES) {
      throw new PhotoError("That photo is still too large after shrinking it. Try a different one.");
    }
    return { ...best, blob: d.toBlob(best.bytes) };
  } finally {
    decoded.close?.();
  }
}
