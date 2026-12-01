// ── OUTBOUND VENDOR LINKS (Darrell, 2026-11-30: "tracking ready, tags off") ───
// The one place a parts link to a vendor is built. Every "View at vendor" link
// in the app goes through vendorLink(), so a vendor sees where the visit came
// from (UTM tags) and, once a program approves us and the switch is on, the
// affiliate id. Pure: no DOM, no React, so node --test covers it.
//
// D5 is A (no revenue at launch): AFFILIATE_TAGS_ENABLED is false and every id
// in lib/affiliates.js is empty, so today no link is tagged.

import { AFFILIATES, AFFILIATE_TAGS_ENABLED, affiliateKeyFor, normaliseHost } from "./affiliates.js";

export const UTM = Object.freeze({
  utm_source: "theproof",
  utm_medium: "referral",
  utm_campaign: "parts",
});

const enc = encodeURIComponent;

/**
 * The link for one catalog variant's buyUrl.
 *
 * @param variant  a catalog variant ({ id, buyUrl, … })
 * @param ctx      { platform, slot, placement }: where the link is shown. Not
 *                 put in the URL (the vendor doesn't need it); `placement` is
 *                 echoed back so `affiliate_click` names the surface the link
 *                 was built for.
 * @param opts     { affiliates, tagsEnabled }: test seams; default to the real
 *                 table and master switch.
 * @returns { href, tagged, vendorDomain, placement } or null when buyUrl is empty or not
 *          an http(s) URL.
 *
 * Rules: the URL's own query and hash are kept byte for byte; a UTM key the URL
 * already carries is never overwritten; utm_content is the variant id. The
 * affiliate param is added only when the master switch is on AND the vendor's
 * entry is enabled with a non-empty id and a known param, and never replaces a
 * value the URL already has.
 */
export function vendorLink(variant, ctx = {}, opts = {}) {
  const { affiliates = AFFILIATES, tagsEnabled = AFFILIATE_TAGS_ENABLED } = opts;
  const raw = typeof variant?.buyUrl === "string" ? variant.buyUrl.trim() : "";
  if (!raw) return null;

  let url;
  try { url = new URL(raw); } catch { return null; }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!url.hostname) return null;

  const have = url.searchParams;
  const add = [];
  for (const [k, v] of Object.entries(UTM)) if (!have.has(k)) add.push(`${k}=${enc(v)}`);
  if (variant.id && !have.has("utm_content")) add.push(`utm_content=${enc(variant.id)}`);

  const key = affiliateKeyFor(url.hostname, affiliates);
  const aff = key ? affiliates[key] : null;
  let tagged = false;
  if (tagsEnabled && aff?.enabled && aff.param && String(aff.id || "").trim() && !have.has(aff.param)) {
    add.push(`${enc(aff.param)}=${enc(String(aff.id).trim())}`);
    tagged = true;
  }

  // Append to the raw query rather than re-serialising searchParams, which
  // would re-encode the vendor's own parameters (e.g. %20 → +).
  if (add.length) {
    const q = url.search.replace(/^\?/, "");
    url.search = q ? `${q}&${add.join("&")}` : add.join("&");
  }

  return { href: url.toString(), tagged, vendorDomain: normaliseHost(url.hostname), placement: ctx?.placement ?? null };
}

/** rel for a vendor link: `sponsored` only when the link carries an affiliate id. */
export function vendorRel(link) {
  return link?.tagged ? "sponsored noopener noreferrer" : "noopener noreferrer";
}
