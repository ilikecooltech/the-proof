// ── Platform catalog import: research JSON → src/platforms/{id}/ ─────────────
// Pure: one parsed catalog file in, the generated JS files and an import report
// out. No file I/O here, so the node --test suite can regenerate every platform
// in memory and prove the committed files match (no hand edits).
// The CLI is scripts/import-platform-catalogs.mjs (`npm run import:catalogs`).
//
// Two research layouts are read (Marcus, 2026-11-30):
//   BMW  — `readMe`, per-variant `gain` (one claim with a `unit`), `urlCheck`
//          F/B/S, `price` + `priceList`.
//   Audi — `_meta`, per-variant `gains` keyed by model id (crank delta vs the
//          vendor's own stated stock), `linkStatus`, `price` + `salePrice`.
//
// Data rules (DECISIONS.md, 2026-11-30; Jun's brief). Nothing is invented:
//   • buyUrl only when the source marks the page as opened (BMW urlCheck F/B,
//     Audi linkStatus fetched-200) and it is https. A candidateUrl never ships.
//   • price = list price: BMW `priceList` if present, else `price`; Audi
//     `price`, never `salePrice`. A non-USD-only price (priceLocal) → null.
//   • Stock anchors: null stays null. Never 0.
//   • Loss: the file's constants per drivetrain; where null, the 4.0T's
//     constants, marked `assumed: true`.
//   • No `rating` on any variant.
//   • Gains: Audi `gains` map straight onto hp/torque (crank delta, per model).
//     A BMW `gain` is never mapped (whp, % of crank, "up to" totals, basis not
//     stated: none is a crank delta for a named model); hp/torque stay {}.
//   • fit.models: model ids; "as <variant>" copies that variant's list; "all …
//     models in this file [except <ids>]" expands; "<id> (annotation)" keeps the
//     id. Free text (chassis lists, "N55") is not resolved. A variant whose
//     list resolves to nothing is excluded from the app (it stays in the JSON).

export const HIDDEN_IDS = [
  "bmw-s58", "bmw-b58", "bmw-n55", "bmw-s55", "bmw-n54",
  "audi-20t", "audi-25t", "audi-30t-sc", "audi-30t-ea839",
];

/** BMW_S58, AUDI_30T_EA839 … */
export const constName = id => id.toUpperCase().replace(/-/g, "_");

const num = x => (typeof x === "number" && Number.isFinite(x) ? x : null);
const isPair = x => Array.isArray(x) && x.length === 2 && x.every(n => Number.isFinite(n));

// ── JS literal writer (stable, unquoted identifier keys) ────────────────────
const KEY = /^[A-Za-z_$][\w$]*$/;
export function lit(v) {
  if (Array.isArray(v)) return `[${v.map(lit).join(", ")}]`;
  if (v && typeof v === "object") {
    const e = Object.entries(v);
    if (!e.length) return "{}";
    return `{ ${e.map(([k, x]) => `${KEY.test(k) ? k : JSON.stringify(k)}: ${lit(x)}`).join(", ")} }`;
  }
  return JSON.stringify(v);
}

// ── fit.models resolution ───────────────────────────────────────────────────
const ALL_RE = /^all \S+ models in this file(?: except ([a-z0-9_, ]+?))?(?: \(.*\))?$/;

function resolveFit(variant, byVariant, modelIds, stack = new Set()) {
  const models = [], unresolved = [];
  const add = id => { if (!models.includes(id)) models.push(id); };
  if (stack.has(variant.id)) return { models, unresolved: [`cycle at ${variant.id}`] };
  stack.add(variant.id);
  for (const raw of variant.fit?.models || []) {
    const x = String(raw).trim();
    let m;
    if (modelIds.includes(x)) add(x);
    else if ((m = x.match(/^as ([a-z0-9_]+)$/))) {
      const ref = byVariant.get(m[1]);
      if (!ref) { unresolved.push(x); continue; }
      const r = resolveFit(ref, byVariant, modelIds, stack);
      r.models.forEach(add);
      if (!r.models.length) unresolved.push(x);
    } else if ((m = x.match(ALL_RE))) {
      const except = m[1] ? m[1].split(/[ ,]+/).filter(Boolean) : [];
      if (except.some(id => !modelIds.includes(id))) { unresolved.push(x); continue; }
      modelIds.filter(id => !except.includes(id)).forEach(add);
    } else if (modelIds.includes(x.split(/\s/)[0])) add(x.split(/\s/)[0]);
    else unresolved.push(x);
  }
  stack.delete(variant.id);
  return { models, unresolved };
}

