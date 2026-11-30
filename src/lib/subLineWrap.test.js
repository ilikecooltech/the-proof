// node --test — BUG-052: Parts and Garage sub-lines wrap after a "·" instead of clipping.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { breakAfterDots } from "./partsRow.js";

const here = dirname(fileURLToPath(import.meta.url));
const app = readFileSync(join(here, "../App.jsx"), "utf8");
const staged = readFileSync(join(here, "../components/StagedParts.jsx"), "utf8");
// The CSS rule for one class selector, from App.jsx's CSS string.
const css = cls => {
  const at = app.indexOf(`\n.${cls}{`);
  return at < 0 ? "" : app.slice(at, app.indexOf("}", at) + 1);
};
const NBSP = String.fromCharCode(0xa0);

test("BUG-052: breakAfterDots leaves one break point after each dot and none elsewhere", () => {
  const line = breakAfterDots("TGK 60mm · supports turbo +243");
  assert.equal(line.split(NBSP).join(" "), "TGK 60mm · supports turbo +243");
  assert.deepEqual([...line.matchAll(/ /g)].map(m => line[m.index - 1]), ["·"]);
  assert.equal(breakAfterDots("Installed"), "Installed");
  assert.equal(breakAfterDots("needs custom map + DP").includes(" "), false, "one segment never breaks inside");
  assert.equal(breakAfterDots(null), "");
});

test("BUG-052: Parts sub-lines wrap rather than ellipsis, and the tag chip rides the name line", () => {
  assert.ok(staged.includes('<span className="sp-sub">{breakAfterDots(row.sub)}</span>'));
  const head = staged.slice(staged.indexOf('<span className="sp-head">'), staged.indexOf('<span className="sp-sub">'));
  assert.ok(head.includes('<span className="sp-name">') && head.includes("className={`sp-tag"), "tag inside the name line");
  assert.equal(staged.split("className={`sp-tag").length - 1, 1, "the tag renders once, in the head");
  const sub = css("sp-sub");
  assert.ok(sub.includes("white-space:normal") && !sub.includes("text-overflow:ellipsis"), sub);
  assert.ok(css("sp-head").includes("flex-wrap:wrap"), "the tag wraps under a long name");
});

test("BUG-052: Garage build-map sub-lines get the same treatment", () => {
  assert.ok(app.includes('<span className="bmap-sub">{breakAfterDots(r.sub)}</span>'));
  const sub = css("bmap-sub");
  assert.ok(sub.includes("white-space:normal") && !sub.includes("text-overflow:ellipsis"), sub);
});
