// node --test — the nine hidden platforms (DECISIONS.md, 2026-11-30): registered,
// loadable, invisible, generated from the research JSON without hand edits, and
// never inventing data (no null → 0, no unverified link, no rating). The 4.0T's
// own pins stay in registry.test.js and platforms.test.js, untouched.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  PLATFORMS, HIDDEN_PLATFORMS, CURRENT_PLATFORM_ID, getPlatform, livePlatforms, loadPlatform, REQUESTABLE,
} from "./index.js";
import { importCatalog, HIDDEN_IDS } from "../../scripts/platform-import.mjs";
import { catalogFor } from "../lib/catalog.js";
import { lossModel, lossFor } from "../lib/units.js";
import { SLOT_STAGE, assertStageCoverage, groupByStage, enablerMap } from "../lib/stages.js";
import { namesOf, partsSubLines } from "../lib/partsRow.js";

const here = dirname(fileURLToPath(import.meta.url));
const SRC_DIR = join(here, "../../scripts/platform-catalogs");
const source = id => JSON.parse(readFileSync(join(SRC_DIR, `${id}.json`), "utf8"));
const norm = s => s.replace(/\r\n/g, "\n");
const A = getPlatform("audi-40t");
const ALL = await Promise.all([A.id, ...HIDDEN_IDS].map(loadPlatform));
const HIDDEN = ALL.slice(1);

// The slot ids the 4.0T doesn't have. They carry no stage in lib/stages.js
// (a curatorial call for Priya/Theo), so the staged list skips them for now.
const NEW_SLOTS = ["chargepipe", "lpfp", "heat_exchanger", "meth", "crank_hub", "pulley", "crank_pulley", "throttle_body", "tip"];

// ── Registry: registered, hidden, unreachable from the app ──────────────────
test("hidden: all nine are registered, hidden, and in the agreed order", () => {
  assert.deepEqual(HIDDEN_PLATFORMS.map(p => p.id), HIDDEN_IDS);
  assert.deepEqual(HIDDEN_IDS, ["bmw-s58", "bmw-b58", "bmw-n55", "bmw-s55", "bmw-n54", "audi-20t", "audi-25t", "audi-30t-sc", "audi-30t-ea839"]);
  for (const p of HIDDEN_PLATFORMS) assert.equal(p.status, "hidden", p.id);
});

test("hidden: users see no change: the 4.0T is the only board the app can reach", () => {
  assert.deepEqual(PLATFORMS.map(p => p.id), ["audi-40t"]);
  assert.deepEqual(livePlatforms().map(p => p.id), ["audi-40t"]);
  assert.equal(CURRENT_PLATFORM_ID, "audi-40t");
  assert.equal(getPlatform(), A);
  for (const id of HIDDEN_IDS) assert.throws(() => getPlatform(id), /Unknown platform/, id);
  // REQUESTABLE is untouched: a hidden board is still something to ask for.
  assert.deepEqual(REQUESTABLE.filter(r => r.trigger).map(r => r.id), ["bmw-b58", "audi-25t"]);
  // Nothing user-facing imports the hidden list or the loader.
  const files = [join(here, "../App.jsx"), join(here, "../main.jsx"),
    ...readdirSync(join(here, "../components")).map(f => join(here, "../components", f)),
    ...readdirSync(join(here, "../lib")).filter(f => !f.endsWith(".test.js")).map(f => join(here, "../lib", f))];
  for (const f of files) {
    const src = readFileSync(f, "utf8");
    assert.ok(!/HIDDEN_PLATFORMS|loadPlatform|loadParts/.test(src), `${f} reaches a hidden platform`);
    for (const id of HIDDEN_IDS) assert.ok(!src.includes(`platforms/${id}`), `${f} imports ${id}`);
  }
});

test("hidden: a hidden entry carries no catalog until loaded; loadPlatform fills it and rejects unknown ids", async () => {
  for (const p of HIDDEN_PLATFORMS) {
    assert.equal(p.catalog, undefined, `${p.id}: catalog is lazy`);
    assert.equal(typeof p.loadParts, "function");
  }
  assert.equal(await loadPlatform("audi-40t"), A);
  assert.equal(await loadPlatform("bmw-s58"), await loadPlatform("bmw-s58"), "loaded once");
  await assert.rejects(loadPlatform("bmw-s99"), /Unknown platform: bmw-s99/);
});

