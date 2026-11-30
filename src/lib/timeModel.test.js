// node --test — the unit suite units.js refers to (P1-10).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { lossModel } from "./units.js";
import { catalogFor } from "./catalog.js";
import { fitCalibration as fitIn } from "./calibration.js";
import { trapOffset, judgeTime } from "./integrity.js";
import { curveFor } from "./trapCurve.js";
import { timeModelFor, rangeText, inShownRange, gainText, swapText, hasAnchor } from "./timeModel.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
// The suite runs on the 4.0T, bound once, under the names it always used.
const { models: MODELS, board: { rows: LEADERBOARD } } = P;
const { timeForTrap } = curveFor(P.trapTable);
const { toWhp, toWhpGain, toCrank, LOSS_LABEL, whpCeiling } = lossModel(P.loss.awd);
const { SLOTS, buildCrankTotal } = catalogFor(P);
const fitCalibration = (board, models) => fitIn(board, models, P);
const {
  likelyTimes, likelyTimesAtWhp, p50AtWhp, specRangeAtWhp, partGain, swapGain, resolveCalibration,
  FALLBACK_CALIBRATION, CALIBRATION, boardModels: FOUR_LITRE,
} = timeModelFor(P);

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

// ── timeModel.js ───────────────────────────────────────────────────────────
const OFFSET = trapOffset(LEADERBOARD, timeForTrap).offset;
const at = (modelId, crankTotal, board = LEADERBOARD, offset = OFFSET) =>
  likelyTimes({ modelId, crankTotal, offset, board });
const variants = SLOTS.flatMap(s => s.variants.map(v => ({ slot: s.id, v })));
const GRID = Array.from({ length: 1001 }, (_, i) => 300 + i);
// Models with a sourced stock 60-130 (the 2.0T/3.0T rows have none, P1-11 S2).
const ANCHORED = MODELS.filter(hasAnchor);

test("the calibration in use is the fitted one", () => {
  assert.equal(CALIBRATION.n, 6);
  assert.ok(Math.abs(CALIBRATION.b - 1.01) <= 0.05);
  // The compiled fallback carries the same numbers as the committed JSON.
  assert.equal(FALLBACK_CALIBRATION.b, CALIBRATION.b);
  assert.equal(FALLBACK_CALIBRATION.sigma, CALIBRATION.sigma);
  assert.equal(FALLBACK_CALIBRATION.C, CALIBRATION.C);
});

test("stock times are unchanged (±0.01 s) for every model", () => {
  for (const m of ANCHORED) {
    const t = at(m.id, m.hp);
    assert.ok(Math.abs(t.p50 - m.t60130) <= 0.01, `${m.id} ${t.p50}`);
  }
});

test("monotonic: p25, p50, p75 never increase as whp rises (300 to 1,300, 1 hp steps)", () => {
  for (const m of ANCHORED) {
    let prev = null;
    for (const whp of GRID) {
      const t = likelyTimesAtWhp({ model: m, whp, offset: OFFSET, board: LEADERBOARD });
      if (prev) {
        assert.ok(t.p50 <= prev.p50, `${m.id} p50 @${whp}`);
        assert.ok(t.p25 <= prev.p25 + 1e-12, `${m.id} p25 @${whp}`);
        assert.ok(t.p75 <= prev.p75 + 1e-12, `${m.id} p75 @${whp}`);
      }
      assert.ok(t.p25 <= t.p50 && t.p50 <= t.p75);
      prev = t;
    }
  }
});

