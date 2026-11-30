// Audi 4.0T per-product fitment for the recommendation engine, from App.jsx (platform registry, L-12 slice 2).
// Moved verbatim; nothing in the data changed.

// ── VARIANT FIT CONFIG ──────────────────────────────────────────────────────
// Per-product fitment, transcribed from that product's own catalog notes/cons.
// Extend by adding a variant id — anything absent is simply neutral on fit and is
// ranked on popularity + this model's power delta. Keys:
//   stages          build stages the product is correct for
//   models          allow-list of model ids (fitment)
//   notModels       deny-list of model ids (fitment)
//   needsVariant    variant ids that must already be in the build (+ needsWhy)
//   needsSlot       slot ids that must be filled first, on safety grounds (+ needsWhy)
//   orphanedBy      end-states that make this product throwaway money
//   leaderboard     number of NUMBERED leaderboard placements the catalog cites
//   caveat          catalog-stated condition that makes it a poor default pick
//   why             the one-line product fact behind the recommendation
export const VARIANT_FIT = {
  // ── SPARK PLUGS — heat range must track tune stage. Too cold for the build
  // fouls; too hot risks pre-ignition. Straight out of the catalog notes.
  ngk_stock:     { stages:["stock","s1"], why:"OEM heat range 8 at 0.028\" — the correct plug for stock and Stage 1." },
  brisk_er12s:   { stages:["stock","s1"], why:"One step colder than OEM — 034's OEM+ pick for a Stage 1 daily driver." },
  ngk_s1_s2:     { stages:["s1","s2"],    why:"Same OEM plug regapped to 0.026\" — the community standard for Stage 1–2." },
  ngk_s2_tight:  { stages:["s2"],         why:"0.024\" gap holds spark at Stage 2 cylinder pressure on E30–E50." },
  brisk_er10s:   { stages:["s2","s3_hybrid"], why:"1–2 steps colder with a non-projected tip — the Stage 2–3 standard through 700+ HP." },
  ngk_s3_hybrid: { stages:["s3_hybrid"], orphanedBy:["big_single"],
                   why:"Heat range 9 at 0.022\" — stops pre-ignition at 600–750 whp on E50–E75 hybrid turbos." },
  denso_race:    { stages:["big_single"], why:"Coldest production plug — for 750–1000+ whp singles on E65+. Poor cold start; not a street plug." },

  // ── TURBOS — hybrid (stock frame) vs single-turbo conversion.
  ts1:        { stages:["s2","s3_hybrid"], orphanedBy:["big_single"], leaderboard:1,
                why:"Hybrid on the stock frame — OEM housings retained, the easiest step up from Stage 2." },
  ts2plus:    { stages:["s3_hybrid"], orphanedBy:["big_single"], leaderboard:1,
                why:"More aggressive hybrid than the TS1 — better top end, still stock location." },
  pp_rs_plus: { stages:["s2","s3_hybrid"], orphanedBy:["big_single"],
                caveat:"No published dyno data yet.",
                why:"Drop-in billet pair rated to 750 hp — the value hybrid route, no housing mods." },
  xona_5357:  { stages:["big_single"], leaderboard:1, why:"Compact single — fastest spool of the singles, the street/strip balance." },
  // leaderboard = board rows whose turbo is this variant's boardTurbo
  // ("XR5756": Romero, Trombley, Jones). "XR5757S" (Kasaraneni, 1/4 only) is a
  // different part and is not counted. Copy never states a rank (BUG-022).
  xona_5657:  { stages:["big_single"], leaderboard:3, why:"On 3 board cars · quickest ran 4.10s. Needs E60+ and a custom map." },
  xona_6564:  { stages:["big_single"], leaderboard:1, caveat:"A built engine is recommended for full power.",
                why:"Highest ceiling on the list — leaderboard #2 at 4.49s." },
  g40_1150:   { stages:["big_single"], leaderboard:2, why:"Broad-powerband Garrett single, proven on two leaderboard cars." },
  g45_1500:   { stages:["big_single"], leaderboard:1, why:"Larger Garrett single — more top end than the G40, more lag with it." },

  // ── TUNE — stage has to match the hardware and the fuel it's calibrated for.
  apr_s1:  { stages:["stock","s1"], orphanedBy:["big_single"], why:"Benchmark Stage 1 OTS file with the deepest 4.0T logging base." },
  cobb_s1: { stages:["stock","s1"], orphanedBy:["big_single"], why:"Handheld flash/revert — the choice if you need to go back to stock for dealer visits." },
  srm_s1:  { stages:["stock","s1"], orphanedBy:["big_single"], why:"Mail-in Softronic service — smoothest delivery, lowest Stage 1 price." },
  uni_s1:  { stages:["stock","s1"], orphanedBy:["big_single"], why:"Strong torque curve with E30-capable maps out of the box." },
  apr_s2:  { stages:["s2"], orphanedBy:["big_single"], why:"The benchmark Stage 2 file — most published dyno data on the platform." },
  srm_s2:  { stages:["s2"], orphanedBy:["big_single"], why:"Most affordable Stage 2, and it shows up on higher-stage leaderboard builds." },
  uni_s2:  { stages:["s2"], orphanedBy:["big_single"], why:"Strong mid-range with an E30 map included." },
  ds1_srm: { stages:["s3_hybrid","big_single"], why:"ECU + TCU tuned together — the platform behind the SRM850 / SRM1000 kits." },
  loadlogic:{ stages:["big_single"], leaderboard:2, why:"Tuner on leaderboard #1 and #3 — big-single maps pushed safely at the limit." },
  c4_tuning:{ stages:["big_single"], leaderboard:4, why:"On four leaderboard builds — big single turbo maps on E-fuel are the specialty." },
  etspec:  { stages:["s3_hybrid","big_single"], why:"Remote-friendly and frequently the co-tuner on leaderboard cars." },
  selftuned:{ stages:["s3_hybrid","big_single"], leaderboard:1, caveat:"Highest-risk path — a mistuned map on this engine is expensive.",
             why:"Proven possible — leaderboard #5 runs a self-tune." },

  // ── FUELING — ethanol capability and flow have to line up with the power target.
  autotech_hpfp:{ why:"The benchmark DLC-coated HPFP kit — what most serious 4.0T tuners specify. Both pumps included." },
  "034_hpfp":   { why:"50% flow increase, DLC coated, drop-in to the factory housings." },
  ie_hpfp:      { why:"Constant-diameter piston, dyno-tested per pump, 2 complete kits included." },
  loba_hpfp:    { why:"Highest flow rate of the four — the European flex-fuel favourite." },
  cobb_flex:    { needsVariant:["cobb_s1"], needsWhy:"the COBB flex kit reads through the Accessport, so it needs a COBB tune",
                  stages:["s1","s2"], why:"Sensor + Accessport integration with real-time blend detection." },
  walbro_flex:  { stages:["s2","s3_hybrid","big_single"], why:"Full injector upgrade — the headroom for E75+ and pure E85. Custom tune mandatory." },
  srm_port:     { stages:["s3_hybrid","big_single"], why:"On 7 of the top 10 60–130 builds — port injection is what uncorks the OEM DI limit." },
  gen_port:     { stages:["s3_hybrid","big_single"], why:"Shop-built port injection — works with any manifold, more integration time." },
  meth_kit:     { stages:["s2","s3_hybrid"], orphanedBy:["big_single"],
                  why:"Charge cooling at a fraction of port-injection cost — the Stage 2/hybrid stopgap." },
  stock_lines:  { stages:["stock","s1","s2"], why:"Factory lines are fine to roughly 650 crank HP — no reason to spend here yet." },
  "6an":        { stages:["s2"], orphanedBy:["big_single"], why:"~9.5mm ID — removes the OEM rubber restriction for 650–750 HP builds." },
  "8an":        { stages:["s3_hybrid"], why:"~11mm ID for 750–900 HP — the popular pairing with an HPFP upgrade and port injection." },
  "10an":       { stages:["big_single"], why:"~14mm ID, standard on the SRM850/1000 kits — required past 900 HP." },

  // ── AIRFLOW / SUPPORTING HARDWARE
  tgk_4in:  { why:"4.0T-specific single 4\" merged inlet feeding both turbos — loudest induction on the platform." },
  tgk_5in:  { needsVariant:["tgk_4in"], needsWhy:"the 5\" kit is a conversion of the TGK 4\" intake, not a standalone",
              stages:["s3_hybrid","big_single"], why:"2,000+ CFM — the airflow to feed a 1000+ HP build." },
  srm_intake:{ notModels:["a8","s8"], stages:["s3_hybrid","big_single"],
              why:"Full 2.5\" runner to the turbo inlet — frees 3–4 PSI at the top end. Core of the SRM850/1000 kits." },
  srm_s8_intake:{ models:["a8","s8"], stages:["s3_hybrid","big_single"],
              why:"The D4-specific dual 3\" version — the C7 Luftwaffe does not fit this chassis. Needs an A2A intercooler." },
  ie_cai:   { stages:["stock","s1","s2"], why:"Full carbon housing — the best IAT reduction of the bolt-on intakes." },
  ecs_cai:  { stages:["stock","s1"], why:"Best-value direct-fit kit for a Stage 1 build on a budget." },
  awe_cai:  { stages:["s1","s2"], why:"No-MAF design — the Stage 2 favourite, no MAF scaling to worry about." },
  arm_dp:   { why:"Verified 37whp / 42wtq, same-side routing, and explicitly compatible with every turbo upgrade." },
  ie_dp:    { stages:["s2"], why:"Cast set that deletes the OEM crossover — the common Stage 2 downpipe on this platform." },
  milltek_dp:{ stages:["s1","s2"], why:"The high-flow cat option if you live somewhere catless is not workable." },
  srm_a2a:  { stages:["s3_hybrid","big_single"], why:"Full air-to-air conversion on a CSF core — the leaderboard standard, and it integrates port injection." },
  ie_fmic:  { stages:["s2","s3_hybrid"], why:"Best-value front-mount A2A for a build that is not going full SRM ecosystem." },
  ecs_fmic: { stages:["stock","s1","s2"], orphanedBy:["big_single"],
              why:"Budget direct-fit A2A — the catalog notes it falls off past 600 whp." },
  // Wastegate actuators are gated on an upgraded turbo: the catalog is explicit that
  // a 60mm gate cannot dial down on OEM S6/S7 turbos and risks overspin.
  tgk_wg:   { stages:["s3_hybrid","big_single"], needsSlot:["turbo_upgrade"],
              needsWhy:"a 60mm gate cannot dial down on OEM S6/S7 turbos — overspin risk until the turbos are upgraded",
              why:"60mm diaphragm holding 30+ PSI while keeping the factory vacuum gate — no MAC valve." },
  tial_wg:  { stages:["s3_hybrid","big_single"], needsSlot:["turbo_upgrade"],
              needsWhy:"upgraded actuators are a turbo-build part — stock turbos do not need them",
              why:"Included in the SRM1000 kit — the proven actuator on top builds." },
  srm_wg:   { stages:["s3_hybrid","big_single"], needsSlot:["turbo_upgrade"],
              needsWhy:"upgraded actuators are a turbo-build part — stock turbos do not need them",
              why:"SRM's own high-vacuum actuators — native to a DS1 + SRM manifold build." },
  gfb_dv:   { stages:["stock","s1"], orphanedBy:["big_single","s3_hybrid"],
              why:"Cheap fix for the failure-prone OEM plastic valve — not a high-boost part." },
  tgk_bov:  { stages:["s2","s3_hybrid","big_single"], why:"Converts the OEM electronic diverters to mechanical — kills a real boost-leak path at high power." },
};
