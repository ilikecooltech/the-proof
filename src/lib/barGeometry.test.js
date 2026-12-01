import { test } from "node:test";
import assert from "node:assert/strict";
import { barLayout } from "./barGeometry.js";

const base = { ceilingHp: 700, scaleTop: 1400, nowLabel: "WHP", hideTopEnd: true };

test("BUG-058: GOAL just above today's hp drops to the second row", () => {
  const l = barLayout({ ...base, hp: 569, goalHp: 645 });
  assert.equal(l.goalStack, true);
});

test("GOAL sitting on top of the WHP label also drops", () => {
  assert.equal(barLayout({ ...base, hp: 569, goalHp: 540 }).goalStack, true);
});

test("GOAL well clear of the WHP label stays on the first row", () => {
  assert.equal(barLayout({ ...base, hp: 400, goalHp: 900 }).goalStack, false);
  assert.equal(barLayout({ ...base, hp: 900, goalHp: 300 }).goalStack, false);
});

test("no goal, no stacking", () => {
  assert.equal(barLayout({ ...base, hp: 569 }).goalStack, false);
});