test("R2: the hull is never narrower, and only as much wider as the switch forces, on one side, near a switch", () => {
  // The smallest widening any monotone, never-narrower range can have is the
  // pointwise jump at a switch, exp(0.674·σ·(1.5 − 1)) − 1, reached within
  // exp(jump/b) − 1 of the switch in whp. Ruling R2's 2.5% / 3% were this at
  // σ 0.070 (2.4% / 2.7%). At σ 0.100 it is 3.4% / 3.4%, so the R2 numbers
  // can't be met by ANY range meeting R2's other conditions; flagged to Priya.
  const jump = 0.674 * CALIBRATION.sigma * 0.5;
  const MAX_WIDEN = Math.exp(jump) - 1 + 1e-9;
  const NEAR = Math.exp(jump / CALIBRATION.b) - 1;
  for (const m of ANCHORED) {
    const spec = GRID.map(whp => specRangeAtWhp({ model: m, whp, board: LEADERBOARD }));
    // A switch point is a whp where the pointwise wide flag differs from whp − 1.
    const switches = [];
    spec.forEach((s, i) => { if (i && s.wide !== spec[i - 1].wide) switches.push(GRID[i]); });
    GRID.forEach((whp, i) => {
      const s = spec[i];
      const t = likelyTimesAtWhp({ model: m, whp, offset: OFFSET, board: LEADERBOARD });
      assert.ok(t.p25 <= s.lo && t.p75 >= s.hi, `${m.id} narrower @${whp}`);
      const wideLo = s.lo / t.p25 - 1, wideHi = t.p75 / s.hi - 1;
      assert.ok(wideLo <= MAX_WIDEN && wideHi <= MAX_WIDEN, `${m.id} wider than the switch forces @${whp}`);
      assert.ok(!(wideLo > 1e-12 && wideHi > 1e-12), `${m.id} both sides @${whp}`);
      if (wideLo > 1e-12 || wideHi > 1e-12) {
        assert.ok(switches.some(w => Math.abs(w - whp) <= NEAR * whp + 1), `${m.id} widened away from a switch @${whp}`);
      }
      assert.equal(t.wide, s.wide, `${m.id} wide flag is the hard count @${whp}`);
    });
  }
});

test("R2e: the displayed, rounded range never moves the wrong way as whp rises", () => {
  for (const m of ANCHORED) {
    let prev = null;
    for (const whp of GRID) {
      const r = rangeText(likelyTimesAtWhp({ model: m, whp, offset: OFFSET, board: LEADERBOARD }));
      const lo = Number(r.lo), hi = Number(r.hi);
      if (prev) {
        assert.ok(lo <= prev.lo, `${m.id} shown low @${whp}`);
        assert.ok(hi <= prev.hi, `${m.id} shown high @${whp}`);
      }
      prev = { lo, hi };
    }
  }
});

test("R6a: adding a part to ANY build never lowers crank or whp, or raises p50 (non-RS 4.0T)", () => {
  // Every 0-, 1- and 2-part build exhaustively, plus 5,000 seeded random
  // 3-part builds per model (all 3-part builds is ~130M checks). Adding means
  // filling an empty slot; swapping a part is allowed to lose power.
  const all = SLOTS.flatMap(s => s.variants.map(v => [s.id, v.id]));
  let seed = 20261129;
  const rand = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const builds = [{}];
  all.forEach(([s, v], i) => {
    builds.push({ [s]: v });
    for (let j = i + 1; j < all.length; j++) if (all[j][0] !== s) builds.push({ [s]: v, [all[j][0]]: all[j][1] });
  });
  const random3 = [];
  while (random3.length < 5000) {
    const b = {};
    while (Object.keys(b).length < 3) { const [s, v] = all[Math.floor(rand() * all.length)]; b[s] = v; }
    random3.push(b);
  }
  for (const id of ["s6", "s7", "s8", "a8"]) {
    const m = MODELS.find(x => x.id === id);
    for (const b of [...builds, ...random3]) {
      const before = buildCrankTotal(b, id, m.hp);
      const p50Before = p50AtWhp(m, toWhp(before));
      for (const [s, v] of all) {
        if (b[s]) continue;
        const after = buildCrankTotal({ ...b, [s]: v }, id, m.hp);
        if (after < before || toWhp(after) < toWhp(before) || p50AtWhp(m, toWhp(after)) > p50Before + 1e-12) {
          assert.fail(`${id} ${JSON.stringify(b)} + ${s}/${v}: ${before} -> ${after}`);
        }
      }
    }
  }
  // The reported case: S8 with a downpipe and intake, then a 0 hp custom tune.
  const pick = slot => SLOTS.find(s => s.id === slot).variants[0].id;
  const dpCai = { downpipe: pick("downpipe"), cai: pick("cai") };
  const s8 = buildCrankTotal(dpCai, "s8", 520);
  assert.equal(s8, 562);
  assert.equal(buildCrankTotal({ ...dpCai, ecu_custom: "c4_tuning" }, "s8", 520), 562);
  assert.equal(buildCrankTotal({ ecu_custom: "c4_tuning" }, "a8", 420), 420);
});

