// ── PARTS ROW SUB-LINE ──────────────────────────────────────────────────────
// The one mono line under a Parts row's name. Pure, so the unit suite can walk
// every slot in every state. Moved out of App.jsx (subLineFor).
//
// P1-19: the line names the part as the owner reads it, "{brand} {label}",
// when the whole line fits SUB_LINE_MAX, else the brand alone; then the
// existing trimming. It never prints a slot id or a variant id: an installed
// slot with no catalog variant reads "Installed".
// It must not wrap, so it degrades rather than overflows.
import { shortSlotName } from "./stages.js";

export const SUB_LINE_MAX = 34;

const join = parts => parts.filter(Boolean).join(" · ");

/** The variant's two names: "{brand} {label}" and the brand-only fallback. */
function namesOf(slot, variantId, getVariantById) {
  const v = variantId ? getVariantById(slot.id, variantId) : null;
  if (!v) return null;
  const full = [v.brand, v.label].filter(Boolean).join(" ");
  return full ? { full, short: v.brand || full } : null;
}

/** The full name when the whole line fits, else the short one. */
function fitName(names, rest) {
  if (!names) return null;
  return join([names.full, ...rest]).length <= SUB_LINE_MAX ? names.full : names.short;
}

/**
 * @param slot   the catalog slot
 * @param state  { variantId, installed, enabler, missing, runPct, fuelInert }
 * @param deps   { getSlotById, getVariantById, toWhpGain }
 */
export function partsSubLine(slot, { variantId, installed, enabler, missing, runPct, fuelInert }, { getSlotById, getVariantById, toWhpGain }) {
  const names = namesOf(slot, variantId, getVariantById);
  if (installed) return names ? join([fitName(names, ["installed"]), "installed"]) : "Installed";
  if (enabler) {
    const verb = enabler.kind === "gates" ? "gates" : "supports";
    const target = getSlotById(enabler.targetId);
    const what = `${verb} ${shortSlotName(target)} +${toWhpGain(enabler.targetGain)}`;
    return join([fitName(names, [what]), what]);
  }
  const pct = runPct != null ? `${runPct}% run this` : null;
  if (missing.length) {
    const needs = `needs ${missing.map(m => shortSlotName(getSlotById(m))).join(" + ")}`;
    return join([pct, needs]);
  }
  // Fuel hardware makes nothing until a tune can command it — the estimator
  // credits it with zero, so the row says so rather than implying the gain
  // is available today.
  if (fuelInert) return join([fitName(names, ["needs tune"]), "needs tune"]);
  const opts = slot.variants.length > 1 ? `${slot.variants.length} options` : null;
  const name = fitName(names, [pct, opts]);
  const full = join([name, pct, opts]);
  if (full.length <= SUB_LINE_MAX) return full;
  const trimmed = join([name, pct]);
  return trimmed.length <= SUB_LINE_MAX ? trimmed : (pct || name || "");
}
