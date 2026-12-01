// ── AFFILIATE TABLE (Darrell, 2026-11-30: "tracking ready, tags off") ──────────
// One entry per vendor domain that a parts link can point at. Every link to a
// vendor goes through lib/outboundLink.js, which reads this table.
//
// D5 is still A (no revenue at launch), so every entry is off and every id is
// empty. Turning one on later takes three things, in this order:
//   1. the vendor's program approves us and gives an id (Marcus records it in `notes`)
//   2. the Version B disclosure is live (P0-09) and hosting is on Vercel Pro
//      (Hobby is non-commercial)
//   3. set that entry's `id` and `enabled: true`, AND flip AFFILIATE_TAGS_ENABLED
// Until all three, no link carries an affiliate id, whatever this table says.
//
// `param` is the query parameter the program reads, where the program works by
// a query parameter. `null` means we don't know yet. Many vendor programs run
// through a network (AvantLink, ShareASale, Impact, CJ) that uses a redirect
// link instead of a parameter; such a vendor stays untagged here until the link
// builder learns that form. Nothing here is a confirmed program unless
// `program` names one.
//
// Keys are the registrable domain without "www." (subdomains such as
// shop.hoosiertire.com fall back to hoosiertire.com). A test checks that every
// 4.0T catalog buyUrl has an entry, so a new vendor can't slip through untracked.

/** Master switch. While false, no link is ever tagged. */
export const AFFILIATE_TAGS_ENABLED = false;

const UNKNOWN = "No program confirmed. Marcus to check whether one exists and how it links (param or network redirect).";

const entry = (program = "unknown", param = null, notes = UNKNOWN) =>
  Object.freeze({ param, id: "", enabled: false, program, notes });

export const AFFILIATES = Object.freeze({
  "034motorsport.com":         entry(),
  "achtuning.com":             entry(),
  "aemelectronics.com":        entry(),
  "akrapovic.com":             entry("unknown", null, "Manufacturer site; may not sell direct in the US. " + UNKNOWN),
  "amazon.com":                entry("Amazon Associates", "tag", "Associates tag goes in `tag`. Needs an approved Associates account."),
  "armmotorsports.com":        entry(),
  "atpturbo.com":              entry(),
  "awe-tuning.com":            entry(),
  "capristoexhaust.com":       entry(),
  "cloud9ab.com":              entry(),
  "ctsturbo.com":              entry(),
  "ecstuning.com":             entry(),
  "eventuri.net":              entry(),
  "goapr.com":                 entry(),
  "hoosiertire.com":           entry(),
  "ind-distribution.com":      entry(),
  "injectordynamics.com":      entry(),
  "jhmotorsports.com":         entry(),
  "jxbperformance.com":        entry(),
  "klasen-motors.com":         entry(),
  "mickeythompsontires.com":   entry(),
  "milltekcorp.com":           entry(),
  "mishimoto.com":             entry(),
  "ngpracing.com":             entry(),
  "nitrousoutlet.com":         entry(),
  "osgikenusa.com":            entry(),
  "performancebyie.com":       entry(),
  "progressiveparts.com":      entry(),
  "remus-exhausts.com":        entry(),
  "sillyrabbitmotorsport.com": entry(),
  "summitracing.com":          entry(),
  "tgkmotorsport.com":         entry(),
  "tialsport.com":             entry(),
  "tirerack.com":              entry(),
  "urotuning.com":             entry(),
  "vagbremtechnic.com":        entry(),
  "vividracing.com":           entry(),
  "wagner-tuning.com":         entry(),
  "whiteline.com.au":          entry(),
  "xonarotor.com":             entry(),
});

/** "www.Shop.Example.com" → "shop.example.com". */
export function normaliseHost(host) {
  return String(host || "").toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
}

/**
 * The table key for a host, or null: the host itself, else each parent domain
 * down to two labels (shop.hoosiertire.com → hoosiertire.com).
 */
export function affiliateKeyFor(host, table = AFFILIATES) {
  const labels = normaliseHost(host).split(".").filter(Boolean);
  for (let i = 0; i <= labels.length - 2; i++) {
    const key = labels.slice(i).join(".");
    if (Object.prototype.hasOwnProperty.call(table, key)) return key;
  }
  return null;
}
