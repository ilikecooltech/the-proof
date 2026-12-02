// node --test — the analytics helpers behind track() (P1-02).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  makeTrack, safeCall, firstTouchProps, referrerDomain, evidenceKind,
  editedAfterOcr, deltaBucket, daNumber, fuelTag, enumOr,
} from "./analytics.js";

const app = readFileSync(new URL("../App.jsx", import.meta.url), "utf8");

test("track is a no-op without a key, and never throws", () => {
  const sent = [];
  const client = { capture: (e, p) => sent.push([e, p]) };
  makeTrack(client, { enabled: false })("x", { a: 1 });
  assert.equal(sent.length, 0);
  makeTrack(client, { enabled: true })("x", { a: 1 });
  assert.deepEqual(sent, [["x", { a: 1 }]]);
  const boom = { capture: () => { throw new Error("network"); } };
  assert.doesNotThrow(() => makeTrack(boom, { enabled: true })("x"));
  assert.doesNotThrow(() => makeTrack(null, { enabled: true })("x"));
  assert.doesNotThrow(() => makeTrack(client, { enabled: false, debug: () => { throw new Error(); } })("x"));
  const seen = [];
  makeTrack(client, { enabled: false, debug: (e) => seen.push(e) })("dev_only");
  assert.deepEqual(seen, ["dev_only"]);
  assert.doesNotThrow(() => safeCall({}, "key", c => c.missing()));
  let called = false; safeCall({}, undefined, () => { called = true; });
  assert.equal(called, false);
});

test("first touch: landing UTMs become initial_utm_* for $set_once, nothing without UTMs", () => {
  assert.deepEqual(
    firstTouchProps("?utm_source=audizine&utm_medium=forum&utm_campaign=beta&x=1"),
    { initial_utm_source: "audizine", initial_utm_medium: "forum", initial_utm_campaign: "beta" });
  assert.equal(firstTouchProps(""), null);
  assert.equal(firstTouchProps("?ref=abc"), null);
  assert.equal(firstTouchProps("?utm_source=%20%20"), null);
  assert.equal(firstTouchProps(`?utm_content=${"a".repeat(300)}`).initial_utm_content.length, 100);
});

test("App sends first touch with $set_once, never $set", () => {
  assert.ok(/setPersonProperties\(\{\}, FIRST_TOUCH\)/.test(app));
  assert.ok(!/\$set["']?\s*:/.test(app));
});

test("referrer_domain is a bare domain, never a path", () => {
  assert.equal(referrerDomain("https://www.facebook.com/groups/123?fbclid=x", "theproof.build"), "facebook.com");
  assert.equal(referrerDomain("https://audizine.com/forum/thread/@someone"), "audizine.com");
  assert.equal(referrerDomain(""), "direct");
  assert.equal(referrerDomain("not a url"), "direct");
  assert.equal(referrerDomain("https://theproof.build/@darrell", "www.theproof.build"), "internal");
});

test("evidence_kind follows what the run carries; a log wins over OCR", () => {
  assert.equal(evidenceKind({ datalog: { parsed: true } }, { fromOcr: true }), "datalog");
  assert.equal(evidenceKind({ datalog: { parsed: false } }), "datalog_unverified");
  assert.equal(evidenceKind({ splits: { "60_130": 4.1 } }, { fromOcr: true }), "draggy_ocr");
  assert.equal(evidenceKind({ videoUrl: "https://youtu.be/x" }), "video");
  assert.equal(evidenceKind({ time: 4.2 }), "none");
  assert.equal(evidenceKind(null), "none");
  assert.equal(evidenceKind({ splits: { "60_130": 4.1 }, mismatch: true }, { fromOcr: true }), "none");
});

test("edited_after_ocr compares numbers, not strings", () => {
  assert.equal(editedAfterOcr({ time: 4.12, mph: 131 }, { time: "4.12s", mph: "131 mph" }), false);
  assert.equal(editedAfterOcr({ time: 4.02, mph: 131 }, { time: "4.12", mph: "131" }), true);
  assert.equal(editedAfterOcr({ time: 4.02 }, null), false);
});

test("held delta is bucketed, never raw", () => {
  assert.equal(deltaBucket({ delta: -0.1, expected: 5 }), "lt_5pct");
  assert.equal(deltaBucket({ delta: -0.5, expected: 5 }), "5_15pct");
  assert.equal(deltaBucket({ delta: -1.0, expected: 5 }), "gt_15pct");
  assert.equal(deltaBucket({}), null);
});

test("typed run fields go out as numbers or enums, never the text", () => {
  assert.equal(daNumber("-65 ft"), -65);
  assert.equal(daNumber("call me"), null);
  assert.equal(fuelTag("E30 + meth"), "E30");
  assert.equal(fuelTag("e85"), "E85");
  assert.equal(fuelTag("93 oct"), "93_oct");
  assert.equal(fuelTag("VP C16"), "race");
  assert.equal(fuelTag("Bob's secret blend"), "other");
  assert.equal(fuelTag(""), null);
  assert.equal(enumOr("Dragway", ["Street", "Dragway"]), "Dragway");
  assert.equal(enumOr("my driveway on Elm St", ["Street"]), "other");
});

// No PII in any event: no email, name, handle, note, or URL prop anywhere a
// track() call is made. A static check on App.jsx, so a new event can't add one.
test("no track() call sends email, name, handle, note, url or message props", () => {
  const calls = [...app.matchAll(/track\(\s*["'`](\w+)["'`]\s*(?:,\s*\{([\s\S]*?)\}\s*)?\)/g)];
  assert.ok(calls.length >= 30, `only ${calls.length} track() calls parsed`);
  const banned = /\b(email|name|handle|nickname|note|url|href|message|referrer)\s*:/;
  for (const [, ev, props = ""] of calls) {
    assert.ok(!banned.test(props), `${ev}: ${props.trim()}`);
  }
});

test("each new P1-02 event is fired from exactly the places listed", () => {
  const count = ev => (app.match(new RegExp(`track\\(\\s*["']${ev}["']`, "g")) || []).length;
  assert.equal(count("sign_in_requested"), 1);
  assert.equal(count("signed_in"), 1);
  assert.equal(count("run_verified"), 1);
  assert.equal(count("run_held"), 1);
  assert.equal(count("share_link_copied"), 3);      // Profile button, own sheet, community sheet
  assert.equal(count("public_profile_viewed"), 2);  // own preview, community build
  assert.ok(/register\(\{ platform: PLATFORM\.id \}\)/.test(app));
});
