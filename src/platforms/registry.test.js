// node --test — the platform registry (L-12 slice 1): its shape, getPlatform, and
// the 4.0T entry equal to the constants it replaced. The expected values below
// are copied from App.jsx / src/lib as they stood at d35411e, before the move,
// so a later edit to the registry can't pass by changing both sides at once.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogFor } from "../lib/catalog.js";
import { PLATFORMS, CURRENT_PLATFORM_ID, getPlatform, livePlatforms, REQUESTABLE, aboutPlatformLine } from "./index.js";

const hash = x => createHash("sha256").update(JSON.stringify(x)).digest("hex").slice(0, 16);
const p = getPlatform("audi-40t");

test("registry: one live platform, the 4.0T, and it is the current one", () => {
  // Slice 3 retired the one-platform guard: the libs take a platform now, and
  // platforms.test.js proves it with a fixture second board.
  assert.ok(PLATFORMS.some(x => x.id === "audi-40t"));
  assert.equal(PLATFORMS.filter(x => x.legacyRows === true).length, 1, "D-1: exactly one platform owns rows with no platform value");
  assert.equal(CURRENT_PLATFORM_ID, "audi-40t");
  assert.equal(getPlatform(), p);
  assert.deepEqual(livePlatforms().map(x => x.id), ["audi-40t"]);
});

test("registry: getPlatform throws on an unknown id instead of falling back", () => {
  assert.throws(() => getPlatform("bmw-s58"), /Unknown platform: bmw-s58/);
  assert.throws(() => getPlatform(""), /Unknown platform/);
});

test("registry: every entry has the fields the app reads", () => {
  const STATUSES = new Set(["live", "beta", "hidden"]);
  const ids = new Set(), slugs = new Set();
  for (const x of PLATFORMS) {
    for (const k of ["id", "slug", "label", "boardName", "short", "engine", "make", "modelsLine"]) {
      assert.equal(typeof x[k], "string", `${x.id}.${k}`);
      assert.ok(x[k].length, `${x.id}.${k} empty`);
    }
    assert.ok(STATUSES.has(x.status), `${x.id}.status`);
    assert.ok(!ids.has(x.id) && !slugs.has(x.slug), "ids and slugs are unique");
    ids.add(x.id); slugs.add(x.slug);
    assert.match(x.slug, /^[a-z0-9]+$/, "slug is a bare path segment");
    assert.equal(x.boardName, `${x.label} board`, "MP-1: {Make} {engine} board");
    assert.ok(Array.isArray(x.makes) && x.makes.length);
    assert.equal(x.metric.primary, "60-130mph");
    assert.ok(x.drivetrains.length >= 1);
    for (const d of x.drivetrains) {
      const l = x.loss[d.id];
      assert.ok(l, `${x.id}: a loss entry per drivetrain (${d.id})`);
      assert.ok(l.pct > 0 && l.pct < 1 && l.fixedHp >= 0 && typeof l.basis === "string");
    }
    assert.ok(x.boardClasses.length && x.boardClasses[0].id === "all", "class 'all' first");
    assert.equal(typeof x.classifyRun, "function");
    assert.ok(Array.isArray(x.filters));
    assert.ok(x.models.length && x.models.some(m => m.id === x.defaultModelId));
    const modelIds = new Set(x.models.map(m => m.id));
    for (const id of [...x.boardModels, ...x.normalisation.models, ...Object.values(x.carTokens)]) {
      assert.ok(modelIds.has(id), `${x.id}: ${id} is a model`);
    }
    assert.ok(x.board.rows.length && typeof x.board.table === "string" && x.board.seed.url.startsWith("https://"));
    assert.ok(x.trapTable.length > 1);
    assert.ok(["b", "sigma", "C"].every(k => Number.isFinite(x.calibration[k])));
  }
});

test("registry: requestable[] keeps the B58 and the Audi 2.5T as demand triggers, and no live board", () => {
  const ids = REQUESTABLE.map(r => r.id);
  assert.equal(new Set(ids).size, ids.length, "ids unique");
  assert.ok(ids.includes("bmw-b58") && ids.includes("audi-25t"));
  assert.deepEqual(REQUESTABLE.filter(r => r.trigger).map(r => r.id), ["bmw-b58", "audi-25t"]);
  assert.equal(ids[ids.length - 1], "other", "Something else is last");
  for (const x of PLATFORMS) assert.ok(!ids.includes(x.id), `${x.id} is a board, not a request`);
});

