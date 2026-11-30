// ── PARTS CATALOG ───────────────────────────────────────────────────────────
// Every slot and variant, the 4.0T normalisation sets, and calcTotals(), as
// plain data with no React, so the unit tests can walk every catalog variant
// (P1-10: the whp invariant, parts order, never-slower-than-stock). Moved
// verbatim out of App.jsx; nothing in here changed when it moved.

// 4.0T HP normalization: S6/S7/A8/S8 share the same block; stock HP differences are
// OEM turbo sizing and factory tune — not engine differences. When aftermarket turbos
// or tunes are added, the block normalizes to a common output baseline.
// RS6/RS7 have higher compression pistons (genuine engine difference) so they stay higher.
export const TUNING_SLOTS        = new Set(["turbo_upgrade","ecu_s1","ecu_s2","ecu_custom"]);
// Fuel system hardware makes no power on its own — a stock ECU will not command
// the extra fuel, so the gain only exists once a tune can exploit it. The
// catalog's per-variant hp figures all assume that tune is present, so without
// one these slots must contribute zero (05-data-and-math.md: "fuel is inert
// without a tune"). Cost still counts: you paid for the parts either way.
export const FUEL_SLOTS = new Set(["hpfp","flex_fuel","port_inj","fuel_lines","port_inj_full"]);
export const NON_RS_4OT          = new Set(["s6","s7","a8","s8"]);
export const NORMALIZED_4OT_BASE = 450; // S6/S7 stock level — the "true" block baseline

export const CATEGORIES = ["Engine","Turbos","Fueling","Intake","Exhaust","Intercooler","Cooling","Manifolds","Differential","Drivetrain","Suspension","Brakes","Tires","Maintenance"];

