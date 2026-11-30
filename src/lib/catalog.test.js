// node --test — catalog data that must agree with the board.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEADERBOARD } from "./boardData.js";
import { getVariantById } from "./catalog.js";

const norm = s => String(s || "").toUpperCase().replace(/\s+/g, "");

test("S5/D14: xona_5657 is the XR5756, its label says so, and its board count matches the board", () => {
  const v = getVariantById("turbo_upgrade", "xona_5657");
  assert.ok(v, "the id is kept so saved builds don't break");
  assert.equal(v.boardTurbo, "XR5756");
  assert.ok(norm(v.label).startsWith(norm(v.boardTurbo)), `label "${v.label}"`);
  assert.ok(!/5657/.test(v.label), "the old SKU name is gone from the label");

  const rows = LEADERBOARD.filter(r => norm(r.turbo) === norm(v.boardTurbo));
  assert.ok(rows.length > 0, "the board carries this turbo string");
  const quickest = Math.min(...rows.map(r => r.t60130).filter(t => t != null));

  // VARIANT_FIT lives in App.jsx (not importable from Node), so read its count.
  const here = dirname(fileURLToPath(import.meta.url));
  const app = readFileSync(join(here, "../App.jsx"), "utf8");
  const fit = app.match(/xona_5657:\s*\{[^}]*leaderboard:(\d+)[^}]*why:"([^"]*)"/);
  assert.ok(fit, "VARIANT_FIT.xona_5657 found");
  assert.equal(Number(fit[1]), rows.length);
  assert.equal(fit[2].startsWith(`On ${rows.length} board cars · quickest ran ${quickest.toFixed(2)}s`), true, fit[2]);
  assert.ok(!/#\d/.test(fit[2]) && !/#\d/.test(v.notes) && !v.pros.some(p => /#\d/.test(p)), "no rank numbers in copy");
});
