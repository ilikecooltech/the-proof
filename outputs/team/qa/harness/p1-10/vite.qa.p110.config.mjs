// QA harness for P1-10 (Sofia): the demo stubs + axe, serving the WORKTREE code.
//   npx vite --config outputs/team/qa/harness/p1-10/vite.qa.p110.config.mjs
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
  server: { port: 5181, strictPort: true, host: "localhost", fs: { allow: [repo] } },
};