test("requestable[]: ids are Priya's D-2 list, in the registry-id format, unique, `other` last", () => {
  const ids = REQUESTABLE.map(r => r.id);
  for (const id of ids) assert.match(id, /^[a-z0-9]+(-[a-z0-9]+)*$/, id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, [
    "mercedes-m177-m178", "nissan-vr38", "porsche-992-turbo", "hyundai-33t", "vw-ea888",
    "ford-coyote", "gm-lt", "nissan-vr30", "subaru-fa24", "bmw-s58", "bmw-b58", "audi-25t", "other",
  ]);
  // Frozen from the first event (D-2): the old ids never come back.
  for (const old of ["b58", "amg-m177-m178", "kia-genesis-33t", "vw-audi-ea888"]) assert.ok(!ids.includes(old), old);
  // Platform ids use the same format (D-1).
  for (const x of PLATFORMS) assert.match(x.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, x.id);
});

test("4.0T: names (MP-1) and the copy tokens equal today's strings", () => {
  assert.equal(p.id, "audi-40t");
  assert.equal(p.slug, "40t");
  assert.equal(p.status, "live");
  assert.equal(p.label, "Audi 4.0T");
  assert.equal(p.boardName, "Audi 4.0T board");
  assert.equal(p.short, "AUDI 4.0T");
  assert.equal(p.engine, "4.0T");
  assert.equal(p.modelsLine, "S6 · S7 · RS6 · RS7 · A8 · S8");
});

test("4.0T: moved data is byte-for-byte what boardData.js shipped", () => {
  assert.equal(hash(p.board.rows), "3192ce31094de28d");
  assert.equal(p.board.rows.length, 17);
  assert.equal(hash(p.models), "9c82044817760bb8");
  assert.equal(hash(p.trapTable), "223634cb2ae449e4");
  assert.equal(p.trapTable.length, 101);
  assert.equal(hash(p.board.seed), "88e289546d825b50");
  assert.equal(p.board.table, "leaderboard");
});

test("4.0T: loss, normalisation and time-model refs equal the old constants", () => {
  assert.deepEqual(p.drivetrains, [{ id: "awd", label: "AWD" }]);
  assert.deepEqual(p.loss, { awd: { pct: 0.10, fixedHp: 30, basis: "Mustang-dyno basis",
    reference: { label: "stock RS7", crank: 560, whp: 476 } } });
  assert.deepEqual(p.calibrationFallback, { b: 1.012, sigma: 0.1, C: 1401.5 });
  assert.equal(p.legacyRows, true);
  assert.deepEqual(p.normalisation, { models: ["s6", "s7", "a8", "s8"], baseHp: 450, refModel: "s6" });
  assert.deepEqual(p.boardModels, ["s6", "s7", "a8", "s8", "rs6", "rs7"]);
  assert.deepEqual(p.carTokens, { RS6: "rs6", RS7: "rs7", S6: "s6", S7: "s7", S8: "s8", A8: "a8" });
  assert.equal(p.defaultModelId, "s7");
  assert.deepEqual({ b: p.calibration.b, sigma: p.calibration.sigma, C: p.calibration.C }, { b: 1.012, sigma: 0.1, C: 1401.5 });
});

