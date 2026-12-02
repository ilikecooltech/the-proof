import { useEffect, useId, useRef, useState } from "react";
import "./CarPhotos.css";
import { MAX_CAR_PHOTOS, canAddPhoto, photoAlt, focusAfterRemove, visibilityWriteOutcome, busyHintFor, photoChangeOutcome, photoBusyFor } from "../lib/carPhotos.js";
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

// What the owner is told about who can see their photos (BUG-074). `hint`
// comes from photoVisibilityHint(): the server's visibility row, never
// profiles.public. "checking" / "unknown" claim neither state.
const HINT_TEXT = {
  checking: "Checking who can see these…",
  unknown: "We couldn’t check who can see these right now.",
  public: "Anyone can see these on your public page.",
  private: "Only you can see these until your build is public.",
  hidden: "Your build is public, but your photos are hidden.",
  exposed: "Your build is hidden, but your photos can still be seen.",
};
const ACTION = {
  show: { label: "Show them", busy: "Showing…", done: "Your photos are now on your public page." },
  hide: { label: "Hide them", busy: "Hiding…", done: "Your photos are hidden. Only you can see them." },
};
const VISIBILITY_FAILED = {
  switch: "We couldn’t update who can see your photos. Try the switch below again.",
  show: "We couldn’t show your photos. Try again.",
  hide: "We couldn’t hide your photos. Try again.",
};

