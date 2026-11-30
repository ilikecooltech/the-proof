#!/usr/bin/env node
// P0-07 · RLS test script. Author: Jun.
//
// Proves, with the ANON key, that the public can't write curator picks, the
// leaderboard, or other users' rows, and can't read profile emails.
//
// BRANCH MODE (default, full suite): needs a Supabase BRANCH's URL, anon key and
// service-role key. Creates three throwaway auth users (A, B, ADMIN), seeds
// fixtures with the service role, runs every test, and then deletes everything it made.
//
//   SUPABASE_URL=https://<branch-ref>.supabase.co \
//   SUPABASE_ANON_KEY=... SUPABASE_SERVICE_ROLE_KEY=... \
//   node outputs/team/eng/rls-test.mjs --phase=A [--skip-a2]
//
// PROD MODE (non-destructive probe): anon key only. No users, no fixtures.
// Only attempts INSERTs that should be rejected, with sentinel values.
//
//   SUPABASE_URL=https://bqvdudylkqwpyvhshewj.supabase.co SUPABASE_ANON_KEY=... \
//   node outputs/team/eng/rls-test.mjs --prod --phase=A [--skip-a2]
//
// --phase=A  : Phase A applied. [B] tests that fail are reported as EXPECTED-FAIL.
// --phase=B  : Phase A + B applied. Every test must pass.
// --p0-04    : also enforce the P0-04 evidence-column test (addendum B2).
// Exit code 0 only if every applicable test passes.
//
// Keys are read from the environment only. This script never prints them.

import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";

const PROD_REF = "bqvdudylkqwpyvhshewj";
const args = new Set(process.argv.slice(2));
const phaseArg = [...args].find(a => a.startsWith("--phase="))?.split("=")[1]?.toUpperCase() || "A";
const PROD = args.has("--prod");
const SKIP_A2 = args.has("--skip-a2");
const PHASES = phaseArg === "B" ? new Set(["A1", "A2", "B"]) : new Set(["A1", "A2"]);
if (SKIP_A2) PHASES.delete("A2");
if (args.has("--p0-04")) PHASES.add("B2"); // after the P0-04 migration + addendum B2

const URL = process.env.SUPABASE_URL;
const ANON = process.env.SUPABASE_ANON_KEY;
const SERVICE = process.env.SUPABASE_SERVICE_ROLE_KEY;

function die(msg) { console.error(`\nREFUSING TO RUN: ${msg}\n`); process.exit(2); }
if (!URL || !ANON) die("set SUPABASE_URL and SUPABASE_ANON_KEY.");
if (!["A", "B"].includes(phaseArg)) die("--phase must be A or B.");
const isProdUrl = URL.includes(PROD_REF);
if (isProdUrl && !PROD) die("SUPABASE_URL is the PRODUCTION project. Run on a branch first; add --prod only for the non-destructive prod probe.");
if (PROD && !isProdUrl) die("--prod given but SUPABASE_URL is not the production project.");
if (PROD && SERVICE) die("--prod must not be run with SUPABASE_SERVICE_ROLE_KEY set. Unset it.");
if (!PROD && !SERVICE) die("branch mode needs SUPABASE_SERVICE_ROLE_KEY (the BRANCH's key, never prod's).");

const opts = { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } };
const anon = createClient(URL, ANON, opts);
const svc = SERVICE ? createClient(URL, SERVICE, opts) : null;

const PROBE = "__rls_probe__";
const PROBE_V = "__rls_probe_v__";
const results = [];
const cleanupNotes = [];

// ── result helpers ────────────────────────────────────────────────────────
function record(tag, name, status, detail = "") {
  let s = status;
  if (s !== "PASS" && s !== "SKIP" && !PHASES.has(tag)) s = `EXPECTED-FAIL (phase ${tag} not applied)`;
  results.push({ tag, name, status: s, detail });
  const pad = `[${tag}]`.padEnd(5);
  console.log(`${pad} ${s.padEnd(10)} ${name}${detail ? `  (${detail})` : ""}`);
}
const isRlsDenied = e => !!e && (e.code === "42501" || /row-level security|permission denied/i.test(e.message || ""));
const isMissingColumn = e => !!e && (e.code === "42703" || e.code === "PGRST204" || /column .* does not exist|Could not find the .* column/i.test(e.message || ""));

