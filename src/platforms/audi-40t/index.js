// ── PLATFORM: AUDI 4.0T (registry entry #1) ─────────────────────────────────
// Everything here is a fact about the 4.0T, moved out of App.jsx and src/lib
// with its value unchanged (plan §4.2, "the 4.0T becomes registry entry #1 with
// zero behaviour change"). src/platforms/registry.test.js pins every value
// to the constant it replaced.
//
// Field names follow plan §4.2 and Theo's multi-platform-design.md §2.1 / §5.1 /
// §6.4. Fields a later slice will need but nothing reads yet are marked so.

import calibration from "./timeModel.calibration.json" with { type: "json" };
import { SHEET_SOURCE, LEADERBOARD } from "./board.js";
import { MODELS } from "./models.js";
import { TRAP_TABLE } from "./trapTable.js";
import { BOARD_CLASSES, classifyRun } from "./classes.js";
import { SLOTS } from "./catalog.js";
import { VARIANT_FIT } from "./fit.js";
import { TUNE_GAINS } from "./tuneGains.js";
import { MOD_PATH, MOD_PATH_TOTAL } from "./community.js";

export const AUDI_40T = {
  // ── Identity (MP-1 → A: "{Make} {engine} board"; plan §4.3 slugs) ──────────
  id: "audi-40t",
  slug: "40t",                       // not routed yet: `/` still is the 4.0T (plan §4.3)
  status: "live",                    // live | beta | hidden
  make: "Audi",
  engine: "4.0T",                    // the word today's copy uses ("All 4.0T")
  label: "Audi 4.0T",
  boardName: "Audi 4.0T board",      // MP-1; not rendered until the switcher (MP-2)
  short: "AUDI 4.0T",                // header switcher text and the board heading
  makes: ["Audi"],
  modelsLine: "S6 · S7 · RS6 · RS7 · A8 · S8",   // picker line 2 and the About card
  chassis: "C7, D4",                 // About card (D-4); no years, they differ per model

  // ── What the board ranks (design §6) ─────────────────────────────────────
  metric: { primary: "60-130mph", secondary: [] },

  // ── Drivetrain and loss (design §6.4; was lib/units.js LOSS_PCT / LOSS_FIXED_HP)
  // One drivetrain on this board, so the drivetrain word is never shown.
  drivetrains: [{ id: "awd", label: "AWD" }],
  loss: {
    awd: { pct: 0.10, fixedHp: 30, basis: "Mustang-dyno basis",
           // The one independent crank/wheel pair (npm run calibrate prints it).
           reference: { label: "stock RS7", crank: 560, whp: 476 } },
  },

  // ── Board filters (design §5.1) ───────────────────────────────────────────
  // Class is the only dimension the 4.0T shows today. No drivetrain, trans,
  // chassis or fuel filter: nothing reads `filters` yet, and an empty list is
  // what keeps the 4.0T looking the same once something does.
  boardClasses: BOARD_CLASSES,       // was App.jsx LB_CLASSES
  classifyRun,                       // was App.jsx lbClassOf
  filters: [],

  // ── Turbo classes for stage inference (was REC_HYBRID_TURBOS / REC_BIG_SINGLE_TURBOS)
  // Catalog variant ids, a list of turbo models, never a location or a stage name.
  turboClasses: {
    hybrid:    ["ts1", "ts2plus", "pp_rs_plus"],
    bigSingle: ["xona_5357", "xona_5657", "xona_6564", "g40_1150", "g45_1500"],
  },

  // ── Models ────────────────────────────────────────────────────────────────
  models: MODELS,
  defaultModelId: "s7",
  // The models the board rows (and the community data) actually come from: the
  // 2.0T / 3.0T A6/A7 entries are listed but are not 4.0T cars.
  // Was App.jsx REC_4OT_MODELS and lib/timeModel.js FOUR_LITRE (same six ids).
  boardModels: ["s6", "s7", "a8", "s8", "rs6", "rs7"],
  // Board `car` tokens → model id, for the calibration fit (was lib/calibration.js).
  carTokens: { RS6: "rs6", RS7: "rs7", S6: "s6", S7: "s7", S8: "s8", A8: "a8" },
  // Non-RS blocks are normalised to the S6/S7 stock level once tuning parts are
  // fitted (was lib/catalog.js NON_RS_4OT / NORMALIZED_4OT_BASE). Tune and turbo
  // gains on a normalised block are read from the reference model's figures.
  normalisation: { models: ["s6", "s7", "a8", "s8"], baseHp: 450, refModel: "s6" },

  // ── Parts (slice 2) ─────────────────────────────────────────────────────────
  // Slot ids are a shared vocabulary across platforms; variant ids must be
  // globally unique (part_likes, builds.installed_map), and a test holds that.
  catalog: SLOTS,                    // was lib/catalog.js SLOTS
  // Saved builds whose {slot: variant} pair no longer exists, and where it
  // lives now. Applied when a build is read; the row rewrites itself on the
  // owner's next save (no Supabase write). R-MR1: the Milltek resonated
  // cat-back was listed in both cat-back slots under one id; it stays in
  // `catback` only.
  buildRemaps: [
    { slot: "catback_full", variant: "milltek_res", to: "catback" },
  ],
  variantFit: VARIANT_FIT,           // was App.jsx VARIANT_FIT
  tuneGains: TUNE_GAINS,             // was App.jsx TUNE_GAINS

  // ── Community stats (plan §4.2 communityStats; was App.jsx MOD_PATH) ──────
  // Real 4.0T usage data. A new platform has none, and hides "% run" until it does.
  communityStats: {
    total: MOD_PATH_TOTAL,           // "63 logged builds"
    modPath: MOD_PATH,
    yearShare: { year: 2016, label: "86% of members" },   // the setup year-pill note
  },

  // ── Vehicle setup options (was App.jsx SETUP_YEARS / SETUP_STAGES / SETUP_FUELS)
  setup: {
    // Full C7/D4 4.0T production span.
    years: [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019],
    stages: [
      { id: "stock",  label: "Stock",  hp: 0,   slot: null },
      { id: "s1",     label: "STG 1",  hp: 100, slot: "ecu_s1" },
      { id: "s2",     label: "STG 2",  hp: 118, slot: "ecu_s2" },
      { id: "custom", label: "Custom", hp: 170, slot: "ecu_custom" },
    ],
    fuels: [
      { id: "p91", label: "91/93", hp: 0 },
      { id: "e30", label: "E30",   hp: 36 },
      { id: "e85", label: "E85",   hp: 70 },
    ],
  },

  // ── Power scale, ceilings and goals (all CRANK hp, as the community quotes them)
  hpScaleTop: 1400,                  // "1400+ TOP END"
  ceilings: {
    daily:  { hp: 750,  label: "DAILY"     },
    hybrid: { hp: 850,  label: "BIG TURBO" },
    single: { hp: 1040, label: "BIG SINGLE"},
  },
  goalBands: [                       // was App.jsx REC_GOAL_BANDS
    { maxHp:550,      stage:"s1" },
    { maxHp:700,      stage:"s2" },
    { maxHp:900,      stage:"s3_hybrid" },
    { maxHp:Infinity, stage:"big_single" },
  ],
  goalPresets: [550, 700, 900, 1040], // was App.jsx GOAL_CHOICES

  // ── Board data source ─────────────────────────────────────────────────────
  // Rows come from the Supabase `leaderboard` table, falling back to the seed
  // rows compiled in here. The table has no platform column yet (plan §4.2).
  board: { table: "leaderboard", rows: LEADERBOARD, seed: SHEET_SOURCE },
  // D-1: a stored row with no `platform` value (everything written before the
  // column exists) is a 4.0T row. Exactly one platform may say so.
  legacyRows: true,

  // ── Time model and plausibility references ──────────────────────────────
  trapTable: TRAP_TABLE,
  calibration,                       // ./timeModel.calibration.json, this board's fit (npm run calibrate)
  // Compiled-in fallback if the JSON is unusable (spec edge case 5): the
  // committed values. A new platform states its own until its fit passes.
  calibrationFallback: { b: 1.012, sigma: 0.1, C: 1401.5 },
};
