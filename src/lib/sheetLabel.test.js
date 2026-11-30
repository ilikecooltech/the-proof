// node --test — BUG-008: sheet rows are never ✓; the board says what it holds.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { curveFor } from "./trapCurve.js";
import { getPlatform } from "../platforms/index.js";
const P = getPlatform("audi-40t");
const { rows: LEADERBOARD, seed: SHEET_SOURCE } = P.board;
const { timeForTrap } = curveFor(P.trapTable);
import { trapOffset, judgeTime, rankBoard } from "./integrity.js";
import { sheetRowLabel } from "./sheetLabel.js";

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, "../App.jsx"), "utf8");

test("sheet row labels: SHEET when checked, SHEET · UNCHECKED when not, ▲ HELD when held; never ✓", () => {
  assert.deepEqual(
    [sheetRowLabel({ held: false, checked: true }), sheetRowLabel({ held: false, checked: false }), sheetRowLabel({ held: true, checked: true })]
      .map(l => [l.text, l.cls]),
    [["SHEET", "proof-sheet"], ["SHEET · UNCHECKED", "proof-claim"], ["▲ HELD", "proof-held"]]);
  for (const held of [true, false]) for (const checked of [true, false]) {
    const l = sheetRowLabel({ held, checked });
    assert.ok(!l.text.includes("✓"), "no check mark on a sheet row");
    assert.notEqual(l.cls, "proof-log", "never the verified (green) chip");
  }
});

test("every board row on the seed gets a sheet label, and held rows get ▲ HELD", () => {
  const offset = trapOffset(LEADERBOARD, timeForTrap).offset;
  const b = rankBoard(LEADERBOARD, r => judgeTime({ t60130: r.t60130, mph: r.mph, offset, timeForTrap }));
  for (const j of b.ranked) assert.equal(sheetRowLabel({ held: j.held, checked: j.verdict.checked }).text, "SHEET");
  for (const j of b.unchecked) assert.equal(sheetRowLabel({ held: j.held, checked: j.verdict.checked }).text, "SHEET · UNCHECKED");
  for (const j of b.held) assert.equal(sheetRowLabel({ held: j.held, checked: j.verdict.checked }).text, "▲ HELD");
  assert.ok(b.unchecked.length > 0, "the seed has unchecked rows, so the board shows both sheet chips");
});

test("the board no longer claims datalogs it doesn't hold", () => {
  const lb = app.slice(app.indexOf("function renderLeaderboard()"), app.indexOf("// ── BUILDS · COMMUNITY DISCOVERY"));
  assert.ok(!/✓ LOG/.test(lb), "no ✓ LOG on board rows");
  assert.ok(!/DATALOG REQUIRED|DATALOG GATED|CATLESS DOWNPIPES/.test(app), "no datalog-gate claim anywhere in App.jsx");
  assert.ok(/<SheetChip held=\{false\} checked=\{verdict\.checked\} \/>/.test(lb), "ranked rows use the sheet chip");
  assert.ok(/<div className="lb-req-line">60–130 · AUDI 4\.0T<\/div>/.test(lb));
  // D4-A attribution links the source sheet.
  assert.ok(/href=\{SHEET_SOURCE\.url\}/.test(lb));
  assert.match(SHEET_SOURCE.url, /^https:\/\/docs\.google\.com\/spreadsheets\/d\//);
});