// ── SLOTS ──────────────────────────────────────────────────────────────────
export const SLOTS = [

  // ── ENGINE (ECU TUNE) ─────────────────────────────────────────────────
  {
    id:"ecu_s1", cat:"Engine", name:"Stage 1 ECU Tune",
    desc:"Software-only. No hardware needed. Best starting point.",
    tag:"POPULAR", requires:[], recommends:["cai","hpfp"], conflicts:["ecu_s2","ecu_custom"],
    variants:[
      { id:"apr_s1", buyUrl:"https://www.goapr.com/products/software/ecu_upgrade/parts/ECU-40T-EA824-S67",  brand:"APR",       label:"Stage 1+",        price:799,  rating:4.9,
        hp:{a6_20t:62,a6_30t:58,a7_20t:62,a7_30t:58,s6:82,s7:82,a8:82,s8:84,rs6:85,rs7:85},
        torque:{a6_20t:72,a6_30t:68,a7_20t:72,a7_30t:68,s6:105,s7:105,a8:105,s8:108,rs6:110,rs7:110},
        notes:"Most popular C7 tune. OTS maps, huge community logging base.", difficulty:"Plug & Play",
        pros:["OTS maps","Wide support","Data logging"],cons:["ECU locked","Dealer detectable"] },
      { id:"cobb_s1", buyUrl:"", brand:"COBB",      label:"Accessport",      price:695,  rating:4.7,
        hp:{a6_20t:58,a6_30t:54,a7_20t:58,a7_30t:54,s6:78,s7:78,a8:78,s8:79,rs6:80,rs7:80},
        torque:{a6_20t:68,a6_30t:64,a7_20t:68,a7_30t:64,s6:98,s7:98,a8:98,s8:99,rs6:100,rs7:100},
        notes:"Handheld flash/revert. Best for dealer visits and resale.", difficulty:"Plug & Play",
        pros:["Revert in minutes","Resale value","Easy logging"],cons:["Slightly lower peak"] },
      { id:"srm_s1", buyUrl:"https://sillyrabbitmotorsport.com/tuning/",  brand:"SRM (Softronic)", label:"Stage 1", short:"SRM",   price:650,  rating:4.7,
        hp:{a6_20t:55,a6_30t:52,a7_20t:55,a7_30t:52,s6:75,s7:75,a8:75,s8:76,rs6:78,rs7:78},
        torque:{a6_20t:65,a6_30t:62,a7_20t:65,a7_30t:62,s6:95,s7:95,a8:95,s8:96,rs6:98,rs7:98},
        notes:"Swedish mail-in ECU service. Known for smooth delivery, strong on 3.0T SC.", difficulty:"Plug & Play",
        pros:["OEM drivability","Budget option","Strong 3.0T maps"],cons:["Mail-in turnaround ~1 wk"] },
      { id:"uni_s1", buyUrl:"https://www.urotuning.com/products/unitronic-c7-audi-s6-s7-4-0t-performance-software",  brand:"Unitronic", label:"Stage 1",          price:749,  rating:4.8,
        hp:{a6_20t:60,a6_30t:55,a7_20t:60,a7_30t:55,s6:80,s7:80,a8:80,s8:81,rs6:82,rs7:82},
        torque:{a6_20t:70,a6_30t:65,a7_20t:70,a7_30t:65,s6:100,s7:100,a8:100,s8:102,rs6:105,rs7:105},
        notes:"Excellent torque curve. Strong E30-capable maps.", difficulty:"Plug & Play",
        pros:["Smooth torque","E30 capable","Good support"],cons:["Less US presence"] },
    ]
  },
  {
    id:"ecu_s2", cat:"Engine", name:"Stage 2 ECU Tune",
    desc:"Maximizes airflow hardware. Requires downpipe + intake.",
    tag:"BEST VALUE", requires:["downpipe","cai"], recommends:["intercooler","dsg_tune"], conflicts:["ecu_s1","ecu_custom"],
    // No a8 entries: no A8 4.0T Stage 2 product was found (P1-11 §6, ruling S4),
    // so a saved A8 Stage 2 adds 0 hp and doesn't move the base (R16).
    variants:[
      { id:"apr_s2", buyUrl:"https://www.goapr.com/products/software/ecu_upgrade/parts/ECU-40T-EA824-S67",  brand:"APR",            label:"Stage 2+",    price:899,  rating:4.9,
        hp:{a6_20t:100,a6_30t:90,a7_20t:100,a7_30t:90,s6:145,s7:145,s8:150,rs6:155,rs7:155},
        torque:{a6_20t:120,a6_30t:110,a7_20t:120,a7_30t:110,s6:175,s7:175,s8:190,rs6:205,rs7:205},
        notes:"Benchmark Stage 2. Prefers APR downpipe for full unlock.", difficulty:"Professional",
        pros:["Most dyno data","OTS maps"],cons:["APR DP preferred"] },
      { id:"srm_s2", buyUrl:"https://sillyrabbitmotorsport.com/tuning/",  brand:"SRM (Softronic)", label:"Stage 2", short:"SRM",    price:750,  rating:4.7,
        hp:{a6_20t:93,a6_30t:83,a7_20t:93,a7_30t:83,s6:133,s7:133,s8:138,rs6:143,rs7:143},
        torque:{a6_20t:112,a6_30t:102,a7_20t:112,a7_30t:102,s6:163,s7:163,s8:178,rs6:193,rs7:193},
        notes:"Most affordable Stage 2. Seen on multiple leaderboard builds at higher stages.", difficulty:"Professional",
        pros:["Best price","Strong 3.0T focus","OEM feel"],cons:["Mail-in downtime"] },
      { id:"uni_s2", buyUrl:"https://www.urotuning.com/products/unitronic-c7-audi-s6-s7-4-0t-performance-software",  brand:"Unitronic",       label:"Stage 2",    price:849,  rating:4.8,
        hp:{a6_20t:98,a6_30t:88,a7_20t:98,a7_30t:88,s6:140,s7:140,s8:145,rs6:150,rs7:150},
        torque:{a6_20t:118,a6_30t:108,a7_20t:118,a7_30t:108,s6:172,s7:172,s8:186,rs6:200,rs7:200},
        notes:"Strong mid-range torque. Pairs well with Unitronic Stage 1 owners upgrading.", difficulty:"Professional",
        pros:["Mid-range torque","E30 map included"],cons:["Fewer V8 community logs"] },
    ]
  },
  {
    id:"ecu_custom", cat:"Engine", name:"Custom / Race Map",
    desc:"Tuner-written map specific to your exact hardware. Required for turbo builds.",
    tag:"RACE", requires:["turbo_upgrade"], recommends:["port_inj","manifolds","flex_fuel"], conflicts:["ecu_s1","ecu_s2"],
    variants:[
      { id:"ds1_srm", buyUrl:"https://sillyrabbitmotorsport.com/dyno-spectrum-ds1.html",    brand:"Dyno Spectrum (DS1)", label:"DS1 ECU + ET Spec TCU Combo", short:"DS1", price:1299, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"SRM's preferred tuning platform. DS1 ECU + ET Spec TCU combo for ZF8HP or DL501 — $1,299 as a bundle (free overnight shipping). Powers the SRM850 (838whp/744wtq Mustang dyno) and SRM1000 (992whp/919wtq Mustang dyno) kits. The ECU and TCU are tuned together for seamless power delivery across all gears.", difficulty:"Professional",
        pros:["SRM ecosystem native","ECU+TCU bundled","SRM850/1000 proven","Free overnight shipping"],cons:["SRM parts ecosystem recommended","Less aftermarket community than APR"] },
      { id:"loadlogic", buyUrl:"", brand:"Load Logic",  label:"Custom Race Map", price:1200, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Leaderboard #1 and #3 60-130 tuner. Works closely with ET Spec. Known for pushing limits safely on big single turbo builds. Often co-tunes with ET Spec on top leaderboard cars.", difficulty:"Professional",
        pros:["Leaderboard proven (#1, #3, #8)","Aggressive safe maps","ET Spec partnership"],cons:["Access limited","Full supporting mods required"] },
      { id:"c4_tuning", buyUrl:"", brand:"C4 Tuning",  label:"Custom Race Map",  price:1100, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Appears on #2, #4, #6, #9 leaderboard builds. Specializes in big single turbo maps on E-fuel.", difficulty:"Professional",
        pros:["Multiple leaderboard entries","E-fuel specialist","Big turbo proven"],cons:["Waitlist common"] },
      { id:"etspec", buyUrl:"",    brand:"ET Spec",    label:"Custom Race Map",   price:1000, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Partners with Load Logic and C4. Often co-tuner on leaderboard cars. Great for remote tune customers.", difficulty:"Professional",
        pros:["Co-tunes with Load Logic/C4","Remote-friendly","Community reputation"],cons:["Best with complementary tuner"] },
      { id:"selftuned", buyUrl:"",  brand:"Self Tuned", label:"DIY Map (COBB/HP Tuners)", price:300, rating:4.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Neil Otis (leaderboard #5, 4.96s) runs a self-tune. High skill ceiling but proven possible.", difficulty:"Professional",
        pros:["Lowest cost","Full control","Instant revisions"],cons:["High learning curve","Risk if inexperienced"] },
    ]
  },

  // ── SPARK PLUGS ───────────────────────────────────────────────────────
  // 4.0TT uses 8 plugs total. Price shown is per-plug. Set of 8 = price × 8.
  // Change interval shortens significantly with tune stage and ethanol content.
  {
    id:"spark_plugs", cat:"Maintenance", name:"Spark Plugs",
    desc:"Gap and heat range matter more than brand on the 4.0T. Wrong gap at high boost causes cylinder misfires. Interval drops to 7–10K on Stage 2+ builds.",
    tag:"MAINTENANCE", requires:[], recommends:["ecu_s1"], conflicts:[],
    variants:[
      { id:"ngk_stock", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Ignition/Spark_Plugs/NGK/",
        brand:"NGK", label:"SILFER8C7ES — Stock / Stage 1 (0.028\")", short:"NGK 0.028\"", price:18, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"OEM plug for all C7/C7.5 4.0T. Part# 06K-905-601-M. Heat range 8. Gap: 0.028\". Audi updated the earlier S6/S7 spec in 2022 to match the RS7 plug — one plug now covers the entire 4.0T range. Fine for stock and Stage 1 builds on 93 octane or E30. Replace every 20–25K miles at stock, 15K at Stage 1. Set of 8 = ~$144.", difficulty:"DIY Friendly",
        pros:["OEM spec","Same plug for all 4.0T models","Iridium tip","Widely available"],
        cons:["Gap too wide for Stage 2+","Replace more frequently when tuned"] },
      { id:"ngk_s1_s2", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Ignition/Spark_Plugs/NGK/",
        brand:"NGK", label:"SILFER8C7ES — Stage 1/2 regapped (0.026\")", short:"NGK 0.026\"", price:18, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Same NGK SILFER8C7ES OEM plug, regapped to 0.026\" before install. EPL recommends this for Stage 1 performance builds. Tighter gap reduces misfire risk under boost. Community consensus on Audizine and AudiWorld for APR/COBB/Unitronic Stage 1–2. Change every 15–20K miles. Requires a spark plug gap tool — do not install at factory gap.", difficulty:"DIY Friendly",
        pros:["Community gold standard for S1/S2","Same OEM plug — no compatibility risk","Eliminates gap-related misfires"],
        cons:["Must regap before install","0.026\" is minimum for daily street use"] },
      { id:"brisk_er12s", buyUrl:"https://www.034motorsport.com/brisk-racing-er12s-silver-spark-plug.html",
        brand:"Brisk Racing", label:"ER12S Silver — OEM+ / Stage 1 (0.028\")", short:"Brisk ER12S", price:11, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"034Motorsport lists the Brisk ER12S as the OEM+ stock replacement for the C7 S6/S7/RS7 4.0T. One step colder than OEM. Silver center electrode — better electrical and thermal conductor than iridium. 14mm × 26.5mm reach, gasket seat. Does NOT come pre-gapped — must verify and set gap before install. Torque: 20–30 Nm. Change every 15–20K miles. Best Stage 1 daily driver upgrade with better heat dissipation than OEM NGK.", difficulty:"DIY Friendly",
        pros:["034Motorsport tested and confirmed","One step colder than OEM","Silver = better conductor than iridium","Better thermal management than NGK OEM"],
        cons:["Must gap before install","Higher cost per plug than NGK OEM"] },
      { id:"brisk_er10s", buyUrl:"https://www.034motorsport.com/brisk-racing-er10s-silver-spark-plug.html",
        brand:"Brisk Racing", label:"ER10S Silver — Stage 2 / Hybrid / Big Turbo (0.024\")", short:"Brisk ER10S", price:11, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Community preferred plug for Stage 2 through 700+ crank HP 4.0T builds. 034Motorsport confirmed for Stage 1/2 and hybrid/big turbo applications. A 4.0T tuner on Audizine stated: 'most run Brisk ER10S' at Stage 3 power levels. 1–2 steps colder than OEM. Non-projected tip handles high boost better — tip won't be blast-eroded by high-velocity charge. Silver electrode: far superior electrical and thermal conductor vs iridium. Gap: 0.024\" — comes unset, must gap before install. Change every 7,000–10,000 miles. Set of 8 = ~$88.", difficulty:"DIY Friendly",
        pros:["Community Stage 2–3 standard","Non-projected tip for high boost","Silver electrode — best conductor","034Motorsport tested","Fouling resistant"],
        cons:["Not pre-gapped — must set 0.024\" before install","7–10K change interval","Too cold for stock builds — will foul"] },
      { id:"ngk_s2_tight", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Ignition/Spark_Plugs/NGK/",
        brand:"NGK", label:"SILFER8C7ES — Stage 2 tight gap (0.024\")", short:"NGK 0.024\"", price:18, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"NGK SILFER8C7ES regapped to 0.024\" for Stage 2 builds on E30–E50. Tighter gap holds spark under higher cylinder pressure. APR previously recommended Denso IKH24 at this gap but moved back to NGK after cylinder 5 misfire reports on Denso. Change every 10–15K miles.", difficulty:"DIY Friendly",
        pros:["Proven Stage 2 setup","No Denso misfire risk","E30–E50 capable"],
        cons:["Too tight for stock — poor idle quality","Must gap precisely"] },
      { id:"ngk_s3_hybrid", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Ignition/Spark_Plugs/NGK/",
        brand:"NGK", label:"Heat Range 9 — Stage 3 / Hybrid Turbo (0.022\")", short:"NGK HR9 0.022\"", price:22, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Step up to a colder heat range (HR9 equivalent) for Stage 3 hybrid turbo builds running E50–E75. The colder plug dissipates heat faster under sustained boost — prevents pre-ignition at 600–750 whp. Gap: 0.022\". Required when running SRM or TGK hybrid turbo setups on ethanol. Confirm exact NGK part number with your tuner as it varies by build spec. Change every 8–12K miles.", difficulty:"Professional",
        pros:["Colder heat range prevents pre-ignition","Required at 600+ whp on E-fuel","Standard on SRM ecosystem builds"],
        cons:["Confirm part# with tuner","Poor cold-start if heat range too cold for street"] },
      { id:"denso_race", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Ignition/Spark_Plugs/Denso/",
        brand:"Denso", label:"IKH01-27 (#5750) — Single Turbo / Race (0.018–0.020\")", price:38, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Denso IKH01-27 (part #5750), heat range 27 — coldest production plug for this application. Listed by ECS Tuning as the Stage 3 race plug for the 4.0T. Gap: 0.018–0.020\". For Xona/Garrett single turbo builds on E65+ running 750–1000+ whp. Not for street use — cold start behavior is poor. Change every 5–8K miles or after every track day. ~$38/plug, set of 8 = ~$304.", difficulty:"Professional",
        pros:["Coldest heat range for max power builds","Race-proven on leaderboard builds","Denso precision manufacturing"],
        cons:["Race only — poor cold start on street","$38/plug — most expensive option","Must be re-gapped precisely"] },
    ]
  },

  // ── ENGINE OIL ────────────────────────────────────────────────────────
  // 4.0TT capacity: 8.7L / 9.2 quarts. Filter: MAHLE (OEM spec).
  // VW 502.00 5W-40 high SAPS is the platform standard.
  // NEVER use oil additives — Audi explicitly warns. Fine oil screen risk on 4.0T.
  {
    id:"engine_oil", cat:"Maintenance", name:"Engine Oil",
    desc:"4.0TT takes 9.2 qts. VW 502.00 5W-40 is the spec. Change interval drops from 10K stock to 3–5K at race boost levels. Always use MAHLE filter.",
    tag:"MAINTENANCE", requires:[], recommends:[], conflicts:[],
    variants:[
      { id:"liquimoly_5w40", buyUrl:"https://www.amazon.com/LIQUI-Molygen-Generation-5W-40-Motor/dp/B076ZQ4KDK",
        brand:"Liqui-Moly", label:"Leichtlauf High Tech 5W-40 — All Stages", price:12, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Most popular 4.0T oil in the Audizine and AudiWorld communities. Full synthetic, VW 502.00 certified, HTHS 3.5+ mPa·s. Liqui-Moly confirmed this is their recommended oil for the 3.0T and 4.0T. Available in 5L jugs — 2 jugs per change. Price is per liter. Full change kit ~$90–100 with MAHLE filter. Interval: 7,500 miles Stage 1/2; 5,000 miles Stage 3+.", difficulty:"DIY Friendly",
        pros:["Most popular in community","VW 502.00 certified","German engineering","HTHS 3.5+"],
        cons:["Pricier than Castrol","Sold in liters — metric conversion needed"] },
      { id:"motul_xcess_gen2", buyUrl:"https://www.amazon.com/Motul-109776-X-Cess-5-Liter-Bottle/dp/B089MB5NHC",
        brand:"Motul", label:"8100 X-cess Gen2 5W-40 — All Stages", short:"Motul X-cess", price:13, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Preferred oil at VW/Audi specialist tuner shops. Full synthetic, VW 502.00 certified. HTHS 3.8 mPa·s in Gen2 — above the 3.5 minimum, better shear resistance under sustained turbo boost. JH Motorsports sells the full 4.0T kit (2×5L + MAHLE filter). Best choice for builds doing back-to-back pulls or track days. Motul specifically recommends X-cess (not X-Clean) for the 4.0T. Interval: 7,500 miles Stage 1/2; 5,000 miles Stage 3+.", difficulty:"DIY Friendly",
        pros:["HTHS 3.8 — above minimum","Tuner shop preferred","VW 502.00 certified","Better shear under sustained boost"],
        cons:["Slightly pricier than Liqui-Moly","Less widely stocked in retail stores"] },
      { id:"motul_xclean_5w40", buyUrl:"https://www.amazon.com/s?k=Motul+8100+X-clean+5W-40",
        brand:"Motul", label:"8100 X-Clean 5W-40 — DI Engines / Stage 2+", short:"Motul X-Clean", price:13, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Motul 8100 X-Clean 5W-40 Gen2. Engineered specifically for direct-injection gasoline engines — targets exactly what the 4.0T DI system demands. HTHS 3.9 in Gen2 (highest in the Motul 8100 lineup). 100% synthetic. Note: carries VW 505.00/505.01 spec (not 502.00) — both are acceptable for the 4.0T, but X-Cess Gen2 (502.00) is the primary community recommendation. X-Clean is the stronger DI deposit-control choice. Confirm with tuner before switching.", difficulty:"DIY Friendly",
        pros:["HTHS 3.9 — highest in Motul 8100 range","100% synthetic","DI-optimized formula","Best deposit control"],
        cons:["VW 505.00 spec, not 502.00 — confirm with tuner","X-Cess is primary 4.0T recommendation"] },
      { id:"castrol_edge_5w40", buyUrl:"https://www.amazon.com/Castrol-03084-5W-30-Advanced-Synthetic/dp/B00ICSWGJ0",
        brand:"Castrol", label:"EDGE 5W-40 — Stock / Stage 1 (OEM dealer fill)", price:10, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"US Audi dealer OEM fill. VW 502.00 certified. Widely available at auto parts stores nationwide. Solid choice for stock or Stage 1 builds on a budget. HTHS at the 3.5 minimum spec. Best for warranty-period oil changes. Not the first choice for Stage 3+ where HTHS headroom matters. Interval: 7,500–10,000 miles stock; 5,000–7,500 Stage 1/2.", difficulty:"DIY Friendly",
        pros:["Cheapest VW 502.00 option","Widely available everywhere","OEM dealer spec","Good for warranty period"],
        cons:["HTHS at minimum spec only","Not ideal for Stage 3+ sustained boost"] },
      { id:"mobil1_0w40", buyUrl:"https://www.amazon.com/s?k=Mobil+1+0W-40+European+Car+Formula",
        brand:"Mobil 1", label:"FS 0W-40 — Cold Climate / Turbo Startup Protection", price:11, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"0W-40 flows faster than 5W-40 at cold start — better immediate turbo bearing lubrication in the first 10 seconds. VW 502.00 certified. HTHS 3.7. Popular for RS7/S7 builds in cold climates or cars that sit extended periods. Same hot viscosity as 5W-40 — no sacrifice under load. Audizine community frequently recommends for builds that run hard from cold.", difficulty:"DIY Friendly",
        pros:["Fastest cold-start flow","Better turbo startup protection","VW 502.00 certified","HTHS 3.7"],
        cons:["Slight viscosity drop vs 5W-40 at extreme sustained heat","Less community data than Liqui-Moly/Motul"] },
      { id:"motul_xpower_10w60", buyUrl:"https://www.amazon.com/s?k=Motul+300V+Power+10W-60",
        brand:"Motul", label:"8100 X-Power 10W-60 — Track / Race Days Only", short:"Motul X-Power", price:18, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Motul 8100 X-Power 10W-60. 100% synthetic, full SAPS, ACEA A3/B4. BMW M Series approved. Designed for high power-to-liter ratio turbocharged engines under sustained track load. The 10W base maintains a thicker oil film at extreme sustained temperatures — critical during back-to-back quarter-mile passes or full track sessions at Stage 3+ power. Not suitable for cold-climate daily driving — the 10W base flows sluggishly below 10°C. Change every 3,000–5,000 miles. Use for dedicated track/strip events only — switch back to X-Cess for street.", difficulty:"DIY Friendly",
        pros:["Highest viscosity for sustained track heat","BMW M Series approved","Full SAPS formulation","Maintained oil film at 700+ whp"],
        cons:["Not for daily driving — poor cold start below 10°C","3,000–5,000 mile change interval","Track and strip use only"] },
    ]
  },

  // ── WASTEGATE ACTUATORS ───────────────────────────────────────────────
  {
    id:"wastegate", cat:"Engine", name:"Upgraded Wastegate Actuators",
    desc:"Stock wastegates can't hold boost at high EMAP on turbo builds. Upgraded actuators enable 30+ PSI cleanly without a MAC valve.",
    tag:"TURBO MUST", requires:["turbo_upgrade"], recommends:["ecu_custom"], conflicts:[],
    variants:[
      { id:"tgk_wg", buyUrl:"https://tgkmotorsport.com/products/tgk-motorsport-audi-4-0t-vacuum-wastegate-actuators",   brand:"TGK Motorsport", label:"60mm Vacuum Wastegate Kit", short:"TGK 60mm",  price:700, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"60mm diaphragm — 150% larger than stock. Billet T6061 aluminum, Nomex diaphragm. Maintains factory vacuum-style gate: no MAC valve needed, simplifies tuning. Requires DS1 tune recalibration before WOT (TGK offers wastegate tuning calibration service). CRITICAL: NOT recommended for stock-sized S6/S7 turbos — 60mm cannot dial down enough, risks overspin.", difficulty:"Professional",
        pros:["60mm vs stock","No MAC valve needed","Holds 30+ PSI","Billet construction"],cons:["DS1 recalibration required before WOT","Not safe with OEM S6/S7 turbos","Tuner coordination needed"] },
      { id:"tial_wg", buyUrl:"https://tialsport.com/product/mvi-2-5-wastegate-actuator/",  brand:"Tial",           label:"MVI Wastegate Actuators",    price:750, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Tial MVI actuators are included in the SRM1000 kit. Integrated vacuum-style design. Well-proven on 4.0T turbo builds. Preferred by Load Logic and C4 tuners running SRM or Xona builds.", difficulty:"Professional",
        pros:["SRM1000 kit standard","Leaderboard proven","Tial motorsport pedigree"],cons:["More expensive than TGK","Must confirm fitment by chassis"] },
      { id:"srm_wg", buyUrl:"https://sillyrabbitmotorsport.com/srm-4-0t-high-vacuum-wastegates-ea824.html",   brand:"SRM",            label:"High Vacuum Upgraded Actuators", price:650, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"SRM's own high-vacuum upgraded wastegate actuators. Included in SRM850 kit. Designed to work within the SRM ecosystem (DS1 + SRM manifolds). Proper boost control on hybrid and single turbo builds.", difficulty:"Professional",
        pros:["SRM ecosystem native","SRM850 standard","DS1 integrated"],cons:["Needs SRM tuner for calibration"] },
    ]
  },
  {
    id:"turbo_upgrade", cat:"Turbos", name:"Turbo Upgrade",
    desc:"The single biggest power lever on the 4.0T. Every leaderboard car runs an upgraded turbo.",
    tag:"#1 MOD", requires:["ecu_custom","downpipe"], recommends:["manifolds","port_inj","flex_fuel"], conflicts:[],
    variants:[
      { id:"xona_5357", buyUrl:"https://xonarotor.com/products/xona-rotor-57-57s-ball-bearing-turbocharger", brand:"Xona Rotor", label:"XR5357S (Compact)", short:"Xona XR5357S",    price:3200, rating:4.8,
        hp:{a6_20t:180,a6_30t:170,a7_20t:180,a7_30t:170,s6:280,s7:280,a8:280,s8:300,rs6:320,rs7:320},
        torque:{a6_20t:230,a6_30t:220,a7_20t:230,a7_30t:220,s6:350,s7:350,a8:350,s8:370,rs6:390,rs7:390},
        notes:"Leaderboard: Neil Otis ran 4.96s 60-130. Fast spool, strong mid-range. Best street/strip balance.", difficulty:"Professional",
        pros:["Fast spool","Street-friendly","Leaderboard proven"],cons:["Lower ceiling than the XR5756"] },
      // id stays "xona_5657" so saved builds keep working; the part is the Xona
      // XR5756 (Darrell, D14 item 3). boardTurbo is the board's own turbo string
      // for it, and a test holds the label and the board count to it.
      { id:"xona_5657", boardTurbo:"XR5756", buyUrl:"https://xonarotor.com/collections/all", brand:"Xona Rotor", label:"XR5756", short:"Xona XR5756",               price:3600, rating:5.0,
        hp:{a6_20t:210,a6_30t:190,a7_20t:210,a7_30t:190,s6:320,s7:320,a8:320,s8:345,rs6:370,rs7:370},
        torque:{a6_20t:260,a6_30t:240,a7_20t:260,a7_30t:240,s6:395,s7:395,a8:395,s8:418,rs6:440,rs7:440},
        notes:"On 3 board cars · quickest ran 4.10s. Most popular performance choice on the list. Billet 7-blade.", difficulty:"Professional",
        pros:["On 3 board cars","Billet compressor","Best power/spool balance"],cons:["Needs E60+ for full power"] },
      { id:"xona_6564", buyUrl:"https://xonarotor.com/products/xona-rotor-65-64s-ball-bearing-turbocharger", brand:"Xona Rotor", label:"XRC5764S — formerly XR6564S (Big Frame)", short:"Xona XRC5764S",   price:4200, rating:4.9,
        hp:{a6_20t:240,a6_30t:220,a7_20t:240,a7_30t:220,s6:360,s7:360,a8:360,s8:385,rs6:410,rs7:410},
        torque:{a6_20t:290,a6_30t:270,a7_20t:290,a7_30t:270,s6:430,s7:430,a8:430,s8:455,rs6:480,rs7:480},
        notes:"Leaderboard #2 (4.49s, built engine). Highest ceiling on list. Built engine recommended for full power. Xona renamed this turbo: it is listed as XRC5764S and their page states it supersedes what was previously named XR6564S (57mm inducer / 79mm exducer).", difficulty:"Professional",
        pros:["Highest power ceiling","Leaderboard #2","Best top-end"],cons:["Built engine recommended","Slower spool"] },
      { id:"ts1", buyUrl:"https://tgkmotorsport.com/",        brand:"Turbosmart", label:"TS1 Hybrid", short:"Turbosmart TS1",            price:2800, rating:4.7,
        hp:{a6_20t:175,a6_30t:165,a7_20t:175,a7_30t:165,s6:270,s7:270,a8:270,s8:290,rs6:310,rs7:310},
        torque:{a6_20t:220,a6_30t:210,a7_20t:220,a7_30t:210,s6:340,s7:340,a8:340,s8:360,rs6:380,rs7:380},
        notes:"Leaderboard #7 (5.04s, Marcus Maroney). Hybrid built on stock frame. OEM turbo housing retained.", difficulty:"Professional",
        pros:["Stock location","Easier install","Good spool"],cons:["Lower ceiling than Xona singles"] },
      { id:"ts2plus", buyUrl:"https://tgkmotorsport.com/",    brand:"Turbosmart", label:"TS2+ Hybrid", short:"Turbosmart TS2+",           price:3100, rating:4.7,
        hp:{a6_20t:185,a6_30t:175,a7_20t:185,a7_30t:175,s6:285,s7:285,a8:285,s8:305,rs6:325,rs7:325},
        torque:{a6_20t:235,a6_30t:225,a7_20t:235,a7_30t:225,s6:355,s7:355,a8:355,s8:375,rs6:395,rs7:395},
        notes:"Leaderboard #10 (5.24s, Sean Fallon). More aggressive hybrid build than TS1. Better top-end.", difficulty:"Professional",
        pros:["Stock location","Better top-end than TS1","OEM+ fitment"],cons:["More lag than TS1"] },
      { id:"g40_1150", buyUrl:"https://www.atpturbo.com/mm5/merchant.mvc?Screen=CTGY&Category_Code=G40-1150",   brand:"Garrett",    label:"G40-1150 Single", short:"Garrett G40-1150",       price:3400, rating:4.7,
        hp:{a6_20t:190,a6_30t:180,a7_20t:190,a7_30t:180,s6:295,s7:295,a8:295,s8:315,rs6:335,rs7:335},
        torque:{a6_20t:240,a6_30t:230,a7_20t:240,a7_30t:230,s6:365,s7:365,a8:365,s8:385,rs6:405,rs7:405},
        notes:"Leaderboard #8 (5.11s) and #9 (5.23s). Well-proven Garrett single. Broad powerband.", difficulty:"Professional",
        pros:["Broad powerband","Proven reliability","Garrett support"],cons:["Bigger install than hybrids"] },
      { id:"g45_1500", buyUrl:"https://www.atpturbo.com/mm5/merchant.mvc?Screen=CTGY&Category_Code=G45-1500",   brand:"Garrett",    label:"G45-1500 Single", short:"Garrett G45-1500",       price:3900, rating:4.8,
        hp:{a6_20t:215,a6_30t:200,a7_20t:215,a7_30t:200,s6:330,s7:330,a8:330,s8:355,rs6:380,rs7:380},
        torque:{a6_20t:265,a6_30t:250,a7_20t:265,a7_30t:250,s6:400,s7:400,a8:400,s8:425,rs6:450,rs7:450},
        notes:"Leaderboard #4 (4.80s, Adam Emm). Larger Garrett option. Bigger top-end than G40.", difficulty:"Professional",
        pros:["Higher ceiling than G40","Leaderboard proven","Good spool for size"],cons:["More lag","More complex install"] },
      { id:"pp_rs_plus", buyUrl:"",  brand:"Pinnacle Perf.", label:"RS+ 47/60 Billet (Jon)", price:1000, rating:4.7,
        hp:{a6_20t:155,a6_30t:145,a7_20t:155,a7_30t:145,s6:255,s7:255,a8:255,s8:280,rs6:300,rs7:300},
        torque:{a6_20t:195,a6_30t:185,a7_20t:195,a7_30t:185,s6:320,s7:320,a8:320,s8:340,rs6:365,rs7:365},
        notes:"Jon Gronewald / Pinnacle Performance LLC (Taylor, MO). 47mm inducer / 60mm exducer dual ball-bearing billet compressor. Vendor-rated to 750hp on a pair. Drop-in OEM fit — no housing mod. Best value turbo upgrade at ~$1,000/pair vs. $2,100+ for JHM RS7-R. Active community following. Recommend installing oil screen relocation kit (TSB-2044640) at same time.", difficulty:"Professional",
        pros:["Best value turbo upgrade","Drop-in OEM fit","750hp ceiling","Active community support"],cons:["No published dyno data","Oil screen relocation recommended","C7/D4 only — not C8"] },
    ]
  },

  // ── FUELING ───────────────────────────────────────────────────────────
  {
    id:"hpfp", cat:"Fueling", name:"High-Pressure Fuel Pump Internals",
    desc:"The 4.0T has two HPFPs. Both need upgrading. Prevents fuel starvation at high boost and enables ethanol builds.",
    tag:null, requires:[], recommends:["ecu_s2"], conflicts:[],
    variants:[
      { id:"autotech_hpfp", buyUrl:"https://ctsturbo.com/product/autotech-high-volume-fuel-pump-upgrade-kit-for-gen2-2-0tfsi-2-5t-3-0t-4-0t-5-0l/", brand:"Autotech", label:"Dual HPFP Upgrade Kit",   price:520, rating:5.0,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:8,a6_30t:8,a7_20t:8,a7_30t:8,s6:12,s7:12,a8:12,s8:14,rs6:15,rs7:15},
        notes:"The benchmark HPFP upgrade — the original DLC-coated piston kit. Match-ground and serialized. 5% torque gain, +10 Bar fuel rail pressure per Autotech spec. Lifetime warranty. 4.0T needs 2 kits (price shown for pair). First to use plasma DLC coating. Trusted by SRM, TGK, and most serious 4.0T tuners.", difficulty:"DIY Friendly",
        pros:["Benchmark product","DLC coated","Match-ground precision","Lifetime warranty"],cons:["Requires specialty tool","2 kits needed for 4.0T"] },
      { id:"034_hpfp", buyUrl:"https://www.034motorsport.com/034motorsport-high-pressure-fuel-pump-piston-upgrade-kit-audi-4-0t.html",      brand:"034 Motorsport", label:"HPFP Piston Upgrade Kit", price:480, rating:4.9,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:7,a6_30t:7,a7_20t:7,a7_30t:7,s6:11,s7:11,a8:11,s8:12,rs6:13,rs7:13},
        notes:"034 Motorsport HPFP piston upgrade for C7/C7.5 S6/S7/RS6/RS7. Up to 50% flow increase over stock per 034 spec. DLC coated piston and cylinder, aerospace tolerances. Drop-in replacement into factory pump housings. 034 sells a matching install tool separately.", difficulty:"DIY Friendly",
        pros:["50% flow increase","DLC + aerospace tolerances","034 ecosystem","Matching install tool available"],cons:["Requires specialty install tool","2 kits for 4.0T"] },
      { id:"ie_hpfp", buyUrl:"https://performancebyie.com/products/ie-hpfp-internal-upgrade-kit-for-audi-4-0tt-tfsi-engines",      brand:"IE",           label:"HPFP Internal Kit",        price:449, rating:4.8,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:7,a6_30t:7,a7_20t:7,a7_30t:7,s6:10,s7:10,a8:10,s8:12,rs6:13,rs7:13},
        notes:"IE 11.67mm piston upgrade for C7/C7.5 4.0TT. 50% flow increase. Constant-diameter piston (not stepped) for better seal contact. Each pump dyno-tested before shipping. 12-month unlimited miles warranty. 2 complete kits included in price.", difficulty:"DIY Friendly",
        pros:["Constant-diameter piston","Dyno-tested","12-mo warranty","2 kits included"],cons:["Requires IE install tool","Slightly less field data than Autotech"] },
      { id:"loba_hpfp", buyUrl:"https://progressiveparts.com/product/loba-motorsport-hp40-high-pressure-fuel-pump-for-audi-4-0tfsi-rs6-rs7-c7-s6-s7-c7-s8-d4-2010400",    brand:"Loba",         label:"600cc HPFP",               price:475, rating:4.7,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        notes:"German-engineered high-flow option. Higher flow rate than standard upgrades. Preferred on flex fuel builds in European market.", difficulty:"DIY Friendly",
        pros:["Higher flow rate","Flex fuel ready","German quality"],cons:["Less US community data","Per-pump pricing"] },
    ]
  },
  {
    id:"flex_fuel", cat:"Fueling", name:"Flex Fuel / Ethanol Kit",
    desc:"Every top leaderboard car runs E30–E85. Ethanol is not optional at this level.",
    tag:"LEADERBOARD MUST", requires:["hpfp"], recommends:["ecu_custom"], conflicts:[],
    variants:[
      { id:"cobb_flex", buyUrl:"",  brand:"COBB",    label:"Flex Fuel Kit",      price:399, rating:4.6,
        hp:{a6_20t:20,a6_30t:18,a7_20t:20,a7_30t:18,s6:35,s7:35,a8:35,s8:40,rs6:45,rs7:45},
        torque:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:45,s7:45,a8:45,s8:50,rs6:55,rs7:55},
        notes:"Sensor + Accessport integration. Real-time blend detection.", difficulty:"Professional",
        pros:["AP integration","Real-time blending"],cons:["COBB tune required"] },
      { id:"walbro_flex", buyUrl:"https://tgkmotorsport.com/products/tgk-motorsport-flex-fuel-kit", brand:"Walbro", label:"E85 Injector Kit",   price:650, rating:4.7,
        hp:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:42,s7:42,a8:42,s8:47,rs6:52,rs7:52},
        torque:{a6_20t:30,a6_30t:27,a7_20t:30,a7_30t:27,s6:52,s7:52,a8:52,s8:57,rs6:62,rs7:62},
        notes:"Full injector upgrade. Higher ceiling for pure E85 or E75+.", difficulty:"Professional",
        pros:["Highest ethanol headroom","Better atomization"],cons:["Custom tune mandatory"] },
    ]
  },
  {
    id:"port_inj", cat:"Fueling", name:"Port Injection",
    desc:"9 of 10 top 60-130 leaderboard builds run port injection. Not optional at 500+ whp.",
    tag:"LEADERBOARD MUST", requires:["ecu_custom"], recommends:["flex_fuel"], conflicts:[],
    variants:[
      { id:"srm_port", buyUrl:"https://sillyrabbitmotorsport.com/port-injection-4-0t-spacer-kit.html",  brand:"SRM",     label:"Port Injection Kit",  price:1800, rating:4.9,
        hp:{a6_20t:20,a6_30t:18,a7_20t:20,a7_30t:18,s6:40,s7:40,a8:40,s8:45,rs6:50,rs7:50},
        torque:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:50,s7:50,a8:50,s8:55,rs6:60,rs7:60},
        notes:"SRM port injection appears on 7 of top 10 60-130 leaderboard builds. Pairs directly with SRM manifolds and W2A IC.", difficulty:"Professional",
        pros:["Leaderboard dominant","SRM ecosystem synergy","Full kit"],cons:["SRM manifolds preferred"] },
      { id:"gen_port", buyUrl:"",  brand:"Generic / Shop", label:"Port Injection (Shop Build)", price:1400, rating:4.5,
        hp:{a6_20t:18,a6_30t:16,a7_20t:18,a7_30t:16,s6:35,s7:35,a8:35,s8:40,rs6:44,rs7:44},
        torque:{a6_20t:22,a6_30t:20,a7_20t:22,a7_30t:20,s6:44,s7:44,a8:44,s8:49,rs6:54,rs7:54},
        notes:"Custom shop-built port injection. Works with any manifold. Lower cost but more integration work.", difficulty:"Professional",
        pros:["Lower cost","Works with any manifold"],cons:["More shop time","Less plug-and-play"] },
      { id:"meth_kit", buyUrl:"https://www.aemelectronics.com/products/water-methanol-injection-systems/",  brand:"AEM",     label:"Methanol Injection",  price:699, rating:4.6,
        hp:{a6_20t:15,a6_30t:13,a7_20t:15,a7_30t:13,s6:30,s7:30,a8:30,s8:34,rs6:38,rs7:38},
        torque:{a6_20t:18,a6_30t:16,a7_20t:18,a7_30t:16,s6:38,s7:38,a8:38,s8:42,rs6:46,rs7:46},
        notes:"Leaderboard #3, #7, #8 use meth. Cools intake charge. Lower cost alternative to full port injection.", difficulty:"DIY Friendly",
        pros:["Lower cost than port","Charge cooling","Good results"],cons:["Less power than port","Fluid tank to manage"] },
    ]
  },
  {
    id:"fuel_lines", cat:"Fueling", name:"Fuel Feed Lines",
    desc:"Larger AN fuel lines eliminate the stock rubber feed restriction. Required when pushing past 700 HP — the factory lines become the bottleneck.",
    tag:null, requires:[], recommends:["hpfp"], conflicts:[],
    variants:[
      { id:"stock_lines", buyUrl:"", brand:"OEM", label:"Stock Fuel Lines",
        price:0, rating:3.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Factory fuel feed lines. Adequate for Stage 1–2 builds up to ~650 crank HP. Inner diameter restricts flow on big turbo or port injection builds.",
        difficulty:"N/A",
        pros:["Already installed","Zero cost"],cons:["Flow-limiting above 650 HP","Rubber ages/cracks"] },
      { id:"6an", buyUrl:"https://www.summitracing.com/search/product-line/russell-performance-products", brand:"Russell / Earls", label:"-6AN Fuel Lines", short:"R/E -6AN",
        price:285, rating:4.5,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:8,s7:8,a8:8,s8:8,rs6:10,rs7:10},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:10,s7:10,a8:10,s8:10,rs6:12,rs7:12},
        notes:"Entry-level AN upgrade (~9.5mm ID). Removes the rubber feed restriction. Good for 650–750 HP builds. Braided stainless exterior won't degrade like OEM rubber.",
        difficulty:"DIY Friendly",
        pros:["Removes OEM restriction","Cost effective","DIY-friendly"],cons:["Marginal above 750 HP","Step up if running port injection"] },
      { id:"8an", buyUrl:"https://www.summitracing.com/search/product-line/russell-performance-products", brand:"Russell / Earls", label:"-8AN Fuel Lines", short:"R/E -8AN",
        price:380, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:15,s7:15,a8:15,s8:15,rs6:18,rs7:18},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:20,s7:20,a8:20,s8:20,rs6:24,rs7:24},
        notes:"The popular choice for turbo and port injection builds (~11mm ID). Recommended for 750–900 HP. Pairs directly with HPFP upgrade and port injection kits. Used on most SRM and leaderboard builds.",
        difficulty:"DIY Friendly",
        pros:["Most popular AN choice","Supports 750–900 HP","Pairs with port injection"],cons:["Needs correct fittings for your pump"] },
      { id:"10an", buyUrl:"https://www.summitracing.com/search/product-line/russell-performance-products", brand:"Russell / Earls", label:"-10AN Fuel Lines", short:"R/E -10AN",
        price:480, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:22,s7:22,a8:22,s8:22,rs6:27,rs7:27},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:28,s7:28,a8:28,s8:28,rs6:33,rs7:33},
        notes:"Maximum fuel flow for 900+ HP builds (~14mm ID). Standard on SRM850 and SRM1000 kits. Required if running dual port injection or very high E85 demand. Professional install recommended for proper routing.",
        difficulty:"Professional",
        pros:["Maximum flow capacity","Standard on SRM1000","Required at 900+ HP"],cons:["Overkill below 900 HP","Professional routing recommended"] },
    ]
  },

  // ── INTAKE ────────────────────────────────────────────────────────────
  {
    id:"cai", cat:"Intake", name:"Cold Air / High-Flow Intake",
    desc:"Improves airflow and charge temps. Unlocks tune headroom. High-flow intakes pair best with an upgraded intercooler.",
    tag:"SOUNDS GREAT", requires:[], recommends:["ecu_s1","intercooler"], conflicts:[],
    variants:[
      { id:"ie_cai", buyUrl:"https://performancebyie.com/collections/cold-air-intake-systems/products/ie-carbon-fiber-intake-system-for-audi-c7-c7-5-s6",    brand:"IE",        label:"Carbon Fiber Intake",   price:649, rating:4.9,
        hp:{a6_20t:12,a6_30t:10,a7_20t:12,a7_30t:10,s6:16,s7:16,a8:16,s8:17,rs6:18,rs7:18},
        torque:{a6_20t:12,a6_30t:10,a7_20t:12,a7_30t:10,s6:14,s7:14,a8:14,s8:16,rs6:18,rs7:18},
        notes:"Full carbon housing. Best IAT reduction available.", difficulty:"DIY Friendly",
        pros:["Best IATs","Carbon aesthetics"],cons:["Most expensive intake"] },
      { id:"awe_cai", buyUrl:"https://www.awe-tuning.com/products/audi-c7-s6-s7-4-0t-carbon-intake",   brand:"AWE",       label:"AirGate Intake",        price:449, rating:4.7,
        hp:{a6_20t:10,a6_30t:8,a7_20t:10,a7_30t:8,s6:13,s7:13,a8:13,s8:14,rs6:15,rs7:15},
        torque:{a6_20t:10,a6_30t:8,a7_20t:10,a7_30t:8,s6:12,s7:12,a8:12,s8:13,rs6:14,rs7:14},
        notes:"No-MAF design. Stage 2 favorite. Great sound.", difficulty:"DIY Friendly",
        pros:["No MAF concerns","Easy install","Great sound"],cons:["Slightly lower peak than IE"] },
      { id:"eventuri", buyUrl:"https://www.eventuri.net/product/audi-c7-rs6-rs7/",  brand:"Eventuri",  label:"Carbon Intake System",  price:899, rating:4.9,
        hp:{a6_20t:14,a6_30t:12,a7_20t:14,a7_30t:12,s6:18,s7:18,a8:18,s8:20,rs6:22,rs7:22},
        torque:{a6_20t:14,a6_30t:12,a7_20t:14,a7_30t:12,s6:17,s7:17,a8:17,s8:18,rs6:20,rs7:20},
        notes:"Full carbon with heat shield. Show-car quality. Best overall flow.", difficulty:"DIY Friendly",
        pros:["Best flow","Heat shielded","Show quality"],cons:["Premium price"] },
      { id:"ecs_cai", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Engine/Intake/Air_Intakes/",   brand:"ECS Tuning",label:"Performance Intake",    price:329, rating:4.5,
        hp:{a6_20t:8,a6_30t:7,a7_20t:8,a7_30t:7,s6:11,s7:11,a8:11,s8:12,rs6:13,rs7:13},
        torque:{a6_20t:8,a6_30t:7,a7_20t:8,a7_30t:7,s6:10,s7:10,a8:10,s8:11,rs6:12,rs7:12},
        notes:"Best-value direct-fit kit. Good for Stage 1 builds on budget.", difficulty:"DIY Friendly",
        pros:["Best price","Direct-fit"],cons:["Lower peak gains"] },
      { id:"tgk_4in", buyUrl:"https://tgkmotorsport.com/products/tgk-motorsport-audi-4-0t-intake-system-4-conversion-audi-c7-c7-5-s6-s7-rs6-rs7",   brand:"TGK Motorsport", label:"4\" Merged Inlet Intake", short:"TGK 4\"", price:399, rating:4.9,
        hp:{a6_20t:11,a6_30t:9,a7_20t:11,a7_30t:9,s6:15,s7:15,a8:15,s8:16,rs6:17,rs7:17},
        torque:{a6_20t:11,a6_30t:9,a7_20t:11,a7_30t:9,s6:13,s7:13,a8:13,s8:15,rs6:17,rs7:17},
        notes:"4.0T-specific design. Single 4\" merged inlet feeds both turbos from one filter. 3D-scanned for perfect fitment. Extremely loud induction noise — the most aggressive intake sound on the platform. Pairs naturally with TGK BOV. Highly reviewed for sound and performance data. Available with OEM airbox conversion or open air filter.", difficulty:"DIY Friendly",
        pros:["Loudest induction sound","Perfect C7 fitment","Strong community reviews","Pairs with TGK BOV"],cons:["Single-filter design not stealth","Backorder common"] },
      { id:"tgk_5in", buyUrl:"https://tgkmotorsport.com/products/tgk-motorsport-audi-4-0t-intake-system-4-to-5-conversion-c7-c7-5-s6-s7-rs6-rs7-copy",   brand:"TGK Motorsport", label:"5\" Conversion Kit (1000+HP)", short:"TGK 5\"", price:499, rating:4.8,
        hp:{a6_20t:13,a6_30t:11,a7_20t:13,a7_30t:11,s6:18,s7:18,a8:18,s8:20,rs6:22,rs7:22},
        torque:{a6_20t:13,a6_30t:11,a7_20t:13,a7_30t:11,s6:16,s7:16,a8:16,s8:18,rs6:20,rs7:20},
        notes:"Upgrade from TGK 4\" to 5\" filter system. 2,000+ CFM flow capacity. Future-proofs for turbo upgrades. Multi-layer pleated cotton filter. Supports 1000+ HP builds. Requires TGK 4\" intake first.", difficulty:"DIY Friendly",
        pros:["2000+ CFM","1000HP capable","Future-proof","Minimal restriction"],cons:["Requires TGK 4\" base first","Larger filter aesthetics"] },
      { id:"srm_intake", buyUrl:"https://sillyrabbitmotorsport.com/40tfsi-luftwaffe-cnc-intake.html", brand:"SRM", label:"2.5\" Luftwaffe Intake (C7)", short:"SRM 2.5\"",      price:595, rating:4.8,
        hp:{a6_20t:12,a6_30t:10,a7_20t:12,a7_30t:10,s6:16,s7:16,a8:16,s8:18,rs6:20,rs7:20},
        torque:{a6_20t:11,a6_30t:9,a7_20t:11,a7_30t:9,s6:14,s7:14,a8:14,s8:16,rs6:18,rs7:18},
        notes:"SRM Luftwaffe — the largest intake available for the C7 4.0T platform. Full 2.5\" intake runner all the way to the turbo inlet. 5-axis CNC machined inlets welded to mandrel-bent tubing. Drops inlet depression from 750 mbar (stock) to under 900 mbar, freeing 3-4 PSI at top end. 30-40 HP gains at redline per SRM spec. Core of the SRM850 and SRM1000 kits. Note: S8/D4 chassis uses a separate SRM 3\" dual intake ($895) due to different space constraints.", difficulty:"DIY Friendly",
        pros:["2.5\" full runner to turbo","3-4 PSI top-end gain","SRM ecosystem native","CNC 5-axis machined inlets"],cons:["C7 only — D4 S8 needs separate SKU","Less aggressive sound than TGK single-filter"] },
      { id:"srm_s8_intake", buyUrl:"https://sillyrabbitmotorsport.com/srm-s8-3inch-intakes.html", brand:"SRM", label:"3\" Dual Intake (S8 / D4)", short:"SRM 3\"",     price:895, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"SRM's D4 S8/A8 specific 3\" dual intake system. Dual 3\" inlets with 5-axis CNC machined inlets — the additional space in the D4 chassis allows larger individual runners vs the merged C7 design. REQUIRES Air-to-Air intercooler: the increased airflow from 3\" inlets pushes heat load beyond what the OEM air-to-water unit can manage at high power. Pair with SRM A2A IC and port injection for the full SRM ecosystem build.", difficulty:"DIY Friendly",
        pros:["Dual 3\" runners","D4 S8/A8 specific fitment","SRM ecosystem native"],cons:["D4 only — C7 uses 2.5\" Luftwaffe","⚠ Requires SRM A2A intercooler","Not a C7 fitment"] },
    ]
  },

  // ── BOV / DIVERTER VALVE ─────────────────────────────────────────────
  {
    id:"bov", cat:"Intake", name:"BOV / Blow-Off Valve Upgrade",
    desc:"Stock electronic diverter valves are a common boost leak source at high power. A mechanical BOV eliminates this and adds the classic turbo sound.",
    tag:null, requires:[], recommends:["cai"], conflicts:[],
    variants:[
      { id:"tgk_bov", buyUrl:"https://tgkmotorsport.com/products/tgk-motorsport-audi-4-0t-blow-off-valve-conversion-kit",   brand:"TGK Motorsport", label:"BOV Conversion Kit",   price:700, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Converts OEM electronic diverter valves to mechanical BOV. Uses factory vacuum and boost reference port — stays fully closed under boost, eliminates boost leaks. Removes recirculation noise and replaces with full BOV sound. 5.0/5.0 rating across 14 reviews. Easy install. Pairs perfectly with TGK intake for maximum induction theater.", difficulty:"DIY Friendly",
        pros:["Eliminates boost leaks","Full BOV sound","Easy install","Pairs with TGK intake"],cons:["BOV sound — not for sleeper builds","Check MAF tuning compatibility"] },
      { id:"gfb_dv", buyUrl:"https://tgkmotorsport.com/products/go-fast-bits-dv-diverter-valves-dual",    brand:"GFB",            label:"DV+ Diverter Valve",   price:89,  rating:4.6,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Budget drop-in upgrade. Replaces the OEM plastic diverter valve piston with a stronger unit. Retains OEM recirculation — no BOV sound. Eliminates the common plastic valve failure. Good first valve upgrade for stock-to-Stage 1 builds.", difficulty:"DIY Friendly",
        pros:["Budget option","Drop-in fit","Eliminates OEM failure","OEM sound retained"],cons:["No BOV sound","Not for high-boost applications"] },
    ]
  },

  // ── EXHAUST ───────────────────────────────────────────────────────────
  {
    id:"downpipe", cat:"Exhaust", name:"High-Flow Downpipe",
    desc:"100% of leaderboard builds run catless. Required for Stage 2 and turbo builds.",
    tag:"UNIVERSAL", requires:[], recommends:["ecu_s2","catback"], conflicts:[],
    variants:[
      { id:"awe_dp", buyUrl:"https://www.awe-tuning.com/products/awe-tuning-s6-4-0t-track-touring-exhaust-suite",     brand:"AWE",      label:"Tuning DP",          price:849, rating:4.8,
        hp:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:25,rs6:28,rs7:28},
        torque:{a6_20t:19,a6_30t:16,a7_20t:19,a7_30t:16,s6:27,s7:27,a8:27,s8:30,rs6:33,rs7:33},
        notes:"304 SS. Optional resonated version available.", difficulty:"Professional",
        pros:["304 SS","Optional resonated","Great fitment"],cons:["No cat option"] },
      { id:"milltek_dp", buyUrl:"https://www.milltekcorp.com/search?q=RS6+C7+downpipe", brand:"Milltek",  label:"Sport HFC DP",       price:895, rating:4.7,
        hp:{a6_20t:14,a6_30t:11,a7_20t:14,a7_30t:11,s6:19,s7:19,a8:19,s8:22,rs6:24,rs7:24},
        torque:{a6_20t:17,a6_30t:14,a7_20t:17,a7_30t:14,s6:24,s7:24,a8:24,s8:26,rs6:29,rs7:29},
        notes:"HFC option for emissions areas. Polished flanges. UK-made.", difficulty:"Professional",
        pros:["HFC option","Premium finish"],cons:["Slightly less peak vs catless"] },
      { id:"ie_dp", buyUrl:"https://ctsturbo.com/product/cts-turbo-audi-c7-c7-5-s6-s7-rs7-4-0t-cast-downpipe-set/",      brand:"CTS Turbo",       label:"4.0T Cast Downpipe Set",    price:1400, rating:4.8,
        hp:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:24,rs6:27,rs7:27},
        torque:{a6_20t:18,a6_30t:15,a7_20t:18,a7_30t:15,s6:26,s7:26,a8:26,s8:28,rs6:31,rs7:31},
        notes:"Cast stainless set for C7/C7.5 S6/S7/RS7. Deletes the OEM crossover and includes O2 harness extensions. Offered as a high-flow-cat set or a catless race set, 1,399.99 USD at CTS. Replaces a previously listed IE downpipe — Integrated Engineering does not make a C7 4.0T downpipe.", difficulty:"Professional",
        pros:["Cast stainless","Deletes OEM crossover","Catted or catless set","O2 extensions included"],cons:["Race set is off-road only","Pricier than budget options"] },
      { id:"ecs_dp", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Exhaust/Performance/Downpipe/",     brand:"ECS Tuning",label:"Catless Race DP",   price:649, rating:4.5,
        hp:{a6_20t:14,a6_30t:11,a7_20t:14,a7_30t:11,s6:19,s7:19,a8:19,s8:22,rs6:24,rs7:24},
        torque:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:23,s7:23,a8:23,s8:26,rs6:28,rs7:28},
        notes:"Lowest price catless option. Good entry point for Stage 2 budget builds.", difficulty:"Professional",
        pros:["Lowest price","304 SS"],cons:["Less refinement than IE/AWE"] },
      { id:"arm_dp", buyUrl:"https://armmotorsports.com/products/audi-4-0t-downpipes-s6-s7-s8-rs7",     brand:"ARM Motorsports", label:"Catless Race DP", price:699, rating:4.8,
        hp:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:25,rs6:28,rs7:28},
        torque:{a6_20t:20,a6_30t:17,a7_20t:20,a7_30t:17,s6:30,s7:30,a8:30,s8:33,rs6:36,rs7:36},
        notes:"Verified 37whp / 42wtq on dyno per ARM spec. Same-side design eliminates OEM crossover routing — shorter path, less restriction. 4.4\"×3\" collector on OEM 5-bolt flange. Compatible with all turbo upgrades. Built-in stainless flex sections. Lifetime warranty.", difficulty:"Professional",
        pros:["Verified 37whp/42wtq","Same-side design","Lifetime warranty","Turbo upgrade compatible"],cons:["Catless — check local laws","A8/S8 need extension pieces"] },
    ]
  },
  {
    id:"resx", cat:"Exhaust", name:"Resonator Delete + X-Pipe",
    desc:"Budget exhaust upgrade. Removes factory resonator, adds X-pipe for exhaust pulse balancing. Deep aggressive tone for a fraction of a cat-back cost.",
    tag:"SOUND MOD", requires:[], recommends:[], conflicts:[],
    variants:[
      { id:"034_resx", buyUrl:"https://www.034motorsport.com/res-x-resonator-delete-and-x-pipe-c7-c7-5-audi-s6-4-0tt.html",  brand:"034 Motorsport", label:"Res-X Resonator Delete", price:349, rating:4.7,
        hp:{a6_20t:3,a6_30t:3,a7_20t:3,a7_30t:3,s6:5,s7:5,a8:5,s8:6,rs6:6,rs7:6},
        torque:{a6_20t:3,a6_30t:3,a7_20t:3,a7_30t:3,s6:5,s7:5,a8:5,s8:6,rs6:6,rs7:6},
        notes:"034 Motorsport C7 S6 specific. Bolt-in no-weld installation. Removes heavy factory resonator and adds X-pipe to balance exhaust pulses. Deeper, more aggressive note with no noticeable drone at cruise. Fraction of cat-back price. Good first exhaust mod before committing to a full cat-back.", difficulty:"DIY Friendly",
        pros:["No-weld bolt-in","Budget-friendly","No drone","Noticeably deeper sound"],cons:["C7 S6 fitment — confirm RS7 fitment separately","Less dramatic than full cat-back"] },
    ]
  },
  {
    id:"catback", cat:"Exhaust", name:"Cat-Back Exhaust",
    desc:"Sound and flow improvement after the cats. Pairs with any downpipe.",
    tag:"SOUND MOD", requires:[], recommends:["downpipe"], conflicts:[],
    variants:[
      { id:"awe_cb", buyUrl:"https://www.awe-tuning.com/products/awe-tuning-s6-4-0t-track-touring-exhaust-suite",      brand:"AWE",        label:"Touring Edition",    price:1749, rating:4.8,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        notes:"Drone-free highway. Great WOT sound. Lifetime warranty.", difficulty:"Professional",
        pros:["No drone","Lifetime warranty"],cons:["Not the most aggressive"] },
      { id:"milltek_cb", buyUrl:"https://www.milltekcorp.com/non-resonated-non-valved-cat-back-for-products-audi-s6-4.0-tfsi-c7-quattro-2012-to-2018products-audi/p3274",  brand:"Milltek",    label:"Non-Resonated", short:"Milltek non-res",      price:1950, rating:4.7,
        hp:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:9,s7:9,a8:9,s8:10,rs6:11,rs7:11},
        torque:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:9,s7:9,a8:9,s8:10,rs6:11,rs7:11},
        notes:"Aggressive tone. Some highway drone. Premium UK finish.", difficulty:"Professional",
        pros:["More aggressive","Premium finish"],cons:["Highway drone possible"] },
      { id:"milltek_res", buyUrl:"https://www.milltekcorp.com/non-resonated-non-valved-cat-back-for-products-audi-s6-4.0-tfsi-c7-quattro-2012-to-2018products-audi/p3274", brand:"Milltek",    label:"Resonated", short:"Milltek res",          price:1799, rating:4.6,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        notes:"Quieter daily option. UK tone without drone. Good for street builds.", difficulty:"Professional",
        pros:["No drone","UK quality"],cons:["Less aggressive than non-res"] },
      { id:"akra_cb", buyUrl:"https://www.akrapovic.com/en/car/product/14915/Audi/S6-Avant-Limousine-C7/2017",     brand:"Akrapovič",  label:"Slip-On Titanium",   price:2800, rating:4.9,
        hp:{a6_20t:7,a6_30t:6,a7_20t:7,a7_30t:6,s6:11,s7:11,a8:11,s8:12,rs6:13,rs7:13},
        torque:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:10,s7:10,a8:10,s8:11,rs6:12,rs7:12},
        notes:"Titanium. Valve-controlled sound. OEM+ aesthetics.", difficulty:"Professional",
        pros:["Titanium","Sound valve","Prestige brand"],cons:["Highest price"] },
      { id:"ecs_cb", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Exhaust/Performance/Cat_Back/ECS/",      brand:"ECS Tuning", label:"Valved Cat-Back",    price:1199, rating:4.4,
        hp:{a6_20t:5,a6_30t:4,a7_20t:5,a7_30t:4,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        torque:{a6_20t:5,a6_30t:4,a7_20t:5,a7_30t:4,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        notes:"Valved — quiet or loud via OEM button. Best value for sound control.", difficulty:"Professional",
        pros:["Valved control","Best price for valved"],cons:["Valve longevity concerns"] },
    ]
  },

  // ── COOLING (oil only — intercooler moved to its own category) ───────
  {
    id:"oil_cooler", cat:"Cooling", name:"Upgraded Oil Cooler",
    desc:"Reduces oil temps on track. Essential for Stage 3 builds.",
    tag:"TRACK", requires:[], recommends:["turbo_upgrade"], conflicts:[],
    variants:[
      { id:"mishimoto_oc", buyUrl:"https://www.mishimoto.com/transmission-oil-coolers/oil-cooler-kits.html", brand:"Mishimoto", label:"Oil Cooler Kit", price:349, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Bolt-on. Drops oil temps 20-30°F. Anodized fittings included.", difficulty:"DIY Friendly",
        pros:["Bolt-on","Great temp drop","Affordable"],cons:["No HP gain"] },
    ]
  },

  // ── MANIFOLDS ─────────────────────────────────────────────────────────
  {
    id:"manifolds", cat:"Manifolds", name:"Upgraded Manifolds",
    desc:"SRM manifolds appear on 7 of 10 top 60-130 builds. Critical for port injection and W2A IC integration.",
    tag:"LEADERBOARD MUST", requires:["turbo_upgrade"], recommends:["port_inj","srm_ic"], conflicts:[],
    variants:[
      { id:"srm_mani", buyUrl:"https://sillyrabbitmotorsport.com/turbochargers/",  brand:"SRM",     label:"Upgraded Exhaust Manifolds + Turbine Housing", price:1395, rating:5.0,
        hp:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:50,s7:50,a8:50,s8:52,rs6:55,rs7:55},
        torque:{a6_20t:30,a6_30t:27,a7_20t:30,a7_30t:27,s6:60,s7:60,a8:60,s8:62,rs6:65,rs7:65},
        notes:"Drop-in replacement for the highly restrictive OEM manifolds. SRM states 50+ HP gains depending on setup. Fixes the cylinder 5 misfire caused by excessive exhaust backpressure (EMAP). Compatible with factory downpipe. Required for all SRM turbo kits (SRM850 and SRM1000). Appears on 7 of 10 top leaderboard 60-130 builds.", difficulty:"Professional",
        pros:["$1,395 — best value manifold","Fixes cyl 5 misfire","50+ HP gain","Factory DP compatible"],cons:["Requires tuner recalibration for full gains","Professional install required"] },
      { id:"klassen_mani", buyUrl:"https://klasen-motors.com/",brand:"Klassen", label:"Klassen Manifolds",      price:2800, rating:4.7,
        hp:{a6_20t:20,a6_30t:18,a7_20t:20,a7_30t:18,s6:38,s7:38,a8:38,s8:43,rs6:48,rs7:48},
        torque:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:48,s7:48,a8:48,s8:53,rs6:58,rs7:58},
        notes:"Leaderboard #3 (Skip Hickey, 4.71s). Strong alternative to SRM. Used on D4.5 S8 builds.", difficulty:"Professional",
        pros:["Leaderboard proven","Strong D4/S8 fitment"],cons:["Less common than SRM"] },
      { id:"fra_mani", buyUrl:"",   brand:"FRA",     label:"FRA Manifolds",           price:2600, rating:4.6,
        hp:{a6_20t:18,a6_30t:16,a7_20t:18,a7_30t:16,s6:35,s7:35,a8:35,s8:40,rs6:44,rs7:44},
        torque:{a6_20t:22,a6_30t:20,a7_20t:22,a7_30t:20,s6:44,s7:44,a8:44,s8:49,rs6:54,rs7:54},
        notes:"Leaderboard #5 (Neil Otis, 4.96s). FRA manifolds used on self-tuned build.", difficulty:"Professional",
        pros:["Leaderboard proven","Good value vs SRM"],cons:["Smaller ecosystem"] },
    ]
  },

  // ── DRIVETRAIN ────────────────────────────────────────────────────────
  {
    id:"dsg_tune", cat:"Drivetrain", name:"DSG / S-Tronic Tune",
    desc:"Raises torque limits, tightens shifts, enables launch control.",
    tag:"FEEL IT", requires:[], recommends:["ecu_s1"], conflicts:[],
    variants:[
      { id:"apr_dsg", buyUrl:"https://www.goapr.com/products/software/tcu_upgrade/parts/TCU-DL501-MLB",  brand:"APR",       label:"DSG Tune",        price:399, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Launch control, faster shifts. Best with APR engine tune.", difficulty:"Plug & Play",
        pros:["Launch control","Fast shifts"],cons:["APR tune preferred"] },
      { id:"uni_dsg", buyUrl:"https://store.ngpracing.com/products/unitronic-audi-c7-c7-5-s6-s7-4-0t-s-tronic-performance-tcu-software",  brand:"Unitronic", label:"DQ500 Stage 1",   price:429, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Highest torque limit raise. Pairs well with Unitronic engine tune.", difficulty:"Plug & Play",
        pros:["Highest TQ limit","Unitronic synergy"],cons:["Unitronic tune preferred"] },
    ]
  },

  // ── SUSPENSION ────────────────────────────────────────────────────────
  {
    id:"coilovers", cat:"Suspension", name:"Coilover Kit",
    desc:"Adjustable height and damping. Transforms handling and stance.",
    tag:"HANDLING", requires:[], recommends:["sway_bars","alignment"], conflicts:[],
    variants:[
      { id:"kw_v3", buyUrl:"https://store.ngpracing.com/products/kw-coilover-kit-v3-audi-a6-c7-4g",      brand:"KW",       label:"Variant 3",      price:2249, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Independent compression + rebound. German. Daily + track. Linked to the C7/4G kit at New German Performance — KW's own site only resolves to a geo-redirected homepage. Confirm the exact part number for your trim (S6/S7 vs A6/A7) before ordering.", difficulty:"Professional",
        pros:["Fully adjustable","Lifetime warranty"],cons:["Expensive"] },
      { id:"bilstein_b16", buyUrl:"https://www.cloud9ab.com/products/audi-14-18-rs7-13-18-s7-b16-pss10-coilover-kit-bil48-221832",brand:"Bilstein",label:"B16 Dynamic",    price:1899, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Monotube. Excellent ride quality. Less complex than KW V3.", difficulty:"Professional",
        pros:["Great ride","Value vs KW"],cons:["Less adjustment range"] },
    ]
  },
  {
    id:"sway_bars", cat:"Suspension", name:"Upgraded Sway Bars",
    desc:"Reduces body roll. Best combined with coilovers.", tag:null,
    requires:[], recommends:["coilovers"], conflicts:[],
    variants:[
      { id:"whiteline_sb", buyUrl:"https://www.whiteline.com.au/products/vehicle/audi",brand:"Whiteline",label:"Adjustable Set", price:599, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"3-position adjustable. Front and rear set.", difficulty:"DIY Friendly",
        pros:["Adjustable","Front+rear"],cons:["Bushing wear over time"] },
      { id:"034_rsb", buyUrl:"https://www.034motorsport.com/adjustable-solid-rear-sway-bar-b8-b8-5-audi-q5-sq5-c7-c7-5-a6-s6-rs6-a7-s7-rs7.html",   brand:"034 Motorsport", label:"Adjustable Solid Rear Sway Bar", price:395, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"25.4mm single-piece spring steel rear bar for C7/C7.5 S6/RS6/S7/RS7. Designed to work with stock front sway bar — adding a stiffer front bar actually worsens understeer on this platform. Eliminates understeer and body roll, greatly improves turn-in and off-throttle oversteer. Street and track tested on multiple C7 chassis. Adjustable stiffness settings.", difficulty:"DIY Friendly",
        pros:["25.4mm spring steel","Works with stock front bar","Adjustable","C7 track tested"],cons:["Rear only — no front bar needed","May increase rear grip in wet"] },
    ]
  },
  {
    id:"motor_mounts", cat:"Drivetrain", name:"Upgraded Motor Mounts",
    desc:"OEM motor mounts are hydraulic fluid-filled and wear out. Upgraded mounts reduce drivetrain slop and improve throttle response without excessive NVH.",
    tag:null, requires:[], recommends:[], conflicts:[],
    variants:[
      { id:"034_mm", buyUrl:"https://www.034motorsport.com/motor-mount-street-density-c7-c7-5-audi-s6-s7-rs7-and-d4-a8-s8-4-0t.html",    brand:"034 Motorsport", label:"Street Density Motor Mounts", price:449, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"034 Motorsport C7 4.0T street density motor mounts. 3+ years of testing and multiple revisions per 034. Void-free, fluid-free high-durometer rubber — eliminates leakage and collapse of OEM units. Cast aluminum bodies using OEM production techniques. Plug-and-play electronics (emulators). May produce a soft VCDS code — does not trigger CEL. Not an easy DIY on the 4.0T.", difficulty:"Professional",
        pros:["Eliminates OEM fluid failure","Plug-and-play electronics","No CEL","OEM fit/finish"],cons:["Not a DIY install on 4.0T","Soft VCDS code possible","Slightly firmer feel vs OEM"] },
    ]
  },
  {
    id:"alignment", cat:"Suspension", name:"Performance Alignment",
    desc:"Required after any suspension mod.", tag:"REQUIRED",
    requires:["coilovers"], recommends:[], conflicts:[],
    variants:[
      { id:"align_std", buyUrl:"", brand:"Shop", label:"4-Wheel + Corner Balance", price:250, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Mandatory after coilover install.", difficulty:"Professional",
        pros:["Tire life","Safety"],cons:["Recurring cost"] },
    ]
  },

  // ── BRAKES ────────────────────────────────────────────────────────────
  {
    id:"brake_pads", cat:"Brakes", name:"Performance Brake Pads",
    desc:"First brake upgrade on any C7.", tag:"START HERE",
    requires:[], recommends:[], conflicts:[],
    variants:[
      { id:"hawk_hps", buyUrl:"https://jhmotorsports.com/front-brake-pads-hawk-hps-street-for-400mm-c7-s6-s7-and-d4-a8-s8.html",  brand:"Hawk",  label:"HPS 5.0",       price:189, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Best street/sport balance. Low dust. Good cold bite.", difficulty:"DIY Friendly",
        pros:["Low dust","Cold bite","Easy install"],cons:["Not for track"] },
      { id:"pagid_rs", buyUrl:"https://www.vagbremtechnic.com/pagid-performance-brake-pads-a6-s6-rs6-c7-click-for-options/",  brand:"Pagid", label:"RS 4-2 Track",  price:380, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Motorsport compound. Needs heat. Track only.", difficulty:"DIY Friendly",
        pros:["Best fade resistance","True track compound"],cons:["Cold bite poor","Track only"] },
    ]
  },
  {
    id:"big_brake", cat:"Brakes", name:"Big Brake Kit",
    desc:"Required for consistent stopping at 500+ whp.", tag:"SAFETY",
    requires:[], recommends:["ecu_s2"], conflicts:[],
    variants:[
      { id:"stoptech_bbk", buyUrl:"https://www.achtuning.com/?s=stoptech",brand:"StopTech",  label:"Trophy Sport 380", price:2999, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"380mm 6-piston front. Best value full BBK. NOTE: stoptech.com serves an invalid TLS certificate, so this links to Achtuning, a StopTech dealer. A C7 S6/S7-specific Trophy Sport application could not be confirmed — verify fitment before ordering.", difficulty:"Professional",
        pros:["380mm rotors","6-piston","Best value"],cons:["Check wheel clearance"] },
      { id:"brembo_bbk", buyUrl:"https://www.vividracing.com/brembo-drilled-front-big-brake-kit-8piston-for-audi-rs7s6s7-20132018-p-152460269.html",  brand:"Brembo",    label:"GT 6-Pot Kit",     price:3800, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"The benchmark. 6-piston. Excellent modulation.", difficulty:"Professional",
        pros:["Brand benchmark","Excellent modulation"],cons:["Highest price"] },
    ]
  },
  // ── INTERCOOLER (A2A upgrades — OEM 4.0T runs air-to-water stock) ────
  {
    id:"intercooler", cat:"Intercooler", name:"Intercooler Upgrade",
    desc:"The OEM 4.0T runs a stock air-to-water unit. Every serious build replaces it. SRM's A2A conversion dominates the leaderboard.",
    tag:"RELIABILITY", requires:[], recommends:["ecu_s2"], conflicts:[],
    variants:[
      { id:"srm_a2a", buyUrl:"https://sillyrabbitmotorsport.com/air-to-air-intercooler-for-4-0t.html",    brand:"SRM",       label:"A2A Intercooler (CSF Core)",  price:2995, rating:5.0,
        hp:{a6_20t:18,a6_30t:15,a7_20t:18,a7_30t:15,s6:25,s7:25,a8:25,s8:28,rs6:30,rs7:30},
        torque:{a6_20t:20,a6_30t:17,a7_20t:20,a7_30t:17,s6:28,s7:28,a8:28,s8:32,rs6:35,rs7:35},
        notes:"Converts OEM air-to-water to full air-to-air. CSF core: 510mm×380mm×90mm (20\"×15\"×3.5\"). Billet end tanks TIG-welded in-house. Lowest IATs over ambient, fastest recovery times. Appears on top leaderboard runs. Note: loses night vision on C7 (not S8).", difficulty:"Professional",
        pros:["Best IAT recovery","Leaderboard standard","Replaces failure-prone OEM unit","Integrates port injection"],cons:["$2,995 price point","Loses C7 night vision","10-day lead time"] },
      { id:"sean_east_ic", buyUrl:"", brand:"Sean East", label:"A2A + Chiller System",      price:3200, rating:4.9,
        hp:{a6_20t:19,a6_30t:16,a7_20t:19,a7_30t:16,s6:26,s7:26,a8:26,s8:29,rs6:32,rs7:32},
        torque:{a6_20t:21,a6_30t:18,a7_20t:21,a7_30t:18,s6:30,s7:30,a8:30,s8:34,rs6:37,rs7:37},
        notes:"Leaderboard #5 (Neil Otis, 4.96s). Sean East's full A2A system with an active chiller. Best sustained IATs under back-to-back pulls. Preferred for roll racing and track days.", difficulty:"Professional",
        pros:["Best sustained IATs","Active chiller included","Leaderboard proven"],cons:["Highest IC price","Larger footprint"] },
      { id:"ie_fmic", buyUrl:"https://performancebyie.com/collections/intercooler-systems",    brand:"IE",        label:"Front Mount A2A FMIC",        price:949,  rating:4.9,
        hp:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:24,rs6:27,rs7:27},
        torque:{a6_20t:19,a6_30t:16,a7_20t:19,a7_30t:16,s6:26,s7:26,a8:26,s8:29,rs6:32,rs7:32},
        notes:"Best-value front-mount A2A for C7. Largest available A2A core. Solid Stage 2 choice for builds not running full SRM ecosystem.", difficulty:"Professional",
        pros:["Best A2A value","Large core","No night vision loss"],cons:["Less recovery speed than SRM A2A at high RPM"] },
      { id:"ecs_fmic", buyUrl:"https://www.ecstuning.com/b-ecs-parts/ecs-tuning-c7-c75-s6-air-to-air-intercooler-kit/012711lakt/",   brand:"ECS Tuning",label:"Competition A2A FMIC",        price:699,  rating:4.5,
        hp:{a6_20t:14,a6_30t:11,a7_20t:14,a7_30t:11,s6:19,s7:19,a8:19,s8:22,rs6:24,rs7:24},
        torque:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:25,rs6:28,rs7:28},
        notes:"Budget-friendly A2A option. Direct fit, no cutting. Good for Stage 1–2 daily builds watching budget.", difficulty:"Professional",
        pros:["Best price A2A","Direct fit","Stage 2 capable"],cons:["Smaller core than SRM/IE","Less effective at 600+whp"] },
      { id:"wagner_fmic", buyUrl:"https://www.wagner-tuning.com/product/audi/audi-rs6-c7-typ-4g/performance-ladeluftkuehler-kit-fuer-audi-rs6-c7-4-0-biturbo-200001193.html", brand:"Wagner",   label:"Competition A2A FMIC",        price:1099, rating:4.8,
        hp:{a6_20t:16,a6_30t:13,a7_20t:16,a7_30t:13,s6:22,s7:22,a8:22,s8:24,rs6:27,rs7:27},
        torque:{a6_20t:18,a6_30t:15,a7_20t:18,a7_30t:15,s6:25,s7:25,a8:25,s8:28,rs6:30,rs7:30},
        notes:"German EVO core A2A. Excellent consistency on track days. Middle-ground between IE and SRM in price and performance.", difficulty:"Professional",
        pros:["EVO core","Track tested","European engineering"],cons:["Pricier than IE","Not SRM level"] },
    ]
  },

  // ── DIFFERENTIAL ──────────────────────────────────────────────────────
  {
    id:"diff", cat:"Differential", name:"Differential Upgrade",
    desc:"Stock open diff loses torque to the spinning wheel. An LSD keeps both rear wheels working — critical for launches and corner exit.",
    tag:"TRACTION", requires:[], recommends:[], conflicts:[],
    variants:[
      { id:"jxb_wavetrac", buyUrl:"https://www.jxbperformance.com/products/p/jxb-retrofitted-wavetrac-rear-limited-slip-differential-for-audi-b8-s4/s5-and-c7-s6/s7", brand:"JXB Performance", label:"Retrofitted Wavetrac LSD", price:2299, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"The ONLY true rear LSD available for C7 S6/S7 and RS6/RS7. JXB retrofits a Wavetrac helical unit into your OEM diff housing. No clutch packs — pure gear-based. No NVH, no noise. Fits diff codes MNB (C7 S6/S7) and NPR (C7 RS6/RS7, D4 A8/S8). Sport Diff owners must code out Sport Diff via VCDS before removal. From $2,299.99 (send-in) — higher if JXB sources the diff.", difficulty:"Professional",
        pros:["Only C7 rear LSD option","No NVH/noise","Helical — no clutch wear","Street and drag"],cons:["Must send in your diff","Sport Diff needs VCDS coding first","Premium price"] },
      { id:"peloquin", buyUrl:"https://store.ngpracing.com/collections/vendors?q=peloquins",   brand:"Peloquin",  label:"Torque Biasing Diff",        price:1199, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Helical torque-biasing design. Smoothest street engagement of any LSD. Best for daily drivers who want improved traction without noise or clutch-type harshness.", difficulty:"Professional",
        pros:["Smoothest engagement","No noise","Great daily driver"],cons:["Less aggressive than JXB Wavetrac","Lower locking force"] },
      { id:"os_giken", buyUrl:"https://osgikenusa.com/collections/clutch1",   brand:"OS Giken",  label:"Triple Plate Clutch LSD",    price:2200, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Japanese motorsport clutch-type LSD. Triple plate design delivers maximum locking force. Track and drag strip only — too aggressive for daily street use. Requires periodic clutch pack service.", difficulty:"Professional",
        pros:["Maximum locking force","Race proven","Motorsport heritage"],cons:["Not street friendly","Clutch packs need service","Requires break-in period"] },
    ]
  },

  // ── TCU TUNE ──────────────────────────────────────────────────────────
  {
    id:"tcu_tune", cat:"Drivetrain", name:"TCU / ZF8 Transmission Tune",
    desc:"The ZF8HP automatic in S6/S7/RS6/RS7 has its own control unit. A TCU tune raises torque limits, sharpens shift speed, and enables launch control.",
    tag:"FEEL IT", requires:[], recommends:["ecu_s1"], conflicts:[],
    variants:[
      { id:"etspec_tcu", buyUrl:"https://sillyrabbitmotorsport.com/etspec-tcu-tune-audi-zf-8hp-or-continental-dl501.html", brand:"ET Spec",   label:"ZF8HP / DL501 TCU Tune",    price:399, rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"ET Spec is SRM's preferred TCU tuner. Covers both ZF8HP (S6/S7/RS6/RS7) and DL501 (S6/S7). Available as standalone or bundled with DS1 ECU tune at $1,299 combo. Appears on multiple leaderboard builds as the co-tune alongside Load Logic or C4.", difficulty:"Plug & Play",
        pros:["SRM preferred tuner","Leaderboard co-tune","ZF8+DL501 coverage","Bundle available"],cons:["Best value in DS1 combo","Remote tune process"] },
      { id:"apr_tcu", buyUrl:"https://www.goapr.com/products/software/tcu_upgrade/parts/TCU-DL501-MLB",  brand:"APR",       label:"ZF8 TCU Tune",                price:499, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Most popular ZF8HP TCU tune for street builds. Launch control, faster shifts, raised torque limits. Best paired with APR engine tune.", difficulty:"Plug & Play",
        pros:["Launch control","Fast shifts","APR ECU synergy","Largest community"],cons:["APR engine tune preferred","ZF8 only"] },
      { id:"uni_tcu", buyUrl:"https://www.urotuning.com/products/unitronic-c7-c7-5-audi-s6-s7-4-0t-tcu-upgrade",  brand:"Unitronic", label:"ZF8 TCU Stage 1",              price:449, rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Aggressive ZF8HP mapping, highest torque limit raise of OTS options. Pairs best with Unitronic engine tune.", difficulty:"Plug & Play",
        pros:["Highest TQ limit OTS","Unitronic synergy","Aggressive shifts"],cons:["Unitronic engine tune preferred"] },
      { id:"gone_tcu", buyUrl:"",  brand:"Gone Sideways", label:"ZF8 Race TCU",            price:650, rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Race-focused ZF8 tune with full torque lockup and aggressive shift strategy. Designed for drag strip builds running 900+ whp.", difficulty:"Professional",
        pros:["Full lockup","Drag-optimized","Highest holding torque"],cons:["Harsh daily feel","Strip focused only"] },
      { id:"slavov_tcu", buyUrl:"https://sillyrabbitmotorsport.com/zf8-tcu-tune-audi-a8-s8-rs6-rs7.html", brand:"Slavov / SRM", label:"Slavov ZF8HP + DL501 TCU", price:899, rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"The only TCU tune covering both ZF8HP (RS6/RS7/A8/S8) and DL501 (S6/S7) platforms. Tuned by Slavov Performance, sold via Silly Rabbit Motorsport. Programmable WOT shift RPM (6200–7800 rpm in 400 rpm steps), 2nd-gear launch control, optimized clamping pressure, removed torque limits and abuse counters. First ZF8HP solution with programmable shift points per gear. Bundle with DS1 ECU for $1,795.", difficulty:"Plug & Play",
        pros:["Covers ZF8HP + DL501","Programmable shift RPM","2nd-gear launch control","DS1 bundle available"],cons:["ZF8HP launch RPM limited without TC mod","OBD cable required ($200 if not owned)"] },
    ]
  },

  // ── PORT INJECTION (expanded) ─────────────────────────────────────────
  {
    id:"port_inj_full", cat:"Fueling", name:"Port Injection System",
    desc:"9 of 10 leaderboard builds. Adds fuel ports to supplement direct injection at high power. Required above ~600whp on E-fuel.",
    tag:"LEADERBOARD MUST", requires:["ecu_custom"], recommends:["flex_fuel","manifolds"], conflicts:[],
    variants:[
      { id:"srm_port_kit", buyUrl:"https://sillyrabbitmotorsport.com/port-injection-4-0t-spacer-kit.html",  brand:"SRM",          label:"4.0T Port Injection Complete Kit", price:1495, rating:5.0,
        hp:{a6_20t:20,a6_30t:18,a7_20t:20,a7_30t:18,s6:40,s7:40,a8:40,s8:45,rs6:50,rs7:50},
        torque:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:50,s7:50,a8:50,s8:55,rs6:60,rs7:60},
        notes:"$1,495. Includes: 4x 1600cc injectors, SRM port fuel injector controller, wiring harness, and all lines. Integrates with SRM A2A IC kit using spacers (stock IC users need additional spacers). Enables 1000+ whp on ethanol or race gas by uncorking OEM DI fuel system limitations. Per SRM: 'port fuel uncorks power limitations of the OEM fuel system.' Dominant in leaderboard top 10.", difficulty:"Professional",
        pros:["$1,495 complete kit","1600cc injectors","1000+ whp capable","Works with stock IC (spacers)"],cons:["Requires custom ECU tune","SRM manifolds maximize port injection benefit"] },
      { id:"id1050_port", buyUrl:"https://injectordynamics.com/injectors/id1050-xds/",   brand:"Injector Dynamics",label:"ID1050x Port Kit", short:"ID1050x",   price:1400, rating:4.8,
        hp:{a6_20t:18,a6_30t:16,a7_20t:18,a7_30t:16,s6:36,s7:36,a8:36,s8:41,rs6:46,rs7:46},
        torque:{a6_20t:22,a6_30t:20,a7_20t:22,a7_30t:20,s6:45,s7:45,a8:45,s8:50,rs6:55,rs7:55},
        notes:"ID1050x injectors in a custom port setup. High-quality injectors with excellent data. Works with any manifold and tuner.", difficulty:"Professional",
        pros:["High quality injectors","Tuner agnostic","Good data/logging"],cons:["Custom fitting required","More shop time than SRM kit"] },
      { id:"nos_port", buyUrl:"https://nitrousoutlet.com/products/x-series-core-efi-nitrous-kit",      brand:"NOS / Nitrous Outlet", label:"Wet Nitrous + Port Combo", short:"Nitrous Outlet", price:900, rating:4.5,
        hp:{a6_20t:25,a6_30t:22,a7_20t:25,a7_30t:22,s6:50,s7:50,a8:50,s8:55,rs6:60,rs7:60},
        torque:{a6_20t:30,a6_30t:27,a7_20t:30,a7_30t:27,s6:60,s7:60,a8:60,s8:65,rs6:70,rs7:70},
        notes:"Leaderboard #1 (Miguel Romero) runs Port+NOS combo. Wet shot provides both fuel and charge cooling. High peak numbers but requires management.", difficulty:"Professional",
        pros:["Highest peak numbers","Charge cooling","Leaderboard #1 combo"],cons:["Nitrous management required","Not street practical","Bottle refills"] },
    ]
  },

  // ── EXHAUST (expanded brands) ─────────────────────────────────────────
  {
    id:"catback_full", cat:"Exhaust", name:"Cat-Back System",
    desc:"Full cat-back replacement. Choose your tone — quiet daily to full race aggression.",
    tag:"SOUND MOD", requires:[], recommends:["downpipe"], conflicts:[],
    variants:[
      { id:"awe_touring", buyUrl:"https://www.awe-tuning.com/products/awe-tuning-s6-4-0t-track-touring-exhaust-suite",   brand:"AWE",         label:"Touring Edition", short:"AWE Touring",          price:1749, rating:4.8,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        notes:"Drone-free highway tone. Loud under WOT. Chrome tips. AWE lifetime warranty.", difficulty:"Professional",
        pros:["No drone","Great WOT","Lifetime warranty"],cons:["Not most aggressive"] },
      { id:"awe_track", buyUrl:"https://www.awe-tuning.com/products/awe-tuning-s6-4-0t-track-touring-exhaust-suite",     brand:"AWE",         label:"Track Edition", short:"AWE Track",            price:1849, rating:4.9,
        hp:{a6_20t:6,a6_30t:6,a7_20t:6,a7_30t:6,s6:9,s7:9,a8:9,s8:10,rs6:12,rs7:12},
        torque:{a6_20t:6,a6_30t:6,a7_20t:6,a7_30t:6,s6:9,s7:9,a8:9,s8:10,rs6:12,rs7:12},
        notes:"More aggressive than Touring. Straight-through resonators. Loud daily but incredible under load.", difficulty:"Professional",
        pros:["More aggressive than Touring","Better flow","Same warranty"],cons:["Louder daily"] },
      { id:"milltek_nonres", buyUrl:"https://www.milltekcorp.com/non-resonated-non-valved-cat-back-for-products-audi-s6-4.0-tfsi-c7-quattro-2012-to-2018products-audi/p3274", brand:"Milltek",    label:"Non-Resonated", short:"Milltek non-res",            price:1950, rating:4.7,
        hp:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:9,s7:9,a8:9,s8:10,rs6:11,rs7:11},
        torque:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:9,s7:9,a8:9,s8:10,rs6:11,rs7:11},
        notes:"Aggressive British tone. Some highway drone. Polished tips. UK-made quality.", difficulty:"Professional",
        pros:["Aggressive tone","Premium finish"],cons:["Highway drone possible"] },
      { id:"milltek_res", buyUrl:"https://www.milltekcorp.com/non-resonated-non-valved-cat-back-for-products-audi-s6-4.0-tfsi-c7-quattro-2012-to-2018products-audi/p3274",   brand:"Milltek",    label:"Resonated", short:"Milltek res",                price:1799, rating:4.6,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        notes:"Quieter daily UK tone. No drone. Best Milltek option for daily drivers.", difficulty:"Professional",
        pros:["No drone","UK quality"],cons:["Less aggressive"] },
      { id:"akra_slip", buyUrl:"https://www.akrapovic.com/en/car/product/14915/Audi/S6-Avant-Limousine-C7/2017",     brand:"Akrapovič",  label:"Slip-On Titanium",         price:2800, rating:4.9,
        hp:{a6_20t:7,a6_30t:6,a7_20t:7,a7_30t:6,s6:11,s7:11,a8:11,s8:12,rs6:13,rs7:13},
        torque:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:10,s7:10,a8:10,s8:11,rs6:12,rs7:12},
        notes:"Titanium construction. Valve-controlled sound. OEM+ appearance. Show-car and driver builds.", difficulty:"Professional",
        pros:["Titanium","Sound valve","Prestige"],cons:["Highest price"] },
      { id:"ecs_valved", buyUrl:"https://www.ecstuning.com/Audi-C7_S6-Quattro-4.0T/Exhaust/Performance/Cat_Back/ECS/",    brand:"ECS Tuning", label:"Valved Cat-Back",          price:1199, rating:4.4,
        hp:{a6_20t:5,a6_30t:4,a7_20t:5,a7_30t:4,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        torque:{a6_20t:5,a6_30t:4,a7_20t:5,a7_30t:4,s6:7,s7:7,a8:7,s8:8,rs6:9,rs7:9},
        notes:"Electronic valve — quiet mode for the neighborhood, open for the highway. Best price for a valved system.", difficulty:"Professional",
        pros:["Valved sound control","Budget valved option"],cons:["Valve longevity questions"] },
      { id:"remus_sport", buyUrl:"https://www.remus-exhausts.com/en/search/?q=RS6%20C7",   brand:"Remus",      label:"Sport Cat-Back",           price:1650, rating:4.6,
        hp:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        notes:"Austrian brand. Deep, bassy tone. Popular in Europe. Good stock-replacing system with slight growl.", difficulty:"Professional",
        pros:["Deep bassy tone","Austrian quality","Good value"],cons:["Less aggressive than Milltek Non-Res"] },
      { id:"capristo", buyUrl:"https://capristoexhaust.com/products/audi-s6-7-4g-valved-exhaust-with-mid-pipes-ces3",      brand:"Capristo",   label:"Valved Exhaust + MidPipes (CES3)",    price:3200, rating:4.8,
        hp:{a6_20t:7,a6_30t:6,a7_20t:7,a7_30t:6,s6:11,s7:11,a8:11,s8:12,rs6:13,rs7:13},
        torque:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:10,s7:10,a8:10,s8:11,rs6:12,rs7:12},
        notes:"Italian prestige brand. Valve-controlled with remote or OEM integration. Capristo lists this exact system for the C7 S6/S7 (CES3 valved exhaust with mid-pipes). Unique sound signature.", difficulty:"Professional",
        pros:["Italian prestige","Remote valve control","Unique sound"],cons:["Very expensive","Niche brand"] },
      { id:"eisenmann", buyUrl:"https://ind-distribution.com/collections/eisenmann",     brand:"Eisenmann",  label:"Sport Exhaust",            price:1850, rating:4.7,
        hp:{a6_20t:6,a6_30t:5,a7_20t:6,a7_30t:5,s6:9,s7:9,a8:9,s8:10,rs6:11,rs7:11},
        torque:{a6_20t:5,a6_30t:5,a7_20t:5,a7_30t:5,s6:8,s7:8,a8:8,s8:9,rs6:10,rs7:10},
        notes:"German precision. Aggressive tone with refinement. Popular on C7 S7/RS7 builds that want more note without being antisocial.", difficulty:"Professional",
        pros:["German precision","Aggressive but refined","Popular on C7"],cons:["Less brand recognition in US"] },
    ]
  },

  // ── TIRES ─────────────────────────────────────────────────────────────
  {
    id:"tires_street", cat:"Tires", name:"Street Performance Tires",
    desc:"The only mod that actually contacts the road. Tires determine how power gets to the ground.",
    tag:"CONTACT PATCH", requires:[], recommends:[], conflicts:["tires_drag"],
    variants:[
      { id:"ps4s", buyUrl:"https://www.tirerack.com/tires/michelin-pilot-sport-4s",          brand:"Michelin",   label:"Pilot Sport 4S", short:"Michelin PS4S",           price:320,  rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"The benchmark ultra-high-performance street tire. Best balance of dry grip, wet safety, and longevity. OEM on RS6/RS7. Per tire price.", difficulty:"DIY Friendly",
        pros:["Best all-round UHP","Excellent wet","Long life"],cons:["Not the most grip in dry","Premium price"] },
      { id:"cup2", buyUrl:"https://www.tirerack.com/tires/michelin-pilot-sport-cup-2",          brand:"Michelin",   label:"Pilot Sport Cup 2", short:"Michelin Cup 2",        price:420,  rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Street-legal track tire. Best dry grip of any street compound. Needs heat to come on. Marginal wet performance — not for rain.", difficulty:"DIY Friendly",
        pros:["Best dry grip","Incredible feel","Track capable"],cons:["Poor wet grip","Needs warmup","Short life"] },
      { id:"pss", buyUrl:"https://www.tirerack.com/tires/michelin-pilot-super-sport",           brand:"Michelin",   label:"Pilot Super Sport", short:"Michelin PSS",        price:280,  rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Previous gen Michelin flagship. Still excellent. Good value vs PS4S. Better cold weather performance than Cup 2.", difficulty:"DIY Friendly",
        pros:["Great value vs PS4S","Cold grip","Proven"],cons:["Older compound than PS4S"] },
      { id:"re71rs", buyUrl:"https://www.tirerack.com/tires/bridgestone-potenza-re-71rs",        brand:"Bridgestone",label:"Potenza RE-71RS",          price:260,  rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Autocross and track day favorite. Massive dry grip. Shorter life than PS4S. Cold tires feel like ice.", difficulty:"DIY Friendly",
        pros:["Incredible dry grip","Autocross proven","Lower price than Cup 2"],cons:["Short tread life","Bad cold grip","Poor wet"] },
      { id:"nt01", buyUrl:"https://www.tirerack.com/tires/nitto-nt01",          brand:"Nitto",      label:"NT01 R-Compound",          price:220,  rating:4.7,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"DOT R-compound. Grippiest street-legal option. Best for track days and time attacks where wet performance doesn't matter.", difficulty:"DIY Friendly",
        pros:["Maximum grip","Budget R-compound","Track proven"],cons:["Street safety concerns in wet","Loud","Very short life"] },
      { id:"ps5", buyUrl:"https://www.tirerack.com/tires/michelin-pilot-sport-5",           brand:"Michelin",   label:"Pilot Sport 5", short:"Michelin PS5",            price:300,  rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Newest Michelin UHP street tire. Better wet performance than PS4S. Improved cold weather. Good for daily drivers in varied climates.", difficulty:"DIY Friendly",
        pros:["Best wet grip","Improved cold perf","New compound"],cons:["Slightly less dry peak than PS4S"] },
    ]
  },
  {
    id:"tires_drag", cat:"Tires", name:"Drag / Roll Race Tires",
    desc:"Street tires lose to drag-specific compounds on a prepped surface. Required for sub-10s passes.",
    tag:"STRIP", requires:[], recommends:["diff"], conflicts:["tires_street"],
    variants:[
      { id:"m_t_et_street", buyUrl:"https://www.mickeythompsontires.com/drag-tires/et-street-s-s",  brand:"Mickey Thompson",label:"ET Street S/S",      price:280,  rating:4.9,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Street/strip radial. DOT legal. Most popular drag tire for C7 street builds. Hooks on street and prepped surface. Per tire price.", difficulty:"DIY Friendly",
        pros:["DOT legal","Street drivable","Hooks hard","Most popular"],cons:["Not for wet roads","Needs heat cycles"] },
      { id:"nitto_555r2", buyUrl:"https://www.tirerack.com/tires/nitto-nt555rii",    brand:"Nitto",      label:"555R2 Drag Radial",       price:260,  rating:4.8,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Strong competitor to M/T ET Street. Slightly better on cold pavement. Good for street-to-strip builds that see some daily use.", difficulty:"DIY Friendly",
        pros:["Cold street performance","DOT legal","Competitive grip"],cons:["Less prepped surface peak than M/T"] },
      { id:"hoosier_dr2", buyUrl:"https://shop.hoosiertire.com/racing-tires/drag-racing/",    brand:"Hoosier",    label:"A7 Drag Radial",          price:340,  rating:5.0,
        hp:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        torque:{a6_20t:0,a6_30t:0,a7_20t:0,a7_30t:0,s6:0,s7:0,a8:0,s8:0,rs6:0,rs7:0},
        notes:"Best drag radial grip available. What Miguel Romero (leaderboard #1, 4.10s) type builds use. Maximum hook on prepped surface. Not for street driving.", difficulty:"DIY Friendly",
        pros:["Maximum drag grip","Leaderboard-level builds","Best prepped surface"],cons:["Not street safe","Track/strip only","Higher price"] },
    ]
  },
];

