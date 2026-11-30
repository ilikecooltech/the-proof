// ── PARTS ROW SUB-LINE ──────────────────────────────────────────────────────
// The one mono line under a Parts row's name. Pure, so the unit suite can walk
// every slot in every state. Moved out of App.jsx (subLineFor).
//
// P1-19 (with Theo's voice check): the line names the part as the owner reads
// it. Names are tried in order, "{brand} {label}", then the variant's `short`,
// then the brand, and the first whose whole line fits SUB_LINE_MAX is used.
// Vendor "Stage" names never appear (a stage is a tune level, 08 §6), so a
// name containing one is skipped. Every path respects SUB_LINE_MAX: when no
// name fits, the line drops the name rather than overflow. It never prints a
// slot id or a variant id: an installed slot with no catalog variant reads
// "Installed". It must not wrap, so it degrades rather than overflows.
import { shortSlotName } from "./stages.js";

export const SUB_LINE_MAX = 34;

const join = parts => parts.filter(Boolean).join(" · ");
const STAGE_NAME = /\bstages?\b|\bstg\b/i;
const fits = line => line.length <= SUB_LINE_MAX;

/**
 * The variant's names, longest first: "{brand} {label}", short, brand. A
 * short or brand that another variant in the same slot shares is dropped, so
 * two options in one slot never read alike.
 */
export function namesOf(slot, variantId, getVariantById) {
  const v = variantId ? getVariantById(slot.id, variantId) : null;
  if (!v) return [];
  const others = (slot.variants || []).filter(o => o.id !== v.id);
  const shared = n => others.some(o => o.short === n || o.brand === n);
  const out = [];
  const full = [v.brand, v.label].filter(Boolean).join(" ");
  for (const [n, mustBeOwn] of [[full, false], [v.short, true], [v.brand, true]]) {
    if (!n || STAGE_NAME.test(n) || out.includes(n) || (mustBeOwn && shared(n))) continue;
    out.push(n);
  }
  return out;
}

/** The first name whose line, with `rest`, fits; null when none does. */
function pick(names, rest) {
  return names.find(n => fits(join([n, ...rest]))) ?? null;
}

/** "{name} · {tail}" with the longest name that fits, else just the tail. */
function named(names, tail) {
  const n = pick(names, [tail]);
  return n ? join([n, tail]) : tail;
}

/**
 * @param slot   the catalog slot
 * @param state  { variantId, installed, enabler, missing, runPct, fuelInert }
 * @param deps   { getSlotById, getVariantById, toWhpGain }
 */
export function partsSubLine(slot, { variantId, installed, enabler, missing, runPct, fuelInert }, { getSlotById, getVariantById, toWhpGain }) {
  const names = namesOf(slot, variantId, getVariantById);
  if (installed) return names.length ? named(names, "installed") : "Installed";
  if (enabler) {
    const verb = enabler.kind === "gates" ? "gates" : "supports";
    const target = getSlotById(enabler.targetId);
    const what = `${verb} ${shortSlotName(target)}`;
    const gain = `${what} +${toWhpGain(enabler.targetGain)}`;
    // Keep the part's name before the gain: drop "+N" if that is what it takes.
    for (const tail of [gain, what]) {
      const n = pick(names, [tail]);
      if (n) return join([n, tail]);
    }
    return gain;
  }
  const pct = runPct != null ? `${runPct}% run this` : null;
  if (missing.length) {
    const needs = `needs ${missing.map(m => shortSlotName(getSlotById(m))).join(" + ")}`;
    const line = join([pct, needs]);
    return fits(line) ? line : needs;
  }
  // Fuel hardware makes nothing until a tune can command it — the estimator
  // credits it with zero, so the row says so rather than implying the gain
  // is available today.
  if (fuelInert) return named(names, "needs tune");
  const opts = slot.variants.length > 1 ? `${slot.variants.length} options` : null;
  // Keep the most: name · % · options, then name · %, then % · options, then
  // %, then the name alone.
  for (const rest of [[pct, opts], [pct]]) {
    const n = pick(names, rest);
    if (n) return join([n, ...rest]);
  }
  if (fits(join([pct, opts]))) return join([pct, opts]);
  return pct || pick(names, []) || "";
}
