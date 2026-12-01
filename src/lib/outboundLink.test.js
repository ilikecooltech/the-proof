// node --test — vendor links: UTM tags always, affiliate ids only when switched on.
import test from "node:test";
import assert from "node:assert/strict";
import { vendorLink, vendorRel } from "./outboundLink.js";
import { AFFILIATES, AFFILIATE_TAGS_ENABLED, affiliateKeyFor } from "./affiliates.js";
import { PLATFORMS } from "../platforms/index.js";

const ctx = { platform: "audi-40t", slot: "ecu_s1", placement: "part_sheet" };
const v = (buyUrl, id = "apr_s1") => ({ id, buyUrl });
const params = href => new URL(href).searchParams;

test("UTM tags are appended, utm_content is the variant id", () => {
  const l = vendorLink(v("https://www.goapr.com/products/x"), ctx);
  const p = params(l.href);
  assert.equal(p.get("utm_source"), "theproof");
  assert.equal(p.get("utm_medium"), "referral");
  assert.equal(p.get("utm_campaign"), "parts");
  assert.equal(p.get("utm_content"), "apr_s1");
  assert.equal(l.vendorDomain, "goapr.com");
  assert.equal(l.tagged, false);
});

test("the URL's own query is kept, byte for byte", () => {
  const l = vendorLink(v("https://www.amazon.com/s?k=Motul+8100+X-clean+5W-40&x=a%20b"), ctx);
  assert.ok(l.href.startsWith("https://www.amazon.com/s?k=Motul+8100+X-clean+5W-40&x=a%20b&utm_source=theproof"), l.href);
  assert.equal(params(l.href).get("k"), "Motul 8100 X-clean 5W-40");
});

test("a UTM the URL already has is never overwritten", () => {
  const l = vendorLink(v("https://ecstuning.com/b?utm_source=vendorfeed&utm_content=abc"), ctx);
  const p = params(l.href);
  assert.deepEqual(p.getAll("utm_source"), ["vendorfeed"]);
  assert.deepEqual(p.getAll("utm_content"), ["abc"]);
  assert.equal(p.get("utm_medium"), "referral");
});

test("the hash is kept, after the query", () => {
  const l = vendorLink(v("https://urotuning.com/p?a=1#specs"), ctx);
  const u = new URL(l.href);
  assert.equal(u.hash, "#specs");
  assert.equal(u.searchParams.get("a"), "1");
  assert.equal(u.searchParams.get("utm_campaign"), "parts");
});

test("tags off (the shipped state): no affiliate param, even on an enabled entry with an id", () => {
  assert.equal(AFFILIATE_TAGS_ENABLED, false);
  for (const [k, a] of Object.entries(AFFILIATES)) {
    assert.equal(a.enabled, false, `${k} enabled`);
    assert.equal(a.id, "", `${k} has an id`);
  }
  const table = { "amazon.com": { param: "tag", id: "proof-20", enabled: true } };
  const l = vendorLink(v("https://www.amazon.com/dp/B0"), ctx, { affiliates: table, tagsEnabled: false });
  assert.equal(params(l.href).has("tag"), false);
  assert.equal(l.tagged, false);
  assert.equal(vendorRel(l), "noopener noreferrer");
  // And with the real table and switch.
  const real = vendorLink(v("https://www.amazon.com/dp/B0"), ctx);
  assert.equal(params(real.href).has("tag"), false);
  assert.equal(real.tagged, false);
});

test("switch on + entry enabled + id: the param is added and the link is sponsored", () => {
  const table = { "amazon.com": { param: "tag", id: "proof-20", enabled: true } };
  const l = vendorLink(v("https://www.amazon.com/dp/B0#x"), ctx, { affiliates: table, tagsEnabled: true });
  assert.equal(params(l.href).get("tag"), "proof-20");
  assert.equal(new URL(l.href).hash, "#x");
  assert.equal(l.tagged, true);
  assert.equal(vendorRel(l), "sponsored noopener noreferrer");
});

test("switch on but the entry is disabled, has no id, or has no param: untagged", () => {
  for (const a of [
    { param: "tag", id: "proof-20", enabled: false },
    { param: "tag", id: "  ", enabled: true },
    { param: null, id: "proof-20", enabled: true },
  ]) {
    const l = vendorLink(v("https://www.amazon.com/dp/B0"), ctx, { affiliates: { "amazon.com": a }, tagsEnabled: true });
    assert.equal(l.tagged, false);
    assert.equal(params(l.href).has("tag"), false);
  }
});

test("subdomains resolve to their vendor entry", () => {
  assert.equal(affiliateKeyFor("shop.hoosiertire.com"), "hoosiertire.com");
  assert.equal(affiliateKeyFor("www.store.ngpracing.com"), "ngpracing.com");
  assert.equal(affiliateKeyFor("example.org"), null);
  assert.equal(vendorLink(v("https://shop.hoosiertire.com/x"), ctx).vendorDomain, "shop.hoosiertire.com");
});

test("empty, missing or bad buyUrl → null", () => {
  for (const u of ["", "   ", null, undefined, 42, "not a url", "javascript:alert(1)", "mailto:a@b.c", "ftp://x.com/a"]) {
    assert.equal(vendorLink(v(u), ctx), null, String(u));
  }
  assert.equal(vendorLink(null, ctx), null);
  assert.equal(vendorLink(undefined), null);
});

test("every buyUrl in every platform catalog has an affiliates entry and builds a link", () => {
  let n = 0;
  for (const p of PLATFORMS) {
    for (const slot of p.catalog) {
      for (const variant of slot.variants || []) {
        if (!variant.buyUrl) continue;
        n++;
        const l = vendorLink(variant, { platform: p.id, slot: slot.id, placement: "part_sheet" });
        assert.ok(l, `${p.id}/${slot.id}/${variant.id}: ${variant.buyUrl} did not build`);
        assert.ok(affiliateKeyFor(l.vendorDomain), `${variant.buyUrl}: no lib/affiliates.js entry for ${l.vendorDomain}`);
        assert.equal(params(l.href).get("utm_source"), "theproof");
      }
    }
  }
  assert.ok(n >= 100, `only ${n} buyUrls found`);
});

test("placement is echoed back for affiliate_click", () => {
  assert.equal(vendorLink(v("https://goapr.com/a"), ctx).placement, "part_sheet");
  assert.equal(vendorLink(v("https://goapr.com/a")).placement, null);
});
