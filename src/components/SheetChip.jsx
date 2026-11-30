// The evidence chip for a community-sheet row (v4 §9.1). Visible text is
// aria-hidden and the sr-only sentence carries the meaning, so the ▲ glyph is
// never read aloud. Pass `sr={null}` where the row already announces itself.
import { GlyphText } from "./Glyph.jsx";
import { sheetRowLabel } from "../lib/sheetLabel.js";

export function SheetChip({ held, checked, sr, className = "" }) {
  const l = sheetRowLabel({ held, checked });
  const said = sr === undefined ? l.sr : sr;
  return (
    <span className={`proof-chip ${l.cls}${className ? " " + className : ""}`}>
      <span aria-hidden="true"><GlyphText text={l.text} /></span>
      {said && <span className="sr-only">{said}</span>}
    </span>
  );
}
