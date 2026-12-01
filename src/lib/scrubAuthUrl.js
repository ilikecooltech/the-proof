// BUG-062: a magic-link sign-in lands on the site with the Supabase session in
// the URL fragment (#access_token=…&refresh_token=…). The access token is a JWT
// that carries the user's email, and PostHog's automatic $pageview records the
// full URL ($current_url, and $initial_current_url on the person) before
// Supabase clears the fragment. This scrubs those tokens from every string an
// event carries, so they never leave the browser.

const TOKEN_PARAM = /(access_token|refresh_token|provider_token|provider_refresh_token)=/i;

/** A URL (or any string) with sign-in tokens removed. Other strings are returned as-is. */
export function scrubAuthUrl(value) {
  if (typeof value !== "string" || !TOKEN_PARAM.test(value)) return value;
  // Supabase puts the whole session in the fragment, so drop the fragment.
  const hashAt = value.indexOf("#");
  let out = hashAt >= 0 ? value.slice(0, hashAt) : value;
  // A token in the query string (or a bare string with no fragment) loses its param.
  out = out
    .replace(/([?&])(access_token|refresh_token|provider_token|provider_refresh_token|expires_at|expires_in|token_type)=[^&#]*/gi, "$1")
    .replace(/[?&]+$/, "")
    .replace(/\?&+/, "?")
    .replace(/&{2,}/g, "&");
  // Anything that still looks like a token (no URL shape at all) is dropped.
  return TOKEN_PARAM.test(out) ? "[redacted]" : out;
}

function scrubObject(obj, depth) {
  if (!obj || typeof obj !== "object" || depth > 3) return obj;
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    if (typeof v === "string") obj[key] = scrubAuthUrl(v);
    else if (v && typeof v === "object") scrubObject(v, depth + 1);
  }
  return obj;
}

/** PostHog `before_send` hook: scrubs properties, $set and $set_once in place. */
export function scrubAuthTokens(event) {
  if (!event) return event;
  scrubObject(event.properties, 0);
  scrubObject(event.$set, 0);
  scrubObject(event.$set_once, 0);
  return event;
}

/**
 * PostHog also keeps the landing URL in its own cookie / localStorage entry
 * (initial person info), and that cookie rides along on every request to our
 * domain. Scrub what it has stored and write it back. Safe to call repeatedly;
 * does nothing if posthog has no persistence.
 */
export function scrubPosthogStorage(ph) {
  for (const store of [ph?.persistence, ph?.sessionPersistence]) {
    if (!store?.props) continue;
    const before = JSON.stringify(store.props);
    scrubObject(store.props, 0);
    if (JSON.stringify(store.props) !== before) store.save?.();
  }
}