test("adding any single part to a stock car never lowers whp or raises p50", () => {
  for (const m of ANCHORED) {
    const stock = at(m.id, buildCrankTotal({}, m.id, m.hp));
    for (const { slot, v } of variants) {
      const crank = buildCrankTotal({ [slot]: v.id }, m.id, m.hp);
      assert.ok(toWhp(crank) >= toWhp(m.hp), `${m.id} ${slot}/${v.id}`);
      assert.ok(at(m.id, crank).p50 <= stock.p50 + 1e-12, `${m.id} ${slot}/${v.id}`);
    }
  }
});

test("S8/A8 anchor: time is anchored on the model's own stock, never the 450 baseline", () => {
  for (const id of ["s8", "a8", "s6", "s7"]) {
    const m = MODELS.find(x => x.id === id);
    const crank = buildCrankTotal({ ecu_custom: "c4_tuning" }, id, m.hp);
    // A 0 hp tune does not switch to the 450 block baseline (R6a/R6b): the
    // car totals as if the tune weren't there. S8 520, A8 420.
    assert.equal(crank, m.hp, id);
    const want = m.t60130 * Math.pow(toWhp(m.hp) / toWhp(crank), CALIBRATION.b);
    assert.ok(Math.abs(at(id, crank).p50 - want) <= 1e-9, id);
  }
  // The shipped bug: a Stage 1 S8 anchored 9.0 s on 450 and "gained" ~1 s.
  const s8 = MODELS.find(x => x.id === "s8");
  const s1 = SLOTS.find(s => s.id === "ecu_s1").variants[0];
  const t = at("s8", buildCrankTotal({ ecu_s1: s1.id }, "s8", s8.hp));
  const crankGain = buildCrankTotal({ ecu_s1: s1.id }, "s8", s8.hp) - s8.hp;
  assert.ok(s8.t60130 - t.p50 < 0.5 + crankGain / 100, `S8 stage 1 p50 ${t.p50} for +${crankGain}`);
});

test("invariant: toWhp(base) + toWhpGain(d) is within ±1 of toWhp(base + d)", () => {
  for (const m of MODELS) for (const { v } of variants) {
    const d = v.hp?.[m.id];
    if (!Number.isFinite(d)) continue;
    assert.ok(Math.abs(toWhp(m.hp) + toWhpGain(d) - toWhp(m.hp + d)) <= 1, `${m.id} ${v.id}`);
  }
});

test("parts order by gain is unchanged (only rounding ties allowed)", () => {
  const old = d => Math.round(d * 0.85);   // the shipped flat-15% gain
  for (const id of FOUR_LITRE) {
    const gains = variants.map(({ v }) => v.hp?.[id]).filter(Number.isFinite);
    for (const a of gains) for (const b of gains) {
      // a reversal = one rule strictly says a < b and the other says a > b
      assert.ok(!(old(a) < old(b) && toWhpGain(a) > toWhpGain(b)), `${id} ${a} ${b}`);
      assert.ok(!(old(a) > old(b) && toWhpGain(a) < toWhpGain(b)), `${id} ${a} ${b}`);
    }
  }
});

test("integrity (R2d): the hull endpoints and p50 are never held by the board's own checks", () => {
  for (const id of FOUR_LITRE) {
    const m = MODELS.find(x => x.id === id);
    for (const whp of GRID) {
      const t = likelyTimesAtWhp({ model: m, whp, offset: OFFSET, board: LEADERBOARD });
      for (const p of [t.p25, t.p50, t.p75]) {
        assert.equal(judgeTime({ t60130: p, modelTime: t.p50, offset: OFFSET }).held, false, `${id} model @${whp}`);
        if (t.trap != null) {
          assert.equal(judgeTime({ t60130: p, mph: t.trap, offset: OFFSET, timeForTrap }).held, false, `${id} trap @${whp}`);
        }
      }
      if (t.trap != null) assert.ok(t.p75 - t.p50 < 0.6, `${id} half-width @${whp}`);
    }
  }
});

