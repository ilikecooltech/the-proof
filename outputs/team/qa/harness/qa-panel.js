// QA-only helper (Sofia). Not shipped. Alt+Shift+A runs axe (WCAG 2.0/2.1 A+AA)
// on the current state and prints a summary; Alt+Shift+H hides/shows the panel.
// A focus line tracks document.activeElement and its outline, for the keyboard pass.
(function () {
  const panel = document.createElement("div");
  panel.id = "qa-panel";
  panel.setAttribute("aria-hidden", "true");
  panel.style.cssText = "position:fixed;top:0;right:0;z-index:2147483647;max-width:46vw;max-height:60vh;overflow:auto;" +
    "background:#fff;color:#000;font:11px/1.3 monospace;padding:4px 6px;white-space:pre-wrap;opacity:.92;pointer-events:none";
  const focusLine = document.createElement("div");
  const out = document.createElement("div");
  panel.append(focusLine, out);
  addEventListener("DOMContentLoaded", () => document.body.appendChild(panel));
  const desc = el => {
    if (!el || el === document.body) return "body";
    const cs = getComputedStyle(el);
    const name = (el.getAttribute("aria-label") || el.textContent || el.value || "").trim().replace(/\s+/g, " ").slice(0, 40);
    return `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}.${(el.className && el.className.baseVal === undefined ? el.className : "").toString().split(" ").slice(0,2).join(".")}` +
      ` role=${el.getAttribute("role")} "${name}" outline=${cs.outlineStyle} ${cs.outlineWidth} ${cs.outlineColor} box-shadow=${cs.boxShadow === "none" ? "none" : "yes"} visible=${el.offsetWidth > 2 && el.offsetHeight > 2}`;
  };
  document.addEventListener("focusin", e => { focusLine.textContent = "FOCUS: " + desc(e.target); });
  document.addEventListener("keydown", async e => {
    if (!(e.altKey && e.shiftKey)) return;
    if (e.code === "KeyH") { panel.style.display = panel.style.display === "none" ? "" : "none"; return; }
    if (e.code !== "KeyA") return;
    e.preventDefault();
    out.textContent = "axe running...";
    try {
      const r = await window.axe.run({ exclude: [["#qa-panel"], ["#demo-badge"], ["#demo-note"]] },
        { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] });
      window.__axe = r;
      window.__axeRun = (window.__axeRun||0)+1; const tab = (document.querySelector("nav [aria-current=page]")||{}).textContent||"?"; const lines = [`AXERUN#${window.__axeRun} tab=${tab} AXE ${window.axe.version} @ ${innerWidth}px  violations=${r.violations.length}  passes=${r.passes.length}`];
      r.violations.forEach(v => {
        lines.push(`- ${v.id} [${v.impact}] x${v.nodes.length}: ${v.help}`);
        v.nodes.slice(0, 4).forEach(n => lines.push(`    ${n.target.join(" ")} :: ${n.html.slice(0, 110)}${n.any[0] ? " :: " + n.any[0].message.slice(0, 120) : ""}`));
      });
      out.textContent = lines.join("\n");
    } catch (err) { out.textContent = "axe error: " + err.message; }
  });
})();
