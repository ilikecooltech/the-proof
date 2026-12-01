import { test } from "node:test";
import assert from "node:assert/strict";
import { scrubAuthUrl, scrubAuthTokens } from "./scrubAuthUrl.js";

const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJlbWFpbCI6ImFAYi5jb20ifQ.sig";
const landing = `https://theproof.build/#access_token=${jwt}&expires_at=1&expires_in=3600&refresh_token=abc123&token_type=bearer&type=magiclink`;

test("BUG-062: a magic-link landing URL loses its fragment", () => {
  assert.equal(scrubAuthUrl(landing), "https://theproof.build/");
});

test("tokens in the query string are removed, other params kept", () => {
  assert.equal(scrubAuthUrl("https://theproof.build/?utm_source=x&access_token=t&refresh_token=r#top"), "https://theproof.build/?utm_source=x");
  assert.equal(scrubAuthUrl("https://theproof.build/?access_token=t&tab=times"), "https://theproof.build/?tab=times");
});

test("ordinary URLs and strings are untouched", () => {
  for (const s of ["https://theproof.build/?utm_source=a#run-12", "/times", "hello", ""]) assert.equal(scrubAuthUrl(s), s);
  assert.equal(scrubAuthUrl(42), 42);
  assert.equal(scrubAuthUrl(null), null);
});

test("a bare token string is redacted", () => {
  assert.equal(scrubAuthUrl(`access_token=${jwt}`), "[redacted]");
});

test("before_send scrubs properties, $set and $set_once, and keeps the event", () => {
  const ev = {
    event: "$pageview",
    properties: { $current_url: landing, $pathname: "/", $referrer: landing, nested: { url: landing }, n: 1 },
    $set: { $current_url: landing },
    $set_once: { $initial_current_url: landing, initial_utm_source: "x" },
  };
  const out = scrubAuthTokens(ev);
  assert.equal(out, ev);
  const all = JSON.stringify(out);
  assert.ok(!all.includes("access_token") && !all.includes("refresh_token") && !all.includes(jwt), all);
  assert.equal(out.properties.$current_url, "https://theproof.build/");
  assert.equal(out.$set_once.$initial_current_url, "https://theproof.build/");
  assert.equal(out.$set_once.initial_utm_source, "x");
  assert.equal(out.properties.n, 1);
});

test("a null event passes through", () => {
  assert.equal(scrubAuthTokens(null), null);
});

test("stored PostHog props are scrubbed and saved; clean stores aren't rewritten", async () => {
  const { scrubPosthogStorage } = await import("./scrubAuthUrl.js");
  let saved = 0;
  const ph = { persistence: { props: { $initial_person_info: { u: landing }, x: 1 }, save() { saved++; } },
               sessionPersistence: { props: { a: "clean" }, save() { saved += 100; } } };
  scrubPosthogStorage(ph);
  assert.equal(ph.persistence.props.$initial_person_info.u, "https://theproof.build/");
  assert.equal(saved, 1);
  scrubPosthogStorage(null);
});

test("takeAuthFragment removes the session from the address bar and returns it", async () => {
  const { takeAuthFragment } = await import("./scrubAuthUrl.js");
  let replaced = null;
  const win = { location: { hash: "#access_token=AT&expires_in=3600&refresh_token=RT&token_type=bearer&type=magiclink", pathname: "/", search: "?utm_source=x" },
                history: { state: { k: 1 }, replaceState(st, _t, url) { replaced = [st, url]; } } };
  assert.deepEqual(takeAuthFragment(win), { access_token: "AT", refresh_token: "RT" });
  assert.deepEqual(replaced, [{ k: 1 }, "/?utm_source=x"]);
});

test("takeAuthFragment leaves ordinary fragments alone", async () => {
  const { takeAuthFragment } = await import("./scrubAuthUrl.js");
  let called = false;
  for (const hash of ["", "#run-5", "#error=access_denied&error_code=otp_expired"]) {
    const win = { location: { hash, pathname: "/", search: "" }, history: { replaceState() { called = true; } } };
    assert.equal(takeAuthFragment(win), null);
  }
  assert.equal(called, false);
});
