// ── ANALYTICS HELPERS (P1-02, growth/funnel.md) ────────────────────────────────
// Pure helpers behind App.jsx's track(): the safe wrapper, first-touch UTM
// attribution, and the enums the funnel events carry. No React, no PostHog
// import (the client is passed in), so node --test covers all of it.
//
// The rule for every prop (funnel.md §3): no email, no name, no raw handle, no
// free text. Enums, booleans and the product's own measurements only.

/**
 * A track() that is a no-op without a key (local dev, the demo build) and can
 * never throw into the app. `debug` (dev only) sees every event that would
 * have been sent, so the demo build can show "fires once per action".
 */
export function makeTrack(client, { enabled, debug } = {}) {
  return function track(event, props = {}) {
    try {
      if (typeof debug === "function") debug(event, props);
      if (!enabled || !client || typeof client.capture !== "function") return;
      client.capture(event, props);
    } catch { /* analytics must never break the app */ }
  };
}

/** Run fn(client) only with a key and a client, swallowing any error. */
export function safeCall(client, enabled, fn) {
  if (!enabled || !client) return;
  try { fn(client); } catch { /* analytics must never break the app */ }
}

export const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];

/**
 * First-touch attribution: the landing URL's UTM params as person properties
 * for `$set_once` (`initial_utm_source`, …). null when the URL has none, so a
 * later visit with no UTMs sends nothing and one with different UTMs can't
 * overwrite the first (that's what $set_once guarantees server-side).
 * Values are trimmed and capped; they are campaign labels we hand out.
 */
export function firstTouchProps(search) {
  let p;
  try { p = new URLSearchParams(search || ""); } catch { return null; }
  const out = {};
  for (const k of UTM_KEYS) {
    const v = (p.get(k) || "").trim().slice(0, 100);
    if (v) out[`initial_${k}`] = v;
  }
  return Object.keys(out).length ? out : null;
}

/**
 * The referrer as a bare domain: "facebook.com", "direct" when there is none
 * (or it can't be parsed), "internal" when it is our own host. Never a path or
 * query, which is where handles and tokens live.
 */
export function referrerDomain(referrer, ownHost = "") {
  if (!referrer) return "direct";
  let host;
  try { host = new URL(referrer).hostname.toLowerCase(); } catch { return "direct"; }
  if (!host) return "direct";
  const bare = h => String(h || "").toLowerCase().replace(/^www\./, "");
  if (ownHost && bare(host) === bare(ownHost)) return "internal";
  return bare(host);
}

/**
 * Where a run's evidence came from (funnel.md §3b), from what the run carries:
 *   datalog             a log file was attached and parsed
 *   datalog_unverified  a log file was attached but couldn't be parsed
 *   draggy_ocr          the numbers came from a Draggy screenshot read by OCR
 *   video               a slip/video link only
 *   none                typed in, nothing attached
 * A log wins over OCR, as it does in runProof.
 */
export function evidenceKind(run, { fromOcr = false } = {}) {
  if (!run) return "none";
  // Verified-edits S1: a measured value changed after the evidence read it.
  if (run.mismatch) return "none";
  if (run.datalog) return run.datalog.parsed ? "datalog" : "datalog_unverified";
  if (fromOcr) return "draggy_ocr";
  if (run.videoUrl && !run.videoNotEvidence) return "video";   // BUG-088
  return "none";
}

const num = v => { const n = parseFloat(String(v ?? "").replace(/[^\d.-]/g, "")); return Number.isFinite(n) ? n : null; };

/** True when the saved time or trap/mph differs from what OCR read. */
export function editedAfterOcr(run, ocr) {
  if (!ocr || !run) return false;
  const same = (a, b) => num(a) === num(b);
  return !same(run.time, ocr.time) || !same(run.mph, ocr.mph);
}

/**
 * A held run's distance from its expected time, bucketed: a precise delta plus
 * a precise time can fingerprint a named row on a small board (funnel.md §3a).
 */
export function deltaBucket(verdict) {
  const d = num(verdict?.delta), e = num(verdict?.expected);
  if (d == null || e == null || e <= 0) return null;
  const pct = Math.abs(d) / e * 100;
  return pct < 5 ? "lt_5pct" : pct <= 15 ? "5_15pct" : "gt_15pct";
}

/** Density altitude as a number of feet, or null ("-65 ft" → -65). Never the typed text. */
export function daNumber(da) { return num(da); }

/**
 * The fuel field is free text; analytics gets an enum: "E30", "93_oct",
 * "race", "other", or null when empty.
 */
export function fuelTag(fuel) {
  const s = String(fuel || "").trim();
  if (!s) return null;
  const e = s.match(/\bE\s?-?(\d{1,3})\b/i);
  if (e && +e[1] <= 100) return `E${+e[1]}`;
  const o = s.match(/\b(8[5-9]|9\d|1[01]\d)\b/);
  if (o) return `${o[1]}_oct`;
  if (/race|vp\b|c16|q16|ms109|sunoco/i.test(s)) return "race";
  return "other";
}

/** A select value passes through only if it is one of the known options. */
export function enumOr(value, allowed, fallback = "other") {
  if (value == null || value === "") return null;
  return allowed.includes(value) ? value : fallback;
}
