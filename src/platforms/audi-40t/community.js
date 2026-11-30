// Audi 4.0T community stats (the recommendation seed), from App.jsx (platform registry, L-12 slice 2).
// Moved verbatim; nothing in the data changed.

// ── BUILD PATH / MOD POPULARITY (recommendation-engine seed) ─────────────────
// Real usage data: of 63 users who have logged parts, `builds` = how many run each
// mod. Ordered top-to-bottom by the community's proven progression (intake → downpipe
// → flex fuel → tune → fueling support → turbo → supporting hardware), which also
// tracks popularity. `pick` = the popular specific product for that slot, referenced
// by the catalog's existing variant id. Extend / reweight as the lineup grows.
//
// LIVE-DATA SEAM: this is a static seed. To make "What's Next" sharpen over time,
// replace/merge `builds` with live aggregate counts from real builds (see recommendNext).
export const MOD_PATH_TOTAL = 63;   // denominator for social-proof %
export const MOD_PATH = [
  { slot:"cai",           builds:48, pick:"tgk_4in" },       // Cold Air / High-Flow Intake
  { slot:"downpipe",      builds:36, pick:"arm_dp" },        // High-Flow Downpipe
  { slot:"flex_fuel",     builds:28, pick:"cobb_flex" },     // Flex Fuel / Ethanol Kit
  { slot:"ecu_s2",        builds:24, pick:"apr_s2" },        // Stage 2 OTS Tune
  { slot:"ecu_custom",    builds:27, pick:"ds1_srm" },       // Custom ECU Tune
  { slot:"hpfp",          builds:26, pick:"autotech_hpfp" }, // HPFP internals
  { slot:"port_inj",      builds:14, pick:"srm_port" },      // Port Injection
  { slot:"turbo_upgrade", builds:31, pick:"ts1" },           // Turbo Upgrade
  { slot:"wastegate",     builds:18, pick:"tgk_wg" },        // Wastegate
  { slot:"manifolds",     builds:12, pick:"srm_mani" },      // Upgraded Manifolds
  { slot:"intercooler",   builds:14, pick:"srm_a2a" },       // Intercooler Upgrade
  // supporting / secondary mods, by popularity
  { slot:"catback",       builds:20, pick:"awe_cb" },        // Cat-Back Exhaust
  { slot:"tcu_tune",      builds:17, pick:"etspec_tcu" },    // TCU / ZF8 Tune
  { slot:"spark_plugs",   builds:16, pick:"brisk_er10s" },   // Spark Plugs
  { slot:"bov",           builds:13, pick:"tgk_bov" },       // BOV / Blow-Off Valve
  { slot:"dsg_tune",      builds:10, pick:"apr_dsg" },       // DSG / S-Tronic Tune
  { slot:"resx",          builds:9,  pick:"034_resx" },      // Resonator Delete + X-Pipe
  { slot:"ecu_s1",        builds:6,  pick:"apr_s1" },        // Stage 1 OTS Tune
];
