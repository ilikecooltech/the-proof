// ── FIXTURE PLATFORM (tests only, never in the registry) ────────────────────
// A made-up second board shaped like a mixed-drivetrain platform (the S58
// case): two drivetrains with their own loss entries, its own trap curve,
// calibration, catalog and car tokens. Every name and number here is fake and
// carries no 4.0T text, so a test can prove the libs use only what they are
// given (L-13) and run Priya's A1–A10 (plan §2.3) before real S58 rows exist.
// Sofia: re-run src/platforms/platforms.test.js against real rows by swapping
// `rows` for an S58 export.

// A straight-line curve, unlike the 4.0T's: t = 12 − (trap − 100) / 8.
// Descending t60130, like every trap table.
const TRAP_TABLE = [];
for (let t = 12; t >= 3 - 1e-9; t = +(t - 0.25).toFixed(2)) TRAP_TABLE.push({ t60130: t, trap: +(100 + 8 * (12 - t)).toFixed(2) });

export const TEST_V8X = {
  id: "test-v8x",
  slug: "v8x",
  status: "beta",
  make: "Testmake",
  engine: "V8X",
  label: "Testmake V8X",
  boardName: "Testmake V8X board",
  short: "TESTMAKE V8X",
  makes: ["Testmake"],
  modelsLine: "Alpha · Alpha X · Bravo",
  chassis: null,
  metric: { primary: "60-130mph", secondary: [] },

  drivetrains: [{ id: "rwd", label: "RWD" }, { id: "xdrive", label: "xDrive" }],
  loss: {
    rwd:    { pct: 0.12, fixedHp: 20, basis: "fixture basis" },
    xdrive: { pct: 0.15, fixedHp: 25, basis: "fixture basis" },
  },

  boardClasses: [{ id: "all", label: "All" }, { id: "stock", label: "Stock turbos" }, { id: "big", label: "Big turbos" }],
  classifyRun: run => (/big/i.test(String(run.turbo || "")) ? "big" : "stock"),
  filters: ["drivetrain", "chassis"],
  turboClasses: { hybrid: [], bigSingle: [] },

  // `bravo` has no drivetrain: on a mixed board that is "unknown" (A7).
  models: [
    { id: "alpha_rwd", label: "Alpha",   drivetrain: "rwd",    hp: 500, torque: 450, t060: 4.0, t60130: 9.0, et: 12.0 },
    { id: "alpha_x",   label: "Alpha X", drivetrain: "xdrive", hp: 500, torque: 450, t060: 3.6, t60130: 8.6, et: 11.6 },
    { id: "bravo",     label: "Bravo",                         hp: 400, torque: 380, t060: 4.5, t60130: null, et: 13.0 },
  ],
  defaultModelId: "alpha_rwd",
  boardModels: ["alpha_rwd", "alpha_x"],
  carTokens: { ALPHA: "alpha_rwd", ALPHAX: "alpha_x", BRAVO: "bravo" },
  // no `normalisation`: this block never normalises

  setup: { years: [2030], stages: [{ id: "stock", label: "Stock", hp: 0, slot: null }], fuels: [{ id: "pump", label: "Pump", hp: 0 }] },
  hpScaleTop: 1200,
  ceilings: { daily: { hp: 650, label: "DAILY" }, hybrid: { hp: 800, label: "BIG TURBO" }, single: { hp: 1000, label: "BIG SINGLE" } },
  goalBands: [{ maxHp: Infinity, stage: "s1" }],
  goalPresets: [600],

  catalog: [
    { id: "ecu_s1", name: "Stage 1 tune", cat: "Engine", variants: [
      { id: "v8x_tune_one", brand: "FixtureCo", label: "Tune One", price: 500, rating: 4,
        hp: { alpha_rwd: 60, alpha_x: 60, bravo: 40 }, torque: { alpha_rwd: 70, alpha_x: 70, bravo: 45 } },
    ] },
    { id: "downpipe", name: "Downpipe", cat: "Exhaust", variants: [
      { id: "v8x_pipe", brand: "FixtureCo", label: "Pipe", price: 900, rating: 4,
        hp: { alpha_rwd: 25, alpha_x: 25 }, torque: { alpha_rwd: 30, alpha_x: 30 } },
    ] },
  ],
  variantFit: {},
  tuneGains: null,
  communityStats: null,

  board: { table: "leaderboard", rows: [], seed: null },
  // no `legacyRows`: a row without a platform is never this board's
  trapTable: TRAP_TABLE,
  calibration: { b: 0.95, sigma: 0.12, C: 1350 },
  calibrationFallback: { b: 1.0, sigma: 0.15, C: 1400 },
};

/** A board row on the fixture: `delta` = seconds off the fixture curve at `trap`. */
export function fixtureRow(driver, car, trap, delta, extra = {}) {
  const curveT = 12 - (trap - 100) / 8;
  return { platform: "test-v8x", driver, car, mph: trap, t60130: +(curveT + delta).toFixed(2), ...extra };
}