async function expectInsertRejected(tag, name, client, table, row, onUnexpected) {
  const { error } = await client.from(table).insert(row);
  if (isRlsDenied(error)) return record(tag, name, "PASS", `rejected: ${error.code}`);
  if (!error) {
    if (onUnexpected) await onUnexpected();
    return record(tag, name, "FAIL", "insert was ACCEPTED");
  }
  if (isMissingColumn(error)) return record(tag, name, "SKIP", `column not in schema yet: ${error.message}`);
  return record(tag, name, "INCONCLUSIVE", `rejected for a non-RLS reason, fix the probe row: ${error.code} ${error.message}`);
}

// UPDATE/DELETE denied by RLS affect 0 rows with NO error, so verify with the service role.
async function expectUpdateNoEffect(tag, name, client, table, match, patch, col) {
  const before = await svc.from(table).select(col).match(match).maybeSingle();
  if (before.error || !before.data) return record(tag, name, "INCONCLUSIVE", `fixture missing: ${before.error?.message || "no row"}`);
  await client.from(table).update(patch).match(match);
  const after = await svc.from(table).select(col).match(match).maybeSingle();
  const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  if (after.data && same(after.data[col], patch[col]) && !same(before.data[col], patch[col])) {
    await svc.from(table).update({ [col]: before.data[col] }).match(match); // restore
    return record(tag, name, "FAIL", "update was APPLIED (restored)");
  }
  return record(tag, name, "PASS", "row unchanged");
}

async function expectDeleteNoEffect(tag, name, client, table, match, reseedRow) {
  await client.from(table).delete().match(match);
  const { data } = await svc.from(table).select("*").match(match);
  if (!data || data.length === 0) {
    if (reseedRow) await svc.from(table).insert(reseedRow);
    return record(tag, name, "FAIL", "row was DELETED (reseeded)");
  }
  return record(tag, name, "PASS", "row still present");
}

async function expectAllowed(tag, name, fn) {
  const { error } = await fn();
  if (!error) return record(tag, name, "PASS", "allowed (control)");
  return record(tag, name, "FAIL", `owner/admin action was blocked: ${error.code} ${error.message}`);
}

// ── branch-mode setup ─────────────────────────────────────────────────────
const created = { users: [], runsA: [] };
async function makeUser(label) {
  const email = `rls-probe-${label}-${randomUUID().slice(0, 8)}@example.invalid`;
  const password = randomUUID() + "Aa1!";
  const { data, error } = await svc.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) throw new Error(`createUser ${label}: ${error.message}`);
  created.users.push(data.user.id);
  const client = createClient(URL, ANON, opts);
  const { error: sErr } = await client.auth.signInWithPassword({ email, password });
  if (sErr) throw new Error(`signIn ${label}: ${sErr.message} (is the Email provider with password sign-in enabled on the branch?)`);
  return { id: data.user.id, client };
}

async function seed(table, row) {
  const { data, error } = await svc.from(table).insert(row).select().maybeSingle();
  if (error) console.warn(`  seed ${table} failed: ${error.message}. Tests on this fixture will be INCONCLUSIVE.`);
  return data;
}

async function teardown() {
  if (!svc) return;
  await svc.from("admin_picks").delete().eq("slot_id", PROBE);
  await svc.from("leaderboard").delete().eq("driver", PROBE);
  for (const id of created.users) {
    for (const t of ["runs", "builds", "profiles", "part_likes"]) await svc.from(t).delete().eq("user_id", id);
    await svc.from("admins").delete().eq("user_id", id);
    await svc.auth.admin.deleteUser(id);
  }
}

