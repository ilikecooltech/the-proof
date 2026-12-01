// Vercel serverless function: reads a Draggy screenshot / time slip with
// Anthropic vision and returns ONLY the parsed timing fields.
//
// This is deliberately NOT a general proxy. The client sends exactly
//   { image: <base64, no data: prefix>, mediaType: "image/jpeg" | "image/png" | "image/webp" | "image/gif" }
// and the server builds the whole Anthropic request itself (model, max_tokens,
// prompt). Anything else is a 400. The raw Anthropic payload never leaves here.
//
// Rate limit: RATE_LIMIT_PER_MIN requests per IP per rolling minute, kept in
// memory. On serverless that is per warm instance only (cold starts reset it,
// parallel instances each keep their own count), so it slows casual abuse but
// is not a hard cap. The hard backstop is the Anthropic console spend limit
// (DECISIONS D8). See outputs/team/eng/notes.md for the upgrade path.

import Anthropic from '@anthropic-ai/sdk';

export const config = {
  maxDuration: 30, // vision calls can take 15-20s
};

// ── Fixed request parameters (never taken from the client) ─────────────────
// Opus 5.5 reads small, dense Dragy screens best. Thinking can't be turned off
// on it; `low` effort keeps a plain read fast and cheap. The prompt asks for
// a short JSON object, so 2000 tokens leaves room for every split.
// `fallbacks: "default"` lets the API retry on a fallback model if a safety
// classifier declines the image (beta `server-side-fallback-2026-07-01`).
export const MODEL = 'claude-opus-5-5';
export const MAX_TOKENS = 2000;
export const EFFORT = 'low';
const FALLBACK_BETA = 'server-side-fallback-2026-07-01';
// Finish before Vercel's 30s maxDuration. The env override exists only so the
// contract test can exercise the timeout path quickly; production leaves it unset.
const UPSTREAM_TIMEOUT_MS = Number(process.env.OCR_UPSTREAM_TIMEOUT_MS) || 25_000;

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // decoded image size, 4 MB
export const RATE_LIMIT_PER_MIN = 10;
const RATE_WINDOW_MS = 60_000;

// The image types Anthropic vision accepts. A strict subset of image/*.
const ALLOWED_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

const RUN_TYPES = ['60-130', '0-60', '1/8 Mile', '1/4 Mile', 'Roll Race'];
const SURFACES = ['Street', 'Prepped Strip', 'Dragway', 'Roll Race'];
const SPLIT_KEYS = ['60_70', '60_80', '60_90', '60_100', '60_110', '60_120', '60_130'];

const PROMPT = `You are reading a Draggy GPS performance timer screenshot or a drag strip timing slip. Extract all available performance data and return ONLY a JSON object with no markdown, no explanation, no backticks. Use null for any field not visible.

Fields to extract:
{
  "type": "run type — one of: 60-130, 0-60, 1/8 Mile, 1/4 Mile, Roll Race",
  "time": "primary elapsed time in seconds as a plain decimal number string with no units, e.g. '5.03'",
  "mph": "exit speed in mph as a plain decimal number string with no units, e.g. '130.0'",
  "et8th": "eighth mile elapsed time in seconds if shown, e.g. '6.28'",
  "et": "quarter mile elapsed time in seconds if shown, e.g. '9.67'",
  "trap": "trap speed in mph if this is a strip slip, e.g. '143.0'",
  "da": "density altitude in feet if shown, include unit, e.g. '-261ft'",
  "date": "date in YYYY-MM-DD format if shown",
  "fuel": "fuel type if shown or visible on the screen",
  "surface": "surface type if visible — Street, Prepped Strip, Dragway, or Roll Race",
  "note": "any other relevant data — reaction time, 60ft, slope, conditions",
  "splits": {
    "60_70": "elapsed time for 60-70 mph split in seconds as a number, e.g. 0.51",
    "60_80": "elapsed time for 60-80 mph split in seconds as a number, e.g. 1.04",
    "60_90": "elapsed time for 60-90 mph split in seconds as a number, e.g. 1.66",
    "60_100": "elapsed time for 60-100 mph split in seconds as a number, e.g. 2.38",
    "60_110": "elapsed time for 60-110 mph split in seconds as a number, e.g. 3.15",
    "60_120": "elapsed time for 60-120 mph split in seconds as a number, e.g. 4.07",
    "60_130": "elapsed time for 60-130 mph split in seconds as a number, e.g. 5.03"
  }
}`;

