import { useEffect, useId, useRef, useState } from "react";
import "./CarPhotos.css";
import { MAX_CAR_PHOTOS, canAddPhoto, photoAlt, focusAfterRemove } from "../lib/carPhotos.js";
import { reencodePhoto, PhotoError } from "../lib/reencodePhoto.js";
import { listCarPhotos, uploadCarPhoto, removeCarPhoto } from "../lib/carPhotosApi.js";

// ── CAR PHOTOS ───────────────────────────────────────────────────────────────
// Up to 3 owner photos, kept in the private `car-photos` bucket and shown
// through short-lived signed URLs. Signed-in owners only: the storage policies
// key every object to auth.uid(), and most visitors don't have one yet.
//
//   <CarPhotosEditor> — Profile: add / remove your own.
//   <CarPhotoStrip>   — the public page sheet: someone's photos, read-only.
//                       Renders nothing at all when there are none.

// Loads `uid`'s photos. `version` re-runs the load after an add or remove.
// `loadedVersion` says which load the photos came from, so the editor can
// wait for the reload that follows a remove before moving focus.
function usePhotos(sb, uid, version) {
  const [state, setState] = useState({ uid: null, version: -1, photos: [], failed: false });
  useEffect(() => {
    if (!uid) return undefined;
    let live = true;
    listCarPhotos(sb, uid)
      .then(photos => { if (live) setState({ uid, version, photos, failed: false }); })
      .catch(e => {
        console.warn("car photos: list failed", e);
        if (live) setState({ uid, version, photos: [], failed: true });
      });
    return () => { live = false; };
  }, [sb, uid, version]);
  const current = state.uid === uid;
  return {
    photos: current ? state.photos : [], loaded: current, failed: current && state.failed,
    loadedVersion: current ? state.version : -1,
  };
}

const plainError = e =>
  e instanceof PhotoError ? e.message
  : /row-level security|unauthori[sz]ed|403/i.test(String(e?.message || e?.statusCode || ""))
    ? "You need to be signed in to change your photos."
  : /payload too large|413|exceeded the maximum/i.test(String(e?.message || e?.statusCode || ""))
    ? "That photo is too large. Try a different one."
  : "That didn't work. Check your connection and try again.";