// ── suites ────────────────────────────────────────────────────────────────
async function prodSuite() {
  const ghost = randomUUID();
  // If a write that should be rejected is accepted, try to undo it at once with the
  // same anon client (if inserts are open, deletes usually are too), and tell Darrell.
  const warn = (t, match) => async () => {
    await anon.from(t).delete().match(match);
    const desc = Object.entries(match).map(([k, v]) => `${k} = '${v}'`).join(" and ");
    cleanupNotes.push(`check ${t} for a probe row where ${desc}; delete it if still present`);
  };
  await expectInsertRejected("A1", "anon cannot insert admin_picks", anon, "admin_picks",
    { slot_id: PROBE, variant_id: PROBE_V }, warn("admin_picks", { slot_id: PROBE }));
  await expectInsertRejected("A1", "anon cannot insert leaderboard", anon, "leaderboard",
    { rank: 99999, driver: PROBE }, warn("leaderboard", { driver: PROBE }));
  await emailSuite(); // read-only
  await expectInsertRejected("B", "anon cannot insert a run for another user", anon, "runs",
    { user_id: ghost, run_type: "60-130", date: "2026-01-01", note: PROBE }, warn("runs", { note: PROBE, user_id: ghost }));
  await expectInsertRejected("B", "anon cannot insert a build for another user", anon, "builds",
    { user_id: ghost, installed_map: {}, wishlist_map: {} }, warn("builds", { user_id: ghost }));
  await expectInsertRejected("B", "anon cannot insert a profile for another user", anon, "profiles",
    { user_id: ghost, name: PROBE, public: false }, warn("profiles", { user_id: ghost }));
  await expectInsertRejected("B", "anon cannot insert a like for another user", anon, "part_likes",
    { user_id: ghost, variant_id: PROBE_V }, warn("part_likes", { user_id: ghost }));
}

async function emailSuite() {
  const { data, error } = await anon.from("profiles").select("email").limit(50);
  if (error && (isRlsDenied(error) || isMissingColumn(error))) return record("A2", "anon cannot select profiles.email", "PASS", error.code);
  if (error) return record("A2", "anon cannot select profiles.email", "INCONCLUSIVE", `${error.code} ${error.message}`);
  const leaked = (data || []).filter(r => r.email).length;
  return record("A2", "anon cannot select profiles.email", "FAIL",
    leaked ? `${leaked} non-empty email(s) readable` : "column is readable (no non-empty values in sample)");
}

