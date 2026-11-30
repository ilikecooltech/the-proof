// ── AUDI 4.0T · BOARD CLASSES (04-screens.md #4e) ───────────────────────────
// The one small classifier module a platform may carry (plan §4.2). Moved
// verbatim from App.jsx; the labels and the regex are unchanged.
//
// A car lands in a class because of the turbo it actually runs, not a label
// somebody typed. "Full weight" is the whole field — the default view.
export const BOARD_CLASSES = [
  { id: "all",    label: "Full weight" },
  { id: "oem",    label: "OEM turbo"   },
  { id: "single", label: "Big single"  },
];

// Single-turbo upgrades name a frame (G30, G42, XR/Xona, G45, EFR…) or a bare
// inducer size ("71mm"). A hybrid is still an OEM-location turbo, which is what
// the "OEM turbo" class is actually asking, so stock-frame rebuilds stay there.
export function classifyRun(run) {
  const t = String(run.turbo || "").toLowerCase().trim();
  if (!t) return "oem";
  if (/stock|oem|hybrid|^ts\d|k04|is38/.test(t)) return "oem";
  if (/^g\d|garrett|xona|^xrc?\d|efr|precision|borg|^\d{2,3}\s?mm|single/.test(t)) return "single";
  return "oem";
}