// ── Rate limiting (in-memory, per instance) ────────────────────────────────
const hits = new Map(); // ip -> array of request timestamps within the window

export function clientIp(req) {
  // On Vercel, x-real-ip / the first x-forwarded-for entry is set by the edge
  // and can't be spoofed by the caller. Elsewhere, fall back to the socket.
  const real = req.headers?.['x-real-ip'];
  if (typeof real === 'string' && real) return real.trim();
  const fwd = req.headers?.['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd) return fwd.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

export function rateLimited(ip, now = Date.now()) {
  const recent = (hits.get(ip) || []).filter(t => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_PER_MIN) {
    hits.set(ip, recent);
    return Math.ceil((RATE_WINDOW_MS - (now - recent[0])) / 1000); // seconds to wait
  }
  recent.push(now);
  hits.set(ip, recent);
  // Keep the map from growing without bound on a long-lived instance.
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (!v.length || now - v[v.length - 1] >= RATE_WINDOW_MS) hits.delete(k);
  }
  return 0;
}

export function _resetRateLimit() { hits.clear(); } // for local tests only

// ── Input validation ───────────────────────────────────────────────────────
const BASE64_RE = /^[A-Za-z0-9+/]+={0,2}$/;

// The first bytes of each allowed format, so a text file renamed to .jpg
// (or a base64-encoded prompt) is rejected before it costs a model call.
function magicMatches(buf, mediaType) {
  const b = buf;
  switch (mediaType) {
    case 'image/jpeg': return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
    case 'image/png':  return b.length > 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
    case 'image/gif':  return b.length > 6 && b.toString('ascii', 0, 4) === 'GIF8';
    case 'image/webp': return b.length > 12 && b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP';
    default: return false;
  }
}

// Returns { image, mediaType } or { error } (always a 400).
export function validateBody(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Expected a JSON body of the form {image, mediaType}.' };
  }
  const keys = Object.keys(body);
  const extra = keys.filter(k => k !== 'image' && k !== 'mediaType');
  if (extra.length) {
    return { error: `Unexpected field(s): ${extra.slice(0, 5).join(', ')}. Send only {image, mediaType}.` };
  }
  const { image, mediaType } = body;
  if (typeof mediaType !== 'string' || !ALLOWED_MEDIA_TYPES.has(mediaType)) {
    return { error: 'mediaType must be one of image/jpeg, image/png, image/webp, image/gif.' };
  }
  if (typeof image !== 'string' || !image) {
    return { error: 'image must be a non-empty base64 string.' };
  }
  // Cheap size gate before touching the content: base64 is 4 chars per 3 bytes.
  if (Math.floor(image.length * 3 / 4) > MAX_IMAGE_BYTES + 2) {
    return { error: 'Image is larger than 4 MB.' };
  }
  if (image.length % 4 !== 0 || !BASE64_RE.test(image)) {
    return { error: 'image must be plain base64 (no data: prefix).' };
  }
  const buf = Buffer.from(image, 'base64');
  if (buf.length > MAX_IMAGE_BYTES) {
    return { error: 'Image is larger than 4 MB.' };
  }
  if (!magicMatches(buf, mediaType)) {
    return { error: `image is not a valid ${mediaType} file.` };
  }
  return { image, mediaType };
}