test("RS7 projections match the spec's table", () => {
  const rows = [
    // Regenerated with the P1-11 anchors (RS7 8.7) and b 1.012, σ 0.100.
    [560, 474, 8.70, "7.9–9.6", true, false],
    [1000, 870, 4.71, "4.4–5.0", false, true],
    [1250, 1095, 3.73, "3.5–4.0", false, true],
  ];
  for (const [crank, whp, p50, range, wide, hasEt] of rows) {
    const t = at("rs7", crank);
    assert.equal(t.whp, whp);
    assert.ok(Math.abs(t.p50 - p50) <= 0.02, `${crank}: ${t.p50}`);
    assert.equal(rangeText(t).text, range, String(crank));
    assert.equal(t.wide, wide, String(crank));
    assert.equal(t.et != null, hasEt, String(crank));
  }
  assert.ok(Math.abs(at("rs7", 1000).et - 9.5) <= 0.1);
});

test("S2: the 2.0T/3.0T rows have no anchor, and a null anchor never becomes 0", () => {
  const none = MODELS.filter(m => !hasAnchor(m)).map(m => m.id).sort();
  assert.deepEqual(none, ["a6_20t", "a6_30t", "a7_20t", "a7_30t"]);
  assert.ok(MODELS.some(m => m.id === "a7_20t"), "a7_20t stays in MODELS");
  for (const id of none) {
    const m = MODELS.find(x => x.id === id);
    assert.equal(m.t60130, null);
    for (const crank of [m.hp, m.hp + 150, m.hp + 600]) {
      const t = at(id, crank);
      assert.equal(t.none, true, id);
      assert.equal(t.whp, toWhp(crank), `${id} whp unchanged`);
      for (const k of ["p25", "p50", "p75", "et", "trap"]) assert.equal(t[k], undefined, `${id}.${k}`);
      assert.equal(rangeText(t), null);
      assert.equal(inShownRange(t, 0), false);
      assert.equal(p50AtWhp(m, toWhp(crank)), null);
      // the plausibility check gets no model time, so it can't hold on a phantom 0 s
      const v = judgeTime({ t60130: 12.0, modelTime: t.p50 ?? null, offset: OFFSET });
      assert.equal(v.checked, false);
    }
    for (const { slot, v } of variants.slice(0, 40)) {
      const g = partGain({ modelId: id, slotId: slot, variantId: v.id, offset: OFFSET, board: LEADERBOARD });
      assert.deepEqual(g, { none: true });
    }
  }
});

test("S2: calibration skips a model with a null anchor", () => {
  const nulled = MODELS.map(m => (m.id === "rs7" ? { ...m, t60130: null } : m));
  const f = fitCalibration(LEADERBOARD, nulled);
  assert.ok(f.rows.every(r => r.modelId !== "rs7"));
  assert.ok(f.rows.every(r => Number.isFinite(r.Y)));
  assert.equal(f.n, 5);
});

test("empty board (Supabase down): wide everywhere, no ET", () => {
  const t = at("rs7", 1000, [], 0);
  assert.equal(t.wide, true);
  assert.equal(t.et, null);
});

test("ET hidden outside the reference curve", () => {
  assert.equal(at("rs7", 5000).et, null);
});

test("bad calibration JSON falls back to the compiled-in constants", () => {
  assert.deepEqual(resolveCalibration({ b: "x" }), FALLBACK_CALIBRATION);
  assert.deepEqual(resolveCalibration(null), FALLBACK_CALIBRATION);
});

test("R3: nearest 0.1, and in_range is judged on the displayed bounds", () => {
  assert.equal(rangeText({ p25: 4.96, p75: 5.24 }).text, "5.0–5.2");
  const t = { p25: 4.96, p75: 5.24 };
  assert.equal(inShownRange(t, 5.0), true);    // exactly at the shown low end
  assert.equal(inShownRange(t, 5.2), true);    // exactly at the shown high end
  assert.equal(inShownRange(t, 5.22), false);  // inside raw p75, outside what was shown
  assert.equal(inShownRange(t, 4.97), false);
  assert.equal(inShownRange(t, "x"), false);
  assert.equal(inShownRange(null, 5.1), false);
});