/**
 * One research catalog → the files of src/platforms/{id}/.
 * @param json      the parsed catalog
 * @param fileName  its file name (must be `${platform.id}.json`)
 * @param ref       the 4.0T's AWD loss entry ({ pct, fixedHp, basis }), the assumption for a null loss
 * @returns {{ id, files: Record<string,string>, report }}
 */
export function importCatalog(json, fileName, ref) {
  const P = json.platform;
  const id = P?.id;
  if (!HIDDEN_IDS.includes(id)) throw new Error(`${fileName}: platform.id ${id} is not one of the nine hidden ids`);
  if (fileName !== `${id}.json`) throw new Error(`${fileName}: file name must be ${id}.json`);
  if (P.status !== "hidden") throw new Error(`${fileName}: status must be "hidden" (is ${P.status})`);

  const report = {
    id, excludedVariants: [], droppedSlots: [], fitTextDropped: [], gainsUnmapped: [],
    gainsDroppedModels: [], ethanolDropped: [], turboRefsDropped: [], pricesNull: [],
    urlsBlanked: [], lossAssumed: [], modelValuesNulled: [],
  };

  // ── Models ────────────────────────────────────────────────────────────────
  const modelIds = json.models.map(m => m.id);
  const ANCHORS = ["hp", "torque", "t060", "t60130", "et", "trap"];
  const models = json.models.map(m => {
    const out = { id: m.id, label: m.label };
    if (typeof m.make === "string") out.make = m.make;
    if (m.chassis != null) out.chassis = m.chassis;
    if (m.years != null) out.years = String(m.years);
    // One drivetrain: the model's own. Several (one model id sold as RWD and
    // xDrive): none, so it is "unknown" on a mixed board (plan §2.3 A7).
    if (Array.isArray(m.drivetrains) && m.drivetrains.length === 1) out.drivetrain = m.drivetrains[0];
    for (const k of ANCHORS) {
      out[k] = num(m[k]);
      if (m[k] != null && out[k] === null) report.modelValuesNulled.push(`${m.id}.${k} = ${JSON.stringify(m[k])}`);
    }
    return out;
  });

  // ── Variants ──────────────────────────────────────────────────────────────
  const allVariants = json.slots.flatMap(s => s.variants);
  const byVariant = new Map(allVariants.map(v => [v.id, v]));
  const isAudi = v => "gains" in v || "linkStatus" in v;

  const verifiedUrl = v => {
    const url = typeof v.buyUrl === "string" ? v.buyUrl.trim() : "";
    if (!url) return "";
    const opened = isAudi(v) ? /^fetched-200\b/.test(v.linkStatus || "") : /^[FB]\b/.test(v.urlCheck || "");
    if (!opened) { report.urlsBlanked.push(`${v.id}: buyUrl not marked as opened (${v.linkStatus ?? v.urlCheck})`); return ""; }
    if (!url.startsWith("https://")) { report.urlsBlanked.push(`${v.id}: not https (${url})`); return ""; }
    return url;
  };

  const listPrice = v => {
    const p = isAudi(v) ? num(v.price) : (num(v.priceList) ?? num(v.price));
    if (p === null) report.pricesNull.push(v.priceLocal ? `${v.id} (only ${v.priceLocal.currency} ${v.priceLocal.amount})` : v.id);
    return p;
  };

  const gainsOf = v => {
    const hp = {}, torque = {};
    if (v.gains && typeof v.gains === "object") {
      for (const [mid, g] of Object.entries(v.gains)) {
        if (!modelIds.includes(mid)) { report.gainsDroppedModels.push(`${v.id}: ${mid} is not a model`); continue; }
        if (g && "hp" in g) hp[mid] = num(g.hp);
        if (g && "torque" in g) torque[mid] = num(g.torque);
      }
    } else if (v.gain && typeof v.gain === "object") {
      report.gainsUnmapped.push(`${v.id}: ${JSON.stringify(v.gain.hp)} hp, unit "${v.gain.unit}"`);
    }
    return { hp, torque };
  };

  const shipped = new Set();
  const VARIANT_FIT = {};
  const SLOTS = [];
  for (const s of json.slots) {
    const variants = [];
    for (const v of s.variants) {
      const fit = resolveFit(v, byVariant, modelIds);
      if (!fit.models.length) {
        const why = (v.fit?.models || []).length ? `fit not resolvable to model ids (${v.fit.models.join(" | ")})` : "empty fit list";
        report.excludedVariants.push(`${s.id}/${v.id}: ${why}`);
        continue;
      }
      if (fit.unresolved.length) report.fitTextDropped.push(`${v.id}: kept ${fit.models.length} ids, dropped "${fit.unresolved.join(" | ")}"`);
      const { hp, torque } = gainsOf(v);
      const out = { id: v.id, brand: v.brand, label: v.label };
      if (v.short) out.short = v.short;
      Object.assign(out, { price: listPrice(v), buyUrl: verifiedUrl(v), hp, torque });
      variants.push(out);
      shipped.add(v.id);
      const f = { models: fit.models };
      if (Array.isArray(v.stages)) f.stages = v.stages;
      const notModels = (v.fit?.notModels || []).filter(m => modelIds.includes(m));
      if (notModels.length) f.notModels = notModels;
      VARIANT_FIT[v.id] = f;
    }
    if (!variants.length) { report.droppedSlots.push(`${s.id}: no shippable variant`); continue; }
    SLOTS.push({
      id: s.id, cat: s.cat, name: s.name, desc: s.desc ?? "",
      requires: s.requires || [], recommends: s.recommends || [], conflicts: s.conflicts || [],
      variants,
    });
  }

  // ── Platform-level data ───────────────────────────────────────────────────
  const drivetrains = P.drivetrains.map(d => ({ id: d.id, label: d.label }));
  const loss = {};
  for (const d of drivetrains) {
    const src = P.loss?.[d.id];
    if (src && typeof src === "object" && num(src.pct) !== null && num(src.fixedHp) !== null) {
      const e = { pct: src.pct, fixedHp: src.fixedHp, basis: typeof src.basis === "string" ? src.basis : "not stated" };
      const r = src.reference;
      if (r && typeof r.label === "string" && num(r.crank) !== null && num(r.whp) !== null) e.reference = { label: r.label, crank: r.crank, whp: r.whp };
      loss[d.id] = e;
    } else {
      loss[d.id] = {
        pct: ref.pct, fixedHp: ref.fixedHp, assumed: true,
        basis: `ASSUMPTION: the Audi 4.0T constants (${Math.round(ref.pct * 100)}% + ${ref.fixedHp} hp, ${ref.basis}) until this drivetrain is calibrated`,
      };
      report.lossAssumed.push(d.id);
    }
  }

  let turboClasses = null;
  if (P.turboClasses && typeof P.turboClasses === "object") {
    turboClasses = {};
    for (const [k, list] of Object.entries(P.turboClasses)) {
      if (!Array.isArray(list)) continue;
      turboClasses[k] = list.filter(v => shipped.has(v));
      list.filter(v => !shipped.has(v)).forEach(v => report.turboRefsDropped.push(`${k}: ${v}`));
    }
  }

  const setup = P.setup && typeof P.setup === "object" ? {
    years: P.setup.years || [],
    stages: (P.setup.stages || []).map(x => ({ id: x.id, label: x.label, slot: x.slot ?? null })),
    fuels: (P.setup.fuels || []).map(x => ({ id: x.id, label: x.label })),
  } : null;

  // ── Reference gains (only the shape the app reads: 4.0T tuneGains.js) ─────
  const TG = json.tuneGains || {};
  const ethanol = [];
  for (const e of TG.ethanol || []) {
    if (isPair(e.hp) && isPair(e.tq)) ethanol.push({ platform: e.platform, from: e.from, to: e.to, hp: e.hp, tq: e.tq, evidence: e.evidence ?? "" });
    else report.ethanolDropped.push(`${e.platform}: hp ${JSON.stringify(e.hp)}, tq ${JSON.stringify(e.tq)} (not a numeric [lo, hi] pair)`);
  }
  const TUNE_GAINS = {
    ethanol,
    otsVsCustomPeak: TG.otsVsCustomPeak && isPair(TG.otsVsCustomPeak.whp) ? { whp: TG.otsVsCustomPeak.whp, note: TG.otsVsCustomPeak.note ?? "" } : null,
    customValue: Array.isArray(TG.customValue) ? TG.customValue : null,
    rollingAnchor: TG.rollingAnchor && num(TG.rollingAnchor.fromS) !== null && num(TG.rollingAnchor.toS) !== null ? TG.rollingAnchor : null,
    disclaimer: typeof TG.disclaimer === "string" ? TG.disclaimer : null,
  };

  // ── Files ─────────────────────────────────────────────────────────────────
  const head = what => [
    `// GENERATED by scripts/import-platform-catalogs.mjs from scripts/platform-catalogs/${fileName}.`,
    `// Do not edit: change the JSON and run \`npm run import:catalogs\`. ${what}`,
    "",
  ].join("\n");
  const C = constName(id);
  const files = {};

  files["models.js"] = head("Stock anchors: null = not sourced, never 0.")
    + `export const MODELS = [\n${models.map(m => `  ${lit(m)},`).join("\n")}\n];\n`;

  files["catalog.js"] = head("No ratings; hp/torque are crank deltas per model ({} = no mapped figure).")
    + `export const SLOTS = [\n${SLOTS.map(s => {
      const { variants, ...rest } = s;
      const body = lit(rest).slice(0, -2);   // drop " }" to append variants
      return `  ${body},\n    variants: [\n${variants.map(v => `      ${lit(v)},`).join("\n")}\n    ] },`;
    }).join("\n")}\n];\n`;

  files["fit.js"] = head("Per-variant fitment: resolved model ids and the source's suggested stages.")
    + `export const VARIANT_FIT = {\n${Object.entries(VARIANT_FIT).map(([k, f]) => `  ${KEY.test(k) ? k : JSON.stringify(k)}: ${lit(f)},`).join("\n")}\n};\n`;

  files["tuneGains.js"] = head("Only entries in the shape the app reads; null = not sourced.")
    + `export const TUNE_GAINS = ${lit(TUNE_GAINS)};\n`;

  files["parts.js"] = head("The lazily loaded half of the platform (plan slice 10): never imported statically.")
    + `export { SLOTS } from "./catalog.js";\nexport { VARIANT_FIT } from "./fit.js";\nexport { TUNE_GAINS } from "./tuneGains.js";\n`;

  const entry = {
    id, slug: P.slug, status: "hidden",
    make: P.make, engine: P.engine, label: P.label, boardName: P.boardName, short: P.short,
    makes: P.makes, modelsLine: P.modelsLine, chassis: P.chassis ?? null,
    metric: { primary: P.metric?.primary ?? null, secondary: P.metric?.secondary ?? [] },
    drivetrains,
    ...(Array.isArray(P.transmissions) ? { transmissions: P.transmissions.map(t => ({ id: t.id, label: t.label })) } : {}),
    loss,
    filters: [],
    turboClasses,
  };
  const tail = {
    defaultModelId: null,
    setup,
    communityStats: null,
    legacyRows: false,
    board: null, trapTable: null, calibration: null, calibrationFallback: null,
  };
  const field = (k, v) => `  ${k}: ${lit(v)},`;
  files["index.js"] = head("Hidden: no board, no picker entry, no route.")
    + `import { MODELS } from "./models.js";\n\n`
    + `export const ${C} = {\n`
    + Object.entries(entry).map(([k, v]) => field(k, v)).join("\n") + "\n"
    + `  models: MODELS,\n`
    + Object.entries(tail).map(([k, v]) => field(k, v)).join("\n") + "\n"
    + `  // Catalog, fitment and reference gains load on demand (loadPlatform in ../index.js),\n`
    + `  // so the 4.0T bundle never carries them.\n`
    + `  loadParts: () => import("./parts.js"),\n`
    + `};\n`;

  report.counts = {
    models: models.length,
    slots: SLOTS.length,
    variants: SLOTS.reduce((n, s) => n + s.variants.length, 0),
    linked: SLOTS.reduce((n, s) => n + s.variants.filter(v => v.buyUrl).length, 0),
    sourceVariants: allVariants.length,
  };
  return { id, files, report };
}
