// node --test — BUG-051: the Garage build map names parts, never prints a catalog id.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogFor } from "./catalog.js";
import { getPlatform } from "../platforms/index.js";
import { buildMapSubLine, SUB_LINE_MAX } from "./partsRow.js";
import { shortSlotName } from "./stages.js";

const P = getPlatform("audi-40t");
const { SLOTS, getSlotById, getVariantById } = catalogFor(P);
const deps = { getVariantById };
const SLOT_IDS = new Set(SLOTS.map(s => s.id));
const VARIANT_IDS = new Set(SLOTS.flatMap(s => s.variants.map(v => v.id)));
// Slot ids that are also the UI's own part words (as in P1-19's test).
const SHORT_WORDS = new Set(SLOTS.flatMap(s => shortSlotName(s).split(/\s+/)));
const tokens = line => line.split(/[\s·+▲]+/).filter(Boolean);
// The caution chips clearsChip() can name (App.jsx healthFor labels, lower-cased).
const CHIPS = ["fuel sys ▲", "knock margin ▲", "turbo ▲", "trans ▲"];

// Every build-map row is a MOD_PATH slot, in one of three states. Walk each
// with every variant of the slot, none, and a stale id.
function* everyLine() {
  for (const m of P.communityStats.modPath) {
    const slot = getSlotById(m.slot);
    const ids = [...slot.variants.map(v => v.id), undefined, "no_such_variant"];
    for (const variantId of ids) {
      yield [slot, "inst", buildMapSubLine(slot, { kind: "inst", variantId }, deps)];
      for (const clears of [null, ...CHIPS]) yield [slot, "next", buildMapSubLine(slot, { kind: "next", variantId, clears }, deps)];
      for (const pct of [0, 7, 43, 100]) yield [slot, "open", buildMapSubLine(slot, { kind: "open", variantId, pct }, deps)];
    }
  }
}

test("BUG-051: no build-map line in any state prints a slot or variant id, or runs over 34", () => {
  let n = 0;
  for (const [slot, kind, line] of everyLine()) {
    n++;
    assert.ok(line.length > 0 && line.length <= SUB_LINE_MAX, `${slot.id}/${kind}: "${line}" (${line.length})`);
    for (const t of tokens(line)) {
      assert.ok(!VARIANT_IDS.has(t), `${slot.id}/${kind}: "${line}" prints variant id ${t}`);
      assert.ok(!SLOT_IDS.has(t) || SHORT_WORDS.has(t), `${slot.id}/${kind}: "${line}" prints slot id ${t}`);
    }
  }
  assert.ok(n > 500, `walked ${n}`);
});

test("BUG-051: the reported rows read as names", () => {
  const line = (slotId, st) => buildMapSubLine(getSlotById(slotId), st, deps);
  const awe = getVariantById("cai", "awe_cai");
  assert.equal(line("cai", { kind: "inst", variantId: "awe_cai" }), `${awe.brand} ${awe.label} · installed`);
  assert.equal(line("ecu_custom", { kind: "open", variantId: "ds1_srm", pct: 43 }), "DS1 · 43% of builds");
  assert.equal(line("catback", { kind: "inst", variantId: "milltek_res" }), "Milltek Resonated · installed");
  assert.equal(line("cai", { kind: "inst", variantId: "no_such_variant" }), "Installed");
  const fuel = line("flex_fuel", { kind: "next", variantId: "cobb_flex", clears: "fuel sys ▲" });
  assert.ok(/ · clears fuel sys ▲$/.test(fuel) && !/cobb_flex/.test(fuel), fuel);
  assert.equal(line("flex_fuel", { kind: "next", variantId: undefined }), "next up");
});

test("BUG-051: App's build map reads every sub-line from buildMapSubLine", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  const bm = app.slice(app.indexOf("function BuildMap("), app.indexOf("function healthFor("));
  for (const kind of ["inst", "next", "open"]) assert.ok(bm.includes(`buildMapSubLine(slot, { kind: "${kind}"`), kind);
  assert.ok(!/\$\{varId\} ·|\$\{m\.pick\} ·|variant\.id\} ·/.test(bm), "no raw id template left");
});
