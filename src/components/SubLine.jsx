import { Fragment, useLayoutEffect, useRef, useState } from "react";

// ── A SUB-LINE THAT NEVER LOSES TEXT SILENTLY (BUG-052, BUG-053, BUG-054) ────
// Renders one of `lines` (longest names first, from partsSubLines /
// buildMapSubLines) as segments split at " · ". Each segment is nowrap, so a
// line can only wrap after a "·", never at a space or a hyphen inside a name
// ("end-state", "G40-1150"), and the text stays exactly as written.
//
// The line shown is the first whose every segment fits the element's measured
// width, so a narrow column falls back to the short name or the brand. If even
// the last one doesn't fit, its segments may break anywhere: a broken word is
// visible, a clipped one isn't.
let ctx = null;
const measure = (font, text) => {
  if (!ctx) ctx = document.createElement("canvas").getContext("2d");
  ctx.font = font;
  return ctx.measureText(text).width;
};
const segmentsOf = line => {
  const parts = String(line ?? "").split(" · ");
  return parts.map((p, i) => (i < parts.length - 1 ? `${p} ·` : p));
};

// `preferOneLine` (the Planner, BUG-055): first look for a candidate that fits
// the column on ONE line; only if none does, take the first whose pieces fit
// and let it wrap after the "·".
export function SubLine({ className, lines, preferOneLine = false }) {
  const list = (Array.isArray(lines) ? lines : [lines]).filter(l => l != null);
  const key = list.join("\n");
  const ref = useRef(null);
  const [fit, setFit] = useState({ key, index: 0, broken: false });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === "undefined") return undefined;
    const choose = () => {
      const width = el.clientWidth;
      if (!width) return;
      const font = getComputedStyle(el).font;
      const ok = line => segmentsOf(line).every(seg => measure(font, seg) <= width + 0.5);
      const oneLine = line => measure(font, line) <= width + 0.5;
      const first = preferOneLine ? list.findIndex(oneLine) : -1;
      const i = first >= 0 ? first : list.findIndex(ok);
      const next = { key, index: i < 0 ? list.length - 1 : i, broken: i < 0 };
      setFit(f => (f.key === next.key && f.index === next.index && f.broken === next.broken ? f : next));
    };
    // The observer fires once on observe and again on every resize. Web fonts
    // can land after that without resizing anything, and a measure taken in a
    // fallback font picks the wrong line, so measure again once they load.
    const ro = new ResizeObserver(choose);
    ro.observe(el);
    const fonts = typeof document !== "undefined" ? document.fonts : null;
    let live = true;
    fonts?.ready?.then(() => { if (live) choose(); });
    fonts?.addEventListener?.("loadingdone", choose);
    return () => { live = false; ro.disconnect(); fonts?.removeEventListener?.("loadingdone", choose); };
    // `key` stands for `list`'s contents.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, preferOneLine]);

  const current = fit.key === key ? fit : { index: 0, broken: false };
  const segs = segmentsOf(list[current.index] ?? list[0] ?? "");
  return (
    <span ref={ref} className={className}>
      {segs.map((seg, i) => (
        <Fragment key={i}>
          {i > 0 ? " " : null}
          <span className={current.broken ? "seg seg-break" : "seg"}>{seg}</span>
        </Fragment>
      ))}
    </span>
  );
}
