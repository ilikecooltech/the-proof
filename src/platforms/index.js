// ── PLATFORM REGISTRY (plan §4.2, design §1.4) ──────────────────────────────
// One entry per engine family; the only place platform facts live. The app
// runs ONE current platform today, the Audi 4.0T, and nothing in the UI lets
// anyone change it: there is no switcher and no routing yet (MP-2, plan §4.3).
//
// Pure data, no React, no Vite, so node --test and scripts can import it.

import { AUDI_40T } from "./audi-40t/index.js";

// ── Hidden platforms (DECISIONS.md, 2026-11-30) ─────────────────────────────
// The top five BMW and Audi engine families are registered now, `status:
// "hidden"`, each with its own parts library. Users see none of them: they are
// not in PLATFORMS, so getPlatform(), livePlatforms() and anything rendered from
// PLATFORMS never return one, and nothing in the app imports HIDDEN_PLATFORMS.
// Each folder is generated from research JSON (npm run import:catalogs); its
// catalog, fitment and reference gains sit behind a dynamic import() (plan
// slice 10), so the 4.0T bundle doesn't carry them. A board goes beta only when
// its data and the plan's gates are ready: that is when it moves into PLATFORMS.
import { BMW_S58 } from "./bmw-s58/index.js";
import { BMW_B58 } from "./bmw-b58/index.js";
import { BMW_N55 } from "./bmw-n55/index.js";
import { BMW_S55 } from "./bmw-s55/index.js";
import { BMW_N54 } from "./bmw-n54/index.js";
import { AUDI_20T } from "./audi-20t/index.js";
import { AUDI_25T } from "./audi-25t/index.js";
import { AUDI_30T_SC } from "./audi-30t-sc/index.js";
import { AUDI_30T_EA839 } from "./audi-30t-ea839/index.js";

export const HIDDEN_PLATFORMS = [
  BMW_S58, BMW_B58, BMW_N55, BMW_S55, BMW_N54,
  AUDI_20T, AUDI_25T, AUDI_30T_SC, AUDI_30T_EA839,
];

/** The boards the app can show (live or beta). Hidden platforms are never here. */
export const PLATFORMS = [AUDI_40T];

// The one platform the app shows. A constant until routing lands (plan §4.3).
export const CURRENT_PLATFORM_ID = "audi-40t";

const BY_ID = new Map(PLATFORMS.map(p => [p.id, p]));

/** The platform with this id. Throws on an unknown id rather than guessing. */
export function getPlatform(id = CURRENT_PLATFORM_ID) {
  const p = BY_ID.get(id);
  if (!p) throw new Error(`Unknown platform: ${id}`);
  return p;
}

/**
 * The About card's platform line (D-4): `Platform: {engine} ({chassis}) · {modelsLine}`.
 * `({chassis})` is optional (the B58 will omit it). At 375px the line may wrap,
 * but only after a "·", never inside an item (Theo): every space except the one
 * after each "·" is a non-breaking space.
 */
export function aboutPlatformLine(p) {
  const head = ["Platform:", p.engine, p.chassis ? `(${p.chassis})` : null].filter(Boolean).join(" ");
  return [head, ...p.modelsLine.split(" · ")]
    .map(item => item.replace(/ /g, "\u00a0"))
    .join("\u00a0· ");
}

/** Platforms a visitor can pick (design §1.2). Beta boards are reachable by URL only. */
export const livePlatforms = () => PLATFORMS.filter(p => p.status === "live");

// Built on first use, not at import: nothing at module level may read
// HIDDEN_PLATFORMS, or the bundler keeps all nine entries in the 4.0T bundle.
const LOADED = new Map();

/**
 * Any registered platform, complete with catalog, variantFit and tuneGains. A
 * live/beta board resolves to its getPlatform() entry; a hidden one loads its
 * parts chunk first. For scripts, tests and a future beta switch: no
 * user-facing code calls this today. Rejects on an unknown id.
 */
export function loadPlatform(id) {
  if (BY_ID.has(id)) return Promise.resolve(BY_ID.get(id));
  const h = HIDDEN_PLATFORMS.find(p => p.id === id);
  if (!h) return Promise.reject(new Error(`Unknown platform: ${id}`));
  if (!LOADED.has(id)) {
    const p = h.loadParts().then(m => ({ ...h, catalog: m.SLOTS, variantFit: m.VARIANT_FIT, tuneGains: m.TUNE_GAINS }));
    p.catch(() => LOADED.delete(id));          // a failed chunk load can be retried
    LOADED.set(id, p);
  }
  return LOADED.get(id);
}

// ── "My car isn't listed" (design §1.4, plan §4.2) ──────────────────────────
// The engine families a visitor can ask for; `platform_requested {family}`
// sends the id. Data only: nothing renders this yet. The list is Priya's enum;
// it starts from the plan's watch and cut lists. The B58 and the Audi 2.5T stay
// in it until each goes beta, because their counts are the demand trigger
// (plan §1.1). A family whose platform is `beta` or `live` is not offered, so
// `bmw-s58` leaves this list when the S58 board goes beta.
//
// Ids follow the registry-id scheme (D-1/D-2, plan §4.5): `{make}-{engine}`,
// make = the engine's maker, lower case, hyphens. They are `platform_requested
// {family}` values, so they are frozen from the first event. `porsche-992-turbo`
// is the noted exception (plan §4.5: no single public engine code is
// unambiguous, so chassis + trim is the family). `other` is reserved and last.
export const REQUESTABLE = [
  { id: "mercedes-m177-m178", label: "Mercedes-AMG M177/M178" },
  { id: "nissan-vr38",    label: "Nissan VR38 (GT-R)" },
  { id: "porsche-992-turbo", label: "Porsche 992 Turbo" },
  { id: "hyundai-33t",    label: "Kia/Genesis 3.3T" },
  { id: "vw-ea888",       label: "VW/Audi EA888" },
  { id: "ford-coyote",    label: "Ford Coyote" },
  { id: "gm-lt",          label: "GM LT" },
  { id: "nissan-vr30",    label: "Nissan VR30" },
  { id: "subaru-fa24",    label: "Subaru FA24" },
  { id: "bmw-s58",        label: "BMW S58" },
  { id: "bmw-b58",        label: "BMW/Toyota B58", trigger: true },
  { id: "audi-25t",       label: "Audi 2.5T",      trigger: true },
  { id: "other",          label: "Something else" },
];
