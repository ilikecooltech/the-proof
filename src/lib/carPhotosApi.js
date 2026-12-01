// ── CAR PHOTOS: SUPABASE STORAGE CALLS ───────────────────────────────────────
// Takes the app's client as an argument so this module never creates its own
// (and the demo's stub works unchanged). Who may read or write what is decided
// by the storage.objects policies in eng/car-photos-storage.sql, not here:
// owners write their own folder, and anyone may read a folder whose profile is
// public. A private folder lists as empty for everyone but its owner.

import {
  CAR_PHOTO_BUCKET, MAX_CAR_PHOTOS, SIGNED_URL_SECONDS,
  photoPath, photosFromList, canAddPhoto,
} from "./carPhotos.js";

// → [{ path, name, url }] oldest first, at most MAX_CAR_PHOTOS. Photos whose
// signed URL can't be made are dropped rather than shown as broken images.
export async function listCarPhotos(sb, uid) {
  if (!sb?.storage || !uid) return [];
  const bucket = sb.storage.from(CAR_PHOTO_BUCKET);
  const { data, error } = await bucket.list(String(uid), {
    limit: MAX_CAR_PHOTOS + 5, sortBy: { column: "name", order: "asc" },
  });
  if (error) throw error;
  const photos = photosFromList(uid, data);
  if (!photos.length) return [];
  const { data: signed, error: sErr } = await bucket.createSignedUrls(photos.map(p => p.path), SIGNED_URL_SECONDS);
  if (sErr) throw sErr;
  const byPath = Object.fromEntries((signed || []).filter(s => s?.signedUrl && !s.error).map(s => [s.path, s.signedUrl]));
  return photos.filter(p => byPath[p.path]).map(p => ({ ...p, url: byPath[p.path] }));
}

export async function uploadCarPhoto(sb, uid, blob, currentCount) {
  if (!canAddPhoto(currentCount)) throw new Error(`You can add up to ${MAX_CAR_PHOTOS} photos.`);
  const path = photoPath(uid);
  const { error } = await sb.storage.from(CAR_PHOTO_BUCKET).upload(path, blob, {
    contentType: "image/jpeg", cacheControl: "3600", upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function removeCarPhoto(sb, path) {
  const { error } = await sb.storage.from(CAR_PHOTO_BUCKET).remove([path]);
  if (error) throw error;
}