export function CarPhotosEditor({ sb, userId, year, carLabel, isPublic, visibilityFailed = false, onEvent, onSignIn }) {
  const uid = useId();
  const inputRef = useRef(null);
  const addRef = useRef(null);
  const headingRef = useRef(null);
  const gridRef = useRef(null);
  const focusAfter = useRef(null);                 // { version, removedIndex } after a remove
  const [version, setVersion] = useState(0);
  const { photos, loaded, failed, loadedVersion } = usePhotos(sb, userId, version);
  const [busy, setBusy] = useState(null);         // null | "preparing" | "uploading" | "removing"
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [confirming, setConfirming] = useState(null);   // photo path awaiting "Remove?"
  const keepRef = useRef(null);

  useEffect(() => { if (confirming) keepRef.current?.focus(); }, [confirming]);

  // BUG-073: the Remove button that had focus is gone, and "Add photo" only
  // comes back once the list has reloaded. So move focus after that reload,
  // not in doRemove itself.
  useEffect(() => {
    const pending = focusAfter.current;
    if (!pending || busy || loadedVersion !== pending.version) return;
    focusAfter.current = null;
    const target = focusAfterRemove({
      removedIndex: pending.removedIndex,
      remaining: photos.length,
      canAdd: !!addRef.current,
    });
    if (target.kind === "add") addRef.current?.focus();
    else if (target.kind === "remove") gridRef.current?.querySelectorAll(".cph-remove")[target.index]?.focus();
    else headingRef.current?.focus();
  }, [busy, loadedVersion, photos.length]);

  if (!userId) {
    return (
      <section className="cph" aria-labelledby={`${uid}-h`}>
        <h2 className="pfx-h2" id={`${uid}-h`}>Car photos</h2>
        <div className="cph-signin">
          <p className="cph-signin-body">Adding photos of your car needs an account, so only you can change them.</p>
          <button type="button" className="pfx-acct-cta cph-signin-cta" onClick={onSignIn}>Sign in to add photos</button>
        </div>
      </section>
    );
  }

  const count = photos.length;
  const canAdd = loaded && !failed && canAddPhoto(count) && !busy;

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";               // picking the same file again still fires
    if (!file) return;
    setError(""); setConfirming(null);
    if (!canAddPhoto(count)) { setError(`You can add up to ${MAX_CAR_PHOTOS} photos.`); return; }
    try {
      setBusy("preparing"); setStatus("Preparing photo…");
      const { blob } = await reencodePhoto(file);
      setBusy("uploading"); setStatus("Uploading photo…");
      await uploadCarPhoto(sb, userId, blob, count);
      onEvent?.("car_photo_added", { count: count + 1 });
      setStatus("Photo added.");
      setVersion(v => v + 1);
    } catch (err) {
      if (!(err instanceof PhotoError)) console.warn("car photos: add failed", err);
      setStatus("");
      setError(plainError(err));
    } finally {
      setBusy(null);
    }
  }

  async function doRemove(path) {
    const removedIndex = photos.findIndex(p => p.path === path);
    setError(""); setBusy("removing"); setStatus("Removing photo…");
    try {
      await removeCarPhoto(sb, path);
      onEvent?.("car_photo_removed", { count: Math.max(0, count - 1) });
      setStatus("Photo removed.");
      setConfirming(null);
      focusAfter.current = { version: version + 1, removedIndex };
      setVersion(version + 1);
    } catch (err) {
      console.warn("car photos: remove failed", err);
      setStatus("");
      setError(plainError(err));
    } finally {
      setBusy(null);
    }
  }

  const confirmIdx = photos.findIndex(p => p.path === confirming);

  return (
    <section className="cph" aria-labelledby={`${uid}-h`}>
      <h2 className="pfx-h2" id={`${uid}-h`} ref={headingRef} tabIndex={-1}>
        Car photos <span className="cph-count">{loaded ? `${count} of ${MAX_CAR_PHOTOS}` : ""}</span>
      </h2>
      <ul className="cph-grid" aria-label="Your car photos" ref={gridRef}>
        {photos.map((p, i) => (
          <li key={p.path} className="cph-tile">
            <img className="cph-img" src={p.url} alt={photoAlt(year, carLabel, i + 1)} decoding="async" />
            <button type="button" className="cph-remove" disabled={!!busy}
              aria-label={`Remove photo ${i + 1}`} aria-expanded={confirming === p.path}
              onClick={() => { setError(""); setConfirming(c => (c === p.path ? null : p.path)); }}>
              Remove
            </button>
          </li>
        ))}
        {(busy === "preparing" || busy === "uploading") && (
          <li className="cph-tile cph-pending" aria-hidden="true">
            <span className="cph-pending-lbl">{busy === "preparing" ? "Preparing…" : "Uploading…"}</span>
          </li>
        )}
        {canAdd && (
          <li className="cph-tile">
            <button type="button" ref={addRef} className="cph-add" onClick={() => inputRef.current?.click()}>
              <span className="cph-add-plus" aria-hidden="true">+</span>
              <span>Add photo</span>
            </button>
          </li>
        )}
      </ul>
      <input ref={inputRef} className="sr-only" type="file" accept="image/*" tabIndex={-1} aria-hidden="true" onChange={onPick} />

      {confirmIdx >= 0 && (
        <div className="cph-confirm" role="group" aria-label={`Remove photo ${confirmIdx + 1}?`}>
          <span className="cph-confirm-q">Remove photo {confirmIdx + 1}? This can&rsquo;t be undone.</span>
          <span className="cph-confirm-btns">
            <button type="button" ref={keepRef} className="pfx-acct-cta cph-keep" disabled={!!busy} onClick={() => setConfirming(null)}>Keep</button>
            <button type="button" className="pfx-acct-cta cph-del" disabled={!!busy} onClick={() => doRemove(confirming)}>
              {busy === "removing" ? "Removing…" : "Remove"}
            </button>
          </span>
        </div>
      )}

      {!loaded && <p className="cph-hint">Loading your photos…</p>}
      {failed && <p className="cph-err" role="alert">Your photos didn&rsquo;t load. Check your connection and reopen Profile.</p>}
      {error && <p className="cph-err" role="alert">{error}</p>}
      {visibilityFailed && (
        <p className="cph-err" role="alert">We couldn&rsquo;t update who can see your photos. Try the switch below again.</p>
      )}
      {loaded && !failed && count >= MAX_CAR_PHOTOS && !busy && (
        <p className="cph-hint">That&rsquo;s {MAX_CAR_PHOTOS} photos, the most you can add. Remove one to add another.</p>
      )}
      <p className="cph-hint">Cover your plate if you&rsquo;d rather not show it.</p>
      <p className="cph-hint">
        {isPublic ? "Anyone can see these on your public page." : "Only you can see these until your build is public."}
        {" "}We remove location data from every photo.
      </p>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
    </section>
  );
}

// Read-only. `privateNote`: the owner previewing a private page sees a line
// saying the photos are hidden from others, instead of the photos.
export function CarPhotoStrip({ sb, ownerId, year, carLabel, privateNote = false }) {
  const { photos } = usePhotos(sb, ownerId, 0);
  if (!ownerId || photos.length === 0) return null;
  if (privateNote) {
    return (
      <p className="cph-strip-note">
        Your {photos.length === 1 ? "photo shows" : `${photos.length} photos show`} here once your build is public.
      </p>
    );
  }
  return (
    <ul className="cph-strip" aria-label="Car photos">
      {photos.map((p, i) => (
        <li key={p.path} className="cph-strip-item">
          <img className="cph-img" src={p.url} alt={photoAlt(year, carLabel, i + 1)} loading="lazy" decoding="async" />
        </li>
      ))}
    </ul>
  );
}
