// QA-only (Sofia, P1-10 R22). Not shipped. Alt+Shift+M measures, at the current
// viewport, (1) every Garage estimate range as rendered, (2) each target string
// rendered in the SAME live tile with the app's own size class (text and class
// are swapped and restored synchronously, so React never sees it), and (3) every
// part-card value (.t-est-val). Results go to window.__measure, the QA panel
// and document.title (readable while a modal hides the panel).
(function () {
  const TARGETS = ["6.3–7.3", "4.7–5.1", "10.9–11.3", "10.4–12.7", "9.4–10.8"];
  const sizeClass = t => (t.length > 8 ? " gh-stat-est-xlong" : t.length > 7 ? " gh-stat-est-long" : "");
  const lines = el => {
    const r = document.createRange(); r.selectNodeContents(el);
    return new Set([...r.getClientRects()].filter(x => x.width > 0).map(x => Math.round(x.top))).size;
  };
  const box = el => {
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    return { left: r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth),
             right: r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth) };
  };
  function measureRange(el) {
    const tile = el.closest(".gh-stat"), tb = box(tile), r = el.getBoundingClientRect();
    const row = el.closest(".gh-stat-row") || el.parentElement;
    const sfx = tile.querySelector(".gh-stat-sfx");
    const sfxBelow = sfx ? sfx.getBoundingClientRect().top >= r.bottom - 1 : null;
    return {
      text: el.textContent, font: getComputedStyle(el).fontSize,
      width: +r.width.toFixed(1), avail: +(tb.right - tb.left).toFixed(1),
      lines: lines(el), overflowPx: +Math.max(0, r.right - tb.right, el.scrollWidth - el.clientWidth).toFixed(1),
      sfx: sfx ? sfx.textContent : null, sfxBelowValue: sfxBelow, rowWidth: +row.getBoundingClientRect().width.toFixed(1),
    };
  }
  function run() {
    const out = { vw: innerWidth, live: [], synthetic: [], cards: [] };
    const live = [...document.querySelectorAll(".gh-stat-est")].filter(e => /\d–\d/.test(e.textContent));
    live.forEach(e => out.live.push(measureRange(e)));
    // Host for the synthetic strings: a live range if one is rendered, else the
    // 60-130 tile's measured value, reshaped into the estimate layout (value
    // alone in its row: the row's other children hidden for the measurement).
    let el = live[0], hidden = [];
    if (!el) {
      const tile = [...document.querySelectorAll(".gh-stat")].find(t => /60.130/.test(t.querySelector(".gh-stat-lbl")?.textContent || ""));
      el = tile?.querySelector(".gh-stat-row .gh-stat-val") || null;
      if (el) [...el.parentElement.children].filter(c => c !== el).forEach(c => { hidden.push([c, c.style.display]); c.style.display = "none"; });
      out.host = el ? "60-130 tile (measured value reshaped to the estimate layout)" : "none";
    } else out.host = "live range";
    if (el) {
      const t0 = el.textContent, c0 = el.className;
      const base = c0.replace(/ gh-stat-est(-x?long)?/g, "") + " gh-stat-est";
      for (const t of TARGETS) {
        el.textContent = t; el.className = base + sizeClass(t);
        out.synthetic.push(measureRange(el));
      }
      el.textContent = t0; el.className = c0;
      hidden.forEach(([c, d]) => { c.style.display = d; });
    }
    document.querySelectorAll(".t-est-val").forEach(v => {
      const b = v.closest(".t-est-box") || v.parentElement, bb = box(b), r = v.getBoundingClientRect();
      out.cards.push({ text: v.textContent, font: getComputedStyle(v).fontSize, swap: v.classList.contains("t-est-swap"),
        lines: lines(v), width: +r.width.toFixed(1), avail: +(bb.right - bb.left).toFixed(1),
        overflowPx: +Math.max(0, r.right - bb.right, v.scrollWidth - v.clientWidth).toFixed(1) });
    });
    window.__measure = out;
    const s = [...out.live.map(m => `LIVE ${m.text}:${m.font} w${m.width}/${m.avail} L${m.lines} ov${m.overflowPx}`),
               ...out.synthetic.map(m => `SYN ${m.text}:${m.font} w${m.width}/${m.avail} L${m.lines} ov${m.overflowPx} sfxBelow=${m.sfxBelowValue}`)];
    // Worst-case swap strings the catalog can produce, in the same live swap box.
    const swapEl = document.querySelector(".t-est-swap");
    out.swapSyn = [];
    if (swapEl) {
      const t0 = swapEl.textContent;
      for (const t of ["about the same as your 4.0T Cast Downpipe Set", "0.4s quicker than your 4.0T Cast Downpipe Set",
                       "0.5s slower than your RS+ 47/60 Billet", "0.3s quicker than your G45-1500 Single", "1.2s slower than your Carbon Fiber Intake"]) {
        swapEl.textContent = t;
        const b = swapEl.closest(".t-est-box") || swapEl.parentElement, bb = box(b), r = swapEl.getBoundingClientRect();
        out.swapSyn.push({ text: t, lines: lines(swapEl), h: +r.height.toFixed(1), overflowPx: +Math.max(0, r.right - bb.right, swapEl.scrollWidth - swapEl.clientWidth).toFixed(1) });
      }
      swapEl.textContent = t0;
    }
    const cardSum = (out.cards.length ? `CARDS n${out.cards.length} maxL${Math.max(...out.cards.map(c => c.lines))} ov${Math.max(...out.cards.map(c => c.overflowPx))}` : "CARDS n0")
      + (out.swapSyn.length ? ` SWAPSYN ${out.swapSyn.map(x => `L${x.lines}/h${x.h}/ov${x.overflowPx}`).join(",")}` : "");
    out.titillium = document.fonts.check('700 22px "Titillium Web"');
    out.plex = document.fonts.check('400 10px "IBM Plex Mono"');
    document.title = `M@${out.vw} TW=${out.titillium} PLEX=${out.plex} ` + s.join(" | ") + " | " + cardSum;
    const panel = document.getElementById("qa-panel");
    if (panel) {
      let m = document.getElementById("qa-measure");
      if (!m) { m = document.createElement("div"); m.id = "qa-measure"; panel.appendChild(m); }
      m.textContent = "MEASURE@" + out.vw + "\n" + s.join("\n") + "\n" + out.cards.map(c => `CARD ${c.text} ${c.font} L${c.lines} w${c.width}/${c.avail} ov${c.overflowPx}`).join("\n");
    }
  }
  document.addEventListener("keydown", e => { if (e.altKey && e.shiftKey && e.code === "KeyM") { e.preventDefault(); run(); } });
})();
