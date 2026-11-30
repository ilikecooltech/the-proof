// ── BOARD DATA ───────────────────────────────────────────────────────────────
// The board, the model table and the 60–130-vs-trap reference curve, as plain
// data with no React and no Vite in sight, so the calibration script and the
// unit tests can import exactly what the app ships (node scripts/…, node --test).
// Moved verbatim out of App.jsx; nothing in here changed when it moved.

// ── REAL LEADERBOARD DATA (from Audi 4.0T Drag Racing Leaderboard) ────────
// Last synced: 10 Aug 2026 · source: "Audi 4.0T Drag Racing Leaderboard.xlsx"
// (docs.google.com/spreadsheets/d/1TDiEgneJfZaGbl3e6lSyOnUFGZA8ljMi)
//
// THE SHEET'S SHAPE, AND HOW IT LANDS HERE
// Three tabs — Fastest Overall, Fastest Stock Turbo (High Comp), Fastest Stock
// Turbo (Low Comp) — and each tab carries TWO boards: a 1/4-mile board and a
// 60–130 board. They are different runs by the same people, on different days,
// at different DAs. One row per driver here, built as:
//   t60130 · da   ← the 60–130 board (this app's primary metric)
//   et · mph      ← that driver's 1/4-mile row, where they have one
//   spec fields   ← the board that supplied t60130, so the spec matches the time
// A driver who appears on only one of the two boards keeps the other half null.
// `board` records which tab the row came from; the class filter is still derived
// from `turbo` (lbClassOf), never from a stored label.
//
// `rank` is the sheet's placement, kept only for the Builds cross-link and the
// Trap Chart tooltip. The leaderboard itself derives rank by ascending sort over
// verified times (09-data-integrity) and never reads this column. It is stored
// in agreement with the times so the two can never be seen to disagree; rows
// with no 60–130 time carry rank:null rather than a placeholder number.
// Where the sheet rows come from (D4-A: attribute the sheet on the board).
// View-only public Google Sheet; checked 2026-11-29 (bizdev/outreach).
export const SHEET_SOURCE = {
  name: "Audi 4.0T Drag Racing Leaderboard",
  url: "https://docs.google.com/spreadsheets/d/1TDiEgneJfZaGbl3e6lSyOnUFGZA8ljMi",
};

