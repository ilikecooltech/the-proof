// ── PLATFORM REGISTRY (plan §4.2, design §1.4) ──────────────────────────────
// One entry per engine family; the only place platform facts live. The app
// runs ONE current platform today, the Audi 4.0T, and nothing in the UI lets
// anyone change it: there is no switcher and no routing yet (MP-2, plan §4.3).
//
// Pure data, no React, no Vite, so node --test and scripts can import it.

import { AUDI_40T } from "./audi-40t/index.js";

// ── Second board (PX-1: S58 → B58 → 2.5T). Not added until plan phase 2 exits.
// No S58 data lives in the repo before then; when it does, it is one folder,
// `./bmw-s58/`, shaped like `./audi-40t/`, with `status: "beta"`:
//
// import { BMW_S58 } from "./bmw-s58/index.js";
// id "bmw-s58", slug "s58", boardName "BMW S58 board", short "BMW S58",
// drivetrains rwd + xdrive (two loss entries, both starting assumptions),
// filters drivetrain / trans / chassis / fuel, turboClasses stock / upgraded / big.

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
