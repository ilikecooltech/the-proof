// node --test — BUG-051: the Garage build map names parts, never prints a catalog id.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogFor } from "./catalog.js";
import { getPlatform } from "../platforms/index.js";
import { buildMapSubLine, buildMapSubLines, SUB_LINE_MAX } from "./partsRow.js";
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
// The Planner map's reasons (App.jsx plannerRows and its next-up row).
const PLAN_TAILS = ["survives end-state", "replaced at the goal", "buy once, at the goal"];

// Every build-map row is a MOD_PATH slot, in one of three states (plus the
// Planner map's rows, which can be any slot: walked over every slot below). Walk each
// with every variant of the slot, none, and a stale id.
function* everyLine() {
  for (const m of P.communityStats.modPath) {
    const slot = getSlotById(m.slot);
    const ids = [...slot.variants.map(v => v.id), undefined, "no_such_variant"];
    for (const variantId of ids) {
      yield [slot, "inst", buildMapSubLine(slot, { kind: "inst", variantId }, deps)];
      for (const clears of [null, ...CHIPS]) yield [slot, "next", buildMapSubLine(slot, { kind: "next", variantId, clears }, deps)];
      for (const pct of [0, 7, 43, 100]) yield [slot, "open", buildMapSubLine(slot, { kind: "open", variantId, pct }, deps)];
      for (const tail of PLAN_TAILS) yield [slot, "plan", buildMapSubLine(slot, { kind: "plan", variantId, tail }, deps)];
    }
  }
}

test("BUG-051: no build-map line in any state prints a slot or variant id, or runs over 34", () => {
  let n = 0;
  for (const [slot, kind, line] of everyLine()) {
    n++;
    // Planner lines wrap after the "·" (BUG-055), so each segment fits 34;
    // every other map line fits 34 whole.
    const pieces = kind === "plan" ? line.split(" · ") : [line];
    assert.ok(line.length > 0 && pieces.every(p => p.length <= SUB_LINE_MAX), `${slot.id}/${kind}: "${line}" (${line.length})`);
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
  for (const kind of ["inst", "next", "open"]) assert.ok(bm.includes(`buildMapSubLines(slot, { kind: "${kind}"`), kind);
  assert.ok(!/\$\{varId\} ·|\$\{m\.pick\} ·|variant\.id\} ·/.test(bm), "no raw id template left");
});

test("BUG-051: every Planner map line, for any slot of the catalog, names its part and fits", () => {
  let n = 0;
  for (const slot of SLOTS) for (const variantId of [...slot.variants.map(v => v.id), undefined, "no_such_variant"]) {
    for (const tail of PLAN_TAILS) {
      const line = buildMapSubLine(slot, { kind: "plan", variantId, tail }, deps);
      n++;
      assert.ok(line.length > 0 && line.split(" · ").every(p => p.length <= SUB_LINE_MAX), `${slot.id}: "${line}"`);
      // A known part is always named; the reason may give way to the name.
      if (getVariantById(slot.id, variantId)) assert.notEqual(line, tail, `${slot.id}/${variantId}: lost its name`);
      for (const t of tokens(line)) {
        assert.ok(!VARIANT_IDS.has(t), `${slot.id}: "${line}" prints variant id ${t}`);
        assert.ok(!SLOT_IDS.has(t) || SHORT_WORDS.has(t), `${slot.id}: "${line}" prints slot id ${t}`);
      }
    }
  }
  assert.ok(n > 300, `walked ${n}`);
  const line = (slotId, variantId, tail) => buildMapSubLine(getSlotById(slotId), { kind: "plan", variantId, tail }, deps);
  // BUG-055: the reason is kept; the line wraps after the "·" if it must.
  assert.equal(line("turbo_upgrade", "ts1", "replaced at the goal"), "Turbosmart TS1 Hybrid · replaced at the goal");
  assert.equal(line("downpipe", "arm_dp", "survives end-state"), "ARM Motorsports Catless Race DP · survives end-state");
  assert.equal(line("ecu_custom", "ds1_srm", "survives end-state"), "DS1 · survives end-state");
  assert.equal(line("ecu_custom", "ds1_srm", "buy once, at the goal"), "DS1 · buy once, at the goal");
  assert.equal(line("cai", undefined, "survives end-state"), "survives end-state");
});

test("BUG-051: the Planner screen reads its map lines from buildMapSubLine", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  const pl = app.slice(app.indexOf("function PlannerScreen("), app.indexOf("function getInitials("));
  assert.ok(pl.includes('buildMapSubLines(getSlotById(r.slotId), { kind: "plan", variantId: r.varId, tail: r.reason }'));
  assert.ok(pl.includes('{ kind: "plan", variantId: nextRec.variant?.id, tail: "buy once, at the goal" }'));
  assert.ok(!/\{r\.varId\} ·|variant\?\.id \|\| nextRec\.slot\} ·/.test(pl), "no raw id left in the Planner map");
});

test("BUG-055: Planner candidates keep the reason with a shorter name before dropping it", () => {
  const lines = (slotId, variantId, tail) => buildMapSubLines(getSlotById(slotId), { kind: "plan", variantId, tail }, deps);
  const ts1 = getVariantById("turbo_upgrade", "ts1");
  assert.deepEqual(lines("turbo_upgrade", "ts1", "replaced at the goal"), [
    `${ts1.brand} ${ts1.label} · replaced at the goal`, `${ts1.short} · replaced at the goal`,
    `${ts1.brand} ${ts1.label}`, ts1.short, "replaced at the goal",
  ]);
  // Every Planner list: all "{name} · {reason}" lines come before any name-only
  // line, and the reason alone is last.
  for (const slot of SLOTS) for (const v of slot.variants) for (const tail of PLAN_TAILS) {
    const l = buildMapSubLines(slot, { kind: "plan", variantId: v.id, tail }, deps);
    const firstBare = l.findIndex(x => !x.endsWith(` · ${tail}`));
    assert.ok(l.slice(firstBare).every(x => !x.endsWith(` · ${tail}`)), `${v.id}: ${l.join(" | ")}`);
    assert.equal(l.at(-1), tail);
  }
});