// ── HELPERS ────────────────────────────────────────────────────────────────
export function getSlotById(id) { return SLOTS.find(s => s.id === id); }
export function getVariantById(slotId, variantId) { return getSlotById(slotId)?.variants.find(v => v.id === variantId); }

/**
 * Does this build switch a non-RS 4.0T onto the 450 block baseline? Only a
 * tune or turbo with a STATED gain does (P1-10 ruling R6a): the stage figures
 * are quoted from the 450 block, so a stated stage moves the base with it. A
 * 0 hp entry (ecu_custom: "custom tune, gain unknown") does not, otherwise an
 * S8 with a downpipe and intake (562) dropped to 520 on adding it, and an A8
 * gained 30 hp for nothing.
 */
export function usesBlockBase(selectedMap, modelId) {
  if (!NON_RS_4OT.has(modelId)) return false;
  return Object.entries(selectedMap || {}).some(([slotId, varId]) => {
    const v = getVariantById(slotId, varId);
    return TUNING_SLOTS.has(slotId) && listsModel(v, modelId) && (v.hp.s6 || 0) > 0;
  });
}

/**
 * Does the catalog list this variant for this model at all (ruling R16)? A
 * variant that isn't offered for a model must add nothing to it: it can't
 * borrow the S6 figure through the block normalisation, and it can't move the
 * base to 450. Before this, removing a8 from a Stage 2 map changed nothing,
 * because a non-RS tune always fell back to its s6 number.
 */
