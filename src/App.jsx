import { Component, useState, useEffect, useId, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import posthog from "posthog-js";
import { scrubAuthTokens, scrubPosthogStorage, takeAuthFragment } from "./lib/scrubAuthUrl.js";
import { pickTunePair } from "./tuneCompare.js";
import StagedParts from "./components/StagedParts.jsx";
import { Glyph, GlyphText } from "./components/Glyph.jsx";
import {
  STAGE_INDEX_BY_BUILD_STAGE, SORT_KEYS,
  STAGE_1, STAGE_3, STAGE_PLUS, STAGE_SUPPORT,
  enablerMap, groupByStage,
} from "./lib/stages.js";
import { judgeTime, rankBoard, filterBoard, rankedView, heldReason, heldSrText, offsetFor } from "./lib/integrity.js";
import { parseDatalog } from "./lib/datalog.js";
import { escapeUserNote, unescapeNoteLine, packedNoteLines, parseMarkerJson, stringifyMarkerJson } from "./lib/noteMarkers.js";
import { barLayout, pctOfScale as pctOf } from "./lib/barGeometry.js";
import { lossModel, soleLoss, drivetrainOfModel } from "./lib/units.js";
import { curveFor } from "./lib/trapCurve.js";
import { boardOffsetsFor, rowDrivetrain, runDrivetrain } from "./lib/boardRows.js";
import { getPlatform, aboutPlatformLine } from "./platforms/index.js";
import { SheetChip } from "./components/SheetChip.jsx";
import { TUNING_SLOTS, FUEL_SLOTS, CATEGORIES, catalogFor } from "./lib/catalog.js";
import { timeModelFor, rangeText, inShownRange, gainText, swapText } from "./lib/timeModel.js";
import { isUncheckedRun, bestCountableRun, bestVerifiedRun, presaveVerdictConsequence, latestQuarterMileClaim,
  formRunTime, editRunConsequence } from "./lib/runChecks.js";
import { partsSubLines, buildMapSubLines } from "./lib/partsRow.js";
import { SubLine } from "./components/SubLine.jsx";
import { vendorLink, vendorRel } from "./lib/outboundLink.js";
import { localDateISO } from "./lib/localDate.js";
import { formFromRun, draftHasWork, editHasChanges } from "./lib/runDraft.js";
import { makeTrack, safeCall, firstTouchProps, referrerDomain, evidenceKind, editedAfterOcr, deltaBucket, daNumber, fuelTag, enumOr } from "./lib/analytics.js";
import {
  RUN_TYPES, MEASURED_FIELDS, applyEdit, applyOcrRead, datalogBaseline,
  changesSinceBaseline, downgradingChanges, parseEditMarker, serializeEditMarker, editMarkerFor, editStateFromRow,
  historyLines, entriesFromRows, editedLabel, PUBLIC_EDIT_VISIBILITY, E2_LABEL, e2Text, MISMATCH_LABEL, MISMATCH_WORDS,
  videoAddedBy, runStatus, VIDEO_CLAIM_E2_LABEL, VIDEO_CLAIM_E2_TEXT, VIDEO_CLAIM_WORDS, VIDEO_CLAIM_SAVED,
  VIDEO_REMOVED_UNDO, VIDEO_REMOVED_SAVED, fieldEdited,
} from "./lib/runEdits.js";

// ── PLATFORM ─────────────────────────────────────────────────────────────────
// The one board this app shows, from the platform registry (src/platforms).
// Its facts (models, board rows, trap curve, classes, setup options, ceilings)
// are read from here; there is no switcher and no routing yet.
const PLATFORM     = getPlatform();
const MODELS       = PLATFORM.models;
const LEADERBOARD  = PLATFORM.board.rows;
const SHEET_SOURCE = PLATFORM.board.seed;
const TRAP_TABLE   = PLATFORM.trapTable;
// The libs take a platform (L-13); these bind them to this one, under the
// names the app has always used.
const { trapForTime, timeForTrap } = curveFor(TRAP_TABLE);
const { SLOTS, NORMALIZED_BASE, getSlotById, getVariantById, calcTotals, usesBlockBase, normaliseBuildMap } = catalogFor(PLATFORM);
const { likelyTimes, partGain, swapGain } = timeModelFor(PLATFORM);
// One loss for the whole app: right while the board has one drivetrain.
// soleLoss() throws on a mixed board, where whp must use each car's own
// drivetrain (lossFor); that change comes with the first such board.
const { toWhp, toWhpGain, whpCeiling, LOSS_LABEL } = lossModel(soleLoss(PLATFORM));

// ── ANALYTICS (PostHog) ──────────────────────────────────────────────────────
// BUG-062: a magic-link landing carries the Supabase session in the #fragment.
// Take it out of the address bar before PostHog starts (so PostHog can never
// read it) and hand it to Supabase directly once the client exists, below.
const AUTH_FRAGMENT = typeof window !== "undefined" ? takeAuthFragment(window) : null;
const PH_KEY = import.meta.env.VITE_POSTHOG_Key;
// First-touch attribution (P1-02 AC 5), read before anything can rewrite the
// URL. Sent once per load as $set_once person properties, so the first
// campaign that brought someone sticks and a later one never overwrites it.
const FIRST_TOUCH = typeof window !== "undefined" ? firstTouchProps(window.location.search) : null;
safeCall(posthog, PH_KEY, ph => {
  ph.init(PH_KEY, {
    api_host: "https://us.i.posthog.com",
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: false,          // manual events only — keeps data clean
    person_profiles: "identified_only",
    // BUG-062: a magic-link landing URL carries the Supabase session (whose
    // token holds the user's email) in its #fragment. Strip it from every
    // event before it is sent, including the automatic $pageview.
    before_send: scrubAuthTokens,
    loaded: ph => scrubPosthogStorage(ph),
  });
  // Slice 8: every event says which platform's app sent it.
  ph.register({ platform: PLATFORM.id });
  // BUG-062: the $pageview above stores the landing URL in PostHog's cookie;
  // scrub it again once that has happened.
  scrubPosthogStorage(ph);
  setTimeout(() => scrubPosthogStorage(ph), 0);
});
// Safe wrapper: a no-op without a key (local dev, the demo build) and it never
// throws. In dev it logs each event to the console instead, so the demo build
// can show that an action fires its event exactly once.
const track = makeTrack(posthog, {
  enabled: !!PH_KEY,
  debug: import.meta.env.DEV ? (event, props) => console.debug("[track]", event, props) : null,
});
// Magic-link landing: the session arrives in the URL. BUG-062 already took a
// #fragment session out of the address bar above (AUTH_FRAGMENT), so count
// that too; the regex still catches ?code= / token_hash links.
const AUTH_REDIRECT_AT_LOAD = !!AUTH_FRAGMENT || (typeof window !== "undefined"
  && /(?:^|[#&?])(?:access_token|code|token_hash)=/.test(window.location.hash + window.location.search));
const SURFACES = ["Street", "Prepped Strip", "Dragway", "Roll Race"];

// ── SUPABASE CLIENT ──────────────────────────────────────────────────────────
const SUPABASE_URL  = "https://bqvdudylkqwpyvhshewj.supabase.co";
const SUPABASE_ANON = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
const sb = createClient(SUPABASE_URL, SUPABASE_ANON);
// BUG-083: verified-edits-s1.sql adds runs.edited_at / edited_after_ocr and
// the run_edits table. Until it has run, reading them fails (404/400) and the
// browser logs each failure as a console error. Off by default; Darrell sets
// VITE_VERIFIED_EDITS_SQL=1 on a deploy once that database has the SQL.
const VERIFIED_EDITS_SQL = import.meta.env.VITE_VERIFIED_EDITS_SQL === "1";
if (AUTH_FRAGMENT) {
  sb.auth.setSession(AUTH_FRAGMENT).catch(err => console.error("Sign-in link could not be applied:", err?.message));
}

// ── SCREEN ERROR BOUNDARY ────────────────────────────────────────────────────
// Without one of these, a single bad value anywhere in the tree unmounts the
// WHOLE app and leaves a blank page with no way back — which is exactly how a
// string where a number was expected read as "the interactive elements are
// gone". The shell (header, tab bar) lives outside this, so a broken screen
// costs you that screen and nothing else: you can still navigate away.
class ScreenBoundary extends Component {
  constructor(props) { super(props); this.state = { err: null }; }
  static getDerivedStateFromError(err) { return { err }; }
  componentDidCatch(err, info) { console.error("Screen render failed:", err, info); }
  componentDidUpdate(prev) {
    // A new screen gets a fresh attempt; otherwise the error sticks forever.
    if (prev.resetKey !== this.props.resetKey && this.state.err) this.setState({ err: null });
  }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div className="screen-error" role="alert">
        <div className="screen-error-hd">This screen didn’t load</div>
        <p className="screen-error-body">
          Something in this view failed to render. The rest of the app still
          works — switch tabs and come back.
        </p>
        <button className="screen-error-btn" onClick={() => this.setState({ err: null })}>
          Try again
        </button>
      </div>
    );
  }
}

function getUserId() {
  let id = localStorage.getItem("proof-user-id");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("proof-user-id", id); }
  return id;
}

// ── DIALOG A11Y HOOK ─────────────────────────────────────────────────────────
// Modal bottom sheets need four things browsers don't give a <div> for free:
// focus moves in on open, Tab is trapped inside, Escape closes, and focus returns
// to whatever opened it. Attach the returned ref to the element carrying
// role="dialog". `onClose` is held in a ref so a parent passing an inline arrow
// can't re-run the effect and yank focus back to the top on every render.
const DIALOG_FOCUSABLE =
  'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),' +
  'textarea:not([disabled]),summary,[tabindex]:not([tabindex="-1"])';

function useDialog(onClose) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  // Written in an effect, not during render, so the latest handler is available
  // to the keydown listener without re-running the mount effect below.
  useEffect(() => { closeRef.current = onClose; });

  // Captured in a lazy initializer, which runs during the first render — i.e.
  // BEFORE React commits the DOM. The same commit puts `inert` on the app shell,
  // and marking a focused element inert blurs it, so reading activeElement any
  // later than this hands back <body> and focus restore silently does nothing.
  const [restoreTo] = useState(() => document.activeElement);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const visible = () =>
      [...node.querySelectorAll(DIALOG_FOCUSABLE)].filter(el => el.offsetParent !== null);

    // Move focus in. Fall back to the dialog itself (tabIndex={-1}) when it has
    // no focusable children yet.
    (visible()[0] || node).focus();

    function onKeyDown(e) {
      if (e.key === "Escape") { e.preventDefault(); closeRef.current?.(); return; }
      if (e.key !== "Tab") return;
      const list = visible();
      if (!list.length) { e.preventDefault(); node.focus(); return; }
      const first = list[0], last = list[list.length - 1];
      const active = document.activeElement;
      if (!node.contains(active)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); return; }
      if (e.shiftKey && (active === first || active === node)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      // Deferred to the next task: on close React also drops `inert` from the app
      // shell, and focus() on a still-inert element is silently ignored. A timer
      // rather than rAF, because rAF does not fire in a backgrounded tab — which
      // would leave focus stranded on <body>.
      setTimeout(() => {
        if (restoreTo instanceof HTMLElement && document.contains(restoreTo)) restoreTo.focus();
      }, 0);
    };
    // restoreTo comes from a useState initializer, so it is stable for the
    // lifetime of the dialog — this effect still runs exactly once, on mount.
  }, [restoreTo]);

  return ref;
}


// ── OTS vs CUSTOM TUNE — REFERENCE GAINS ─────────────────────────────────────
// The platform's reference gains (src/platforms/audi-40t/tuneGains.js).
const TUNE_GAINS = PLATFORM.tuneGains;

// ── CUSTOM TUNE ADD-ON FEATURES (provider-agnostic) ──────────────────────────
// Selectable add-on features a custom tune can include — independent of tuner.
// NO pricing / bundles / commerce here: pricing and checkout are a FUTURE feature.
// Dyno Scorpion is credited (linked in-module) as the origin of the "Scorpion"
// feature set, but the SELECTION is provider-agnostic — any custom-tune owner can
// record which features they run and who tuned them. Extend the list as needed.
const CUSTOM_FEATURES = [
  { id:"flames",    name:"Flames",             desc:"Exhaust flame effect on lift / overrun." },
  { id:"launch",    name:"Launch Control",     desc:"Set-and-hold RPM target for consistent, repeatable launches." },
  { id:"ral",       name:"Rolling Anti-Lag",   desc:"Keeps boost alive on rolling starts and part-throttle for instant response (RAL)." },
  { id:"antilag",   name:"Anti-Lag",           desc:"Keeps the turbo spooled off-throttle to cut lag between shifts and out of corners." },
  { id:"fuelprot",  name:"Fuel Protection",    desc:"Safety monitoring — watches knock, HPFP/LPFP fuel pressure, overboost, and fuel trims." },
  { id:"nls",       name:"No-Lift Shift",      desc:"Full-throttle upshifts without lifting — holds boost through the gear change." },
  { id:"coldstart", name:"Cold Start Control", desc:"Manages cold-start behavior — smoother warm-up or a controlled cold-start routine." },
  { id:"valet",     name:"Valet / Security",   desc:"Power-limited valet mode and anti-theft immobilizer profile." },
];

// Dyno Scorpion credit — the provider whose Scorpion feature set these map to.
const SCORPION = { name:"Dyno Scorpion", url:"https://dynoscorpion.com/" };

// ── BUILD PATH / MOD POPULARITY (recommendation-engine seed) ─────────────────
// The platform's community stats (src/platforms/audi-40t/community.js): how many
// of its logged builds run each mod, in the community's progression order.
const MOD_PATH_TOTAL = PLATFORM.communityStats.total;   // denominator for social-proof %
const MOD_PATH       = PLATFORM.communityStats.modPath;

// Community-validated "Recommended" pick per slot, derived HONESTLY from MOD_PATH
// usage data: the most-run product in each slot, with the real social-proof %
// (share of the 63 logged builds running that mod). No invented numbers.
// LIVE-DATA SEAM: when real aggregate data exists, recompute the pick / % here.
const RECOMMENDED_BY_SLOT = Object.fromEntries(
  MOD_PATH.map(m => [m.slot, { variantId: m.pick, pct: Math.round((m.builds / MOD_PATH_TOTAL) * 100) }])
);

// Recommend the next 1–3 mods the user doesn't have, following MOD_PATH order (proven
// path + popularity). Conflict-aware: skips slots that clash with an installed part
// (e.g. won't suggest a second ECU-tune slot). Returns enriched rows with the popular
// pick resolved from the catalog and a social-proof %.
function recommendNext(installedMap, count = 3) {
  // LIVE-DATA SEAM: swap MOD_PATH.builds for live aggregate counts here to make
  // recommendations reflect what real builds are actually running over time.
  const installed = installedMap || {};
  const installedIds = new Set(Object.keys(installed).filter(k => installed[k]));
  const conflictSet = new Set();
  installedIds.forEach(id => (getSlotById(id)?.conflicts || []).forEach(c => conflictSet.add(c)));
  return MOD_PATH
    .filter(m => !installedIds.has(m.slot) && !conflictSet.has(m.slot))
    .slice(0, count)
    .map(m => {
      const slot = getSlotById(m.slot);
      const variant = getVariantById(m.slot, m.pick) || slot?.variants?.[0] || null;
      return {
        slot: m.slot,
        name: slot ? canonicalSlotName(slot) : m.slot,
        cat: slot?.cat || "",
        builds: m.builds,
        pct: Math.round((m.builds / MOD_PATH_TOTAL) * 100),
        variant,
      };
    });
}

// ── PARTS RECOMMENDATION ENGINE ─────────────────────────────────────────────
// recommendNext (above) answers "which SLOT next?". This answers the other half:
// "which SPECIFIC PRODUCT in this slot is right for MY car, and why?"
//
// Three real signals only — nothing here is invented:
//   (a) COMMUNITY POPULARITY — MOD_PATH usage across the 63 logged builds. The only
//       real percentage we have is SLOT-level share, so that is the only % ever
//       shown, and it is always worded as such.
//   (b) STAGE / COMPATIBILITY — VARIANT_FIT below encodes what each product's own
//       catalog entry already says it is for: spark-plug heat range vs tune stage,
//       hybrid turbo vs big single, fuel-line size vs HP, tune stage vs fueling,
//       ethanol consistency. Hard gates exclude combinations the catalog calls
//       unsafe or non-fitting (e.g. a 60mm wastegate on OEM S6/S7 turbos).
//   (c) END-STATE AWARENESS — where the build is HEADED, taken from the wishlist
//       and an optional user-set power goal. Parts a big single would orphan are
//       flagged ("skip if going big single") instead of quietly recommended.
//
// LIVE-DATA SEAM: popularity is the only piece that needs live data. Point
// popularityFor() at live per-VARIANT install counts (aggregate builds.installed_map,
// or the part_likes table) and every recommendation sharpens automatically — the fit
// rules and gates are product facts and stay exactly as they are.

const REC_STAGE_ORDER = ["stock", "s1", "s2", "s3_hybrid", "big_single"];
// "Stage" names a TUNE level and nothing else (08 §6). A hybrid turbo is a
// turbo, so it is called one — calling it "Stage 3" put the word on hardware
// and made the build map, the header and the board disagree about what a
// stage is.
const REC_STAGE_LABEL = {
  stock:"Stock", s1:"Stage 1", s2:"Stage 2",
  s3_hybrid:"Big turbo", big_single:"Big single turbo",
};
const rankOfStage = s => Math.max(0, REC_STAGE_ORDER.indexOf(s));

// Turbo classes, taken from each turbo's own catalog entry (stock-frame hybrid vs
// single-turbo conversion). Drives stage inference AND orphan detection.
const REC_HYBRID_TURBOS     = new Set(PLATFORM.turboClasses.hybrid);
const REC_BIG_SINGLE_TURBOS = new Set(PLATFORM.turboClasses.bigSingle);

// Slots you buy ONCE and live with: judge fit against where the build is HEADED,
// so we don't sell someone a hybrid turbo they're about to throw away. Every other
// slot is judged against what the car runs TODAY — a plug two heat ranges too cold
// fouls right now no matter what the plan says. Extend either way as needed.
const REC_BUY_ONCE_SLOTS = new Set([
  "turbo_upgrade", "manifolds", "intercooler", "port_inj", "port_inj_full",
  "fuel_lines", "hpfp", "wastegate", "cai", "downpipe", "diff", "tcu_tune",
]);

// The 4.0T models the community data actually comes from. Recommendations for the
// 2.0T / 3.0T cars still work, but the popularity signal is flagged as directional.
const REC_4OT_MODELS = new Set(PLATFORM.boardModels);

// Optional user-set power goal (crank HP) → the stage that goal implies.
const REC_GOAL_BANDS = PLATFORM.goalBands;
function stageForGoalHp(hp) {
  const n = Number(hp);
  if (!Number.isFinite(n) || n <= 0) return null;
  return (REC_GOAL_BANDS.find(b => n <= b.maxHp) || {}).stage || null;
}

// ── VARIANT FIT CONFIG ──────────────────────────────────────────────────────
// Per-product fitment lives in the platform entry (src/platforms/audi-40t/fit.js).
const VARIANT_FIT = PLATFORM.variantFit;

// Model-fitment gate: does this variant physically fit / suit this car?
function fitBlocksModel(fit, modelId) {
  if (!fit) return null;
  if (fit.models    && !fit.models.includes(modelId))   return "different chassis — not a fitment for this car";
  if (fit.notModels &&  fit.notModels.includes(modelId)) return "not a fitment for this chassis";
  return null;
}

// Prerequisite gate: some products are explicitly conversions of another product,
// or are unsafe until a supporting slot is filled.
function fitBlocksPrereq(fit, ownedVariantIds, filledSlots) {
  if (fit?.needsVariant?.length && !fit.needsVariant.some(id => ownedVariantIds.has(id))) {
    return fit.needsWhy || "a prerequisite part is missing";
  }
  if (fit?.needsSlot?.length && !fit.needsSlot.every(id => filledSlots.has(id))) {
    return fit.needsWhy || "a supporting mod is missing";
  }
  return null;
}

// Where the build is right now, read off the parts actually in the map.
function inferStage(map) {
  const m = map || {};
  const turbo = m.turbo_upgrade;
  if (turbo && REC_BIG_SINGLE_TURBOS.has(turbo)) return "big_single";
  if (turbo && REC_HYBRID_TURBOS.has(turbo))     return "s3_hybrid";
  if (turbo || m.ecu_custom)                     return "s3_hybrid";
  if (m.ecu_s2 || (m.downpipe && m.cai))         return "s2";
  if (m.ecu_s1 || m.downpipe || m.cai || m.flex_fuel) return "s1";
  return "stock";
}

// LIVE-DATA SEAM: the one signal that wants live data. Today MOD_PATH gives the
// most-run product per slot plus the real share of builds running that slot.
// Swap the body for live aggregates and everything downstream sharpens.
function popularityFor(slotId, variantId) {
  const row = MOD_PATH.find(m => m.slot === slotId);
  if (!row) return { isPick:false, pct:null, builds:null };
  return {
    isPick: row.pick === variantId,
    pct: Math.round((row.builds / MOD_PATH_TOTAL) * 100),
    builds: row.builds,
  };
}

const REC_WEIGHTS = {
  communityPick: 40,   // scaled by the slot's real usage share
  stageExact:    50,
  stageAdjacent: 12,
  stageMismatch:-30,
  goalReady:     14,   // also correct for where the build is headed
  orphanPenalty:-35,
  leaderboard:    6,   // per numbered leaderboard placement the catalog cites (capped)
  leaderboardCap:12,
  caveatPenalty:-12,   // catalog-stated condition that makes it a poor DEFAULT pick
  modelPower:    10,   // tiebreak on this model's own HP delta
};

function pruneMap(map) {
  const out = {};
  Object.entries(map || {}).forEach(([k, v]) => { if (v) out[k] = v; });
  return out;
}

/**
 * Recommend the best specific product in `slotId` for this user.
 *
 * @param slotId   catalog slot id (e.g. "spark_plugs")
 * @param build    { installed, wishlist } — slotId → variantId maps
 * @param vehicle  { modelId, goalHp } — goalHp optional (hook for a user-set goal)
 * @returns { recommended, alternatives, excluded, notes, stage, endStage, ... } | null
 */
function recommendProduct(slotId, build = {}, vehicle = {}) {
  const slot = getSlotById(slotId);
  if (!slot || !slot.variants?.length) return null;

  const installed = pruneMap(build.installed);
  const wishlist  = pruneMap(build.wishlist);
  const modelId   = vehicle.modelId || PLATFORM.defaultModelId;
  const goalHp    = vehicle.goalHp ?? null;

  // Current stage from what's actually installed; end state from the furthest of
  // (installed, planned wishlist, explicit power goal).
  const stage     = inferStage(installed);
  const planStage = inferStage({ ...installed, ...wishlist });
  const goalStage = stageForGoalHp(goalHp);
  const endStage  = [stage, planStage, goalStage]
    .filter(Boolean)
    .reduce((a, b) => (rankOfStage(b) > rankOfStage(a) ? b : a), "stock");

  const ownedVariantIds = new Set([...Object.values(installed), ...Object.values(wishlist)]);
  const filledSlots     = new Set([...Object.keys(installed), ...Object.keys(wishlist)]);
  // Buy-once hardware is judged against the end state; everything else against today.
  const targetStage = REC_BUY_ONCE_SLOTS.has(slotId) ? endStage : stage;
  const targetRank  = rankOfStage(targetStage);
  const endRank     = rankOfStage(endStage);

  // Normalizer for the model-specific power tiebreak within this slot.
  const maxHp = Math.max(...slot.variants.map(v => v.hp?.[modelId] || 0), 0);

  const excluded = [];
  const scored = [];

  slot.variants.forEach(v => {
    const fit = VARIANT_FIT[v.id];

    // Hard gates first — a product that does not fit is never "recommended".
    const modelBlock  = fitBlocksModel(fit, modelId);
    const prereqBlock = fitBlocksPrereq(fit, ownedVariantIds, filledSlots);
    if (modelBlock || prereqBlock) {
      excluded.push({ variantId:v.id, variant:v, reason: modelBlock || prereqBlock });
      return;
    }

    let score = 0;
    const reasons = [];

    // (b) stage / compatibility
    if (fit?.stages?.length) {
      const ranks = fit.stages.map(rankOfStage);
      if (fit.stages.includes(targetStage)) {
        score += REC_WEIGHTS.stageExact;
      } else {
        const nearest = ranks.reduce((a, r) => (Math.abs(r - targetRank) < Math.abs(a - targetRank) ? r : a), ranks[0]);
        score += Math.abs(nearest - targetRank) === 1 ? REC_WEIGHTS.stageAdjacent : REC_WEIGHTS.stageMismatch;
      }
      // (c) bonus for a part that ALSO covers where the build is headed.
      if (endRank !== targetRank && fit.stages.includes(endStage)) score += REC_WEIGHTS.goalReady;
    }

    // (c) end-state orphan penalty
    const orphaned = !!fit?.orphanedBy?.includes(endStage);
    if (orphaned) score += REC_WEIGHTS.orphanPenalty;

    // (a) community popularity
    const pop = popularityFor(slotId, v.id);
    if (pop.isPick && pop.pct != null) score += REC_WEIGHTS.communityPick * (pop.pct / 100);

    // (a) leaderboard evidence — numbered placements the catalog entry cites.
    if (fit?.leaderboard) {
      score += Math.min(fit.leaderboard * REC_WEIGHTS.leaderboard, REC_WEIGHTS.leaderboardCap);
    }
    // A product the catalog itself qualifies is not a good DEFAULT pick.
    if (fit?.caveat) score += REC_WEIGHTS.caveatPenalty;

    // model-specific power delta, as a tiebreak only
    const hp = v.hp?.[modelId] || 0;
    if (maxHp > 0) score += REC_WEIGHTS.modelPower * (hp / maxHp);

    if (fit?.why) reasons.push(fit.why);
    if (fit?.caveat) reasons.push(fit.caveat);
    if (pop.isPick && pop.pct != null) {
      reasons.push(`The community's most-run pick here — ${pop.pct}% of the ${MOD_PATH_TOTAL} logged builds run this mod.`);
    }
    if (orphaned) {
      reasons.push(endStage === "big_single"
        ? "Skip if going big single — a single turbo makes this part throwaway money."
        : `Skip if you are heading to ${REC_STAGE_LABEL[endStage]} — it gets replaced.`);
    }

    scored.push({ variantId:v.id, variant:v, score:+score.toFixed(2), orphaned, pop, hp, reasons });
  });

  scored.sort((a, b) => b.score - a.score || (b.hp - a.hp) || a.variant.price - b.variant.price);

  const toOut = c => ({
    variantId: c.variantId,
    variant:   c.variant,
    score:     c.score,
    orphaned:  c.orphaned,
    isCommunityPick: c.pop.isPick,
    pct:       c.pop.isPick ? c.pop.pct : null,
    why:       c.reasons.length
      ? c.reasons.join(" ")
      : `Best remaining option in this slot for a ${REC_STAGE_LABEL[stage].toLowerCase()} ${modelId.toUpperCase()} build.`,
  });

  const notes = [];
  const orphanNames = scored
    .filter(c => c.orphaned)
    .map(c => `${c.variant.brand} ${c.variant.label}`);
  if (orphanNames.length && endStage === "big_single") {
    notes.push(`Skip if going big single: ${orphanNames.join(", ")} — a single turbo replaces them.`);
  }
  if (!REC_4OT_MODELS.has(modelId)) {
    notes.push(`Popularity data comes from ${PLATFORM.engine} builds — treat it as directional on this engine.`);
  }
  excluded.forEach(x => notes.push(`${x.variant.brand} ${x.variant.label} not shown as a pick — ${x.reason}.`));

  return {
    slot: slotId,
    slotName: canonicalSlotName(slot),
    modelId,
    goalHp,
    stage,
    stageLabel: REC_STAGE_LABEL[stage],
    endStage,
    endStageLabel: REC_STAGE_LABEL[endStage],
    targetStage,                                  // the stage this slot was judged against
    targetStageLabel: REC_STAGE_LABEL[targetStage],
    // null when every product in the slot is gated out for this build — the caller
    // renders nothing, and `notes` explains why.
    recommended: scored.length ? toOut(scored[0]) : null,
    alternatives: scored.slice(1, 3).map(toOut),
    excluded: excluded.map(x => ({ variantId:x.variantId, variant:x.variant, reason:x.reason })),
    notes,
  };
}

// Reads the optional user-set power goal (crank HP). LIVE-DATA SEAM / HOOK: nothing
// writes this yet — a Profile field or an onboarding question can set
// "proof-power-goal" and every recommendation immediately becomes goal-aware.
// Until then the engine infers the end state from the wishlist.
function readPowerGoal() {
  try {
    const raw = localStorage.getItem("proof-power-goal");
    const n = raw ? Number(raw) : NaN;
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch { return null; }
}

// ── PERFORMANCE TIERS ──────────────────────────────────────────────────────
// ET range = seconds off 1/4-mile (negative = faster)
// t60130  = seconds off 60-130 mph roll (negative = faster)
const PERF_TIERS = {
  ecu_s1:       { tier:"Moderate",       et:[-0.10,-0.25], t60130:[-0.25,-0.60],  builds:14 },
  ecu_s2:       { tier:"Moderate",       et:[-0.15,-0.35], t60130:[-0.40,-0.90],  builds:11 },
  ecu_custom:   { tier:"Significant",    et:[-0.20,-0.50], t60130:[-0.50,-1.20],  builds:9  },
  wastegate:    { tier:"Moderate",       et:[-0.05,-0.15], t60130:[-0.10,-0.35],  builds:4  },
  turbo_upgrade:{ tier:"Transformative", et:[-0.40,-0.90], t60130:[-1.50,-3.50],  builds:8  },
  hpfp:         { tier:"Moderate",       et:[-0.05,-0.15], t60130:[-0.10,-0.30],  builds:7  },
  flex_fuel:    { tier:"Significant",    et:[-0.10,-0.30], t60130:[-0.30,-0.80],  builds:12 },
  port_inj:     { tier:"Moderate",       et:[-0.10,-0.25], t60130:[-0.25,-0.60],  builds:7  },
  port_inj_full:{ tier:"Significant",    et:[-0.15,-0.35], t60130:[-0.40,-0.90],  builds:5  },
  cai:          { tier:"Moderate",       et:[-0.05,-0.15], t60130:[-0.10,-0.30],  builds:9  },
  downpipe:     { tier:"Moderate",       et:[-0.10,-0.25], t60130:[-0.25,-0.60],  builds:11 },
  intercooler:  { tier:"Moderate",       et:[-0.05,-0.20], t60130:[-0.10,-0.45],  builds:6  },
  manifolds:    { tier:"Significant",    et:[-0.15,-0.35], t60130:[-0.40,-0.90],  builds:5  },
  dsg_tune:     { tier:"Moderate",       et:[-0.10,-0.20], t60130:[-0.20,-0.50],  builds:8  },
  tcu_tune:     { tier:"Moderate",       et:[-0.10,-0.20], t60130:[-0.20,-0.50],  builds:6  },
  motor_mounts: { tier:"Moderate",       et:[-0.05,-0.15], t60130:[-0.05,-0.10],  builds:3  },
  tires_drag:   { tier:"Significant",    et:[-0.15,-0.40], t60130:[-0.30,-0.70],  builds:6  },
};


// ── ONE CANONICAL NAME PER PART (08 §6) ─────────────────────────────────────
// The build map, Parts, the planner, the product view and the recommendation
// all render the SAME string for a slot. Where the catalog name drifted
// ("Cat-Back Exhaust" vs "Cat-Back System", "Port Injection" vs "Port
// Injection System"), this is the one that wins. "Stage" appears only on the
// three ECU tunes — it is the name of a tune level and nothing else.
const CANONICAL_SLOT_NAME = {
  ecu_s1: "Stage 1 ECU tune",
  ecu_s2: "Stage 2 ECU tune",
  ecu_custom: "Custom ECU tune",
  turbo_upgrade: "Turbo upgrade",
  wastegate: "Wastegate actuators",
  hpfp: "HPFP internals",
  flex_fuel: "Flex fuel kit",
  port_inj: "Port injection",
  port_inj_full: "Port injection · full kit",
  fuel_lines: "Fuel feed lines",
  cai: "Cold air intake",
  downpipe: "High-flow downpipes",
  catback: "Cat-back exhaust",
  catback_full: "Cat-back · full system",
  resx: "Resonator delete + X-pipe",
  intercooler: "Intercooler upgrade",
  manifolds: "Upgraded manifolds",
  spark_plugs: "Spark plugs",
  engine_oil: "Engine oil",
  bov: "Blow-off valve",
  oil_cooler: "Oil cooler",
  dsg_tune: "DSG / S-tronic tune",
  tcu_tune: "TCU / ZF8 tune",
  diff: "Differential upgrade",
  coilovers: "Coilovers",
  sway_bars: "Sway bars",
  alignment: "Performance alignment",
  motor_mounts: "Motor mounts",
  brake_pads: "Brake pads",
  big_brake: "Big brake kit",
  tires_street: "Street tires",
  tires_drag: "Drag tires",
};
function canonicalSlotName(slot) {
  if (!slot) return "";
  return CANONICAL_SLOT_NAME[slot.id] || slot.name;
}

function getDeps(slotId, selectedMap) {
  const slot = getSlotById(slotId);
  if (!slot) return { missing:[], conflicts:[] };
  const ids = Object.keys(selectedMap);
  return {
    missing: slot.requires.filter(r => !ids.includes(r)),
    conflicts: slot.conflicts.filter(c => ids.includes(c)),
  };
}

// Run surface: what is STORED stays as it always was, so saved runs keep
// their value; only what is SHOWN changes. "Street" meant an unprepped
// surface, but next to the run form's closed-course line (D13) it read as
// "on the street". Every place a surface is displayed goes through here.
const SURFACE_LABEL = { Street: "Unprepped surface" };
function surfaceLabel(s) {
  return SURFACE_LABEL[s] || s;
}


// ── PROGRESSION SCALE (05-data-and-math.md) ─────────────────────────────────
// One scale everywhere: 0 → 1400 WHEEL hp. The bar is a display surface, so it
// speaks the displayed unit end to end — the fill, the ticks, the ceiling
// labels and the top end are all whp. Callers convert with toWhp() at the call
// site rather than the bar converting silently, so the unit is visible where
// the number is passed.
// 0 → 1400 hp. Every label sits on a real tick, and every
// percentage below is DERIVED — no percentage is ever written down. Changing
// this number is the ONLY edit needed to rescale every bar in the app, on
// Garage, Parts, Activation, the goal card, the planner and vehicle setup.
//
// Raised from 1040 because the top of this platform moved: the big singles in
// the catalog are quoted past what a 1040 scale could show without pinning the
// fill to 100% and losing the difference between a 1,050 hp car and a 1,350 one.
const HP_SCALE_TOP = PLATFORM.hpScaleTop;

// "1400+ TOP END" is a near-ceiling, not a hard max — the `+` is load-bearing.
// Never relabel it MAX.
//
// These stay in CRANK, because that is how the community quotes them and how
// the recommendation bands and stageForGoalHp() read them. whpCeiling() is
// what puts them on the bar, so a 750 crank daily ceiling renders as 638 whp.
//
// daily = reliable, stock turbos; hybrid = upgraded / hybrid, keeps the fuel
// system; single = one big turbo, orphans OEM-turbo parts. Stage 3 is BIG
// TURBOS. A big single is one option inside it — a bigger ceiling and a
// different set of trade-offs, not a different tier.
const CEILINGS = PLATFORM.ceilings;

// Bound to the app's one scale so no caller passes it by hand.
const pctOfScale = v => pctOf(v, HP_SCALE_TOP);

// The daily-safe ceiling a build can actually reach, taken from the turbo it is
// running (or planning). This is the bar's emotional anchor — not the top end.
function ceilingForBuild(map) {
  const stage = inferStage(map);
  if (stage === "big_single") return CEILINGS.single;
  if (stage === "s3_hybrid")  return CEILINGS.hybrid;
  return CEILINGS.daily;
}

// The signature graphic. Driven entirely by {hp, wishlistHp, ceiling} — the same
// component on Garage, Parts, Activation and the Planner, so the four screens
// cannot disagree about where a build sits.
function ProgressionBar({
  hp, wishlistHp = 0, ceiling = CEILINGS.daily, goalHp = null,
  // The readout carries its unit: every number on this bar is wheel hp.
  nowLabel = "WHP", wishLabel = "PLANNED", ariaLabel,
  // #4b labels the delta, not the absolute (the hatch is --model, v4 §9.4): the bar is
  // showing what ONE part unlocks, which is a gain, not a plan.
  wishGain = false, ceilingLabel = null, hideTopEnd = false,
}) {
  // ── LABEL COLLISION ──────────────────────────────────────────────────────
  // Every position and every label reservation is computed in ../lib/barGeometry
  // from {value, scaleTop} and from the label STRINGS — the two shares used to
  // be hand-tuned constants measured against the old scale, and raising the
  // scale to 1400 made four-digit hp the common case, so a fixed reservation
  // would have under-reserved exactly where the labels are longest.
  const {
    fillPct, wishPct, ceilPct, goalPct, hasWish,
    ceilNearEdge, stackTop, nowAtLeft, goalStack,
  } = barLayout({
    hp, wishlistHp, ceilingHp: ceiling.hp, goalHp,
    scaleTop: HP_SCALE_TOP, nowLabel, hideTopEnd,
  });
  const projected = Math.max(hp, wishlistHp);

  return (
    <div className="pbar-wrap">
      {/* The ceiling reads ABOVE the bar: it is the number that decides what the
          car can safely make, and it must out-read the platform's top end. */}
      <div className={`pbar-ceiling-row${ceilingLabel ? " pbar-ceiling-lg" : ""}`}>
        <span className={`pbar-ceiling-lbl${ceilNearEdge ? " pbar-ceiling-lbl-end" : ""}`}
          style={ceilNearEdge ? { right: 0 } : { left: `${ceilPct}%` }}>
          {ceiling.hp} {ceilingLabel || ceiling.label} <span aria-hidden="true">✓</span>
        </span>
      </div>

      <div
        className="pbar-track"
        role="img"
        aria-label={ariaLabel || `${hp} wheel horsepower of a ${HP_SCALE_TOP} whp scale` +
          (hasWish ? `, ${projected} whp with planned parts` : "") +
          `. Safe ceiling for this build ${ceiling.hp} whp.`}
      >
        {hasWish && <div className={`pbar-wish${wishGain ? " pbar-wish-gain" : ""}`} style={{ width: `${wishPct}%` }} />}
        <div className="pbar-fill" style={{ width: `${fillPct}%` }} />
        <div className="pbar-tick" style={{ left: `${ceilPct}%` }} />
        {goalPct != null && <div className="pbar-tick pbar-tick-goal" style={{ left: `${goalPct}%` }} />}
      </div>

      <div className={`pbar-labels${stackTop || goalStack ? " pbar-labels-stacked" : ""}`}>
        <span className={`pbar-now${nowAtLeft ? " pbar-now-left" : ""}`}
          style={nowAtLeft ? { left: 0 } : { left: `${fillPct}%` }}>{hp} {nowLabel}</span>
        {hasWish && (
          <span className={`pbar-wish-lbl${wishGain ? " pbar-wish-lbl-gain" : ""}`} style={{ left: `${wishPct}%` }}>{wishGain ? wishLabel : `${projected} ${wishLabel}`}</span>
        )}
        {goalPct != null && (
          <span className={`pbar-goal-lbl${goalStack ? " pbar-goal-lbl-low" : ""}`} style={{ left: `${goalPct}%` }}>GOAL</span>
        )}
        {/* Deliberately the quietest thing on the bar: a platform fact, not a to-do. */}
        {!hideTopEnd && (
          <span className={`pbar-top${stackTop ? " pbar-top-clear" : ""}`}>{HP_SCALE_TOP}+ TOP END</span>
        )}
      </div>
    </div>
  );
}

// Rating stars were replaced by a thumbs-up Like control + a data-derived
// "Recommended" badge (see the variant card). Catalog `rating` fields remain in the
// data but are no longer surfaced in the UI.

// ── CSS ─────────────────────────────────────────────────────────────────────
const CSS = `
:root{
  /* ── surfaces (dark, cool-neutral) ── */
  --bg:            #0A0A0C;  /* app background */
  --surface:       #101017;  /* list rows, resting cards */
  --surface-raised:#14141A;  /* selected / primary card */
  --nav:           #0D0D12;  /* tab bar, sheet background */
  --line:          #22222E;  /* hairline dividers, resting borders */
  --line-strong:   #2C2C3C;  /* card borders that need to read */
  --line-dashed:   #34344A;  /* empty-slot borders (decorative) */
  /* v4 C7: the only border a control may use. 3.27:1 on --bg, 3.13:1 on
     --surface, 3.03:1 on --surface-raised (WCAG 1.4.11). Also the dashed
     border on claim chips and claim cards. */
  --line-control:  #60607E;
  --track:         #3A3A54;  /* progress bar unfilled track */

  /* ── text ── */
  --text:          #DEDEEA;  /* body (see --text-hi for pure-white headings) */
  --text-hi:       #FFFFFF;  /* primary values, headings */
  --readout:       #FFFFFF;  /* v4: EVERY measured number (times, mph, ET, prices, counts) */
  --text-body:     #DEDEEA;
  --text-2:        #B4B4CC;  /* secondary / inactive labels */
  --text-3:        #9494B0;  /* micro-labels, meta — CONTRAST FLOOR, never dimmer */
  --fill-neutral:  #C8C8DC;  /* progress fill, neutral markers */

  /* ── semantic: colour as evidence (ux/visual-direction-v4.md §3) ──
     One colour, one job. Anything without evidence gets no colour at all.
     --readout  white: every measured number
     --verify   green: the ✓ verified chip and the ✓ suffix. NOTHING else.
     --caution  yellow: ▲ flags only (held runs, pre-save warnings)
     --model    blue: computed for your car (est. whp, ranges, gains, planned, YOU row)
     --action   orange: things you can press, or the selected one
     --danger   red: errors and orphaned spend only. Never a held run.
     Claims are uncoloured: --text-2 with a dashed --line-control border.
     Border style carries meaning too: solid = checked, dashed = nothing to
     check it with, dotted = we computed it. */
  --action:        #FF6A16;
  --verify:        #00E887;
  --caution:       #FFD000;
  --model:         #5CC8FF;
  --danger:        #FF3B5C;
  --focus:         #FFFFFF;  /* :focus-visible ring, 19.8:1 on --bg */

  /* on-color foregrounds — near-black on orange is 6.90:1; white would be 2.6:1 */
  --on-action:     #0A0A0C;

  /* tinted fills + borders (rgba over the surface they sit on) */
  --action-bg:     rgba(255,106,22,.12);
  --verify-bg:     rgba(0,232,135,.10);   --verify-bd:  rgba(0,232,135,.40);
  --caution-bg:    rgba(255,208,0,.08);   --caution-bd: rgba(255,208,0,.45);
  --model-bg:      rgba(92,200,255,.08);  --model-bd:   rgba(92,200,255,.45);
  --danger-bg:     rgba(255,59,92,.05);   --danger-bd:  rgba(255,59,92,.30);


  /* ── type ── */
  --font-ui:   'Titillium Web', system-ui, sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, Menlo, monospace;

  /* ── radii ── */
  --r-chip: 3px;   /* status pills, badges */
  --r-row:  6px;   /* list rows, buttons */
  --r-card: 8px;   /* cards */
  --r-pill: 22px;  /* filter chips, like buttons */
  --r-sheet:16px;  /* bottom sheet top corners */

  /* ── legacy aliases ──────────────────────────────────────────────────────
     The old palette names still appear across ~600 CSS rules; mapping them onto
     the new values is what made the token swap shippable in one step.
     --accent / --accent2 are gone: every surviving orange usage now names
     --action directly, so the color cannot drift back onto non-actions. */
  --card:      var(--surface);
  --card2:     var(--surface-raised);
  --border:    var(--line);
  --on-accent: var(--on-action);
  --dim:       var(--text-3);
  --muted:     var(--text-2);
  --red:       var(--danger);

  /* Dark-only (v4 §4): native pickers, selects and scrollbars render dark even
     when the OS is light. */
  color-scheme: dark;
}
/* v4 §4: more contrast on request — the floor text steps up to --text-2 and
   hairlines become control-weight. */
@media (prefers-contrast: more){
  :root{--text-3:#B4B4CC;--line:var(--line-control)}
  .proof-chip,.cmt-proven{border-width:1.5px}
}
/* Forced colours: chips keep a border in CanvasText; the SVG glyphs are
   currentColor, so the word and the glyph carry the meaning. */
@media (forced-colors: active){
  .proof-chip,.cmt-proven{border:1px solid CanvasText}
}
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overscroll-behavior:none}
body{background:var(--bg);color:var(--text-body);font-family:var(--font-ui);-webkit-tap-highlight-color:transparent}

/* ── SHELL ── */
.app{display:flex;flex-direction:column;height:100dvh;overflow:hidden}

/* ── HEADER ── */
/* Still 402x40 and still 10/18/11 of breathing room — but the vertical padding
   now lives on the CHILDREN rather than the header, so the two controls fill
   the header's full height instead of being 19px slivers inside it. Same
   pixels rendered, ~2x the tap target.
   FLAGGED: that makes them 40px, not 44px. The mockup fixes the header at 40px,
   so 44 cannot fit without changing its height; 40 is as close as the visual
   system allows and is a real improvement on 19. */
.header{display:flex;align-items:stretch;justify-content:space-between;gap:12px;
  padding:0 18px;background:transparent;border-bottom:1px solid var(--line);
  flex:none;z-index:50}
.logo-h{margin:0;display:flex;align-items:stretch;flex:none}
.logo{margin:0;display:flex;align-items:center;padding:10px 0 11px;
  background:transparent;border:0;cursor:pointer;
  font-family:var(--font-mono);font-weight:600;font-size:14px;letter-spacing:.06em;
  text-transform:none;color:var(--text-hi);flex:none}
.logo-slash{color:var(--action)}
/* Plain slug: Mono 10.5/400 .06em --text-3. The chip variant states build
   state and is the way into setup, so it is a real button — visually identical
   to the mockup's span. */
.hdr-slug{display:flex;align-items:center;
  font-family:var(--font-mono);font-size:10.5px;font-weight:400;line-height:normal;letter-spacing:.06em;
  color:var(--text-3);background:transparent;border:0;padding:10px 0 11px;flex:none;white-space:nowrap;
  text-align:right;cursor:default}
button.hdr-slug{cursor:pointer}
.hdr-slug-upper{text-transform:uppercase;letter-spacing:.08em}
.hdr-slug-lg{font-size:11px}
/* The chip keeps its 2px/7px box; the 10/11 that makes the button 40px tall
   is applied as margin so the visible chip is unchanged. */
.hdr-slug-chip{font-size:10px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;
  color:var(--text-body);border:1px solid var(--line-dashed);border-radius:var(--r-chip);
  padding:2px 7px;margin:10px 0 11px;align-self:center}

.model-strip{display:flex;gap:6px;overflow-x:auto;padding:0 0 4px;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.model-strip::-webkit-scrollbar{display:none}
.mbtn{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;padding:0 13px;border:1px solid var(--line-control);background:transparent;color:var(--text-3);border-radius:var(--r-pill);cursor:pointer;transition:all .15s;white-space:nowrap;flex-shrink:0}
.mbtn.active{background:var(--action-bg);border-color:var(--action);color:var(--action);font-weight:600}

/* ── BODY ── */
.body{flex:1;overflow:hidden;display:flex;flex-direction:column}

/* ── CAT STRIP (mobile) ── */
.cat-strip{display:flex;gap:6px;overflow-x:auto;padding:10px 14px;border-bottom:1px solid var(--border);-webkit-overflow-scrolling:touch;scrollbar-width:none;background:var(--surface);flex-shrink:0}
.cat-strip::-webkit-scrollbar{display:none}
.cbtn{font-family:var(--font-mono);font-size:10.5px;letter-spacing:.06em;text-transform:uppercase;padding:0 14px;border:1px solid var(--line-control);background:transparent;color:var(--text-3);border-radius:var(--r-pill);cursor:pointer;white-space:nowrap;flex-shrink:0;transition:all .15s;position:relative}
.cbtn.active{background:var(--action-bg);border-color:var(--action);color:var(--action);font-weight:600}
.cbtn-dot{position:absolute;top:2px;right:2px;width:7px;height:7px;border-radius:50%;background:var(--text-hi);border:1.5px solid var(--bg)}

/* ── PARTS AREA ── */
.parts-area{flex:1;overflow-y:auto;padding:13px 18px 0;-webkit-overflow-scrolling:touch}
.slots-list{display:flex;flex-direction:column;gap:8px}

/* ── SLOT CARD ── */
.slot-card{background:var(--surface);border:1px solid var(--line);border-radius:7px;overflow:hidden;transition:border-color .18s}
.slot-card.sel{border-color:var(--line-control)}
.slot-card.warn{border-color:var(--caution-bd)}
.slot-card.conflict{border-color:rgba(255,59,92,.5)}
.slot-hdr{display:flex;align-items:center;gap:11px;padding:11px 13px;cursor:pointer;user-select:none;-webkit-user-select:none;min-height:60px;width:100%;box-sizing:border-box;text-align:left;background:transparent;border:0;font-family:inherit;color:inherit}
.slot-hdr:active{background:rgba(255,255,255,.03)}
.slot-info{flex:1;min-width:0}
.slot-name{font-family:var(--font-ui);font-weight:600;font-size:15px;letter-spacing:normal;color:var(--text-hi);line-height:normal}
.slot-sel-text{font-family:var(--font-mono);font-size:10.5px;color:var(--text-3);margin-top:2px;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.slot-desc-text{font-family:var(--font-mono);font-size:10.5px;color:var(--text-3);margin-top:2px;font-weight:400;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* ── SLOT ROW (#5b) ──
   Bracket marker in mono, not a filled orb; every row ends in a price. */
.slot-mark{font-family:var(--font-mono);font-size:11.5px;font-weight:400;flex:none;color:var(--text-3)}
.slot-mark-inst{color:var(--text-hi)}
.slot-mark-wish{color:var(--model)}
.slot-mark-warn{color:var(--caution)}
.slot-mark-conflict{color:var(--danger)}
.slot-price{font-family:var(--font-mono);font-size:11.5px;color:var(--text-3);flex:none;white-space:nowrap}

/* ── PART SHEET (#5b) ── */
.sheet-scrim{position:fixed;inset:0;z-index:200;display:flex;flex-direction:column;
  justify-content:flex-end;background:rgba(4,4,6,.7)}
.sheet-scrim-btn{flex:1;border:none;background:transparent;cursor:pointer;min-height:44px}
.sheet{background:var(--nav);border-top:1px solid var(--line-strong);
  border-radius:var(--r-sheet) var(--r-sheet) 0 0;padding:12px 18px 24px;
  max-height:82vh;display:flex;flex-direction:column;min-height:0;overflow:hidden}
.sheet:focus{outline:none}
.sheet-hdr{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:11px;flex:none}
/* A long list needs a visible scroll affordance; the mockup never had to show
   one because its sample slot had three options that fit. */
.sheet-body::-webkit-scrollbar{width:3px}
.sheet-body::-webkit-scrollbar-thumb{background:var(--line-dashed);border-radius:2px}
.sheet-title{font-family:var(--font-ui);font-weight:700;font-size:19px;color:var(--text-hi);margin:0;
  text-transform:none;letter-spacing:normal}
.sheet-x{width:44px;height:44px;flex:none;border:1px solid var(--line-control);border-radius:22px;
  background:transparent;color:var(--text-2);font-family:var(--font-mono);font-size:15px;cursor:pointer}
.sheet-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;
  -webkit-overflow-scrolling:touch;display:flex;flex-direction:column;gap:8px}
/* The cards must not be squeezed by the scroll container either. */
.sheet-body>*{flex:none}
.sheet-more{width:100%;min-height:46px;border:1px solid var(--line-control);border-radius:var(--r-row);
  background:transparent;color:var(--text-2);font-family:var(--font-mono);font-size:11.5px;
  letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.sheet-more:hover{border-color:var(--text-2);color:var(--text-hi)}

.slot-install{display:block;width:calc(100% - 28px);min-height:44px;margin:0 14px 12px;
  border:1px solid var(--line-control);border-radius:var(--r-row);background:transparent;
  color:var(--text-hi);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;
  text-transform:uppercase;cursor:pointer}
.slot-tag{font-family:var(--font-mono);font-size:10px;font-weight:700;letter-spacing:.08em;padding:2px 6px;border-radius:3px;white-space:nowrap;flex-shrink:0}
.t-maint{background:transparent;color:var(--text-2);border:1px solid var(--line-dashed)}
.t-pop{background:transparent;color:var(--text-2);border:1px solid var(--line)}
.t-best{background:rgba(200,200,220,.07);color:var(--text-2);border:1px solid var(--line-dashed)}
.t-race{background:transparent;color:var(--text-2);border:1px solid var(--line-dashed)}
.t-snd{background:transparent;color:var(--text-2);border:1px solid var(--line-dashed)}
.t-lb{background:transparent;color:var(--text-2);border:1px solid var(--line)}
.t-uni{background:transparent;color:var(--text-2);border:1px solid var(--line)}
.t-oth{background:rgba(100,100,160,.08);color:var(--muted);border:1px solid var(--border)}

/* ── VARIANT PICKER ── */
.v-alert{font-size:11px;padding:6px 8px;border-radius:5px;margin-bottom:8px;display:flex;gap:6px;align-items:flex-start;line-height:1.4}
.v-alert.warn{background:var(--caution-bg);color:var(--caution);border-left:2px solid var(--caution)}
.v-alert.conflict{background:rgba(255,59,92,.06);color:var(--red);border-left:2px solid var(--red)}
.v-alert.rec{background:var(--surface-raised);color:var(--text);border-left:2px solid var(--line-strong)}
.vcard{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-card);padding:12px 13px;transition:border-color .15s,background .15s;position:relative;overflow:hidden}
.vcard::before{content:'';position:absolute;top:0;left:0;right:0;height:2px;background:transparent;transition:background .15s}
.vcard.vactive{border-color:var(--action);background:var(--surface-raised)}
.vcard.vactive::before{background:var(--action)}
.vc-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:2px}
.vc-brand{font-family:var(--font-mono);font-size:10px;font-weight:600;color:var(--text-3);letter-spacing:.14em;text-transform:uppercase}
.vc-price{font-family:var(--font-mono);font-size:15px;color:var(--readout);font-weight:600;font-variant-numeric:tabular-nums}
.vc-name-row{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:3px}
.vc-name{font-family:var(--font-ui);font-weight:600;font-size:16px;color:var(--text-hi)}
/* Blue: a fact about relevance to your car, not an action. Held at the 10px
   floor rather than the mockup's 8.5px (06-accessibility.md). */
.vc-rec-chip{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  text-transform:uppercase;color:var(--text-2);border:1px solid var(--line);
  border-radius:var(--r-chip);padding:2px 5px;flex:none}
.vc-rec-curated{color:var(--text-2);border-color:var(--line-dashed)}
.vc-actions{display:flex;align-items:center;gap:7px;margin-top:11px}
.vc-rating{font-family:var(--font-mono);font-size:11px;color:var(--text-3);white-space:nowrap}
.vc-like{display:inline-flex;align-items:center;gap:5px;font-family:var(--font-mono);font-size:11.5px;font-weight:600;letter-spacing:.04em;padding:0 13px;border:1px solid var(--line-control);border-radius:22px;background:transparent;color:var(--muted);cursor:pointer;transition:all .15s}
.vc-like:hover{border-color:var(--muted);color:var(--text)}
.vc-like.on{border-color:var(--action);background:rgba(255,106,22,.12);color:var(--action)}
.vc-like-ic{font-size:11px;filter:grayscale(1);opacity:.7;transition:all .15s}
.vc-like.on .vc-like-ic{filter:none;opacity:1}
.vc-like-n{margin-left:2px;padding-left:6px;border-left:1px solid currentColor;opacity:.85;font-size:10px;letter-spacing:.04em}

/* ── RECOMMENDED FOR YOUR BUILD ── */
.rfy{border:1px solid var(--line-strong);background:var(--surface-raised);border-radius:8px;padding:10px;margin-bottom:8px}
.rfy-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.rfy-badge{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--text-2);font-weight:700}
.rfy-ctx{font-family:var(--font-mono);font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--dim)}
.rfy-pick{font-family:var(--font-ui);font-weight:700;font-size:15px;text-transform:uppercase;letter-spacing:.04em;color:#fff;display:flex;align-items:baseline;gap:8px}
.rfy-price{font-family:var(--font-mono);font-size:12px;color:var(--readout);font-weight:700}
.rfy-why{font-size:11px;color:var(--text);line-height:1.5;font-weight:300;margin-top:3px}
.rfy-alts{margin-top:8px;padding-top:7px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:5px}
.rfy-alt{font-size:10px;line-height:1.45}
.rfy-alt-name{font-family:var(--font-mono);font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);margin-right:6px}
.rfy-alt-why{color:var(--dim);font-weight:300}
.rfy-note{margin-top:7px;font-size:10px;line-height:1.45;color:var(--text-2)}
.vc-why{font-size:13px;line-height:1.45;color:var(--text-2);text-wrap:pretty;margin:7px 0 0}
.vc-stats{display:flex;gap:4px;margin-bottom:7px}
.vc-notlisted{margin:0 0 7px;font-family:var(--font-mono);font-size:10.5px;color:var(--text-2)}
.vcstat{flex:1;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:4px;padding:4px 3px;text-align:center}
.vcstat-label{font-family:var(--font-mono);font-size:10px;color:var(--dim);letter-spacing:.05em;text-transform:uppercase}
.vcstat-val{font-family:var(--font-ui);font-weight:700;font-size:15px;color:var(--model);line-height:1.2}
.vcstat-val.zero{color:var(--dim);font-size:12px}
.vc-pc{display:flex;gap:8px;font-size:10px;line-height:1.45;margin-bottom:6px}
.vc-pros{color:var(--text)}.vc-cons{color:var(--text)}
.vc-diff{font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;margin-bottom:8px}
.d-plug,.d-diy,.d-pro{color:var(--text-2)}
.vc-btn{flex:1;min-height:44px;height:44px;padding:0 10px;border:1px solid var(--line-control);background:transparent;color:var(--text-2);font-family:var(--font-ui);font-weight:700;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;border-radius:var(--r-row);cursor:pointer;transition:all .15s}
.vc-btn:active,.vc-btn:hover{border-color:var(--text-2);color:var(--text-hi)}
.vc-btn.vsel{background:var(--action);border-color:var(--action);color:var(--on-action)}
.vc-btn.vsel:active,.vc-btn.vsel:hover{filter:brightness(1.08)}
.vc-buy{display:flex;align-items:center;justify-content:center;min-height:44px;color:var(--text-3);text-decoration:none;font-family:var(--font-mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;margin-top:11px}
.vc-buy:hover{color:var(--text-2)}

/* ── TIME ESTIMATES ── */
.t-est-row{display:flex;align-items:stretch;margin:6px 0 8px;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:6px;overflow:hidden}
.t-est-box{flex:1;padding:7px 9px;display:flex;flex-direction:column;gap:2px}
.t-est-divider{width:1px;background:var(--border);flex-shrink:0}
.t-est-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim)}
.t-est-val{font-family:var(--font-ui);font-weight:700;font-size:17px;color:var(--model);letter-spacing:.02em;line-height:1}
/* "No sourced stock time yet" is a sentence, not an estimate. */
.t-est-none{color:var(--text-2);font-size:13px;line-height:1.3;letter-spacing:0}
/* R10: a swap card names the fitted part, so it wraps; smaller, same neutral colour. */
.t-est-swap{font-size:13px;line-height:1.3;letter-spacing:0}

/* ── PERF BAR ── */
.perf-bar-wrap{margin:6px 0 8px;padding:8px 9px;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:6px}
.perf-bar-hdr{display:flex;justify-content:space-between;align-items:center;margin-bottom:5px}
.perf-tier{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;padding:2px 7px;border-radius:3px;font-weight:700}
.perf-range{font-family:var(--font-mono);font-size:10px;color:var(--muted)}
.perf-track{height:4px;background:rgba(255,255,255,.08);border-radius:2px;position:relative;margin-bottom:4px}
.perf-fill{height:4px;border-radius:2px;position:absolute;transition:left .3s,width .3s}
.perf-footer{font-family:var(--font-mono);font-size:10px;color:var(--dim);letter-spacing:.05em}
/* metric toggle */
.perf-metric-toggle{display:flex;gap:4px;align-items:center}
.pmtbtn{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;padding:4px 10px;border-radius:4px;border:1px solid var(--line-control);background:transparent;color:var(--dim);cursor:pointer;text-transform:uppercase;transition:all .15s}
.pmtbtn.pma{background:var(--action-bg);border-color:var(--action);color:var(--action);font-weight:600}
.pmtbtn:not(.pma):hover{border-color:var(--muted);color:var(--muted)}

/* ── BUILD PANEL ── */
.build-panel{display:flex;flex-direction:column;overflow:hidden;flex:1}
.build-inner{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px}
.gauges{display:flex;flex-direction:column;gap:10px;margin-bottom:14px}
.g-row{display:flex;justify-content:space-between;margin-bottom:4px}
.g-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;color:var(--muted);text-transform:uppercase}
.g-val{font-family:var(--font-ui);font-weight:700;font-size:13px;color:#fff}
.g-track{height:3px;background:var(--border);border-radius:2px;overflow:hidden}
.g-fill{height:100%;border-radius:2px;transition:width .4s cubic-bezier(.4,0,.2,1)}
.ghp{background:var(--fill-neutral)}
.gtq{background:var(--model)}
.gcost{background:var(--fill-neutral)}
.speed-row{display:flex;border:1px solid var(--border);border-radius:8px;overflow:hidden;margin-top:6px}
.speed-box{flex:1;padding:12px 8px;display:flex;flex-direction:column;align-items:center;gap:2px}
.spd-divider{width:1px;background:var(--border)}
.spd-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.spd-val{font-family:var(--font-ui);font-weight:700;font-size:28px;line-height:1;color:var(--model)}
.spd-val.green{color:var(--model)}
.spd-unit{font-size:13px;font-weight:400;color:var(--muted);margin-left:1px}
.spd-delta{font-family:var(--font-mono);font-size:10px;color:var(--model);margin-top:1px}
.build-empty{text-align:center;padding:32px 16px;color:var(--dim);font-size:12px;line-height:1.6}
.build-empty-icon{font-size:32px;margin-bottom:10px;opacity:.4}
.bitem{display:flex;align-items:flex-start;gap:8px;padding:10px;border-radius:7px;margin-bottom:6px;border:1px solid transparent;background:rgba(255,255,255,.02)}
.bwarn{border-color:var(--caution-bd);background:var(--caution-bg)}
.bconflict{border-color:rgba(255,59,92,.2);background:rgba(255,59,92,.03)}
.borb{width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:10px;flex-shrink:0;margin-top:1px}
.bok{background:transparent;color:var(--text-2)}.bwicon{background:var(--caution-bg);color:var(--caution)}.bcicon{background:rgba(255,59,92,.1);color:var(--red)}
.bitem-name{font-family:var(--font-ui);font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#fff;line-height:1.2}
.bitem-brand{font-size:10px;color:var(--text-3);margin-top:1px;font-weight:500}
.bitem-price{font-size:10px;color:var(--muted);margin-top:1px}
.brm{margin-left:auto;background:transparent;border:none;color:var(--dim);cursor:pointer;font-size:20px;padding:2px 6px;line-height:1;flex-shrink:0;transition:color .15s}
.brm:active,.brm:hover{color:var(--red)}
.alerts{padding:10px;border-top:1px solid var(--border);flex-shrink:0}
.alerts-title{font-family:var(--font-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.alert-item{font-size:10px;padding:5px 7px;border-radius:4px;margin-bottom:4px;line-height:1.4;display:flex;gap:5px}
.ai-warn{background:var(--caution-bg);color:var(--caution);border-left:2px solid var(--caution)}
.ai-conflict{background:rgba(255,59,92,.05);color:var(--red);border-left:2px solid var(--red)}

/* ── LEADERBOARD ── */
.lb-area{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px}
.lb-time{text-align:right;flex-shrink:0}
.lc-tuner{background:transparent;color:var(--text-2);border-color:var(--line-dashed)}
.lc-turbo{background:rgba(200,200,220,.07);color:var(--text-2);border-color:var(--line-dashed)}
.lc-fuel{background:transparent;color:var(--text-2);border-color:var(--line-dashed)}
.lc-mani{background:transparent;color:var(--text-2);border-color:var(--line-dashed)}
.lc-dp{background:transparent;color:var(--text-2);border-color:var(--line-dashed)}
.lc-port{background:transparent;color:var(--text-2);border-color:var(--line-dashed)}
.lb-da{font-family:var(--font-mono);font-size:10px;color:var(--dim);margin-top:6px}

/* ── BOTTOM NAV ── */
/* ── TAB BAR (03-components.md; identical across #4a–#4f and #5a/#5b) ──
   One row, one label per item, no icons. The active item is the only orange
   thing here, and it carries the inset top bar as well as the colour so the
   state does not rest on hue alone. Declared once — the old rule set was
   split across two blocks that disagreed on background and height. */
.bottom-nav{display:flex;flex:none;min-height:52px;padding-bottom:22px;
  background:var(--nav);border-top:1px solid var(--line);z-index:50}
.bnav{flex:1;min-height:52px;display:flex;align-items:center;justify-content:center;
  background:transparent;border:none;cursor:pointer;padding:0;
  font-family:var(--font-mono);font-weight:400;font-size:10.5px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--text-3);transition:color .15s}
.bnav.active{color:var(--action);font-weight:600;box-shadow:inset 0 2px 0 var(--action)}

/* Keyboard focus must be visible on every control, including the ones that
   were <div>s until now. v4 C6: white, 2px, 2px offset (19.8:1 on --bg). Not
   yellow, which now means "flag", and not orange, which means "press". The
   offset leaves a dark gap, so it reads on the orange primary too. */
:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.slot-hdr:focus-visible,.admin-var:focus-visible{outline-offset:-2px}
::-webkit-scrollbar{width:3px;height:3px}
::-webkit-scrollbar-track{background:transparent}
::-webkit-scrollbar-thumb{background:var(--border);border-radius:2px}

/* ── GARAGE / PROFILE ── */
/* The mockup's scroll regions are overflow:hidden, so they reserve nothing for
   a scrollbar and content is a full 366px inside the 18px gutters. Our overlay
   scrollbar was taking 2px off every screen. Hidden here — the same treatment
   the model and category strips already use — so scrolling still works by
   wheel, touch and keyboard but the measurements line up. */
.garage-area,.parts-area,.times-area,.lb-area,.profile-area,.build-inner{
  scrollbar-width:none}
.sheet-body{scrollbar-width:thin;scrollbar-color:var(--line-dashed) transparent}
.garage-area::-webkit-scrollbar,.parts-area::-webkit-scrollbar,.times-area::-webkit-scrollbar,
.lb-area::-webkit-scrollbar,.profile-area::-webkit-scrollbar,.build-inner::-webkit-scrollbar,
.garage-area{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:0}
/* Garage lays out its own full-bleed bands; Activation and Planner still take a
   plain gutter until their own pixel pass. */
.screen-gutter{padding:11px 18px 0}
.garage-hero{padding:10px 18px;border-bottom:1px solid var(--line)}
.garage-body{padding:10px 18px 0}
.garage-hero::before{content:none}
/* ── GARAGE IDENTITY + STAT TILES (04-screens.md #4a) ──
   Identity is a quiet mono kicker over the car name; the three tiles are
   separate bordered cards, not one segmented strip. v4: a measured value is
   --readout, an estimate --model (.gh-model), a claim --text-2 (.gh-claim). */
.gh-id{font-family:var(--font-mono);font-size:10px;font-weight:400;line-height:normal;letter-spacing:.16em;
  text-transform:uppercase;color:var(--text-3)}
.gh-car{font-family:var(--font-ui);font-weight:700;font-size:22px;letter-spacing:-.01em;
  color:var(--text-hi);line-height:1.15;margin-top:1px}
.gh-engine{font-weight:400;font-size:15px;color:var(--text-3)}
.gh-stats{display:flex;gap:8px;margin-top:9px}
.gh-stat{flex:1;min-width:0;border:1px solid var(--line);border-radius:var(--r-row);
  background:var(--surface);padding:9px 11px}
.gh-stat-wide{flex:1.2}
.gh-stat-lbl{font-family:var(--font-mono);font-size:9.5px;line-height:normal;letter-spacing:.14em;
  text-transform:uppercase;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gh-stat-row{display:flex;align-items:baseline;gap:6px;margin-top:2px}
.gh-stat-wide .gh-stat-row{gap:7px}
.gh-stat-val{font-family:var(--font-ui);font-weight:700;font-size:30px;line-height:1;letter-spacing:normal;
  color:var(--readout);font-variant-numeric:tabular-nums}
/* v4: an estimate is blue, a claim is uncoloured. Colour never upgrades a number. */
.gh-stat-val.gh-model{color:var(--model)}
.gh-stat-val.gh-claim{color:var(--text-2)}
.gh-stat-sub .gh-model{color:var(--model)}
.gh-stat-sfx{font-family:var(--font-mono);font-size:10px;line-height:normal;letter-spacing:normal;color:var(--text-3);white-space:nowrap}
/* P1-10: an estimate is a range, set smaller so "10.9–11.3" fits an 83px tile at 375px. */
/* ~77px of content per tile at 375px. Measured at 0.55em per digit:
   "6.3–7.3" 22px ≈ 70px · "9.1–10.5" 19px ≈ 71px · "10.9–11.3" 17px ≈ 73px. */
.gh-stat-est{font-size:22px;white-space:nowrap}
.gh-stat-est-long{font-size:19px}
.gh-stat-est-xlong{font-size:17px}
.gh-stat-sub{font-family:var(--font-mono);font-size:10px;line-height:1.25;color:var(--text-3);margin-top:3px}
.gh-est-note{font-family:var(--font-mono);font-size:10px;line-height:1.35;letter-spacing:.06em;
  text-transform:uppercase;color:var(--text-3);margin-top:6px}
.gh-stat-wide .gh-stat-sfx{font-size:10.5px}
.gh-gain{color:var(--model)}
.gh-verified{color:var(--verify)}

/* One orange action per screen, at the primary-button spec (03-components). */
.g-cta{width:100%;min-height:46px;margin-top:9px;border:none;border-radius:var(--r-row);
  background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;
  font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}
.g-tertiary{width:100%;min-height:44px;margin-top:4px;border:none;background:transparent;
  color:var(--text-2);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;
  text-transform:uppercase;cursor:pointer;text-decoration:underline;text-underline-offset:3px}

/* Section headings are Mono 10/600 .16em --text-3 with an optional counter on
   the right — the one heading treatment used across every #4/#5 screen. */
.section-title-plain{display:block}
.act-h2-mark{color:var(--action)}
.parts-area .section-title{margin-bottom:9px}
.section-title{font-family:var(--font-mono);font-weight:600;font-size:10px;text-transform:uppercase;letter-spacing:.16em;color:var(--text-3);margin:0 0 8px;display:flex;justify-content:space-between;align-items:center;gap:8px}
.section-count{font-family:var(--font-mono);font-weight:600;font-size:10px;letter-spacing:.16em;color:var(--text-body)}
.section-title button{font-family:var(--font-ui);font-weight:700;font-size:11px;letter-spacing:.06em;text-transform:uppercase;background:transparent;border:1px solid var(--line-control);color:var(--muted);padding:3px 10px;border-radius:4px;cursor:pointer}
.section-title button:active{color:#fff;border-color:var(--action)}
.mod-row{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:7px;margin-bottom:5px;background:rgba(255,255,255,.02);border:1px solid transparent}
.mod-row.installed{border-color:var(--line-strong);background:var(--surface)}
.mod-row.wishlist{border-color:var(--model-bd);background:var(--surface)}
.mo-inst{background:var(--surface-raised);color:var(--text-hi)}
.mod-name{flex:1;min-width:0}
.mod-n{font-family:var(--font-ui);font-weight:600;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#fff;line-height:1.2}
.mod-b{font-size:10px;color:var(--muted);margin-top:1px}

/* ── TIMES LOG ── */
.times-area{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px}
.best-times{display:flex;gap:8px;margin-bottom:14px}
.bt-card{flex:1;background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px;text-align:center;position:relative;overflow:hidden}
.bt-card::before{content:'';position:absolute;top:0;left:0;right:0;height:2px}
.bt-card.speed-card::before{background:var(--fill-neutral)}
.bt-card.strip-card::before{background:var(--line-strong)}
.bt-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
.bt-val{font-family:var(--font-ui);font-weight:700;font-size:28px;color:var(--readout);line-height:1}
.bt-val.blue{color:var(--readout)}
.bt-unit{font-size:13px;font-weight:400;color:var(--muted);margin-left:1px}
.bt-sub{font-size:10px;color:var(--muted);margin-top:3px;font-family:var(--font-mono)}
.add-run-btn{width:100%;padding:12px;border:1px solid var(--line-control);background:transparent;color:var(--muted);font-family:var(--font-ui);font-weight:700;font-size:14px;letter-spacing:.08em;text-transform:uppercase;border-radius:8px;cursor:pointer;transition:all .15s;margin-bottom:10px}
.add-run-btn:active,.add-run-btn:hover{border-color:var(--action);color:var(--action)}
.run-form{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px}
.rf-title{font-family:var(--font-ui);font-weight:700;font-size:16px;text-transform:uppercase;letter-spacing:.05em;color:#fff;margin-bottom:12px}
.rf-venue{margin:-4px 0 12px;font-family:var(--font-ui);font-size:13px;line-height:1.4;color:var(--text-2)}
.rf-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.rf-field{display:flex;flex-direction:column;gap:4px}
.rf-field.full{grid-column:1/-1}
.rf-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
/* 44px floor: these sat at 38px, which is under the target minimum the rest
   of the app holds — and this is the form the whole proof story runs through. */
.rf-input{background:rgba(255,255,255,.05);border:1px solid var(--line-control);border-radius:5px;padding:8px 10px;min-height:44px;color:var(--text);font-family:var(--font-ui);font-size:13px;-webkit-appearance:none;width:100%}
.rf-input:focus{border-color:var(--text-hi);background:rgba(255,255,255,.06)}
.rf-input option{background:var(--card2);color:var(--text)}
.rf-btns{display:flex;gap:8px}
.rf-save{flex:1;padding:10px;background:var(--action);border:none;color:var(--on-accent);font-family:var(--font-ui);font-weight:700;font-size:14px;letter-spacing:.1em;text-transform:uppercase;border-radius:6px;cursor:pointer}
.rf-cancel{padding:10px 16px;background:transparent;border:1px solid var(--line-control);color:var(--muted);font-family:var(--font-ui);font-weight:700;font-size:14px;letter-spacing:.1em;text-transform:uppercase;border-radius:6px;cursor:pointer}
.run-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-row);padding:8px 12px;margin-bottom:6px;position:relative}
.run-top{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:8px}
.run-date{font-family:var(--font-mono);font-size:10px;color:var(--muted)}
.run-type{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;padding:2px 7px;border-radius:var(--r-chip);background:rgba(200,200,220,.07);color:var(--text-2);border:1px solid var(--line-dashed)}
.run-times{display:flex;gap:12px;margin-bottom:8px}
.run-time-big{font-family:var(--font-mono);font-weight:600;font-size:17px;color:var(--readout);line-height:1.2;font-variant-numeric:tabular-nums}
.run-time-lbl{font-family:var(--font-mono);font-size:10px;color:var(--muted);letter-spacing:.1em;text-transform:uppercase}
.run-chips{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:6px}
.run-chip{font-family:var(--font-mono);font-size:10px;padding:2px 6px;border-radius:3px;background:rgba(255,255,255,.05);color:var(--muted);border:1px solid var(--border)}
.run-del{position:absolute;top:10px;right:10px;background:transparent;border:none;color:var(--dim);font-size:16px;cursor:pointer;padding:2px 6px;line-height:1}
.run-del:hover{color:var(--red)}
.run-note{font-size:11px;color:var(--muted);font-weight:300;font-style:italic}
/* ── VERIFIED EDITS S1 ── actions stack full-width (375 first), 44px floor */
.run-actions{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.run-edit-btn,.run-del-full{width:100%;min-height:44px;padding:10px 14px;border-radius:6px;font-family:var(--font-ui);font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.run-edit-btn{background:transparent;border:1px solid var(--line-control);color:var(--text)}
.run-del-full{background:transparent;border:1px solid var(--line);color:var(--muted)}
.run-del-full:hover{color:var(--red);border-color:var(--red)}
.run-history-title{margin:12px 0 6px}
.run-history{list-style:none;margin:0;padding:0;font-family:var(--font-mono);font-size:11px;line-height:1.6;color:var(--text-2);overflow-wrap:anywhere}
.run-history li{padding:2px 0;border-bottom:1px solid var(--line)}
.rf-title{margin-top:0}
.rf-edit-evidence{margin:0 0 12px;font-family:var(--font-ui);font-size:13px;line-height:1.4;color:var(--text-2)}
.rf-undo{width:100%;min-height:44px;margin-top:8px;border:1px solid var(--line-control);border-radius:6px;background:transparent;color:var(--text);font-family:var(--font-ui);font-weight:700;font-size:13px;letter-spacing:.06em;cursor:pointer}
.rf-edit-error{margin-bottom:10px}
.rf-away-error{flex:none;margin:10px 14px 0;font-size:12px}
.pub-edited{font-family:var(--font-mono);font-size:10px;color:var(--text-2);margin-top:2px;overflow-wrap:anywhere}
/* ── DRAGGY UPLOAD ── */
.draggy-upload-area{margin-bottom:12px}
.draggy-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;padding:11px;border:1.5px dashed var(--action);border-radius:8px;background:rgba(255,106,22,.04);color:var(--action);font-family:var(--font-ui);font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s}
.draggy-btn:hover{background:rgba(255,106,22,.1);border-style:solid}
.draggy-spin{display:inline-block;animation:spin .8s linear infinite;font-size:16px}
@keyframes spin{to{transform:rotate(360deg)}}
.draggy-preview{border:1px solid var(--border);border-radius:8px;overflow:hidden}
.draggy-img{width:100%;max-height:160px;object-fit:cover;display:block}
.draggy-preview-actions{display:flex;align-items:center;gap:8px;padding:7px 10px;background:var(--surface);border-top:1px solid var(--line-strong)}
.draggy-ok{flex:1;font-family:var(--font-mono);font-size:10px;color:var(--text-2);letter-spacing:.08em;text-transform:uppercase}
.draggy-reupload{font-family:var(--font-ui);font-weight:700;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);border:1px solid var(--line-control);background:transparent;border-radius:4px;padding:3px 8px;cursor:pointer}
.draggy-clear{background:transparent;border:none;color:var(--dim);font-size:16px;cursor:pointer;padding:2px 4px;line-height:1}
.draggy-clear:hover{color:var(--red)}
.draggy-error{font-size:11px;color:var(--red);margin-top:7px;padding:6px 8px;background:rgba(255,59,92,.06);border-radius:5px;border-left:2px solid var(--red)}
/* ── SAVE TOAST ── */
.save-toast{background:var(--surface-raised);border:1px solid var(--line-strong);border-radius:6px;padding:9px 14px;margin-bottom:10px;font-family:var(--font-mono);font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--text-hi);text-align:center;animation:toastIn 150ms ease-out}
@keyframes toastIn{from{opacity:0}to{opacity:1}}

/* ── TRAP CHART ── */
.trap-chart-card{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px}
.tc-title{font-family:var(--font-ui);font-weight:700;font-size:20px;text-transform:uppercase;letter-spacing:.04em;color:#fff;line-height:1}
.tc-sub{font-size:11px;color:var(--muted);margin:3px 0 12px;font-weight:300}
.tc-svg{width:100%;height:auto;display:block;background:rgba(0,0,0,.25);border:1px solid var(--border);border-radius:8px}
.tc-grid{stroke:rgba(255,255,255,.06);stroke-width:1}
.tc-axis-lbl{fill:var(--dim);font-family:var(--font-mono);font-size:10px}
.tc-ref-line{stroke:var(--model);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.tc-real-dot{fill:var(--text-3);stroke:#0a0a0c;stroke-width:1}
.tc-you-dot{fill:var(--readout);stroke:#0a0a0c;stroke-width:1.5}
.tc-you-line{stroke:var(--text-2);stroke-width:1;stroke-dasharray:3 3}
.tc-legend{display:flex;gap:14px;margin-top:8px;flex-wrap:wrap}
.tc-legend-item{display:flex;align-items:center;gap:5px;font-family:var(--font-mono);font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.tc-legend-item i{width:12px;height:3px;border-radius:2px;display:inline-block;flex-shrink:0}
.tc-sw-ref{background:var(--model)}
.tc-sw-real{background:var(--text-3);width:8px;height:8px;border-radius:50%}
.tc-sw-you{background:var(--readout);width:8px;height:8px;border-radius:50%}
.tc-stat{margin-top:10px;padding:8px 10px;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:6px;font-size:11px;color:var(--text);line-height:1.5}
.tc-stat strong{color:var(--model)}
.tc-lookup{margin-top:10px;padding:10px;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:6px}
.tc-lookup-lbl{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--dim);display:block;margin-bottom:6px}
.tc-lookup-row{display:flex;align-items:center;gap:8px}
.tc-lookup-input{flex:1;min-width:0;background:var(--surface);border:1px solid var(--line-control);border-radius:5px;padding:8px 10px;color:#fff;font-family:var(--font-mono);font-size:13px}
.tc-lookup-input:focus{border-color:var(--text-hi)}
.tc-lookup-arrow{color:var(--dim);font-size:14px;flex-shrink:0}
.tc-lookup-out{min-width:90px;flex-shrink:0;text-align:center;font-family:var(--font-ui);font-weight:700;font-size:18px;color:var(--model);background:var(--surface);border:1px solid var(--border);border-radius:5px;padding:6px 8px}
.tc-you-note{margin-top:8px;font-size:10px;color:var(--muted);font-family:var(--font-mono)}
.tc-you-note strong{color:var(--text-hi)}
.tc-table-wrap{margin-top:10px}
.tc-table-toggle{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);cursor:pointer;padding:6px 0;list-style:none}
.tc-table-toggle::-webkit-details-marker{display:none}
.tc-table-toggle::before{content:'▸ ';color:var(--text-3)}
details[open] .tc-table-toggle::before{content:'▾ '}
.tc-table-scroll{max-height:220px;overflow-y:auto;margin-top:6px;border:1px solid var(--border);border-radius:6px}
.tc-table{width:100%;border-collapse:collapse}
.tc-table th{position:sticky;top:0;background:var(--card2);font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:6px 10px;text-align:left;border-bottom:1px solid var(--border)}
.tc-table td{font-family:var(--font-mono);font-size:11px;color:var(--text);padding:5px 10px;border-bottom:1px solid rgba(255,255,255,.04)}
.tc-table td:last-child{color:var(--model);font-weight:700}

/* ── OTS vs CUSTOM TUNE COMPARISON ── */
.tcmp-card{background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:14px;margin-top:10px}
.tcmp-grid{display:flex;gap:8px}
.tcmp-col{flex:1;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;padding:10px;text-align:center;position:relative;overflow:hidden}
.tcmp-col::before{content:'';position:absolute;top:0;left:0;right:0;height:2px}
.tcmp-col.ots::before{background:var(--dim)}
.tcmp-col.custom::before{background:var(--fill-neutral)}
.tcmp-col-hd{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}
.tcmp-big{font-family:var(--font-ui);font-weight:700;font-size:30px;line-height:1;color:#fff}
.tcmp-col.custom .tcmp-big{color:var(--readout)}
.tcmp-u{font-size:14px;font-weight:400;color:var(--muted);margin-left:1px}
.tcmp-sub{font-size:10px;color:var(--muted);margin-top:4px;font-family:var(--font-mono);line-height:1.4}
.tcmp-delta{display:flex;gap:8px;margin-top:8px}
.tcmp-delta-item{flex:1;display:flex;justify-content:space-between;align-items:center;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:6px;padding:8px 10px}
.tcmp-delta-lbl{font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.tcmp-delta-val{font-family:var(--font-ui);font-weight:700;font-size:17px;color:#fff}
.tcmp-delta-val.good{color:var(--model)}
.tcmp-delta-val.bad{color:var(--model)}
.tcmp-empty{text-align:center;padding:14px 8px;color:var(--text);font-size:12px;line-height:1.55}
.tcmp-empty-icon{font-size:26px;opacity:.5;margin-bottom:6px}
.tcmp-empty strong{color:var(--text-hi)}
.tcmp-empty-note{font-size:10px;color:var(--muted);margin-top:8px;font-family:var(--font-mono);line-height:1.5}
.tcmp-empty-note strong{color:var(--text-hi)}
.tcmp-anchor{margin-top:10px;padding:8px 10px;background:var(--surface-raised);border:1px solid var(--line-strong);border-radius:6px;font-size:11px;color:var(--text);text-align:center}
.tcmp-anchor strong{color:var(--readout)}
.tcmp-headline{font-size:12px;color:var(--text);line-height:1.5;margin-bottom:10px;padding:8px 10px;background:var(--surface-raised);border:1px solid var(--line-strong);border-radius:6px}
.tcmp-headline strong{color:var(--model);text-transform:uppercase;letter-spacing:.03em}
.tcmp-ref-row{padding:8px 0;border-top:1px solid rgba(255,255,255,.05)}
.tcmp-ref-hd{font-family:var(--font-ui);font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.04em;color:#fff}
.tcmp-ref-line{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-top:3px;flex-wrap:wrap}
.tcmp-ref-swap{font-family:var(--font-mono);font-size:10px;color:var(--muted)}
.tcmp-ref-gain{font-family:var(--font-ui);font-weight:700;font-size:15px;color:var(--model)}
.tcmp-ref-note{font-size:10px;color:var(--muted);margin-top:3px;line-height:1.45}
.tcmp-val-line{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;padding:5px 0;font-size:11px;color:var(--text)}
.tcmp-val-factor{font-weight:600;color:#fff;min-width:110px}
.tcmp-val-note{font-size:10px;color:var(--muted);flex:1;min-width:140px}
.tcmp-disclaimer{margin-top:10px;font-size:10px;color:var(--dim);line-height:1.5;font-style:italic}

/* ── CUSTOM FEATURES (selectable, provider-agnostic) ── */
.scp-card{background:var(--card2);border:1px solid var(--border);border-radius:10px;padding:14px;margin-top:10px}
.cf-field{margin-bottom:10px}
.cf-feat-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.cf-feat{text-align:left;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;padding:9px;cursor:pointer;transition:border-color .15s,background .15s;font-family:inherit}
.cf-feat:hover{border-color:var(--muted)}
.cf-feat.on{border-color:var(--action);background:rgba(255,106,22,.1)}
.cf-feat-top{display:flex;align-items:center;justify-content:space-between;gap:6px}
.cf-feat-name{font-family:var(--font-ui);font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.03em;color:#fff}
.cf-feat.on .cf-feat-name{color:var(--text-hi)}
.cf-check{width:18px;height:18px;flex-shrink:0;border-radius:50%;border:1px solid var(--border);color:var(--muted);font-size:11px;display:flex;align-items:center;justify-content:center;line-height:1}
.cf-check.on{background:var(--action);border-color:var(--action);color:var(--on-accent)}
.cf-feat-desc{font-size:10px;color:var(--muted);margin-top:4px;line-height:1.45}
.cf-footer{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:12px;padding-top:10px;border-top:1px solid var(--border)}
.cf-count{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted)}
.scp-source{display:inline-block;font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;color:var(--text-2);text-decoration:none;border-bottom:1px dashed var(--line-dashed);padding-bottom:1px}
.scp-source:hover{color:var(--text-hi)}

/* ── ACTIVATION NUDGE ── */
.act-cta{flex:1;width:100%;min-height:46px;padding:0 12px;border:none;border-radius:var(--r-row);background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer;transition:filter .15s}
.act-cta:hover{filter:brightness(1.08)}

/* ── RECOMMENDED NEXT ── */
/* v4 §7: opacity only. No slide, bounce or count-up anywhere. */
@keyframes fadeIn{from{opacity:0}to{opacity:1}}
/* ── RUN LIST SORT / FILTER BAR ── */
.run-ctrl-bar{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap;align-items:center}
.run-ctrl-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);margin-right:2px}
.run-ctrl-select{background:rgba(255,255,255,.05);border:1px solid var(--line-control);border-radius:5px;padding:5px 8px;color:var(--text);font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;text-transform:uppercase;-webkit-appearance:none;cursor:pointer}
.run-ctrl-select:focus{border-color:var(--text-hi)}
.run-ctrl-select option{background:var(--card2);color:var(--text)}
.run-ctrl-divider{width:1px;height:16px;background:var(--border);align-self:center}
/* ── RUN CARD EXPANDED DETAIL ── */
.run-card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-row);padding:8px 12px;margin-bottom:6px;position:relative;transition:border-color .15s}
.run-toggle{display:block;width:100%;padding:0;border:0;background:transparent;color:inherit;font-family:inherit;text-align:left;cursor:pointer}
.run-card:hover{border-color:var(--line-strong)}
.run-card.selected{border-color:var(--line-strong);background:rgba(255,255,255,.03)}
.run-detail{margin-top:10px;border-top:1px solid var(--border);padding-top:10px}
.run-detail-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px 12px;margin-bottom:10px}
.rdg-item{display:flex;flex-direction:column;gap:1px}
.rdg-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.rdg-val{font-family:var(--font-mono);font-size:11px;color:#fff}
.splits-title{font-family:var(--font-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin-bottom:6px}
.splits-table{width:100%;border-collapse:collapse}
.splits-table th{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);text-align:left;padding:3px 6px;border-bottom:1px solid var(--border)}
.splits-table td{font-family:var(--font-mono);font-size:11px;color:#fff;padding:4px 6px;border-bottom:1px solid rgba(255,255,255,.04)}
.splits-table tr:last-child td{border-bottom:none}
.splits-table td.split-val{color:var(--readout);font-weight:700}
.run-video-link{display:inline-flex;align-items:center;gap:5px;margin-top:8px;font-family:var(--font-ui);font-weight:700;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:var(--action);text-decoration:none;border:1px solid rgba(255,106,22,.3);border-radius:4px;padding:4px 10px}
.run-video-link:hover{background:rgba(255,106,22,.08)}

/* ── PROFILE FORM ── */
.profile-area{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:12px}
.pf-card{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:14px;margin-bottom:10px}
.pf-title{font-family:var(--font-ui);font-weight:700;font-size:15px;text-transform:uppercase;letter-spacing:.06em;color:#fff;margin-bottom:12px}
.pf-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.pf-field{display:flex;flex-direction:column;gap:4px}
.pf-field.full{grid-column:1/-1}
.pf-label{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted)}
.pf-input{background:rgba(255,255,255,.05);border:1px solid var(--line-control);border-radius:5px;padding:8px 10px;color:var(--text);font-family:var(--font-ui);font-size:13px;-webkit-appearance:none;width:100%}
.pf-input:focus{border-color:var(--text-hi);background:rgba(255,255,255,.06)}
.pf-input option{background:var(--card2);color:var(--text)}
.pf-save{width:100%;padding:12px;background:var(--action);border:none;color:var(--on-accent);font-family:var(--font-ui);font-weight:700;font-size:14px;letter-spacing:.1em;text-transform:uppercase;border-radius:6px;cursor:pointer;transition:background .15s}
.pf-save:active{filter:brightness(1.08)}
.pf-saved{background:var(--surface-raised) !important;color:var(--text-hi) !important}
.share-copy{width:100%;padding:9px;background:var(--action);border:1px solid var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;font-size:13px;letter-spacing:.08em;text-transform:uppercase;border-radius:5px;cursor:pointer}

/* ── MODE TOGGLE ── */
.mode-toggle{display:flex;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;overflow:hidden;margin:0 0 10px;flex-shrink:0}
.mtbtn{flex:1;padding:8px;background:transparent;border:none;color:var(--muted);font-family:var(--font-ui);font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:all .15s;display:flex;align-items:center;justify-content:center;gap:6px}
.mtbtn.active.inst{background:var(--action-bg);color:var(--action)}
.mtbtn.active.wish{background:var(--action-bg);color:var(--action)}
.mtbtn-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.dot-inst{background:var(--text-hi)}
.dot-wish{background:var(--model)}
/* ── BOARD TOGGLE (Times ↔ Builds) ── */
.board-toggle{display:flex;background:rgba(0,0,0,.3);border:1px solid var(--border);border-radius:8px;overflow:hidden;margin-bottom:10px;flex-shrink:0}
/* ── MODEL FILTER BAR ── */
.mfbtn.on{background:rgba(255,106,22,.12);border-color:var(--action);color:var(--action)}
/* ── COMMUNITY BUILD CARDS ── */
/* ── SHARE CARD PREVIEW (Profile tab) ── */
.sc-sect{font-family:var(--font-mono);font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);margin:10px 0 6px}
.sc-wrap{background:var(--card);border:1px solid var(--border);border-radius:10px;padding:12px}
.sc-head{display:flex;align-items:center;gap:10px;margin-bottom:10px}
.sc-av{width:36px;height:36px;border-radius:50%;background:var(--surface-raised);border:1px solid var(--line-strong);display:flex;align-items:center;justify-content:center;font-family:var(--font-ui);font-weight:700;font-size:14px;color:var(--text-body);flex-shrink:0}
.sc-namewrap{min-width:0}
.sc-name{font-family:var(--font-ui);font-weight:700;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:#fff;line-height:1.1}
.sc-car{font-family:var(--font-mono);font-size:10px;color:var(--text-3);letter-spacing:.05em;margin-top:2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sc-stats{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-bottom:10px}
.sc-stat{background:rgba(0,0,0,.3);border-radius:5px;padding:7px 5px;text-align:center}
.sc-stat-val{font-family:var(--font-mono);font-weight:600;font-size:16px;line-height:1;color:var(--readout)}
.sc-stat-lbl{font-family:var(--font-mono);font-size:10px;color:var(--muted);letter-spacing:.05em;text-transform:uppercase;margin-top:2px}
.sc-chips{display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px}
.sc-chip{font-family:var(--font-mono);font-size:10px;letter-spacing:.05em;padding:2px 7px;background:rgba(200,200,220,.07);border:1px solid var(--line-dashed);border-radius:3px;color:var(--text-2)}
.sc-preview{width:100%;padding:8px;border:1px solid rgba(255,106,22,.3);border-radius:5px;background:transparent;color:var(--action);font-family:var(--font-ui);font-weight:700;font-size:11px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;transition:background .15s}
.sc-preview:hover{background:rgba(255,106,22,.07)}
/* ── ADMIN PANEL ── */
.admin-fab{position:fixed;bottom:76px;right:14px;z-index:300;background:var(--action);color:var(--on-accent);border:none;border-radius:20px;padding:7px 14px;font-family:var(--font-ui);font-weight:700;font-size:12px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;box-shadow:0 2px 10px rgba(255,106,22,.5)}
.admin-overlay{position:fixed;inset:0;z-index:500;display:flex;flex-direction:column;background:var(--bg)}
.admin-hdr{display:flex;align-items:center;justify-content:space-between;padding:12px 16px;border-bottom:1px solid var(--border);flex-shrink:0;background:var(--surface)}
.admin-title{font-family:var(--font-ui);font-weight:700;font-size:19px;text-transform:uppercase;letter-spacing:.06em;color:#fff}
.admin-title span{color:var(--fill-neutral)}
.admin-close{background:transparent;border:none;color:var(--muted);font-size:26px;cursor:pointer;line-height:1;padding:0 4px}
.admin-search{width:100%;padding:10px 16px;background:rgba(0,0,0,.4);border:none;border-bottom:1px solid var(--border);color:var(--text);font-family:var(--font-ui);font-size:13px;flex-shrink:0}
.admin-search:focus{background:rgba(255,255,255,.06)}
.admin-search::placeholder{color:var(--muted)}
.admin-body{flex:1;overflow-y:auto}
.admin-slot{border-bottom:1px solid var(--border)}
.admin-slot-hdr{padding:8px 16px 4px;background:rgba(0,0,0,.2);display:flex;align-items:baseline;gap:8px}
.admin-slot-name{font-family:var(--font-ui);font-weight:700;font-size:13px;text-transform:uppercase;letter-spacing:.05em;color:var(--text-hi)}
.admin-slot-cat{font-family:var(--font-mono);font-size:10px;color:var(--muted);letter-spacing:.06em}
.admin-var{display:flex;align-items:center;padding:9px 16px;cursor:pointer;border:0;border-top:1px solid rgba(255,255,255,.03);gap:10px;transition:background .1s;width:100%;box-sizing:border-box;text-align:left;background:transparent;color:inherit;font-family:inherit}
.admin-var:active{background:rgba(255,255,255,.04)}
.admin-var.on{background:var(--action-bg)}
.admin-var-info{flex:1;min-width:0}
.admin-var-brand{font-family:var(--font-ui);font-weight:700;font-size:13px;color:#fff;text-transform:uppercase;letter-spacing:.03em}
.admin-var-label{font-size:10px;color:var(--muted);display:block;margin-top:1px}
.admin-var-price{font-family:var(--font-mono);font-size:10px;color:var(--dim);display:block;margin-top:2px}
.admin-check{width:26px;height:26px;border-radius:50%;border:1.5px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:12px;flex-shrink:0;color:var(--muted);transition:all .15s}
.admin-var.on .admin-check{border-color:var(--action);color:var(--action);background:var(--action-bg)}
.admin-toast{position:fixed;bottom:90px;left:50%;transform:translateX(-50%);background:var(--surface-raised);border:1px solid var(--line-strong);color:var(--text-hi);font-family:var(--font-ui);font-weight:700;font-size:12px;letter-spacing:.1em;text-transform:uppercase;padding:7px 18px;border-radius:20px;z-index:600;opacity:0;transition:opacity .2s;pointer-events:none}
.admin-toast.show{opacity:1}
/* ── PUBLIC PROFILE TOGGLE ── */
.pub-toggle{width:100%;display:flex;align-items:center;justify-content:space-between;background:rgba(0,0,0,.2);border:1px solid var(--border);border-radius:10px;padding:12px 14px;cursor:pointer;margin:10px 0;text-align:left;font-family:inherit;box-sizing:border-box;transition:border-color .15s}
.pub-toggle:hover{border-color:var(--line-strong)}
.pub-toggle-left{flex:1;min-width:0}
.pub-toggle-label{font-family:var(--font-ui);font-weight:700;font-size:14px;text-transform:uppercase;letter-spacing:.04em;color:var(--text)}
.pub-toggle-sub{font-family:var(--font-mono);font-size:10px;letter-spacing:.05em;color:var(--muted);margin-top:3px}
.pub-toggle-pill{width:44px;height:24px;border-radius:12px;background:rgba(255,255,255,.1);border:1px solid var(--border);flex-shrink:0;margin-left:12px;position:relative;transition:background .2s,border-color .2s}
.pub-toggle-pill.on{background:var(--action-bg);border-color:var(--action)}
.pub-toggle-thumb{position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:var(--muted);transition:transform .2s,background .2s}
.pub-toggle-pill.on .pub-toggle-thumb{transform:translateX(20px);background:var(--action)}
/* ── COMMUNITY TEASER (Garage shortcut) ── */
/* ── PUBLIC PAGE BOTTOM SHEET ── */
.pub-overlay{position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:200;display:flex;align-items:flex-end;justify-content:center;animation:fadeIn .18s ease}
.pub-sheet{background:var(--bg);border-radius:16px 16px 0 0;width:100%;max-width:480px;max-height:90vh;overflow-y:auto;-webkit-overflow-scrolling:touch;position:relative}
.pub-close{position:absolute;top:10px;right:14px;background:transparent;border:none;color:var(--dim);font-size:22px;cursor:pointer;padding:4px;z-index:10}
.pub-hero{background:var(--surface-raised);padding:20px 16px 12px;position:relative}
.pub-handle{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;color:var(--text-3)}
.pub-hname{font-family:var(--font-ui);font-weight:700;font-size:24px;text-transform:uppercase;letter-spacing:.04em;color:#fff;line-height:1;margin:3px 0}
.pub-hcar{font-size:11px;color:var(--muted)}
.pub-stats-row{display:grid;grid-template-columns:1fr 1fr 1fr;border-top:1px solid var(--border);border-bottom:1px solid var(--border)}
.pub-stat-cell{padding:10px 8px;text-align:center;border-right:1px solid var(--border)}
.pub-stat-cell:last-child{border-right:none}
.pub-stat-val{font-family:var(--font-mono);font-weight:600;font-size:18px;line-height:1;color:var(--readout)}
.pub-stat-lbl{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-top:2px}
.pub-ptabs{display:flex;background:var(--surface);border-bottom:1px solid var(--border)}
.pub-ptab{flex:1;padding:9px;font-family:var(--font-ui);font-weight:700;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);text-align:center;border:none;background:transparent;cursor:pointer;border-bottom:2px solid transparent;transition:color .15s,border-color .15s}
.pub-ptab.on{color:var(--action);border-bottom-color:var(--action)}
.pub-body{padding:10px 16px}
.pub-mod-row{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid var(--border)}
.pub-mod-row:last-child{border-bottom:none}
.pub-mod-dot{width:7px;height:7px;border-radius:50%;background:var(--text-3);flex-shrink:0}
.pub-mod-name{font-family:var(--font-ui);font-weight:700;font-size:14px;text-transform:uppercase;letter-spacing:.02em;color:#fff;flex:1;line-height:1.1}
.pub-mod-brand{font-size:10px;color:var(--text-3);margin-top:2px}
.pub-empty{font-size:12px;color:var(--muted);padding:16px 0;text-align:center}
.pub-footer{padding:10px 16px 20px;border-top:1px solid var(--border);display:flex;align-items:center;justify-content:space-between}
.pub-flogo{font-family:var(--font-ui);font-weight:700;font-size:12px;letter-spacing:.12em;color:var(--dim)}
.pub-fcta{font-family:var(--font-ui);font-weight:700;font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--action);border:1px solid rgba(255,106,22,.35);border-radius:5px;padding:7px 12px;background:transparent;cursor:pointer}

/* ── PROGRESSION BAR (03-components.md) ─────────────────────────────────────
   Every horizontal position here is set inline from a computed percentage; the
   stylesheet owns appearance only, so the geometry can never drift from data. */
.pbar-wrap{margin:9px 0 0}
.pbar-ceiling-row{position:relative;height:14px}
.pbar-ceiling-lbl{position:absolute;top:0;transform:translateX(-50%);white-space:nowrap;
  font-family:var(--font-mono);font-weight:700;font-size:11px;letter-spacing:.06em;color:var(--text-hi)}
/* At a ceiling that lands on 100% the tick sits at the very end, so a centred label hangs off the
   right edge. Pin it instead. */
.pbar-ceiling-lbl-end{transform:none}
.pbar-track{position:relative;height:8px;border-radius:2px;background:var(--track);overflow:hidden}
.pbar-fill{position:absolute;top:0;left:0;height:100%;border-radius:2px;background:var(--model);
  transition:width 200ms ease-out}
/* The hatch is drawn from 0 to the projected total and sits UNDER the solid
   fill, so the two can never disagree about where "now" ends. */
.pbar-ceiling-lg .pbar-ceiling-lbl{font-size:11.5px}
.pbar-wish{position:absolute;top:0;left:0;height:100%;border-radius:2px;transition:width 200ms ease-out;
  background:repeating-linear-gradient(45deg,rgba(92,200,255,.5) 0 4px,transparent 4px 8px)}
.pbar-tick{position:absolute;top:0;width:2px;height:100%;background:var(--text-hi);transition:left .25s ease}
.pbar-tick-goal{background:var(--text-hi)}
.pbar-labels{position:relative;height:13px;margin-top:3px}
/* TOP END drops to its own line rather than colliding with NOW at high hp. */
.pbar-labels-stacked{height:26px}
.pbar-labels span{position:absolute;top:0;white-space:nowrap;font-family:var(--font-mono);font-size:10px;
  letter-spacing:.04em}
.pbar-now{transform:translateX(-100%);color:var(--text-hi);font-weight:600}
.pbar-now-left{transform:none}
.pbar-wish-lbl{padding-left:5px;color:var(--model)}
/* #4b labels the delta in --verify, tight to the hatch. */
.pbar-wish-lbl-gain{padding-left:3px;color:var(--model)}
.pbar-goal-lbl{transform:translateX(-50%);color:var(--text-hi);font-weight:600}
/* 9px is the one place below the 10px floor, and only because this label is
   meant to be the quietest thing on the bar. */
.pbar-labels .pbar-top{right:0;left:auto;font-size:9px;color:var(--text-3)}
.pbar-labels .pbar-top-clear{top:14px}
.pbar-labels .pbar-goal-lbl-low{top:14px}

/* ── ACTIVATION (#4b) ───────────────────────────────────────────────────────*/
.act-hero{padding:11px 18px;border-bottom:1px solid var(--line)}
.act-body{padding:11px 18px 0}
.act-hero-lbl{font-family:var(--font-mono);font-size:10px;font-weight:400;line-height:normal;text-transform:uppercase;letter-spacing:.16em;
  color:var(--text-3)}
.act-hero-row{display:flex;align-items:baseline;gap:9px;margin-top:4px}
.act-hero-hp{font-family:var(--font-ui);font-weight:700;font-size:52px;line-height:.9;letter-spacing:normal;color:var(--model)}
.act-hero-unit{font-family:var(--font-mono);font-size:11px;font-weight:400;letter-spacing:.1em;text-transform:uppercase;color:var(--text-3);white-space:nowrap}
.act-hero-ready{margin-left:auto;font-family:var(--font-mono);font-size:11px;font-weight:400;letter-spacing:normal;color:var(--model);white-space:nowrap}
.act-card{background:var(--surface-raised);border:1px solid var(--line-strong);
  border-top:3px solid var(--fill-neutral);border-radius:var(--r-card);padding:12px 15px;margin:0 0 10px}
.act-card-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.act-card-brand{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.14em;
  color:var(--text-3);text-transform:uppercase}
.act-card-price{font-family:var(--font-mono);font-size:16px;font-weight:600;color:var(--readout)}
.act-card-title{font-family:var(--font-ui);font-weight:600;font-size:21px;color:var(--text-hi);
  margin:4px 0 0;line-height:1.2}
.act-card-reason{font-size:13.5px;line-height:1.5;color:var(--text-2);text-wrap:pretty;
  border-left:2px solid var(--line-dashed);padding-left:11px;margin-top:9px}
/* Blue = a fact about relevance to your car, not an action. */
.act-card-proof{color:var(--text-2);font-weight:600}
.act-card-meta{margin:10px 0 0;font-family:var(--font-mono);font-size:11px;letter-spacing:.05em;color:var(--text-3)}
.act-card-actions{display:flex;gap:8px;margin-top:12px}
.act-alt{min-height:46px;padding:0 13px;border:1px solid var(--line-control);border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.act-alt:hover{border-color:var(--text-2);color:var(--text-hi)}
.act-safe{display:inline-flex;align-items:center;gap:5px;font-family:var(--font-mono);font-size:10px;
  font-weight:600;letter-spacing:.06em;color:var(--text-2);background:transparent;
  border:1px solid var(--line);border-radius:var(--r-chip);padding:4px 9px}
.act-safe-note{color:var(--text-2);background:transparent;border-color:var(--line-dashed)}
.act-path{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:4px}
.act-path li{display:flex;align-items:center;gap:10px;padding:7px 12px;border:1px dashed var(--line);border-radius:var(--r-row)}
.act-path li.act-step-now{border-color:var(--line-dashed)}
.act-mark{flex:none;font-family:var(--font-mono);font-size:11.5px;color:var(--text-3)}
.act-step-now .act-mark{color:var(--action)}
.act-gain{flex:none;font-family:var(--font-mono);font-size:10.5px;color:var(--text-3)}
.act-step-now .act-gain{color:var(--model)}
.act-browse{width:100%;min-height:44px;margin-top:10px;background:transparent;border:0;color:var(--text-2);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;text-decoration:underline;text-underline-offset:3px}
.act-when{font-family:var(--font-ui);font-weight:400;font-size:14px;letter-spacing:normal;
  color:var(--text-3)}
.act-what{flex:1;min-width:0;font-family:var(--font-ui);font-weight:600;font-size:14px;color:var(--text-body);line-height:normal}
.act-step-now .act-what{color:var(--text-hi)}
.act-skip{width:100%;min-height:44px;background:transparent;border:0;color:var(--text-3);
  font-family:var(--font-ui);font-size:13px;text-decoration:underline;text-underline-offset:3px;
  cursor:pointer;margin-top:4px}

/* ── END-STATE PLANNER (#4f) ────────────────────────────────────────────────*/
.plan-hero{padding:4px 0 2px}
.plan-hero-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.16em;
  color:var(--text-3)}
.plan-hero-hp{font-family:var(--font-ui);font-weight:700;font-size:46px;line-height:.92;letter-spacing:normal;
  letter-spacing:-.01em;color:var(--model);margin-top:6px}
.plan-hero-unit{font-size:20px;font-weight:600;color:var(--text-3);margin-left:4px}
.plan-change{margin-top:8px;min-height:44px;padding:0 14px;background:transparent;
  border:1px solid var(--line-control);border-radius:var(--r-row);color:var(--text-2);
  font-family:var(--font-mono);font-size:11.5px;cursor:pointer}
.plan-donor{display:flex;align-items:center;gap:7px;margin-top:9px;padding:7px 9px;
  background:var(--surface);border:1px solid var(--line-strong);border-radius:5px}
.plan-donor-tag{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--text-2)}
.plan-donor-txt{font-size:12px;color:var(--text-2);line-height:1.45}
.plan-goals{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}
/* Red is ONLY money wasted at the goal — it is not an error color. */
.plan-orph-total{font-family:var(--font-mono);font-size:11px;color:var(--danger)}
.bmap-orph .bmap-body{background:var(--danger-bg);border:1px solid var(--danger-bd)}
.bmap-marker-orph{color:var(--danger)}
.bmap-orph .bmap-name{color:var(--text-2)}

/* ── PROOF STATES (03-components.md / 04-screens.md) ────────────────────────
   ✓ LOG reads as settled fact; ▲ CLAIM is deliberately quieter and dashed, so
   an unbacked time cannot be mistaken for a verified one at a glance. */
.run-proof-row{display:inline-flex;align-items:center;gap:6px}
/* v4 §9.1 evidence chips: Plex Mono 600 10px (the floor), solid border for
   checked, DASHED for a claim, no colour on a claim. */
.proof-chip{display:inline-flex;align-items:center;gap:4px;font-family:var(--font-mono);
  font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;
  padding:2px 6px;border-radius:var(--r-chip);white-space:nowrap}
/* The hero badge carries the verified fill; the run-list chips are bare. */
.proof-link{letter-spacing:.1em}
.proof-log{color:var(--verify);border:1px solid var(--verify-bd)}
.proof-link.proof-log{background:var(--verify-bg)}
.proof-claim{color:var(--text-2);background:transparent;border:1px dashed var(--line-control)}
/* Tertiary link, still a 44px target. */
.proof-link{margin-top:6px;text-decoration:none;min-height:44px}
/* v4 §9.5 claim card: transparent, dashed --line-control, number in --text-2.
   No opacity: the old .75 dropped the meta text to 4.19:1. */
.run-card.run-claim{border-style:dashed;border-color:var(--line-control);background:transparent}
.run-card.run-claim .run-time-big{color:var(--text-2)}
/* v4 §9.5 held card: caution fill, solid caution border, time --text-3. */
.run-card.run-held{border-color:var(--caution-bd);background:var(--caution-bg)}
.run-card.run-held .run-time-big{color:var(--text-3)}
.proof-held{color:var(--caution);background:var(--caution-bg);border:1px solid var(--caution-bd)}
/* v4 §9.1 Sheet: someone else's record. Solid (we checked it), never green. */
.proof-sheet{color:var(--text-2);background:transparent;border:1px solid var(--line-dashed)}

/* ── VEHICLE SETUP (#5a) ──
   Chip on-state is SEL from the mockup's own logic class:
     { bg: rgba(255,106,22,.12), bd: #FF6A16, fg: #FF6A16 }
   Off-state is OFF: { transparent, #34344A, #9494B0 }. */
.setup-area{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}
.setup-area::-webkit-scrollbar{display:none}
.setup-hero{padding:11px 18px;border-bottom:1px solid var(--line)}
.setup-hero-lbl{font-family:var(--font-mono);font-size:10px;font-weight:400;line-height:normal;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
.setup-hero-row{display:flex;align-items:baseline;gap:10px;margin-top:2px}
.setup-hero-hp{font-family:var(--font-ui);font-weight:700;font-size:48px;line-height:.9;
  letter-spacing:normal;color:var(--model);font-variant-numeric:tabular-nums}
.setup-hero-delta{font-family:var(--font-mono);font-size:11.5px;font-weight:400;color:var(--model);
  white-space:nowrap}
.setup-bar{margin-top:9px}
.setup-track{position:relative;height:8px;border-radius:2px;background:var(--track);overflow:hidden}
.setup-fill{height:100%;background:var(--model);transition:width 200ms ease-out}
.setup-tick{position:absolute;top:0;bottom:0;width:2px;background:var(--text-hi);transition:left .25s ease}
.setup-bar-lbls{position:relative;height:13px;margin-top:3px;font-family:var(--font-mono);
  font-size:10px;letter-spacing:.04em}
.setup-ceil{position:absolute;left:0;font-weight:600;color:var(--text-3);white-space:nowrap}
.setup-top{position:absolute;right:0;top:1px;font-size:9px;color:var(--text-3);white-space:nowrap}

.setup-body{display:flex;flex-direction:column;gap:11px;padding:11px 18px 0}
.setup-h2{margin:0 0 7px;font-family:var(--font-mono);font-weight:600;font-size:10px;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
.setup-row{display:flex;gap:5px}
.setup-years{overflow-x:auto;scrollbar-width:none;padding-bottom:1px}
.setup-years::-webkit-scrollbar{display:none}
.setup-years .setup-pill{flex:none}
.setup-area .setup-row:has(.setup-pill){gap:7px}

/* Year pills — 44px, fully round. */
.setup-pill{min-height:44px;padding:0 15px;border-radius:22px;border:1px solid var(--line-control);
  background:transparent;color:var(--text-3);font-family:var(--font-mono);font-size:12.5px;
  letter-spacing:.06em;cursor:pointer;display:flex;flex-direction:column;align-items:center;
  justify-content:center;gap:1px;transition:all .15s}
.setup-pill.on{background:var(--action-bg);border-color:var(--action);color:var(--action)}
.setup-pill-lbl{font-weight:600}
/* FLAGGED: 8.5px, below the 10px text floor in 01-tokens.md. Matched to #5a. */
.setup-pill-note{font-size:8.5px;letter-spacing:.08em;text-transform:uppercase}

/* Model cards — 3-up grid, 52px. */
.setup-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.setup-card{min-height:52px;border-radius:7px;border:1px solid var(--line-control);background:transparent;
  color:var(--text-3);display:flex;flex-direction:column;align-items:flex-start;justify-content:center;
  gap:2px;padding:0 11px;cursor:pointer;transition:all .15s;overflow:hidden}
.setup-card.on{background:var(--action-bg);border-color:var(--action);color:var(--action)}
.setup-card-lbl{font-family:var(--font-ui);font-weight:700;font-size:17px;line-height:1}
/* FLAGGED: 8.5px, below the 10px text floor. Matched to #5a. */
.setup-card-note{font-family:var(--font-mono);font-size:8.5px;letter-spacing:.06em;
  text-transform:uppercase;color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;
  max-width:100%}

/* Tune / fuel segments — the mockup gives tune flex 1.35 against fuel's 1. */
.setup-pair{display:flex;gap:14px}
.setup-tune{flex:1.35;min-width:0}
.setup-fuel{flex:1;min-width:0}
.setup-seg{flex:1;min-height:44px;border-radius:var(--r-row);border:1px solid var(--line-control);
  background:transparent;color:var(--text-3);font-family:var(--font-mono);font-size:10.5px;
  font-weight:600;letter-spacing:.04em;text-transform:uppercase;padding:0 4px;cursor:pointer;
  transition:all .15s}
.setup-fuel .setup-seg{padding:0 2px}
.setup-seg.on{background:var(--action-bg);border-color:var(--action);color:var(--action)}
/* Stock dims the fuel row: fuel contributes nothing without a tune. */
.setup-inert .setup-seg{cursor:not-allowed;background:var(--surface-raised);border-color:var(--line);color:var(--text-3)}

/* End-state rows. */
.setup-ends{display:flex;flex-direction:column;gap:5px}
.setup-end{width:100%;min-height:46px;display:flex;align-items:center;gap:10px;text-align:left;
  padding:7px 12px;border:1px solid var(--line);border-radius:var(--r-row);background:transparent;
  cursor:pointer;transition:all .15s}
.setup-end.on{border-color:var(--action);background:var(--surface-raised)}
.setup-end-mark{flex:none;font-family:var(--font-mono);font-size:11px;color:var(--text-3)}
.setup-end.on .setup-end-mark{color:var(--action)}
.setup-end-txt{flex:1;min-width:0}
.setup-end-lbl{display:block;font-family:var(--font-ui);font-weight:600;font-size:14.5px;color:var(--text-2)}
.setup-end.on .setup-end-lbl{color:var(--text-hi)}
.setup-end-note{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);
  margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}

.setup-cta{width:100%;min-height:46px;margin-bottom:14px;border:none;border-radius:var(--r-row);
  background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;
  font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}
.setup-cta.saved{background:var(--surface-raised);color:var(--text-hi);border:1px solid var(--line-strong)}

/* ── SCREEN ERROR STATE ── */
.screen-error{margin:18px;padding:16px;border:1px solid var(--line-strong);border-radius:var(--r-card);
  background:var(--surface-raised)}
.screen-error-hd{font-family:var(--font-ui);font-weight:700;font-size:16px;color:var(--text-hi)}
.screen-error-body{font-size:13.5px;line-height:1.5;color:var(--text-2);margin:8px 0 0;text-wrap:pretty}
.screen-error-btn{min-height:44px;margin-top:12px;padding:0 15px;border:1px solid var(--line-control);
  border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}


/* ── BROWSE BUILDS (#4d) ── */
.lb-area{padding:0}
.cmt-filters{display:flex;gap:7px;padding:11px 18px}
/* FLAGGED: 34px, under the 44px target floor in 06-accessibility.md.
   Matched to #4d, which sizes its filter chips at 34px. */
.csbtn{min-height:34px;padding:0 14px;border:1px solid var(--line-control);border-radius:17px;
  background:transparent;color:var(--text-3);font-family:var(--font-mono);font-size:10.5px;
  font-weight:400;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;white-space:nowrap;
  transition:all .15s}
.csbtn.on{background:var(--action-bg);border-color:var(--action);color:var(--action);font-weight:600}
.cmt-list{display:flex;flex-direction:column;gap:7px;padding:11px 18px 0}
.cmt-empty{padding:11px 18px;font-size:12px;color:var(--text-3)}

.cmt-card{position:relative;width:100%;text-align:left;display:block;padding:10px 14px;border:1px solid var(--line);
  border-radius:var(--r-card);background:var(--surface);cursor:pointer;font-family:inherit;
  transition:border-color .15s}
/* The card carrying the relevance row is raised, per #4d. */
.cmt-card.cmt-rel{padding:11px 14px;background:var(--surface-raised);border-color:var(--line-strong)}
.cmt-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cmt-name{font-family:var(--font-ui);font-weight:700;font-size:17px;color:var(--text-hi)}
.cmt-car{font-weight:400;font-size:12.5px;color:var(--text-3);margin-left:6px}
/* FLAGGED: 9px, under the 10px text minimum. Matched to #4d. */
.cmt-tag{font-family:var(--font-mono);font-size:9px;font-weight:600;letter-spacing:.08em;
  color:var(--text-3);border:1px solid var(--line-dashed);border-radius:var(--r-chip);
  padding:2px 6px;flex:none;white-space:nowrap}
.cmt-tag-rel{color:var(--text-2);border-color:var(--line)}
.cmt-stats{display:flex;align-items:baseline;gap:16px;margin-top:9px}
.cmt-stat{font-family:var(--font-mono);font-weight:600;font-size:22px;line-height:1;color:var(--text-hi);
  font-variant-numeric:tabular-nums}
.cmt-stat-hp{color:var(--model)}
.cmt-stat-held{color:var(--text-3)}
.cmt-stat-unchecked{color:var(--text-2)}
.cmt-unit{font-size:12px;font-weight:700;line-height:1;color:var(--text-3);margin-left:3px}
.cmt-proven{font-family:var(--font-mono);font-size:10px;font-weight:600;color:var(--verify);
  border:1px solid var(--verify-bd);border-radius:var(--r-chip);padding:2px 6px;white-space:nowrap}
.cmt-mods{margin-left:auto;font-family:var(--font-mono);font-size:10.5px;color:var(--text-3);white-space:nowrap}
.cmt-summary{margin-top:8px;font-family:var(--font-mono);font-size:10px;letter-spacing:.04em;
  color:var(--text-3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmt-more{width:100%;min-height:44px;margin-top:0;background:transparent;border:0;color:var(--text-3);
  font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;
  cursor:pointer;text-decoration:underline;text-underline-offset:3px}

/* ── TIMES (#4c) ── */
.times-area{padding:0}
.tm-hero{display:flex;align-items:flex-end;justify-content:space-between;
  padding:13px 18px;border-bottom:1px solid var(--line)}
.tm-hero-lbl{font-family:var(--font-mono);font-size:10px;font-weight:400;line-height:normal;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
.tm-hero-row{display:flex;align-items:baseline;gap:8px;margin-top:2px}
/* Readout L (§5): Plex Mono 600 40px, unit 16px. */
.tm-hero-val{font-family:var(--font-mono);font-weight:600;font-size:40px;line-height:1;
  letter-spacing:normal;color:var(--readout);font-variant-numeric:tabular-nums}
/* BUG-038: no verified run, no number. */
.tm-hero-none{font-family:var(--font-ui);font-weight:600;font-size:17px;line-height:1.3;color:var(--text-2)}
.tm-hero-unit{font-size:16px;font-weight:500;color:var(--text-2);margin-left:2px}
.tm-hero-right{text-align:right;padding-bottom:4px}
.tm-hero-pct{font-family:var(--font-mono);font-size:10.5px;color:var(--text-3);margin-top:5px}
.tm-body{padding:13px 18px 0}
.tm-refresh{margin-left:auto;min-width:44px;min-height:44px;background:transparent;border:0;
  color:var(--text-3);font-size:14px;cursor:pointer}
.tm-cta{width:100%;min-height:46px;margin:11px 0 14px;border:none;border-radius:var(--r-row);
  background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;
  font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}

/* ── FIELD BANDS (#4c) ──
   Four counts, your band highlighted, your true position a --model line. */
.tm-h2-field{margin-bottom:9px}
.fb{display:flex;flex-direction:column;gap:7px;margin-bottom:14px}
.fb-row{display:flex;align-items:center;gap:9px}
.fb-lbl{width:74px;flex:none;text-align:right;font-family:var(--font-mono);font-size:10px;color:var(--text-3)}
.fb-lbl-mine{color:var(--model);font-weight:600}
.fb-track{flex:1;height:14px;border-radius:2px;background:var(--surface-raised);overflow:hidden;position:relative}
.fb-fill{height:100%;background:var(--track)}
.fb-fill-mine{background:var(--fill-neutral)}
.fb-you{position:absolute;top:0;bottom:0;width:2px;background:var(--model)}
.fb-n{width:24px;flex:none;font-family:var(--font-mono);font-size:10px;color:var(--text-3)}
.fb-n-mine{color:var(--text-body)}
.fb-cap{font-family:var(--font-mono);font-size:9.5px;letter-spacing:.04em;color:var(--text-3);margin-top:1px;line-height:normal}

/* ── HAS YOUR NEXT PART (#4d) ──
   Leads the card, above the numbers. A label about relevance, so neutral (v4:
   blue is only for numbers computed for your car). */
.cmt-next{display:flex;align-items:center;gap:7px;margin:9px 0 0;padding:7px 9px;
  border:1px solid var(--line-strong);background:var(--surface);border-radius:5px}
.cmt-next-tag{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--text-2);flex:none}
.cmt-next-txt{flex:1;min-width:0;font-family:var(--font-ui);font-weight:600;font-size:13px;line-height:normal;
  color:var(--text-hi);overflow:hidden;text-overflow:ellipsis}



/* ── END-STATE PLANNER (#4f) ── */
.plan-hero{padding:11px 18px;border-bottom:1px solid var(--line)}
.plan-back{background:transparent;border:0;padding:0;margin-bottom:6px;min-height:44px;
  color:var(--text-3);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.08em;
  text-transform:uppercase;cursor:pointer}
/* BUG-058: the row wraps, so on a narrow phone CHANGE GOAL drops to its own
   line (still right-aligned by margin-left:auto) instead of running off-screen.
   BUG-061: 6px between items (was 9px) so at 375 the longest unit,
   "whp · reliable daily", still fits on one row with the button. */
.plan-hero-row{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-top:2px}
.plan-hero-unit{font-family:var(--font-mono);font-size:11px;font-weight:400;letter-spacing:.08em;
  text-transform:uppercase;color:var(--text-3);white-space:nowrap}
/* BUG-057: the Planner's last card clears the bottom nav (24px), as the
   Garage's content does, instead of sitting on its top edge. */
.plan-body{padding:10px 18px 24px}
/* FLAGGED: 30px, under the 44px target floor. Matched to #4f. */
.plan-change{margin-left:auto;min-height:30px;padding:0 11px;border:1px solid var(--line-control);
  border-radius:15px;background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:10px;font-weight:400;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;
  white-space:nowrap}
.plan-orph-total{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.16em;
  text-transform:uppercase;color:var(--danger)}
.bmap-plan .bmap-body{min-height:42px}
.bmap-plan .bmap-marker-wide{font-size:10px}
.bmap-plan .bmap-price{font-size:10.5px}

/* ── LEADERBOARD (#4e) ── */
.lb-filters{display:flex;gap:7px;padding:11px 18px}
.lb-filters .csbtn{padding:0 13px}
.lb-list{display:flex;flex-direction:column;gap:6px;padding:12px 18px 0}
.lb-row{width:100%;display:flex;align-items:center;gap:12px;text-align:left;padding:9px 13px;
  min-height:56px;border:1px solid var(--line);border-radius:var(--r-row);background:var(--surface);
  cursor:pointer;font-family:inherit;transition:border-color .15s}
.lb-row-top{background:var(--surface-raised);border-color:var(--line-strong)}
.lb-rank{flex:none;width:30px;font-family:var(--font-ui);font-weight:700;font-size:20px;color:var(--text-3);
  font-variant-numeric:tabular-nums}
.lb-rank-top{color:var(--text-hi)}
.lb-mid{flex:1;min-width:0}
.lb-name{display:block;font-family:var(--font-ui);font-weight:600;font-size:15px;color:var(--text-hi);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lb-spec{display:block;margin-top:1px;font-family:var(--font-mono);font-size:10px;color:var(--text-3);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.lb-right{flex:none;text-align:right}
/* Readout S (§5): Plex Mono 600 17px. */
.lb-time{display:block;font-family:var(--font-mono);font-weight:600;font-size:17px;line-height:1.2;
  color:var(--text-hi);font-variant-numeric:tabular-nums}
/* FLAGGED: 9px, under the 10px text minimum. Matched to #4e. */
.lb-da{display:block;margin-top:2px;font-family:var(--font-mono);font-size:10px;color:var(--text-3);
  white-space:nowrap}
/* Your row: outlined in --model (blue = your car), carrying the real gap to
   the next tier. Was yellow, which now means "flag" (v4 §9.5). */
.lb-row-you{background:var(--surface);border-color:var(--model-bd)}
.lb-row-you .lb-rank{color:var(--text-3)}
.lb-row-you .lb-time{color:var(--readout)}
.lb-cta{width:100%;min-height:46px;margin:2px 0 14px;border:none;border-radius:var(--r-row);
  background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;
  font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}

/* ── LEADERBOARD DIVIDER + HIDDEN-CLAIM FOOTER (#4e) ── */
.lb-divider{display:flex;align-items:center;gap:8px;padding:2px 0;margin:0}
.lb-divider-line{flex:1;border-top:1px dashed var(--line-dashed)}
/* FLAGGED: 9px, under the 10px text minimum. Matched to #4e. */
/* 10px floor: the one sanctioned 9px exception is the muted "1400+ TOP END"
   bar label, not this. */
.lb-divider-lbl{font-family:var(--font-mono);font-size:10px;letter-spacing:.14em;color:var(--text-3)}
/* BUG-027: the ranked list's expander. Same dashed rule as the dividers, but
   a real button: orange label (pressable, v4), 44px target, global focus ring. */
.lb-more{width:100%;min-height:44px;display:flex;align-items:center;gap:8px;padding:0;margin:0;
  background:transparent;border:0;cursor:pointer;font:inherit}
.lb-more-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.14em;color:var(--action)}
.lb-divider-unranked{margin-top:6px}
.lb-hidden{margin:0;padding:4px 1px;font-family:var(--font-mono);font-size:10px;letter-spacing:.04em;
  color:var(--text-3)}

/* ── LEADERBOARD GATE ───────────────────────────────────────────────────────*/
.lb-req{display:inline-flex;align-items:center;gap:5px;font-family:var(--font-mono);font-size:10px;
  font-weight:600;letter-spacing:.1em;color:var(--text-3);background:transparent;
  border:0;border-radius:var(--r-chip);padding:3px 0;margin-bottom:6px}
.lb-you{margin-top:12px;padding:12px;border-radius:var(--r-card);background:var(--surface-raised);
  border:1px solid var(--model-bd)}
.lb-you-hd{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--text-2)}
.lb-you-time{font-family:var(--font-mono);font-weight:600;font-size:30px;line-height:1;
  color:var(--readout);margin-top:4px}
.lb-you-gap{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;color:var(--text-3);
  margin-top:4px}

/* ── BUILD MAP (03-components.md) ───────────────────────────────────────────
   Marker, border and background carry the state together; the row also states
   it in words for screen readers, so the glyph is never the only signal. */
.bmap{display:flex;flex-direction:column;gap:6px;list-style:none;margin:0;padding:0}
.bmap-dense{gap:5px}
ul.bmap-plan{gap:5px}
.bmap-row{display:flex;align-items:stretch;gap:6px;position:relative}
/* Every row ends in a price (#4a/#4f). Orphaned money reads red — that is the
   one place --danger is allowed to appear. */
.bmap-price{font-family:var(--font-mono);font-size:11px;color:var(--text-3);flex:none;white-space:nowrap;text-align:right}
.bmap-price-orph{color:var(--danger)}
.bmap-marker-wide{width:56px;flex:none;font-size:10px}
.bmap-body{flex:1;min-width:0;display:flex;align-items:center;gap:10px;padding:6px 12px;
  min-height:44px;border-radius:var(--r-row);text-align:left;font-family:inherit;cursor:pointer;
  background:transparent;border:1px dashed var(--line-dashed);color:inherit}
.bmap-dense .bmap-body{min-height:40px}
.bmap-inst .bmap-body{background:var(--surface);border:1px solid var(--line)}
.bmap-marker{font-family:var(--font-mono);font-size:11.5px;font-weight:400;flex-shrink:0}
.bmap-marker-inst{color:var(--text-hi)}
.bmap-marker-next{color:var(--action)}
.bmap-marker-open{color:var(--text-3)}
/* BUG-056: the text column takes the row's free width, not its text's. The
   sub-line (components/SubLine) measures this column to pick a name, so a
   column as wide as its own text could never grow back after a narrowing. */
.bmap-text{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
/* Theo (BUG-055/056): at 320 the name column keeps at least 60% of the row.
   On narrow screens the map rows' gaps and padding tighten (Garage and
   Planner) and the Planner's KEEPS / ORPH marker stacks ("[✓]" over "KEEPS"),
   which gives the name column back the room it needs. */
/* (Placed after the base .bmap rules so it wins the cascade.) */
@media (max-width:359px){
  /* BUG-057: 6px gaps and a 10.5px price keep every card's name column
     at or above 60% of the card at 320, with the widest price ("$1,749"). */
  .bmap-body{gap:6px;padding:6px 8px}
  .bmap-price{font-size:10.5px}
  .bmap-plan .bmap-marker-wide{width:32px;white-space:normal;line-height:1.25}
}
.bmap-name{font-family:var(--font-ui);font-weight:600;font-size:14.5px;line-height:normal;color:var(--text-2);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bmap-inst .bmap-name{color:var(--text-hi)}
/* BUG-051/052: named parts make some lines longer; wrap after a "·" rather
   than clip (components/SubLine), as the Parts rows do. */
.bmap-sub{font-family:var(--font-mono);font-size:10.5px;letter-spacing:normal;color:var(--text-3);
  overflow:hidden;white-space:normal;line-height:1.35}
.bmap-rm{flex-shrink:0;min-width:44px;min-height:44px;display:inline-flex;align-items:center;
  justify-content:center;background:transparent;border:1px solid var(--line-control);border-radius:var(--r-row);
  color:var(--text-3);font-size:18px;line-height:1;cursor:pointer}
.bmap-rm:hover,.bmap-rm:active{color:var(--danger);border-color:var(--danger-bd)}

/* ── HEALTH CHIPS (03-components.md) ────────────────────────────────────────
   MAXED = safe but no headroom. Deliberately NOT "AT LIMIT" — testers could not
   distinguish that from "actively damaging". */
.hchips{display:flex;gap:6px;margin-top:8px}
.hchip{flex:1;display:flex;align-items:center;justify-content:space-between;gap:6px;
  font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.06em;line-height:normal;
  padding:4px 9px;border-radius:var(--r-chip)}
.hchip-ok{color:var(--text-2);background:transparent;border:1px solid var(--line)}
.hchip-caution{color:var(--caution);background:var(--caution-bg);border:1px solid var(--caution-bd)}

/* v4 C8: ✓ and ▲ are inline SVG, 8px in chips and labels, 16px standalone. */
.glyph{display:inline-block;width:8px;height:8px;flex:none;margin-right:4px;vertical-align:.05em}
.glyph-solo{margin-right:0;width:10px;height:10px}
.glyph-lg{width:14px;height:14px;margin-right:0;vertical-align:-.1em}

/* Visually hidden, still announced. */
.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;
  clip:rect(0 0 0 0);white-space:nowrap;border:0}
/* BUG-048: an absolutely positioned sr-only span with no positioned ancestor
   is laid out against the page and stretched the document (Builds 2768px,
   Garage 1508px), so the window scrolled and dragged the tab bar up. Every
   tab's scroll area is its containing block, so nothing can escape it. */
.garage-area,.parts-area,.times-area,.lb-area,.profile-area,.build-inner,
.setup-area,.sp-scroll,.sheet-body{position:relative}

/* Fuel hardware on a stock tune contributes zero to the estimate, so the row
   reads as inert rather than as an available gain. Text stays at the --text-3
   floor — dimming is done with the label, not by going below legal contrast. */
.slot-card.fuel-inert .slot-name,.slot-card.fuel-inert .slot-desc-text{color:var(--text-3)}
.t-inert{background:transparent;color:var(--text-2);border:1px solid var(--line)}

/* ── DENSITY + HIT TARGETS (06-accessibility.md) ─────────────────────────────
   44px minimum, no exceptions — including like buttons, dismiss ✕ glyphs and
   text-only tertiary buttons. Stated once here so the floor cannot silently
   regress when an individual component's padding is retuned. */
.mbtn,.cbtn,.pmtbtn,.mtbtn,.vc-like,
.run-ctrl-select,.section-title button,.tc-table-toggle,.draggy-reupload,
.sc-preview,.pub-fcta,.share-copy,.admin-fab,.pub-ptab,.rf-cancel{
  min-height:44px}
.vc-buy,.rf-save,.pf-save,.add-run-btn,.draggy-btn,.act-cta{
  min-height:46px}
.run-del,.brm,.draggy-clear,.act-dismiss,.pub-close,.admin-close{
  min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}
.mod-row,.bitem,.pub-mod-row,.admin-var,.cmt-card,.pub-toggle{
  min-height:44px}
/* Chips sit on one line at 44px, so centre them rather than letting the old
   vertical padding push the label off-axis. */
.mbtn,.cbtn,.pmtbtn,.mtbtn,.csbtn,.vc-like{
  display:inline-flex;align-items:center;justify-content:center}
.mtbtn{flex:1}
/* The tab bar's 52px + 22px safe area now lives with the rest of its rules. */

/* ── REDUCED MOTION (06-accessibility.md, v4 §7) ─────────────────────────────
   Under reduce there is no motion at all: no fade, no fill animation, no
   spinner rotation. Values jump. */
@media (prefers-reduced-motion: reduce){
  *,*::before,*::after{
    animation:none !important;transition:none !important;scroll-behavior:auto !important}
}

/* ── PARTS · STAGED LIST (#8a) ──────────────────────────────────────────────
   All slots on one screen, grouped by stage. The only orange in the list is
   the current stage group and the [→] next-step row — the user's position
   reads at a glance without a legend. */
.sp-area{flex:1;display:flex;flex-direction:column;overflow:hidden}
.sp-sortbar{display:flex;align-items:center;gap:6px;padding:8px 18px;flex:none;
  border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}
.sp-sortbar::-webkit-scrollbar{display:none}
.sp-sortlbl{font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;
  text-transform:uppercase;color:var(--text-3);flex:none}
.sp-sortbar .csbtn{flex:none;min-height:32px;padding:0 11px}
.sp-cats{padding:8px 18px}
.sp-scroll{flex:1;overflow-y:auto;padding:0 18px 18px;-webkit-overflow-scrolling:touch}
.sp-group{display:block}

/* Group header — a real <h2>: label, hairline, count. */
.sp-h2{margin:0;display:flex;align-items:center;gap:8px;padding:10px 0 6px;font-weight:400}
.sp-h2-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.14em;
  text-transform:uppercase;color:var(--text-3);flex:none}
.sp-h2-rule{flex:1;border-top:1px solid var(--line)}
.sp-h2-spacer{flex:1}
.sp-h2-count{font-family:var(--font-mono);font-size:10px;color:var(--text-3);flex:none}
/* "You are here" is a GROUP, not a badge. */
.sp-h2-cur .sp-h2-lbl{color:var(--action)}
.sp-h2-cur .sp-h2-rule{border-top-color:var(--action)}
.sp-h2-cur .sp-h2-count{color:var(--action);font-weight:600}
/* Rungs already behind you read as settled, not as pending work. */
.sp-h2-done .sp-h2-lbl{color:var(--text-2)}

/* Far-future groups collapse behind a real disclosure button. */
.sp-h2-collapsed{display:block;padding:10px 0 0}
.sp-collapse{width:100%;min-height:48px;display:flex;align-items:center;gap:8px;text-align:left;
  padding:7px 11px;border:1px dashed var(--line-dashed);border-radius:var(--r-row);
  background:transparent;cursor:pointer}
.sp-chev{color:var(--text-3);font-size:12px;flex:none}
.sp-h2-inside{display:block;font-family:var(--font-mono);font-size:10px;letter-spacing:.04em;
  color:var(--text-3);margin-top:6px;padding:0 2px}
.sp-collapse-back{width:100%;min-height:44px;margin-top:6px;border:0;background:transparent;
  color:var(--text-3);font-family:var(--font-mono);font-size:10px;letter-spacing:.08em;
  text-transform:uppercase;cursor:pointer}

/* Rows */
.sp-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:3px}
.sp-row{width:100%;min-height:44px;display:flex;align-items:center;gap:10px;text-align:left;
  padding:5px 11px;border:1px solid var(--line);border-radius:var(--r-row);
  background:var(--surface);cursor:pointer;position:relative}
.sp-row:active{background:var(--surface-raised)}
/* The recommended next step: 52px, dashed --action, tinted. */
.sp-row-next{min-height:52px;padding:7px 11px;border:1px dashed var(--action);background:var(--action-bg)}
/* Fuel hardware with no tune reads as inert. Dimming by opacity dropped the
   10px sub-line to 3.1:1 — the de-emphasis is carried by the name colour and
   the "needs tune" sub-line instead, both of which clear AA. */
.sp-row-inert .sp-name{color:var(--text-3)}
.sp-mark{font-family:var(--font-mono);font-size:11px;flex:none;line-height:1}
.sp-mark-open{color:var(--text-3)}
.sp-mark-inst{color:var(--text-hi)}
.sp-mark-next{color:var(--action)}
.sp-mark-enabler{color:var(--model)}
.sp-body{flex:1;min-width:0}
/* BUG-052: name and badge share a line when they fit; the badge wraps under
   the name otherwise, leaving the sub-line the body's full width. */
.sp-head{display:flex;flex-wrap:wrap;align-items:center;column-gap:8px;row-gap:3px;min-width:0}
.sp-head .sp-name{max-width:100%}
.sp-name{display:block;font-family:var(--font-ui);font-weight:600;font-size:14px;color:var(--text-2);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-row-inst .sp-name,.sp-row-next .sp-name{color:var(--text-hi)}
.sp-row-next .sp-name{font-weight:700;font-size:14.5px}
/* BUG-052: the sub-line wraps rather than clip (break points are only after
   a "·", see components/SubLine), so a tag chip or a 320px screen never cuts its end.
   Segments are nowrap; a segment too wide even with the shortest name may
   break anywhere rather than be clipped (BUG-053). */
.seg{white-space:nowrap}
.seg-break{white-space:normal;overflow-wrap:anywhere}
.sp-sub{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:1px;
  overflow:hidden;white-space:normal;line-height:1.35}
.sp-metric{text-align:right;flex:none}
.sp-gain{display:block;font-family:var(--font-ui);font-weight:700;font-size:14px;line-height:1;
  color:var(--model)}
.sp-row-next .sp-gain{font-size:15px}
.sp-gain-none{color:var(--text-3)}
/* ENABLER, never "+0" — "+0" reads as worthless on a row that unlocks a tier. */
.sp-enabler-lbl{display:block;font-family:var(--font-mono);font-size:10px;font-weight:600;
  color:var(--model);line-height:1.2}
.sp-price{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:2px}
.sp-price-only{font-family:var(--font-mono);font-size:10px;color:var(--text-3);flex:none}
/* ── SLOT EXPANDED (#8b) ── */
.sheet-sub{display:block;font-family:var(--font-ui);font-weight:400;font-size:12.5px;
  line-height:1.4;color:var(--text-3);margin-top:3px;text-transform:none;letter-spacing:0}
.vcard.vrec{border-color:var(--line-strong);background:var(--surface-raised)}
.vc-fyb-row{display:flex;align-items:center;gap:7px;margin-bottom:8px}
.vc-fyb{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  text-transform:uppercase;color:var(--text-2);border:1px solid var(--line);
  border-radius:var(--r-chip);padding:2px 6px;flex:none}
.vc-fyb-ev{flex:1;font-family:var(--font-mono);font-size:10px;color:var(--text-3)}
.vc-reason{margin:6px 0 0;font-size:12.5px;line-height:1.45;color:var(--text-hi);
  font-weight:600;text-wrap:pretty}
/* A fact about the hardware class, not an action — neutral, never orange. */
.vc-class-chip{flex:none;font-family:var(--font-mono);font-size:10px;font-weight:600;
  letter-spacing:.08em;text-transform:uppercase;color:var(--text-2);
  border:1px solid var(--line-dashed);border-radius:var(--r-chip);padding:2px 6px}
/* ── GARAGE · GOAL CARD (#7a) ── */
.gh-carrow{display:flex;align-items:center;justify-content:space-between;gap:10px}
.goal-card{width:100%;display:block;text-align:left;border:1px solid var(--line-strong);
  border-radius:var(--r-card);background:var(--surface-raised);padding:10px 13px;cursor:pointer;
  margin-bottom:13px}
.goal-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.goal-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.14em;
  text-transform:uppercase;color:var(--text-3)}
.goal-chev{color:var(--text-3);font-size:13px}
.goal-name{display:block;font-family:var(--font-ui);font-weight:700;font-size:16px;
  color:var(--text-hi);margin-top:3px}
.goal-bar{display:block;margin-top:4px}

/* ── LOG A RUN · DATALOG + CONSEQUENCE (#6f) ── */
.rf-h3{margin:2px 0 8px;font-family:var(--font-mono);font-weight:600;font-size:10px;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
.dl-attach{width:100%;min-height:56px;display:flex;align-items:center;justify-content:center;gap:8px;
  border:1px solid var(--line-control);border-radius:var(--r-card);background:transparent;
  color:var(--text-2);font-family:var(--font-mono);font-size:11.5px;letter-spacing:.06em;
  text-transform:uppercase;cursor:pointer}
.dl-card{display:flex;align-items:center;gap:12px;min-height:74px;padding:12px 14px;
  border:1px solid var(--line-strong);border-radius:var(--r-card);background:var(--surface)}
.dl-tick{font-family:var(--font-mono);font-size:16px;color:var(--text-2);flex:none}
.dl-body{flex:1;min-width:0}
.dl-name{display:block;font-family:var(--font-ui);font-weight:600;font-size:15px;color:var(--text-hi);
  overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dl-meta{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:2px}
.dl-replace{flex:none;min-height:44px;display:flex;align-items:center;padding:0 4px;
  font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;text-transform:uppercase;
  color:var(--text-3);cursor:pointer}
.dl-error{margin-top:8px;font-size:12px;line-height:1.45;color:var(--danger)}
.rf-cons{display:flex;align-items:flex-start;gap:7px;margin-top:13px;border-radius:5px;padding:8px 10px}
.rf-cons-ok{border:1px solid var(--line-strong);background:var(--surface-raised)}
.rf-cons-warn{border:1px solid var(--caution-bd);background:var(--caution-bg)}
.rf-cons-claim{border:1px dashed var(--line-control);background:transparent}
.rf-cons-muted{border:1px solid var(--line);background:var(--surface)}
.rf-cons-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;flex:none}
.rf-cons-ok .rf-cons-lbl{color:var(--text-hi)}
.rf-cons-warn .rf-cons-lbl{color:var(--caution)}
.rf-cons-claim .rf-cons-lbl{color:var(--text-2)}
.rf-cons-muted .rf-cons-lbl{color:var(--text-3)}
.rf-cons-txt{flex:1;font-family:var(--font-ui);font-weight:600;font-size:13px;color:var(--text-hi);
  text-wrap:pretty}
/* BUG-084 (g): under 360px the label goes above the sentence (it left the
   sentence an ~88px column at 320), and while a pre-save warning shows, the
   two buttons stack (spec §6 E2). */
@media (max-width:359px){
  .rf-cons{flex-direction:column;gap:4px}
  .rf-cons-txt{flex:none}
  .rf-btns-stack{flex-direction:column}
}
.rf-claim{width:100%;min-height:44px;margin-top:2px;border:0;background:transparent;color:var(--text-3);
  font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;text-transform:uppercase;
  cursor:pointer;text-decoration:underline;text-underline-offset:3px}

/* ── VEHICLE SETUP HEADER + UNSAVED CHANGES (#6g) ── */
.setup-hdr{display:flex;align-items:center;gap:10px;padding:8px 18px 10px;flex:none;
  border-bottom:1px solid var(--line)}
.setup-back{min-height:44px;display:flex;align-items:center;background:transparent;border:0;
  padding:0;color:var(--text-2);font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;
  text-transform:uppercase;cursor:pointer}
.setup-unsaved{margin-left:auto;font-family:var(--font-mono);font-size:10.5px;letter-spacing:.08em;
  text-transform:uppercase;color:var(--text-2)}
.setup-heads{display:flex;align-items:center;gap:7px;border:1px solid var(--caution-bd);
  background:var(--caution-bg);border-radius:5px;padding:8px 10px}
.setup-heads-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--caution);flex:none}
.setup-heads-txt{flex:1;font-family:var(--font-ui);font-weight:600;font-size:13px;color:var(--text-hi)}
.unsaved-scrim{align-items:center;justify-content:center;padding:0 26px}
.unsaved{width:100%;max-width:360px;border:1px solid var(--line-strong);border-radius:12px;
  background:var(--nav);padding:18px}
.unsaved-title{margin:0;font-family:var(--font-ui);font-weight:700;font-size:19px;color:var(--text-hi)}
.unsaved-body{margin:8px 0 0;font-size:13.5px;line-height:1.5;color:var(--text-2);text-wrap:pretty}
.unsaved-actions{display:flex;flex-direction:column;gap:7px;margin-top:15px}
.unsaved-primary{width:100%;min-height:46px;border:0;border-radius:var(--r-row);background:var(--action);
  color:var(--on-action);font-family:var(--font-ui);font-weight:700;font-size:13.5px;
  letter-spacing:.09em;text-transform:uppercase;cursor:pointer}
.unsaved-secondary{width:100%;min-height:46px;border:1px solid var(--line-control);
  border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.unsaved-tertiary{width:100%;min-height:44px;border:0;background:transparent;color:var(--text-3);
  font-family:var(--font-mono);font-size:11px;letter-spacing:.06em;text-transform:uppercase;
  cursor:pointer;text-decoration:underline;text-underline-offset:3px}

/* ── GARAGE RUN CARD + PLAUSIBILITY (#7a · 09) ── */
.grun{border:1px solid var(--line);border-radius:7px;background:var(--surface);padding:10px 12px}
.grun-check{border-color:var(--caution-bd);background:var(--caution-bg)}
.grun-top{display:flex;align-items:baseline;gap:9px;flex-wrap:wrap}
.grun-time{font-family:var(--font-mono);font-weight:600;font-size:22px;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--readout)}
.grun-claim .grun-time{color:var(--text-2)}
.grun-check .grun-time{color:var(--text-3)}
.grun-unit{font-size:13px;color:var(--text-3)}
.grun-meta{font-family:var(--font-mono);font-size:10.5px;color:var(--text-3)}
.grun-note{margin:8px 0 0;font-family:var(--font-ui);font-size:12.5px;line-height:1.4;color:var(--text-2)}
.grun-flag{display:flex;align-items:flex-start;gap:7px;margin-top:9px;padding-top:8px;
  border-top:1px solid var(--caution-bd)}
.grun-flag-lbl{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--caution);flex:none}
.grun-flag-why{flex:1;font-family:var(--font-ui);font-weight:600;font-size:12.5px;
  color:var(--text-hi);text-wrap:pretty}
.grun-cta{width:100%;min-height:44px;margin-top:9px;border:1px solid var(--line-control);
  border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}

/* ── LEADERBOARD · HELD ENTRIES (09) ── */
/* In the list, outside the ranking. ▲ for a rank, ▲ HELD for the SHEET chip. v4: a
   SOLID caution border (solid = we checked it), never dashed, never red. */
.lb-row-held{border:1px solid var(--caution-bd);background:var(--caution-bg)}
.lb-rank-held{font-family:var(--font-mono);font-size:13px;color:var(--caution)}
.lb-row-held .lb-name{color:var(--text-2)}
.lb-held-why{display:block;font-family:var(--font-mono);font-size:10px;color:var(--caution);margin-top:3px}
.lb-time-held{color:var(--text-3)}
/* Board marks are the v4 §9.1 chips (SheetChip): SHEET, SHEET · UNCHECKED, ▲ HELD. */
.lb-right .proof-chip{margin-top:4px}
.lb-cond{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:3px}
/* No time in THIS metric — neutral, because there is nothing to doubt. */
.lb-row-notime{border:1px solid var(--line);background:transparent;cursor:default}
.lb-rank-notime{font-family:var(--font-mono);font-size:12px;color:var(--text-3)}
.lb-row-notime .lb-name{color:var(--text-2)}
/* Unchecked sheet row (BUG-007): claim styling, v4 §9.1. Dashed, no fill,
   time in --text-2, not a button (nothing to open). */
.lb-row-unchecked{border:1px dashed var(--line-control);background:transparent;cursor:default}
.lb-row-unchecked .lb-name{color:var(--text-2)}
.lb-time-unchecked{color:var(--text-2)}
.lb-cond-unchecked{margin-top:4px}
.lb-notime-lbl{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3)}
.lb-notime-et{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:2px}

/* ── PROFILE (#7f) ── */
.pfx-card{border:1px solid var(--line-strong);border-radius:var(--r-card);
  background:var(--surface-raised);padding:13px 14px}
.pfx-idrow{display:flex;align-items:center;justify-content:space-between;gap:10px}
.pfx-id{min-width:0}
.pfx-name{font-family:var(--font-ui);font-weight:700;font-size:18px;color:var(--text-hi)}
.pfx-car{font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:2px}
/* "Edit car" is a visible 34px chip here and on Garage — the header chip it
   replaces was 19px and nobody found it (08 §Flow requirements). */
.pfx-editcar{flex:none;min-height:34px;padding:0 12px;border:1px solid var(--line-control);
  border-radius:17px;background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:10px;letter-spacing:.06em;text-transform:uppercase;cursor:pointer}
.pfx-stats{display:flex;gap:16px;margin-top:12px;padding-top:11px;border-top:1px solid var(--line)}
.pfx-stat-val{display:block;font-family:var(--font-mono);font-weight:600;font-size:19px;line-height:1.1;
  color:var(--text-hi)}
.pfx-readout{color:var(--readout)}
.pfx-model{color:var(--model)}
.pfx-est{font-size:15px;line-height:21px;white-space:nowrap}
.pfx-none{color:var(--text-3)}
.pfx-stat-lbl{display:block;font-family:var(--font-mono);font-size:10px;letter-spacing:.1em;
  text-transform:uppercase;color:var(--text-3);margin-top:3px}
.pfx-share{width:100%;min-height:46px;margin-top:12px;border:0;border-radius:var(--r-row);
  background:var(--action);color:var(--on-action);font-family:var(--font-ui);font-weight:700;
  font-size:13.5px;letter-spacing:.09em;text-transform:uppercase;cursor:pointer}
.pfx-h2{margin:13px 0 7px;font-family:var(--font-mono);font-weight:600;font-size:10px;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
.pfx-switches{display:flex;flex-direction:column;gap:5px}
.pfx-row{width:100%;min-height:50px;display:flex;align-items:center;gap:11px;text-align:left;
  padding:8px 13px;border:1px solid var(--line);border-radius:var(--r-row);
  background:var(--surface);cursor:pointer}
.pfx-row-body{flex:1;min-width:0}
.pfx-row-name{display:block;font-family:var(--font-ui);font-weight:600;font-size:14px;color:var(--text-hi)}
.pfx-row-sub{display:block;font-family:var(--font-mono);font-size:10px;color:var(--text-3);margin-top:1px}
.pfx-chev{color:var(--text-3);font-size:13px;flex:none}
.pfx-pill{flex:none;width:40px;height:24px;border-radius:12px;background:var(--track);display:flex;
  align-items:center;padding:0 3px;box-sizing:border-box}
.pfx-pill.on{background:var(--action);justify-content:flex-end}
.pfx-thumb{width:18px;height:18px;border-radius:9px;background:var(--text-3)}
.pfx-pill.on .pfx-thumb{background:var(--on-action)}
.pfx-acct{border:1px solid var(--caution-bd);background:var(--caution-bg);
  border-radius:var(--r-row);padding:10px 12px}
.pfx-acct-ok{border-color:var(--line-strong);background:var(--surface-raised)}
.pfx-acct-hd{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.1em;
  color:var(--caution)}
.pfx-acct-hd-ok{color:var(--text-hi)}
.pfx-acct-body{margin:6px 0 0;font-size:12.5px;line-height:1.45;color:var(--text-2);text-wrap:pretty}
.pfx-acct-sent{margin:8px 0 0;font-size:12.5px;color:var(--text-hi)}
.pfx-acct-form{margin-top:9px}
.pfx-acct-row{display:flex;gap:8px;align-items:stretch;margin-top:4px}
.pfx-acct-row .pf-input{flex:1;min-width:0}
.pfx-acct-cta{min-height:44px;padding:0 14px;margin-top:9px;border:1px solid var(--line-control);
  border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:11px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer;white-space:nowrap}
.pfx-acct-row .pfx-acct-cta{margin-top:0}
.pfx-acct-cta:disabled{cursor:default;background:var(--surface-raised);border-color:var(--line);color:var(--text-3)}
.pfx-about{font-size:11px;color:var(--text-2);line-height:1.7;font-weight:300}

/* ── TIMES · THREE SEGMENTS (#7d) ── */
.tm-segs{display:flex;gap:5px;padding:9px 18px;flex:none;border-bottom:1px solid var(--line)}
.tm-seg{flex:1;min-height:34px;border-radius:17px}

/* ── LEADERBOARD, now inside Times ── */
.lb-req-line{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;color:var(--text-3);
  padding:10px 18px 0}
.lb-req-line-2{padding-top:2px}
/* P1-20 result line (design §5.2): 10px mono --text-3; no box when empty. */
.lb-result{font-family:var(--font-mono);font-size:10px;letter-spacing:.06em;color:var(--text-3);padding:0 18px}
.lb-result:not(:empty){padding-bottom:8px}
/* D4-A attribution under the board: 10px mono --text-3, 44px link target. */
.lb-source{margin:0;padding:0 1px;font-family:var(--font-mono);font-size:10px;letter-spacing:.04em;
  color:var(--text-3)}
.lb-source a{display:inline-flex;align-items:center;min-height:44px;color:var(--text-2);
  text-decoration:underline;text-underline-offset:2px}

/* ── BUILDS · COMMUNITY DISCOVERY (#7e) ── */
/* The user's own build is the first row and the way back into their Garage. */
.cmt-mine{width:100%;display:block;text-align:left;border:1px dashed var(--line-dashed);
  border-radius:var(--r-card);padding:10px 13px;background:transparent;cursor:pointer}
.cmt-mine-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cmt-mine-name{font-family:var(--font-ui);font-weight:700;font-size:15px;color:var(--text-hi)}
.cmt-mine-edit{font-family:var(--font-mono);font-size:10px;color:var(--text-3)}
.cmt-mine-sub{display:block;margin-top:4px;font-family:var(--font-mono);font-size:10px;
  letter-spacing:.04em;color:var(--text-3)}
/* An empty model filter states what IS nearby rather than reading "0 builds". */
.cmt-nearby{border:1px dashed var(--line-dashed);border-radius:var(--r-card);padding:11px 13px}
.cmt-nearby-hd{font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.12em;
  text-transform:uppercase;color:var(--text-3)}
.cmt-nearby-body{margin:6px 0 0;font-size:13px;line-height:1.45;color:var(--text-2);text-wrap:pretty}
.cmt-nearby-body strong{color:var(--text-hi);font-weight:600}
.cmt-publish{width:100%;min-height:44px;margin-top:9px;border:1px solid var(--line-control);
  border-radius:var(--r-row);background:transparent;color:var(--text-2);font-family:var(--font-mono);
  font-size:11px;letter-spacing:.08em;text-transform:uppercase;cursor:pointer}
.cmt-sect{margin:10px 0 0;font-family:var(--font-mono);font-weight:600;font-size:10px;
  letter-spacing:.16em;text-transform:uppercase;color:var(--text-3)}
/* Preserved badges, sized down to ride a 44px row without stealing the metric. */
.sp-tag{flex:none;font-family:var(--font-mono);font-size:10px;font-weight:600;letter-spacing:.06em;
  text-transform:uppercase;border-radius:var(--r-chip);padding:1px 5px;white-space:nowrap;
  max-width:96px;overflow:hidden;text-overflow:ellipsis}
`;

// ── TAG CLASS ────────────────────────────────────────────────────────────
function tagClass(tag) {
  if (!tag) return null;
  if (tag==="MAINTENANCE") return "t-maint";
  if (tag==="POPULAR") return "t-pop";
  if (tag==="BEST VALUE") return "t-best";
  if (tag==="RACE") return "t-race";
  if (tag==="#1 MOD") return "t-race";
  if (tag==="LEADERBOARD MUST") return "t-lb";
  if (tag==="TRACTION") return "t-lb";
  if (tag==="CONTACT PATCH") return "t-lb";
  if (tag==="STRIP") return "t-race";
  if (tag.includes("SOUND")) return "t-snd";
  if (tag==="UNIVERSAL") return "t-uni";
  if (tag==="RELIABILITY") return "t-uni";
  if (tag==="SAFETY") return "t-race";
  if (tag==="HANDLING") return "t-pop";
  if (tag==="REQUIRED") return "t-race";
  if (tag==="START HERE") return "t-pop";
  if (tag==="TRACK") return "t-snd";
  if (tag==="FEEL IT") return "t-pop";
  return "t-oth";
}
function diffClass(d) {
  if (d==="Plug & Play") return "d-plug";
  if (d==="DIY Friendly") return "d-diy";
  return "d-pro";
}

// ── PERF BAR COMPONENT ────────────────────────────────────────────────────
// Impact tiers are a MEASUREMENT of how much a part changes the car, so they
// climb the neutral→measure ramp. None of them is an action, so none is orange.
const TIER_COLOR = { Moderate:"var(--text-2)", Significant:"var(--fill-neutral)", Transformative:"var(--model)" };
const TIER_BG    = { Moderate:"rgba(200,200,220,.07)", Significant:"rgba(200,200,220,.12)", Transformative:"var(--model-bg)" };

function PerfBar({ slotId, metric }) {
  const d = PERF_TIERS[slotId];
  if (!d) return null;
  const range = d[metric];
  const maxVal = metric === "et" ? 1.0 : 4.0; // absolute scale (seconds)
  const leftPct  = Math.round((Math.abs(range[0]) / maxVal) * 100);
  const widthPct = Math.round((Math.abs(range[1] - range[0]) / maxVal) * 100);
  const color = TIER_COLOR[d.tier];
  const label = metric === "et" ? "1/4-Mile ET" : "60–130 Roll";
  return (
    <div className="perf-bar-wrap">
      <div className="perf-bar-hdr">
        <span className="perf-tier" style={{color, background:TIER_BG[d.tier]}}>{d.tier}</span>
        <span className="perf-range">{label}: {range[0].toFixed(2)}s – {range[1].toFixed(2)}s</span>
      </div>
      <div className="perf-track">
        <div className="perf-fill" style={{left:`${leftPct}%`, width:`${Math.max(widthPct,4)}%`, background:color}}/>
      </div>
      <div className="perf-footer">{d.builds} builds logged</div>
    </div>
  );
}

// ── TRAP CHART ─────────────────────────────────────────────────────────────
// Reference curve (TRAP_TABLE) with real logged runs overlaid. Gets more useful
// as data accumulates: real leaderboard runs are plotted against the baseline and
// their average deviation is surfaced, and any 60–130 time can be interpolated to
// an estimated trap via trapForTime(). Lightweight inline SVG — no chart deps.
// BUG-045: `kind` says what the plotted run IS, so the chart only says
// "Your best" about the verified best. "best" | "claim" | "held" | "run".
function TrapChart({ leaderboard, bestRun60130, kind = "best" }) {
  const [lookup, setLookup] = useState("");
  const uid = useId();

  // Plot geometry (SVG user units)
  const W = 340, H = 240;
  const plotL = 34, plotR = W - 12, plotT = 14, plotB = H - 28;
  const T_MIN = 2, T_MAX = 12;      // 60–130 time domain (s) — slow(left) → fast(right)
  const V_MIN = 105, V_MAX = 195;   // trap range (mph)
  const xOf = t => plotL + ((T_MAX - t) / (T_MAX - T_MIN)) * (plotR - plotL);
  const yOf = v => plotB - ((v - V_MIN) / (V_MAX - V_MIN)) * (plotB - plotT);

  const refPts = TRAP_TABLE.map(r => `${xOf(r.t60130).toFixed(1)},${yOf(r.trap).toFixed(1)}`).join(" ");

  // Real runs overlaid on the baseline (leaderboard entries with both time + trap)
  const real = (leaderboard || [])
    .filter(d => d.t60130 != null && d.mph != null)
    .map(d => ({ ...d, x: xOf(d.t60130), y: yOf(d.mph), ref: trapForTime(d.t60130) }));

  // "Gets smarter with data" stat: how far real runs sit from the reference curve
  const deltas = real.map(d => d.mph - d.ref).filter(Number.isFinite);
  const avgDelta = deltas.length ? deltas.reduce((a, b) => a + b, 0) / deltas.length : null;

  // The user's own best 60–130 projected onto the curve (estimated trap)
  const youT = bestRun60130 && bestRun60130.time != null ? parseFloat(bestRun60130.time) : NaN;
  const you = Number.isFinite(youT) && youT >= T_MIN && youT <= T_MAX
    ? { t: youT, x: xOf(youT), y: yOf(trapForTime(youT)), est: trapForTime(youT) }
    : null;

  const lookupT = parseFloat(lookup);
  const lookupTrap = Number.isFinite(lookupT) ? trapForTime(lookupT) : null;

  const xTicks = [12, 10, 8, 6, 4, 2];
  const yTicks = [110, 130, 150, 170, 190];

  return (
    <div className="trap-chart-card">
      <div className="tc-title">60–130 → Trap Speed</div>
      <div className="tc-sub">Reference curve vs. real logged runs — sharpens as more data lands.</div>

      <svg viewBox={`0 0 ${W} ${H}`} className="tc-svg" preserveAspectRatio="xMidYMid meet">
        {yTicks.map(v => (
          <g key={`y${v}`}>
            <line x1={plotL} y1={yOf(v)} x2={plotR} y2={yOf(v)} className="tc-grid" />
            <text x={plotL - 6} y={yOf(v) + 3} className="tc-axis-lbl" textAnchor="end">{v}</text>
          </g>
        ))}
        {xTicks.map(t => (
          <text key={`x${t}`} x={xOf(t)} y={plotB + 16} className="tc-axis-lbl" textAnchor="middle">{t}s</text>
        ))}
        <polyline points={refPts} className="tc-ref-line" fill="none" />
        {you && (
          <g>
            <line x1={you.x} y1={plotT} x2={you.x} y2={plotB} className="tc-you-line" />
            <circle cx={you.x} cy={you.y} r="4" className="tc-you-dot" />
          </g>
        )}
        {real.map((d, i) => (
          <circle key={i} cx={d.x} cy={d.y} r="3.4" className="tc-real-dot">
            <title>{`${d.held ? "HELD " : d.rank != null ? `#${d.rank} ` : ""}${d.driver}: ${d.t60130}s → ${d.mph} mph (ref ${d.ref})`}</title>
          </circle>
        ))}
      </svg>

      <div className="tc-legend">
        <span className="tc-legend-item"><i className="tc-sw-ref" />Reference</span>
        <span className="tc-legend-item"><i className="tc-sw-real" />Real runs ({real.length})</span>
        {you && <span className="tc-legend-item"><i className="tc-sw-you" />{kind === "claim" ? "You (claim)" : kind === "held" ? "You (held)" : "You (est)"}</span>}
      </div>

      {avgDelta != null && (
        <div className="tc-stat">
          {real.length} real run{real.length === 1 ? "" : "s"} plotted · actual trap averages{" "}
          <strong>{Math.abs(avgDelta).toFixed(1)} mph {avgDelta < 0 ? "below" : "above"}</strong> the reference at matched 60–130 times.
        </div>
      )}

      <div className="tc-lookup">
        <label className="tc-lookup-lbl" htmlFor={`${uid}-lookup`}>Estimate trap from any 60–130 time</label>
        <div className="tc-lookup-row">
          <input id={`${uid}-lookup`} className="tc-lookup-input" type="number" step="0.1" inputMode="decimal" placeholder="e.g. 4.6"
            value={lookup} onChange={e => setLookup(e.target.value)} />
          <span className="tc-lookup-arrow">→</span>
          <div className="tc-lookup-out">{lookupTrap != null ? `${lookupTrap} mph` : "— mph"}</div>
        </div>
        {you && (
          <div className="tc-you-note">
            {kind === "claim" ? "This claimed" : kind === "held" ? "This held" : kind === "run" ? "This" : "Your best"} 60–130 ({you.t}s) projects to ~<strong>{you.est} mph</strong> trap
          </div>
        )}
      </div>

      <details className="tc-table-wrap">
        <summary className="tc-table-toggle">Full reference table ({TRAP_TABLE.length} rows)</summary>
        <div className="tc-table-scroll">
          <table className="tc-table">
            <thead><tr><th>60–130 (s)</th><th>Trap (mph)</th></tr></thead>
            <tbody>
              {TRAP_TABLE.map(r => (
                <tr key={r.t60130}><td>{r.t60130.toFixed(1)}</td><td>{r.trap}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

// ── OTS vs CUSTOM TUNE COMPARISON (Feature A) ──────────────────────────────
// Two layers: (1) data-driven delta from the user's own OTS-tagged vs Custom-tagged
// runs — same run type only, see pickTunePair in ./tuneCompare.js; (2) research
// reference ranges from TUNE_GAINS when there isn't enough tagged data yet.
function TuneComparison({ runs }) {
  const [view, setView] = useState("data");
  const G = TUNE_GAINS;

  const withTime = (runs || []).filter(r => r.time != null && !isNaN(parseFloat(r.time)));
  const pair = pickTunePair(runs);
  const cmpType = pair?.type ?? null;
  const otsBest = pair?.ots ?? null;
  const customBest = pair?.custom ?? null;
  const hasBoth = !!pair;
  const taggedCount = withTime.filter(r => r.tuneType === "OTS" || r.tuneType === "Custom").length;

  const rng = (a, unit) => !a ? "" : (a[0] === a[1] ? `+${a[0]} ${unit}` : `+${a[0]}–${a[1]} ${unit}`);

  let cmp = null;
  if (hasBoth) {
    const oT = parseFloat(otsBest.time), cT = parseFloat(customBest.time);
    const dTime = +(oT - cT).toFixed(2);              // positive → custom faster
    // TRAP_TABLE maps 60–130 times to trap speed; feeding it a 0–60 or Roll Race
    // time returns a meaningless number, so the trap delta is 60–130 only.
    const trapValid = cmpType === "60-130";
    const oTrap = trapValid ? trapForTime(oT) : null;
    const cTrap = trapValid ? trapForTime(cT) : null;
    const dTrap = trapValid ? +(cTrap - oTrap).toFixed(1) : null;
    cmp = { oT, cT, dTime, oTrap, cTrap, dTrap, type: cmpType, oFuel: otsBest.fuel, cFuel: customBest.fuel };
  }

  return (
    <div className="tcmp-card">
      <div className="tc-title">OTS vs Custom Tune</div>
      <div className="tc-sub">What a custom map buys you — measured from your runs, backed by reference data.</div>

      <div className="times-view-toggle" style={{ marginBottom: 12 }}>
        <button className={`tvbtn${view === "data" ? " tva" : ""}`} aria-pressed={view === "data"} onClick={() => setView("data")}>Your Data</button>
        <button className={`tvbtn${view === "ref" ? " tva" : ""}`} aria-pressed={view === "ref"} onClick={() => setView("ref")}>Reference</button>
      </div>

      {view === "data" ? (
        hasBoth ? (
          <>
            <div className="tcmp-grid">
              <div className="tcmp-col ots">
                <div className="tcmp-col-hd">OTS baseline</div>
                <div className="tcmp-big">{cmp.oT}<span className="tcmp-u">s</span></div>
                <div className="tcmp-sub">{cmp.type}{cmp.oTrap != null ? ` · est ${cmp.oTrap} mph trap` : ""}{cmp.oFuel ? ` · ${cmp.oFuel}` : ""}</div>
              </div>
              <div className="tcmp-col custom">
                <div className="tcmp-col-hd">Custom</div>
                <div className="tcmp-big">{cmp.cT}<span className="tcmp-u">s</span></div>
                <div className="tcmp-sub">{cmp.type}{cmp.cTrap != null ? ` · est ${cmp.cTrap} mph trap` : ""}{cmp.cFuel ? ` · ${cmp.cFuel}` : ""}</div>
              </div>
            </div>
            <div className="tcmp-delta">
              <div className="tcmp-delta-item">
                <span className="tcmp-delta-lbl">{cmp.type}</span>
                <span className={`tcmp-delta-val${cmp.dTime > 0 ? " good" : cmp.dTime < 0 ? " bad" : ""}`}>
                  {cmp.dTime > 0 ? `−${cmp.dTime}s` : cmp.dTime < 0 ? `+${Math.abs(cmp.dTime)}s` : "±0s"}
                </span>
              </div>
              {cmp.dTrap != null && (
                <div className="tcmp-delta-item">
                  <span className="tcmp-delta-lbl">Est. trap</span>
                  <span className={`tcmp-delta-val${cmp.dTrap > 0 ? " good" : cmp.dTrap < 0 ? " bad" : ""}`}>
                    {cmp.dTrap > 0 ? `+${cmp.dTrap}` : cmp.dTrap} mph
                  </span>
                </div>
              )}
            </div>
            <div className="tc-you-note">
              From your best OTS vs best Custom {cmp.type} run — same run type only.
              {cmp.dTrap != null ? " Trap estimated via the reference curve." : ""}
            </div>
          </>
        ) : (
          <div className="tcmp-empty">
            <div className="tcmp-empty-icon">📊</div>
            <div>Tag your runs <strong>OTS</strong> or <strong>Custom</strong> when logging — once you have one of each <em>on the same run type</em>, the real time and trap delta shows here.</div>
            <div className="tcmp-empty-note">
              {taggedCount === 0 ? "No tagged runs yet." : `${taggedCount} tagged run${taggedCount === 1 ? "" : "s"} so far.`} Sharpens as more land. Meanwhile, see <strong>Reference</strong> ↑
            </div>
            <div className="tcmp-anchor">
              {G.rollingAnchor.label}: <strong>{G.rollingAnchor.fromS}s → {G.rollingAnchor.toS}s</strong> ({G.rollingAnchor.deltaS}s)
            </div>
          </div>
        )
      ) : (
        <>
          <div className="tcmp-headline">
            The biggest lever is <strong>ethanol</strong>, not the OTS-vs-custom peak gap.
          </div>

          {G.ethanol.map((e, i) => (
            <div className="tcmp-ref-row" key={i}>
              <div className="tcmp-ref-hd">{e.platform}</div>
              <div className="tcmp-ref-line">
                <span className="tcmp-ref-swap">{e.from} → {e.to}</span>
                <span className="tcmp-ref-gain">{rng(e.hp, "HP")} · {rng(e.tq, "ft-lb")}</span>
              </div>
              <div className="tcmp-ref-note">{e.evidence}</div>
            </div>
          ))}

          <div className="tcmp-anchor" style={{ marginTop: 10 }}>
            🏁 {G.rollingAnchor.label}: <strong>{G.rollingAnchor.fromS}s → {G.rollingAnchor.toS}s</strong> ({G.rollingAnchor.deltaS}s)
          </div>

          <div className="tcmp-ref-row">
            <div className="tcmp-ref-hd">OTS vs Custom — peak (stock turbos)</div>
            <div className="tcmp-ref-line">
              <span className="tcmp-ref-gain">{rng(G.otsVsCustomPeak.whp, "WHP")}</span>
            </div>
            <div className="tcmp-ref-note">{G.otsVsCustomPeak.note}</div>
          </div>

          <div className="tcmp-ref-hd" style={{ marginTop: 8 }}>Where custom actually pulls ahead</div>
          {G.customValue.map((c, i) => (
            <div className="tcmp-val-line" key={i}>
              <span className="tcmp-val-factor">{c.factor}</span>
              {c.whp && <span className="tcmp-ref-gain">{rng(c.whp, "WHP")}</span>}
              <span className="tcmp-val-note">{c.note}</span>
            </div>
          ))}

          <div className="tcmp-disclaimer">
            {G.disclaimer} Wheel figures are crank less {LOSS_LABEL} drivetrain loss ({PLATFORM.engine} {PLATFORM.drivetrains[0].label}, {PLATFORM.loss.awd.basis}).
          </div>
        </>
      )}
    </div>
  );
}

// ── CUSTOM FEATURES MODULE (Feature B, generalized) ────────────────────────
// Provider-agnostic add-on feature selector: pick a tuner/provider, then toggle
// which custom features the tune includes. NO pricing/commerce (future feature).
// Dyno Scorpion is credited/linked as the origin of the Scorpion feature set.
// Provider list reuses the app's existing custom-tuner variants + an "Other tuner"
// catch-all. Selection is lifted to App state and persisted (see customFeatures).
function CustomFeatures({ value, onChange }) {
  const uid = useId();
  const providers = [
    SCORPION.name,
    ...((getSlotById("ecu_custom")?.variants) || []).map(v => v.brand),
    "Other tuner",
  ];
  const selected = value.selected || {};
  const selCount = Object.values(selected).filter(Boolean).length;

  // Functional updates so rapid/batched changes can't clobber each other via a stale prop.
  const toggle = id => onChange(v => ({ ...v, selected: { ...(v.selected || {}), [id]: !(v.selected || {})[id] } }));
  const setProvider = provider => onChange(v => ({ ...v, provider }));

  return (
    <div className="scp-card">
      <div className="tc-title">Custom Features</div>
      <div className="tc-sub">Select the add-on features your custom tune includes — for any tuner.</div>

      <div className="cf-field">
        <label className="rf-label" htmlFor={`${uid}-provider`}>Tuner / Provider</label>
        <select id={`${uid}-provider`} className="rf-input" value={value.provider}
          onChange={e => setProvider(e.target.value)}>
          {providers.map(p => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      <div className="cf-feat-grid">
        {CUSTOM_FEATURES.map(f => {
          const on = !!selected[f.id];
          return (
            <button key={f.id} type="button" className={`cf-feat${on ? " on" : ""}`}
              aria-pressed={on} onClick={() => toggle(f.id)}>
              <div className="cf-feat-top">
                <span className="cf-feat-name">{f.name}</span>
                <span className={`cf-check${on ? " on" : ""}`}>{on ? "✓" : "+"}</span>
              </div>
              <div className="cf-feat-desc">{f.desc}</div>
            </button>
          );
        })}
      </div>

      <div className="cf-footer">
        <span className="cf-count">{selCount} selected{value.provider ? ` · ${value.provider}` : ""}</span>
        <a className="scp-source" href={SCORPION.url} target="_blank" rel="noopener noreferrer">
          Scorpion feature set by {SCORPION.name} ↗
        </a>
      </div>
    </div>
  );
}

// ── PROOF STATE ─────────────────────────────────────────────────────────────
// Proof is a visible state, not a footnote. A run backed by attached evidence —
// a Draggy datalog (splits) or a slip/video — is a LOG; anything else is a CLAIM.
// The distinction is load-bearing: no datalog, no leaderboard rank.
// BUG-033 (Darrell's ruling): a 60-130 time nothing can check is a claim,
// whatever is attached. Callers pass { unchecked } from lib/runChecks.js.
function runProof(run, { unchecked = false } = {}) {
  // An attached log file is the strongest evidence; Draggy-derived splits and a
  // slip/video remain evidence too, which is what the shipped runs carry.
  const hasDatalog = !!run.datalog || !!(run.splits && Object.keys(run.splits).length > 0);
  // BUG-098 b: splits with no datalog came from a Dragy screenshot (there is
  // no typed-splits input), so the spoken words name the screenshot.
  // `hasDatalog` keeps its meaning (datalog OR splits) for other callers.
  const hasSplits  = !!(run.splits && Object.keys(run.splits).length > 0);
  // BUG-088: a video link an edit added to a claim supports it, but isn't
  // evidence (lib/runEdits.js videoAddedBy).
  const hasSlip    = !!run.videoUrl && !run.videoNotEvidence;
  const videoClaim = !!run.videoUrl && !!run.videoNotEvidence && !hasDatalog;
  // Verified-edits S1: a measured value was changed after the evidence read
  // it. The evidence stays attached but no longer proves this run, so it is a
  // claim everywhere (never a best, never placed, never a share card).
  if (run.mismatch) {
    return { proven: false, hasDatalog, hasSplits, hasSlip, unchecked, mismatch: true,
      label: MISMATCH_LABEL, words: MISMATCH_WORDS };
  }
  const proven     = (hasDatalog || hasSlip) && !unchecked;
  return {
    proven, hasDatalog, hasSplits, hasSlip, unchecked,
    label: proven ? "✓ LOG" : "▲ CLAIM",
    // Spelled out because the glyph must never be the only signal.
    words: proven
      ? (run.datalog ? "Verified by datalog"
        : hasSplits ? "Verified by Dragy screenshot"
        : "Verified by time slip")
      : videoClaim ? VIDEO_CLAIM_WORDS
      : unchecked ? (run.type === "60-130"
        ? "Claim — we can't check this time for this car yet"
        : "Claim — only 60–130 runs are checked, so this run stays a claim")
      : "Claimed — no datalog attached",
  };
}

// The badge is an <a>, never a <span> — it opens the logged run with its date,
// DA and fuel. A claim is uncoloured (--text-2) with a dashed border (v4 §9.1).
function ProofBadge({ run, onOpen, unchecked = false }) {
  if (!run) return null;
  const p = runProof(run, { unchecked });
  return (
    <a className={`proof-chip proof-link${p.proven ? " proof-log" : " proof-claim"}`}
      href={`#run-${run.id}`}
      onClick={() => onOpen(run.id)}>
      <span aria-hidden="true"><GlyphText text={p.proven ? "✓ Proven ›" : "▲ CLAIM ›"} /></span>
      <span className="sr-only">{p.words}. Open run detail</span>
    </a>
  );
}

// ── BUILD MAP ───────────────────────────────────────────────────────────────
// THE reconciliation point. The map's "next up" row and the recommendation card
// are rendered from the SAME object (`nextRec`, lifted to the screen and passed
// to both). Two different answers to "what do I do next?" on one screen was the
// single biggest usability failure in review — this makes disagreeing impossible.
//
// Sub-lines carry the part's name plus a short reason within 34 characters
// (lib/partsRow.js buildMapSubLine, the Parts rows' naming rule; BUG-051).
// Which caution chip does fitting `slot` actually clear? Derived by running
// healthFor against the build with that slot fitted and diffing, so the
// "clears fuel sys ▲" tie can never drift from the chip it points at.
function clearsChip(installedMap, slot, variantId) {
  if (!slot) return null;
  const before = healthFor(installedMap);
  const after  = healthFor({ ...(installedMap || {}), [slot]: variantId || "x" });
  const fixed  = before.find((c, i) => !c.ok && after[i]?.ok);
  return fixed ? `${fixed.label.toLowerCase()} ▲` : null;
}

function BuildMap({ installedMap, nextRec, onOpenSlot, onRemove, dense = false }) {
  const installed = installedMap || {};
  const rows = MOD_PATH.map(m => {
    const slot      = getSlotById(m.slot);
    if (!slot) return null;
    const varId     = installed[m.slot];
    const isInst    = !!varId;
    const isNext    = !isInst && nextRec && nextRec.slot === m.slot;
    const variant   = isInst ? getVariantById(m.slot, varId) : null;
    const pct       = Math.round((m.builds / MOD_PATH_TOTAL) * 100);

    // One canonical name per part (08 §6). The row is named for the SLOT
    // everywhere; the specific product rides in the sub-line, so the Garage,
    // Parts and the planner never call the same thing three names.
    let state = "open", marker = "[ ]", sub, price;
    const name = canonicalSlotName(slot);
    if (isInst) {
      state = "inst"; marker = "[✓]";
      sub = buildMapSubLines(slot, { kind: "inst", variantId: varId }, { getVariantById });
      price = variant?.price ?? null;
    } else if (isNext) {
      // #4a/#3a still put the PRODUCT and its price on this row — agreeing at
      // the slot level is not enough; the user has to see the same part at the
      // same price as the recommendation does.
      state = "next"; marker = "[→]";
      const tie = clearsChip(installed, nextRec.slot, nextRec.variant?.id);
      sub   = buildMapSubLines(slot, { kind: "next", variantId: nextRec.variant?.id, clears: tie }, { getVariantById });
      price = nextRec.variant?.price ?? null;
    } else {
      sub = buildMapSubLines(slot, { kind: "open", variantId: m.pick, pct }, { getVariantById });
      price = getVariantById(m.slot, m.pick)?.price ?? null;
    }

    return { id: m.slot, name, state, marker, sub, isInst, variant, price };
  }).filter(Boolean);

  // Installed first, then the next step, then the rest of the path in order.
  const order = { inst: 0, next: 1, open: 2 };
  rows.sort((a, b) => order[a.state] - order[b.state]);

  return (
    <ul className={`bmap${dense ? " bmap-dense" : ""}`}>
      {rows.map(r => (
        <li key={r.id} className={`bmap-row bmap-${r.state}`}>
          <button type="button" className="bmap-body" onClick={() => onOpenSlot(r.id)}>
            <span className={`bmap-marker bmap-marker-${r.state}`} aria-hidden="true">{r.marker}</span>
            <span className="bmap-text">
              <span className="bmap-name">{r.name}</span>
              <SubLine className="bmap-sub" lines={r.sub} />
            </span>
            {r.price != null && (
              <span className="bmap-price">${r.price.toLocaleString()}</span>
            )}
            {/* The marker is a glyph, so the state is also stated in words —
                never leave [✓] / [→] as the only signal. */}
            <span className="sr-only">
              {r.state === "inst" ? "installed" : r.state === "next" ? "next up" : "not yet fitted"}
            </span>
          </button>
          {r.isInst && onRemove && (
            <button type="button" className="bmap-rm" onClick={() => onRemove(r.id)}
              aria-label={`Remove ${r.name} from your build`}>
              <span aria-hidden="true">×</span>
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

// ── HEALTH CHIPS ────────────────────────────────────────────────────────────
// Paired states derived from the build, never authored. MAXED means "safe but no
// headroom" — deliberately not "AT LIMIT", which testers could not tell apart
// from "actively damaging". The ▲ glyph is echoed in the recommendation's
// "clears fuel sys ▲" so the cause→effect chain stays legible.
function healthFor(installedMap) {
  const m = installedMap || {};
  const hasTune = Object.keys(m).some(k => TUNING_SLOTS.has(k));
  const hasFuelHardware = ["hpfp", "flex_fuel", "port_inj", "port_inj_full"].some(k => m[k]);
  const hasEthanol = !!m.flex_fuel;

  return [
    {
      label: "FUEL SYS",
      // A tune without fuel hardware is asking the stock system for everything
      // it has: safe, but there is no headroom left for the next step.
      ok: !hasTune || hasFuelHardware,
      state: (!hasTune || hasFuelHardware) ? "✓ OK" : "▲ MAXED",
    },
    {
      label: "KNOCK MARGIN",
      ok: !hasTune || hasEthanol,
      state: (!hasTune || hasEthanol) ? "✓ OK" : "▲ MAXED",
    },
  ];
}

function HealthChips({ installedMap }) {
  return (
    <div className="hchips">
      {healthFor(installedMap).map(c => (
        <div key={c.label} className={`hchip${c.ok ? " hchip-ok" : " hchip-caution"}`}>
          <span>{c.label}</span><span>{c.state}</span>
        </div>
      ))}
    </div>
  );
}

// ── FIELD BANDS (04-screens.md #4c) ─────────────────────────────────────────
// "You vs the field" as four count bands, not a chart. Your position is a
// --model line inside your band, at its TRUE position within that band —
// the trap chart moves to the run detail view.
//
// The mockup's 8.5 / 9.5 / 11.0 edges belong to its sample field. Hard-coding
// them against a field that actually runs 4-6s would put every car in one band,
// so the edges are derived from the real distribution and rounded to a readable
// step. Four bands, always populated, still the design's shape.
function fieldBands(times, mine) {
  // Supabase hands back Postgres `numeric` columns as STRINGS, so every value
  // here has to be coerced before it touches arithmetic. Left as-is, "4.03" + 0.3
  // concatenates to "4.030.3" and the band edges arrive as strings, where
  // .toFixed() throws and takes the whole render down with it.
  // Drop empties BEFORE coercing: Number(null) and Number("") are both 0, which
  // would quietly enter a missing time into the field as a 0.00s car.
  const all = (times || [])
    .filter(t => t != null && t !== "")
    .map(Number)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  if (all.length < 2) return null;
  const me = Number(mine);
  mine = Number.isFinite(me) ? me : null;
  const lo = all[0], hi = all[all.length - 1];
  const span = hi - lo;
  if (span <= 0) return null;
  const step = Math.max(0.1, Math.round((span / 4) * 10) / 10);
  const edges = [lo, lo + step, lo + step * 2, lo + step * 3, Infinity];

  const bands = [];
  for (let i = 0; i < 4; i++) {
    const bLo = edges[i], bHi = edges[i + 1];
    const count = all.filter(t => t >= bLo && t < bHi).length;
    const label = i === 3 ? `${bLo.toFixed(2)}+`
      : i === 0 ? `UNDER ${bHi.toFixed(2)}`
      : `${bLo.toFixed(2)}–${bHi.toFixed(2)}`;
    const isMine = mine != null && mine >= bLo && mine < bHi;
    // True position within the band, not the middle of it.
    const pos = isMine && isFinite(bHi) && bHi > bLo
      ? Math.min(100, Math.max(0, ((mine - bLo) / (bHi - bLo)) * 100))
      : null;
    bands.push({ label, count, isMine, pos, bLo });
  }
  const max = Math.max(...bands.map(b => b.count), 1);
  return { bands, max, total: all.length };
}

function FieldBands({ times, mine }) {
  const data = fieldBands(times, mine);
  if (!data) return null;
  return (
    <>
      <h2 className="section-title tm-h2-field">
        <span>The field</span>
        <span className="section-count">{data.total} cars</span>
      </h2>
      <div className="fb">
        {data.bands.map(b => (
          <div key={b.label} className="fb-row">
            <span className={`fb-lbl${b.isMine ? " fb-lbl-mine" : ""}`}>{b.label}</span>
            <div className="fb-track">
              <div className={`fb-fill${b.isMine ? " fb-fill-mine" : ""}`}
                style={{ width: `${(b.count / data.max) * 100}%` }} />
              {b.isMine && b.pos != null && (
                <div className="fb-you" style={{ left: `${b.pos}%` }} />
              )}
            </div>
            <span className={`fb-n${b.isMine ? " fb-n-mine" : ""}`}>{b.count}</span>
          </div>
        ))}
        {mine != null && (
          <div className="fb-cap">
            YELLOW LINE = YOUR {mine}
            <span className="sr-only">
              . Your best 60 to 130 is {mine} seconds, shown inside its band.
            </span>
            {" "}· TRAP CHART IN DETAIL VIEW
          </div>
        )}
      </div>
    </>
  );
}

// ── PART SHEET (04-screens.md #5b) ──────────────────────────────────────────
// Recommended-first: the pick for this build leads, and the rest of the
// catalogue sits behind "+N options". That inversion is the whole point — the
// old inline accordion opened with every variant at once and buried the
// recommendation inside them.
//
// Dialog semantics come from useDialog (focus moves in, Tab is trapped, Escape
// closes, focus returns). The scrim is a real button with an accessible name,
// and the caller marks the app shell inert while this is open.
function VariantCard({
  slot, v, isActive, isRecommended, isAdminPick, buildMode, modelId,
  likelyGainFor = null,
  liked, likeCount, likesLive, onToggleLike, onChoose, onTrackBuy,
  // ── BUTTON COLOUR MEANS *SELECTED*, NOT *RECOMMENDED* ──────────────────
  // A deliberate override of 10-parts-picker-staged.md, which gives the filled
  // orange button to the recommended card ("one primary action per screen").
  // In practice that made two different things look identical: the button on
  // the FOR YOUR BUILD card looked exactly like the button on the part you had
  // already fitted, so orange answered "which should I buy?" and "what do I
  // own?" at the same time. Orange now answers only the second.
  //
  //   not in the build  →  outlined, and identical on every card
  //   in the build      →  filled orange, and the only orange button here
  //
  // The recommendation still reads loudly — it keeps the FOR YOUR BUILD badge,
  // its evidence line and first position. That is the relevance signal; the
  // button is not. Do not "restore" this to the spec.
  evidence = null, reason = null,
  // Which kind of turbo this product is. Stage 3 is "big turbos"; a big single
  // is one of the choices inside it, so the choice has to be visible on the
  // card rather than implied by the price.
  classChip = null,
}) {
  // A catalog zero is a MEASURED zero and reads "+0"; only a missing figure
  // reads "—". The staged row and this card have to agree about the same part.
  const hasHp = Number.isFinite(v.hp?.[modelId]);
  const hp = hasHp ? v.hp[modelId] : 0;
  const tq = v.torque[modelId] || 0;
  const gain = hp > 0 && likelyGainFor ? likelyGainFor(slot.id, v.id) : null;
  // #5b swaps the label rather than the button: "what is in my build" has to be
  // readable without comparing borders.
  const chooseLabel = isActive
    ? (buildMode === "installed" ? "✓ In your build" : "✓ On your wishlist")
    : (buildMode === "installed" ? "Add to build" : "Add to wishlist");

  return (
    <article className={`vcard${isActive ? " vactive" : ""}${isRecommended ? " vrec" : ""}`}>
      {/* #8b heads the recommended card with FOR YOUR BUILD and its evidence
          line, so the recommendation reads as a position with a reason rather
          than a gate in front of the rest of the slot. */}
      {isRecommended && (
        <div className="vc-fyb-row">
          <span className="vc-fyb">For your build</span>
          {evidence && <span className="vc-fyb-ev">{evidence}</span>}
        </div>
      )}
      <div className="vc-top">
        <span className="vc-brand">{v.brand}</span>
        <span className="vc-price">${v.price.toLocaleString()}</span>
      </div>
      <div className="vc-name-row">
        <span className="vc-name">{v.label}</span>
        {classChip && <span className="vc-class-chip">{classChip}</span>}
        {isAdminPick && <span className="vc-rec-chip vc-rec-curated">Curator pick</span>}
      </div>
      {/* Where the recommendation is NOT the biggest gain in the slot, the
          reason has to say why — otherwise the order looks broken and the
          recommendation loses its authority. */}
      {reason && <p className="vc-reason">{reason}</p>}
      <p className="vc-why">{v.notes}</p>

      <div className="vc-actions">
        <button
          type="button"
          className={`vc-like${liked ? " on" : ""}`}
          aria-pressed={!!liked}
          aria-label={`${liked ? "Unlike" : "Like"} ${v.brand} ${v.label}${
            likesLive && likeCount > 0 ? ` — ${likeCount.toLocaleString()} likes` : ""}`}
          onClick={() => onToggleLike(v.id)}>
          <span className="vc-like-ic" aria-hidden="true">♥</span>
          {likesLive && likeCount > 0 ? likeCount.toLocaleString() : (liked ? "Liked" : "Like")}
        </button>
        {v.rating != null && (
          <span className="vc-rating"><span aria-hidden="true">★</span> {v.rating.toFixed(1)}</span>
        )}
        <button type="button" className={`vc-btn${isActive ? " vsel" : ""}`}
          onClick={() => onChoose(slot.id, v.id)}
          aria-label={isActive
            ? `Remove ${v.brand} ${v.label} from your ${buildMode === "installed" ? "build" : "wishlist"}`
            : `Add ${v.brand} ${v.label} to your ${buildMode === "installed" ? "build" : "wishlist"}`}>
          {chooseLabel}
        </button>
      </div>

      <div className="vc-stats">
        {/* WHP is the unit this app shows. The crank column is gone rather
            than sitting next to it inviting the reader to pick one. */}
        <div className="vcstat"><div className="vcstat-label">+WHP</div><div className={`vcstat-val${hp===0?" zero":""}`}>{hasHp?`+${toWhpGain(hp)}`:"—"}</div></div>
        {/* Torque follows the same drivetrain, so it is stated at the wheels
            too — a card showing wheel hp beside crank torque is the same unit
            mismatch in a different column. */}
        <div className="vcstat"><div className="vcstat-label">+EST WTQ</div><div className={`vcstat-val${tq===0?" zero":""}`}>{tq>0?`+${toWhpGain(tq)}`:"—"}</div></div>
      </div>
      {/* R16 / S4: a variant the catalog doesn't list for this model adds
          nothing to it, and says so rather than showing a bare "—". */}
      {!hasHp && (
        <p className="vc-notlisted">
          Not listed for the {MODELS.find(m => m.id === modelId)?.label || "this model"} · adds 0 hp
        </p>
      )}
      {hp > 0 && gain?.none && (
        <div className="t-est-row">
          <div className="t-est-box">
            <div className="t-est-label">Est. time gain</div>
            <div className="t-est-val t-est-none">No sourced stock time yet</div>
          </div>
        </div>
      )}
      {hp > 0 && gain && !gain.none && (
        // Both deltas are p50 differences from lib/timeModel.js, the same
        // model the Garage shows, so fitting the part moves the Garage by what
        // the card promised. 0.1 s, never hundredths: these are estimates.
        <div className="t-est-row">
          <div className="t-est-box">
            <div className="t-est-label">1/4 Mile · {gain.swap ? "est. swap" : "est. gain"}</div>
            <div className={`t-est-val${gain.swap ? " t-est-swap" : ""}`}>{gain.et == null ? "—"
              : gain.swap ? swapText(gain.et, gain.fittedName) : gainText(gain.et)}</div>
          </div>
          <div className="t-est-divider"/>
          <div className="t-est-box">
            <div className="t-est-label">60–130 · {gain.swap ? "est. swap" : "est. gain"}</div>
            <div className={`t-est-val${gain.swap ? " t-est-swap" : ""}`}>{gain.swap ? swapText(gain.t60130, gain.fittedName) : gainText(gain.t60130)}</div>
          </div>
        </div>
      )}
      <div className="vc-pc">
        <div className="vc-pros">{v.pros.map((p,i)=><div key={i}>+ {p}</div>)}</div>
        <div className="vc-cons">{v.cons.map((c,i)=><div key={i}>− {c}</div>)}</div>
      </div>
      <div className={`vc-diff ${diffClass(v.difficulty)}`}>{v.difficulty}</div>
      {/* Outbound link to the vendor's own page — Proof.Build does not sell
          parts, so this is deliberately NOT labelled "Buy". */}
      {/* Every vendor link goes through lib/outboundLink.js: UTM tags always,
          an affiliate id only once a program approves us and the switch is on
          (D5: off at launch). `sponsored` only when it actually carries one. */}
      {(() => {
        const link = vendorLink(v, { platform: PLATFORM.id, slot: slot?.id, placement: "part_sheet" });
        return link && (
          <a className="vc-buy" href={link.href} target="_blank" rel={vendorRel(link)}
            onClick={() => onTrackBuy(v, link)}>
            View at vendor ↗
          </a>
        );
      })()}
    </article>
  );
}

function PartSheet({
  slot, rec, selVarId, otherVarId, buildMode, modelId, likelyGainFor,
  likedParts, likeCounts, likesLive, adminPicks, onToggleLike, onChoose,
  onInstallFromWishlist, onTrackBuy, onClose, missing, conflicts, missingRecs,
  fuelInert, extras,
}) {
  const dialogRef = useDialog(onClose);
  const uid = useId();

  // ── #8b: EVERY product, no gate ──────────────────────────────────────────
  // Ordered by hp gained descending, with the recommendation lifted to first.
  // The "+N options" / "see all" secondary is gone: there is nothing left to
  // reveal, and hiding depth made the recommendation read as an ad.
  const recId  = rec?.recommended?.variantId || null;
  const hpOf   = v => (Number.isFinite(v.hp?.[modelId]) ? v.hp[modelId] : -1);
  const byGain = [...slot.variants].sort((a, b) => hpOf(b) - hpOf(a) || a.price - b.price);
  const leadId = recId && slot.variants.some(v => v.id === recId) ? recId : byGain[0]?.id;
  const shown  = [
    ...byGain.filter(v => v.id === leadId),
    ...byGain.filter(v => v.id !== leadId),
  ];

  // Only meaningful when the slot has a measured delta at all; a slot where
  // every product reads "—" has no "biggest gain" to be beaten.
  const topGain     = hpOf(byGain[0]);
  const leadGain    = hpOf(shown[0] || {});
  const recNotTopped = topGain > 0 && leadGain < topGain;
  const reasonLine  = recNotTopped
    ? `Not the biggest gain in this slot — ${rec?.recommended?.why || "it fits this build better than the bigger number does."}`
    : null;
  const evidence = rec?.recommended?.pct != null
    ? `${rec.recommended.pct}% of ${MOD_PATH_TOTAL} logged builds`
    : null;

  const hasSel = !!selVarId;

  return (
    <div className="sheet-scrim">
      {/* A real button, not a dimmed div — it has to be reachable and named. */}
      <button type="button" className="sheet-scrim-btn" aria-label="Close options"
        onClick={onClose} />
      <section className="sheet" role="dialog" aria-modal="true" tabIndex={-1}
        ref={dialogRef} aria-labelledby={`${uid}-title`}>
        <div className="sheet-hdr">
          <h2 className="sheet-title" id={`${uid}-title`}>
            {canonicalSlotName(slot)} · {slot.variants.length} option{slot.variants.length === 1 ? "" : "s"}
            <span className="sheet-sub">Biggest gain first</span>
          </h2>
          <button type="button" className="sheet-x" aria-label="Close options" onClick={onClose}>
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <div className="sheet-body">
          {fuelInert && (
            <div className="v-alert warn">
              ⚠ Fuel hardware does nothing without a tune — this adds no power on its own.
            </div>
          )}
          {conflicts.length > 0 && (
            <div className="v-alert conflict">⚡ Conflicts with: {conflicts.map(c=>canonicalSlotName(getSlotById(c))||c).join(", ")}</div>
          )}
          {missing.length > 0 && (
            <div className="v-alert warn">⚠ Also needs: {missing.map(m=>canonicalSlotName(getSlotById(m))||m).join(", ")}</div>
          )}
          {hasSel && !missing.length && !conflicts.length && missingRecs.length > 0 && (
            <div className="v-alert rec">✦ Pairs well with: {missingRecs.map(r=>canonicalSlotName(getSlotById(r))||r).join(", ")}</div>
          )}
          {rec?.notes?.map((n, i) => <div key={i} className="v-alert warn">⚠ {n}</div>)}

          {buildMode === "installed" && otherVarId && !hasSel && (
            <button type="button" className="slot-install" style={{margin:"0 0 8px",width:"100%"}}
              onClick={() => { onInstallFromWishlist(slot.id); onClose(); }}>
              <span aria-hidden="true">✓</span> Install from wishlist
            </button>
          )}

          {shown.map(v => (
            <VariantCard
              key={v.id}
              slot={slot} v={v}
              isActive={selVarId === v.id}
              isRecommended={leadId === v.id}
              evidence={leadId === v.id ? evidence : null}
              reason={leadId === v.id ? reasonLine : null}
              isAdminPick={adminPicks[slot.id] === v.id}
              classChip={slot.id === "turbo_upgrade"
                ? (REC_BIG_SINGLE_TURBOS.has(v.id) ? "Big single"
                  : REC_HYBRID_TURBOS.has(v.id) ? "Big turbo" : null)
                : null}
              buildMode={buildMode} modelId={modelId} likelyGainFor={likelyGainFor}
              liked={!!likedParts[v.id]} likeCount={likeCounts[v.id] || 0} likesLive={likesLive}
              onToggleLike={onToggleLike} onChoose={onChoose} onTrackBuy={onTrackBuy}
            />
          ))}

          {extras}
        </div>
      </section>
    </div>
  );
}

// ── VEHICLE SETUP (04-screens.md #5a) ───────────────────────────────────────
// Year → model → tune → fuel → end state. Every tap recomputes the hp readout,
// the bar fill and the ceiling tick, and announces the new estimate through a
// visually-hidden aria-live region. Selecting Stock dims the fuel row, because
// fuel does nothing without a tune — the power model says so, and the UI has to
// agree with the arithmetic.
//
// The power model is 05-data-and-math.md's, not invented here:
//   hp = base + stage.hp + (stage === 'stock' ? 0 : fuel.hp)
// Full C7/D4 4.0T production span — deliberately NOT narrowed to the mockup's
// three chips, which would strip valid years off existing profiles. The row
// scrolls horizontally; each pill keeps #5a's exact geometry.
const SETUP_YEARS  = PLATFORM.setup.years;
const SETUP_STAGES = PLATFORM.setup.stages;
const SETUP_FUELS  = PLATFORM.setup.fuels;
// The notes quote their OWN ceiling, converted — a hand-typed "750 hp" here
// would sit next to a bar reading 638 whp and mean something different.
const SETUP_ENDS = [
  { id: "daily",  label: "Reliable daily", note: `Stay under ${toWhp(CEILINGS.daily.hp)} whp · stock turbos`, ceiling: CEILINGS.daily.hp },
  { id: "hybrid", label: "Big turbos",     note: `To ~${toWhp(CEILINGS.hybrid.hp)} whp · upgraded or hybrid, keeps fuel system`, ceiling: CEILINGS.hybrid.hp },
  // Big single is a CHOICE inside the big-turbo tier, not a tier of its own —
  // it keeps its higher ceiling and its own trade-off.
  { id: "single", label: "Big single",     note: `${toWhp(CEILINGS.single.hp)}+ whp · one big turbo, orphans OEM-turbo parts`, ceiling: CEILINGS.single.hp },
];

function readSetupFuel() {
  try { return localStorage.getItem("proof-fuel") || "p91"; } catch { return "p91"; }
}

// Leaving a vehicle edit mid-change must ASK, never discard silently
// (08 §Flow requirements, #6g). The screen therefore has to report two things
// upward: whether it is dirty, and what it would save — so the parent can
// offer "Save and leave" from the dialog without reaching into this state.
function VehicleSetup({ profile, modelId, installedMap, powerGoal, onSave, onDraft }) {
  const initial = {
    year: Number(profile.year) || 2016,
    model: modelId,
    stage: (() => {
      const s = inferStage(installedMap);
      return s === "s3_hybrid" || s === "big_single" ? "custom" : (s || "stock");
    })(),
    fuel: readSetupFuel(),
    end: (() => {
      const g = powerGoal || 0;
      if (g > CEILINGS.hybrid.hp) return "single";
      if (g > CEILINGS.daily.hp)  return "hybrid";
      return "daily";
    })(),
  };
  const [base0] = useState(initial);
  const [form, setForm] = useState(initial);
  const { year, model, stage, fuel, end } = form;
  const [saved, setSaved] = useState(false);

  const payloadFor = f => {
    const s = SETUP_STAGES.find(x => x.id === f.stage) || SETUP_STAGES[0];
    const e = SETUP_ENDS.find(x => x.id === f.end)     || SETUP_ENDS[0];
    return { year: String(f.year), model: f.model, stage: s, fuel: f.fuel, goal: e.ceiling };
  };
  // Reported from the event handler rather than an effect: an effect that calls
  // setState on the parent cascades a render on every keystroke of the flow.
  const update = patch => {
    const next = { ...form, ...patch };
    setSaved(false);
    setForm(next);
    const dirty = Object.keys(base0).some(k => base0[k] !== next[k]);
    onDraft?.({ dirty, payload: payloadFor(next), modelChanged: next.model !== base0.model });
  };
  const setYear  = v => update({ year: v });
  const setModel = v => update({ model: v });
  const setStage = v => update({ stage: v });
  const setFuel  = v => update({ fuel: v });
  const setEnd   = v => update({ end: v });

  // Changing the model re-checks fitment against everything already fitted —
  // say so before the save, not after (08 §Flow requirements).
  const refitCount = model !== base0.model
    ? Object.keys(installedMap || {}).filter(k => installedMap[k]).length
    : 0;

  const st   = SETUP_STAGES.find(s => s.id === stage) || SETUP_STAGES[0];
  const fu   = SETUP_FUELS.find(f => f.id === fuel)   || SETUP_FUELS[0];
  const en   = SETUP_ENDS.find(e => e.id === end)     || SETUP_ENDS[0];
  // Fuel is inert without a tune — the same rule the parts list enforces.
  const fuelInert = stage === "stock";

  // 05-data-and-math.md: "Replace with the repo's real estimator if one exists
  // — but keep the property that fuel is inert without a tune." So the preview
  // runs the SAME calcTotals the Garage runs, over the build this screen would
  // commit. The doc's flat stage table would read 604 here against the Garage's
  // 595 for one car, and two hp figures for the same build is exactly what this
  // app cannot afford.
  const prospective = (() => {
    const next = { ...(installedMap || {}) };
    SETUP_STAGES.forEach(x => { if (x.slot) delete next[x.slot]; });
    if (st.slot) {
      const v = getSlotById(st.slot)?.variants?.[0];
      if (v) next[st.slot] = v.id;
    }
    return next;
  })();
  const modelHp = (MODELS.find(m => m.id === model) || MODELS[0]).hp;
  const base    = usesBlockBase(prospective, model) ? NORMALIZED_BASE : modelHp;
  // Fuel blend is the one thing the build estimate does not model, so it comes
  // from the doc's table rather than being invented per part.
  // Floored at stock: no part list makes a car slower than the factory did
  // (an S8 with only a custom-tune slot would otherwise drop from 520 to 450).
  const hp      = Math.max(modelHp, base + calcTotals(prospective, model).hp + (fuelInert ? 0 : fu.hp));
  // The headline gain is the shown total minus the shown stock, so the two
  // numbers on screen always subtract to the third.
  const shownGain = toWhp(hp) - toWhp(modelHp);

  const on = v => (v ? " on" : "");
  // update() already re-arms the CTA and reports the draft upward.
  const touch = fn => fn;

  return (
    <div className="setup-area">
      <div className="setup-hero">
        <div className="setup-hero-lbl">Estimated WHP</div>
        <div className="setup-hero-row">
          <span className="setup-hero-hp">{toWhp(hp).toLocaleString()}</span>
          <span className="setup-hero-delta">+{shownGain} whp vs stock</span>
        </div>
        <div className="setup-bar">
          <div className="setup-track">
            <div className="setup-fill" style={{ width: `${pctOfScale(toWhp(hp))}%` }} />
            <div className="setup-tick" style={{ left: `${pctOfScale(toWhp(en.ceiling))}%` }} />
          </div>
          <div className="setup-bar-lbls">
            <span className="setup-ceil">{toWhp(en.ceiling)} WHP CEILING</span>
            <span className="setup-top">{HP_SCALE_TOP}+ TOP END</span>
          </div>
        </div>
        {/* Announced on every tap, per #5a. */}
        <p className="sr-only" aria-live="polite">
          Estimated {toWhp(hp)} wheel horsepower, {en.label.toLowerCase()} end state.
        </p>
      </div>

      <div className="setup-body">
        <div>
          <h2 className="setup-h2">Year</h2>
          <div className="setup-row setup-years">
            {SETUP_YEARS.map(y => (
              <button key={y} type="button" className={`setup-pill${on(year === y)}`}
                aria-pressed={year === y} onClick={() => touch(setYear)(y)}>
                <span className="setup-pill-lbl">{y}</span>
                {y === PLATFORM.communityStats.yearShare.year && <span className="setup-pill-note">{PLATFORM.communityStats.yearShare.label}</span>}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="setup-h2">Model</h2>
          <div className="setup-grid">
            {MODELS.map(m => (
              <button key={m.id} type="button" className={`setup-card${on(model === m.id)}`}
                aria-pressed={model === m.id} onClick={() => touch(setModel)(m.id)}>
                <span className="setup-card-lbl">{m.label}</span>
                <span className="setup-card-note">{m.engine}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="setup-pair">
          <div className="setup-tune">
            <h2 className="setup-h2">Tune</h2>
            <div className="setup-row">
              {SETUP_STAGES.map(s => (
                <button key={s.id} type="button" className={`setup-seg${on(stage === s.id)}`}
                  aria-pressed={stage === s.id} onClick={() => touch(setStage)(s.id)}>{s.label}</button>
              ))}
            </div>
          </div>
          <div className="setup-fuel">
            <h2 className="setup-h2">Fuel</h2>
            {/* Dimmed AND disabled on Stock: it contributes nothing to the
                estimate, so it must not look or behave as though it does. */}
            <div className={`setup-row${fuelInert ? " setup-inert" : ""}`}>
              {SETUP_FUELS.map(f => (
                <button key={f.id} type="button" className={`setup-seg${on(fuel === f.id)}`}
                  aria-pressed={fuel === f.id} disabled={fuelInert}
                  title={fuelInert ? "Fuel does nothing without a tune" : undefined}
                  onClick={() => touch(setFuel)(f.id)}>{f.label}</button>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h2 className="setup-h2">Where it ends up</h2>
          <div className="setup-ends">
            {SETUP_ENDS.map(e => (
              <button key={e.id} type="button" className={`setup-end${on(end === e.id)}`}
                aria-pressed={end === e.id} onClick={() => touch(setEnd)(e.id)}>
                <span className="setup-end-mark" aria-hidden="true">{end === e.id ? "[✓]" : "[ ]"}</span>
                <span className="setup-end-txt">
                  <span className="setup-end-lbl">{e.label}</span>
                  <span className="setup-end-note">{e.note}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {refitCount > 0 && (
          <div className="setup-heads" role="status">
            <span className="setup-heads-lbl"><Glyph kind="triangle" />HEADS UP</span>
            <span className="setup-heads-txt">
              Changing model re-checks fitment on {refitCount} installed part{refitCount === 1 ? "" : "s"}
            </span>
          </div>
        )}

        <button type="button" className={`setup-cta${saved ? " saved" : ""}`}
          onClick={() => {
            onSave(payloadFor(form));
            setSaved(true);
            onDraft?.({ dirty: false, payload: payloadFor(form), modelChanged: false });
          }}>
          {saved ? "✓ Saved" : "Build my parts list"}
        </button>
      </div>
    </div>
  );
}

// ── UNSAVED CHANGES (#6g) ───────────────────────────────────────────────────
// role="alertdialog", not a confirm(): it needs the same focus trap, Escape
// and inert background every other sheet in the app has. Three outcomes, and
// none of them is a silent discard.
function UnsavedDialog({ summary, onSaveAndLeave, onKeepEditing, onDiscard }) {
  const ref = useDialog(onKeepEditing);
  const uid = useId();
  return (
    <div className="sheet-scrim unsaved-scrim">
      <button type="button" className="sheet-scrim-btn" aria-label="Keep editing" onClick={onKeepEditing} />
      <section className="unsaved" role="alertdialog" aria-modal="true" tabIndex={-1}
        ref={ref} aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-d`}>
        <h2 className="unsaved-title" id={`${uid}-t`}>Keep your changes?</h2>
        <p className="unsaved-body" id={`${uid}-d`}>{summary}</p>
        <div className="unsaved-actions">
          <button type="button" className="unsaved-primary" onClick={onSaveAndLeave}>Save and leave</button>
          <button type="button" className="unsaved-secondary" onClick={onKeepEditing}>Keep editing</button>
          <button type="button" className="unsaved-tertiary" onClick={onDiscard}>Discard changes</button>
        </div>
      </section>
    </div>
  );
}

// BUG-084 c: Edit run over a new-run draft. Same pattern as UnsavedDialog:
// the draft is never dropped without asking. Copy is Jun's placeholder,
// pending Theo.
// BUG-097 a: the same ask when the form is editing another run with unsaved
// changes (`editingDate` set). Its title is Jun's placeholder, pending Theo;
// the two buttons reuse UnsavedDialog's words.
// BUG-097 b: the Keep button takes the user back into the form (onKeep);
// Escape and the scrim only dismiss, back to the Edit run button (onCancel).
function DiscardDraftDialog({ editingDate = null, onKeep, onCancel, onDiscard }) {
  const ref = useDialog(onCancel);
  const uid = useId();
  const editing = editingDate != null;
  const keep = editing ? "Keep editing" : "Keep logging";
  return (
    <div className="sheet-scrim unsaved-scrim">
      <button type="button" className="sheet-scrim-btn" aria-label={keep} onClick={onCancel} />
      <section className="unsaved" role="alertdialog" aria-modal="true" tabIndex={-1}
        ref={ref} aria-labelledby={`${uid}-t`} aria-describedby={`${uid}-d`}>
        <h2 className="unsaved-title" id={`${uid}-t`}>
          {!editing ? "Discard the run you're logging?"
            : editingDate ? `Discard your changes to the ${editingDate} run?`
            : "Discard your changes to this run?"}
        </h2>
        <p className="unsaved-body" id={`${uid}-d`}>
          {editing
            ? "Your changes aren't saved. Editing another run clears them."
            : "Your new run isn't saved. Editing this run clears it, including anything read from a screenshot or datalog."}
        </p>
        <div className="unsaved-actions">
          <button type="button" className="unsaved-secondary" onClick={onKeep}>{keep}</button>
          <button type="button" className="unsaved-tertiary" onClick={onDiscard}>{editing ? "Discard changes" : "Discard it and edit"}</button>
        </div>
      </section>
    </div>
  );
}

// ── ACTIVATION (04-screens.md #4b) ──────────────────────────────────────────
// A new owner must NOT land on the populated Garage — that screen reads as
// "you're 3 of 32 done" before they have done anything. This is the zero-mods
// screen: one solved problem, paced, with the anxiety answered inline.
//
// It renders from the SAME recommendation object as every other screen (step 5),
// so the app never proposes two different first moves.
function ActivationScreen({ model, baseHp, nextRec, recs, profileName, onStart, onOptions, onBrowse, onSkip, onEditCar }) {
  const variant = nextRec?.variant || null;
  // "+N hp ready today" is the catalog's gain for THIS model and THIS part.
  const readyHp = variant ? (variant.hp?.[model.id] || 0) : 0;
  const unlocked = baseHp + readyHp;

  // The share of logged builds running THIS slot, straight off the recommendation
  // (pct = builds/MOD_PATH_TOTAL). Summing several slots would double-count the
  // builds that run more than one, which is how you end up claiming "14 out of
  // 10". Change MOD_PATH and this sentence changes with it.
  const inTen = Math.min(10, Math.round((nextRec?.pct || 0) / 10));

  // The anxiety line is taken from the part's own difficulty, never assumed.
  const reversible = variant?.difficulty === "Plug & Play";

  // "+N options" counts the rest of THIS slot's catalogue — the depth the sheet
  // opens onto. Never a bare "All 3".
  const altCount = Math.max(0, (getSlotById(nextRec?.slot)?.variants.length || 1) - 1);

  // The three-step path is the top three recommendations, each carrying the hp
  // it actually unlocks for this model.
  const pathSteps = (recs || []).slice(0, 3).map((r, i) => ({
    key: r.slot,
    label: r.variant?.label || r.name,
    when: ["today", "when ready", "someday"][i],
    gain: r.variant?.hp?.[model.id] || 0,
  }));

  return (
    <div className="garage-area">
      {/* #4b: full-bleed band, 11px 18px, hairline under it. */}
      <div className="act-hero">
        <div className="gh-carrow">
          <div className="act-hero-lbl">{profileName || "Your build"} · {model.label}</div>
          {/* The new-user path starts at "is this actually my car?" — so the
              route into vehicle setup is visible here too, not only after
              activation (08 §Flow requirements). */}
          <button type="button" className="pfx-editcar" onClick={onEditCar}>Edit car</button>
        </div>
        <div className="act-hero-row">
          <span className="act-hero-hp">{toWhp(baseHp)}</span>
          <span className="act-hero-unit">whp · factory</span>
          {readyHp > 0 && (
            <span className="act-hero-ready">+{toWhpGain(readyHp)} whp ready today</span>
          )}
        </div>

      <ProgressionBar
        hp={toWhp(baseHp)} wishlistHp={toWhp(unlocked)} ceiling={whpCeiling(CEILINGS.daily)}
        wishLabel={`+${toWhpGain(readyHp)}`} wishGain
        ceilingLabel="DAILY SAFE"
        ariaLabel={`Stock ${toWhp(baseHp)} whp. One part takes this to ${toWhp(unlocked)} whp.`}
      />
      </div>

      {/* #4b's scroll region: 11px 18px 0. */}
      <div className="act-body">
      {/* #4b puts the orange [→] inside the heading itself. */}
      <h2 className="section-title section-title-plain">
        <span className="act-h2-mark" aria-hidden="true">[→]</span> Your first mod is a solved problem
      </h2>
      {variant && (
        <div className="act-card">
          <div className="act-card-top">
            <span className="act-card-brand">{variant.brand}</span>
            <span className="act-card-price">${variant.price.toLocaleString()}</span>
          </div>
          <div className="act-card-title">{nextRec.name}</div>
          <p className="act-card-reason">
            <strong className="act-card-proof">{inTen} out of 10 builds like yours start here.</strong>{" "}
            {nextRec.name} — {variant.label}. The path is settled; you are not
            experimenting.
          </p>
          {/* #4b's meta row is a plain mono line, not a chip: rating, likes,
              then the anxiety answered inline. */}
          <div className="act-card-meta">
            {variant.rating != null && <><span aria-hidden="true">★</span> {variant.rating.toFixed(1)} · </>}
            {reversible ? "PLUG-IN · REVERSIBLE ✓" : `${variant.difficulty.toUpperCase()} INSTALL`}
          </div>
          <div className="act-card-actions">
            <button className="act-cta" onClick={onStart}>Start my build</button>
            {altCount > 0 && (
              <button className="act-alt" onClick={onOptions}>
                +{altCount} option{altCount === 1 ? "" : "s"}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Paced, not a checklist: nothing here is overdue. Each step carries the
          gain it actually unlocks, straight off the catalog. */}
      <h2 className="section-title">The path {MOD_PATH_TOTAL} builds took</h2>
      <ol className="act-path">
        {pathSteps.map((s, i) => (
          <li key={s.key} className={`act-step${i === 0 ? " act-step-now" : ""}`}>
            <span className="act-mark" aria-hidden="true">{i === 0 ? "[→]" : "[ ]"}</span>
            <span className="act-what">
              {s.label} <span className="act-when">· {s.when}</span>
            </span>
            {s.gain > 0 && <span className="act-gain">+{toWhpGain(s.gain)} whp</span>}
          </li>
        ))}
      </ol>

      <button className="act-browse" onClick={onBrowse}>
        See builds like yours ›
      </button>
      <button className="act-skip" onClick={onSkip}>Skip — I already have mods</button>
      </div>
    </div>
  );
}

// ── END-STATE PLANNER (04-screens.md #4f) ───────────────────────────────────
// Goal-first, for the builder who plans backward from a target rather than
// forward from today. Every part is [✓] KEEPS or [✗] ORPH against the end state,
// and the orphaned-$ total is a SUM of the orphaned rows — never typed.
function plannerRows(goalHp, installedMap, wishlistMap) {
  const endStage = stageForGoalHp(goalHp);
  const build = { ...(installedMap || {}), ...(wishlistMap || {}) };
  const rows = Object.entries(build).map(([slotId, varId]) => {
    const slot = getSlotById(slotId);
    const v    = getVariantById(slotId, varId);
    if (!slot || !v) return null;
    // orphanedBy is the catalog's own statement of which end states make this
    // product throwaway money.
    const orphanedBy = VARIANT_FIT[varId]?.orphanedBy || [];
    const orphaned   = !!endStage && orphanedBy.includes(endStage);
    return {
      slotId, varId, name: canonicalSlotName(slot), brand: v.brand, label: v.label,
      price: v.price, orphaned,
      reason: orphaned ? "replaced at the goal" : "kept at end-state",
      installed: !!(installedMap || {})[slotId],
    };
  }).filter(Boolean);

  const orphanedRows = rows.filter(r => r.orphaned);
  return {
    endStage,
    rows: [...rows.filter(r => !r.orphaned), ...orphanedRows],
    orphanedTotal: orphanedRows.reduce((t, r) => t + r.price, 0),
    orphanedCount: orphanedRows.length,
  };
}

// Representative goal for each band in REC_GOAL_BANDS — the number a builder
// actually names, mapped onto the stage that goal implies.
const GOAL_CHOICES = PLATFORM.goalPresets;

function PlannerScreen({
  goalHp, onSetGoal, model, currentHp, installedMap, wishlistMap, leaderboard,
  nextRec, onOpenSlot, onSkipOrphans, onBack,
}) {
  const [pickingGoal, setPickingGoal] = useState(false);
  const { endStage, rows, orphanedTotal, orphanedCount } =
    plannerRows(goalHp, installedMap, wishlistMap);

  const ceiling = endStage === "big_single" ? CEILINGS.single
    : endStage === "s3_hybrid" ? CEILINGS.hybrid : CEILINGS.daily;

  // A leaderboard car that actually ran a spec at or past the goal — evidence
  // the target is reachable, not a projection.
  const donor = [...leaderboard].sort((a, b) => a.t60130 - b.t60130)[0] || null;

  // Only worth a [→] NEXT row if the recommendation is not already planned.
  const showNext = !!nextRec && !rows.some(r => r.slotId === nextRec.slot);

  return (
    <div className="garage-area">
      <div className="plan-hero">
        <button className="plan-back" onClick={onBack}>‹ Garage</button>
        <div className="plan-hero-lbl">{model.label} · GOAL</div>
        <div className="plan-hero-row">
          <span className="plan-hero-hp">{toWhp(goalHp).toLocaleString()}</span>
          <span className="plan-hero-unit">whp · {endStage === "big_single" ? "big single" : endStage === "s3_hybrid" ? "big turbos" : "reliable daily"}</span>
          <button className="plan-change" aria-expanded={pickingGoal}
            onClick={()=>setPickingGoal(v=>!v)}>Change goal</button>
        </div>
        {pickingGoal && (
          <div className="plan-goals" role="group" aria-label="Choose a power goal">
            {GOAL_CHOICES.map(g => (
              <button key={g} className={`mfbtn${g===goalHp?" on":""}`} aria-pressed={g===goalHp}
                onClick={()=>{ onSetGoal(g); setPickingGoal(false); }}>
                {toWhp(g).toLocaleString()} whp
              </button>
            ))}
          </div>
        )}

      <ProgressionBar
        hp={toWhp(currentHp)} goalHp={toWhp(goalHp)} ceiling={whpCeiling(ceiling)} hideTopEnd
        ariaLabel={`Today ${toWhp(currentHp)} whp. Goal ${toWhp(goalHp)} whp.`}
      />

      {donor && (
        <div className="plan-donor">
          <span className="plan-donor-tag">PROVEN DONOR</span>
          <span className="plan-donor-txt">
            {donor.driver} · {donor.car} ran {donor.t60130}s on {donor.turbo} / {donor.fuel}
          </span>
        </div>
      )}
      </div>

      <div className="plan-body">
      <h2 className="section-title">
        <span>Path from the goal back</span>
        {orphanedCount > 0 && (
          <span className="plan-orph-total">
            ${orphanedTotal.toLocaleString()} orphaned
          </span>
        )}
      </h2>

      {rows.length === 0 && !showNext ? (
        <div style={{ color: "var(--text-3)", fontSize: 12, padding: "8px 0 12px" }}>
          Nothing in the build yet. Add parts and this map will show which of them
          survive to {toWhp(goalHp).toLocaleString()} whp.
        </div>
      ) : (
        <ul className="bmap bmap-plan">
          {rows.map(r => (
            <li key={r.slotId} className={`bmap-row ${r.orphaned ? "bmap-orph" : "bmap-inst"}`}>
              <button type="button" className="bmap-body" onClick={() => onOpenSlot(r.slotId)}>
                <span className={`bmap-marker bmap-marker-wide ${r.orphaned ? "bmap-marker-orph" : "bmap-marker-inst"}`}
                  aria-hidden="true">{r.orphaned ? "[✗] ORPH" : "[✓] KEEPS"}</span>
                <span className="bmap-text">
                  <span className="bmap-name">{r.name}</span>
                  <SubLine className="bmap-sub" preferOneLine
                    lines={buildMapSubLines(getSlotById(r.slotId), { kind: "plan", variantId: r.varId, tail: r.reason }, { getVariantById })} />
                </span>
                {/* Orphaned money reads red; kept money is just money. */}
                <span className={`bmap-price${r.orphaned ? " bmap-price-orph" : ""}`}>
                  ${r.price.toLocaleString()}
                </span>
                <span className="sr-only">
                  {r.orphaned
                    ? `orphaned at ${goalHp} horsepower, ${r.price} dollars`
                    : "kept at the goal"}
                </span>
              </button>
            </li>
          ))}

          {/* The third instance of the single next-up contract (#4f): same
              nextRec object as the Garage map, same product name and price. */}
          {showNext && (
            <li className="bmap-row bmap-next">
              <button type="button" className="bmap-body" onClick={() => onOpenSlot(nextRec.slot)}>
                <span className="bmap-marker bmap-marker-wide bmap-marker-next" aria-hidden="true">[→] NEXT</span>
                <span className="bmap-text">
                  <span className="bmap-name">{nextRec.variant?.label || nextRec.name}</span>
                  <SubLine className="bmap-sub" preferOneLine lines={buildMapSubLines(getSlotById(nextRec.slot),
                    { kind: "plan", variantId: nextRec.variant?.id, tail: "buy once, at the goal" }, { getVariantById })} />
                </span>
                {nextRec.variant?.price != null && (
                  <span className="bmap-price">${nextRec.variant.price.toLocaleString()}</span>
                )}
                <span className="sr-only">next up toward the goal</span>
              </button>
            </li>
          )}
        </ul>
      )}

      {orphanedCount > 0 && (
        <button className="act-cta" style={{ marginTop: 12 }} onClick={onSkipOrphans}>
          Lock this plan — skip the orphans
        </button>
      )}
      </div>
    </div>
  );
}

// ── HELPERS ──────────────────────────────────────────────────────────────────
function getInitials(name) {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

// ── EDITED RUNS ON PUBLIC PAGES (decision VE-4, pending Darrell) ───────────
// Visitors see "Edited {date}" plus the run's current status, never the
// history (B, Priya's recommendation). PUBLIC_EDIT_VISIBILITY in
// lib/runEdits.js switches it: "full_history" (A) also lists the edits,
// "none" hides the line.
function PublicEditNote({ run, ctx }) {
  const edited = editedLabel(run);
  if (!edited || PUBLIC_EDIT_VISIBILITY === "none") return null;
  const p = runProof(run, { unchecked: isUncheckedRun(run, ctx) });
  return (
    <div className="pub-edited">
      {edited} · <span aria-hidden="true"><GlyphText text={p.label} /></span>
      <span className="sr-only">{p.words}</span>
      {PUBLIC_EDIT_VISIBILITY === "full_history" && (run.edits || []).length > 0 && (
        <ul className="run-history">
          {historyLines(run.edits).map((line, i) => <li key={i}>{line}</li>)}
        </ul>
      )}
    </div>
  );
}

// ── PUBLIC PAGE SHEET ──────────────────────────────────────────────────────
// Bottom-sheet preview of a build's public profile page.
// Opened by the owner (Profile → "Preview public page →") or community browsers
// (Board → Builds → tap a card).
function PublicPageSheet({ profile, installedMap, bestRun60130, runs, onClose, board = [], onLinkCopied }) {
  const [pubTab, setPubTab] = useState("build");
  const dialogRef = useDialog(onClose);
  const uid = useId();
  const model = MODELS.find(m => m.id === (profile.car || PLATFORM.defaultModelId)) || MODELS.find(m=>m.id===PLATFORM.defaultModelId);
  const handle = profile.name
    ? `@${profile.name.toLowerCase().replace(/\s+/g, "_")}`
    : "@yourname";
  const installedSlots = Object.entries(installedMap || {})
    .filter(([, vid]) => !!vid)
    .map(([slotId, vid]) => {
      const slot = getSlotById(slotId);
      if (!slot) return null;
      const variant = getVariantById(slotId, vid);
      return { name: canonicalSlotName(slot), brand: variant?.brand || "" };
    })
    .filter(Boolean);
  const modCount = installedSlots.length;
  // BUG-033/038: the page's best is verified only: never a claim, never held.
  const pageCtx = { platform: PLATFORM, modelId: profile.car, installedMap, board };
  const best60130 = bestVerifiedRun(runs, pageCtx, { isProven: r => runProof(r, { unchecked: isUncheckedRun(r, pageCtx) }).proven });
  const bestTime  = best60130 ? `${best60130.time}s` : (bestRun60130 ? `${bestRun60130.time}s` : "—");
  const fuelGuess = (runs.find(r => r.fuel) || {}).fuel || "—";
  const slug = `theproof.build/${handle}/${model.label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="pub-overlay" onClick={onClose}>
      <div className="pub-sheet" role="dialog" aria-modal="true" aria-labelledby={`${uid}-title`}
        tabIndex={-1} ref={dialogRef} onClick={e => e.stopPropagation()}>
        <button className="pub-close" onClick={onClose} aria-label="Close build preview">
          <span aria-hidden="true">×</span>
        </button>
        <div className="pub-hero">
          <div className="pub-handle">{handle}</div>
          <div className="pub-hname" id={`${uid}-title`}>{profile.name || "Your Name"}</div>
          <div className="pub-hcar">
            {profile.year} {model.label}
            {profile.tuner ? ` · ${profile.tuner}` : ""}
            {profile.color ? ` · ${profile.color}` : ""}
          </div>
        </div>
        <div className="pub-stats-row">
          <div className="pub-stat-cell">
            <div className="pub-stat-val">{bestTime}</div>
            <div className="pub-stat-lbl">Best 60–130</div>
          </div>
          <div className="pub-stat-cell">
            <div className="pub-stat-val">{modCount || "—"}</div>
            <div className="pub-stat-lbl">Mods</div>
          </div>
          <div className="pub-stat-cell">
            <div className="pub-stat-val">{fuelGuess}</div>
            <div className="pub-stat-lbl">Fuel</div>
          </div>
        </div>
        <div className="pub-ptabs">
          <button className={`pub-ptab${pubTab==="build"?" on":""}`} aria-pressed={pubTab==="build"} onClick={()=>setPubTab("build")}>Build</button>
          <button className={`pub-ptab${pubTab==="runs"?" on":""}`} aria-pressed={pubTab==="runs"} onClick={()=>setPubTab("runs")}>Runs ({runs.length})</button>
        </div>
        <div className="pub-body">
          {pubTab === "build" && (installedSlots.length === 0
            ? <div className="pub-empty">No mods logged yet.</div>
            : installedSlots.map((s, i) => (
              <div key={i} className="pub-mod-row">
                <div className="pub-mod-dot"/>
                <div>
                  <div className="pub-mod-name">{s.name}</div>
                  {s.brand && <div className="pub-mod-brand">{s.brand}</div>}
                </div>
              </div>
            ))
          )}
          {pubTab === "runs" && (runs.length === 0
            ? <div className="pub-empty">No runs logged yet.</div>
            : runs.slice(0, 10).map((r, i) => (
              <div key={i} className="pub-mod-row">
                <div className="pub-mod-dot"/>
                <div>
                  <div className="pub-mod-name">
                    {r.time != null ? `${r.time}s` : r.et != null ? `${r.et}s ET` : "—"}
                    {" "}<span style={{fontSize:10,color:"var(--muted)",fontFamily:"var(--font-ui)",fontWeight:300}}>{r.type}</span>
                  </div>
                  <div className="pub-mod-brand">
                    {r.date}{r.fuel ? ` · ${r.fuel}` : ""}{r.da ? ` · DA: ${r.da}` : ""}
                  </div>
                  <PublicEditNote run={r} ctx={pageCtx} />
                </div>
              </div>
            ))
          )}
        </div>
        <div className="pub-footer">
          <div className="pub-flogo">PROOF<span style={{color:"var(--fill-neutral)"}}>.</span>BUILD</div>
          <button className="pub-fcta" onClick={()=>{ try{navigator.clipboard?.writeText(slug)?.then(() => onLinkCopied?.(), () => {});}catch{} }}>Copy link</button>
        </div>
      </div>
    </div>
  );
}

// ── LEADERBOARD CLASSES (04-screens.md #4e) ─────────────────────────────────
// A car lands in a class because of the turbo it actually runs, not a label
// somebody typed. "Full weight" is the whole field — the default view. The
// classes and the turbo-name classifier are the platform's
// (src/platforms/audi-40t/classes.js).
const LB_CLASSES = PLATFORM.boardClasses;
const lbClassOf  = PLATFORM.classifyRun;

// ── COMMUNITY BUILD CARD ────────────────────────────────────────────────────
function CommunityBuildCard({ build, onView, userCar, nextRec }) {
  const model = MODELS.find(m => m.id === build.car) || MODELS.find(m=>m.id===PLATFORM.defaultModelId);
  const slotNames = Object.entries(build.installed_map || {})
    .filter(([, vid]) => !!vid)
    .map(([sid]) => canonicalSlotName(getSlotById(sid)) || sid)
    .filter(Boolean);
  const likeYours = userCar && build.car === userCar;
  const proven = build.bestT60130 != null;

  // #4d: "that row is the reason to tap; it must out-read the hp/time figures."
  // Only true when this build actually runs the part we are recommending.
  const theirVarId = nextRec ? (build.installed_map || {})[nextRec.slot] : null;
  const theirPart  = theirVarId ? getVariantById(nextRec.slot, theirVarId) : null;
  const relevance  = theirPart
    ? `${theirPart.brand} ${theirPart.label}${proven ? ` → ran ${build.bestT60130} after` : ""}`
    : null;

  // The mod summary is the caps mono line #4d puts under the numbers.
  const summary = slotNames.slice(0, 3).map(n => n.toUpperCase()).join(" · ");

  return (
    <button type="button" className={`cmt-card${relevance ? " cmt-rel" : ""}`} onClick={onView}
      aria-label={`View ${build.name || "Anonymous"}'s build — ${build.year || ""} ${model.label}, ${build.modCount} mods${relevance ? `. Has your next part: ${relevance}` : ""}`}>
      <div className="cmt-top">
        <span className="cmt-name">
          {build.name || "Anonymous"}
          <span className="cmt-car">{build.year ? `${build.year} ` : ""}{model.label}{build.tuner ? ` · ${build.tuner}` : ""}</span>
        </span>
        {likeYours
          ? <span className="cmt-tag cmt-tag-rel">LIKE YOURS</span>
          : !proven && <span className="cmt-tag">IN PROGRESS</span>}
      </div>

      <div className="cmt-stats">
        <span className="cmt-stat cmt-stat-hp">
          {build.estHp != null ? toWhp(build.estHp).toLocaleString() : "—"}<span className="cmt-unit">whp</span>
        </span>
        <span className="cmt-stat">
          {proven ? <>{build.bestT60130}<span className="cmt-unit">s</span></> : "—"}
        </span>
        {proven && <span className="cmt-proven"><GlyphText text="✓ PROVEN" /></span>}
        <span className="cmt-mods">{build.modCount} mods</span>
      </div>

      {relevance && (
        <div className="cmt-next">
          <span className="cmt-next-tag">HAS YOUR NEXT PART</span>
          <span className="cmt-next-txt">{relevance}</span>
          <span className="cmt-next-arr" aria-hidden="true">▸</span>
        </div>
      )}
      {!relevance && summary && <div className="cmt-summary">{summary}</div>}
    </button>
  );
}

// ── APP ──────────────────────────────────────────────────────────────────
// ── ADMIN PANEL ─────────────────────────────────────────────────────────────
function AdminPanel({ adminPicks, onSetPick, onClose }) {
  const [searchQ, setSearchQ] = useState("");
  const [toast, setToast] = useState(false);
  const dialogRef = useDialog(onClose);
  const uid = useId();

  const filtered = searchQ
    ? SLOTS.filter(s =>
        s.name.toLowerCase().includes(searchQ.toLowerCase()) ||
        s.cat.toLowerCase().includes(searchQ.toLowerCase()))
    : SLOTS;

  async function handlePick(slotId, varId, currently) {
    await onSetPick(slotId, currently ? null : varId);
    setToast(true);
    setTimeout(() => setToast(false), 1400);
  }

  return (
    <div className="admin-overlay" role="dialog" aria-modal="true"
      aria-labelledby={`${uid}-title`} tabIndex={-1} ref={dialogRef}>
      <div className="admin-hdr">
        <div className="admin-title" id={`${uid}-title`}>Recommended <span>Picks</span></div>
        <button className="admin-close" onClick={onClose} aria-label="Close admin panel">
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <input className="admin-search" id={`${uid}-search`} aria-label="Search slots or categories"
        placeholder="Search slots or categories…"
        value={searchQ} onChange={e=>setSearchQ(e.target.value)} />
      <div className="admin-body">
        {filtered.map(slot => (
          <div key={slot.id} className="admin-slot">
            <div className="admin-slot-hdr">
              <span className="admin-slot-name">{canonicalSlotName(slot)}</span>
              <span className="admin-slot-cat">{slot.cat}</span>
            </div>
            {(slot.variants||[]).map(v => {
              const on = adminPicks[slot.id] === v.id;
              return (
                <button type="button" key={v.id} className={`admin-var${on?" on":""}`}
                  aria-pressed={on}
                  aria-label={`${on ? "Remove" : "Set"} ${v.brand} ${v.label} as the recommended pick for ${canonicalSlotName(slot)}`}
                  onClick={()=>handlePick(slot.id, v.id, on)}>
                  <div className="admin-var-info">
                    <div className="admin-var-brand">{v.brand}</div>
                    <span className="admin-var-label">{v.label}</span>
                    <span className="admin-var-price">${v.price?.toLocaleString()}</span>
                  </div>
                  <div className="admin-check" aria-hidden="true">{on ? "★" : "○"}</div>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <div className={`admin-toast${toast?" show":""}`}>Saved ✓</div>
    </div>
  );
}

export default function TheProof() {
  // Stable id prefix for label/control association across the run-log and
  // profile forms (both live in this component).
  const formUid = useId();
  // Parts is stage-first now (#8a). The category strip survives as a filter
  // over the ladder, so "all" is a real value and the default.
  const [partsCat, setPartsCat]     = useState("all");
  const [partsSort, setPartsSort]   = useState("gain");   // see SORT_KEYS
  // Stage groups are EXPANDED by default; this holds only what the user has
  // deliberately collapsed.
  const [collapsedStages, setCollapsedStages] = useState(() => new Set());
  const [sortAnnounce, setSortAnnounce] = useState("");
  const [openSlot, setOpenSlot]     = useState(null);
  const [activeTab, setActiveTab]   = useState("garage");
  const [installedMap, setInstalledMap] = useState({});
  const [wishlistMap,  setWishlistMap]  = useState({});
  const [buildMode, setBuildMode]   = useState("installed");
  const [profile, setProfile]       = useState({
    name: "", car: PLATFORM.defaultModelId, year: "2016", color: "", nickname: "", tuner: "", note: "", public: false
  });
  const [profileSaved, setProfileSaved] = useState(false);
  // #7f visibility switch. Off means the user's own row is withheld from the
  // board — a real setting, not decoration. Local, like powerGoal: no schema
  // change (11 §6 keeps the Supabase read/write shapes untouched).
  const [rankMyRuns, setRankMyRunsState] = useState(() => {
    try { return localStorage.getItem("proof-rank-runs") !== "off"; } catch { return true; }
  });
  function setRankMyRuns(next) {
    setRankMyRunsState(prev => {
      const val = typeof next === "function" ? next(prev) : next;
      try { localStorage.setItem("proof-rank-runs", val ? "on" : "off"); } catch { /* private mode */ }
      track("rank_runs_toggled", { on: val });
      return val;
    });
  }
  const [authEmail, setAuthEmail] = useState("");
  const [authSent, setAuthSent] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [runs, setRuns]             = useState([]);
  const [runForm, setRunForm]       = useState({
    date: localDateISO(),
    type:"60-130", time:"", mph:"", et8th:"", et:"", trap:"",
    da:"", surface:"Street", fuel:"", tires:"", note:"", videoUrl:"", splits:{}, tuneType:"",
    // The datalog the "attach datalog" button has always promised, plus the
    // condition #6f captures alongside DA.
    datalog: null, airTemp: "",
  });
  // The date the blank form was given (BUG-097 c). Set with the form.
  const runFormBlankDateRef = useRef(runForm.date);
  const [datalogError, setDatalogError] = useState("");
  const [runFormOpen, setRunFormOpen] = useState(false);
  // Verified-edits S1: the run the form is editing (null = logging a new one),
  // an edit-save failure (role="alert"), and the polite announcement after a
  // save. dbHistory caches run_edits rows by run id once the SQL is live and
  // the owner can read them (Phase B); until then History uses the note marker.
  const [editingRunId, setEditingRunId] = useState(null);
  const [pendingEditRun, setPendingEditRun] = useState(null);   // BUG-084 c
  const [editError, setEditError]       = useState("");
  const [editAnnounce, setEditAnnounce] = useState("");
  // BUG-097 d: a failed edit save while the user is on another tab. The
  // Times alert isn't mounted there, so this one (in <main>) says it.
  const [editErrorAway, setEditErrorAway] = useState(null);   // { text, runId } | null
  const [dbHistory, setDbHistory]       = useState({});
  const runFormTitleRef = useRef(null);
  const runFormSaveRef = useRef(null);
  // BUG-084 b: a failed edit save reopens the form only if nothing else is
  // using it by then (read from an async callback, so a ref, not state).
  const runFormOpenRef = useRef(false);
  useEffect(() => { runFormOpenRef.current = runFormOpen; }, [runFormOpen]);
  const activeTabRef = useRef(activeTab);
  useEffect(() => { activeTabRef.current = activeTab; }, [activeTab]);
  const [selectedRunId, setSelectedRunId] = useState(null);
  const [runSortKey,    setRunSortKey]    = useState("date");
  const [liveLeaderboard, setLiveLeaderboard] = useState(LEADERBOARD);
  const [draggyImage, setDraggyImage] = useState(null);   // base64 data URL
  // What the last successful Draggy OCR read ({ time, mph }), so run_logged can
  // say the run came from OCR and whether it was edited before saving.
  const ocrReadRef = useRef(null);
  const [draggyParsing, setDraggyParsing] = useState(false);
  const [draggyError, setDraggyError] = useState("");
  // Times is one competitive surface with three segments (#7d).
  const [timesView, setTimesView]       = useState("runs");   // "runs" | "trap" | "board"
  const [adminPicks, setAdminPicks]     = useState({});
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const isAdminMode = typeof window !== "undefined" && window.location.search.includes("admin");
  // #7e: the default is the whole 4.0T population, never the user's own model.
  const [buildSort, setBuildSort]       = useState("all4");   // "all4" | "like" | "fast" | "mods"
  const [lbClass, setLbClass]           = useState("all");    // see LB_CLASSES
  const [lbExpanded, setLbExpanded]     = useState(false);    // BUG-027: ranked #4–#N shown
  const [communityBuilds, setCommunityBuilds]   = useState([]);
  const [communityLoading, setCommunityLoading] = useState(false);
  const [viewedBuild, setViewedBuild]   = useState(null);  // {profile, installedMap} for community sheet
  const [showPublicPage, setShowPublicPage]     = useState(false); // own public page preview
  // True while any modal sheet is up — drives `inert` on the three app-shell
  // siblings so background controls can't be tabbed into or reached by AT.
  // What vehicle setup would save if the user left right now, and whether
  // anything is actually unsaved. Held here so the unsaved-changes dialog can
  // offer "Save and leave" without reaching into the child's state.
  const [setupDraft, setSetupDraft] = useState({ dirty: false, payload: null });
  const [pendingLeave, setPendingLeave] = useState(null);

  const dialogOpen = showPublicPage || !!viewedBuild || showAdminPanel || !!openSlot || !!pendingLeave || !!pendingEditRun;
  // Custom-tune add-on features (provider + selected feature ids). Persisted to
  // localStorage — no DB migration, doesn't touch existing run/profile data.
  // Lazy initializer (runs once) so we don't add a set-state-in-effect.
  const [customFeatures, setCustomFeaturesState] = useState(() => {
    try {
      const raw = localStorage.getItem("proof-custom-features");
      if (raw) return JSON.parse(raw);
    } catch { /* ignore malformed / unavailable storage */ }
    return { provider: SCORPION.name, selected: {} };
  });
  function setCustomFeatures(next) {
    setCustomFeaturesState(prev => {
      const val = typeof next === "function" ? next(prev) : next;
      try { localStorage.setItem("proof-custom-features", JSON.stringify(val)); } catch { /* ignore */ }
      return val;
    });
  }
  // Activation-nudge dismissal, persisted (lazy init, no effect). It's auto-cleared
  // when the user installs a part (see pick / installFromWishlist), so it can reappear
  // if they ever return to an empty build — tasteful, not a permanent one-time dismissal.
  const [activationDismissed, setActivationDismissed] = useState(() => {
    try { return localStorage.getItem("proof-activation-nudge") === "dismissed"; }
    catch { return false; }
  });
  function dismissActivation() {
    setActivationDismissed(true);
    try { localStorage.setItem("proof-activation-nudge", "dismissed"); } catch { /* ignore */ }
    track("activation_nudge_dismissed");
  }
  function clearActivationDismissal() {
    setActivationDismissed(false);
    try { localStorage.removeItem("proof-activation-nudge"); } catch { /* ignore */ }
  }
  // Part "likes" (thumbs up), keyed by variant id.
  //   likedParts — THIS user's like state. Seeded from localStorage so the UI is
  //                correct on first paint, then reconciled against the DB.
  //   likeCounts — the COMMUNITY aggregate per variant, tallied from `part_likes`
  //                (variant_id, user_id, unique(variant_id,user_id); public read,
  //                anon insert/delete). Updated optimistically on toggle.
  // Degrades gracefully: if part_likes is unreachable we keep showing the user's own
  // like state from localStorage, hide the aggregate, and never throw.
  const [likedParts, setLikedPartsState] = useState(() => {
    try {
      const raw = localStorage.getItem("proof-liked-parts");
      if (raw) return JSON.parse(raw);
    } catch { /* ignore malformed / unavailable storage */ }
    return {};
  });
  const [likeCounts, setLikeCounts] = useState({});
  // Announced through the polite live region when a like count moves.
  const [likeAnnounce, setLikeAnnounce] = useState("");
  const [likesLive, setLikesLive]   = useState(false);

  function persistMyLikes(next) {
    try { localStorage.setItem("proof-liked-parts", JSON.stringify(next)); } catch { /* ignore */ }
  }

  // Pull every like row and tally client-side — one round trip gives both the
  // aggregate per variant AND this user's own likes. The catalog is a few hundred
  // variants; if this table ever gets large, switch to a per-visible-variant
  // count query (.select("variant_id", { count:"exact", head:true })).
  async function loadLikes() {
    try {
      const { data, error } = await sb.from("part_likes").select("variant_id,user_id");
      if (error) throw error;
      const uid = getUserId();
      const counts = {}, mine = {};
      (data || []).forEach(r => {
        counts[r.variant_id] = (counts[r.variant_id] || 0) + 1;
        if (r.user_id === uid) mine[r.variant_id] = true;
      });
      // Carry up any likes made before this table was wired in (localStorage-only),
      // so nobody loses their existing likes on the transition.
      let local = {};
      try { local = JSON.parse(localStorage.getItem("proof-liked-parts") || "{}") || {}; } catch { /* ignore */ }
      const orphans = Object.keys(local).filter(id => local[id] && !mine[id]);
      if (orphans.length) {
        const { error: mErr } = await sb.from("part_likes")
          .upsert(orphans.map(id => ({ variant_id:id, user_id:uid })),
                  { onConflict:"variant_id,user_id", ignoreDuplicates:true });
        if (!mErr) orphans.forEach(id => { mine[id] = true; counts[id] = (counts[id] || 0) + 1; });
      }
      setLikeCounts(counts);
      setLikedPartsState(mine);
      persistMyLikes(mine);
      setLikesLive(true);
    } catch (e) {
      // Table unreachable / RLS change / offline — show the user's own likes only.
      console.warn("part_likes load failed — showing local like state only:", e);
      setLikesLive(false);
    }
  }

  function toggleLike(variantId) {
    const uid      = getUserId();
    const wasLiked = !!likedParts[variantId];
    const delta    = wasLiked ? -1 : 1;

    // Optimistic: own state + aggregate move immediately.
    setLikedPartsState(prev => {
      const next = { ...prev };
      if (wasLiked) delete next[variantId]; else next[variantId] = true;
      persistMyLikes(next);
      return next;
    });
    setLikeCounts(prev => {
      const next = { ...prev, [variantId]: Math.max(0, (prev[variantId] || 0) + delta) };
      // Like-count changes announce the same way the hp estimate does.
      const slotId = SLOTS.find(s => s.variants.some(x => x.id === variantId))?.id;
      const v = slotId ? getVariantById(slotId, variantId) : null;
      const name = v ? `${v.brand} ${v.label}` : "part";
      setLikeAnnounce(`${wasLiked ? "Removed like from" : "Liked"} ${name}. ${next[variantId]} like${next[variantId]===1?"":"s"}.`);
      return next;
    });
    track("part_like_toggled", { variant: variantId, liked: !wasLiked });

    (async () => {
      try {
        const { error } = wasLiked
          ? await sb.from("part_likes").delete().eq("variant_id", variantId).eq("user_id", uid)
          : await sb.from("part_likes").insert({ variant_id: variantId, user_id: uid });
        if (error) throw error;
        setLikesLive(true);
      } catch (e) {
        // Roll the aggregate back — the user's own like stays (localStorage).
        console.warn("part_likes write failed — like kept locally only:", e);
        setLikeCounts(prev => ({ ...prev, [variantId]: Math.max(0, (prev[variantId] || 0) - delta) }));
        setLikesLive(false);
      }
    })();
  }
  // Optional user-set power goal (crank HP) feeding the recommendation engine.
  // See readPowerGoal() — hook only for now; the engine infers from the wishlist.
  const [powerGoal, setPowerGoalState] = useState(readPowerGoal);
  function setPowerGoal(n) {
    setPowerGoalState(n);
    try { localStorage.setItem("proof-power-goal", String(n)); } catch { /* private mode */ }
    track("power_goal_set", { goal: n });
  }
  // Garage tab sub-view: the end-state planner lives here rather than claiming a
  // sixth tab slot, which would break the five-item tab bar in 03-components.md.
  const [garageView, setGarageView] = useState("garage");
  const [runsLoading, setRunsLoading] = useState(true);
  const [saveFeedback, setSaveFeedback] = useState(""); // "Saved!" toast

  useEffect(() => {
    const el = document.createElement("style");
    el.textContent = CSS;
    document.head.appendChild(el);
    // Identify user in PostHog so sessions are tied to the same person
    safeCall(posthog, PH_KEY, ph => {
      ph.identify(getUserId());
      if (FIRST_TOUCH) ph.setPersonProperties({}, FIRST_TOUCH);   // $set_once
    });
    track("app_loaded");
    return () => document.head.removeChild(el);
  }, []);

  // ── LOAD RUNS (also callable for manual refresh) ─────────────────
  async function loadRuns() {
    const uid = getUserId();
    setRunsLoading(true);
    try {
      // Fetch without .order() — order() on non-existent column silently returns null data
      const { data: runRows, error: runErr } = await sb.from("runs").select("*").eq("user_id", uid);
      if (runErr) { console.warn("Runs fetch error:", runErr); }
      const mapped = (runRows || []).map(r => {
        const { note, splits, tuneType, datalog, edit } = unpackNote(r.note || "");
        // Handle both possible column names: time_val (new) and time (original schema)
        const timeVal = r.time_val != null ? r.time_val : (r.time != null ? r.time : null);
        return { id:r.id, date:r.date, type:r.run_type, time:timeVal, mph:r.mph,
          et8th:r.et8th, et:r.et, trap:r.trap, da:r.da, surface:r.surface,
          fuel:r.fuel, tires:r.tires, note, splits, tuneType, datalog, videoUrl:r.video_url,
          ...editStateFromRow(r, edit, { sqlLive: VERIFIED_EDITS_SQL }) };
      });
      // Sort client-side: most recent date first
      mapped.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      // Merge: preserve local time values if DB has null (schema mismatch protection)
      // Also keep any temp runs (optimistic saves in flight) not yet in DB
      setRuns(prev => {
        const tempRuns = prev.filter(p => String(p.id).startsWith("temp_"));
        const merged = mapped.map(dbRun => {
          const local = prev.find(p => p.id === dbRun.id);
          if (local && dbRun.time == null && local.time != null) {
            return { ...dbRun, time: local.time }; // keep local time if DB lost it
          }
          return dbRun;
        });
        return [...tempRuns, ...merged].sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      });
    } catch(e) { console.warn("Runs load error:", e); }
    finally { setRunsLoading(false); }
  }

  async function loadAdminPicks() {
    const { data } = await sb.from("admin_picks").select("slot_id,variant_id");
    if (data?.length) setAdminPicks(Object.fromEntries(data.map(r=>[r.slot_id,r.variant_id])));
  }

  async function saveAdminPick(slotId, variantId) {
    if (variantId) {
      await sb.from("admin_picks").upsert({ slot_id:slotId, variant_id:variantId, updated_at:new Date().toISOString() }, { onConflict:"slot_id" });
      setAdminPicks(p=>({...p,[slotId]:variantId}));
    } else {
      await sb.from("admin_picks").delete().eq("slot_id",slotId);
      setAdminPicks(p=>{ const n={...p}; delete n[slotId]; return n; });
    }
  }

  async function loadCommunityBuilds() {
    if (communityLoading) return;
    setCommunityLoading(true);
    try {
      // profiles + builds are USING(true) RLS — all rows readable. runs adds each
      // owner's performance (best 60-130 + best trap); degrades gracefully to none
      // if the runs table isn't readable to this client.
      const [{ data: profs }, { data: blds }, { data: runRows }, { data: editRows }] = await Promise.all([
        sb.from("profiles").select("user_id,name,car,year,color,tuner,note,public").not("name","is",null).neq("name","").eq("public",true),
        sb.from("builds").select("user_id,installed_map,updated_at"),
        sb.from("runs").select("id,user_id,run_type,time_val,time,et,trap,mph,fuel,da,date"),
        // Verified-edits S1: which runs were edited, from the trigger's own
        // columns (never the owner-written note). BUG-083: before the SQL
        // runs these columns don't exist, so don't ask (no failed request).
        VERIFIED_EDITS_SQL
          ? sb.from("runs").select("id,edited_at,edited_after_ocr").not("edited_at", "is", null)
              .then(res => res, () => ({ data: null }))
          : Promise.resolve({ data: null }),
      ]);
      const editById = Object.fromEntries((editRows || []).map(e => [e.id, e]));
      const buildMap = Object.fromEntries((blds || []).map(b => [b.user_id, b]));
      // group each user's runs, mapped to the app's run shape (same as loadRuns)
      const runsByUser = {};
      (runRows || []).forEach(r => {
        const t = r.time_val != null ? r.time_val : (r.time != null ? r.time : null);
        const mapped = { type: r.run_type, time: t, et: r.et, trap: r.trap, mph: r.mph, fuel: r.fuel, da: r.da, date: r.date,
          ...editStateFromRow(editById[r.id], null, { sqlLive: VERIFIED_EDITS_SQL }) };
        (runsByUser[r.user_id] || (runsByUser[r.user_id] = [])).push(mapped);
      });
      const joined = (profs || [])
        .map(p => {
          const b = buildMap[p.user_id] || {};
          const installed = normaliseBuildMap(b.installed_map || {});   // R-MR1
          const modCount = Object.keys(installed).filter(k => installed[k]).length;
          const userRuns = (runsByUser[p.user_id] || []).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
          // #4d leads each card with an hp figure. Computed with the same
          // estimator the Garage uses, so a build never shows one number here
          // and another on its own page.
          const car = MODELS.find(m => m.id === p.car) || MODELS.find(m => m.id === PLATFORM.defaultModelId);
          // BUG-033: only a 60-130 something can check counts as their best.
          // BUG-038: a build's best (and its ✓ PROVEN) is verified only.
          const buildCtx = { platform: PLATFORM, modelId: car.id, installedMap: installed, board: LEADERBOARD };
          const best60 = bestVerifiedRun(userRuns, buildCtx, { isProven: r => runProof(r, { unchecked: isUncheckedRun(r, buildCtx) }).proven });
          // A trap counts as a best only on a 60-130 run something checked.
          const bestTrapRun = userRuns
            .filter(r => r.trap != null && !isUncheckedRun(r, { platform: PLATFORM, modelId: car.id, installedMap: installed, board: LEADERBOARD }))
            .sort((a, b) => b.trap - a.trap)[0];
          const carBase = usesBlockBase(installed, p.car) ? NORMALIZED_BASE : car.hp;
          return {
            ...p, installed_map: installed, modCount, runs: userRuns,
            estHp: modCount ? Math.max(car.hp, carBase + calcTotals(installed, p.car).hp) : car.hp,
            bestT60130: best60?.time ?? null,
            bestTrap: bestTrapRun?.trap ?? null,
          };
        })
        .filter(p => p.name && p.modCount > 0)
        .sort((a, b) => b.modCount - a.modCount);
      setCommunityBuilds(joined);
    } catch(e) { console.warn("Community builds load error:", e); }
    finally { setCommunityLoading(false); }
  }

  useEffect(() => {
    async function load() {
      const uid = getUserId();
      try {
        // Profile
        const { data: prof } = await sb.from("profiles").select("*").eq("user_id", uid).single();
        if (prof) setProfile({ name:prof.name||"", car:prof.car||PLATFORM.defaultModelId, year:prof.year||"2016",
          color:prof.color||"", nickname:prof.nickname||"", tuner:prof.tuner||"", note:prof.note||"" });

        // Build (installed + wishlist)
        const { data: build } = await sb.from("builds").select("*").eq("user_id", uid).single();
        // R-MR1: saved pairs that moved slot are read where they live now.
        if (build?.installed_map) setInstalledMap(normaliseBuildMap(build.installed_map));
        if (build?.wishlist_map)  setWishlistMap(normaliseBuildMap(build.wishlist_map));

        // Community leaderboard (falls back to hardcoded LEADERBOARD if empty).
        // `board` is the sheet tab the row came from (P0-06). A table that
        // predates the column reads it as null rather than dropping it.
        const { data: lb } = await sb.from(PLATFORM.board.table).select("*").order("rank");
        if (lb?.length) setLiveLeaderboard(lb.map(r => ({
          rank:r.rank, driver:r.driver, car:r.car, tuner:r.tuner,
          t60130:r.t60130, et:r.et, mph:r.mph, turbo:r.turbo, fuel:r.fuel,
          trans:r.trans, manifolds:r.manifolds, supFuel:r.sup_fuel,
          ic:r.ic, dp:r.dp, da:r.da, board:r.board ?? null,
        })));
      } catch(e) { console.warn("Supabase load error:", e); }
    }
    load();
    loadRuns();         // separate so it can be called independently
    loadAdminPicks();   // load curator picks for Recommended badge
    loadLikes();        // community like counts + this user's own likes
  }, []);

  const currentModel = MODELS.find(m => m.id === profile.car) || MODELS.find(m=>m.id===PLATFORM.defaultModelId);
  const modelId = currentModel.id;

  // Stats for installed
  // The active map being edited depends on buildMode
  const selectedMap = buildMode === "installed" ? installedMap : wishlistMap;
  async function saveBuild(installed, wishlist) {
    const uid = getUserId();
    await sb.from("builds").upsert(
      { user_id:uid, installed_map:installed, wishlist_map:wishlist, updated_at:new Date().toISOString() },
      { onConflict:"user_id" }
    );
  }

  function setSelectedMap(fn) {
    if (buildMode === "installed") {
      setInstalledMap(prev => {
        const next = typeof fn === "function" ? fn(prev) : fn;
        saveBuild(next, wishlistMap);
        return next;
      });
    } else {
      setWishlistMap(prev => {
        const next = typeof fn === "function" ? fn(prev) : fn;
        saveBuild(installedMap, next);
        return next;
      });
    }
  }

  const installedTotals = calcTotals(installedMap, modelId);
  const wishlistTotals  = calcTotals(wishlistMap,  modelId);

  // Normalize base HP for non-RS 4.0T when aftermarket tuning mods are present
  // (S6/S7/A8/S8 are the same block — stock differences are OEM turbo/tune only)
  // Only a tune or turbo with a stated gain moves the base (R6a, usesBlockBase).
  const baseHp        = usesBlockBase(installedMap, modelId) ? NORMALIZED_BASE : currentModel.hp;
  const baseHpCombined= usesBlockBase({ ...installedMap, ...wishlistMap }, modelId) ? NORMALIZED_BASE : currentModel.hp;

  // Floored at the model's own stock (spec §1): normalising an S8 to the 450
  // block baseline must never show it slower than it left the factory.
  const totalHp = Math.max(currentModel.hp, baseHp + installedTotals.hp);
  // Headline gain = shown total − shown stock, not toWhp(sum of parts): for a
  // normalised S8 those differ, and the Garage showed "+70" on a car whose
  // total had moved by 10.
  const shownGainWhp = toWhp(totalHp) - toWhp(currentModel.hp);
  // Where the build lands once the wishlist is fitted, and the safe ceiling that
  // the turbo it is running (or planning) actually allows. Both feed the single
  // ProgressionBar used on Garage, Parts, Activation and the Planner.
  const projectedHp  = Math.max(currentModel.hp, baseHpCombined + installedTotals.hp + wishlistTotals.hp);
  const buildCeiling = ceilingForBuild({ ...installedMap, ...wishlistMap });

  // ── LIKELY TIMES (P1-10) ────────────────────────────────────────────────
  // One projection, from lib/timeModel.js, read by the Garage, Profile, the
  // part card, the live region AND the plausibility check. The offset is the
  // same board offsets the held check uses, computed once here, so a projected
  // (time, trap) pair can never be held by the band that judges the board.
  // D-3: offsets are per drivetrain on a mixed board (pooled below 4 trap
  // rows, and always pooled on a single-drivetrain board like the 4.0T). A
  // projection uses this car's drivetrain; a RUN is judged with the drivetrain
  // in its own car_snapshot (offsetForRun), never the car as saved today.
  const lbOffsets = boardOffsetsFor(PLATFORM, liveLeaderboard);
  const offsetForRun = run => offsetFor(lbOffsets, runDrivetrain(PLATFORM, run));
  const myBandOffset = offsetFor(lbOffsets, drivetrainOfModel(PLATFORM, modelId));
  const likely = likelyTimes({ modelId, crankTotal: totalHp, offset: myBandOffset, board: liveLeaderboard });
  const likelyRange = rangeText(likely);
  // What one part takes off this build (lib/timeModel.js partGain: the build
  // with that slot empty vs with this part; never negative, ruling R4).
  const cardBaseMap = buildMode === "installed" ? installedMap : { ...installedMap, ...wishlistMap };
  // When the slot already holds ANOTHER variant, the card says what the swap
  // does instead (swapGain, ruling R10), labelled against the fitted part.
  const likelyGainFor = (slotId, variantId) => {
    const args = { modelId, map: cardBaseMap, slotId, variantId, offset: myBandOffset, board: liveLeaderboard };
    const swap = swapGain(args);
    if (swap) {
      const v = getVariantById(slotId, swap.fitted);
      // "XRC5764S — formerly XR6564S (Big Frame)" → "XRC5764S"
      const name = v ? v.label.split(" — ")[0].split(" (")[0] : "current part";
      return { ...swap, swap: true, fittedName: name };
    }
    return partGain(args);
  };

  // ── SINGLE SOURCE OF TRUTH FOR "NEXT STEP" ──────────────────────────────
  // Computed once here and handed to BOTH the recommendation card and the build
  // map. Neither recomputes it, so the screen cannot show two different answers.
  //
  // recommendNext answers "which SLOT next"; the product inside it is then
  // resolved through recommendProduct — the same call the staged list and the
  // slot sheet make — so the Garage, Parts and the planner name one product
  // per slot instead of three (08 §6, naming incoherence).
  const recs = recommendNext(installedMap, 3).map(r => {
    const rp = recommendProduct(r.slot,
      { installed: installedMap, wishlist: wishlistMap },
      { modelId: profile.car, goalHp: powerGoal });
    return rp?.recommended?.variant ? { ...r, variant: rp.recommended.variant } : r;
  });
  const nextRec = recs[0] || null;

  // BUG-033: the same car, build and board the held check uses.
  const myCheckCtx = { platform: PLATFORM, modelId, installedMap, board: liveLeaderboard, offsets: lbOffsets };
  const myProof = run => runProof(run, { unchecked: isUncheckedRun(run, myCheckCtx) });
  // Leaderboard placement is gated on evidence: only datalog/slip-backed runs
  // can place, and the number of runs that could NOT place is counted so the
  // consequence can be stated rather than the runs quietly disappearing.
  const myBoardRuns = (() => {
    // "Rank my proven runs" off means the row is withheld from the board; the
    // runs themselves are untouched and still show on Times.
    const sixty = rankMyRuns ? runs.filter(r => r.type === "60-130" && r.time != null) : [];
    const proven = sixty.filter(r => myProof(r).proven)
      .sort((a, b) => parseFloat(a.time) - parseFloat(b.time))[0] || null;
    return { proven, claimCount: sixty.filter(r => !myProof(r).proven).length };
  })();
  // ── PLAUSIBILITY, THIS BUILD (09) ───────────────────────────────────────
  // A logged run is judged against its own trap speed where it has one, and
  // against this build's estimated output where it does not — the same 9.59s
  // figure the Garage already shows for 465 hp. Outside the band it is HELD:
  // surfaced and explained, never silently ranked and never silently dropped.
  function judgeMyRun(run) {
    if (!run || run.time == null) return { checked: false, held: false };
    return judgeTime({
      t60130: run.time,
      mph: run.type === "60-130" ? (run.trap ?? null) : null,
      modelTime: likely?.p50 ?? null,
      offset: offsetForRun(run),
      timeForTrap,
    });
  }
  const myRunVerdict = judgeMyRun(myBoardRuns.proven);

  const numInst = Object.keys(installedMap).length;
  const numWish = Object.keys(wishlistMap).length;

  const catCounts = {};
  CATEGORIES.forEach(c => {
    catCounts[c] = SLOTS.filter(s => s.cat===c && (installedMap[s.id] || wishlistMap[s.id])).length;
  });

  function pick(slotId, varId) {
    setSelectedMap(prev => {
      if (prev[slotId] === varId) { const n={...prev}; delete n[slotId]; return n; }
      return { ...prev, [slotId]: varId };
    });
    if (buildMode === "installed" && selectedMap[slotId] !== varId) clearActivationDismissal();
  }
  // #5b: the row opens a sheet rather than expanding in place.
  function openSheet(id) { setOpenSlot(id); track("part_sheet_opened", { slot: id }); }
  // public_profile_viewed (P1-02) is fired by the action that opens a public
  // page, never by a mount effect (StrictMode runs those twice). Today the
  // public page is this sheet: your own preview, or a community build from
  // Builds. The /@handle visitor route (P0-02) fires it from its Found state.
  // referrer_domain is the page referrer's domain only, never a path.
  const pageReferrer = () => referrerDomain(document.referrer, window.location.hostname);
  function openOwnPublicPage(from) {
    setShowPublicPage(true);
    track("public_profile_viewed", { is_owner: true, surface: "own_preview", from,
      state: "found", referrer_domain: pageReferrer(), platform: PLATFORM.id });
  }
  function openCommunityBuild(b) {
    setViewedBuild(b);
    const mine = !!b?.user_id && (b.user_id === authUser?.id || b.user_id === getUserId());
    track("public_profile_viewed", { is_owner: mine, surface: "builds",
      state: "found", referrer_domain: pageReferrer(), platform: PLATFORM.id });
  }
  function closeSheet()  { setOpenSlot(null); }
  // Vehicle setup is a Garage sub-view reached from the visible "Edit car"
  // chips, so it is declared before the screens that reference it.
  function openSetup() { setActiveTab("setup"); track("tab_viewed", { tab: "setup" }); }

  // The wordmark goes home. It routes through the same unsaved-changes guard
  // as everything else, so tapping it mid-edit asks rather than discarding.
  function goHome() {
    leaveSetup(() => {
      setActiveTab("garage");
      setGarageView("garage");
      track("logo_home");
    });
  }

  // ── LEAVING VEHICLE SETUP MID-EDIT (#6g) ────────────────────────────────
  // Every route out of setup goes through here, so there is no path that can
  // silently drop an edit — the tab bar included.
  function leaveSetup(go) {
    if (activeTab === "setup" && setupDraft.dirty) { setPendingLeave(() => go); return; }
    go();
  }
  // Jump straight into the build flow at a specific slot (used by "What's Next").
  function goToSlot(slotId) {
    const slot = getSlotById(slotId);
    if (!slot) return;
    setBuildMode("installed");
    // The ladder is stage-first now, so land on the full list rather than
    // filtering to the slot's category — otherwise the [→] row arrives with
    // its own stage group hidden behind a filter the user never set.
    setPartsCat("all");
    setActiveTab("parts");
    setOpenSlot(slotId);
    track("reco_slot_clicked", { slot: slotId });
  }

  useEffect(() => {
    const { data: { subscription } } = sb.auth.onAuthStateChange(async (event, session) => {
      // signed_in fires once per real sign-in. Supabase also sends SIGNED_IN on
      // tab focus and in every other open tab, and INITIAL_SESSION on each
      // reload, so a sign-in is keyed on the session's last_sign_in_at: the
      // first event to see a new one counts, on SIGNED_IN, or on the session a
      // magic link lands with. INITIAL_SESSION otherwise only records the key.
      if (session?.user) {
        const key = `${session.user.id}:${session.user.last_sign_in_at || ""}`;
        let seen = null;
        try { seen = localStorage.getItem("proof-signin-seen"); } catch { /* private mode */ }
        if (key !== seen) {
          try { localStorage.setItem("proof-signin-seen", key); } catch { /* private mode */ }
          if (event === "SIGNED_IN" || (event === "INITIAL_SESSION" && AUTH_REDIRECT_AT_LOAD)) {
            track("signed_in", { method: "magic_link", platform: PLATFORM.id });
          }
        }
      }
      if (session?.user) {
        setAuthUser(session.user);
        const { data } = await sb.from("profiles").select("*").eq("user_id", session.user.id).single();
        if (data) setProfile(p => ({...p, name:data.name||"", car:data.car||p.car, year:data.year||p.year, color:data.color||"", nickname:data.nickname||"", tuner:data.tuner||"", note:data.note||"", public:data.public||false}));
      } else { setAuthUser(null); }
    });
    return () => subscription.unsubscribe();
  }, []);

  async function sendMagicLink() {
    if (!authEmail) return;
    setAuthLoading(true);
    const { error } = await sb.auth.signInWithOtp({ email: authEmail, options: { emailRedirectTo: window.location.origin } });
    setAuthLoading(false);
    if (!error) {
      setAuthSent(true);
      // Never the address: only where the ask came from and whether there's data to keep.
      track("sign_in_requested", { from: "profile", has_runs: runs.length > 0 });
    }
  }

  async function saveProfile(updates) {
    const next = {...profile, ...updates};
    setProfile(next);
    const uid = authUser?.id || getUserId();
    await sb.from("profiles").upsert({
      user_id:uid, name:next.name, car:next.car, year:next.year,
      color:next.color, nickname:next.nickname, tuner:next.tuner, note:next.note,
      public:next.public||false, email:authUser?.email||"",
      updated_at:new Date().toISOString()
    }, { onConflict:"user_id" });
    setProfileSaved(true);
    setTimeout(() => setProfileSaved(false), 2000);
  }

  // Pack splits into DB note field and unpack on load
  // Extra fields (splits, tuneType) are packed into the note text column since the
  // DB schema is fixed. Each marker lives on its own line so parsing one can't corrupt
  // another (splits JSON is single-line via JSON.stringify).
  function packNote(note, splits, tuneType, datalog, edit = null) {
    const parts = [];
    if (note) parts.push(escapeUserNote(note));   // typed text is never a marker (BUG-079)
    if (tuneType) parts.push('__tune__:' + tuneType);
    if (splits && Object.keys(splits).length) parts.push('__splits__:' + stringifyMarkerJson(splits));
    // Same marker mechanism as splits/tuneType: the schema and the write shape
    // stay exactly as they are (11 §6), and the evidence travels with the run.
    if (datalog) parts.push('__datalog__:' + stringifyMarkerJson(datalog));   // BUG-093 a
    // Verified-edits S1: the run's edit state (mismatch + history), so an
    // edited run stays a mismatch after a reload before the SQL runs.
    const editLine = serializeEditMarker(edit);
    if (editLine) parts.push(editLine);
    return parts.join('\n');
  }
  function unpackNote(raw) {
    if (!raw) return { note:'', splits:{}, tuneType:'', datalog:null, edit:null };
    let splits = {}, tuneType = '', datalog = null, edit = null;
    const noteLines = [];
    for (const line of packedNoteLines(raw)) {   // only packNote's trailing markers count (BUG-079)
      if (parseEditMarker(line)) {
        edit = parseEditMarker(line);
      } else if (line.startsWith('__splits__:')) {
        try { splits = parseMarkerJson(line.slice(11)); } catch { /* malformed, or jsonb can't read it (BUG-093 a) */ }
      } else if (line.startsWith('__tune__:')) {
        tuneType = line.slice(9);
      } else if (line.startsWith('__datalog__:')) {
        try { datalog = parseMarkerJson(line.slice(12)); } catch { /* malformed, or jsonb can't read it (BUG-093 a) */ }
      } else {
        noteLines.push(unescapeNoteLine(line));
      }
    }
    return { note: noteLines.join('\n').trim(), splits, tuneType, datalog, edit };
  }

  // ── ATTACH A DATALOG (08 §Flow requirements) ────────────────────────────
  // The file is read in the browser; nothing is uploaded. Where the log
  // contains the pull, the time and splits come FROM it rather than from
  // typing — which is the ingest-side answer to a mistyped 60–130.
  async function attachDatalog(file) {
    setDatalogError("");
    try {
      const text = await file.text();
      const parsed = parseDatalog(text);
      const meta = {
        name: file.name,
        size: file.size,
        parsed: parsed.ok,
        t60130: parsed.ok ? parsed.t60130 : null,
        samples: parsed.samples ?? null,
        duration: parsed.duration ?? null,
      };
      setRunForm(prev => {
        const next = {
          ...prev,
          datalog: meta,
          // Only overwrite what the log actually measured.
          ...(parsed.ok ? { time: String(parsed.t60130), type: "60-130", splits: { ...prev.splits, ...parsed.splits } } : {}),
        };
        // BUG-005: what the log read is now the baseline. Changing it before
        // saving makes the run a mismatch, and the form says so first.
        // BUG-082: on top of an earlier screenshot read, not instead of it.
        return parsed.ok ? { ...next, baseline: datalogBaseline(next, prev.baseline || null) } : next;
      });
      if (!parsed.ok) {
        setDatalogError(`Attached, but ${parsed.reason} — enter the time yourself.`);
      }
      track("datalog_attached", { parsed: parsed.ok, reason: parsed.reason || null });
    } catch (e) {
      setDatalogError(e?.message || "Could not read that file.");
      track("datalog_attached", { parsed: false, reason: "read_failed" });
    }
  }

  function addRun() {
    const toFloat = v => { const n = parseFloat(String(v).replace(/[^\d.-]/g,"")); return isNaN(n) ? null : n; };

    // ── 0. VALIDATE: must have at least one timing value ────────────
    const timeVal = toFloat(runForm.time);
    const etVal   = toFloat(runForm.et);
    const et8Val  = toFloat(runForm.et8th);
    if (timeVal == null && etVal == null && et8Val == null) {
      setSaveFeedback("⚠ Enter a time before saving — or import a Draggy screenshot");
      setTimeout(() => setSaveFeedback(""), 4000);
      return;
    }

    // ── 1. BUILD RUN OBJECT IMMEDIATELY ─────────────────────────────
    const tempId = `temp_${Date.now()}`;
    const r = {
      id:       tempId,
      date:     runForm.date,
      type:     runForm.type,
      time:     timeVal,
      mph:      toFloat(runForm.mph),
      et8th:    et8Val,
      et:       etVal,
      trap:     toFloat(runForm.trap),
      da:       runForm.da,
      surface:  runForm.surface,
      fuel:     runForm.fuel,
      tires:    runForm.tires,
      note:     runForm.note,
      splits:   runForm.splits || {},
      videoUrl: runForm.videoUrl,
      tuneType: runForm.tuneType || "",
      datalog:  runForm.datalog || null,
      airTemp:  runForm.airTemp || "",
    };
    // BUG-005/006/026: a measured value changed after the screenshot or
    // datalog filled it saves as a mismatch (the form said so before save).
    const sinceRead = changesSinceBaseline(runForm.baseline, runForm);
    if (sinceRead.length) {
      const at = new Date().toISOString();
      r.mismatch = true;
      r.edits = sinceRead.map(c => ({ at, f: c.field, o: c.from, n: c.to, sb: "verified", sa: "mismatch" }));
    }

    // ── 2. UPDATE UI RIGHT NOW (no await) ────────────────────────────
    setRuns(prev => {
      const next = [r, ...prev];
      next.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
      return next;
    });
    setRunForm(blankRunForm());
    setRunFormOpen(false);
    setDraggyImage(null);
    setSelectedRunId(tempId);
    setActiveTab("times");
    const timeLabel = r.time != null ? `${r.time}s` : r.et != null ? `${r.et}s ET` : "Run";
    setSaveFeedback(`${timeLabel} logged ✓`);
    setTimeout(() => setSaveFeedback(""), 3500);
    const ocrRead  = ocrReadRef.current;
    ocrReadRef.current = null;
    const evidence = evidenceKind(r, { fromOcr: !!ocrRead });
    const verdict  = judgeMyRun(r);
    track("run_logged", {
      run_type:    r.type,
      time:        r.time,
      mph:         r.mph,
      et:          r.et,
      et8th:       r.et8th,
      trap:        r.trap,
      // Typed fields go out as enums or numbers, never the text (funnel.md §3).
      surface:     enumOr(r.surface, SURFACES),
      fuel:        fuelTag(r.fuel),
      da:          daNumber(r.da),
      has_splits:  Object.keys(r.splits||{}).length > 0,
      has_video:   !!r.videoUrl,
      car_model:   currentModel.id,
      evidence_kind:    evidence,
      from_ocr:         !!ocrRead,
      edited_after_ocr: !!r.mismatch || editedAfterOcr(r, ocrRead),
      platform:    PLATFORM.id,
      // R9: the run is slower than the model allows for this build (not held).
      slow_flag:   r.type === "60-130" && r.time != null ? !!verdict.slow : false,
    });
    // P1-02 under D3-A: "verified" is the app's own test, the same one that
    // draws ✓ LOG (evidence attached, checked, not held). A run with evidence
    // that the check holds is run_held. A claim fires neither: there is
    // nothing to verify. At most one of the two per save.
    if (myProof(r).proven && verdict.checked) {
      if (verdict.held) {
        track("run_held", {
          evidence_kind: evidence, basis: verdict.basis, run_type: r.type,
          delta_bucket: deltaBucket(verdict), platform: PLATFORM.id,
        });
      } else {
        track("run_verified", {
          evidence_kind: evidence, basis: verdict.basis, run_type: r.type,
          platform: PLATFORM.id,
        });
      }
    }
    // P1-10 metric: how often a verified 60-130 lands inside the likely range.
    // "Verified" is the app's own test today (evidence attached, not held).
    // Target 40–60% in range; no PII, only the build's bucket.
    if (r.type === "60-130" && r.time != null && likely && !likely.none
        && myProof(r).proven && !judgeMyRun(r).held) {
      const actual = Number(r.time);
      track("projection_compared", {
        model_id:   currentModel.id,
        stage:      inferStage(installedMap),
        whp_bucket: Math.floor(likely.whp / 50) * 50,
        p50: +likely.p50.toFixed(2), p25: +likely.p25.toFixed(2), p75: +likely.p75.toFixed(2),
        actual,
        in_range:   inShownRange(likely, actual),   // R3: the displayed bounds; raw p25/p75 above
        wide:       likely.wide,
        slow_flag:  !!judgeMyRun(r).slow,
        platform:   PLATFORM.id,
      });
    }

    // ── 3. SAVE TO DB IN BACKGROUND ──────────────────────────────────
    // Try time_val first; if schema uses "time" column it will error and we retry
    const uid = getUserId();
    const insertPayload = {
      user_id:uid, date:r.date, run_type:r.type,
      time_val:r.time, mph:r.mph, et8th:r.et8th, et:r.et, trap:r.trap,
      da:r.da, surface:r.surface, fuel:r.fuel, tires:r.tires,
      note: packNote(r.note, r.splits, r.tuneType, r.datalog, editMarkerFor(r)),
      video_url:r.videoUrl
    };

    const mapSaved = (saved) => {
      const unp = unpackNote(saved.note);
      const editState = editStateFromRow(saved, unp.edit, { sqlLive: VERIFIED_EDITS_SQL });
      // Handle both column names time_val and time
      const savedTime = saved.time_val != null ? saved.time_val : (saved.time != null ? saved.time : r.time);
      return {
        id:saved.id, date:saved.date, type:saved.run_type, time:savedTime,
        mph:saved.mph, et8th:saved.et8th, et:saved.et, trap:saved.trap, da:saved.da,
        surface:saved.surface, fuel:saved.fuel, tires:saved.tires,
        note:unp.note, splits:unp.splits, tuneType:unp.tuneType, datalog:unp.datalog, videoUrl:saved.video_url,
        ...editState,
      };
    };

    sb.from("runs").insert(insertPayload).select().single()
    .then(({ data: saved, error: saveErr }) => {
      if (saveErr) {
        console.warn("Run DB save error (time_val):", saveErr.message);
        // Retry with "time" column name instead of "time_val"
        const { time_val, ...rest } = insertPayload;
        return sb.from("runs").insert({ ...rest, time: r.time }).select().single();
      }
      return { data: saved, error: null };
    })
    .then(({ data: saved, error: saveErr2 }) => {
      if (saveErr2) { console.warn("Run DB save error (time):", saveErr2.message); return; }
      if (saved) {
        // Swap temp ID → real DB ID so run persists on reload
        const dbRun = mapSaved(saved);
        setRuns(prev => prev.map(x => x.id === tempId ? dbRun : x));
        setSelectedRunId(dbRun.id);
      }
    })
    .catch(e => console.warn("Run save error:", e));
  }

  function deleteRun(id) {
    setRuns(prev => prev.filter(r => r.id !== id));  // immediate
    if (!String(id).startsWith("temp_")) {
      sb.from("runs").delete().eq("id", id).catch(e => console.warn("Delete error:", e));
    }
  }

  // ── EDIT A RUN IN PLACE (verified-edits S1) ─────────────────────────────
  // Same row, same id (an UPDATE, never delete + insert), so links stay put.
  // A measured change on a verified run saves as a mismatch; the form says so
  // before save (E2). The database trigger enforces the same rule for any
  // writer once verified-edits-s1.sql has run; until then the note marker
  // carries it.
  // A blank form, dated today. BUG-097 c: remembers that date, so a draft
  // whose date was never touched doesn't count as work.
  function blankRunForm() {
    const date = localDateISO();
    runFormBlankDateRef.current = date;
    return {date,type:"60-130",time:"",mph:"",et8th:"",et:"",trap:"",da:"",surface:"Street",fuel:"",tires:"",note:"",videoUrl:"",splits:{},tuneType:"",datalog:null,airTemp:""};
  }
  const str = v => (v == null ? "" : String(v));

  function startEditRun(run) {
    setEditError("");
    setEditErrorAway(null);
    setEditAnnounce("");
    setDraggyImage(null);
    setDraggyError("");
    setDatalogError("");
    ocrReadRef.current = null;
    setRunForm(formFromRun(run));
    setEditingRunId(run.id);
    setRunFormOpen(true);
    setActiveTab("times");
    // Focus lands on the form's heading so keyboard and screen-reader users
    // start at "Edit run", not wherever the button was.
    requestAnimationFrame(() => runFormTitleRef.current?.focus());
  }

  // BUG-084 c: a new-run draft (open, or closed and kept) with anything in
  // it. Editing a run replaces the form, so ask first.
  function newRunDraftHasWork() {
    if (editingRunId) return false;
    return draftHasWork(runForm, { hasImage: !!draggyImage,
      defaultDates: [runFormBlankDateRef.current, localDateISO()] });
  }
  // BUG-097 a: editing run A with unsaved changes, then Edit run on B, asks
  // too. Edit run on the run already being edited keeps the changes and goes
  // to the form, rather than reloading the run over them.
  function requestEditRun(run) {
    if (editingRunId) {
      const from = runs.find(r => r.id === editingRunId);
      if (run.id === editingRunId) {
        setRunFormOpen(true);
        requestAnimationFrame(() => runFormTitleRef.current?.focus());
      } else if (editHasChanges(from, runForm)) {
        setPendingEditRun({ run, fromDate: from.date || "" });
      } else {
        startEditRun(run);
      }
      return;
    }
    if (newRunDraftHasWork()) setPendingEditRun({ run, fromDate: null });
    else startEditRun(run);
  }

  // Cancel / close. An edit is discarded; a new-run draft is kept as before.
  function closeRunForm() {
    const wasEditing = editingRunId;
    setRunFormOpen(false);
    setEditError("");
    setEditErrorAway(null);
    if (wasEditing) {
      setEditingRunId(null);
      setRunForm(blankRunForm());
      requestAnimationFrame(() => document.getElementById(`edit-run-${wasEditing}`)?.focus());
    }
  }

  // Put back what the warning lists: the measured values (vs the evidence or
  // the saved run), or the video link an edit added to a claim (BUG-088).
  // Form field → its input's id suffix (mph has two inputs, one per layout).
  const FIELD_INPUT_IDS = {
    date: ["date"], type: ["type"], time: ["time"], mph: ["mph", "mph8"], et8th: ["et8"],
    et: ["et"], trap: ["trap"], videoUrl: ["video"],
  };
  function undoMeasuredChanges() {
    const source = editingRunId
      ? runs.find(r => r.id === editingRunId)
      : runForm.baseline?.values;
    if (!source) return;
    const videoOnly = !willMismatch && videoClaimAdded;
    // BUG-094: E2 also lists a removed video link (the run's only evidence).
    const videoRemoved = formChanges.some(c => c.removed);
    const fields = videoOnly ? ["videoUrl"] : videoRemoved ? [...MEASURED_FIELDS, "videoUrl"] : MEASURED_FIELDS;
    setRunForm(prev => {
      const next = { ...prev };
      for (const f of fields) {
        if (!(f in source)) continue;
        next[f] = f === "splits" ? { ...(source.splits || {}) } : str(source[f]);
      }
      return next;
    });
    // The button removes itself: put focus on the field it restored, so it
    // never drops to <body> (BUG-084 a). Splits have no input: Save, then.
    const first = videoOnly ? "videoUrl" : formChanges[0]?.field;
    const ids = FIELD_INPUT_IDS[first] || [];
    requestAnimationFrame(() => {
      const el = ids.map(id => document.getElementById(`${formUid}-${id}`)).find(Boolean);
      (el || runFormSaveRef.current)?.focus();
    });
  }

  // History: run_edits rows once the owner can read them (needs the SQL and
  // Phase B), else the note marker's log. Never public (VE-4).
  // BUG-083: only asked for when the SQL is live AND someone is signed in
  // (anon has no grant on run_edits, so asking would only log a 401).
  function loadRunHistory(id) {
    if (String(id).startsWith("temp_")) return;
    if (!VERIFIED_EDITS_SQL || !authUser) return;
    sb.from("run_edits")
      .select("edited_at,field,old_value,new_value,status_before,status_after")
      .eq("run_id", String(id))
      .order("edited_at", { ascending: true })
      .then(({ data, error }) => {
        if (error || !data?.length) return;   // no table yet, or not readable: marker log
        setDbHistory(prev => ({ ...prev, [id]: entriesFromRows(data) }));
      }, () => {});
  }
  const historyFor = run => (dbHistory[run.id]?.length ? dbHistory[run.id] : run.edits) || [];

  function saveRunEdit() {
    const before = runs.find(r => r.id === editingRunId);
    if (!before) { closeRunForm(); return; }
    const toFloat = v => { const n = parseFloat(String(v).replace(/[^\d.-]/g,"")); return isNaN(n) ? null : n; };
    const formRun = {
      date: runForm.date, type: runForm.type,
      time: toFloat(runForm.time), mph: toFloat(runForm.mph), et8th: toFloat(runForm.et8th),
      et: toFloat(runForm.et), trap: toFloat(runForm.trap),
      da: runForm.da, surface: runForm.surface, fuel: runForm.fuel, tires: runForm.tires,
      note: runForm.note, splits: before.splits || {}, videoUrl: runForm.videoUrl,
      tuneType: runForm.tuneType || "", datalog: before.datalog || null, airTemp: runForm.airTemp || "",
    };
    if (formRun.time == null && formRun.et == null && formRun.et8th == null) {
      setEditError("Enter a time before saving.");
      return;
    }
    const at = new Date().toISOString();
    const { run: next, diff, statusBefore, statusAfter } = applyEdit(before, formRun, at);
    const typed = runForm;   // what the user typed, for a failed save (BUG-084 b)
    setEditingRunId(null);
    setRunFormOpen(false);
    setRunForm(blankRunForm());
    setEditError("");
    setEditErrorAway(null);
    setSelectedRunId(before.id);
    if (!diff.length) {
      setEditAnnounce("No changes to save.");
      requestAnimationFrame(() => document.getElementById(`edit-run-${before.id}`)?.focus());
      return;
    }
    const byDate = list => list.sort((a,b)=>(b.date||"").localeCompare(a.date||""));
    setRuns(prev => byDate(prev.map(x => x.id === before.id ? next : x)));
    const downgraded = statusAfter === "mismatch" && statusBefore !== "mismatch";
    const videoClaim = !before.videoNotEvidence && next.videoNotEvidence && !!next.videoUrl;
    // BUG-094: a verified run that lost its only video link is now a claim.
    const toClaim = statusBefore === "verified" && statusAfter === "unverified";
    const msg = downgraded ? "Changes saved. This run is now a mismatch."
      : videoClaim ? VIDEO_CLAIM_SAVED
      : toClaim ? VIDEO_REMOVED_SAVED
      : "Changes saved.";
    setSaveFeedback(msg);
    setTimeout(() => setSaveFeedback(""), 3500);
    setEditAnnounce(msg);
    requestAnimationFrame(() => document.getElementById(`edit-run-${before.id}`)?.focus());

    // Legacy columns only: the new ones (edited_at, edited_after_ocr, …) are
    // written by the trigger, so this works the same before and after the SQL.
    const uid = getUserId();
    const payload = {
      date: next.date, run_type: next.type,
      time_val: next.time, mph: next.mph, et8th: next.et8th, et: next.et, trap: next.trap,
      da: next.da, surface: next.surface, fuel: next.fuel, tires: next.tires,
      note: packNote(next.note, next.splits, next.tuneType, next.datalog, editMarkerFor(next)),
      video_url: next.videoUrl,
    };
    const update = body => sb.from("runs").update(body).eq("id", before.id).eq("user_id", uid).select();
    const fail = () => {
      // Put the run back exactly as it was and say so (role="alert").
      setRuns(prev => byDate(prev.map(x => x.id === before.id ? before : x)));
      setSaveFeedback("");
      setEditAnnounce("");
      // BUG-084 b: give the typed changes back, in the open form, so "Try
      // again" means pressing Save, not typing it all again. Not if the form
      // has been opened for something else since.
      // BUG-097 d: off the Times tab, say it where the user is too. Copy is
      // Jun's placeholder, pending Theo.
      const away = activeTabRef.current !== "times";
      const which = before.date ? `the ${before.date} run` : "this run";
      if (runFormOpenRef.current) {
        setEditError("Couldn't save your changes, so the run is unchanged. Try again.");
        if (away) setEditErrorAway({ runId: before.id,
          text: `Your edit to ${which} didn't save, so the run is unchanged. Try again on Times.` });
        return;
      }
      setRunForm(typed);
      setEditingRunId(before.id);
      setRunFormOpen(true);
      setEditError("Couldn't save, so the run is unchanged. Your changes are still in the form. Try again.");
      if (away) {
        setEditErrorAway({ runId: before.id,
          text: `Your edit to ${which} didn't save, so the run is unchanged. Your changes are still in the form on Times.` });
        return;   // don't move focus off the tab the user is on
      }
      requestAnimationFrame(() => runFormSaveRef.current?.focus());
    };
    update(payload)
      .then(({ data, error }) => {
        if (error && /time_val/.test(error.message || "")) {
          const { time_val, ...rest } = payload;
          return update({ ...rest, time: time_val });
        }
        return { data, error };
      })
      .then(({ data, error }) => {
        // RLS that refuses an UPDATE returns no rows and no error: that's a
        // failure too, not a silent success.
        if (error || !data?.length) {
          if (error) console.warn("Run edit save error:", error.message);
          fail();
          return;
        }
        const saved = data[0];
        const unp = unpackNote(saved.note);
        // The trigger may have downgraded more than the client knew (e.g. a
        // legacy row): the database's answer wins, and can only downgrade.
        const db = editStateFromRow(saved, unp.edit, { sqlLive: VERIFIED_EDITS_SQL });
        const merged = { ...next, mismatch: next.mismatch || db.mismatch,
          videoNotEvidence: next.videoNotEvidence || db.videoNotEvidence,
          editedAt: db.editedAt || next.editedAt };
        setRuns(prev => prev.map(x => x.id === before.id ? merged : x));
        setDbHistory(prev => { const n = { ...prev }; delete n[before.id]; return n; });
        loadRunHistory(before.id);
        track("run_edited", {
          fields_changed: diff.map(d => d.field),
          status_before: statusBefore,
          // The status the chip shows (BUG-088): a claim that gained a video
          // is "unverified", as history records it.
          status_after: runStatus(merged),
          run_type: enumOr(next.type, RUN_TYPES),
          platform: PLATFORM.id,
        });
      })
      .catch(e => { console.warn("Run edit save error:", e); fail(); });
  }

  async function compressDraggyImage(file) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const MAX = 1200;
        let w = img.width, h = img.height;
        if (w > MAX || h > MAX) {
          if (w > h) { h = Math.round(h * MAX / w); w = MAX; }
          else       { w = Math.round(w * MAX / h); h = MAX; }
        }
        const canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  async function parseDraggyScreenshot(file) {
    setDraggyError("");
    setDraggyParsing(true);
    ocrReadRef.current = null;
    try {
      // Compress first so we don't blow Vercel's 4.5MB body limit
      const base64 = await compressDraggyImage(file);
      setDraggyImage(base64);

      const b64data = base64.split(",")[1];
      const mediaType = "image/jpeg";

      const response = await fetch("/api/parse-draggy", {
        method:"POST",
        headers:{"Content-Type":"application/json"},
        body: JSON.stringify({
          model:"claude-sonnet-4-5",
          max_tokens:1000,
          messages:[{
            role:"user",
            content:[
              {
                type:"image",
                source:{ type:"base64", media_type:mediaType, data:b64data }
              },
              {
                type:"text",
                text:`You are reading a Draggy GPS performance timer screenshot or a drag strip timing slip. Extract all available performance data and return ONLY a JSON object with no markdown, no explanation, no backticks. Use null for any field not visible.

Fields to extract:
{
  "type": "run type — one of: 60-130, 0-60, 1/8 Mile, 1/4 Mile, Roll Race",
  "time": "primary elapsed time in seconds as a plain decimal number string with no units, e.g. '5.03'",
  "mph": "exit speed in mph as a plain decimal number string with no units, e.g. '130.0'",
  "et8th": "eighth mile elapsed time in seconds if shown, e.g. '6.28'",
  "et": "quarter mile elapsed time in seconds if shown, e.g. '9.67'",
  "trap": "trap speed in mph if this is a strip slip, e.g. '143.0'",
  "da": "density altitude in feet if shown, include unit, e.g. '-261ft'",
  "date": "date in YYYY-MM-DD format if shown",
  "fuel": "fuel type if shown or visible on the screen",
  "surface": "surface type if visible — Street, Prepped Strip, Dragway, or Roll Race",
  "note": "any other relevant data — reaction time, 60ft, slope, conditions",
  "splits": {
    "60_70": "elapsed time for 60-70 mph split in seconds as a number, e.g. 0.51",
    "60_80": "elapsed time for 60-80 mph split in seconds as a number, e.g. 1.04",
    "60_90": "elapsed time for 60-90 mph split in seconds as a number, e.g. 1.66",
    "60_100": "elapsed time for 60-100 mph split in seconds as a number, e.g. 2.38",
    "60_110": "elapsed time for 60-110 mph split in seconds as a number, e.g. 3.15",
    "60_120": "elapsed time for 60-120 mph split in seconds as a number, e.g. 4.07",
    "60_130": "elapsed time for 60-130 mph split in seconds as a number, e.g. 5.03"
  }
}`
              }
            ]
          }]
        })
      });

      const data = await response.json();

      // Propagate API-level errors with detail
      if (!response.ok || data?.error) {
        const msg = data?.error?.message || data?.error || `API error ${response.status}`;
        throw Object.assign(new Error(msg), {
          code: response.status >= 500 ? "http_5xx" : response.status >= 400 ? "http_4xx" : "api_error",
        });
      }

      const raw = data?.content?.[0]?.text || "";
      let parsed;
      try {
        parsed = JSON.parse(raw.trim());
      } catch {
        const match = raw.match(/\{[\s\S]*\}/);
        parsed = match ? JSON.parse(match[0]) : null;
      }

      if (!parsed) throw Object.assign(new Error("Could not read timing data from image."), { code: "parse_failed" });

      // Units are stripped from numeric fields in applyOcrRead (lib/runEdits.js).
      // Sanitize splits object — keep only numeric values
      const cleanSplits = raw => {
        if (!raw || typeof raw !== "object") return {};
        const out = {};
        Object.entries(raw).forEach(([k,v]) => {
          const n = parseFloat(String(v).replace(/[^\d.-]/g,""));
          if (!isNaN(n)) out[k] = n;
        });
        return out;
      };

      const splitsOut = cleanSplits(parsed.splits);
      // BUG-006: every measured field is replaced by the read (a null time
      // clears a typed one), so a run never mixes typed and read numbers.
      // BUG-005/BUG-026: the read becomes the baseline; changing time, type or
      // any other measured value before saving makes the run a mismatch.
      setRunForm(prev => {
        const { form, baseline } = applyOcrRead(prev, parsed);
        return { ...form, baseline };
      });
      ocrReadRef.current = { time: parsed.time ?? null, mph: parsed.mph ?? null };
      track("draggy_parsed", {
        success: true,
        run_type: parsed.type,
        has_time: !!parsed.time,
        has_splits: Object.keys(splitsOut).length > 0,
        has_da: !!parsed.da,
      });
    } catch(e) {
      // An error code, never e.message: that is free text from the server.
      track("draggy_parsed", { success: false, error_code: e?.code
        || (e instanceof TypeError ? "network" : e instanceof SyntaxError ? "parse_failed" : "unknown") });
      setDraggyError(e.message || "Failed to parse screenshot. Fill in times manually.");
    } finally {
      setDraggyParsing(false);
    }
  }

  // Move wishlist item to installed
  function installFromWishlist(slotId) {
    const varId = wishlistMap[slotId];
    if (!varId) return;
    const slot = getSlotById(slotId);
    const v    = getVariantById(slotId, varId);
    track("mod_installed", { slot: slotId, slot_name: slot?.name, brand: v?.brand, variant: v?.label, from_wishlist: true });
    const newInstalled = {...installedMap, [slotId]: varId};
    const newWishlist  = {...wishlistMap}; delete newWishlist[slotId];
    setInstalledMap(newInstalled);
    setWishlistMap(newWishlist);
    saveBuild(newInstalled, newWishlist);
    clearActivationDismissal();
  }

  const allIssues = [];
  Object.keys(selectedMap).forEach(slotId => {
    const { missing, conflicts } = getDeps(slotId, selectedMap);
    const slot = getSlotById(slotId);
    if (!slot) return;
    missing.forEach(m => allIssues.push({type:"warn", msg:`${canonicalSlotName(slot)} needs: ${canonicalSlotName(getSlotById(m))||m}`}));
    conflicts.forEach(c => allIssues.push({type:"conflict", msg:`${canonicalSlotName(slot)} conflicts with ${canonicalSlotName(getSlotById(c))||c}`}));
  });

  // BUG-038: the only run that may headline as "your best" (Times hero,
  // Profile, share card, public page). Same predicate as your board row:
  // evidence (myProof) AND checked AND not held (judgeMyRun). A held run or a
  // claim never headlines; with no verified run the hero says so.
  const verifiedBest = bestVerifiedRun(runs, myCheckCtx, { isProven: r => myProof(r).proven, judge: judgeMyRun });
  // BUG-033: an unchecked 60-130 is a claim and never the Garage's best run.
  // BUG-081: nor is a mismatch, nor a claim faster than the verified best.
  const bestRun60130 = bestCountableRun(runs, myCheckCtx, { verifiedBest, judge: judgeMyRun }) || undefined;
  // The verdict on the number the Garage would otherwise headline. A run does
  // not have to be datalogged to be checked — a claim that the model cannot
  // account for is exactly the case #7a exists to surface.
  const bestRunVerdict = judgeMyRun(bestRun60130);
  // BUG-091: the Garage 60–130 tile shows the verified best whenever there is
  // one, so a held claim (which the Run log card may still lead with, flagged
  // CHECK, per #7a) never hides a verified result. Without one, it's the
  // same run and verdict as before.
  const tileRun60130 = verifiedBest || bestRun60130;
  const tileVerdict  = verifiedBest ? judgeMyRun(verifiedBest) : bestRunVerdict;
  // Quarter-mile runs are never checked (judgeTime is 60-130 only), so they are
  // claims (Darrell, 2026-11-30): the tile shows the LATEST one, labelled a
  // claim, never a "best".
  const claimRun14   = latestQuarterMileClaim(runs);

  // ── SHARED RUN LIST (used in both Garage and Times tabs) ──────────
  const SPLIT_KEYS_G   = ["60_70","60_80","60_90","60_100","60_110","60_120","60_130"];
  const SPLIT_LABELS_G = {"60_70":"60–70","60_80":"60–80","60_90":"60–90","60_100":"60–100","60_110":"60–110","60_120":"60–120","60_130":"60–130"};
  const getRunVal = (r, key) => {
    if (key==="date") return r.date||"";
    if (key==="time") return r.time!=null ? r.time : 999;
    if (key==="da")   { const n=parseFloat(String(r.da||"").replace(/[^\d.-]/g,"")); return isNaN(n)?999:n; }
    if (key==="mph")  return r.mph!=null ? -r.mph : 999;
    if (key==="et")   return r.et!=null ? r.et : 999;
    if (key==="trap") return r.trap!=null ? -r.trap : 999;
    if (SPLIT_KEYS_G.includes(key)) { const v=r.splits?.[key]; return v!=null?v:999; }
    return 0;
  };
  let filteredRuns = [...runs];
  filteredRuns = [...filteredRuns].sort((a,b)=>{
    const av=getRunVal(a,runSortKey), bv=getRunVal(b,runSortKey);
    return runSortKey==="date" ? bv.localeCompare(av) : av-bv;
  });

  const runFilterBarJSX = runs.length > 0 ? (
    <div className="run-ctrl-bar">
      <span className="run-ctrl-label">Sort</span>
      <select className="run-ctrl-select" aria-label="Sort runs by" value={runSortKey} onChange={e=>setRunSortKey(e.target.value)}>
        <option value="date">Date</option>
        <option value="time">Time</option>
        <option value="da">DA</option>
        <option value="60_70">60–70</option>
        <option value="60_80">60–80</option>
        <option value="60_90">60–90</option>
        <option value="60_100">60–100</option>
        <option value="60_110">60–110</option>
        <option value="60_120">60–120</option>
        <option value="60_130">60–130 (split)</option>
        <option value="mph">Exit MPH</option>
        <option value="et">1/4 ET</option>
        <option value="trap">Trap MPH</option>
      </select>
    </div>
  ) : null;

  // ── RANK IS DERIVED, NEVER STORED (09) ───────────────────────────────────
  // The shipped board placed 4.33 above 4.10 because it rendered whatever the
  // `rank` column said. Rank is now an ascending sort over VERIFIED rows and
  // nothing else, so the displayed order cannot disagree with the displayed
  // times. The band self-calibrates off the whole population, not the filtered
  // slice, so switching class filters never changes who is held (D-3: each
  // row's own drivetrain offset, from lbOffsets, computed on every row).
  const judgeBoardRow = r => judgeTime({
    t60130: r.t60130, mph: r.mph, offset: offsetFor(lbOffsets, rowDrivetrain(PLATFORM, r)), timeForTrap,
  });
  // BUG-022: the whole board, unfiltered, ranked by the same rankBoard and
  // judge as Times → Leaderboard on "All". Every surface outside the board that
  // shows a sheet row's rank or proof (Builds cards, trap-chart tooltips) reads
  // it from here, never from the stored `rank` column.
  const boardAll = rankBoard(liveLeaderboard, judgeBoardRow);
  const boardRows = boardAll.all.map(j => ({ ...j.row, rank: j.rank, held: j.held }));

  const runCardsJSX = filteredRuns.map(run => {
    const isOpen   = selectedRunId===run.id;
    const hasSplits = run.splits && Object.keys(run.splits).length>0;
    const proof     = myProof(run);
    // BUG-038: held wins over evidence. A held run is never shown as ✓ LOG.
    // BUG-084 d: a mismatch wins over held. It's the reason the run stopped
    // counting whatever the band says, so the chip and the spoken words both
    // say MISMATCH only (a mismatch is a claim, and a claim isn't held).
    const verdict   = run.type === "60-130" && !proof.unchecked ? judgeMyRun(run) : null;
    const outOfBand = !!verdict?.held;
    const held      = outOfBand && !proof.mismatch;
    const chipWords = proof.words;
    return (
      <div key={run.id} id={`run-${run.id}`}
        className={`run-card${isOpen?" selected":""}${held?" run-held":proof.proven?"":" run-claim"}`}>
        <button className="run-del" aria-label={`Delete the ${run.type} run logged ${run.date}`}
          onClick={e=>{e.stopPropagation();deleteRun(run.id);}}>
          <span aria-hidden="true">×</span>
        </button>
        <button type="button" className="run-toggle"
          aria-expanded={isOpen} aria-controls={`run-detail-${run.id}`}
          onClick={()=>{ setSelectedRunId(isOpen?null:run.id); if (!isOpen) loadRunHistory(run.id); }}>
        <div className="run-top">
          <span className="run-date">{run.date}{run.editedAt ? ` · ${editedLabel(run)}` : ""}</span>
          <span className="run-proof-row">
            <span className="run-type">{run.type}</span>
            <span className={`proof-chip${held?" proof-held":proof.proven?" proof-log":" proof-claim"}`}>
              <span aria-hidden="true"><GlyphText text={held ? "▲ HELD" : proof.label} /></span>
              <span className="sr-only">{held ? heldSrText(verdict, { hp: toWhp(totalHp), range: likelyRange }) : chipWords}</span>
            </span>
          </span>
        </div>
        <div className="run-times">
          {run.time!=null && (
            <div>
              <div className="run-time-big">{run.time}s</div>
              <div className="run-time-lbl">{run.type}</div>
            </div>
          )}
          {run.et!=null && (
            <div>
              <div className="run-time-big">{run.et}s</div>
              <div className="run-time-lbl">1/4 ET</div>
            </div>
          )}
          {run.et8th!=null && (
            <div>
              <div className="run-time-big">{run.et8th}s</div>
              <div className="run-time-lbl">1/8 ET</div>
            </div>
          )}
          {run.mph!=null && !run.et && !run.et8th && (
            <div>
              <div className="run-time-big">{run.mph}</div>
              <div className="run-time-lbl">mph</div>
            </div>
          )}
          {run.trap!=null && (
            <div>
              <div className="run-time-big">{run.trap}</div>
              <div className="run-time-lbl">trap mph</div>
            </div>
          )}
        </div>
        <div className="run-chips">
          {run.surface && <span className="run-chip">{surfaceLabel(run.surface)}</span>}
          {run.fuel    && <span className="run-chip">{run.fuel}</span>}
          {run.tires   && <span className="run-chip">{run.tires}</span>}
          {run.da      && <span className="run-chip">DA: {run.da}</span>}
          {hasSplits   && <span className="run-chip" style={{color:"var(--text-2)"}}>splits ▾</span>}
        </div>
        </button>
        {/* Detail sits OUTSIDE the toggle button — it holds its own links, and
            nesting interactive content inside a button is invalid. */}
        {isOpen && (
          <div className="run-detail" id={`run-detail-${run.id}`}>
            {/* #4c: "TRAP CHART IN DETAIL VIEW" — it is no longer a top-level
                toggle on Times, it lives here, against the run you opened. */}
            <TrapChart leaderboard={boardRows} bestRun60130={run}
              kind={held ? "held" : !proof.proven ? "claim" : verifiedBest && run.id === verifiedBest.id ? "best" : "run"} />
            <div className="run-detail-grid">
              {run.surface && <div className="rdg-item"><span className="rdg-label">Surface</span><span className="rdg-val">{surfaceLabel(run.surface)}</span></div>}
              {run.fuel    && <div className="rdg-item"><span className="rdg-label">Fuel</span><span className="rdg-val">{run.fuel}</span></div>}
              {run.tuneType && <div className="rdg-item"><span className="rdg-label">Tune</span><span className="rdg-val">{run.tuneType}</span></div>}
              {run.tires   && <div className="rdg-item"><span className="rdg-label">Tires</span><span className="rdg-val">{run.tires}</span></div>}
              {run.da      && <div className="rdg-item"><span className="rdg-label">Density Alt.</span><span className="rdg-val">{run.da}</span></div>}
              {run.mph!=null   && <div className="rdg-item"><span className="rdg-label">Exit MPH</span><span className="rdg-val">{run.mph} mph</span></div>}
              {run.trap!=null  && <div className="rdg-item"><span className="rdg-label">Trap MPH</span><span className="rdg-val">{run.trap} mph</span></div>}
              {run.et!=null    && <div className="rdg-item"><span className="rdg-label">1/4 ET</span><span className="rdg-val">{run.et}s</span></div>}
              {run.et8th!=null && <div className="rdg-item"><span className="rdg-label">1/8 ET</span><span className="rdg-val">{run.et8th}s</span></div>}
              {run.time!=null  && <div className="rdg-item"><span className="rdg-label">{run.type}</span><span className="rdg-val">{run.time}s</span></div>}
            </div>
            {hasSplits && (
              <>
                <div className="splits-title">Speed Splits</div>
                <table className="splits-table">
                  <thead><tr><th>Range</th><th>Time (s)</th></tr></thead>
                  <tbody>
                    {SPLIT_KEYS_G.filter(k=>run.splits[k]!=null).map(k=>(
                      <tr key={k}><td>{SPLIT_LABELS_G[k]}</td><td className="split-val">{run.splits[k].toFixed(2)}s</td></tr>
                    ))}
                  </tbody>
                </table>
              </>
            )}
            {run.note && <div className="run-note" style={{marginTop:8}}>"{run.note}"</div>}
            {run.videoUrl && (
              <a href={run.videoUrl} target="_blank" rel="noreferrer" className="run-video-link">
                📹 View Slip / Video
              </a>
            )}
            {/* E5: the owner's edit history. Owner-only: this list only ever
                shows your own runs, and public pages show just "Edited {date}"
                (VE-4). */}
            {historyFor(run).length > 0 && (
              <>
                <h4 className="splits-title run-history-title" id={`run-history-${run.id}`}>History</h4>
                <ul className="run-history" aria-labelledby={`run-history-${run.id}`}>
                  {historyLines(historyFor(run)).map((line, i) => <li key={i}>{line}</li>)}
                </ul>
              </>
            )}
            <div className="run-actions">
              {/* E1. A run still saving (temp id) can't be edited yet. */}
              {!String(run.id).startsWith("temp_") && (
                <button type="button" className="run-edit-btn" id={`edit-run-${run.id}`}
                  aria-label={`Edit run: ${run.type}, ${run.date}`}
                  onClick={()=>requestEditRun(run)}>Edit run</button>
              )}
              <button className="run-del-full" onClick={()=>deleteRun(run.id)}>Delete Run</button>
            </div>
          </div>
        )}
      </div>
    );
  });

  // ── GARAGE OVERVIEW ───────────────────────────────────────────────
  // ── GARAGE (04-screens.md #4a) ────────────────────────────────────
  // Identity → three stat tiles → progression bar → health chips →
  // build map → one orange action. Nothing else belongs on this screen:
  // run logging lives on Times (#4c), browsing on Builds (#4d), and the
  // build map's [→] row is the only "what's next" answer the design has.
  // A user who has never set a goal still needs a next step, so the end state
  // defaults to Reliable daily / 750 rather than leaving the [→] cue empty
  // (08 §2). Once the build itself implies more, the build wins.
  const plannerGoal = powerGoal || Math.max(CEILINGS.daily.hp, buildCeiling.hp);
  const goalEnd = SETUP_ENDS.find(e => e.ceiling >= plannerGoal) || SETUP_ENDS[SETUP_ENDS.length - 1];

  const garageContent = (
    <div className="garage-area">
      <div className="garage-hero">
        <div className="gh-id">
          {profile.nickname || profile.name || "Your garage"}
          {profile.note ? ` · ${profile.note}` : ""}
        </div>
        <div className="gh-carrow">
          <div className="gh-car">
            {profile.year ? `${profile.year} ` : ""}Audi {currentModel.label}{" "}
            <span className="gh-engine">{currentModel.engine}</span>
          </div>
          {/* Re-setup has to be discoverable: a visible 34px chip on Garage and
              Profile, not a 19px slug in the header (08 §Flow requirements). */}
          <button type="button" className="pfx-editcar" onClick={openSetup}>Edit car</button>
        </div>

        {/* Three tiles: hp / 60–130 / quarter mile. All three are the numbers
            you came here for. v4: white when measured, blue when estimated,
            --text-2 when claimed; green only on the ✓ suffix. */}
        <div className="gh-stats">
          <div className="gh-stat gh-stat-wide">
            <div className="gh-stat-lbl">Est. WHP</div>
            <div className="gh-stat-row">
              <span className="gh-stat-val gh-model">{toWhp(totalHp)}</span>
              {shownGainWhp > 0 && (
                <span className="gh-stat-sfx gh-gain">+{shownGainWhp}</span>
              )}
            </div>
          </div>
          {/* est-vs-best, surfaced rather than shipped (#7a caption). A held
              run does not become the headline number and displace the model —
              it stays visible in the run card below, with the reason. And a
              CLAIM is never labelled proven: ✓ means a datalog exists. */}
          {/* A measured run is one number at 2 dp. An estimate is a P25–P75
              range at 0.1 s with "est" (P1-10): a lone two-decimal estimate
              read like a timeslip. */}
          <div className="gh-stat">
            <div className="gh-stat-lbl">60–130</div>
            {tileRun60130 && !tileVerdict.held ? (
              <>
                <div className="gh-stat-row">
                  <span className={`gh-stat-val${myProof(tileRun60130).proven ? "" : " gh-claim"}`}>{tileRun60130.time}</span>
                  {myProof(tileRun60130).proven
                    ? <span className="gh-stat-sfx gh-verified"><Glyph kind="check" className="glyph-solo" /><span className="sr-only">proven</span></span>
                    : <span className="gh-stat-sfx">claim</span>}
                </div>
                {likelyRange && <div className="gh-stat-sub">est <span className="gh-model">{likelyRange.text}</span></div>}
              </>
            ) : likelyRange ? (
              // BUG-031 / R11: the range never breaks at the dash, and "est"
              // sits under it, so the value gets the tile's whole width at 375px.
              <>
                <div className="gh-stat-row">
                  <span className={`gh-stat-val gh-model gh-stat-est${likelyRange.text.length > 8 ? " gh-stat-est-xlong"
                    : likelyRange.text.length > 7 ? " gh-stat-est-long" : ""}`} aria-hidden="true">{likelyRange.text}</span>
                  <span className="sr-only">Estimated 60 to 130 between {likelyRange.lo} and {likelyRange.hi} seconds.</span>
                </div>
                <div className="gh-stat-sub" aria-hidden="true">est</div>
              </>
            ) : likely?.none ? (
              <>
                <div className="gh-stat-row"><span className="gh-stat-val gh-stat-est">—</span></div>
                <div className="gh-stat-sub">No sourced stock time yet</div>
              </>
            ) : (
              <div className="gh-stat-row"><span className="gh-stat-val gh-stat-est">—</span></div>
            )}
          </div>
          <div className="gh-stat">
            <div className="gh-stat-lbl">1/4 mile</div>
            {claimRun14 ? (
              <>
                <div className="gh-stat-row">
                  <span className="gh-stat-val gh-claim gh-stat-est" aria-hidden="true">{claimRun14.et}</span>
                  <span className="sr-only">Quarter mile {claimRun14.et} seconds{claimRun14.trap ? ` at ${claimRun14.trap} miles per hour` : ""}, your latest claim.</span>
                </div>
                <div className="gh-stat-sub" aria-hidden="true"><Glyph kind="triangle" />claim{claimRun14.trap ? ` · @${claimRun14.trap}` : ""}</div>
              </>
            ) : likely?.et != null ? (
              <>
                <div className="gh-stat-row">
                  <span className="gh-stat-val gh-model gh-stat-est" aria-hidden="true">≈{likely.et.toFixed(1)}</span>
                  <span className="gh-stat-sfx" aria-hidden="true">est</span>
                  <span className="sr-only">Estimated quarter mile about {likely.et.toFixed(1)} seconds at about {Math.round(likely.trap)} miles per hour.</span>
                </div>
                <div className="gh-stat-sub" aria-hidden="true">≈{Math.round(likely.trap)} mph</div>
              </>
            ) : (
              <div className="gh-stat-row"><span className="gh-stat-val">—</span></div>
            )}
          </div>
        </div>
        {(() => {
          const notes = [
            likely?.wide && !(tileRun60130 && !tileVerdict.held) && "Few real runs at this power yet",
            !claimRun14 && likely?.none && "No sourced stock time yet for this model",
            !claimRun14 && likely && !likely.none && likely.et == null && "1/4 mile: not enough real runs at this power",
          ].filter(Boolean);
          return notes.length ? <div className="gh-est-note">{notes.join(" · ")}</div> : null;
        })()}

        <ProgressionBar hp={toWhp(totalHp)} wishlistHp={toWhp(projectedHp)} ceiling={whpCeiling(buildCeiling)} />
        <HealthChips installedMap={installedMap} />
      </div>

      {/* #4a's scroll region: its own 18px gutter, 10px above the heading. */}
      <div className="garage-body">

      {/* ── GOAL CARD (#7a) ──────────────────────────────────────────────
          The planner drives the build map's [→] cue, so it cannot be a
          tertiary link at the bottom of the screen. It sits directly above the
          build content, and tapping it opens the planner as a Garage SUB-VIEW
          with a "‹ Garage" back link — not a sixth tab. A user who has never
          set a goal still gets a next step: the end state defaults to
          Reliable daily / 750 rather than rendering an empty cue. */}
      <button type="button" className="goal-card" onClick={()=>{
        setGarageView("planner");
        track("planner_opened", { from:"goal_card" });
      }}>
        <span className="goal-top">
          <span className="goal-lbl">Your goal</span>
          <span className="goal-chev" aria-hidden="true">▸</span>
        </span>
        <span className="goal-name">{goalEnd.label} · {toWhp(plannerGoal)} whp</span>
        <span className="goal-bar">
          <ProgressionBar
            hp={toWhp(totalHp)}
            ceiling={{ hp: toWhp(plannerGoal), label: "GOAL" }}
            ariaLabel={`${toWhp(totalHp)} whp of a ${HP_SCALE_TOP} whp scale. Your goal is ${toWhp(plannerGoal)} whp — ${goalEnd.label}.`}
          />
        </span>
        <span className="sr-only">Opens the end-state planner.</span>
      </button>

      {/* ── RUN LOG + PLAUSIBILITY (#7a, 09) ────────────────────────────
          A run the model cannot account for is surfaced here rather than
          shipped as fact. One action, and it is the one that would settle it. */}
      {bestRun60130 && (
        <>
          <h2 className="section-title">
            <span>Run log</span>
            <span className="section-count">{runs.length} run{runs.length===1?"":"s"}</span>
          </h2>
          <div className={`grun${bestRunVerdict.held ? " grun-check" : myProof(bestRun60130).proven ? "" : " grun-claim"}`}>
            <div className="grun-top">
              <span className="grun-time">{bestRun60130.time}<span className="grun-unit">s</span></span>
              <span className="grun-meta">
                {["60–130", bestRun60130.date, bestRun60130.da ? `DA ${bestRun60130.da}` : null]
                  .filter(Boolean).join(" · ").toUpperCase()}
              </span>
            </div>
            {bestRunVerdict.held && (
              <>
                <div className="grun-flag">
                  <span className="grun-flag-lbl"><Glyph kind="triangle" />CHECK</span>
                  <span className="grun-flag-why">{heldReason(bestRunVerdict, { hp: toWhp(totalHp), range: likelyRange })}</span>
                </div>
                <button type="button" className="grun-cta" onClick={()=>{
                  setActiveTab("times"); setTimesView("runs");
                  setSelectedRunId(bestRun60130.id);
                  track("attach_datalog_prompt", { from: "garage" });
                }}>Attach datalog to verify</button>
              </>
            )}
            {/* R9: slower than the model is a note, never held styling. */}
            {bestRunVerdict.slow && (
              <p className="grun-note">Slower than we'd expect for {toWhp(totalHp)} whp. Check the run type and your parts.</p>
            )}
          </div>
        </>
      )}

      <h2 className="section-title">
        <span>Build map</span>
        {/* "3/32 slots" in #4a counts every build slot, not just the proven
            path — SLOTS.length, which is 32. */}
        <span className="section-count">{numInst}/{SLOTS.length} slots</span>
      </h2>
      <BuildMap
        installedMap={installedMap}
        nextRec={nextRec}
        dense
        onOpenSlot={goToSlot}
        onRemove={slotId=>{
          setInstalledMap(prev=>{const n={...prev};delete n[slotId];saveBuild(n,wishlistMap);return n;});
        }}
      />

      {/* The one orange action on the screen. */}
      <button className="g-cta" onClick={()=>{
        setActiveTab("times"); setTimesView("runs"); setRunFormOpen(true);
        track("tab_viewed",{tab:"times"});
      }}>
        Log a run
      </button>
      </div>
    </div>
  );

  // ── GARAGE TAB ROUTING ────────────────────────────────────────────
  // A new owner with nothing logged must not land on the populated Garage —
  // "3 of 32 fitted" is a discouraging first impression when the answer is 0.
  const showActivation = numInst === 0 && !activationDismissed;

  const garageScreen = showActivation ? (
    <ActivationScreen
      model={currentModel}
      baseHp={totalHp}
      nextRec={nextRec}
      recs={recs}
      profileName={profile.nickname || profile.name}
      onStart={()=>{ setBuildMode("installed"); setActiveTab("parts");
        if (nextRec) goToSlot(nextRec.slot); track("activation_start"); }}
      // "+N options" opens the same sheet the Parts rows open (#5b).
      onOptions={()=>{ if (nextRec) { setBuildMode("installed"); openSheet(nextRec.slot); } }}
      onBrowse={()=>{
        setActiveTab("builds");
        if (communityBuilds.length === 0) loadCommunityBuilds();
        track("community_builds_opened", { from:"activation" });
      }}
      onSkip={dismissActivation}
      onEditCar={openSetup}
    />
  ) : garageView === "planner" ? (
    <PlannerScreen
      goalHp={plannerGoal}
      onSetGoal={setPowerGoal}
      model={currentModel}
      currentHp={totalHp}
      installedMap={installedMap}
      wishlistMap={wishlistMap}
      leaderboard={liveLeaderboard}
      nextRec={nextRec}
      onOpenSlot={goToSlot}
      onBack={()=>setGarageView("garage")}
      onSkipOrphans={()=>{
        // "Skip the orphans" actually skips them: drop every orphaned part from
        // the wishlist. Installed parts are left alone — those are already bought.
        const { rows } = plannerRows(plannerGoal, installedMap, wishlistMap);
        const drop = new Set(rows.filter(r => r.orphaned && !r.installed).map(r => r.slotId));
        setWishlistMap(prev => {
          const next = { ...prev };
          drop.forEach(id => delete next[id]);
          saveBuild(installedMap, next);
          return next;
        });
        track("planner_orphans_skipped", { dropped: drop.size });
      }}
    />
  ) : garageContent;

  // ── TIMES LOG ─────────────────────────────────────────────────────
  // "faster than N% of field" (#4c) — computed over the VERIFIED field, the
  // same population the ranking uses, so the percentile and the board can
  // never disagree. A held run is not compared at all; it is under review.
  // BUG-007: the field is the RANKED rows only, so an unchecked sheet time
  // (no trap to check it against) no longer counts either.
  const verifiedField = boardAll.ranked
    .map(j => Number(j.row.t60130)).filter(Number.isFinite);
  const fieldPercentile = (() => {
    if (!verifiedBest) return null;
    const mine = parseFloat(verifiedBest.time);
    if (!Number.isFinite(mine) || verifiedField.length === 0) return null;
    return Math.round((verifiedField.filter(t => t > mine).length / verifiedField.length) * 100);
  })();

  // ── WHAT SUBMITTING THIS RUN WOULD DO ─────────────────────────────
  // Computed from the form as it stands, against the same verified board and
  // the same plausibility band the rest of the app uses — so the promise made
  // here is the outcome that actually happens.
  // Verified-edits S1: the run being edited, and the measured changes that
  // would turn a verified run into a mismatch (vs the saved run when editing,
  // vs what the screenshot/datalog read when logging a new one).
  const editingRun = editingRunId ? runs.find(r => r.id === editingRunId) || null : null;
  const formChanges = !runFormOpen ? []
    : editingRun ? downgradingChanges(editingRun, runForm)   // BUG-080: also evidence an edit adds
    : changesSinceBaseline(runForm.baseline, runForm);
  const willMismatch = formChanges.length > 0;
  // BUG-088: a video link added to a claim in an edit. Not a downgrade (it
  // stays a claim), but the form says so before save, with an undo.
  const videoClaimAdded = !!editingRun && !willMismatch && videoAddedBy(editingRun, runForm);

  function getRunConsequence() {
    if (!runFormOpen) return null;
    // BUG-098 a: the time lives in the field the form shows for this type.
    const t = formRunTime(runForm);
    const isRoll = runForm.type === "60-130";
    // E2 comes first: no silent downgrade (spec rule 3).
    if (willMismatch) return { tone: "claim", label: E2_LABEL, text: e2Text(formChanges) };
    if (videoClaimAdded) return { tone: "claim", label: VIDEO_CLAIM_E2_LABEL, text: VIDEO_CLAIM_E2_TEXT };
    if (editingRun?.mismatch) {
      return { tone: "claim", label: MISMATCH_LABEL,
        text: "A measured value was changed after it was verified, so this run stays a claim." };
    }
    const proven = !!runForm.datalog || Object.keys(runForm.splits || {}).length > 0
      || (!!runForm.videoUrl && !editingRun?.videoNotEvidence);
    // The 60-130 verdict, the same call the run gets once saved.
    const verdict = isRoll && Number.isFinite(t) ? judgeTime({
      t60130: t,
      mph: runForm.trap ? parseFloat(runForm.trap) : null,
      // The run as it will be saved: no car_snapshot until P0-04, so the
      // same pooled-or-drivetrain offset judgeMyRun will give it afterwards.
      modelTime: likely?.p50 ?? null, offset: offsetForRun({}), timeForTrap,
    }) : null;
    const reason = verdict ? heldReason(verdict, { hp: toWhp(totalHp), range: likelyRange }) : "";

    // BUG-098 a: an edit gets its own lines (Theo), never new-run wording.
    if (editingRun) {
      return editRunConsequence({ hasTime: Number.isFinite(t), isRoll, proven, verdict, reason });
    }

    if (!Number.isFinite(t)) {
      return { tone: "muted", label: "NO TIME YET",
        text: "Attach a datalog or enter a time — a run needs one of the two." };
    }
    if (isRoll) {
      // Held, or unchecked (BUG-036: a claim that won't be placed, never the rank line).
      const c = presaveVerdictConsequence(verdict,
        `${reason}. Saved either way, but it will not rank until it checks out.`);
      if (c) return c;
    }
    if (!proven) {
      return { tone: "claim", label: "▲ WON'T RANK",
        text: "No datalog attached — this saves as a claim and stays off the board." };
    }
    if (!isRoll) {
      // Darrell, 2026-11-30: only 60-130 is checked, so any other type is a claim.
      return { tone: "claim", label: "▲ SAVES AS A CLAIM",
        text: `Only 60–130 runs are checked, so this ${runForm.type} run saves as a claim and won't be placed.` };
    }
    // Which board: the class the build's own turbo puts it in, read the same
    // way every leaderboard row is classified.
    const turboVariant = installedMap.turbo_upgrade
      ? getVariantById("turbo_upgrade", installedMap.turbo_upgrade) : null;
    const classId = lbClassOf({ turbo: turboVariant ? `${turboVariant.brand} ${turboVariant.label}` : "" });
    const cls = LB_CLASSES.find(c => c.id === classId);
    const place = board.ranked.filter(x => Number(x.row.t60130) < t).length + 1;
    return { tone: "ok", label: "WILL RANK",
      text: `Datalog attached — enters the ${cls ? cls.label : "60–130"} board at #${place}.` };
  }

  // ── TIMES · ONE COMPETITIVE SURFACE (#7d) ─────────────────────────
  // My runs · Trap chart · Leaderboard. The board used to live in Builds with
  // its own count; there is one population and one count now.
  const TIMES_SEGMENTS = [
    { id: "runs",  label: "My runs" },
    { id: "trap",  label: "Trap chart" },
    { id: "board", label: "Leaderboard" },
  ];
  const timesSegments = (
    <div className="tm-segs" role="group" aria-label="Times view">
      {TIMES_SEGMENTS.map(s => (
        <button key={s.id} type="button" className={`csbtn tm-seg${timesView===s.id?" on":""}`}
          aria-pressed={timesView===s.id}
          onClick={()=>{ setTimesView(s.id); track("times_view", { view: s.id }); }}>
          {s.label}
        </button>
      ))}
    </div>
  );

  function renderTimes() { return (
    <div className="times-area">
      {/* Save feedback toast */}
      {saveFeedback && (
        <div className="save-toast">{saveFeedback}</div>
      )}
      {/* Verified-edits S1: the edit result is announced politely; a failed
          save is an alert. Both regions stay mounted so they're announced. */}
      <div className="sr-only" role="status" aria-live="polite">{editAnnounce}</div>
      <div role="alert" className={editError ? "draggy-error rf-edit-error" : undefined}>{editError}</div>

      {timesSegments}

      {timesView === "board" ? renderLeaderboard() : timesView === "trap" ? (
        <div className="tm-body">
          <TrapChart leaderboard={boardRows} bestRun60130={verifiedBest} />
        </div>
      ) : (
      <>
      {/* #4c hero: one number, the proof state, and where it puts you. */}
      <div className="tm-hero">
        <div className="tm-hero-left">
          <div className="tm-hero-lbl">Your best</div>
          <div className="tm-hero-row">
            {runsLoading ? (
              <span className="tm-hero-val">…</span>
            ) : verifiedBest ? (
              <span className="tm-hero-val">
                {verifiedBest.time}
                <span className="tm-hero-unit">s</span>
              </span>
            ) : (
              <span className="tm-hero-none">No verified run yet</span>
            )}
          </div>
        </div>
        <div className="tm-hero-right">
          <ProofBadge run={verifiedBest} unchecked={isUncheckedRun(verifiedBest, myCheckCtx)}
            onOpen={id=>{ setActiveTab("times"); setSelectedRunId(id); }} />
          {fieldPercentile != null && (
            <div className="tm-hero-pct">faster than {fieldPercentile}% of field</div>
          )}
        </div>
      </div>

      <div className="tm-body">

      {/* You vs the field, as bands (#4c) — the VERIFIED field, matching the
          ranking and the percentile above it. */}
      <FieldBands
        times={verifiedField}
        mine={verifiedBest ? parseFloat(verifiedBest.time) : null}
      />

      <h2 className="section-title">
        <span>Your runs</span>
        <button className="tm-refresh" title="Refresh runs" aria-label="Refresh runs"
          onClick={()=>loadRuns()}>{runsLoading ? "⟳" : "↺"}</button>
      </h2>

      {runFormOpen && (
        <div className="run-form">
          <h3 className="rf-title" ref={runFormTitleRef} tabIndex={-1}>{editingRun ? "Edit run" : "Log a Run"}</h3>
          {/* Closed-course line (D13). Every run on the board should come from
              somewhere it was legal to make it. Shown before any field, so it
              is read before a time is entered, not after. Wording pending
              counsel review. */}
          <p className="rf-venue">
            Log runs made at a drag strip, a sanctioned roll-race event or a closed course. Never on public roads.
          </p>

          {/* ── DATALOG · REQUIRED TO RANK (#6f) ────────────────────────
              The field the button has always promised. Read in the browser;
              nothing is uploaded. Where the log contains the pull, the time
              and the splits come from it rather than from typing — which is
              the ingest-side answer to a mistyped 60–130 (09). */}
          {editingRun ? (
            // BUG-084 e: only name evidence the run has. A datalog brings its
            // own splits, so splits without a datalog came from a screenshot.
            editingRun.datalog || Object.keys(editingRun.splits || {}).length > 0 ? (
              <p className="rf-edit-evidence">
                {editingRun.datalog
                  ? "The datalog on this run can't be changed here."
                  : "The splits read from this run's Dragy screenshot can't be changed here."}
              </p>
            ) : null
          ) : (<>
          <h3 className="rf-h3">Datalog · required to rank</h3>
          <input type="file" id={`${formUid}-datalog`} className="sr-only"
            accept=".csv,.txt,.log,.tsv,text/csv,text/plain"
            onChange={e => { const f = e.target.files?.[0]; if (f) attachDatalog(f); e.target.value = ""; }} />
          {runForm.datalog ? (
            <div className="dl-card">
              <span className="dl-tick" aria-hidden="true">✓</span>
              <span className="dl-body">
                <span className="dl-name">{runForm.datalog.name}</span>
                <span className="dl-meta">
                  {[
                    `${Math.max(1, Math.round(runForm.datalog.size / 1024))} KB`,
                    runForm.datalog.samples ? `${runForm.datalog.samples} SAMPLES` : null,
                    runForm.datalog.parsed ? `READS ${runForm.datalog.t60130}S 60–130` : "TIME ENTERED BY HAND",
                  ].filter(Boolean).join(" · ")}
                </span>
              </span>
              <label htmlFor={`${formUid}-datalog`} className="dl-replace">Replace</label>
            </div>
          ) : (
            <label htmlFor={`${formUid}-datalog`} className="dl-attach">
              <span aria-hidden="true">↥</span> Attach datalog (.csv / .txt)
            </label>
          )}
          {datalogError && <div className="dl-error" role="alert">{datalogError}</div>}

          {/* Draggy screenshot upload */}
          <div className="draggy-upload-area">
            <input
              type="file" id="draggy-file" accept="image/*"
              style={{display:"none"}}
              onChange={e => { if(e.target.files[0]) parseDraggyScreenshot(e.target.files[0]); e.target.value=""; }}
            />
            {!draggyImage ? (
              <label htmlFor="draggy-file" className="draggy-btn">
                {draggyParsing
                  ? <><span className="draggy-spin">⟳</span> Reading screenshot…</>
                  : <><span>📷</span> Import Draggy Screenshot</>
                }
              </label>
            ) : (
              <div className="draggy-preview">
                <img src={draggyImage} alt="Draggy screenshot" className="draggy-img"/>
                <div className="draggy-preview-actions">
                  <span className="draggy-ok">✓ Times imported — review below</span>
                  <label htmlFor="draggy-file" className="draggy-reupload">Change</label>
                  <button className="draggy-clear" aria-label="Remove imported screenshot" onClick={()=>{setDraggyImage(null);setDraggyError("");}}><span aria-hidden="true">✕</span></button>
                </div>
              </div>
            )}
            {draggyError && <div className="draggy-error">{draggyError}</div>}
          </div>
          </>)}

          <div className="rf-grid">
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-date`}>Date</label>
              <input id={`${formUid}-date`} className="rf-input" type="date" value={runForm.date}
                onChange={e=>setRunForm(p=>({...p,date:e.target.value}))}/>
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-type`}>Run Type</label>
              <select id={`${formUid}-type`} className="rf-input" value={runForm.type}
                onChange={e=>setRunForm(p=>({...p,type:e.target.value}))}>
                <option>60-130</option>
                <option>0-60</option>
                <option>1/8 Mile</option>
                <option>1/4 Mile</option>
                <option>Roll Race</option>
              </select>
            </div>
            {(runForm.type==="60-130"||runForm.type==="Roll Race"||runForm.type==="0-60") && (
              <div className="rf-field">
                <label className="rf-label" htmlFor={`${formUid}-time`}>{runForm.type} Time (s)</label>
                <input id={`${formUid}-time`} className="rf-input" type="number" step="0.01" placeholder="4.96"
                  value={runForm.time} onChange={e=>setRunForm(p=>({...p,time:e.target.value}))}/>
              </div>
            )}
            {(runForm.type==="60-130"||runForm.type==="Roll Race") && (
              <div className="rf-field">
                <label className="rf-label" htmlFor={`${formUid}-mph`}>Exit Speed (mph)</label>
                <input id={`${formUid}-mph`} className="rf-input" type="number" step="0.1" placeholder="145"
                  value={runForm.mph} onChange={e=>setRunForm(p=>({...p,mph:e.target.value}))}/>
              </div>
            )}
            {runForm.type==="1/8 Mile" && (
              <>
                <div className="rf-field">
                  <label className="rf-label" htmlFor={`${formUid}-et8`}>1/8 ET (s)</label>
                  <input id={`${formUid}-et8`} className="rf-input" type="number" step="0.001" placeholder="6.28"
                    value={runForm.et8th} onChange={e=>setRunForm(p=>({...p,et8th:e.target.value}))}/>
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor={`${formUid}-mph8`}>1/8 MPH</label>
                  <input id={`${formUid}-mph8`} className="rf-input" type="number" step="0.1" placeholder="114"
                    value={runForm.mph} onChange={e=>setRunForm(p=>({...p,mph:e.target.value}))}/>
                </div>
              </>
            )}
            {runForm.type==="1/4 Mile" && (
              <>
                <div className="rf-field">
                  <label className="rf-label" htmlFor={`${formUid}-et`}>1/4 ET (s)</label>
                  <input id={`${formUid}-et`} className="rf-input" type="number" step="0.001" placeholder="9.67"
                    value={runForm.et} onChange={e=>setRunForm(p=>({...p,et:e.target.value}))}/>
                </div>
                <div className="rf-field">
                  <label className="rf-label" htmlFor={`${formUid}-trap`}>Trap Speed (mph)</label>
                  <input id={`${formUid}-trap`} className="rf-input" type="number" step="0.1" placeholder="143"
                    value={runForm.trap} onChange={e=>setRunForm(p=>({...p,trap:e.target.value}))}/>
                </div>
              </>
            )}
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-surface`}>Surface</label>
              <select id={`${formUid}-surface`} className="rf-input" value={runForm.surface}
                onChange={e=>setRunForm(p=>({...p,surface:e.target.value}))}>
                <option value="Street">{surfaceLabel("Street")}</option>
                <option>Prepped Strip</option>
                <option>Dragway</option>
                <option>Roll Race</option>
              </select>
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-fuel`}>Fuel</label>
              <input id={`${formUid}-fuel`} className="rf-input" type="text" placeholder="E30, E85, 93 oct…"
                value={runForm.fuel} onChange={e=>setRunForm(p=>({...p,fuel:e.target.value}))}/>
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-tunetype`}>Tune Type</label>
              <select id={`${formUid}-tunetype`} className="rf-input" value={runForm.tuneType}
                onChange={e=>setRunForm(p=>({...p,tuneType:e.target.value}))}>
                <option value="">— not set —</option>
                <option value="OTS">OTS (off-the-shelf)</option>
                <option value="Custom">Custom</option>
              </select>
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-da`}>Density altitude</label>
              <input id={`${formUid}-da`} className="rf-input" type="text" placeholder="-65 ft"
                value={runForm.da} onChange={e=>setRunForm(p=>({...p,da:e.target.value}))}/>
            </div>
            {/* #6f captures air temp alongside DA. It is typed, and it is not
                labelled AUTO or GPS — this build has no sensor behind it, and
                a badge claiming otherwise would be the same class of lie the
                rest of this pass is removing. */}
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-airtemp`}>Air temp</label>
              <input id={`${formUid}-airtemp`} className="rf-input" type="text" placeholder="64 °F"
                value={runForm.airTemp} onChange={e=>setRunForm(p=>({...p,airTemp:e.target.value}))}/>
            </div>
            <div className="rf-field">
              <label className="rf-label" htmlFor={`${formUid}-tires`}>Tires</label>
              <input id={`${formUid}-tires`} className="rf-input" type="text" placeholder="PS4S, ET Street…"
                value={runForm.tires} onChange={e=>setRunForm(p=>({...p,tires:e.target.value}))}/>
            </div>
            <div className="rf-field full">
              <label className="rf-label" htmlFor={`${formUid}-video`}>Video / Slip URL</label>
              <input id={`${formUid}-video`} className="rf-input" type="text" placeholder="https://youtube.com/…"
                value={runForm.videoUrl} onChange={e=>setRunForm(p=>({...p,videoUrl:e.target.value}))}/>
            </div>
            <div className="rf-field full">
              <label className="rf-label" htmlFor={`${formUid}-notes`}>Notes</label>
              <input id={`${formUid}-notes`} className="rf-input" type="text" placeholder="Launch conditions, boost, notes…"
                value={runForm.note} onChange={e=>setRunForm(p=>({...p,note:e.target.value}))}/>
            </div>
          </div>
          {/* ── THE CONSEQUENCE, BEFORE SUBMIT (08 §Flow, 09) ─────────
              Three things a user is entitled to know before they commit: will
              this rank, where does it land, and does the model believe it. The
              last one is the warning-before-submit that 09 asks for under the
              entry-error root cause — after the fact is too late. */}
          {(() => {
            const c = getRunConsequence();
            if (!c) return null;
            return (
              <div className={`rf-cons rf-cons-${c.tone}`} role="status">
                <span className="rf-cons-lbl"><GlyphText text={c.label} /></span>
                <span className="rf-cons-txt">{c.text}</span>
              </div>
            );
          })()}

          <div className={`rf-btns${willMismatch || videoClaimAdded ? " rf-btns-stack" : ""}`}>
            <button className="rf-save" ref={runFormSaveRef} onClick={editingRun ? saveRunEdit : addRun}>
              {willMismatch ? "Save anyway"
                : editingRun ? "Save changes"
                : runForm.datalog || Object.keys(runForm.splits||{}).length ? "Submit run" : "Save run"}
            </button>
            <button className="rf-cancel" onClick={closeRunForm}>Cancel</button>
          </div>
          {/* E2's way back: put the measured values back to what was verified,
              or take the added video link off a claim (BUG-088). */}
          {willMismatch && (
            <button type="button" className="rf-undo" onClick={undoMeasuredChanges}>
              {formChanges.length === 1 && formChanges[0].removed ? VIDEO_REMOVED_UNDO
                : formChanges.some(c => c.removed) ? "Undo these changes"
                : `Undo changes to ${formChanges.length === 1 ? "this value" : "these values"}`}
            </button>
          )}
          {videoClaimAdded && (
            <button type="button" className="rf-undo" onClick={undoMeasuredChanges}>
              Undo the video link
            </button>
          )}
          {/* The claim path exists and is labelled for what it is. */}
          {!editingRun && !runForm.datalog && !Object.keys(runForm.splits||{}).length && !runForm.videoUrl && (
            <button className="rf-claim" onClick={addRun}>
              Save as claim — no datalog, no rank
            </button>
          )}
        </div>
      )}

      {/* ── SORT / FILTER BAR (shared) ── */}
      {runFilterBarJSX}

      {runs.length === 0 && !runFormOpen && (
        <div style={{color:"var(--dim)",fontSize:12,textAlign:"center",padding:"24px 0",lineHeight:1.7}}>
          {runsLoading
            ? <><span style={{display:"inline-block",animation:"spin .8s linear infinite",fontSize:18}}>⟳</span><br/>Loading your runs…</>
            : <>No runs logged yet.<br/>Tap <strong style={{color:"var(--muted)"}}>Log a Run</strong> to record your first Draggy result or strip slip.</>
          }
        </div>
      )}

      {/* ── RUN CARDS (shared) ── */}
      {runCardsJSX}

      {/* #4c puts the CTA at the foot of the list, not above it. */}
      <button className="tm-cta" onClick={()=>{ if (runFormOpen) closeRunForm(); else { setEditError(""); setRunFormOpen(true); } }}>
        {runFormOpen ? "✕ Cancel" : "Log a run — attach datalog"}
      </button>
      </div>
      </>
      )}
    </div>
  ); }

  // ── PROFILE (#7f) ─────────────────────────────────────────────────
  // The tab that used to resolve to the car picker. Identity + stats, the
  // share card, the public page, visibility switches, and the anonymous
  // localStorage account state made explicit rather than implied.
  function renderProfile() {
    const instSlots = Object.entries(installedMap)
      .filter(([, vid]) => !!vid)
      .map(([sid, vid]) => {
        const s = getSlotById(sid);
        return s ? { name: canonicalSlotName(s), brand: getVariantById(sid, vid)?.brand || "" } : null;
      })
      .filter(Boolean);
    const best = verifiedBest;   // BUG-033/038: never a claim, never held
    const fuel = (runs.find(r => r.fuel) || {}).fuel || "—";
    const initials = getInitials(profile.name);
    // Rank is a real placement or nothing — never a placeholder number.
    // NULL IS NOT ZERO (09): quarter-mile-only entries have no 60–130 time, and
    // Number(null) is 0, which would count every one of them as faster than you.
    // BUG-038: the same gate as your board row: a held run has no rank.
    // BUG-007: counted over the board's RANKED rows (boardAll), the same
    // population the board places you in, so held and unchecked sheet rows
    // ahead of you don't push your number down.
    const myRank = myBoardRuns.proven && !myRunVerdict.held
      ? boardAll.ranked.filter(j => Number(j.row.t60130) < parseFloat(myBoardRuns.proven.time)).length + 1
      : null;
    const handle = `${(profile.name || "yourname").toLowerCase().replace(/\s+/g, "_")}/${currentModel.label.toLowerCase().replace(/\s+/g, "-")}`;

    return (
    <div className="profile-area">
      {/* Identity + stats. "Edit car" is a visible 34px chip here and on
          Garage — the header chip was not discoverable (08 §Flow). */}
      <div className="pfx-card">
        <div className="pfx-idrow">
          <div className="pfx-id">
            <div className="pfx-name">{profile.nickname || profile.name || "Your build"}</div>
            <div className="pfx-car">
              {`${profile.year || ""} AUDI ${currentModel.label} · ${currentModel.engine}`.trim().toUpperCase()}
            </div>
          </div>
          <button type="button" className="pfx-editcar" onClick={openSetup}>Edit car</button>
        </div>
        <div className="pfx-stats">
          <span className="pfx-stat">
            <span className="pfx-stat-val pfx-model">{toWhp(totalHp)}</span>
            <span className="pfx-stat-lbl">WHP</span>
          </span>
          <span className="pfx-stat">
            {best || !likelyRange ? (
              <span className="pfx-stat-val pfx-readout">{best ? best.time : "—"}</span>
            ) : (
              <>
                <span className="pfx-stat-val pfx-model pfx-est" aria-hidden="true">{likelyRange.text}</span>
                <span className="sr-only">Estimated 60 to 130 between {likelyRange.lo} and {likelyRange.hi} seconds.</span>
              </>
            )}
            <span className="pfx-stat-lbl">{best ? "60–130" : "60–130 est"}</span>
          </span>
          <span className="pfx-stat">
            <span className={`pfx-stat-val${myRank ? "" : " pfx-none"}`}>{myRank ? `#${myRank}` : "—"}</span>
            <span className="pfx-stat-lbl">Rank</span>
          </span>
          <span className="pfx-stat">
            <span className="pfx-stat-val">{numInst}</span>
            <span className="pfx-stat-lbl">{numInst === 1 ? "Mod" : "Mods"}</span>
          </span>
        </div>
        <button type="button" className="pfx-share" onClick={() => openOwnPublicPage("share_card")}>
          Share my build card
        </button>
      </div>

      {/* ── PUBLIC PAGE ── */}
      <h2 className="pfx-h2">Public page</h2>
      <button type="button" className="pfx-row" onClick={() => openOwnPublicPage("profile_row")}>
        <span className="pfx-row-body">
          <span className="pfx-row-name">theproof.build/@{handle}</span>
          <span className="pfx-row-sub">Preview what others see</span>
        </span>
        <span className="pfx-chev" aria-hidden="true">▸</span>
      </button>

      {/* ── VISIBILITY ── */}
      <h2 className="pfx-h2">Visibility</h2>
      <div className="pfx-switches">
        <button type="button" role="switch" aria-checked={!!profile.public} className="pfx-row"
          onClick={() => {
            const next = { ...profile, public: !profile.public };
            saveProfile(next);
            track("profile_public_toggled", { public: next.public });
          }}>
          <span className="pfx-row-body">
            <span className="pfx-row-name">Show my build publicly</span>
            <span className="pfx-row-sub">appears in Builds discovery</span>
          </span>
          <span className={`pfx-pill${profile.public ? " on" : ""}`} aria-hidden="true"><span className="pfx-thumb" /></span>
        </button>
        <button type="button" role="switch" aria-checked={rankMyRuns} className="pfx-row"
          onClick={() => setRankMyRuns(v => !v)}>
          <span className="pfx-row-body">
            <span className="pfx-row-name">Rank my proven runs</span>
            <span className="pfx-row-sub">datalogged runs only</span>
          </span>
          <span className={`pfx-pill${rankMyRuns ? " on" : ""}`} aria-hidden="true"><span className="pfx-thumb" /></span>
        </button>
      </div>

      {/* ── SHARE CARD ── */}
      <h2 className="pfx-h2">Your share card</h2>
      <div className="sc-wrap">
        <div className="sc-head">
          <div className="sc-av">{initials}</div>
          <div className="sc-namewrap">
            <div className="sc-name">{profile.name || "Your Name"}</div>
            <div className="sc-car">{profile.year} {currentModel.label}{profile.tuner ? ` · ${profile.tuner}` : ""}</div>
          </div>
        </div>
        <div className="sc-stats">
          <div className="sc-stat">
            <div className="sc-stat-val">{best ? `${best.time}s` : "—"}</div>
            <div className="sc-stat-lbl">Best run</div>
          </div>
          <div className="sc-stat">
            <div className="sc-stat-val">{instSlots.length || "—"}</div>
            <div className="sc-stat-lbl">Mods</div>
          </div>
          <div className="sc-stat">
            <div className="sc-stat-val">{fuel}</div>
            <div className="sc-stat-lbl">Fuel</div>
          </div>
        </div>
        {instSlots.length > 0 && (
          <div className="sc-chips">
            {instSlots.map((s,i)=><span key={i} className="sc-chip">{s.name}</span>)}
          </div>
        )}
        {profile.public && (
          <button className="sc-preview" onClick={()=>{
            // The home is theproof.build — proof.build (no "the") is a DIFFERENT
            // domain that nobody owns, so the old string copied a dead link.
            // Scheme included: a bare host doesn't autolink in most chat apps.
            try {
              // share_link_copied only once the clipboard write has succeeded.
              navigator.clipboard?.writeText(`https://theproof.build/@${handle}`)?.then(
                () => track("share_link_copied", { surface: "profile", is_owner: true,
                  has_verified_run: !!verifiedBest, has_build: numInst > 0 }),
                () => {});
              setSaveFeedback("Link copied ✓"); setTimeout(()=>setSaveFeedback(""), 2500);
            } catch { /* clipboard unavailable */ }
          }}>Copy link</button>
        )}
      </div>

      {/* ── ACCOUNT ── */}
      {/* Anonymous localStorage ids mean a build lives on ONE device. Saying so
          is the honest state; the auth migration is a separate project (11 §6). */}
      <h2 className="pfx-h2">Account</h2>
      {authUser ? (
        <div className="pfx-acct pfx-acct-ok">
          <div className="pfx-acct-hd pfx-acct-hd-ok"><span aria-hidden="true">✓</span> SIGNED IN</div>
          <p className="pfx-acct-body">
            Saved to {authUser.email} — your build and runs reload on any device.
          </p>
          <button className="pfx-acct-cta" onClick={()=>sb.auth.signOut()}>Sign out</button>
        </div>
      ) : (
        <div className="pfx-acct">
          <div className="pfx-acct-hd"><Glyph kind="triangle" />THIS DEVICE ONLY</div>
          <p className="pfx-acct-body">
            Your build and runs live on this phone. Clear your browser and they&rsquo;re gone.
          </p>
          {authSent ? (
            <p className="pfx-acct-sent"><span aria-hidden="true">✓</span> Magic link sent — check your email.</p>
          ) : (
            <div className="pfx-acct-form">
              <label className="pf-label" htmlFor={`${formUid}-pemail`}>Email</label>
              <div className="pfx-acct-row">
                <input id={`${formUid}-pemail`} className="pf-input" type="email" placeholder="you@example.com"
                  value={authEmail} onChange={e=>setAuthEmail(e.target.value)}
                  onKeyDown={e=>e.key==="Enter"&&sendMagicLink()} />
                <button className="pfx-acct-cta" onClick={sendMagicLink} disabled={authLoading||!authEmail}>
                  {authLoading ? "Sending…" : "Save to an account"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── DETAILS ── */}
      <h2 className="pfx-h2">Your details</h2>
      <div className="pf-card">
        <div className="pf-grid">
          <div className="pf-field">
            <label className="pf-label" htmlFor={`${formUid}-pname`}>Your name</label>
            <input id={`${formUid}-pname`} className="pf-input" type="text" placeholder="First Last"
              value={profile.name} onChange={e=>setProfile(p=>({...p,name:e.target.value}))}/>
          </div>
          <div className="pf-field">
            <label className="pf-label" htmlFor={`${formUid}-pnick`}>Car nickname</label>
            <input id={`${formUid}-pnick`} className="pf-input" type="text" placeholder="The Beast"
              value={profile.nickname} onChange={e=>setProfile(p=>({...p,nickname:e.target.value}))}/>
          </div>
          <div className="pf-field">
            <label className="pf-label" htmlFor={`${formUid}-pcolor`}>Colour</label>
            <input id={`${formUid}-pcolor`} className="pf-input" type="text" placeholder="Phantom Black"
              value={profile.color} onChange={e=>setProfile(p=>({...p,color:e.target.value}))}/>
          </div>
          <div className="pf-field">
            <label className="pf-label" htmlFor={`${formUid}-ptuner`}>Tuner</label>
            <input id={`${formUid}-ptuner`} className="pf-input" type="text" placeholder="APR, Load Logic…"
              value={profile.tuner} onChange={e=>setProfile(p=>({...p,tuner:e.target.value}))}/>
          </div>
          <div className="pf-field full">
            <label className="pf-label" htmlFor={`${formUid}-pnote`}>Build note</label>
            <input id={`${formUid}-pnote`} className="pf-input" type="text" placeholder="Daily driver | street/strip | track build…"
              value={profile.note} onChange={e=>setProfile(p=>({...p,note:e.target.value}))}/>
          </div>
        </div>
        {/* Year and model are the car, and the car is edited in one place —
            "Edit car" above — so they are not duplicated here. */}
        <button className={`pf-save${profileSaved?" pf-saved":""}`} onClick={()=>saveProfile(profile)}>
          {profileSaved ? "✓ Saved" : "Save profile"}
        </button>
      </div>

      <div className="pf-card pfx-about">
        <div className="pf-title">About Proof.Build</div>
        Proof.Build is a performance build platform for the {PLATFORM.label} community. Configure your current setup, plan your next mods, log your times, and discover what upgrades fit your goals — backed by real community data, real vendor specs, and a verified leaderboard.<br/><br/>
        {aboutPlatformLine(PLATFORM)}<br/>
        Leaderboard data: Real community runs from the {SHEET_SOURCE.name}.<br/>
        Parts data: Verified against SRM, TGK Motorsport, 034 Motorsport, Autotech, IE, ECS, ARM, JXB Performance.<br/><br/>
        <span style={{color:"var(--fill-neutral)"}}>theproof.build</span> · Coming soon
      </div>
    </div>
    );
  }


  // ── COMMUNITY POPULATION (#7e) ────────────────────────────────────
  // "All 4.0T" is the default and never narrows to the user's own model; the
  // other three chips re-rank the SAME population rather than filtering it, so
  // the count on this tab is one number that cannot contradict the board.
  const filteredCommunity = communityBuilds.slice().sort((a, b) => {
    if (buildSort === "like") {
      // #4d: builds running your next part first, then same-model builds.
      // Relevance is the reason to browse, so it outranks the numbers.
      const rel = x => (nextRec && (x.installed_map || {})[nextRec.slot] ? 2 : 0)
        + (profile.car && x.car === profile.car ? 1 : 0);
      const ar = rel(a), br = rel(b);
      if (ar !== br) return br - ar;
    }
    if (buildSort === "fast") {
      // fastest 60-130 first; builds without a time sink to the bottom
      const av = a.bestT60130 ?? Infinity, bv = b.bestT60130 ?? Infinity;
      if (av !== bv) return av - bv;
    }
    return b.modCount - a.modCount;
  });

  // How many published builds share the user's exact model — the number that
  // decides whether "Like yours" has anything to show.
  const sameModelCount = communityBuilds.filter(b => b.car === profile.car).length;
  // One count, derived from what actually renders: published builds plus the
  // board cars that are not already among them.
  const communityCount = communityBuilds.length +
    liveLeaderboard.filter(r =>
      !communityBuilds.some(b => (b.name || "").toLowerCase() === (r.driver || "").toLowerCase())).length;

  // #4e: class filter, then a top slice with the rest folded behind "N MORE"
  // so your own row can be pinned directly beneath it.
  // ── VEHICLE SETUP (#5a) ────────────────────────────────────────────
  // Replaces the old header model strip. Writes go through the existing paths:
  // profile via saveProfile, the tune slot via saveBuild, the goal via
  // setPowerGoal. Fuel is the only new value and follows powerGoal's pattern —
  // a local key, not a schema change.
  function saveVehicle({ year, model, stage, fuel, goal }) {
        saveProfile({ ...profile, car: model, year });
        setPowerGoal(goal);
        try { localStorage.setItem("proof-fuel", fuel); } catch { /* private mode */ }
        // The tune is a real part: selecting a stage fits that ECU slot and
        // clears the others, so inferStage and the build map stay honest.
        setInstalledMap(prev => {
          const next = { ...prev };
          SETUP_STAGES.forEach(s => { if (s.slot) delete next[s.slot]; });
          if (stage.slot) {
            const v = getSlotById(stage.slot)?.variants?.[0];
            if (v) next[stage.slot] = v.id;
          }
          saveBuild(next, wishlistMap);
          return next;
        });
    clearActivationDismissal();
    setSetupDraft({ dirty: false, payload: null });
    track("vehicle_setup_saved", { model, year, stage: stage.id, fuel, goal, platform: PLATFORM.id });
  }

  const setupScreen = (
    <>
      {/* #6g gives the edit its own header: a way back that goes through the
          unsaved-changes check, and an honest "Unsaved" state. */}
      <div className="setup-hdr">
        <button type="button" className="setup-back"
          onClick={()=>leaveSetup(()=>setActiveTab("garage"))}>‹ Garage</button>
        {setupDraft.dirty && <span className="setup-unsaved">Unsaved</span>}
      </div>
      <VehicleSetup
        profile={profile}
        modelId={modelId}
        installedMap={installedMap}
        powerGoal={powerGoal}
        onDraft={setSetupDraft}
        onSave={saveVehicle}
      />
    </>
  );

  // ── HEADER CONTEXT SLUG ────────────────────────────────────────────
  // The mockup gives every screen the same header and varies only this: a
  // bordered chip where it states build state, plain mono text elsewhere.
  // Verbatim per screen — #4a "Stage 2", #4b "Stock", #4c "60–130 MPH",
  // #4d "103 BUILDS", #4e (a datalog-gate claim, dropped by BUG-008), #4f "End-state plan",
  // #5b "2016 S6 · STAGE 2".
  // ── WHAT THIS CAR IS, DERIVED FROM THE BUILD ────────────────────────────
  // The header chip states the tune stage and, once a turbo is fitted, WHICH
  // KIND of turbo — read off the installed product's own class, so swapping a
  // hybrid for a big single changes the chip. Before a turbo exists there is no
  // turbo to name, so it states the end state the build is aimed at instead.
  // Nothing here is a constant: both halves come from state.
  const installedTurboId = installedMap.turbo_upgrade || null;
  const turboClass = installedTurboId
    ? (REC_BIG_SINGLE_TURBOS.has(installedTurboId) ? "Big single"
      : REC_HYBRID_TURBOS.has(installedTurboId)   ? "Big turbo"
      : "Turbo")
    : null;
  const tuneStageName = (() => {
    const s = inferStage(installedMap);
    if (s === "stock") return "Stock";
    if (s === "s1")    return "Stage 1";
    if (s === "s2")    return "Stage 2";
    return "Stage 3";           // a turbo or a custom map is Stage 3 territory
  })();
  const stageLabel = turboClass
    ? `${tuneStageName} · ${turboClass}`
    : `${tuneStageName} · ${goalEnd.label}`;
  // The full picture for assistive tech, where there is no width budget.
  const buildStateLabel = [
    tuneStageName,
    turboClass ? `${turboClass} fitted` : "no turbo upgrade yet",
    `aiming at ${goalEnd.label.toLowerCase()}, ${plannerGoal} hp`,
  ].join(", ");

  const hdrSlug = (() => {
    if (activeTab === "garage" && garageView === "planner")
      return { text: "End-state plan", upper: true };
    if (activeTab === "garage")
      return { text: stageLabel, chip: true, action: openSetup, describe: buildStateLabel };
    if (activeTab === "parts")
      // Parts already carries the ladder, so the slug names the car and the
      // tune step; the turbo class would push this past the header's width.
      return { text: `${profile.year || ""} ${currentModel.label} · ${tuneStageName.toUpperCase()}`.trim(),
               action: openSetup, describe: buildStateLabel };
    // Times owns the board now. BUG-008: the board segment used to read
    // a ✓ datalog-gate claim, but its rows come from the community sheet and we
    // hold no log for any of them, so the slug states the metric, as the
    // other Times segments do. The board's own header line says what ranks.
    if (activeTab === "times")   return { text: "60–130 MPH", lg: true };
    if (activeTab === "builds")
      return { text: `${communityCount} BUILDS`, lg: true };
    if (activeTab === "setup") return { text: "Set up your car", upper: true };
    return { text: "Profile", upper: true };
  })();

  // ── TAB BAR ITEMS (08 §Target nav) ─────────────────────────────────
  // Garage · Parts · Times · Builds · Profile. `board` is gone as a tab: two
  // competitive surfaces with different counts was the largest single source
  // of "this feels strange", so Times absorbed it as a segment and Profile
  // took the freed slot instead of resolving to the car picker.
  const goTab = id => () => leaveSetup(() => {
    setActiveTab(id);
    if (id === "times") setEditErrorAway(null);   // the Times alert takes over
    if (id === "builds" && communityBuilds.length === 0) loadCommunityBuilds();
    track("tab_viewed", { tab: id });
  });
  const NAV_TABS = [
    { id: "garage",  label: "garage",  count: 0,                 onSelect: goTab("garage") },
    { id: "parts",   label: "parts",   count: numInst + numWish, onSelect: goTab("parts")  },
    { id: "times",   label: "times",   count: runs.length,       onSelect: goTab("times")  },
    { id: "builds",  label: "builds",  count: 0,                 onSelect: goTab("builds") },
    { id: "profile", label: "profile", count: 0,                 onSelect: goTab("profile") },
  ];

  // MP-3 → A (P1-20): the board is ranked once (boardAll, above) and a class
  // filter only chooses which rows show, so every row keeps its whole-board
  // rank (gaps visible) and the held and unchecked sets never change with it.
  const board = lbClass === "all"
    ? boardAll
    : filterBoard(boardAll, r => lbClassOf(r) === lbClass);
  const LB_TOP = 3;
  const { shown: lbShown, more: lbMore } = rankedView(board.ranked, { top: LB_TOP, expanded: lbExpanded });

  // ── LEADERBOARD (#7d, third segment of Times) ─────────────────────
  // Moved out of Builds. One competitive surface, one population, one count.
  function renderLeaderboard() { return (
    <div className="lb-area">
      {/* BUG-008 / evidence-labels §4: true for sheet rows and user runs
          alike. No datalog requirement (we hold no log for a sheet row) and
          no catless-downpipe claim (not confirmed for every row). */}
      <div className="lb-req-line">60–130 · AUDI 4.0T</div>
      {/* evidence-labels §4 line 2. True once BUG-007 stopped unchecked rows
          ranking. "HOW WE VERIFY ›" waits for its disclosure; no dead link. */}
      <div className="lb-req-line lb-req-line-2">RANKED = DRAGY, DATALOG OR SHEET TIME THAT PASSES THE CHECK</div>

      {/* Class filters (#4e). Derived from each run's own turbo string, so
          a car lands in a class because of what it runs, not a label. */}
      <div className="lb-filters">
        {LB_CLASSES.map(c => (
          <button key={c.id} className={`csbtn${lbClass===c.id?" on":""}`} aria-pressed={lbClass===c.id}
            onClick={()=>{ setLbClass(c.id); setLbExpanded(false); }}>{c.label}</button>
        ))}
      </div>
      {/* P1-20 / design §5.2: under a filter the ranks are the whole board's,
          so say so. Empty (and zero-height) on "All"; the live region stays
          mounted so the change is announced. */}
      <div className="lb-result" aria-live="polite">
        {lbClass !== "all"
          // Theo: the only break is after the "·". Each half keeps its spaces
          // unbreakable, so a narrow screen never splits "RANKED RUNS" or strands the dot.
          ? [`${board.ranked.length} OF ${boardAll.ranked.length} RANKED RUN${boardAll.ranked.length === 1 ? "" : "S"}`,
             "RANKS ARE FOR THE WHOLE BOARD"].map(h => h.replace(/ /g, "\u00a0")).join("\u00a0· ")
          : ""}
      </div>

      <div className="lb-list">

      {lbShown.map(({ row: run, rank, verdict }) => (
        <button type="button" key={run.driver + run.t60130}
          className={`lb-row${rank === 1 ? " lb-row-top" : ""}`}>
          <span className={`lb-rank${rank === 1 ? " lb-rank-top" : ""}`}>
            {String(rank).padStart(2, "0")}
          </span>
          <span className="lb-mid">
            <span className="lb-name">{run.driver}</span>
            {/* #4e compresses the whole spec into one mono line. */}
            <span className="lb-spec">
              {[run.car, run.tuner, run.fuel, run.supFuel]
                .filter(v => v && v !== "Unknown" && v !== "None")
                .join(" · ").toUpperCase()}
            </span>
            {/* #7d's third line: the conditions the time was set in. */}
            <span className="lb-cond">
              {[run.da ? `DA ${run.da}` : null,
                run.et ? `1/4 ${run.et}${run.mph ? ` @ ${run.mph}` : ""}` : null]
                .filter(Boolean).join(" · ").toUpperCase()}
            </span>
          </span>
          <span className="lb-right">
            <span className="lb-time">{run.t60130}</span>
            {/* BUG-008: a sheet row never gets the verified log chip; we hold no log for it. */}
            <SheetChip held={false} checked={verdict.checked} />
          </span>
        </button>
      ))}

      {/* BUG-027: "N MORE" belongs to the ranked list. It sits right after
          the last visible ranked row, above every unranked group, and it is
          a real control: it reveals ranked #4–#N in place (above the
          unranked rows) and collapses again with SHOW LESS. */}
      {lbMore > 0 && (
        <button type="button" className="lb-more" aria-expanded={lbExpanded}
          onClick={()=>setLbExpanded(v => !v)}>
          <span className="lb-divider-line" aria-hidden="true" />
          <span className="lb-more-lbl">{lbExpanded ? "SHOW LESS" : `${lbMore} MORE RANKED`}</span>
          <span className="lb-divider-line" aria-hidden="true" />
        </button>
      )}

      {/* Your own placement, pinned under the ranked list (#4e), gated on
          evidence — same row shape as the field, outlined in --model-bd, carrying the real gap to the next
          tier up rather than to the bottom of the board. */}
      {myBoardRuns.proven && !myRunVerdict.held ? (() => {
        const mine  = parseFloat(myBoardRuns.proven.time);
        // Placement is measured against VERIFIED entries only, exactly like
        // every other rank on this board. P1-20: the number is the whole-board
        // place (the same one Profile shows); the gap is to the next row up in
        // the list being shown, quoted by its whole-board rank.
        const aheadIdx = board.ranked.filter(x => Number(x.row.t60130) < mine);
        const ahead = aheadIdx.length ? aheadIdx[aheadIdx.length - 1] : null;
        const gap   = ahead ? +(mine - Number(ahead.row.t60130)).toFixed(2) : null;
        const place = boardAll.ranked.filter(x => Number(x.row.t60130) < mine).length + 1;
        return (
          <button type="button" className="lb-row lb-row-you">
            <span className="lb-rank">{String(place).padStart(2, "0")}</span>
            <span className="lb-mid">
              <span className="lb-name">YOU · {(profile.nickname || profile.name || "your build").toUpperCase()}</span>
              <span className="lb-spec">
                {currentModel.label.toUpperCase()} · {stageLabel.toUpperCase()}
                {gap != null ? ` · ${gap}s TO #${ahead.rank}` : " · FASTEST ON THE BOARD"}
              </span>
            </span>
            <span className="lb-right">
              <span className="lb-time">{myBoardRuns.proven.time}</span>
              {/* BUG-084 h: DA is context. The ✓ only stays while it's the DA saved with the run. */}
              {myBoardRuns.proven.da && (
                <span className="lb-da">
                  {fieldEdited(historyFor(myBoardRuns.proven), "da") ? "" : "✓ "}DA {myBoardRuns.proven.da}
                </span>
              )}
            </span>
          </button>
        );
      })() : null}

      {/* Everything below this line carries no rank: unchecked, held and
          no-60–130 rows. A heading so they don't read as ranks #N+1… */}
      {(board.unchecked.length > 0 || board.held.length > 0 || (myBoardRuns.proven && myRunVerdict.held)) && (
        <div className="lb-divider lb-divider-unranked">
          <span className="lb-divider-line" />
          <span className="lb-divider-lbl">NOT RANKED</span>
          <span className="lb-divider-line" />
        </div>
      )}

      {/* ── UNCHECKED ENTRIES (BUG-007, v4 §9.1) ──────────────────────────
          A sheet time with no trap speed: nothing to check it against, so it
          doesn't rank. Shown in claim styling (dashed, uncoloured) with a dash
          for a rank, below the ranked rows, and the ranks close up over it. */}
      {board.unchecked.map(({ row: run }) => (
        <div key={"unchecked-" + run.driver + run.t60130} className="lb-row lb-row-unchecked">
          <span className="lb-rank lb-rank-notime" aria-hidden="true">—</span>
          <span className="lb-mid">
            <span className="lb-name">{run.driver}</span>
            <span className="lb-spec">
              {[run.car, run.tuner, run.fuel, run.supFuel]
                .filter(v => v && v !== "Unknown" && v !== "None")
                .join(" · ").toUpperCase()}
            </span>
            {/* The chip sits in the middle column here, not under the time:
                at 375px a 130px chip in the right column squeezed the spec
                line to a few characters. */}
            <span className="lb-cond lb-cond-unchecked">
              <SheetChip held={false} checked={false} />
            </span>
            <span className="lb-cond">NOT ENOUGH DATA TO CHECK · UNRANKED</span>
          </span>
          <span className="lb-right">
            <span className="lb-time lb-time-unchecked">{run.t60130}</span>
          </span>
        </div>
      ))}

      {/* ── HELD ENTRIES (09) ────────────────────────────────────────────
          Outside the ranking, not outside the list. Dashed, ▲ in place of a
          rank number, ▲ HELD where the SHEET chip would be, and one line saying why.
          Hiding them would read as censorship to whoever posted them; they
          carry no rank, so they displace nobody. */}
      {board.held.map(({ row: run, verdict }) => (
        <button type="button" key={"held-" + run.driver + run.t60130} className="lb-row lb-row-held">
          <span className="lb-rank lb-rank-held" aria-hidden="true"><Glyph kind="triangle" className="glyph-lg" /></span>
          <span className="lb-mid">
            <span className="lb-name">{run.driver}</span>
            <span className="lb-spec">
              {[run.car, run.turbo, run.fuel, run.manifolds]
                .filter(v => v && v !== "Unknown" && v !== "None")
                .join(" · ").toUpperCase()}
            </span>
            <span className="lb-held-why">
              HELD — {run.t60130}s IS OUTSIDE THE VERIFIED BAND
            </span>
          </span>
          <span className="lb-right">
            <span className="lb-time lb-time-held">{run.t60130}</span>
            <SheetChip held sr={null} />
          </span>
          <span className="sr-only">{heldSrText(verdict, { owner: false })}</span>
        </button>
      ))}

      {/* Your own run, held. Same treatment as anyone else's — the band does
          not have a polite exception for the person reading the screen. */}
      {myBoardRuns.proven && myRunVerdict.held && (
        <button type="button" className="lb-row lb-row-held" onClick={()=>{
          setTimesView("runs"); setSelectedRunId(myBoardRuns.proven.id);
        }}>
          <span className="lb-rank lb-rank-held" aria-hidden="true"><Glyph kind="triangle" className="glyph-lg" /></span>
          <span className="lb-mid">
            <span className="lb-name">YOU · {(profile.nickname || profile.name || "your build").toUpperCase()}</span>
            <span className="lb-spec">{currentModel.label.toUpperCase()} · {stageLabel.toUpperCase()}</span>
            <span className="lb-held-why">
              HELD — {myBoardRuns.proven.time}s IS OUTSIDE THE VERIFIED BAND
            </span>
          </span>
          <span className="lb-right">
            <span className="lb-time lb-time-held">{myBoardRuns.proven.time}</span>
            <span className="proof-chip proof-held" aria-hidden="true"><GlyphText text="▲ HELD" /></span>
          </span>
          <span className="sr-only">Held, not ranked. {heldReason(myRunVerdict, { hp: toWhp(totalHp), range: likelyRange })}. Opens the run.</span>
        </button>
      )}

      {/* ── ENTRIES WITH NO 60–130 TIME ──────────────────────────────────
          Real cars with a quarter-mile slip but nothing in THIS metric. They
          have not made an implausible claim, so they are not held; they have
          not made a 60–130 claim either, so they cannot be ranked. Shown
          plainly with what they did run — neither flagged nor quietly dropped. */}
      {board.noTime.length > 0 && (
        <>
          <div className="lb-divider">
            <span className="lb-divider-line" />
            <span className="lb-divider-lbl">NO 60–130 TIME</span>
            <span className="lb-divider-line" />
          </div>
          {board.noTime.map(({ row: run }) => (
            <div key={"nt-" + run.driver} className="lb-row lb-row-notime">
              <span className="lb-rank lb-rank-notime" aria-hidden="true">—</span>
              <span className="lb-mid">
                <span className="lb-name">{run.driver}</span>
                <span className="lb-spec">
                  {[run.car, run.turbo].filter(v => v && v !== "Unknown").join(" · ").toUpperCase()}
                </span>
              </span>
              <span className="lb-right">
                <span className="lb-notime-lbl">1/4 ONLY</span>
                {run.et && <span className="lb-notime-et">{run.et}{run.mph ? ` @ ${run.mph}` : ""}</span>}
              </span>
            </div>
          ))}
        </>
      )}

      {/* The consequence, stated plainly (#4e). */}
      {myBoardRuns.claimCount > 0 && (
        <div className="lb-hidden">
          <Glyph kind="triangle" />{myBoardRuns.claimCount} CLAIMED TIME{myBoardRuns.claimCount!==1?"S":""} HIDDEN — NO DATALOG, NO RANK
        </div>
      )}

      {/* D4-A attribution (evidence-labels §4): where the SHEET rows come
          from. "Remove my name" waits for the P1-03 route; no dead link. */}
      <p className="lb-source">
        SHEET TIMES:{" "}
        <a href={SHEET_SOURCE.url} target="_blank" rel="noopener noreferrer"
          aria-label={`${SHEET_SOURCE.name}, Google Sheet, opens in a new tab`}>
          {SHEET_SOURCE.name.toUpperCase()}<span aria-hidden="true"> ↗</span>
        </a>
      </p>

      <button className="lb-cta" onClick={()=>{ setTimesView("runs"); setRunFormOpen(true); }}>
        Log a run — attach datalog
      </button>
      </div>
    </div>
  ); }

  // ── BUILDS · COMMUNITY DISCOVERY (#7e) ────────────────────────────
  // Discovery only — the leaderboard that used to share this tab now lives in
  // Times. This surface must never read "0 builds" while cars exist, so when
  // nobody has published a build yet it draws the SAME population the board
  // does rather than dead-ending.
  const publishedDrivers = new Set(filteredCommunity.map(b => (b.name || "").toLowerCase()));
  // BUG-022: board order and board verdicts (boardAll), not the stored rank.
  const lbAsBuilds = boardAll.all.filter(j => !publishedDrivers.has((j.row.driver || "").toLowerCase()));
  function renderBuilds() { return (
    <div className="lb-area">
      <div className="cmt-filters">
        <div className="cmt-sort">
          {/* Default is ALL 4.0T, not the user's exact model — filtering to a
              model the community hasn't posted yet is how this tab used to
              dead-end. "Like yours" is opt-in. */}
          <button className={`csbtn${buildSort==="all4"?" on":""}`} aria-pressed={buildSort==="all4"}
            onClick={()=>setBuildSort("all4")}>All {PLATFORM.engine}</button>
          <button className={`csbtn${buildSort==="like"?" on":""}`} aria-pressed={buildSort==="like"}
            onClick={()=>setBuildSort("like")}>Like yours</button>
          <button className={`csbtn${buildSort==="fast"?" on":""}`} aria-pressed={buildSort==="fast"}
            onClick={()=>setBuildSort("fast")}>Fastest</button>
          <button className={`csbtn${buildSort==="mods"?" on":""}`} aria-pressed={buildSort==="mods"}
            onClick={()=>setBuildSort("mods")}>Most mods</button>
        </div>
      </div>

      <div className="cmt-list">
        {/* The user's own build is the first row and an entry point back into
            their Garage (#7e). */}
        <button type="button" className="cmt-mine" onClick={()=>{ setActiveTab("garage"); track("tab_viewed",{tab:"garage"}); }}>
          <span className="cmt-mine-top">
            <span className="cmt-mine-name">Your build · {currentModel.label}</span>
            <span className="cmt-mine-edit">EDIT ›</span>
          </span>
          <span className="cmt-mine-sub">
            {toWhp(totalHp)} WHP · {numInst} MOD{numInst===1?"":"S"} · {profile.public ? "PUBLIC" : "NOT YET PUBLIC"}
          </span>
        </button>

        {communityLoading && <div className="cmt-empty">Loading builds…</div>}

        {/* A genuinely empty model filter states what IS nearby and offers the
            way out, instead of "0 builds". */}
        {!communityLoading && buildSort === "like" && sameModelCount === 0 && (
          <div className="cmt-nearby">
            <div className="cmt-nearby-hd">No {currentModel.label} {PLATFORM.engine} builds yet</div>
            <p className="cmt-nearby-body">
              Showing all {PLATFORM.engine} instead — <strong>{communityCount} build{communityCount===1?"":"s"}</strong> share
              your engine. Post yours and you&rsquo;d be the first {currentModel.label}.
            </p>
            <button className="cmt-publish" onClick={()=>{ setActiveTab("profile"); track("publish_prompt",{from:"builds"}); }}>
              Publish my build
            </button>
          </div>
        )}

        {filteredCommunity.map((b, i) => (
          <CommunityBuildCard key={b.user_id || i} build={b}
            userCar={profile.car}
            nextRec={nextRec}
            onView={()=>openCommunityBuild(b)} />
        ))}

        {/* Same cars as the board. Rendered here so Builds can never claim a
            population of zero while Times lists ten. */}
        {lbAsBuilds.length > 0 && (
          <>
            <h2 className="cmt-sect">From the leaderboard · {lbAsBuilds.length}</h2>
            {lbAsBuilds.map(({ row: r, rank, held, verdict }) => (
              /* Keyed on the driver, not the rank: a quarter-mile-only car has
                 no rank, and `lb-null` would collide across all of them. */
              <button type="button" key={`lb-${r.driver}`} className="cmt-card"
                onClick={()=>{ setActiveTab("times"); setTimesView("board"); track("tab_viewed",{tab:"board"}); }}>
                <span className="cmt-top">
                  <span className="cmt-name">{r.driver} <span className="cmt-car">{r.car}</span></span>
                </span>
                <span className="cmt-summary">
                  {[r.turbo, r.fuel, r.supFuel, r.manifolds, r.dp]
                    .filter(v => v && v !== "Unknown" && v !== "None").join(" · ").toUpperCase()}
                </span>
                {/* A car with only a quarter-mile slip shows the run it actually
                    made. It is not labelled PROVEN on a metric it never ran, and
                    it is not given a board placement it does not hold. */}
                <span className="cmt-stats">
                  {r.t60130 != null ? (
                    <>
                      {/* BUG-050: the time wears the board's colours. A held
                          time is greyed (--text-3), an unchecked sheet time is
                          claim styling (--text-2); only a checked one is white. */}
                      <span className={`cmt-stat${held ? " cmt-stat-held" : !verdict.checked ? " cmt-stat-unchecked" : ""}`}>{r.t60130}<span className="cmt-unit"> s</span></span>
                      {/* BUG-008: the same chip as the board. A sheet row is
                          never "proven": we hold no log for it (v4 §9.1). */}
                      <SheetChip held={held} checked={verdict.checked}
                        sr={held ? heldSrText(verdict, { owner: false }) : undefined} />
                      {rank != null && <span className="cmt-mods">#{rank} on the board</span>}
                    </>
                  ) : (
                    <>
                      <span className="cmt-stat">{r.et}<span className="cmt-unit"> 1/4</span></span>
                      {r.mph != null && <span className="cmt-mods">{r.mph} MPH TRAP</span>}
                    </>
                  )}
                </span>
              </button>
            ))}
          </>
        )}

        {filteredCommunity.length > 0 && (
          <button className="cmt-more" onClick={()=>loadCommunityBuilds()}>More builds</button>
        )}
      </div>
    </div>
  ); }

  // ── PARTS · STAGED LIST (10-parts-picker-staged.md · #8a) ─────────
  // Replaces the category-first parts IA. Every slot is visible, grouped by
  // stage and ranked WITHIN each stage by hp gained — never by price.
  const activeModelId = currentModel.id;

  // Catalog gain for a slot on this model, taken from the product the
  // recommendation engine would actually put first. `null` means the catalog
  // carries no measured delta for this model — the row shows "—" and sorts
  // last. Never guess a number on a screen called the-proof.
  // The row describes the product the recommendation engine would actually put
  // first, so the row and the slot sheet can never show two different answers.
  // Cached for the render — 32 slots is cheap, but not 32 times over.
  const slotPickCache = new Map();
  function slotVariantId(slot) {
    if (selectedMap[slot.id]) return selectedMap[slot.id];
    if (slotPickCache.has(slot.id)) return slotPickCache.get(slot.id);
    const rec = recommendProduct(slot.id,
      { installed: installedMap, wishlist: wishlistMap },
      { modelId: activeModelId, goalHp: powerGoal });
    // Every product gated out for this build (fitment / prerequisite): fall back
    // to the strongest catalog entry rather than variants[0], which is often a
    // "stock" placeholder at $0.
    const id = rec?.recommended?.variantId
      || [...slot.variants].sort((a, b) => (b.hp?.[activeModelId] || 0) - (a.hp?.[activeModelId] || 0))[0]?.id
      || null;
    slotPickCache.set(slot.id, id);
    return id;
  }
  // CRANK — what the catalog stores, and what the enabler classification and
  // the stage-header arithmetic reason about.
  function slotGain(slot) {
    const v = getVariantById(slot.id, slotVariantId(slot));
    if (!v || !v.hp) return null;
    const g = v.hp[activeModelId];
    return Number.isFinite(g) ? g : null;
  }
  // WHP — what the row shows and what the row sorts on. Kept as one value so
  // the displayed figure and the ordering can never disagree.
  function whpGain(slot) {
    const g = slotGain(slot);
    return g === null ? null : toWhpGain(g);
  }
  // Enablers are a dependency lookup over the catalog's own `requires` edges,
  // not a hand-maintained list (10 §"Enablers score zero and must not sink").
  const enablers = enablerMap(SLOTS, slotGain);

  const pathRankOf = slotId => {
    const i = MOD_PATH.findIndex(m => m.slot === slotId);
    return i < 0 ? 99 : i;
  };

  // The sub-line under each row: lib/partsRow.js (pure, unit-tested).
  // Every alternative, shortest names last; SubLine shows the first that fits.
  const subLinesFor = (slot, state) => partsSubLines(slot, state, { getSlotById, getVariantById, toWhpGain });

  function partsRowFor(slot) {
    if (partsCat !== "all" && slot.cat !== partsCat) return null;
    const variantId = slotVariantId(slot);
    const v = variantId ? getVariantById(slot.id, variantId) : null;
    const installed = !!selectedMap[slot.id];
    const enabler = enablers.get(slot.id) || null;
    const { missing } = getDeps(slot.id, selectedMap);
    const runPct = RECOMMENDED_BY_SLOT[slot.id]?.pct ?? null;
    const fuelInert = FUEL_SLOTS.has(slot.id) &&
      !Object.keys(selectedMap).some(k => TUNING_SLOTS.has(k));
    return {
      slotId: slot.id,
      name: canonicalSlotName(slot),
      cat: slot.cat,
      tag: slot.tag || null,
      tagClass: slot.tag ? tagClass(slot.tag) : "",
      variantId,
      price: v ? v.price : null,
      // The number shown IS the number sorted on, in whp. Rounding a positive
      // scale factor is monotonic, so converting cannot reorder the list — it
      // can only tie two adjacent rows (asserted in the unit suite).
      gain: installed ? null : whpGain(slot),
      runPct,
      pathRank: pathRankOf(slot.id),
      installed,
      mark: installed && buildMode === "wishlist" ? "[★]" : null,
      isNext: !installed && nextRec?.slot === slot.id,
      enabler,
      fuelInert,
      subLines: subLinesFor(slot, { variantId, installed, enabler, missing: installed ? [] : missing, runPct, fuelInert }),
    };
  }

  // "You are here" is the group matching the build's current output. A stock
  // build is below Stage 1 and gets -1, so no tier claims it.
  const currentStageIdx = STAGE_INDEX_BY_BUILD_STAGE[inferStage(installedMap)] ?? -1;

  // Group labels are DERIVED — "+100 hp" copied off a mockup would be a number
  // this catalog never produced. Stage 1 and 2 read the gain their own ECU slot
  // delivers on this model; Stage 3 and + are hardware classes, not tune steps.
  function stageGroupLabel(idx) {
    if (idx === STAGE_3)       return "Stage 3 · big turbos";
    if (idx === STAGE_PLUS)    return "+ · beyond big turbos";
    if (idx === STAGE_SUPPORT) return "Supporting · stock";
    const tuneSlot = getSlotById(idx === STAGE_1 ? "ecu_s1" : "ecu_s2");
    const g = tuneSlot ? slotGain(tuneSlot) : null;
    const n = idx + 1;
    return g ? `Stage ${n} · +${toWhpGain(g)} whp` : `Stage ${n}`;
  }

  const stageGroups = groupByStage({
    slots: SLOTS,
    rowFor: partsRowFor,
    currentStage: currentStageIdx,
    sortKey: partsSort,
    collapsed: collapsedStages,
  }).map(g => ({
    ...g,
    currentStage: currentStageIdx,
    label: stageGroupLabel(g.idx),
    // Every group is collapsible; none of them starts collapsed.
    canCollapse: true,
    inside: [...g.cats.map(c => c.toUpperCase()), `TAP TO SEE ALL ${g.total}`].join(" · "),
  }));

  const partsWithToggle = (
    <>
      <div style={{padding:"8px 14px 0",background:"var(--surface)",flexShrink:0}}>
        <div className="mode-toggle">
          <button className={`mtbtn${buildMode==="installed"?" active inst":""}`} aria-pressed={buildMode==="installed"}
            onClick={()=>setBuildMode("installed")}>
            <span className="mtbtn-dot dot-inst"/>
            Installed ({numInst})
          </button>
          <button className={`mtbtn${buildMode==="wishlist"?" active wish":""}`} aria-pressed={buildMode==="wishlist"}
            onClick={()=>setBuildMode("wishlist")}>
            <span className="mtbtn-dot dot-wish"/>
            Wishlist ({numWish})
          </button>
        </div>
      </div>
      <StagedParts
        groups={stageGroups}
        sortKey={partsSort}
        sortAnnounce={sortAnnounce}
        onSort={key => {
          setPartsSort(key);
          const k = SORT_KEYS.find(s => s.id === key);
          setSortAnnounce(`Parts re-ordered by ${k ? k.announce : key}, within each stage group.`);
          track("parts_sorted", { sort: key });
        }}
        onOpenSlot={openSheet}
        onToggleGroup={idx => setCollapsedStages(prev => {
          const next = new Set(prev);
          if (next.has(idx)) next.delete(idx); else next.add(idx);
          return next;
        })}
        categories={[
          { id: "all", label: "All", dot: false },
          ...CATEGORIES.map(c => ({ id: c, label: c, dot: catCounts[c] > 0 })),
        ]}
        activeCat={partsCat}
        onCat={id => { setPartsCat(id); setOpenSlot(null); }}
      />
    </>
  );

  return (
    <div className="app">
      {/* Header (identical on every #4/#5 screen): the wordmark on the left and
          a single per-screen context slug on the right. 402x40, 10px 18px 11px,
          transparent over --bg, one hairline under it. No stat strip, no model
          strip, no profile avatar — the mockup carries none of them. */}
      <header className="header" inert={dialogOpen}>
        {/* The mockup's logo is a TEXT wordmark, not artwork — there is no SVG,
            <img> or background-image in any of the eight #4/#5 headers. It is
            authored as:
              <div style="font-family:'IBM Plex Mono',monospace;font-weight:600;
                          font-size:14px;letter-spacing:.06em;color:#fff">
                the<span style="color:#FF6A16">/</span>proof</div>
            Reproduced verbatim: lowercase "the/proof", plain ASCII solidus
            (U+002F), Mono 600 14px .06em on #FFFFFF with the slash in --action.
            aria-label names the heading outright rather than leaving it to
            name-from-content, which would otherwise be read as "the slash
            proof". A visually-hidden span was tried first and Chrome folded the
            aria-hidden glyphs into the name anyway ("the/proofthe-proof"), so
            the label is set on the heading itself. */}
        {/* The wordmark is the way home. It was a bare <h1> — the one thing
            every app makes clickable, and here it did nothing. The heading
            stays (it is the document's h1) and carries the control inside it,
            so the landmark and the affordance are both real. */}
        <h1 className="logo-h" aria-label="the-proof">
          <button type="button" className="logo" onClick={goHome}
            aria-label="the-proof — go to your garage">
            the<span className="logo-slash">/</span>proof
          </button>
        </h1>
        {hdrSlug.action ? (
          // Where the slug states build state it doubles as the way into setup;
          // elsewhere it is plain text, exactly as the mockup has it.
          <button
            type="button"
            className={`hdr-slug${hdrSlug.chip ? " hdr-slug-chip" : ""}${hdrSlug.tone ? " hdr-slug-" + hdrSlug.tone : ""}${hdrSlug.upper ? " hdr-slug-upper" : ""}${hdrSlug.lg ? " hdr-slug-lg" : ""}`}
            onClick={hdrSlug.action}
            aria-label={`${hdrSlug.describe || hdrSlug.text} — open your car and profile`}
          >{hdrSlug.text}</button>
        ) : (
          <span className={`hdr-slug${hdrSlug.chip ? " hdr-slug-chip" : ""}${hdrSlug.tone ? " hdr-slug-" + hdrSlug.tone : ""}${hdrSlug.upper ? " hdr-slug-upper" : ""}${hdrSlug.lg ? " hdr-slug-lg" : ""}`}>
            {hdrSlug.text}
          </span>
        )}
      </header>

      {/* The hp estimate recomputes on every part change; announce it rather
          than letting the number change silently for screen-reader users. */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {`Estimated ${toWhp(totalHp)} wheel horsepower. `}
        {likelyRange ? `Estimated 60 to 130 between ${likelyRange.lo} and ${likelyRange.hi} seconds.`
          : likely?.none ? "No sourced stock time yet." : ""}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">{likeAnnounce}</div>

      <main className="body" inert={dialogOpen}>
        {/* BUG-097 d: a failed edit save, announced wherever the user is.
            Always mounted, so the alert is read when it fills. */}
        <div role="alert" className={editErrorAway && activeTab !== "times" ? "draggy-error rf-away-error" : undefined}>
          {editErrorAway && activeTab !== "times" && (
            <>
              {editErrorAway.text}
              <button type="button" className="rf-undo" onClick={() => leaveSetup(() => {
                const { runId } = editErrorAway;
                setEditErrorAway(null);
                setActiveTab("times");
                setTimesView("runs");
                track("tab_viewed", { tab: "times" });
                // The form's Save if it holds the changes, else the run's Edit run.
                const inForm = editingRunId === runId;
                requestAnimationFrame(() => (inForm && runFormSaveRef.current
                  ? runFormSaveRef.current : document.getElementById(`edit-run-${runId}`))?.focus());
              })}>Go to Times</button>
            </>
          )}
        </div>
        <ScreenBoundary resetKey={activeTab}>
          {activeTab==="garage" && garageScreen}
          {activeTab==="parts"  && partsWithToggle}
          {activeTab==="times"  && renderTimes()}
          {activeTab==="builds" && renderBuilds()}
          {activeTab==="setup"  && setupScreen}
          {activeTab==="profile"&& renderProfile()}
        </ScreenBoundary>
      </main>

      {/* Part sheet (#5b) — options for one slot, recommended pick first. */}
      {openSlot && (() => {
        const slot = getSlotById(openSlot);
        if (!slot) return null;
        const { missing, conflicts } = getDeps(slot.id, selectedMap);
        const selVarId = selectedMap[slot.id];
        return (
          <PartSheet
            slot={slot}
            rec={recommendProduct(slot.id,
              { installed: installedMap, wishlist: wishlistMap },
              { modelId: activeModelId, goalHp: powerGoal })}
            selVarId={selVarId}
            otherVarId={buildMode==="installed" ? wishlistMap[slot.id] : installedMap[slot.id]}
            buildMode={buildMode}
            modelId={activeModelId}
            likelyGainFor={likelyGainFor}
            likedParts={likedParts}
            likeCounts={likeCounts}
            likesLive={likesLive}
            adminPicks={adminPicks}
            onToggleLike={toggleLike}
            onChoose={pick}
            onInstallFromWishlist={installFromWishlist}
            onTrackBuy={(v, link) => track("affiliate_click", {
              slot: slot.id, variant: v.id, brand: v.brand, price: v.price,
              vendor_domain: link.vendorDomain, placement: link.placement,
              tagged: link.tagged, platform: PLATFORM.id,
            })}
            onClose={closeSheet}
            missing={selVarId ? missing : []}
            conflicts={selVarId ? conflicts : []}
            missingRecs={selVarId ? slot.recommends.filter(r=>!Object.keys(selectedMap).includes(r)) : []}
            fuelInert={FUEL_SLOTS.has(slot.id) &&
              !Object.keys(selectedMap).some(k => TUNING_SLOTS.has(k))}
            extras={slot.id === "ecu_custom" ? (
              <>
                <TuneComparison runs={runs.filter(r => !isUncheckedRun(r, myCheckCtx))} />
                <CustomFeatures value={customFeatures} onChange={setCustomFeatures} />
              </>
            ) : null}
          />
        );
      })()}

      {/* Public page sheet — own profile preview */}
      {showPublicPage && (
        <PublicPageSheet
          profile={profile}
          installedMap={installedMap}
          bestRun60130={verifiedBest}
          runs={runs}
          board={liveLeaderboard}
          onClose={()=>setShowPublicPage(false)}
          onLinkCopied={()=>track("share_link_copied", { surface: "public_sheet", is_owner: true,
            has_verified_run: !!verifiedBest, has_build: numInst > 0 })}
        />
      )}

      {/* Community build sheet — tapped from Builds view */}
      {viewedBuild && (
        <PublicPageSheet
          profile={viewedBuild}
          installedMap={viewedBuild.installed_map || {}}
          bestRun60130={viewedBuild.bestT60130 != null ? { time: viewedBuild.bestT60130 } : null}
          runs={viewedBuild.runs || []}
          board={liveLeaderboard}
          onClose={()=>setViewedBuild(null)}
          onLinkCopied={()=>track("share_link_copied", { surface: "public_sheet", is_owner: false,
            has_verified_run: viewedBuild.bestT60130 != null,
            has_build: Object.values(viewedBuild.installed_map || {}).some(Boolean) })}
        />
      )}

      {/* Edit run over a new-run draft (BUG-084 c) — never a silent discard. */}
      {pendingEditRun && (
        <DiscardDraftDialog
          editingDate={pendingEditRun.fromDate}
          onCancel={() => setPendingEditRun(null)}
          onKeep={() => {
            setPendingEditRun(null);
            // BUG-097 b: back to the draft or edit, open, with focus on its
            // heading. After the dialog's own focus restore, as below.
            setTimeout(() => {
              setRunFormOpen(true);
              setTimesView("runs");
              requestAnimationFrame(() => runFormTitleRef.current?.focus());
            }, 0);
          }}
          onDiscard={() => {
            const { run } = pendingEditRun;
            setPendingEditRun(null);
            // After the dialog's own focus restore, so the form title wins.
            setTimeout(() => startEditRun(run), 0);
          }}
        />
      )}

      {/* Unsaved vehicle changes (#6g) — never a silent discard. */}
      {pendingLeave && (
        <UnsavedDialog
          summary={(() => {
            const p = setupDraft.payload;
            const to = p ? (MODELS.find(m => m.id === p.model)?.label || p.model) : "";
            const from = currentModel.label;
            return p && p.model !== profile.car
              ? `You switched ${from} → ${to} but haven't saved. Leaving now keeps your car as a ${profile.year || ""} ${from}.`.replace(/\s+/g, " ")
              : `You changed your car setup but haven't saved. Leaving now keeps it as it was.`;
          })()}
          onSaveAndLeave={()=>{
            if (setupDraft.payload) saveVehicle(setupDraft.payload);
            const go = pendingLeave; setPendingLeave(null); go?.();
            track("vehicle_setup_leave", { choice: "save" });
          }}
          onKeepEditing={()=>{ setPendingLeave(null); track("vehicle_setup_leave", { choice: "keep" }); }}
          onDiscard={()=>{
            setSetupDraft({ dirty: false, payload: null });
            const go = pendingLeave; setPendingLeave(null); go?.();
            track("vehicle_setup_leave", { choice: "discard" });
          }}
        />
      )}

      {isAdminMode && !showAdminPanel && (
        <button className="admin-fab" onClick={()=>setShowAdminPanel(true)}><span aria-hidden="true">⚙</span> Admin</button>
      )}
      {showAdminPanel && (
        <AdminPanel adminPicks={adminPicks} onSetPick={saveAdminPick} onClose={()=>{
          setShowAdminPanel(false);
          // The FAB unmounts while the panel is open, so useDialog has no node to
          // restore to. Re-focus it once it comes back rather than dropping the
          // keyboard user on <body>.
          setTimeout(()=>document.querySelector(".admin-fab")?.focus(), 0);
        }} />
      )}

      {/* Tab bar (08 §Target nav). Five lowercase mono labels, no icons —
          uppercased in CSS so the rendered text matches the mockup while the
          source stays the spec's `garage · parts · times · builds · profile`.
          Vehicle setup is a Garage sub-view, not a tab, so it keeps Garage lit
          rather than leaving the bar with nothing current. */}
      <nav className="bottom-nav" aria-label="Primary" inert={dialogOpen}>
        {NAV_TABS.map(t => {
          const current = t.id === "garage"
            ? (activeTab === "garage" || activeTab === "setup")
            : activeTab === t.id;
          return (
            <button
              key={t.id}
              className={`bnav${current ? " active" : ""}`}
              aria-current={current ? "page" : undefined}
              aria-label={t.count > 0 ? `${t.label}, ${t.count} items` : undefined}
              onClick={t.onSelect}
            >
              {t.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
