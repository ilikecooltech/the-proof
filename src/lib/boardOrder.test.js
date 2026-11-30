// node --test — BUG-027: the board's render order (source-level check, like BUG-022's).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, "../App.jsx"), "utf8");
const lb = app.slice(app.indexOf("function renderLeaderboard()"), app.indexOf("// ── BUILDS · COMMUNITY DISCOVERY"));
const at = re => { const m = lb.search(re); assert.ok(m >= 0, `missing ${re}`); return m; };

test("BUG-027: ranked rows → N MORE RANKED → your row → NOT RANKED → unchecked → held → no 60–130 time", () => {
  const order = [
    at(/\{lbShown\.map\(/),
    at(/className="lb-more" aria-expanded=\{lbExpanded\}/),
    at(/className="lb-row lb-row-you"/),
    at(/>NOT RANKED</),
    at(/\{board\.unchecked\.map\(/),
    at(/\{board\.held\.map\(/),
    at(/>NO 60–130 TIME</),
  ];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
});

test("BUG-027: N MORE is a real toggle that reads SHOW LESS when open; a filter change collapses it", () => {
  assert.ok(/<button type="button" className="lb-more" aria-expanded=\{lbExpanded\}\s*\n\s*onClick=\{\(\)=>setLbExpanded\(v => !v\)\}>/.test(lb));
  assert.ok(/lbExpanded \? "SHOW LESS" : `\$\{lbMore\} MORE RANKED`/.test(lb));
  assert.ok(/setLbClass\(c\.id\); setLbExpanded\(false\);/.test(lb));
  assert.ok(!/MORE<\/span>/.test(lb.replace(/MORE RANKED/g, "")), "no bare N MORE divider left");
});

// ── P1-20 (MP-3 → A): whole-board rank under a class filter ─────────────────
import { LEADERBOARD, timeForTrap } from "./boardData.js";
import { trapOffset, judgeTime, rankBoard, filterBoard, rankedView } from "./integrity.js";

const OFFSET = trapOffset(LEADERBOARD, timeForTrap).offset;
const judge = r => judgeTime({ t60130: r.t60130, mph: r.mph, offset: OFFSET, timeForTrap });
const ALL = rankBoard(LEADERBOARD, judge);
const rankOf = new Map(ALL.ranked.map(j => [j.row.driver, j.rank]));
// The same classifier App uses (App.jsx lbClassOf), read from source so the
// test follows it.
const clsSrc = app.slice(app.indexOf("function lbClassOf(run)"), app.indexOf("// ── COMMUNITY BUILD CARD"));
const lbClassOf = new Function(`${clsSrc}; return lbClassOf;`)();
const keepers = { oem: r => lbClassOf(r) === "oem", single: r => lbClassOf(r) === "single" };

test("P1-20 (1, 3): under every class filter each row keeps its whole-board rank; held and unchecked sets don't move", () => {
  for (const [cls, keep] of Object.entries(keepers)) {
    const f = filterBoard(ALL, keep);
    assert.ok(f.ranked.length > 0 && f.ranked.length < ALL.ranked.length, cls);
    for (const j of f.ranked) assert.equal(j.rank, rankOf.get(j.row.driver), `${cls}: ${j.row.driver}`);
    // Ranks ascend with time and may skip (gaps visible).
    const ranks = f.ranked.map(j => j.rank);
    assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
    for (const bucket of ["held", "unchecked", "noTime"]) {
      assert.deepEqual(f[bucket].map(j => j.row.driver), ALL[bucket].filter(j => keep(j.row)).map(j => j.row.driver), `${cls}/${bucket}`);
    }
    // "N MORE RANKED" counts the filtered list.
    assert.equal(rankedView(f.ranked, { top: 3 }).more, Math.max(0, f.ranked.length - 3));
  }
  // The live board's OEM class shows gaps: its ranks are not 1..n.
  const oem = filterBoard(ALL, keepers.oem).ranked.map(j => j.rank);
  assert.notDeepEqual(oem, oem.map((_, i) => i + 1), `OEM ranks ${oem}`);
});

test("P1-20 (2, 4, 5, 7): App ranks once, filters the ranked board, and says the ranks are the whole board's", () => {
  assert.ok(!/rankBoard\(lbPool/.test(app) && !/const lbPool/.test(app), "no re-ranking of a filtered pool");
  assert.ok(/const board = lbClass === "all"\s*\n\s*\? boardAll\s*\n\s*: filterBoard\(boardAll, r => lbClassOf\(r\) === lbClass\);/.test(app));
  assert.ok(/<div className="lb-result" aria-live="polite">/.test(lb));
  // Theo: singular at N = 1 (evidence-labels §4), and the only break is after
  // the "·": each half's spaces are no-break, so N ≥ 10 never strands "·".
  assert.ok(lb.includes("`${board.ranked.length} OF ${boardAll.ranked.length} RANKED RUN${boardAll.ranked.length === 1 ? \"\" : \"S\"}`"));
  assert.ok(lb.includes("\"RANKS ARE FOR THE WHOLE BOARD\"].map(h => h.replace(/ /g, \"\\u00a0\")).join(\"\\u00a0· \")"));
  assert.ok(/lbClass !== "all"[\s\S]{0,240}?\? \[`/.test(lb) && /: ""\}\s*\n\s*<\/div>/.test(lb), "hidden on All");
  // What the line renders, built the same way.
  const render = (n, N) => [`${n} OF ${N} RANKED RUN${N === 1 ? "" : "S"}`, "RANKS ARE FOR THE WHOLE BOARD"]
    .map(h => h.replace(/ /g, "\u00a0")).join("\u00a0· ");
  assert.equal(render(1, 1).replace(/\u00a0/g, " "), "1 OF 1 RANKED RUN · RANKS ARE FOR THE WHOLE BOARD");
  assert.equal(render(3, 12).replace(/\u00a0/g, " "), "3 OF 12 RANKED RUNS · RANKS ARE FOR THE WHOLE BOARD");
  assert.deepEqual([...render(10, 12).matchAll(/ /g)].map(m => render(10, 12)[m.index - 1]), ["·"], "one break, after the dot");
  // The YOU row's number is the whole-board place, the same formula Profile uses.
  assert.ok(/const place = boardAll\.ranked\.filter\(x => Number\(x\.row\.t60130\) < mine\)\.length \+ 1;/.test(lb));
  assert.ok(/boardAll\.ranked\.filter\(j => Number\(j\.row\.t60130\) < parseFloat\(myBoardRuns\.proven\.time\)\)\.length \+ 1/.test(app), "Profile rank");
});
