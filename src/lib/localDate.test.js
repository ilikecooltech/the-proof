// node --test: BUG-012. The run form's default date is the local day.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { localDateISO } from "./localDate.js";

// Node re-reads process.env.TZ when it changes, so each case pins a zone and
// a clock, then puts the zone back.
function inZone(tz, fn) {
  const before = process.env.TZ;
  process.env.TZ = tz;
  try { return fn(); }
  finally {
    if (before === undefined) delete process.env.TZ; else process.env.TZ = before;
  }
}

test("Chicago at 19:20 on 1 Dec is 2026-12-01, not UTC's 2026-12-02 (Sofia's repro)", () => {
  // 19:20 CST = 01:20 UTC the next day.
  const now = new Date("2026-12-02T01:20:00.000Z");
  inZone("America/Chicago", () => {
    assert.equal(now.getHours(), 19);   // the zone really applied
    assert.equal(localDateISO(now), "2026-12-01");
  });
  assert.equal(now.toISOString().slice(0, 10), "2026-12-02");   // the old, wrong answer
});

test("Chicago just before and just after local midnight", () => {
  inZone("America/Chicago", () => {
    assert.equal(localDateISO(new Date("2026-12-02T05:59:00.000Z")), "2026-12-01");   // 23:59 CST
    assert.equal(localDateISO(new Date("2026-12-02T06:00:00.000Z")), "2026-12-02");   // 00:00 CST
  });
});

test("Auckland in the morning is already the next day (UTC still says yesterday)", () => {
  // 08:30 NZDT on 2 Dec = 19:30 UTC on 1 Dec.
  const now = new Date("2026-12-01T19:30:00.000Z");
  inZone("Pacific/Auckland", () => {
    assert.equal(now.getHours(), 8);
    assert.equal(localDateISO(now), "2026-12-02");
  });
  assert.equal(now.toISOString().slice(0, 10), "2026-12-01");
});

test("pads month and day, and reads the same as UTC where the zone is UTC", () => {
  inZone("UTC", () => {
    assert.equal(localDateISO(new Date("2026-03-05T10:00:00.000Z")), "2026-03-05");
  });
});

test("a DST change day still gives the local date (Chicago, 8 Mar 2026)", () => {
  inZone("America/Chicago", () => {
    // 21:00 CDT on 8 Mar = 02:00 UTC on 9 Mar.
    assert.equal(localDateISO(new Date("2026-03-09T02:00:00.000Z")), "2026-03-08");
  });
});

test("defaults to now", () => {
  const d = new Date();
  const got = localDateISO();
  // Allow for the clock ticking over midnight between the two reads.
  assert.ok([localDateISO(d), localDateISO(new Date())].includes(got));
});

test("App.jsx builds no date from toISOString().slice(0,10) any more", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const src = readFileSync(join(here, "..", "App.jsx"), "utf8");
  assert.doesNotMatch(src, /toISOString\(\)\s*\.slice\(\s*0\s*,\s*10\s*\)/);
});
