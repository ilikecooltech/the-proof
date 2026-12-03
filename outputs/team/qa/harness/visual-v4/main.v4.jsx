// QA-only (Sofia, visual v4). Same as demo/main.demo.jsx, but boots the WORKTREE's
// App (feat/visual-v4 @ 09589a9). Not shipped, not committed.
import "/@fs/C:/Users/darre/the-proof/demo/demo-boot.js";
import { mountDemoBadge } from "/@fs/C:/Users/darre/the-proof/demo/demo-boot.js";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "/@fs/C:/Users/darre/the-proof/.claude/worktrees/agent-a5452d407555e4cf8/src/index.css";
import App from "/@fs/C:/Users/darre/the-proof/.claude/worktrees/agent-a5452d407555e4cf8/src/App.jsx";
window.__QA_BUILD = "worktree feat/visual-v4";
createRoot(document.getElementById("root")).render(<StrictMode><App /></StrictMode>);
mountDemoBadge();
