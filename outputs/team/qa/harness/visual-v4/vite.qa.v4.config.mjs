// QA harness for visual v4 (Sofia): demo stubs + axe, serving the feat/visual-v4 WORKTREE code.
//   npx vite --config outputs/team/qa/harness/visual-v4/vite.qa.v4.config.mjs
import demo from "../../../../../vite.demo.config.js";
import path from "node:path";
import { fileURLToPath } from "node:url";
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, "../../../../..");
export default {
  ...demo,
  root: here,
  envDir: path.join(repo, "demo"),
  plugins: demo.plugins.filter(p => p && p.name !== "demo-single-file"),
  resolve: { ...demo.resolve, dedupe: ["react", "react-dom"] },
  server: { port: 5182, strictPort: true, host: "localhost", fs: { allow: [repo] } },
};