export function listsModel(v, modelId) {
  return !!v && Number.isFinite(v.hp?.[modelId]);
}

export function calcTotals(selectedMap, modelId) {
  // Detect if any aftermarket tuning mod is present in this map. Any tune,
  // stated gain or not, can command fuel, so this still wakes the fuel parts.
  const hasTuningMod = Object.keys(selectedMap).some(k => TUNING_SLOTS.has(k));
  const blockBase = usesBlockBase(selectedMap, modelId);
  let hp=0, torque=0, cost=0;
  Object.entries(selectedMap).forEach(([slotId, varId]) => {
    const v = getVariantById(slotId, varId);
    if (!v) return;
    // For non-RS 4.0T with a tuning mod: normalize turbo/tune HP to S6 reference
    // (same block — stock HP differences are OEM turbo/tune, not engine)
    const hpDelta = !listsModel(v, modelId) ? 0
      : (blockBase && TUNING_SLOTS.has(slotId)) ? (v.hp["s6"] || 0)
      : (v.hp[modelId] || 0);
    // Fuel is inert without a tune: a stock ECU never commands the extra fuel.
    const inertFuel = FUEL_SLOTS.has(slotId) && !hasTuningMod;
    hp     += inertFuel ? 0 : hpDelta;
    torque += inertFuel ? 0 : (v.torque[modelId]||0);
    cost   += v.price;
  });
  return { hp, torque, cost };
}

/**
 * A build's normalised crank TOTAL, the same arithmetic the Garage uses:
 * S6/S7/A8/S8 with a tune or turbo normalise to the 450 block baseline, and
 * the result is floored at the model's own stock (P1-10 §1), so no part list
 * makes a car slower than the factory did.
 */
export function buildCrankTotal(selectedMap, modelId, modelHp) {
  const base = usesBlockBase(selectedMap, modelId) ? NORMALIZED_4OT_BASE : modelHp;
  return Math.max(modelHp, base + calcTotals(selectedMap || {}, modelId).hp);
}