export const LEADERBOARD = [
  // ── Fastest Overall 4.0T ──────────────────────────────────────────────────
  { rank:1,  driver:"Level Performance",  car:"C7.5 RS6",   tuner:"Level Performance",    t60130:4.03, et:"9.168",mph:156.60, turbo:"G30-990a",  fuel:"VP Race",   trans:"ZF8HP90",  manifolds:"Billet",  supFuel:"Port/Meth", ic:"W2A",       dp:"Catless", da:"-90ft",   board:"overall" },
  { rank:2,  driver:"Miguel Romero",      car:"B8.5 S5",    tuner:"Unknown / ET Spec",    t60130:4.10, et:"9.26", mph:153.57, turbo:"XR5756",     fuel:"E75",       trans:"Built",    manifolds:"SRM",     supFuel:"Port/NOS",  ic:"SRM",       dp:"Catless", da:"7932ft",  board:"overall" },
  { rank:3,  driver:"FE Performance",     car:"D4 S8",      tuner:"C4 / Slavov",          t60130:4.33, et:"9.22", mph:153.33, turbo:"G42",        fuel:"Pump E85",  trans:"Built",    manifolds:"Unknown", supFuel:"Port",      ic:"SRM",       dp:"Catless", da:"-141ft",  board:"overall" },
  { rank:4,  driver:"Chris Clayton",      car:"C7 RS7",     tuner:"C4 / ET Spec",         t60130:4.49, et:null,   mph:null,   turbo:"Xona 6564",  fuel:"E65",       trans:"Stock",    manifolds:"SRM",     supFuel:"Port",      ic:"SRM",       dp:"Catless", da:"-65ft",   board:"overall" },
  { rank:5,  driver:"Skip Hickey",        car:"D4.5 S8",    tuner:"Load Logic / ET Spec", t60130:4.71, et:"9.66", mph:140.57, turbo:"71mm",       fuel:"E45",       trans:"Stock",    manifolds:"Klassen", supFuel:"Meth",      ic:"Unknown",   dp:"Catless", da:"192ft",   board:"overall" },
  { rank:6,  driver:"Adam Emm",           car:"D4 A8L",     tuner:"C4 / ET Spec",         t60130:4.80, et:null,   mph:null,   turbo:"G45-1500",   fuel:"Pump E85",  trans:"Stock",    manifolds:"Unknown", supFuel:"Port",      ic:"Unknown",   dp:"Catless", da:"1990ft",  board:"overall" },
  { rank:7,  driver:"Daniel Trombley",    car:"C7.5 RS7P",  tuner:"C4 / Slavov",          t60130:4.91, et:null,   mph:null,   turbo:"XR5756",     fuel:"Pump E85",  trans:"Stock",    manifolds:"SRM",     supFuel:"Port",      ic:"SRM",       dp:"Catless", da:"-514ft",  board:"overall" },
  { rank:8,  driver:"Neil Otis",          car:"D4.5 A8L",   tuner:"Self Tuned",           t60130:4.96, et:"9.73", mph:145.34, turbo:"XRC5357S",   fuel:"E78",       trans:"Stock",    manifolds:"FRA",     supFuel:"Port",      ic:"Sean East", dp:"Catless", da:"-95ft",   board:"overall" },
  { rank:9,  driver:"Matt Jones",         car:"C7.5 RS7",   tuner:"C4",                   t60130:4.97, et:null,   mph:null,   turbo:"XR5756",     fuel:"E77",       trans:"Stock",    manifolds:"SRM",     supFuel:"Port",      ic:"SRM",       dp:"Catless", da:"567ft",   board:"overall" },
  { rank:10, driver:"Marcus J. Maroney",  car:"C7.5 RS7",   tuner:"Kyle / Unknown",       t60130:5.04, et:"9.67", mph:143.90, turbo:"TS1",        fuel:"E38",       trans:"Stock",    manifolds:"SRM",     supFuel:"Meth",      ic:"SRM",       dp:"Catless", da:"-2539ft", board:"overall" },

  // ── Fastest Stock Turbo 4.0T (Low Comp) ───────────────────────────────────
  { rank:11, driver:"Nisse Jarnet",       car:"B8 S5",      tuner:"DS1 Stg 2 / Self",     t60130:6.38, et:"10.16",mph:137.45, turbo:"Stock",      fuel:"E30",       trans:"Stock",    manifolds:"Stock",   supFuel:"DI",        ic:"W2A",       dp:"Catless", da:"-829ft",  board:"stock-low" },

  // ── Fastest Stock Turbo 4.0T (High Comp) ──────────────────────────────────
  { rank:12, driver:"Michael Calin",      car:"D4.5 A8",    tuner:"DS1 Stg 4X / Leistune",t60130:8.02, et:null,   mph:null,   turbo:"Stock",      fuel:"Pump E85",  trans:"Stock",    manifolds:"Stock",   supFuel:"DI",        ic:"Stock",     dp:"Stock",   da:"-473ft",  board:"stock-high" },
  { rank:13, driver:"Fdot",               car:"D4 A8",      tuner:"DS1 Stg 2 / Jackal",   t60130:8.22, et:"10.81",mph:126.45, turbo:"Stock",      fuel:"E25",       trans:"Stock",    manifolds:"Stock",   supFuel:"DI",        ic:"Stock",     dp:"Stock",   da:"579ft",   board:"stock-high" },

  // ── 1/4-MILE ONLY ─────────────────────────────────────────────────────────
  // On the sheet's quarter-mile board but not its 60–130 board. They have made
  // no 60–130 claim, so they carry no time, no rank, and are neither ranked nor
  // held — rankBoard() keeps them as their own bucket and the board says so.
  { rank:null, driver:"Rohin Menon",       car:"C7 RS7",    tuner:"C4 / ET Spec",         t60130:null, et:"9.54", mph:147.52, turbo:"G40-1150",   fuel:"Pump E85",  trans:"Built",    manifolds:"Unknown", supFuel:"Port",      ic:"Sean East", dp:"Catless", da:"1683ft",  board:"overall" },
  { rank:null, driver:"Sreeram Kasaraneni",car:"C7.5 RS7",  tuner:"C4 / Slavov",          t60130:null, et:"9.67", mph:146.52, turbo:"XR5757S",    fuel:"E76",       trans:"Stock",    manifolds:"SRM",     supFuel:"Port",      ic:"SRM",       dp:"Catless", da:"1158ft",  board:"overall" },
  { rank:null, driver:"Andres Cao",        car:"B8.5 A5",   tuner:"Slavov",               t60130:null, et:"9.76", mph:142.38, turbo:"FE Stg 2",   fuel:"Pump E85",  trans:"Stock",    manifolds:"Unknown", supFuel:"Port",      ic:"W2A",       dp:"Catless", da:"1218ft",  board:"overall" },
  { rank:null, driver:"David Arendt",      car:"C7.5 RS7",  tuner:"Kyle",                 t60130:null, et:"9.86", mph:142.52, turbo:"CTS Stg 1",  fuel:"E40",       trans:"Stock",    manifolds:"Stock",   supFuel:"Meth",      ic:"W2A",       dp:"Catless", da:"-37ft",   board:"overall" },
];

