// Audi 4.0T OTS-vs-custom reference gains, from App.jsx (platform registry, L-12 slice 2).
// Moved verbatim; nothing in the data changed.

// ── OTS vs CUSTOM TUNE — REFERENCE GAINS ─────────────────────────────────────
// Extensible reference library (same style as TRAP_TABLE) for the "OTS vs Custom"
// comparison. These are research-derived ESTIMATES from published dyno results —
// not guarantees. The headline lever is ETHANOL, not the OTS-vs-custom peak gap.
// Extend by adding platform rows / hardware entries as more dyno data is gathered.
export const TUNE_GAINS = {
  // Fuel is the biggest single lever: same map, swap 93 oct → E-blend.
  ethanol: [
    { platform:"C8 RS6 / RS7 (4.0T)", from:"93 oct", to:"E85 / E40", hp:[75,110], tq:[80,130],
      evidence:"034 743→817 HP; IE 690→800 HP / 862 ft-lb on E40 (dyno-verified)." },
    { platform:"C7 S6 / S7 (4.0T)",   from:"93 oct", to:"E85 / E40", hp:[50,70],  tq:[114,114],
      evidence:"~+50–70 HP and ~+114 ft-lb from the ethanol swap." },
  ],
  // Peak-power gap between a strong OTS flex map and a custom map on STOCK turbos.
  otsVsCustomPeak: { whp:[0,25],
    note:"Small today — major OTS flex maps are strong. Custom's real value is elsewhere." },
  // Where custom actually pulls ahead: matching hardware an OTS file can't account for.
  customValue: [
    { factor:"Catted downpipes", whp:[23,35], note:"Gains a generic OTS file cannot see or claim." },
    { factor:"Knock margin",     whp:null,    note:"Calibrated to your fuel, IATs, and octane — safer at the edge." },
    { factor:"Fuel-specific cal",whp:null,    note:"Dialed for your exact blend rather than a conservative catch-all." },
  ],
  // Rolling-metric anchor — the number to feature prominently.
  rollingAnchor: { label:"APR S6 / S7 · 60–130 mph", fromS:11.32, toS:9.93, deltaS:-1.4 },
  // Crank↔wheel is stated ONCE, in lib/units.js — this module used to carry a
  // second, different assumption (a 15–18% range) alongside calcWhp's 15%.
  disclaimer:"Reference figures are estimates from published dyno results, not guarantees. Actual gains vary with hardware, fuel blend, DA, and tuner.",
};