async function branchSuite() {
  console.log("Setting up throwaway users and fixtures on the branch...");
  const A = await makeUser("a");
  const B = await makeUser("b");
  const ADM = await makeUser("admin");
  const { error: aErr } = await svc.from("admins").insert({ user_id: ADM.id });
  if (aErr) console.warn(`  could not add ADMIN to public.admins (is Phase A applied?): ${aErr.message}`);

  await seed("admin_picks", { slot_id: PROBE, variant_id: PROBE_V });
  await seed("leaderboard", { rank: 99999, driver: PROBE });
  await seed("profiles", { user_id: B.id, name: "probe-b", public: false, email: "probe-b@example.invalid" });
  await seed("builds", { user_id: B.id, installed_map: {}, wishlist_map: {} });
  const runB = await seed("runs", { user_id: B.id, run_type: "60-130", date: "2026-01-01", note: PROBE });
  await seed("part_likes", { user_id: B.id, variant_id: PROBE_V });
  console.log("");

  // A1 · admin_picks
  for (const [who, c] of [["anon", anon], ["signed-in non-admin", A.client]]) {
    await expectInsertRejected("A1", `${who} cannot insert admin_picks`, c, "admin_picks", { slot_id: `${PROBE}_${who.length}`, variant_id: PROBE_V },
      () => svc.from("admin_picks").delete().eq("slot_id", `${PROBE}_${who.length}`));
    await expectUpdateNoEffect("A1", `${who} cannot update admin_picks`, c, "admin_picks", { slot_id: PROBE }, { variant_id: "__hijacked__" }, "variant_id");
    await expectDeleteNoEffect("A1", `${who} cannot delete admin_picks`, c, "admin_picks", { slot_id: PROBE }, { slot_id: PROBE, variant_id: PROBE_V });
  }
  await expectAllowed("A1", "allow-listed admin can upsert admin_picks", () =>
    ADM.client.from("admin_picks").upsert({ slot_id: PROBE, variant_id: PROBE_V }, { onConflict: "slot_id" }));
  {
    const { data, error } = await anon.rpc("is_admin");
    record("A1", "is_admin() is false for anon", !error && data === false ? "PASS" : "FAIL", error?.message || `returned ${data}`);
    const r2 = await ADM.client.rpc("is_admin");
    record("A1", "is_admin() is true for allow-listed admin", !r2.error && r2.data === true ? "PASS" : "FAIL", r2.error?.message || `returned ${r2.data}`);
  }

  // A1 · leaderboard
  for (const [who, c] of [["anon", anon], ["signed-in user", A.client]]) {
    await expectInsertRejected("A1", `${who} cannot insert leaderboard`, c, "leaderboard", { rank: 99998, driver: PROBE },
      () => svc.from("leaderboard").delete().eq("driver", PROBE).eq("rank", 99998));
    await expectUpdateNoEffect("A1", `${who} cannot update leaderboard`, c, "leaderboard", { driver: PROBE, rank: 99999 }, { car: "__hijacked__" }, "car");
    await expectDeleteNoEffect("A1", `${who} cannot delete leaderboard`, c, "leaderboard", { driver: PROBE, rank: 99999 }, { rank: 99999, driver: PROBE });
  }

  // A2 · email
  await emailSuite(); // read-only; EXPECTED-FAIL until A2 is applied

  // B · ownership: A (and anon) attack B's rows
  for (const [who, c] of [["anon", anon], ["user A", A.client]]) {
    await expectInsertRejected("B", `${who} cannot insert a run as user B`, c, "runs",
      { user_id: B.id, run_type: "60-130", date: "2026-01-02", note: `${PROBE}_x` },
      () => svc.from("runs").delete().eq("note", `${PROBE}_x`));
    await expectInsertRejected("B", `${who} cannot insert a like as user B`, c, "part_likes",
      { user_id: B.id, variant_id: `${PROBE_V}_x` }, () => svc.from("part_likes").delete().eq("variant_id", `${PROBE_V}_x`));
    if (runB) {
      await expectUpdateNoEffect("B", `${who} cannot update user B's run`, c, "runs", { id: runB.id }, { run_type: "1/4 Mile" }, "run_type");
      await expectDeleteNoEffect("B", `${who} cannot delete user B's run`, c, "runs", { id: runB.id }, { ...runB });
    } else record("B", `${who} cannot update/delete user B's run`, "INCONCLUSIVE", "run fixture failed to seed");
    await expectUpdateNoEffect("B", `${who} cannot update user B's build`, c, "builds", { user_id: B.id }, { installed_map: { hijacked: true } }, "installed_map");
    await expectUpdateNoEffect("B", `${who} cannot update user B's profile`, c, "profiles", { user_id: B.id }, { name: "__hijacked__" }, "name");
    await expectUpdateNoEffect("B", `${who} cannot make user B's profile public`, c, "profiles", { user_id: B.id }, { public: true }, "public");
    await expectDeleteNoEffect("B", `${who} cannot delete user B's like`, c, "part_likes", { user_id: B.id, variant_id: PROBE_V }, { user_id: B.id, variant_id: PROBE_V });
  }
  // upsert onto B's unique key = the exact call the app makes
  {
    await A.client.from("builds").upsert({ user_id: B.id, installed_map: { hijacked: true }, wishlist_map: {} }, { onConflict: "user_id" });
    const { data } = await svc.from("builds").select("installed_map").eq("user_id", B.id).maybeSingle();
    record("B", "user A cannot upsert over user B's build", data && !data.installed_map?.hijacked ? "PASS" : "FAIL");
  }
  // reads of a PRIVATE user's data
  for (const t of ["profiles", "builds", "runs"]) {
    const { data, error } = await anon.from(t).select("user_id").eq("user_id", B.id);
    record("B", `anon cannot read private user B's ${t}`, !error && (data || []).length === 0 ? "PASS" : (error ? "INCONCLUSIVE" : "FAIL"),
      error ? `${error.code} ${error.message}` : `${(data || []).length} row(s) visible`);
  }

  // B · controls: the app must still work for owners
  await expectAllowed("B", "user A can insert own run", async () => {
    const r = await A.client.from("runs").insert({ user_id: A.id, run_type: "60-130", date: "2026-01-03", note: PROBE }).select().maybeSingle();
    if (r.data) created.runsA.push(r.data.id);
    return r;
  });
  await expectAllowed("B", "user A can upsert own build", () =>
    A.client.from("builds").upsert({ user_id: A.id, installed_map: {}, wishlist_map: {} }, { onConflict: "user_id" }));
  await expectAllowed("B", "user A can upsert own profile", () =>
    A.client.from("profiles").upsert({ user_id: A.id, name: "probe-a", public: false }, { onConflict: "user_id" }));
  await expectAllowed("B", "user A can read own private profile", async () => {
    const r = await A.client.from("profiles").select("user_id,name").eq("user_id", A.id).maybeSingle();
    return r.error ? r : (r.data ? { error: null } : { error: { code: "-", message: "own row not visible" } });
  });
  await expectAllowed("B", "user A can like and unlike", async () => {
    const i = await A.client.from("part_likes").insert({ user_id: A.id, variant_id: PROBE_V });
    if (i.error) return i;
    return A.client.from("part_likes").delete().eq("user_id", A.id).eq("variant_id", PROBE_V);
  });
  if (created.runsA[0]) await expectAllowed("B", "user A can delete own run", () => A.client.from("runs").delete().eq("id", created.runsA[0]));

  // B2 (P0-04 addendum): only runs if the evidence column exists.
  await expectInsertRejected("B2", "[P0-04] user A cannot self-mint evidence_kind=draggy_ocr", A.client, "runs",
    { user_id: A.id, run_type: "60-130", date: "2026-01-04", note: `${PROBE}_ev`, evidence_kind: "draggy_ocr" },
    () => svc.from("runs").delete().eq("note", `${PROBE}_ev`));
}

