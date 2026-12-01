// node --test — BUG-052/053/054: sub-lines wrap only after a "·", never at a
// space or hyphen inside a name, fall back to shorter names before they would
// clip, and break a word rather than hide it.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { catalogFor } from "./catalog.js";
import { lossModel, soleLoss } from "./units.js";
import { getPlatform } from "../platforms/index.js";
import { partsSubLines, buildMapSubLines, partsSubLine, buildMapSubLine, namesOf } from "./partsRow.js";

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, "../App.jsx"), "utf8").replace(/\r\n/g, "\n");   // a CRLF (Windows) checkout reads like LF
const staged = readFileSync(join(here, "../components/StagedParts.jsx"), "utf8");
const subLine = readFileSync(join(here, "../components/SubLine.jsx"), "utf8");
const css = cls => {
  const at = app.indexOf(`\n.${cls}{`);
  return at < 0 ? "" : app.slice(at, app.indexOf("}", at) + 1);
};
const P = getPlatform("audi-40t");
const { SLOTS, getSlotById, getVariantById } = catalogFor(P);
const { toWhpGain } = lossModel(soleLoss(P));
const deps = { getSlotById, getVariantById, toWhpGain };

test("BUG-053: alternatives start with today's line and only ever shorten the name", () => {
  for (const slot of SLOTS) for (const v of slot.variants) {
    const pl = partsSubLines(slot, { variantId: v.id, missing: [], runPct: 25 }, deps);
    assert.equal(pl[0], partsSubLine(slot, { variantId: v.id, missing: [], runPct: 25 }, deps));
    assert.equal(new Set(pl).size, pl.length, "no repeats");
    // Each fallback's name is shorter than the one before it.
    const nameLen = l => Math.max(0, ...namesOf(slot, v.id, getVariantById).filter(n => l.startsWith(n)).map(n => n.length));
    for (let i = 1; i < pl.length; i++) assert.ok(nameLen(pl[i]) < nameLen(pl[i - 1]) || nameLen(pl[i]) === 0, `${v.id}: ${pl.join(" | ")}`);
    // (Planner lines have their own order, BUG-055: see buildMap.test.js.)
    for (const st of [{ kind: "inst" }, { kind: "open", pct: 30 }]) {
      const bl = buildMapSubLines(slot, { ...st, variantId: v.id }, { getVariantById });
      assert.equal(bl[0], buildMapSubLine(slot, { ...st, variantId: v.id }, { getVariantById }));
      for (let i = 1; i < bl.length; i++) assert.ok(nameLen(bl[i]) < nameLen(bl[i - 1]) || nameLen(bl[i]) === 0, `${v.id}/${st.kind}: ${bl.join(" | ")}`);
    }
  }
  const arm = buildMapSubLines(getSlotById("downpipe"), { kind: "plan", variantId: "arm_dp", tail: "kept at end-state" }, { getVariantById });
  // Planner (BUG-055, Theo): one line within 34 with the short name.
  assert.deepEqual(arm, ["ARM Catless DP · kept at end-state"]);
});

test("BUG-053/054: SubLine renders nowrap segments split after each dot, the text unchanged", () => {
  assert.ok(subLine.includes('const parts = String(line ?? "").split(" · ");'));
  assert.ok(subLine.includes('className={current.broken ? "seg seg-break" : "seg"}'));
  assert.ok(css("seg").includes("white-space:nowrap"), "no wrap at a space or hyphen inside a segment");
  const brk = css("seg-break");
  assert.ok(brk.includes("overflow-wrap:anywhere") && brk.includes("white-space:normal"), "last resort breaks, never clips");
  assert.ok(!/\\u2011|\\u00a0/.test(subLine), "the text keeps its own hyphens and spaces");
});

test("BUG-052/053: Parts rows, the Garage map and the Planner all render through SubLine", () => {
  assert.ok(staged.includes('<SubLine className="sp-sub" lines={row.subLines} />'));
  assert.ok(app.includes('<SubLine className="bmap-sub" lines={r.sub} />'), "Garage map");
  assert.equal(app.split('<SubLine className="bmap-sub"').length - 1, 3, "Garage map + two Planner lines");
  assert.ok(!/breakAfterDots/.test(app + staged));
  for (const cls of ["sp-sub", "bmap-sub"]) {
    const rule = css(cls);
    assert.ok(rule.includes("white-space:normal") && !rule.includes("text-overflow:ellipsis"), rule);
  }
  const head = staged.slice(staged.indexOf('<span className="sp-head">'), staged.indexOf('<SubLine className="sp-sub"'));
  assert.ok(head.includes('<span className="sp-name">') && head.includes("className={`sp-tag"), "tag inside the name line");
  assert.ok(css("sp-head").includes("flex-wrap:wrap"));
});

test("BUG-056: the map text column takes the row's free width, so SubLine can measure room to grow", () => {
  const rule = css("bmap-text");
  assert.ok(/(^|[{;])flex:1[;}]/.test(rule.replace(/\n\.bmap-text/, "")), rule);
  assert.ok(rule.includes("min-width:0"), rule);
});

test("BUG-055: the Planner prefers one line; the map price is mono, right-aligned and never wraps", () => {
  assert.ok(subLine.includes("const first = preferOneLine ? list.findIndex(oneLine) : -1;"));
  const pl = app.slice(app.indexOf("function PlannerScreen("), app.indexOf("function getInitials("));
  assert.equal(pl.split('<SubLine className="bmap-sub" preferOneLine').length - 1, 2, "both Planner lines");
  assert.ok(!app.slice(app.indexOf("function BuildMap("), app.indexOf("function healthFor(")).includes("preferOneLine"), "Garage map unchanged");
  const price = css("bmap-price");
  for (const want of ["font-family:var(--font-mono)", "white-space:nowrap", "text-align:right", "flex:none"]) assert.ok(price.includes(want), `${want} in ${price}`);
  assert.ok(app.includes('reason: orphaned ? "replaced at the goal" : "kept at end-state",'));
});

test("BUG-057: the Planner's last card clears the nav, narrow cards keep their name column, SubLine re-measures on font load", () => {
  const body = css("plan-body");
  const m = body.match(/padding:\S+ \S+ (\d+)px/);
  assert.ok(m && Number(m[1]) >= 16, `bottom padding ≥ 16px: ${body}`);
  const narrow = app.slice(app.indexOf("@media (max-width:359px){"), app.indexOf("}\n}", app.indexOf("@media (max-width:359px){")) + 3);
  assert.ok(narrow.includes(".bmap-body{gap:6px;padding:6px 8px}") && narrow.includes(".bmap-price{font-size:10.5px}"), narrow);
  assert.ok(subLine.includes('fonts?.addEventListener?.("loadingdone", choose)') && subLine.includes("fonts?.ready?.then("));
});
