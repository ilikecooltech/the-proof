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

/**
 * One line per name list: all names (today's line), then only names shorter
 * than the longest, and so on, then none. Shorter names, never longer ones.
 */
function alternatives(names, lineFor) {
  const out = [lineFor(names)];
  const lengths = [...new Set(names.map(n => n.length))].sort((a, b) => b - a);
  for (const len of lengths) {
    const line = lineFor(names.filter(n => n.length < len));
    if (!out.includes(line)) out.push(line);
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
export function partsSubLine(slot, state, deps) {
  return partsSubLines(slot, state, deps)[0];
}

/**
 * The same line with ever shorter names (BUG-053): the first is partsSubLine;
 * each next one drops the longest remaining name, the last carries none. The
 * row shows the first whose segments fit its measured column (SubLine).
 */
export function partsSubLines(slot, state, deps) {
  return alternatives(namesOf(slot, state.variantId, deps.getVariantById), names => partsLine(slot, state, deps, names));
}

function partsLine(slot, { installed, enabler, missing, runPct, fuelInert }, { getSlotById, toWhpGain }, names) {
  if (installed) return names.length ? named(names, "installed") : "Installed";
  if (enabler) {
    const verb = enabler.kind === "gates" ? "gates" : "supports";
    const target = getSlotById(enabler.targetId);
    const what = `${verb} ${shortSlotName(target)}`;
    const gain = `${what} +${toWhpGain(enabler.targetGain)}`;
    // Theo: the number outranks the name. {name} · {gain}, then {gain}, then
    // {what} only if the gain alone is still over the limit.
    const n = pick(names, [gain]);
    if (n) return join([n, gain]);
    return fits(gain) ? gain : what;
  }
  const pct = runPct != null ? `${runPct}% run this` : null;
  if (missing.length) {
    const parts = missing.map(m => shortSlotName(getSlotById(m)));
    const all = `needs ${parts.join(" + ")}`;
    // Drop the % first, then cap the list: "needs custom map + 2 more".
    for (const line of [join([pct, all]), all]) if (fits(line)) return line;
    return parts.length > 1 ? `needs ${parts[0]} + ${parts.length - 1} more` : all;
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

// ── GARAGE BUILD MAP SUB-LINE (BUG-051) ─────────────────────────────────────
// The Garage build map's line under each slot, on the same naming rule as the
// Parts rows: the part's name ("{brand} {label}", else short, else brand) and
// the row's reason, within SUB_LINE_MAX, never a slot or variant id.
//
//   installed  "{name} · installed", or "Installed" with no catalog variant
//   next       "{name} · clears {chip}" (the chip it clears), else "{name}",
//              else "next up"; the chip outranks the name if both can't fit
//   open       "{name} · {pct}% of builds" for the path's popular pick,
//              else "{pct}% of builds"
//   plan       the Planner map: "{name} · {tail}" ("survives end-state",
//              "replaced at the goal", "buy once, at the goal") with the
//              longest name whose segment fits, then the name alone, then
//              "{tail}" (BUG-055: see planLines)

/**
 * @param slot   the catalog slot
 * @param state  { kind: "inst" | "next" | "open" | "plan", variantId, pct, clears, tail }
 * @param deps   { getVariantById }
 */
export function buildMapSubLine(slot, state, deps) {
  return buildMapSubLines(slot, state, deps)[0];
}

/** buildMapSubLine with ever shorter names, as partsSubLines (BUG-053). */
export function buildMapSubLines(slot, state, deps) {
  const names = namesOf(slot, state.variantId, deps.getVariantById);
  if (state.kind === "plan") return planLines(names, state.tail);
  return alternatives(names, n => buildMapLine(state, n));
}

/**
 * Planner rows (BUG-055): keep the reason with a shorter name before dropping
 * the reason. Order: {full} · {reason}, {short} · {reason}, {brand} · {reason},
 * then {full}, {short}, {brand} alone, then the reason alone.
 *
 * Unlike the Parts rows these lines aren't held to SUB_LINE_MAX as a whole:
 * SubLine wraps them after the "·", so the reason goes to a second line rather
 * than being dropped. Each segment still fits SUB_LINE_MAX, and SubLine shows
 * the first line whose segments fit the measured column.
 */
function planLines(names, reason) {
  const out = [];
  const add = line => { if (line && !out.includes(line)) out.push(line); };
  const ok = n => n.length <= SUB_LINE_MAX;
  for (const n of names) if (ok(n) && ok(reason)) add(join([n, reason]));
  for (const n of names) if (ok(n)) add(n);
  add(reason);
  return out;
}

function buildMapLine({ kind, pct, clears, tail: planTail }, names) {
  if (kind === "plan") {
    // The Planner row's marker already says KEEPS / ORPH, so the part's name
    // outranks the reason: "{name} · {tail}", then "{name}", then "{tail}".
    const n = pick(names, [planTail]);
    if (n) return join([n, planTail]);
    return pick(names, []) ?? planTail;
  }
  if (kind === "inst") return names.length ? named(names, "installed") : "Installed";
  if (kind === "next") {
    if (clears) return named(names, `clears ${clears}`);
    return pick(names, []) ?? "next up";
  }
  const tail = pct != null ? `${pct}% of builds` : null;
  if (!tail) return pick(names, []) ?? "";
  return named(names, tail);
}

// Where a sub-line may wrap, and the narrow-column fallback, live in
// components/SubLine.jsx (BUG-052/053/054).
