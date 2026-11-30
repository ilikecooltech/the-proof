// The Audi 4.0T board's seed rows and their source (platform registry, L-12).
// Moved verbatim from src/lib/boardData.js; nothing in the rows changed.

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
