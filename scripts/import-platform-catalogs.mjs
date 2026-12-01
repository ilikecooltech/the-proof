#!/usr/bin/env node
// ── npm run import:catalogs [-- --check] [dir] ──────────────────────────────
// Regenerates src/platforms/{id}/ for the nine hidden platforms from the
// research JSON in scripts/platform-catalogs/ (Marcus's files, copied in
// unchanged). Rules and the mapping live in ./platform-import.mjs.
//
// Re-import after a new research pass: copy the new JSON over the old files,
// run this, read the report it prints, run `npm test`.
//
// --check  write nothing; exit 1 if any generated file would change.
// A file that is not valid JSON stops the run with its name and the parser's
// message (fix syntax only, never values).

import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { importCatalog, HIDDEN_IDS } from "./platform-import.mjs";
import { AUDI_40T } from "../src/platforms/audi-40t/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const check = args.includes("--check");
const dir = resolve(args.find(a => !a.startsWith("--")) || join(here, "platform-catalogs"));
const out = join(here, "../src/platforms");
const norm = s => s.replace(/\r\n/g, "\n");

let changed = 0;
for (const id of HIDDEN_IDS) {
  const file = join(dir, `${id}.json`);
  let json;
  try { json = JSON.parse(readFileSync(file, "utf8")); }
  catch (e) { console.error(`${id}.json: ${e.message}`); process.exit(1); }
  const { files, report } = importCatalog(json, `${id}.json`, AUDI_40T.loss.awd);
  const folder = join(out, id);
  if (!check) mkdirSync(folder, { recursive: true });
  for (const [name, text] of Object.entries(files)) {
    const path = join(folder, name);
    const same = existsSync(path) && norm(readFileSync(path, "utf8")) === text;
    if (same) continue;
    changed++;
    if (check) console.error(`out of date: src/platforms/${id}/${name}`);
    else writeFileSync(path, text);
  }
  const c = report.counts;
  console.log(`\n${id}: ${c.models} models · ${c.slots} slots · ${c.variants}/${c.sourceVariants} variants · ${c.linked} linked`);
  for (const [k, list] of Object.entries(report)) {
    if (!Array.isArray(list) || !list.length) continue;
    console.log(`  ${k} (${list.length})`);
    for (const line of list) console.log(`    - ${line}`);
  }
}
if (check && changed) { console.error(`\n${changed} generated file(s) out of date: run npm run import:catalogs`); process.exit(1); }
console.log(check ? "\nAll generated files are up to date." : `\n${changed} file(s) written.`);
