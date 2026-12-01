// ── PARTS CATALOG ───────────────────────────────────────────────────────────
// The slot vocabulary every platform shares, and the catalog arithmetic
// (calcTotals, block normalisation, the crank total) as pure functions of a
// platform: `catalogFor(platform)` binds them to that platform's catalog and
// normalisation, so the unit tests can walk every variant of any platform
// (P1-10: the whp invariant, parts order, never-slower-than-stock). The 4.0T's
// catalog itself is src/platforms/audi-40t/catalog.js (slice 2); nothing here
// reads a platform at import (L-13).

// Tune and turbo slots: the ones that can move a block onto its normalised base.
export const TUNING_SLOTS        = new Set(["turbo_upgrade","ecu_s1","ecu_s2","ecu_custom"]);
// Fuel system hardware makes no power on its own — a stock ECU will not command
// the extra fuel, so the gain only exists once a tune can exploit it. The
// catalog's per-variant hp figures all assume that tune is present, so without
// one these slots must contribute zero (05-data-and-math.md: "fuel is inert
// without a tune"). Cost still counts: you paid for the parts either way.
export const FUEL_SLOTS = new Set(["hpfp","flex_fuel","port_inj","fuel_lines","port_inj_full"]);

export const CATEGORIES = ["Engine","Turbos","Fueling","Intake","Exhaust","Intercooler","Cooling","Manifolds","Differential","Drivetrain","Suspension","Brakes","Tires","Maintenance"];

/**
 * One platform's catalog and its arithmetic.
 *
 * Block normalisation (`platform.normalisation`, optional). On the 4.0T,
 * S6/S7/A8/S8 share the same block; stock HP differences are OEM turbo sizing
 * and factory tune, not engine differences. When aftermarket turbos or tunes
 * are added, the block normalises to a common output baseline (450, the S6/S7
 * stock level), and tune/turbo gains are read from the reference model's (s6)
 * figures. RS6/RS7 have higher compression pistons (a genuine engine
 * difference), so they stay higher. A platform without `normalisation` never
 * normalises.
 */
export function catalogFor(platform) {
  const SLOTS = platform.catalog;
  if (!Array.isArray(SLOTS)) throw new Error(`${platform.id}: no catalog`);
  const norm = platform.normalisation || null;
  const NON_RS = new Set(norm ? norm.models : []);
  const NORMALIZED_BASE = norm ? norm.baseHp : null;
  const NORMALIZED_REF_MODEL = norm ? norm.refModel : null;

  function getSlotById(id) { return SLOTS.find(s => s.id === id); }
  function getVariantById(slotId, variantId) { return getSlotById(slotId)?.variants.find(v => v.id === variantId); }

  /**
   * Does this build switch a non-RS 4.0T onto the 450 block baseline? Only a
   * tune or turbo with a STATED gain does (P1-10 ruling R6a): the stage figures
   * are quoted from the 450 block, so a stated stage moves the base with it. A
   * 0 hp entry (ecu_custom: "custom tune, gain unknown") does not, otherwise an
   * S8 with a downpipe and intake (562) dropped to 520 on adding it, and an A8
   * gained 30 hp for nothing.
   */
  function usesBlockBase(selectedMap, modelId) {
    if (!NON_RS.has(modelId)) return false;
    return Object.entries(selectedMap || {}).some(([slotId, varId]) => {
      const v = getVariantById(slotId, varId);
      return TUNING_SLOTS.has(slotId) && listsModel(v, modelId) && (v.hp[NORMALIZED_REF_MODEL] || 0) > 0;
    });
  }

  /**
   * Does the catalog list this variant for this model at all (ruling R16)? A
   * variant that isn't offered for a model must add nothing to it: it can't
   * borrow the S6 figure through the block normalisation, and it can't move the
   * base to 450. Before this, removing a8 from a Stage 2 map changed nothing,
   * because a non-RS tune always fell back to its s6 number.
   */
  function listsModel(v, modelId) {
    return !!v && Number.isFinite(v.hp?.[modelId]);
  }

  function calcTotals(selectedMap, modelId) {
    // Detect if any aftermarket tuning mod is present in this map. Any tune,
    // stated gain or not, can command fuel, so this still wakes the fuel parts.
    const hasTuningMod = Object.keys(selectedMap).some(k => TUNING_SLOTS.has(k));
    const blockBase = usesBlockBase(selectedMap, modelId);
    let hp=0, torque=0, cost=0;
    Object.entries(selectedMap).forEach(([slotId, varId]) => {
      const v = getVariantById(slotId, varId);
      if (!v) return;
      // For non-RS 4.0T with a tuning mod: normalize turbo/tune HP to S6 reference
      // (same block — stock HP differences are OEM turbo/tune, not engine)
      const hpDelta = !listsModel(v, modelId) ? 0
        : (blockBase && TUNING_SLOTS.has(slotId)) ? (v.hp[NORMALIZED_REF_MODEL] || 0)
        : (v.hp[modelId] || 0);
      // Fuel is inert without a tune: a stock ECU never commands the extra fuel.
      const inertFuel = FUEL_SLOTS.has(slotId) && !hasTuningMod;
      hp     += inertFuel ? 0 : hpDelta;
      // A hidden platform's variant may carry no torque map and a null price
      // (not sourced): both add nothing rather than throwing or reading NaN.
      torque += inertFuel ? 0 : (v.torque?.[modelId]||0);
      cost   += v.price || 0;
    });
    return { hp, torque, cost };
  }

  /**
   * A build's normalised crank TOTAL, the same arithmetic the Garage uses:
   * S6/S7/A8/S8 with a tune or turbo normalise to the 450 block baseline, and
   * the result is floored at the model's own stock (P1-10 §1), so no part list
   * makes a car slower than the factory did.
   */
  function buildCrankTotal(selectedMap, modelId, modelHp) {
    // No sourced stock hp (a null anchor): no total, rather than one built on 0.
    if (!Number.isFinite(modelHp)) return null;
    const base = usesBlockBase(selectedMap, modelId) ? NORMALIZED_BASE : modelHp;
    return Math.max(modelHp, base + calcTotals(selectedMap || {}, modelId).hp);
  }

  /**
   * A saved build map with the platform's `buildRemaps` applied (R-MR1): a
   * remapped pair moves to its new slot if that slot is empty; if the slot
   * already holds a part, that part stays and the duplicate is dropped. Never
   * mutates the input; returns the same object when nothing applies.
   */
  function normaliseBuildMap(map) {
    if (!map || typeof map !== "object") return map;
    let out = map;
    for (const r of platform.buildRemaps || []) {
      if (out[r.slot] !== r.variant) continue;
      if (out === map) out = { ...map };
      delete out[r.slot];
      if (!out[r.to]) out[r.to] = r.variant;
    }
    return out;
  }

  return {
    SLOTS, NON_RS, NORMALIZED_BASE,
    getSlotById, getVariantById, usesBlockBase, listsModel, calcTotals, buildCrankTotal,
    normaliseBuildMap,
  };
}