export function CarPhotosEditor({
  sb, userId, year, carLabel, hint = { kind: "checking", action: null }, visibilityFailed = null,
  onOpen, onSetVisibility, onEvent, onSignIn,
}) {
  const uid = useId();
  const inputRef = useRef(null);
  const addRef = useRef(null);
  const headingRef = useRef(null);
  const gridRef = useRef(null);
  const focusAfter = useRef(null);                 // { version, removedIndex } after a remove
  const [version, setVersion] = useState(0);
  const { photos, loaded, failed, loadedVersion } = usePhotos(sb, userId, version);
  // { uid, id, kind }: kind is "preparing" | "uploading" | "removing". Only shown
  // to the user whose change it is (BUG-096).
  const [busyOp, setBusyOp] = useState(null);
  const busy = photoBusyFor(busyOp, userId);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [confirming, setConfirming] = useState(null);   // photo path awaiting "Remove?"
  const keepRef = useRef(null);
  const hintRef = useRef(null);
  // The mismatch being fixed: { uid, hint }. Kept while the write is in
  // flight, so the button (which has focus) stays put instead of flashing to
  // "Checking…". Only shown to the user who started it (BUG-077).
  const [visBusy, setVisBusy] = useState(null);
  const activeVisBusy = busyHintFor(visBusy, userId);
  const focusHint = useRef(false);
  // Who is signed in right now, for writes that come back later (BUG-077).
  const currentUserRef = useRef(userId);
  useEffect(() => {
    currentUserRef.current = userId;
    focusHint.current = false;
    focusAfter.current = null;          // BUG-096: no focus move left over from the last user
  }, [userId]);
  // A different user starts with no busy state, error, open "Remove?" or
  // announcement left over from the last one (BUG-077, BUG-096). (Adjusting
  // state during render, not in an effect.)
  const [shownFor, setShownFor] = useState(userId);
  if (shownFor !== userId) {
    setShownFor(userId);
    setVisBusy(null);
    setStatus("");
    setBusyOp(null);
    setError("");
    setConfirming(null);
  }

  useEffect(() => { if (confirming) keepRef.current?.focus(); }, [confirming]);

  // Read the owner's own visibility row each time the editor opens (or the
  // signed-in user changes). A read, never a write.
  const onOpenRef = useRef(onOpen);
  useEffect(() => { onOpenRef.current = onOpen; });
  useEffect(() => { if (userId) onOpenRef.current?.(); }, [userId]);

  // Once a fix is confirmed the button goes away; put focus on the line that
  // replaced it (after that render, not before).
  useEffect(() => {
    if (!focusHint.current || activeVisBusy || hint.action) return;
    focusHint.current = false;
    hintRef.current?.focus();
  }, [activeVisBusy, hint.action, hint.kind]);

  async function doVisibility(h) {
    if (activeVisBusy || !onSetVisibility || !userId) return;
    const write = { uid: userId, hint: h };
    setVisBusy(write); setStatus("");
    const ok = await onSetVisibility(h.action === "show");
    // Only clear our own busy state; a newer write may have replaced it.
    setVisBusy(cur => (cur === write ? null : cur));
    // BUG-077: if someone else is signed in now, they hear nothing about it.
    if (visibilityWriteOutcome({ startedFor: write.uid, currentUser: currentUserRef.current, ok }) !== "confirmed") return;
    onEvent?.("car_photos_visibility_fixed", { public: h.action === "show" });
    setStatus(ACTION[h.action].done);
    focusHint.current = true;
  }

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
    const op = { uid: userId, id: {} };
    // BUG-096: after each await, go on only if the same user is signed in.
    const mine = () => photoChangeOutcome({ startedFor: op.uid, currentUser: currentUserRef.current }) === "report";
    try {
      setBusyOp({ ...op, kind: "preparing" }); setStatus("Preparing photo…");
      const { blob } = await reencodePhoto(file);
      if (!mine()) return;               // never sent: someone else is signed in now
      setBusyOp({ ...op, kind: "uploading" }); setStatus("Uploading photo…");
      await uploadCarPhoto(sb, op.uid, blob, count);
      if (!mine()) return;
      onEvent?.("car_photo_added", { count: count + 1 });
      setStatus("Photo added.");
      setVersion(v => v + 1);
    } catch (err) {
      if (!(err instanceof PhotoError)) console.warn("car photos: add failed", err);
      if (!mine()) return;
      setStatus("");
      setError(plainError(err));
    } finally {
      // Only clear our own busy state; a newer change may have replaced it.
      setBusyOp(cur => (cur?.id === op.id ? null : cur));
    }
  }

  async function doRemove(path) {
    const removedIndex = photos.findIndex(p => p.path === path);
    const op = { uid: userId, id: {} };
    const mine = () => photoChangeOutcome({ startedFor: op.uid, currentUser: currentUserRef.current }) === "report";
    setError(""); setBusyOp({ ...op, kind: "removing" }); setStatus("Removing photo…");
    try {
      await removeCarPhoto(sb, path);
      if (!mine()) return;               // BUG-096: the new user hears nothing about it
      onEvent?.("car_photo_removed", { count: Math.max(0, count - 1) });
      setStatus("Photo removed.");
      setConfirming(null);
      focusAfter.current = { version: version + 1, removedIndex };
      setVersion(version + 1);
    } catch (err) {
      console.warn("car photos: remove failed", err);
      if (!mine()) return;
      setStatus("");
      setError(plainError(err));
    } finally {
      setBusyOp(cur => (cur?.id === op.id ? null : cur));
    }
  }

  const confirmIdx = photos.findIndex(p => p.path === confirming);
  const shownHint = activeVisBusy || hint;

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
        <p className="cph-err" role="alert">{VISIBILITY_FAILED[visibilityFailed] || VISIBILITY_FAILED.switch}</p>
      )}
      {loaded && !failed && count >= MAX_CAR_PHOTOS && !busy && (
        <p className="cph-hint">That&rsquo;s {MAX_CAR_PHOTOS} photos, the most you can add. Remove one to add another.</p>
      )}
      <p className="cph-hint">Cover your plate if you&rsquo;d rather not show it.</p>
      {shownHint.action && ACTION[shownHint.action] ? (
        <div className="cph-vis">
          <p className="cph-vis-q">{HINT_TEXT[shownHint.kind]}</p>
          <button type="button" className="pfx-acct-cta cph-vis-cta" aria-disabled={!!activeVisBusy || undefined}
            onClick={() => doVisibility(shownHint)}>
            {activeVisBusy ? ACTION[shownHint.action].busy : ACTION[shownHint.action].label}
          </button>
        </div>
      ) : (
        <p className="cph-hint" ref={hintRef} tabIndex={-1}>{HINT_TEXT[hint.kind] || HINT_TEXT.unknown}</p>
      )}
      <p className="cph-hint">We remove location data from every photo.</p>
      <p className="sr-only" role="status" aria-live="polite">{status}</p>
    </section>
  );
}

// Read-only. `state` (from previewPhotoState) is for the owner previewing
// their own page: anything but "show" replaces the photos with a line saying
// why visitors don't see them. Visitors' pages always use "show" — the server
// already hides a private folder from them.
export function CarPhotoStrip({ sb, ownerId, year, carLabel, state = "show" }) {
  const { photos } = usePhotos(sb, ownerId, 0);
  if (!ownerId || photos.length === 0) return null;
  if (state !== "show") {
    const n = photos.length;
    const these = n === 1 ? "Your photo" : `Your ${n} photos`;
    return (
      <p className="cph-strip-note">
        {state === "until-public" ? `${these} ${n === 1 ? "shows" : "show"} here once your build is public.`
          : state === "hidden" ? `${these} ${n === 1 ? "is" : "are"} hidden from visitors. Show ${n === 1 ? "it" : "them"} from Car photos in Profile.`
          : state === "checking" ? `Checking whether visitors can see ${n === 1 ? "your photo" : "your photos"}…`
          : `We couldn’t check whether visitors can see ${n === 1 ? "your photo" : "your photos"}.`}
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
