// QA harness: serves the DEMO entry (offline Supabase/PostHog stubs, no .env)
// from this folder, with axe-core loaded. Run from the repo root:
//   npx vite --config outputs/team/qa/harness/vite.qa.config.mjs
import demo from "../../../../vite.demo.config.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../..");
export default {
  ...demo,
  root: here,
  envDir: path.join(repo, "demo"),
  plugins: demo.plugins.filter(p => p && p.name !== "demo-single-file"),
  server: { port: 5180, strictPort: true, host: "localhost", fs: { allow: [repo] } },
};