// ── MODELS ─────────────────────────────────────────────────────────────────
// t60130 is the stock 60–130 anchor of the time model (lib/timeModel.js). The
// 4.0T anchors are on the OWNER-DRAGY basis, like the board (P1-11 ruling S1):
// a rolling GPS 60–130, about 0.94 s quicker than a magazine 0–130 minus 0–60
// split. RS6, S7, S8 and A8 are low-confidence derivations; a stock Dragy run
// from a beta driver replaces them (D14 item 4). ETs and hp are unchanged.
export const MODELS = [
  { id:"a6_20t", label:"A6 2.0T", engine:"2.0T TFSI",    hp:252, torque:273, t060:6.1, t60130:null, et:15.1 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a6_30t", label:"A6 3.0T", engine:"3.0T TFSI SC", hp:310, torque:325, t060:5.5, t60130:null, et:13.8 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a7_20t", label:"A7 2.0T", engine:"2.0T TFSI",    hp:252, torque:273, t060:6.2, t60130:null, et:15.2 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a7_30t", label:"A7 3.0T", engine:"3.0T TFSI SC", hp:310, torque:325, t060:5.6, t60130:null, et:13.9 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"s6",     label:"S6",      engine:"4.0T TFSI",    hp:450, torque:516, t060:4.4, t60130:11.5, et:12.6 },   // S6: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low–medium: 2 magazine splits, no Dragy)
  { id:"s7",     label:"S7",      engine:"4.0T TFSI",    hp:450, torque:516, t060:4.5, t60130:11.5, et:12.7 },   // S7: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: assumed = S6, no sourced 60-130)
  { id:"rs6",    label:"RS6",     engine:"4.0T TFSI",    hp:560, torque:516, t060:3.9, t60130:8.7,  et:11.8 },   // RS6: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: assumed = RS7, no US test)
  { id:"rs7",    label:"RS7",     engine:"4.0T TFSI",    hp:560, torque:516, t060:3.9, t60130:8.7,  et:11.9 },   // RS7: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (medium: owner Dragy 8.72; C&D 9.7 − 0.94)
  { id:"a8",     label:"A8 4.0T", engine:"4.0T TFSI",    hp:420, torque:479, t060:4.9, t60130:12.4, et:13.0 },   // A8: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: derived from S6-420 by trap)
  { id:"s8",     label:"S8",      engine:"4.0T TFSI",    hp:520, torque:479, t060:3.9, t60130:10.5, et:12.2 },   // S8: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low–medium: derived from S8 Plus owner Dragy 9.5)
];

// ── TRAP SPEED REFERENCE LIBRARY ─────────────────────────────────────────────
// Maps a 60–130 mph roll time (seconds) → expected 1/4-mile trap speed (mph).
// Baseline reference curve sourced from the Dragy Talk 60-130-vs-trap-speed chart.
//
// This is intentionally a standalone, extensible data library — the product's
// reference "spine." As real runs accumulate (LEADERBOARD + user-logged runs), the
// Trap Chart overlays actual data points on top of this curve so the baseline can be
// tuned against reality over time. Extending it:
//   • Widen coverage      → add { t60130, trap } rows (keep it ordered slowest→fastest).
//   • Per-vehicle tables  → add sibling tables in the same shape and select by model.
//   • Blend with data     → weight trapForTime() toward observed points as they grow.
// Ordered slowest → fastest (descending t60130). Steps are non-uniform by design.
export const TRAP_TABLE = [
  { t60130:12.0, trap:109   }, { t60130:11.9, trap:109.5 }, { t60130:11.8, trap:110   }, { t60130:11.7, trap:110.5 }, { t60130:11.6, trap:111   },
  { t60130:11.5, trap:111.5 }, { t60130:11.4, trap:112   }, { t60130:11.3, trap:112.5 }, { t60130:11.2, trap:113   }, { t60130:11.1, trap:113.5 },
  { t60130:11.0, trap:114   }, { t60130:10.9, trap:114.5 }, { t60130:10.8, trap:115   }, { t60130:10.7, trap:115.5 }, { t60130:10.6, trap:116   },
  { t60130:10.5, trap:116.5 }, { t60130:10.4, trap:117   }, { t60130:10.3, trap:117.5 }, { t60130:10.2, trap:118   }, { t60130:10.1, trap:118.5 },
  { t60130:10.0, trap:119   }, { t60130:9.9,  trap:119.5 }, { t60130:9.8,  trap:120   }, { t60130:9.7,  trap:120.5 }, { t60130:9.6,  trap:121   },
  { t60130:9.5,  trap:121.5 }, { t60130:9.4,  trap:122   }, { t60130:9.3,  trap:122.5 }, { t60130:9.2,  trap:123   }, { t60130:9.1,  trap:123.5 },
  { t60130:9.0,  trap:124   }, { t60130:8.9,  trap:124.5 }, { t60130:8.8,  trap:125   }, { t60130:8.7,  trap:125.5 }, { t60130:8.6,  trap:126   },
  { t60130:8.5,  trap:126.5 }, { t60130:8.4,  trap:127   }, { t60130:8.3,  trap:127.5 }, { t60130:8.2,  trap:128   }, { t60130:8.1,  trap:128.5 },
  { t60130:8.0,  trap:129   }, { t60130:7.9,  trap:129.5 }, { t60130:7.8,  trap:130   }, { t60130:7.7,  trap:130.5 }, { t60130:7.6,  trap:131   },
  { t60130:7.5,  trap:131.5 }, { t60130:7.4,  trap:132   }, { t60130:7.3,  trap:132.5 }, { t60130:7.2,  trap:133   }, { t60130:7.1,  trap:133.5 },
  { t60130:7.0,  trap:134   }, { t60130:6.9,  trap:134.5 }, { t60130:6.8,  trap:135   }, { t60130:6.7,  trap:135.5 }, { t60130:6.6,  trap:136   },
  { t60130:6.5,  trap:136.5 }, { t60130:6.4,  trap:137   }, { t60130:6.3,  trap:137.5 }, { t60130:6.2,  trap:138   }, { t60130:6.1,  trap:138.5 },
  { t60130:6.0,  trap:139   }, { t60130:5.9,  trap:140   }, { t60130:5.8,  trap:142   }, { t60130:5.7,  trap:143   }, { t60130:5.6,  trap:144   },
  { t60130:5.5,  trap:145   }, { t60130:5.4,  trap:146   }, { t60130:5.3,  trap:147   }, { t60130:5.2,  trap:148   }, { t60130:5.1,  trap:148.5 },
  { t60130:5.0,  trap:149   }, { t60130:4.9,  trap:149.5 }, { t60130:4.8,  trap:150   }, { t60130:4.7,  trap:151   }, { t60130:4.6,  trap:152   },
  { t60130:4.5,  trap:153   }, { t60130:4.4,  trap:154.25}, { t60130:4.3,  trap:155.5 }, { t60130:4.2,  trap:156   }, { t60130:4.1,  trap:157.5 },
  { t60130:4.0,  trap:159   }, { t60130:3.9,  trap:160.5 }, { t60130:3.8,  trap:161.75}, { t60130:3.7,  trap:163   }, { t60130:3.6,  trap:164.25},
  { t60130:3.5,  trap:165.5 }, { t60130:3.4,  trap:166.75}, { t60130:3.3,  trap:168   }, { t60130:3.2,  trap:169.25}, { t60130:3.1,  trap:170.5 },
  { t60130:3.0,  trap:171.75}, { t60130:2.9,  trap:173   }, { t60130:2.8,  trap:174.5 }, { t60130:2.7,  trap:176   }, { t60130:2.6,  trap:177.5 },
  { t60130:2.5,  trap:180   }, { t60130:2.4,  trap:182   }, { t60130:2.3,  trap:184   }, { t60130:2.2,  trap:186   }, { t60130:2.1,  trap:188   },
  { t60130:2.0,  trap:190   },
];

// Estimate 1/4-mile trap speed for ANY 60–130 time — including values that fall
// between table rows — via linear interpolation. Clamps to the table's covered
// range at both ends. Returns null for non-numeric input. This is the seam where
// the reference model can later be blended with observed data.
export function trapForTime(t60130) {
  const t = Number(t60130);
  if (!Number.isFinite(t)) return null;
  const rows = TRAP_TABLE;                  // descending t60130: rows[0] slowest, last fastest
  const slowest = rows[0];
  const fastest = rows[rows.length - 1];
  if (t >= slowest.t60130) return slowest.trap;   // clamp slow end
  if (t <= fastest.t60130) return fastest.trap;   // clamp fast end
  for (let i = 0; i < rows.length - 1; i++) {
    const hi = rows[i];        // larger time
    const lo = rows[i + 1];    // smaller time
    if (t <= hi.t60130 && t >= lo.t60130) {
      const span = hi.t60130 - lo.t60130;
      if (span === 0) return hi.trap;
      const frac = (hi.t60130 - t) / span;          // 0 at hi → 1 at lo
      return +(hi.trap + frac * (lo.trap - hi.trap)).toFixed(2);
    }
  }
  return null;
}

// The inverse: given a MEASURED trap speed, what 60–130 does the reference
// curve imply? This is the independent check the plausibility band runs on —
// both halves are measured quantities, neither is the power model's opinion.
// Same table, same interpolation, read the other way.
export function timeForTrap(trap) {
  const v = Number(trap);
  if (!Number.isFinite(v)) return null;
  const rows = TRAP_TABLE;                  // descending t60130 → ASCENDING trap
  if (v <= rows[0].trap) return rows[0].t60130;                      // clamp slow end
  const last = rows[rows.length - 1];
  if (v >= last.trap) return last.t60130;                            // clamp fast end
  for (let i = 0; i < rows.length - 1; i++) {
    const lo = rows[i], hi = rows[i + 1];   // lo.trap < hi.trap
    if (v >= lo.trap && v <= hi.trap) {
      const span = hi.trap - lo.trap;
      if (span === 0) return lo.t60130;
      const frac = (v - lo.trap) / span;
      return +(lo.t60130 + frac * (hi.t60130 - lo.t60130)).toFixed(3);
    }
  }
  return null;
}
