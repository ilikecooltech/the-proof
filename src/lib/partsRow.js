// ── PARTS ROW SUB-LINE ──────────────────────────────────────────────────────
// The one mono line under a Parts row's name. Pure, so the unit suite can walk
// every slot in every state. Moved out of App.jsx (subLineFor) unchanged.
//
// The sub-line carries id · % run · option count, or the prerequisite where
// one exists. It must not wrap, so it degrades rather than overflows.
import { shortSlotName } from "./stages.js";

export const SUB_LINE_MAX = 34;

/**
 * @param slot   the catalog slot
 * @param state  { variantId, installed, enabler, missing, runPct, fuelInert }
 * @param deps   { getSlotById, toWhpGain }
 */
export function partsSubLine(slot, { variantId, installed, enabler, missing, runPct, fuelInert }, { getSlotById, toWhpGain }) {
  if (installed) return `${variantId || slot.id} · installed`;
  if (enabler) {
    const verb = enabler.kind === "gates" ? "gates" : "supports";
    const target = getSlotById(enabler.targetId);
    return `${variantId || slot.id} · ${verb} ${shortSlotName(target)} +${toWhpGain(enabler.targetGain)}`;
  }
  const pct = runPct != null ? `${runPct}% run this` : null;
  if (missing.length) {
    const needs = `needs ${missing.map(m => shortSlotName(getSlotById(m))).join(" + ")}`;
    return [pct, needs].filter(Boolean).join(" · ");
  }
  // Fuel hardware makes nothing until a tune can command it — the estimator
  // credits it with zero, so the row says so rather than implying the gain
  // is available today.
  if (fuelInert) return [variantId, "needs tune"].filter(Boolean).join(" · ");
  const opts = slot.variants.length > 1 ? `${slot.variants.length} options` : null;
  const full = [variantId, pct, opts].filter(Boolean).join(" · ");
  if (full.length <= SUB_LINE_MAX) return full;
  const trimmed = [variantId, pct].filter(Boolean).join(" · ");
  return trimmed.length <= SUB_LINE_MAX ? trimmed : (pct || variantId || "");
}
