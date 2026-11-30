// node --test — P1-19: the Parts row sub-line never prints a slot or variant id.
import test from "node:test";
import assert from "node:assert/strict";
import { catalogFor } from "./catalog.js";
import { lossModel, soleLoss } from "./units.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const { SLOTS, getSlotById, getVariantById } = catalogFor(P);
const { toWhpGain } = lossModel(soleLoss(P));
import { partsSubLine, SUB_LINE_MAX, namesOf } from "./partsRow.js";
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

// ── Theo's voice check ────────────────────────────────────────────────────────
test("P1-19: no sub-line in any state of any slot exceeds SUB_LINE_MAX, and no part is named by a vendor stage", () => {
  for (const [slot, state, line] of everyLine()) {
    assert.ok(line.length <= SUB_LINE_MAX, `${slot.id}/${state}: "${line}" is ${line.length}`);
  }
  // "needs stage 2" is the app's own tune-stage word for a slot (08 §6) and is
  // fine; a vendor's product name like "Stage 2+" never names a part here.
  for (const slot of SLOTS) for (const v of slot.variants) {
    for (const n of namesOf(slot, v.id, getVariantById)) assert.ok(!/\bstages?\b|\bstg\b/i.test(n), `${v.id}: "${n}"`);
  }
});

test("P1-19: within a slot, no two variants produce the same line in the same state", () => {
  const states = [
    { missing: [], runPct: null }, { missing: [], runPct: 100 },
    { missing: [], installed: true }, { missing: [], fuelInert: true },
  ];
  for (const slot of SLOTS) {
    if (slot.variants.length < 2) continue;
    states.push({ missing: [], enabler: { kind: "supports", targetId: otherSlot(slot).id, targetGain: 243 } });
    for (const st of states) {
      let lines = slot.variants.map(v => partsSubLine(slot, { ...st, variantId: v.id }, deps));
      // Theo: on an enabler line the gain outranks the name, so a line that
      // had to drop the name ("supports stage 1 +219") is allowed to repeat.
      if (st.enabler) lines = lines.filter(l => l.includes(" · "));
      assert.equal(new Set(lines).size, lines.length, `${slot.id} ${JSON.stringify(st)}: ${lines.join(" | ")}`);
    }
    states.pop();
  }
});

test("P1-19: short names are 16 characters at most and never a stage name", () => {
  for (const v of SLOTS.flatMap(s => s.variants)) {
    if (v.short == null) continue;
    assert.ok(typeof v.short === "string" && v.short.length > 0 && v.short.length <= 16, `${v.id}: "${v.short}"`);
    assert.ok(!/\bstages?\b|\bstg\b/i.test(v.short), v.id);
  }
});

test("P1-19: Theo's sample lines", () => {
  const line = (slotId, variantId, st = {}) => partsSubLine(getSlotById(slotId), { variantId, missing: [], ...st }, deps);
  const gates = { enabler: { kind: "gates", targetId: "turbo_upgrade", targetGain: 280 } };
  assert.equal(line("ecu_custom", "ds1_srm", gates), `DS1 · gates turbo +${toWhpGain(280)}`);
  assert.equal(line("fuel_lines", "10an", { installed: true }), "R/E -10AN · installed");
  assert.equal(line("ecu_s1", "srm_s1", { runPct: 10 }), `SRM · 10% run this · ${getSlotById("ecu_s1").variants.length} options`);
  assert.equal(line("port_inj_full", "nos_port", { installed: true }), "Nitrous Outlet · installed");
});

test("P1-19 (Theo): enabler lines keep the gain over the name, and drop the gain only if still over 34", () => {
  const enabler = (slotId, variantId, targetId, kind = "supports") =>
    partsSubLine(getSlotById(slotId), { variantId, missing: [], enabler: { kind, targetId, targetGain: 280 } }, deps);
  const g = toWhpGain(280);
  assert.equal(enabler("ecu_custom", "ds1_srm", "turbo_upgrade", "gates"), `DS1 · gates turbo +${g}`);
  // Too long with any name: the number stays, the name goes.
  const noName = enabler("turbo_upgrade", "g40_1150", "ecu_s1");
  assert.equal(noName, `supports stage 1 +${g}`);
  // And every enabler line, named or not, fits.
  for (const slot of SLOTS) for (const v of [...slot.variants, { id: undefined }]) for (const t of SLOTS.slice(0, 8)) {
    const l = partsSubLine(slot, { variantId: v.id, missing: [], enabler: { kind: "supports", targetId: t.id, targetGain: 1000 } }, deps);
    assert.ok(l.length <= SUB_LINE_MAX, `${slot.id}/${v.id}: "${l}"`);
  }
});

test("P1-19 (Theo): a long needs list caps as \"needs {first} + {k} more\"", () => {
  const slot = getSlotById("turbo_upgrade");
  const missing = ["ecu_custom", "hpfp", "port_inj", "downpipe"].filter(id => getSlotById(id));
  assert.ok(missing.length >= 3);
  const line = partsSubLine(slot, { variantId: "ts1", missing, runPct: 49 }, deps);
  const first = shortSlotName(getSlotById(missing[0]));
  assert.equal(line, `needs ${first} + ${missing.length - 1} more`);
  assert.ok(line.length <= SUB_LINE_MAX, line);
  // Two short names that fit are listed in full, with the % when it fits.
  const two = partsSubLine(slot, { variantId: "ts1", missing: ["downpipe"], runPct: 49 }, deps);
  assert.ok(!/more$/.test(two) && two.length <= SUB_LINE_MAX, two);
});
