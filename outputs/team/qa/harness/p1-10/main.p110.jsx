// QA-only (Sofia, P1-10). Same as demo/main.demo.jsx, but boots the WORKTREE's
// App (feat/whp-likely-times). Not shipped, not committed.
import "/@fs/C:/Users/darre/the-proof/demo/demo-boot.js";
import { mountDemoBadge } from "/@fs/C:/Users/darre/the-proof/demo/demo-boot.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "/@fs/C:/Users/darre/the-proof/demo/fonts.css";
import "/@fs/C:/Users/darre/the-proof/.claude/worktrees/agent-a7c6a5800c1a9b165/src/index.css";
import App from "/@fs/C:/Users/darre/the-proof/.claude/worktrees/agent-a7c6a5800c1a9b165/src/App.jsx";
window.__QA_BUILD = "worktree feat/whp-likely-times";
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
mountDemoBadge();
