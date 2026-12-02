// ── CAR PHOTOS: SUPABASE STORAGE CALLS ───────────────────────────────────────
// Takes the app's client as an argument so this module never creates its own
// (and the demo's stub works unchanged). Who may read or write what is decided
// by the storage.objects policies in eng/car-photos-storage.sql, not here:
// owners write their own folder, and anyone may read a folder whose owner's
// car_photo_visibility row is public (written only by that owner, never
// inferred from profiles.public). A private folder lists as empty for
// everyone but its owner.

import {
  CAR_PHOTO_BUCKET, MAX_CAR_PHOTOS, SIGNED_URL_SECONDS,
  photoPath, photosFromList, canAddPhoto,
  CAR_PHOTO_VISIBILITY_TABLE, visibilityRow,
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

// Storage answers a delete it refused (RLS: an expired session, someone
// else's folder) with no error and an empty `data`, so an empty `data` counts
// as "not removed" (BUG-096). Never "Photo removed." for a photo that's still
// there.
export async function removeCarPhoto(sb, path) {
  const { data, error } = await sb.storage.from(CAR_PHOTO_BUCKET).remove([path]);
  if (error) throw error;
  if (!Array.isArray(data) || data.length === 0) throw new Error("car photos: photo not removed (refused or already gone)");
}

// Reads the caller's OWN visibility row (owner-only SELECT under RLS).
// → { ok: true, isPublic } — no row means private — or { ok: false } on any
// failure. Never throws, never writes.
export async function readPhotoVisibility(sb, uid) {
  if (!sb?.from || !uid) return { ok: false };
  try {
    const { data, error } = await sb.from(CAR_PHOTO_VISIBILITY_TABLE)
      .select("is_public").eq("user_id", String(uid)).maybeSingle();
    if (error) throw error;
    return { ok: true, isPublic: data?.is_public === true };
  } catch (e) {
    console.warn("car photos: couldn't read photo visibility:", e);
    return { ok: false };
  }
}

// Keeps the owner's photo visibility row in step with "Show my build
// publicly". Never throws: a failure is logged and reported as false, so the
// caller can say so, but nothing breaks render. No session → nothing to write
// (the row is keyed to auth.uid()).
export async function setPhotoVisibility(sb, uid, isPublic) {
  if (!sb?.from || !uid) return false;
  try {
    const { error } = await sb.from(CAR_PHOTO_VISIBILITY_TABLE)
      .upsert(visibilityRow(uid, isPublic), { onConflict: "user_id" });
    if (error) throw error;
    return true;
  } catch (e) {
    console.warn("car photos: visibility sync failed — photos keep their previous visibility:", e);
    return false;
  }
}
