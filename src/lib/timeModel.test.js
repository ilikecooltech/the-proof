// node --test — the unit suite units.js refers to (P1-10).
import test from "node:test";
import assert from "node:assert/strict";
import { MODELS } from "./boardData.js";
import { toWhp, toWhpGain, toCrank, LOSS_LABEL, whpCeiling } from "./units.js";

// ── units.js ───────────────────────────────────────────────────────────────
test("stock whp matches the spec table exactly", () => {
  const expected = { rs6: 474, rs7: 474, s8: 438, s6: 375, s7: 375, a8: 348 };
  for (const [id, whp] of Object.entries(expected)) {
    assert.equal(toWhp(MODELS.find(m => m.id === id).hp), whp, id);
  }
  assert.equal(toWhp(1000), 870);
  assert.equal(toWhp(1167), 1020);
  assert.ok(Math.abs(toWhp(560) - 476) <= 2, "RS7 within ±2 of the 476 reference");
});

test("a gain pays no fixed loss", () => {
  assert.equal(toWhpGain(0), 0);
  assert.equal(toWhpGain(100), 90);
  assert.equal(toWhp(0), -30);
});

test("the loss is stated as one assumption", () => {
  assert.equal(LOSS_LABEL, "10% + 30 hp");
});

test("toCrank inverts toWhp within rounding", () => {
  for (let c = 200; c <= 1500; c++) assert.ok(Math.abs(toCrank(toWhp(c)) - c) <= 1, String(c));
});

test("ceilings are totals", () => {
  assert.deepEqual(whpCeiling({ hp: 750, label: "DAILY" }), { hp: 645, label: "DAILY" });
});

test("non-numbers stay null", () => {
  for (const f of [toWhp, toWhpGain, toCrank]) {
    assert.equal(f(undefined), null);
    assert.equal(f("x"), null);
  }
});