test("4.0T: setup options, scale, ceilings and goals equal the old App.jsx constants", () => {
  assert.deepEqual(p.setup.years, [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]);
  assert.deepEqual(p.setup.stages, [
    { id: "stock",  label: "Stock",  hp: 0,   slot: null },
    { id: "s1",     label: "STG 1",  hp: 100, slot: "ecu_s1" },
    { id: "s2",     label: "STG 2",  hp: 118, slot: "ecu_s2" },
    { id: "custom", label: "Custom", hp: 170, slot: "ecu_custom" },
  ]);
  assert.deepEqual(p.setup.fuels, [
    { id: "p91", label: "91/93", hp: 0 },
    { id: "e30", label: "E30",   hp: 36 },
    { id: "e85", label: "E85",   hp: 70 },
  ]);
  assert.equal(p.hpScaleTop, 1400);
  assert.deepEqual(p.ceilings, {
    daily:  { hp: 750,  label: "DAILY" },
    hybrid: { hp: 850,  label: "BIG TURBO" },
    single: { hp: 1040, label: "BIG SINGLE" },
  });
  assert.deepEqual(p.goalBands, [
    { maxHp: 550, stage: "s1" }, { maxHp: 700, stage: "s2" },
    { maxHp: 900, stage: "s3_hybrid" }, { maxHp: Infinity, stage: "big_single" },
  ]);
  assert.deepEqual(p.goalPresets, [550, 700, 900, 1040]);
  assert.deepEqual(p.turboClasses, {
    hybrid:    ["ts1", "ts2plus", "pp_rs_plus"],
    bigSingle: ["xona_5357", "xona_5657", "xona_6564", "g40_1150", "g45_1500"],
  });
});

test("4.0T: board classes and the classifier behave as lbClassOf did", () => {
  assert.deepEqual(p.boardClasses, [
    { id: "all", label: "Full weight" }, { id: "oem", label: "OEM turbo" }, { id: "single", label: "Big single" },
  ]);
  assert.deepEqual(p.filters, [], "class is the only filter the 4.0T shows");
  const cases = {
    "": "oem", "Stock": "oem", "TS1": "oem", "IS38 hybrid": "oem", "K04": "oem",
    "G30-990a": "single", "XR5756": "single", "XRC5357S": "single", "Xona 6564": "single",
    "71mm": "single", "G45-1500": "single", "FE Stg 2": "oem", "CTS Stg 1": "oem",
  };
  for (const [turbo, cls] of Object.entries(cases)) assert.equal(p.classifyRun({ turbo }), cls, turbo);
  // Board order by class over the shipped rows, so a regex change shows up here.
  assert.deepEqual(p.board.rows.map(r => p.classifyRun(r)).join(""),
    ["single","single","single","single","single","single","single","single","single","oem",
     "oem","oem","oem","single","single","oem","oem"].join(""));
});

test("4.0T: the App.jsx copy built from platform tokens reads exactly as the old literals", () => {
  const t = (strings, ...vals) => strings.reduce((a, s, i) => a + s + (i < vals.length ? vals[i] : ""), "");
  assert.equal(t`Popularity data comes from ${p.engine} builds`, "Popularity data comes from 4.0T builds");
  assert.equal(t`(${p.engine} ${p.drivetrains[0].label}, ${p.loss.awd.basis})`, "(4.0T AWD, Mustang-dyno basis)");
  assert.equal(t`for the ${p.label} community`, "for the Audi 4.0T community");
  assert.equal(t`runs from the ${p.board.seed.name}.`, "runs from the Audi 4.0T Drag Racing Leaderboard.");
  assert.equal(t`60–130 · ${p.short}`, "60–130 · AUDI 4.0T");
  assert.equal(t`All ${p.engine}`, "All 4.0T");
  assert.equal(t`Showing all ${p.engine} instead`, "Showing all 4.0T instead");
});

test("App.jsx: the 4.0T copy that moved to tokens is not hard-coded any more", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  // The board heading stays literal: the BUG-008 test pins it, and design §2.5
  // replaces it with the per-board heading in the copy slice.
  for (const s of [">All 4.0T<", "Showing all 4.0T", "4.0T builds yet",
    "Audi 4.0T community", "Audi 4.0T Drag Racing", "(4.0T AWD", "comes from 4.0T builds"]) {
    assert.ok(!app.includes(s), s);
  }
  assert.ok(/const PLATFORM\s+= getPlatform\(\);/.test(app), "App reads one current platform");
});

// ── Slice 2: the catalog, fitment, tune gains and community stats ─────────────
// R-MR1 removed the one known duplicate (milltek_res lives in `catback` only),
// so there are no exceptions: every variant id is unique.
const KNOWN_DUPLICATE_VARIANTS = new Set();