// ── Output shaping: only known fields, only sane types ─────────────────────
const str = (v, max = 40) => (v == null || v === '' ? null : String(v).slice(0, max));
const num = v => {
  if (v == null || v === '') return null;
  const cleaned = String(v).replace(/[^\d.-]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? cleaned : null; // keep the string form the form expects
};
const oneOf = (v, list) => {
  if (v == null) return null;
  const s = String(v).trim().toLowerCase();
  return list.find(x => x.toLowerCase() === s) || null;
};

export function shapeFields(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  const splits = {};
  if (parsed.splits && typeof parsed.splits === 'object') {
    for (const k of SPLIT_KEYS) {
      const n = parseFloat(String(parsed.splits[k] ?? '').replace(/[^\d.-]/g, ''));
      if (Number.isFinite(n)) splits[k] = n;
    }
  }
  const date = str(parsed.date, 10);
  return {
    type: oneOf(parsed.type, RUN_TYPES),
    time: num(parsed.time),
    mph: num(parsed.mph),
    et8th: num(parsed.et8th),
    et: num(parsed.et),
    trap: num(parsed.trap),
    da: str(parsed.da, 20),
    date: date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
    fuel: str(parsed.fuel, 40),
    surface: oneOf(parsed.surface, SURFACES),
    note: str(parsed.note, 500),
    splits,
  };
}

function parseModelText(text) {
  if (typeof text !== 'string') return null;
  try { return JSON.parse(text.trim()); } catch { /* fall through */ }
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try { return JSON.parse(match[0]); } catch { return null; }
}

// ── Handler ────────────────────────────────────────────────────────────────
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const ip = clientIp(req);
  const wait = rateLimited(ip);
  if (wait) {
    res.setHeader('Retry-After', String(wait));
    return res.status(429).json({ error: 'Too many screenshot imports. Try again in a minute.' });
  }

  const contentType = String(req.headers?.['content-type'] || '');
  if (!contentType.toLowerCase().startsWith('application/json')) {
    return res.status(400).json({ error: 'Content-Type must be application/json.' });
  }

  const input = validateBody(req.body);
  if (input.error) {
    return res.status(400).json({ error: input.error });
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    console.error('parse-draggy: ANTHROPIC_API_KEY is not set');
    return res.status(500).json({ error: 'Screenshot import is not configured.' });
  }

  const client = new Anthropic({ apiKey, timeout: UPSTREAM_TIMEOUT_MS, maxRetries: 1 });
  try {
    const data = await client.beta.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      output_config: { effort: EFFORT },
      betas: [FALLBACK_BETA],
      fallbacks: 'default',
      messages: [{
        role: 'user',
        content: [
          { type: 'image', source: { type: 'base64', media_type: input.mediaType, data: input.image } },
          { type: 'text', text: PROMPT },
        ],
      }],
    });

    // The whole chain declined the image (not a Dragy screen, or a classifier
    // false positive). Never forward the model's text; just say we can't read it.
    if (data.stop_reason === 'refusal') {
      console.error('parse-draggy: refusal', data.stop_details?.category ?? null);
      return res.status(422).json({ error: 'Could not read timing data from image.' });
    }

    const text = Array.isArray(data?.content)
      ? data.content.filter(b => b?.type === 'text').map(b => b.text).join('\n')
      : '';
    const fields = shapeFields(parseModelText(text));
    if (!fields) {
      return res.status(422).json({ error: 'Could not read timing data from image.' });
    }
    return res.status(200).json({ fields });
  } catch (error) {
    // Log the upstream detail server-side; never forward it to the caller.
    if (error instanceof Anthropic.APIConnectionTimeoutError) {
      console.error('parse-draggy: upstream call failed', 'timeout');
      return res.status(504).json({ error: 'Reading the screenshot took too long. Try again, or enter the run by hand.' });
    }
    const status = error instanceof Anthropic.APIError ? error.status : undefined;
    console.error(`parse-draggy: Anthropic ${status ?? 'connection'} error`, String(error?.message || '').slice(0, 500));
    return res.status(status === 429 || status === 529 ? 503 : 502).json({
      error: 'The screenshot reader is unavailable right now. Try again, or enter the run by hand.',
    });
  }
}
