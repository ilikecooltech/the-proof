// node --test — catalog data that must agree with the board.
import test from "node:test";
import assert from "node:assert/strict";
import { catalogFor } from "./catalog.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const LEADERBOARD = P.board.rows;
const { getVariantById, listsModel, usesBlockBase, buildCrankTotal, calcTotals } = catalogFor(P);
import { VARIANT_FIT } from "../platforms/audi-40t/fit.js";

const norm = s => String(s || "").toUpperCase().replace(/\s+/g, "");

test("S4/R16: a saved A8 Stage 2 adds 0 hp and doesn't switch to the 450 base", () => {
  for (const id of ["apr_s2", "srm_s2", "uni_s2"]) {
    const v = getVariantById("ecu_s2", id);
    assert.equal(listsModel(v, "a8"), false, `${id} lists a8`);
    assert.equal(usesBlockBase({ ecu_s2: id }, "a8"), false);
    assert.equal(buildCrankTotal({ ecu_s2: id }, "a8", 420), 420);
    assert.deepEqual(calcTotals({ ecu_s2: id }, "a8").torque, 0);
    // Other models keep their Stage 2 figures exactly (S6/S7 via the block base).
    assert.equal(buildCrankTotal({ ecu_s2: id }, "s6", 450), 450 + v.hp.s6);
    assert.equal(buildCrankTotal({ ecu_s2: id }, "s7", 450), 450 + v.hp.s6);
    assert.equal(buildCrankTotal({ ecu_s2: id }, "s8", 520), 450 + v.hp.s6 > 520 ? 450 + v.hp.s6 : 520);
    assert.equal(buildCrankTotal({ ecu_s2: id }, "rs7", 560), 560 + v.hp.rs7);
  }
  // An A8 Stage 2 on top of a stated Stage 1 tune still gets the 450 base from the Stage 1.
  assert.equal(usesBlockBase({ ecu_s1: "apr_s1", ecu_s2: "apr_s2" }, "a8"), true);
});

test("S5/D14: xona_5657 is the XR5756, its label says so, and its board count matches the board", () => {
  const v = getVariantById("turbo_upgrade", "xona_5657");
  assert.ok(v, "the id is kept so saved builds don't break");
  assert.equal(v.boardTurbo, "XR5756");
  // D14 item 3 (Darrell): exactly "XR5756", with no unsourced nickname.
  assert.equal(v.label, v.boardTurbo, `label "${v.label}"`);
  assert.ok(!/5657/.test(v.label), "the old SKU name is gone from the label");

  const rows = LEADERBOARD.filter(r => norm(r.turbo) === norm(v.boardTurbo));
  assert.ok(rows.length > 0, "the board carries this turbo string");
  const quickest = Math.min(...rows.map(r => r.t60130).filter(t => t != null));

  // VARIANT_FIT moved from App.jsx to the 4.0T platform entry (slice 2), so it imports now.
  const f = VARIANT_FIT.xona_5657;
  assert.ok(f, "VARIANT_FIT.xona_5657 found");
  const fit = [null, f.leaderboard, f.why];
  assert.equal(Number(fit[1]), rows.length);
  assert.equal(fit[2].startsWith(`On ${rows.length} board cars · quickest ran ${quickest.toFixed(2)}s`), true, fit[2]);
  assert.ok(!/#\d/.test(fit[2]) && !/#\d/.test(v.notes) && !v.pros.some(p => /#\d/.test(p)), "no rank numbers in copy");
});

test("hidden-platform data: no torque map, a null price and a null stock hp add nothing and never become 0", () => {
  const cat = catalogFor({ id: "t", catalog: [
    { id: "chargepipe", variants: [{ id: "t_cp", brand: "X", label: "Pipe", price: null, buyUrl: "", hp: {} }] },
    { id: "ecu_s1", variants: [{ id: "t_s1", brand: "X", label: "Tune", price: 500, buyUrl: "", hp: { m: 40 }, torque: { m: null } }] },
  ] });
  assert.deepEqual(cat.calcTotals({ chargepipe: "t_cp", ecu_s1: "t_s1" }, "m"), { hp: 40, torque: 0, cost: 500 });
  assert.equal(cat.buildCrankTotal({ ecu_s1: "t_s1" }, "m", null), null, "no sourced stock hp: no total");
  assert.equal(cat.buildCrankTotal({ ecu_s1: "t_s1" }, "m", 300), 340);
});