test("ids: variant ids are unique across every platform's catalog (part_likes, installed_map)", () => {
  const seen = new Map();
  for (const x of PLATFORMS) for (const s of x.catalog) for (const v of s.variants) {
    assert.match(v.id, /^[a-z0-9_]+$/, `${x.id}/${s.id}: ${v.id}`);
    const where = `${x.id}/${s.id}`;
    if (seen.has(v.id)) {
      const first = seen.get(v.id);
      assert.ok(KNOWN_DUPLICATE_VARIANTS.has(v.id) && first.startsWith(`${x.id}/`),
        `variant id ${v.id} in ${where} already used in ${first}`);
    } else seen.set(v.id, where);
  }
  assert.equal(KNOWN_DUPLICATE_VARIANTS.size, 0, "R-MR1: no exceptions");
});

test("ids: model ids are unique across every platform (profiles.car)", () => {
  const ids = PLATFORMS.flatMap(x => x.models.map(m => m.id));
  assert.equal(new Set(ids).size, ids.length);
  ids.forEach(id => assert.match(id, /^[a-z0-9_]+$/));
});

test("ids: slot ids are unique within a platform, and fitment/community refer to real variants", () => {
  for (const x of PLATFORMS) {
    const slots = x.catalog.map(s => s.id);
    assert.equal(new Set(slots).size, slots.length, `${x.id}: slot ids`);
    const variants = new Set(x.catalog.flatMap(s => s.variants.map(v => v.id)));
    for (const id of Object.keys(x.variantFit)) assert.ok(variants.has(id), `${x.id}: variantFit.${id}`);
    for (const m of x.communityStats.modPath) {
      assert.ok(slots.includes(m.slot), `${x.id}: modPath slot ${m.slot}`);
      assert.ok(x.catalog.find(s => s.id === m.slot).variants.some(v => v.id === m.pick), `${x.id}: modPath pick ${m.pick}`);
    }
  }
});

test("4.0T: catalog, fitment, tune gains and community stats are byte-for-byte what shipped at d35411e", () => {
  // The catalog was 75fa6373f292e141 at d35411e (120 variants). R-MR1 removed
  // the one duplicate entry (catback_full's milltek_res): 165cd7c15edec5ea.
  // P1-19 (Theo) then added `short` names to 38 variants on the launch branch;
  // Theo then lengthened three shorts (Garrett G40-1150 / G45-1500, Nitrous
  // Outlet), and Marcus fixed the nitrous brand, the Motul names and the
  // X-power link (vendor-fixes §E). This equals feat/visual-v4's catalog
  // minus that duplicate, checked at merge (b2db749e401efe66). BUG-055 then
  // renamed the Milltek shorts ("Milltek non-res" / "Milltek res" →
  // "Milltek no res" / "Milltek w/ res") (756196e9f6694a03), and Theo's ruling
  // added shorts "AWE AirGate" (awe_cai), "ARM Catless DP" (arm_dp) and
  // "TGK BOV Kit" (tgk_bov), so the Planner can keep the reason on one line or
  // wrap without breaking a word; nothing else changed.
  assert.equal(hash(p.catalog), "e8a6a4028acfd363");
  assert.equal(p.catalog.length, 32);
  assert.equal(p.catalog.reduce((n, s) => n + s.variants.length, 0), 119);
  assert.equal(hash(p.variantFit), "2db62bc94ca9ed0f");
  assert.equal(hash(p.tuneGains), "56be19e3e001bd5d");
  assert.equal(hash(p.communityStats.modPath), "ee2e9251a55ff783");
  assert.equal(p.communityStats.total, 63);
  assert.deepEqual(p.communityStats.yearShare, { year: 2016, label: "86% of members" });
});

test("D-4: the About line reads exactly as ruled, and breaks only after a ·", () => {
  assert.equal(p.chassis, "C7, D4");
  const line = aboutPlatformLine(p);
  assert.equal(line.replace(/\u00a0/g, " "), "Platform: 4.0T (C7, D4) · S6 · S7 · RS6 · RS7 · A8 · S8");
  // The only breakable spaces are the ones straight after a "·".
  const breakable = [...line.matchAll(/ /g)].map(m => line[m.index - 1]);
  assert.deepEqual([...new Set(breakable)], ["·"]);
  assert.equal(breakable.length, 6);
  assert.ok(line.includes("C7,\u00a0D4)") && line.includes("S6\u00a0· S7"), "Theo's two named cases");
  // ({chassis}) is optional: a platform without one drops the brackets.
  assert.equal(aboutPlatformLine({ engine: "B58", modelsLine: "M340i · Supra" }).replace(/\u00a0/g, " "),
    "Platform: B58 · M340i · Supra");
});