// ── Every hidden platform loads with the fields a board needs ───────────────
test("hidden: every platform loads and has the required fields", () => {
  for (const p of HIDDEN) {
    for (const k of ["id", "slug", "label", "boardName", "short", "engine", "make", "modelsLine"]) {
      assert.equal(typeof p[k], "string", `${p.id}.${k}`);
      assert.ok(p[k].length, `${p.id}.${k} empty`);
    }
    assert.ok(Array.isArray(p.makes) && p.makes.length, `${p.id}.makes`);
    assert.equal(p.metric.primary, "60-130mph");
    assert.ok(p.drivetrains.length >= 1);
    for (const d of p.drivetrains) {
      const l = p.loss[d.id];
      assert.ok(l, `${p.id}: a loss entry per drivetrain (${d.id})`);
      assert.ok(l.pct > 0 && l.pct < 1 && l.fixedHp >= 0 && typeof l.basis === "string", `${p.id}.loss.${d.id}`);
      lossModel(l);   // usable by the libs
      if (l.assumed) {
        assert.equal(l.pct, A.loss.awd.pct, "an assumed loss is the 4.0T's");
        assert.equal(l.fixedHp, A.loss.awd.fixedHp);
        assert.match(l.basis, /^ASSUMPTION/);
      }
    }
    assert.deepEqual(Object.keys(p.loss).sort(), p.drivetrains.map(d => d.id).sort(), `${p.id}: loss only for drivetrains`);
    assert.ok(p.models.length, `${p.id}.models`);
    for (const m of p.models) {
      if (m.drivetrain != null) assert.ok(p.drivetrains.some(d => d.id === m.drivetrain), `${m.id}.drivetrain`);
      assert.ok(lossFor(p, m.id) === null || lossFor(p, m.id).pct > 0);
    }
    assert.ok(Array.isArray(p.catalog) && p.catalog.length, `${p.id}.catalog`);
    assert.ok(p.variantFit && typeof p.variantFit === "object");
    assert.ok(p.tuneGains && Array.isArray(p.tuneGains.ethanol));
    assert.deepEqual(p.filters, []);
    assert.equal(p.legacyRows, false, "D-1: only the 4.0T owns rows with no platform value");
    assert.equal(p.communityStats, null, "no community data: '% run' stays hidden");

    const slots = p.catalog.map(s => s.id);
    assert.equal(new Set(slots).size, slots.length, `${p.id}: slot ids`);
    const variants = p.catalog.flatMap(s => s.variants);
    const vids = new Set(variants.map(v => v.id));
    assert.deepEqual(Object.keys(p.variantFit).sort(), [...vids].sort(), `${p.id}: one fit entry per shipped variant`);
    const modelIds = new Set(p.models.map(m => m.id));
    for (const [vid, f] of Object.entries(p.variantFit)) {
      assert.ok(f.models.length, `${vid}: a shipped variant fits at least one model`);
      for (const m of [...f.models, ...(f.notModels || [])]) assert.ok(modelIds.has(m), `${vid}: ${m} is a model`);
    }
    for (const s of p.catalog) assert.ok(s.variants.length, `${p.id}/${s.id}: no empty slot ships`);
    for (const list of Object.values(p.turboClasses || {})) for (const v of list) assert.ok(vids.has(v), `${p.id}: turboClasses ${v}`);
  }
});

// ── Ids: unique across all ten ──────────────────────────────────────────────
test("ids: variant ids are unique across all ten platforms", () => {
  const seen = new Map();
  for (const p of ALL) for (const s of p.catalog) for (const v of s.variants) {
    assert.match(v.id, /^[a-z0-9_]+$/, `${p.id}/${s.id}: ${v.id}`);
    assert.ok(!seen.has(v.id), `variant id ${v.id} in ${p.id}/${s.id} already used in ${seen.get(v.id)}`);
    seen.set(v.id, `${p.id}/${s.id}`);
  }
  assert.equal(seen.size, ALL.reduce((n, p) => n + p.catalog.reduce((k, s) => k + s.variants.length, 0), 0));
});

test("ids: model ids are unique across all ten platforms", () => {
  const ids = ALL.flatMap(p => p.models.map(m => m.id));
  assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join(", "));
  ids.forEach(id => assert.match(id, /^[a-z0-9_]+$/));
});

