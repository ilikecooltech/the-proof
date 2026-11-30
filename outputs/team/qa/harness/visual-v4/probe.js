// QA-only (Sofia, visual v4). Not shipped. Keyboard probes; output goes to
// #qa-probe (readable via page text) and window.__probe.
//   Alt+Shift+G  colour audit: every visible element painted verify-green, caution-yellow or model-blue
//   Alt+Shift+W  375 overflow: page scrollWidth and any element past the viewport
//   Alt+Shift+R  rows: board rows / run cards heights and time fonts
//   Alt+Shift+C  claims/held/verified: border style, colour, effective opacity
//   Alt+Shift+I  control borders: contrast of border vs effective background
//   Alt+Shift+M  motion: running animations, and animation/transition on key nodes
//   Alt+Shift+Y  toggle greyscale filter on <html>
//   Alt+Shift+Q  axe (WCAG 2.0/2.1 A+AA), excluding QA nodes
//   Alt+Shift+X  hide/show the probe output
//   Alt+Shift+L  Garage range layout (lines, overflow, font)
(function () {
  const out = document.createElement("pre");
  out.id = "qa-probe";
  out.style.cssText = "position:fixed;left:0;bottom:0;z-index:2147483646;max-width:100vw;max-height:45vh;overflow:auto;" +
    "background:#fff;color:#000;font:10px/1.25 monospace;margin:0;padding:3px;white-space:pre-wrap;display:none";
  addEventListener("DOMContentLoaded", () => document.body.appendChild(out));
  const show = (title, lines) => { window.__probe = { title, lines }; try { fetch("/__qa_probe", { method: "POST", body: "PROBE " + title + " @" + location.port + String.fromCharCode(10) + lines.join(String.fromCharCode(10)) }); } catch {} out.textContent = "PROBE " + title + "\n" + lines.join("\n"); out.style.display = ""; return [title, ...lines].join(String.fromCharCode(10)); };
  const rgb = s => { const m = (s || "").match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const near = (c, t) => c && c.a > 0 && Math.abs(c.r - t[0]) < 3 && Math.abs(c.g - t[1]) < 3 && Math.abs(c.b - t[2]) < 3;
  const HUES = { GREEN: [0, 232, 135], YELLOW: [255, 208, 0], BLUE: [92, 200, 255] };
  const lum = c => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }; return .2126 * f(c.r) + .7152 * f(c.g) + .0722 * f(c.b); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  function effBg(el) {
    const stack = []; let n = el;
    while (n && n.nodeType === 1) { const c = rgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0) stack.push(c); n = n.parentElement; }
    let base = { r: 10, g: 10, b: 12, a: 1 };
    for (let i = stack.length - 1; i >= 0; i--) base = over(stack[i], base);
    return base;
  }
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; const cs = getComputedStyle(el); return cs.visibility !== "hidden" && cs.display !== "none"; };
  const tag = el => { const cls = (typeof el.className === "string" ? el.className : el.getAttribute("class") || "").trim().split(/\s+/).slice(0, 3).join("."); return el.tagName.toLowerCase() + (cls ? "." + cls : ""); };
  const txt = el => (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 50);
  const qa = el => el.closest("#qa-panel,#qa-probe,#demo-badge,#demo-note");
  const hasTri = el => { const row = el.closest(".lb-row,.run-card,.grun,.hchip,.rf-cons,.setup-heads,.pfx-acct,.v-alert,.proof-chip,.proof-link,li,section,.gh-stat") || el; return /▲/.test(row.textContent) || !!row.querySelector("svg.glyph path[d^='M4 .9']"); };

  function colours() {
    const lines = [], seen = new Map();
    for (const el of document.querySelectorAll("body *")) {
      if (qa(el) || !vis(el)) continue;
      const cs = getComputedStyle(el);
      const props = { color: cs.color, bg: cs.backgroundColor, bdT: cs.borderTopStyle !== "none" && parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopColor : null,
        bdL: cs.borderLeftStyle !== "none" && parseFloat(cs.borderLeftWidth) > 0 ? cs.borderLeftColor : null, fill: el instanceof SVGElement ? cs.fill : null, stroke: el instanceof SVGElement ? cs.stroke : null,
        bgimg: cs.backgroundImage !== "none" ? cs.backgroundImage : null };
      for (const [hue, t] of Object.entries(HUES)) {
        const hits = Object.entries(props).filter(([k, v]) => v && (k === "bgimg" ? (v.match(/rgba?\([^)]+\)/g) || []).some(s => near(rgb(s), t)) : near(rgb(v), t))).map(([k]) => k);
        if (!hits.length) continue;
        // only report "color" hits where the element has its own text node
        const ownText = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || el instanceof SVGElement;
        const realHits = hits.filter(h => h !== "color" || ownText || el.matches("svg,svg *"));
        if (!realHits.length) continue;
        const key = hue + " " + tag(el) + " [" + realHits.join(",") + "]";
        const extra = hue === "YELLOW" ? (hasTri(el) ? " ▲ok" : " NO-▲") : "";
        if (!seen.has(key)) seen.set(key, { n: 0, ex: txt(el) + extra });
        seen.get(key).n++;
      }
    }
    for (const [k, v] of seen) lines.push(`${k} x${v.n} :: ${v.ex}`);
    return show("colours @" + innerWidth + " (" + (document.querySelector("nav [aria-current=page]") || {}).textContent + ")", lines.length ? lines.sort() : ["none"]);
  }
  function overflow() {
    const de = document.documentElement, lines = [`vw=${innerWidth} docScrollW=${de.scrollWidth} bodyScrollW=${document.body.scrollWidth} scrollX-possible=${de.scrollWidth > innerWidth}`];
    for (const el of document.querySelectorAll("body *")) {
      if (qa(el) || !vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > innerWidth + 0.5 || r.left < -0.5) {
        let clipped = false, p = el.parentElement;
        while (p && p !== document.body) { const o = getComputedStyle(p); if (/(hidden|auto|scroll|clip)/.test(o.overflowX)) { clipped = true; break; } p = p.parentElement; }
        if (!clipped) lines.push(`${tag(el)} L${r.left.toFixed(0)} R${r.right.toFixed(0)} :: ${txt(el)}`);
      }
    }
    return show("overflow", lines.slice(0, 40));
  }
  function rows() {
    const lines = [];
    const rep = sel => document.querySelectorAll(sel).forEach((el, i) => { if (!vis(el) || i > 14) return; const r = el.getBoundingClientRect(); const t = el.querySelector(".lb-time,.run-time-big,.grun-time"); const ts = t ? getComputedStyle(t) : null;
      lines.push(`${tag(el)} h=${r.height.toFixed(1)} ${t ? `time "${txt(t)}" ${ts.fontFamily.split(",")[0]} ${ts.fontSize} w${ts.fontWeight} ${ts.color} lh=${ts.lineHeight} timeRight=${t.getBoundingClientRect().right.toFixed(0)}` : ""} :: ${txt(el).slice(0, 30)}`); });
    rep(".lb-row"); rep(".run-card"); rep(".grun");
    const hero = document.querySelector(".tm-hero-val"); if (hero) { const s = getComputedStyle(hero); lines.push(`tm-hero-val ${s.fontFamily.split(",")[0]} ${s.fontSize} ${s.color} w=${hero.getBoundingClientRect().width.toFixed(0)} R=${hero.getBoundingClientRect().right.toFixed(0)} :: ${txt(hero)}`); }
    return show("rows @" + innerWidth, lines);
  }
  function opac(el) { let o = 1, n = el; while (n && n.nodeType === 1) { o *= parseFloat(getComputedStyle(n).opacity); n = n.parentElement; } return o; }
  function claims() {
    const lines = [];
    document.querySelectorAll(".run-card,.proof-link,.proof-chip,.proof-log,.proof-claim,.lb-row,.lb-log,.lb-review,.cmt-proven,.rf-cons,.grun,[class*='claim'],[class*='sheet']").forEach(el => {
      if (qa(el) || !vis(el)) return; const cs = getComputedStyle(el);
      lines.push(`${tag(el)} bd=${cs.borderTopStyle} ${cs.borderTopWidth} ${cs.borderTopColor} col=${cs.color} bg=${cs.backgroundColor} op=${opac(el).toFixed(2)} :: ${txt(el).slice(0, 40)}`);
    });
    return show("evidence styles", lines.slice(0, 60));
  }
  function controls() {
    const lines = [];
    document.querySelectorAll("input,select,textarea,button").forEach(el => {
      if (qa(el) || !vis(el)) return; const cs = getComputedStyle(el); if (cs.borderTopStyle === "none" || parseFloat(cs.borderTopWidth) === 0) return;
      const bd = rgb(cs.borderTopColor); if (!bd || bd.a === 0) return; const bg = effBg(el.parentElement); const b = over(bd, bg);
      lines.push(`${tag(el)}${el.type ? "[" + el.type + "]" : ""} bd=${cs.borderTopColor} ${cs.borderTopStyle} vs bg=rgb(${bg.r.toFixed(0)},${bg.g.toFixed(0)},${bg.b.toFixed(0)}) → ${ratio(b, bg).toFixed(2)}:1 :: ${(el.getAttribute("aria-label") || txt(el) || el.name || el.placeholder || "").slice(0, 28)}`);
    });
    return show("control borders", lines.slice(0, 60));
  }
  function motion() {
    const lines = [`reduce=${matchMedia("(prefers-reduced-motion: reduce)").matches}`, `running animations=${document.getAnimations().length}`];
    document.getAnimations().slice(0, 15).forEach(a => lines.push(`  anim ${a.animationName || a.transitionProperty || a.constructor.name} on ${a.effect && a.effect.target ? tag(a.effect.target) : "?"} state=${a.playState}`));
    const seen = new Set();
    for (const el of document.querySelectorAll("body *")) { if (qa(el)) continue; const cs = getComputedStyle(el);
      const an = cs.animationName !== "none" ? `anim=${cs.animationName} ${cs.animationDuration}` : ""; const tr = cs.transitionDuration.split(",").some(d => parseFloat(d) > 0) ? `trans=${cs.transitionProperty} ${cs.transitionDuration}` : "";
      if (an || tr) { const k = tag(el) + an + tr; if (!seen.has(k)) { seen.add(k); lines.push(`${tag(el)} ${an} ${tr}`); } } }
    return show("motion", lines.slice(0, 60));
  }
  function range() {
    const lines = [];
    document.querySelectorAll(".gh-stat").forEach(t => { const tr = t.getBoundingClientRect(); lines.push(`tile w=${tr.width.toFixed(0)} :: ${txt(t)}`);
      t.querySelectorAll(".gh-stat-val,.gh-stat-sub,.gh-stat-sfx").forEach(v => { const r = document.createRange(); r.selectNodeContents(v); const ls = new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size; const cs = getComputedStyle(v); const vr = v.getBoundingClientRect();
        lines.push(`   ${tag(v)} "${txt(v)}" ${cs.fontFamily.split(",")[0]} ${cs.fontSize} lines=${ls} right=${vr.right.toFixed(0)} tileInnerRight=${(tr.right - parseFloat(getComputedStyle(t).paddingRight)).toFixed(0)} sw=${v.scrollWidth}/cw=${v.clientWidth} col=${cs.color}`); }); });
    return show("garage range", lines);
  }
  async function axeRun() {
    out.style.display = "none";
    const r = await window.axe.run({ exclude: [["#qa-panel"], ["#qa-probe"], ["#demo-badge"], ["#demo-note"]] }, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] }, resultTypes: ["violations"] });
    const lines = [`axe ${window.axe.version} @${innerWidth} violations=${r.violations.length}`];
    r.violations.forEach(v => { lines.push(`- ${v.id} [${v.impact}] x${v.nodes.length}`); v.nodes.slice(0, 5).forEach(n => lines.push(`    ${n.target.join(" ")} :: ${(n.any[0] || n.all[0] || {}).message || ""}`.slice(0, 220))); });
    return show("axe", lines);
  }
  window.__qa = { colours, overflow, rows, claims, controls, motion, range, axeRun };
  document.addEventListener("keydown", e => {
    if (!(e.altKey && e.shiftKey)) return;
    const k = e.code;
    const map = { KeyG: colours, KeyW: overflow, KeyR: rows, KeyC: claims, KeyI: controls, KeyM: motion, KeyL: range, KeyQ: axeRun,
      KeyY: () => { const h = document.documentElement; h.style.filter = h.style.filter ? "" : "grayscale(1)"; },
      KeyX: () => { out.style.display = out.style.display === "none" ? "" : "none"; } };
    if (map[k]) { e.preventDefault(); map[k](); }
  }, true);
})();
