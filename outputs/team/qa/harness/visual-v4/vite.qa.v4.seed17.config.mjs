// QA harness variant (Sofia, BUG-007/008 re-test): same as vite.qa.v4.config.mjs, but the
// stubbed `leaderboard` table serves the 17-row live seed (seed17.js) instead of DEMO_LEADERBOARD.
//   npx vite --config outputs/team/qa/harness/visual-v4/vite.qa.v4.seed17.config.mjs   (port 5183)
import base from "./vite.qa.v4.config.mjs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const seed17 = {
  name: "qa-seed17", enforce: "pre",
  resolveId(source, importer) {
    if (source === "./seed.js" && importer && /demo[\/]supabase-stub\.js$/.test(importer)) return path.join(here, "seed17.js");
    return null;
  },
};
export default { ...base, plugins: [seed17, ...base.plugins], server: { ...base.server, port: 5183 }, cacheDir: path.join(here, ".vite-seed17") };