test("ids: platform ids are unique across the registry and use the registry-id format", () => {
  const ids = ALL.map(p => p.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

// ── Never invent ────────────────────────────────────────────────────────────
test("data: no null stock anchor becomes 0, and every sourced anchor is carried as is", () => {
  for (const p of HIDDEN) {
    const src = new Map(source(p.id).models.map(m => [m.id, m]));
    assert.equal(src.size, p.models.length, `${p.id}: every model ships`);
    for (const m of p.models) {
      for (const k of ["hp", "torque", "t060", "t60130", "et", "trap"]) {
        const want = src.get(m.id)[k];
        if (want == null) assert.equal(m[k], null, `${m.id}.${k}: null stays null`);
        else assert.equal(m[k], want, `${m.id}.${k}`);
      }
    }
  }
});

test("data: every non-empty buyUrl is https and verified; no candidate URL ships; no rating; list price only", () => {
  for (const p of HIDDEN) {
    const src = new Map(source(p.id).slots.flatMap(s => s.variants).map(v => [v.id, v]));
    const candidates = new Set([...src.values()].map(v => v.candidateUrl).filter(Boolean));
    for (const s of p.catalog) for (const v of s.variants) {
      const o = src.get(v.id);
      assert.ok(o, `${v.id} comes from the JSON`);
      assert.equal(typeof v.buyUrl, "string");
      if (v.buyUrl) {
        assert.ok(v.buyUrl.startsWith("https://"), `${v.id}: ${v.buyUrl}`);
        assert.equal(v.buyUrl, o.buyUrl);
        assert.ok(/^fetched-200\b/.test(o.linkStatus || "") || /^[FB]\b/.test(o.urlCheck || ""), `${v.id}: link was opened`);
      }
      // A search-only page never ships (another variant may have opened the same page).
      if (o.candidateUrl && !o.buyUrl) assert.equal(v.buyUrl, "", `${v.id}: its candidate URL shipped`);
      if (v.buyUrl && candidates.has(v.buyUrl)) assert.equal(v.buyUrl, o.buyUrl);
      assert.ok(!("rating" in v), `${v.id} has a rating`);
      // 0 is a sourced price: s58_bm3_s2 is included with the Stage 1 licence.
      assert.ok(v.price === null || (Number.isFinite(v.price) && v.price >= 0), `${v.id}: price ${v.price}`);
      const want = "gains" in o ? o.price : (o.priceList ?? o.price);
      assert.equal(v.price, Number.isFinite(want) ? want : null, `${v.id}: list price`);
      if ("salePrice" in o && o.salePrice !== o.price) assert.notEqual(v.price, o.salePrice ?? NaN, `${v.id}: not the sale price`);
    }
  }
});

test("data: gains come only from per-model Audi figures; BMW claims stay unmapped", () => {
  for (const p of HIDDEN) {
    const src = new Map(source(p.id).slots.flatMap(s => s.variants).map(v => [v.id, v]));
    for (const s of p.catalog) for (const v of s.variants) {
      const o = src.get(v.id);
      if ("gains" in o) {
        for (const [m, g] of Object.entries(o.gains)) {
          if ("hp" in g) assert.equal(v.hp[m], g.hp, `${v.id}.hp.${m}`);
          if ("torque" in g) assert.equal(v.torque[m], g.torque, `${v.id}.torque.${m}`);
        }
        assert.equal(Object.keys(v.hp).length, Object.values(o.gains).filter(g => "hp" in g).length);
      } else {
        assert.deepEqual(v.hp, {}, `${v.id}: a BMW claim is never a per-model crank delta`);
        assert.deepEqual(v.torque, {});
      }
    }
  }
});

test("data: a variant with an empty fit list is not shipped (839_034_hpfp)", () => {
  const p = HIDDEN.find(x => x.id === "audi-30t-ea839");
  assert.ok(!p.catalog.some(s => s.variants.some(v => v.id === "839_034_hpfp")));
  for (const x of HIDDEN) {
    const empty = source(x.id).slots.flatMap(s => s.variants).filter(v => !(v.fit?.models || []).length).map(v => v.id);
    for (const id of empty) assert.ok(!(id in x.variantFit), `${x.id}: ${id}`);
  }
});

test("data: BMW fit lists are model ids only, fitNote stays research-only, and the narrowed fits hold (Marcus, 2026-11-30)", () => {
  const BMW = HIDDEN.filter(p => p.id.startsWith("bmw-"));
  for (const p of BMW) {
    const ids = new Set(p.models.map(m => m.id));
    for (const v of source(p.id).slots.flatMap(s => s.variants)) {
      for (const m of v.fit?.models || []) assert.ok(ids.has(m), `${p.id}/${v.id}: "${m}" is free text, not a model id`);
    }
    for (const f of Object.values(p.variantFit)) assert.ok(!("fitNote" in f) && !("notes" in f), `${p.id}: research notes ship`);
  }
  const P = id => HIDDEN.find(x => x.id === id);
  const slots = id => P(id).catalog.map(s => s.id);
  // The B58 540i split: the old id is gone, Gen1 and Gen2 are separate models.
  const b58 = P("bmw-b58").models.map(m => m.id);
  assert.ok(!b58.includes("bmw_g30_540i") && b58.includes("bmw_g30_540i_17") && b58.includes("bmw_g30_540i_20"));
  // Still nothing that fits: S58 hpfp, N55 meth, N54 meth. Now shipping: B58/S55 flex, N55 hpfp.
  assert.ok(!slots("bmw-s58").includes("hpfp") && !slots("bmw-n55").includes("meth") && !slots("bmw-n54").includes("meth"));
  assert.ok(slots("bmw-b58").includes("flex_fuel") && slots("bmw-s55").includes("flex_fuel") && slots("bmw-n55").includes("hpfp"));
  // Narrowed fits.
  assert.ok(!("s55_arm_dp" in P("bmw-s55").variantFit));
  assert.deepEqual(P("bmw-s55").variantFit.s55_034_hub.models, ["bmw_f80_m3", "bmw_f80_m3_comp"]);
  assert.deepEqual(P("bmw-n55").variantFit.n55_pure_s2_pwg.models, ["bmw_f25_x3_35i"]);
  assert.deepEqual(P("bmw-b58").variantFit.b58_pure800_g2_6p.models, ["toyota_a90_supra_21"]);
});

test("generated: src/platforms/{id}/ is exactly what the import script makes from the JSON (no hand edits)", () => {
  for (const id of HIDDEN_IDS) {
    const { files } = importCatalog(source(id), `${id}.json`, A.loss.awd);
    for (const [name, text] of Object.entries(files)) {
      assert.equal(norm(readFileSync(join(here, id, name), "utf8")), text, `${id}/${name} is out of date: npm run import:catalogs`);
    }
  }
});

// ── The libs tolerate what hidden data looks like ───────────────────────────
test("libs: unknown slots, empty gain maps, null prices and null stock hp don't break the catalog maths", () => {
  for (const p of HIDDEN) {
    const cat = catalogFor(p);
    for (const m of p.models) {
      for (const s of p.catalog) for (const v of s.variants) {
        const t = cat.calcTotals({ [s.id]: v.id }, m.id);
        assert.ok(Number.isFinite(t.hp) && Number.isFinite(t.torque) && Number.isFinite(t.cost), `${p.id} ${m.id} ${v.id}`);
      }
      const whole = Object.fromEntries(p.catalog.map(s => [s.id, s.variants[0].id]));
      const total = cat.buildCrankTotal(whole, m.id, m.hp);
      if (m.hp === null) assert.equal(total, null, `${m.id}: no stock hp, no total (never built on 0)`);
      else assert.ok(Number.isFinite(total) && total >= m.hp, `${m.id}: ${total}`);
    }
  }
});

test("libs: the staged list and sub-lines skip the new slot ids rather than throwing", () => {
  const shippedNew = new Set();
  for (const p of HIDDEN) {
    const missing = assertStageCoverage(p.catalog);
    for (const id of missing) {
      assert.ok(NEW_SLOTS.includes(id), `${p.id}: ${id} has no stage and isn't a known new slot`);
      assert.equal(SLOT_STAGE[id], undefined);
      shippedNew.add(id);
    }
    const gainOf = () => null;   // BMW variants carry no mapped gain
    assert.doesNotThrow(() => enablerMap(p.catalog, gainOf));
    const groups = groupByStage({ slots: p.catalog, rowFor: s => ({ slotId: s.id, name: s.name, cat: s.cat, installed: false, gain: null }), currentStage: -1 });
    const rendered = groups.flatMap(g => g.rows.map(r => r.slotId));
    for (const id of missing) assert.ok(!rendered.includes(id), `${id} is skipped until it has a stage`);
    const cat = catalogFor(p);
    for (const s of p.catalog) for (const v of s.variants) {
      // A variant whose every name says "Stage" gets no name, by design (P1-19): no throw.
      assert.ok(Array.isArray(namesOf(s, v.id, cat.getVariantById)), v.id);
      assert.doesNotThrow(() => partsSubLines(s, { variantId: v.id, missing: [] }, { getVariantById: cat.getVariantById, getSlotById: cat.getSlotById }));
    }
  }
  // "meth" exists in the research but no meth product resolved to a model.
  assert.deepEqual([...shippedNew].sort(), NEW_SLOTS.filter(s => s !== "meth").sort());
  // The 4.0T itself still has full stage coverage.
  assert.deepEqual(assertStageCoverage(A.catalog), []);
});
