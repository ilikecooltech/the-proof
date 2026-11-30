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