test("R4: a part card's delta is never negative, and under 0.05 s reads \"under 0.1s\"", () => {
  assert.equal(gainText(0.04), "under 0.1s");
  assert.equal(gainText(0), "under 0.1s");
  assert.equal(gainText(-0.3), "under 0.1s");
  assert.equal(gainText(NaN), "under 0.1s");
  assert.equal(gainText(0.05), "0.1s quicker");
  assert.equal(gainText(0.44), "0.4s quicker");
  // Every variant, on every model, from stock and from a Stage 2 build, fitted
  // or not: the card's delta is ≥ 0.
  const s2 = SLOTS.find(s => s.id === "ecu_s2").variants[0].id;
  for (const m of ANCHORED) {
    for (const map of [{}, { ecu_s2: s2 }]) {
      for (const { slot, v } of variants) {
        for (const fitted of [false, true]) {
          const g = partGain({ modelId: m.id, map: fitted ? { ...map, [slot]: v.id } : map,
            slotId: slot, variantId: v.id, offset: OFFSET, board: LEADERBOARD });
          assert.ok(g.t60130 >= 0, `${m.id} ${slot}/${v.id}`);
          if (g.et != null) assert.ok(g.et >= 0, `${m.id} ${slot}/${v.id} ET`);
        }
      }
    }
  }
  // A fitted part shows what it is doing, not 0.0.
  const s1 = SLOTS.find(s => s.id === "ecu_s1").variants[0].id;
  const g = partGain({ modelId: "rs7", map: { ecu_s1: s1 }, slotId: "ecu_s1", variantId: s1, offset: OFFSET, board: LEADERBOARD });
  assert.ok(g.t60130 > 0.5);
});

test("R10: a swap card says what swapping does, against the fitted part", () => {
  for (const id of ["rs7", "s6", "s8"]) {
    const map = { turbo_upgrade: "xona_6564", ecu_custom: "c4_tuning" };
    const s = swapGain({ modelId: id, map, slotId: "turbo_upgrade", variantId: "pp_rs_plus", offset: OFFSET, board: LEADERBOARD });
    const m = MODELS.find(x => x.id === id);
    const p = mp => at(id, buildCrankTotal(mp, id, m.hp)).p50;
    const want = p(map) - p({ ...map, turbo_upgrade: "pp_rs_plus" });
    assert.equal(s.fitted, "xona_6564");
    assert.ok(s.t60130 < 0, `${id}: the Pinnacle swap is slower`);
    assert.ok(Math.abs(s.t60130 - want) < 1e-12, `${id}: magnitude is the p50 difference`);
    assert.match(swapText(s.t60130, "XRC5764S"), /^\d+\.\ds slower than your XRC5764S$/);
  }
  // Empty slot or the fitted part's own card: not a swap (R4 / partGain).
  assert.equal(swapGain({ modelId: "rs7", map: {}, slotId: "turbo_upgrade", variantId: "pp_rs_plus" }), null);
  assert.equal(swapGain({ modelId: "rs7", map: { turbo_upgrade: "pp_rs_plus" }, slotId: "turbo_upgrade", variantId: "pp_rs_plus" }), null);
  assert.equal(swapText(0.44, "X"), "0.4s quicker than your X");
  assert.equal(swapText(-0.44, "X"), "0.4s slower than your X");
  assert.equal(swapText(0.04, "X"), "about the same as your X");
  assert.equal(swapText(-0.049, "X"), "about the same as your X");
  // A model with no anchor shows no swap time.
  assert.deepEqual(swapGain({ modelId: "a6_30t", map: { turbo_upgrade: "xona_6564" }, slotId: "turbo_upgrade", variantId: "pp_rs_plus" }),
    { none: true, fitted: "xona_6564" });
});

test("rangeText never collapses to one number", () => {
  assert.equal(rangeText({ p25: 5.11, p75: 5.14 }).text, "5.0–5.2");
  assert.equal(rangeText({ p25: 4.93, p75: 5.27 }).text, "4.9–5.3");
});

test("single model: no power-to-time maths left in App.jsx", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  assert.ok(!/Math\.pow\(ratio/.test(app));
  assert.ok(!/\*\s*hp\s*\/\s*\(currentModel\.hp\s*\+\s*hp\)/.test(app));
  assert.ok(!/calcSpeeds/.test(app));
});

test("R8: no user-facing \"likely\" (a 50/50 band is not likely)", () => {
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  // Code identifiers (likelyTimes, likelyRange, likely.p50) are fine; text is not.
  const text = app.split("\n").filter(l => !/^\s*(\/\/|\*|\/\*|\{\/\*)/.test(l));
  const hits = text.filter(l => /[>`"']\s*[Ll]ikely\b|\b[Ll]ikely (60|quarter|range|between|\{|\$\{)/.test(l));
  assert.deepEqual(hits, []);
});