// ── R-MR1: milltek_res lives in `catback` only; saved builds follow it ───────
test("R-MR1 (1, 4): milltek_res is in exactly one slot, catback, and the catback_full sheet no longer lists it", () => {
  const slotsWith = p.catalog.filter(s => s.variants.some(v => v.id === "milltek_res")).map(s => s.id);
  assert.deepEqual(slotsWith, ["catback"]);
  const full = p.catalog.find(s => s.id === "catback_full");
  assert.ok(!full.variants.some(v => v.id === "milltek_res" || (v.brand === "Milltek" && v.label === "Resonated")));
  assert.equal(p.catalog.find(s => s.id === "catback").variants.find(v => v.id === "milltek_res").label, "Resonated");
});

test("R-MR1 (2): saved builds with catback_full: milltek_res load into catback, or drop the duplicate", () => {
  const { normaliseBuildMap, getVariantById } = catalogFor(p);
  assert.deepEqual(normaliseBuildMap({ catback_full: "milltek_res" }), { catback: "milltek_res" });
  assert.deepEqual(normaliseBuildMap({ catback: "awe_cb", catback_full: "milltek_res" }), { catback: "awe_cb" });
  const kept = { ecu_s2: "apr_s2", catback_full: "milltek_res", downpipe: "arm_dp" };
  assert.deepEqual(normaliseBuildMap(kept), { ecu_s2: "apr_s2", downpipe: "arm_dp", catback: "milltek_res" });
  assert.deepEqual(kept, { ecu_s2: "apr_s2", catback_full: "milltek_res", downpipe: "arm_dp" }, "input not mutated");
  // Untouched maps come back as the same object; other catback_full parts stay.
  const other = { catback_full: "awe_touring" };
  assert.equal(normaliseBuildMap(other), other);
  assert.equal(normaliseBuildMap(null), null);
  // Neither crashes nor shows a blank part: every pair resolves to a variant.
  for (const m of [{ catback_full: "milltek_res" }, { catback: "awe_cb", catback_full: "milltek_res" }]) {
    for (const [slot, id] of Object.entries(normaliseBuildMap(m))) assert.ok(getVariantById(slot, id), `${slot}:${id}`);
  }
  // Without the remap, the old pair would no longer resolve (why it's needed).
  assert.equal(getVariantById("catback_full", "milltek_res"), undefined);
});

test("R-MR1 (3): like counts are keyed by variant id alone, so the catback card keeps the pre-change count", () => {
  const app = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../App.jsx"), "utf8");
  assert.ok(/likeCount=\{likeCounts\[v\.id\] \|\| 0\}/.test(app), "the card reads likeCounts by variant id");
  assert.ok(!/likeCounts\[[^\]]*slot/i.test(app), "no slot in the like key");
  // And App reads every saved build through the remap.
  assert.ok(/setInstalledMap\(normaliseBuildMap\(build\.installed_map\)\)/.test(app));
  assert.ok(/setWishlistMap\(normaliseBuildMap\(build\.wishlist_map\)\)/.test(app));
  assert.ok(/const installed = normaliseBuildMap\(b\.installed_map \|\| \{\}\)/.test(app));
});

test("BUG-055: the Milltek short names read as words and still tell the two apart", () => {
  const short = (slotId, id) => p.catalog.find(s => s.id === slotId).variants.find(v => v.id === id).short;
  assert.equal(short("catback", "milltek_cb"), "Milltek no res");
  assert.equal(short("catback", "milltek_res"), "Milltek w/ res");
  assert.equal(short("catback_full", "milltek_nonres"), "Milltek no res");
  for (const s of p.catalog) for (const v of s.variants) assert.ok(!/^Milltek (res|non-res)$/.test(v.short || ""), v.id);
});