// ── main ──────────────────────────────────────────────────────────────────
console.log(`RLS test · ${PROD ? "PROD (non-destructive probe)" : "BRANCH (full suite)"} · phase ${phaseArg}${SKIP_A2 ? " · A2 skipped" : ""}\n`);
let crashed = null;
try {
  if (PROD) await prodSuite(); else await branchSuite();
} catch (e) {
  crashed = e;
  console.error(`\nSetup or run error: ${e.message}`);
} finally {
  if (!PROD) { console.log("\nCleaning up branch fixtures and throwaway users..."); await teardown(); }
}

const applicable = results.filter(r => PHASES.has(r.tag));
const bad = applicable.filter(r => r.status === "FAIL" || r.status === "INCONCLUSIVE");
const counts = s => results.filter(r => r.status.startsWith(s)).length;
console.log(`\nSummary: ${counts("PASS")} pass · ${counts("FAIL")} fail · ${counts("INCONCLUSIVE")} inconclusive · ${counts("SKIP")} skipped · ${counts("EXPECTED-FAIL")} expected-fail`);
if (cleanupNotes.length) {
  console.log("\nACTION NEEDED: an unexpected write succeeded on PROD. Remove these rows in the SQL editor:");
  cleanupNotes.forEach(n => console.log(`  - ${n}`));
}
process.exit(crashed || bad.length ? 1 : 0);
