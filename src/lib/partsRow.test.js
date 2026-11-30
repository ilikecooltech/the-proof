// node --test — P1-19: the Parts row sub-line never prints a slot or variant id.
import test from "node:test";
import assert from "node:assert/strict";
import { catalogFor } from "./catalog.js";
import { lossModel, soleLoss } from "./units.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const { SLOTS, getSlotById, getVariantById } = catalogFor(P);
const { toWhpGain } = lossModel(soleLoss(P));
import { partsSubLine, SUB_LINE_MAX } from "./partsRow.js";
import { shortSlotName } from "./stages.js";

const deps = { getSlotById, getVariantById, toWhpGain };
const SLOT_IDS = new Set(SLOTS.map(s => s.id));
const VARIANT_IDS = new Set(SLOTS.flatMap(s => s.variants.map(v => v.id)));
const SHORT_WORDS = new Set(SLOTS.flatMap(s => shortSlotName(s).split(/\s+/)));
const tokens = line => line.split(/[\s·+]+/).filter(Boolean);
const otherSlot = slot => SLOTS.find(s => s.id !== slot.id);

// Every state the row has: default (each variant picked, and none), installed
// (each variant, none, and a stale id), enabler (gates / supports), needs, fuel-inert.
function* everyLine() {
  for (const slot of SLOTS) {
    const picks = [...slot.variants.map(v => v.id), undefined];
    for (const variantId of picks) for (const runPct of [null, 7, 100]) {
      yield [slot, "default", partsSubLine(slot, { variantId, missing: [], runPct }, deps)];
      yield [slot, "fuel-inert", partsSubLine(slot, { variantId, missing: [], runPct, fuelInert: true }, deps)];
      yield [slot, "needs", partsSubLine(slot, { variantId, missing: [otherSlot(slot).id], runPct }, deps)];
    }
    for (const variantId of [...picks, "no_such_variant"]) {
      yield [slot, "installed", partsSubLine(slot, { variantId, installed: true, missing: [] }, deps)];
      for (const kind of ["gates", "supports"]) {
        yield [slot, `enabler-${kind}`, partsSubLine(slot,
          { variantId, missing: [], enabler: { kind, targetId: otherSlot(slot).id, targetGain: 40 } }, deps)];
      }
    }
  }
}

test("P1-19 (3): no sub-line, in any state of any slot, contains a slot id or a variant id", () => {
  let n = 0;
  for (const [slot, state, line] of everyLine()) {
    n++;
    assert.equal(typeof line, "string", `${slot.id}/${state}`);
    for (const t of tokens(line)) {
      assert.ok(!VARIANT_IDS.has(t), `${slot.id}/${state}: "${line}" prints variant id ${t}`);
      // Four slot ids are also the words the UI names those parts with
      // (shortSlotName: "bov", "manifolds", "coilovers", "intercooler", as in
      // "needs intercooler"). Those words are allowed; any other slot id isn't.
      assert.ok(!SLOT_IDS.has(t) || SHORT_WORDS.has(t), `${slot.id}/${state}: "${line}" prints slot id ${t}`);
    }
  }
  assert.ok(n > 1000, `walked ${n} lines`);
});

test("P1-19 (1): the reported row reads \"Akrapovič · 8 options\"; a short name fits whole", () => {
  const slot = getSlotById("catback_full");
  const line = partsSubLine(slot, { variantId: "akra_slip", missing: [], runPct: null }, deps);
  assert.equal("Akrapovič Slip-On Titanium · 8 options".length, 38);
  assert.equal(line, `Akrapovič · ${slot.variants.length} options`);
  for (const [, state, l] of everyLine()) {
    if (state === "default" || state === "installed") assert.ok(l.length <= SUB_LINE_MAX || !l.includes(" · "), `${state}: "${l}" (${l.length})`);
  }
});

test("P1-19 (2): installed reads \"{brand} {label} · installed\", else the brand, else \"Installed\"", () => {
  const cat = getSlotById("catback");
  const v = cat.variants.find(x => `${x.brand} ${x.label} · installed`.length <= SUB_LINE_MAX);
  assert.equal(partsSubLine(cat, { variantId: v.id, installed: true, missing: [] }, deps), `${v.brand} ${v.label} · installed`);
  const long = getSlotById("catback_full").variants.find(x => x.id === "akra_slip");
  assert.equal(partsSubLine(getSlotById("catback_full"), { variantId: long.id, installed: true, missing: [] }, deps), "Akrapovič · installed");
  assert.equal(partsSubLine(cat, { variantId: undefined, installed: true, missing: [] }, deps), "Installed");
  assert.equal(partsSubLine(cat, { variantId: "no_such_variant", installed: true, missing: [] }, deps), "Installed");
});

test("P1-19 (2): enabler lines use the same name rule and never fall back to the slot id", () => {
  const cat = getSlotById("catback");
  const target = getSlotById("downpipe");
  const withName = partsSubLine(cat, { variantId: "awe_cb", missing: [], enabler: { kind: "supports", targetId: target.id, targetGain: 40 } }, deps);
  assert.ok(/^AWE/.test(withName) && / · supports /.test(withName), withName);
  const none = partsSubLine(cat, { variantId: undefined, missing: [], enabler: { kind: "gates", targetId: target.id, targetGain: 40 } }, deps);
  assert.ok(/^gates /.test(none) && !none.includes("catback"), none);
});
