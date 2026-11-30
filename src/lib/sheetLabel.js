// ── SHEET ROW LABELS (evidence-labels §2, visual-direction-v4 §9.1) ─────────
// A row transcribed from the community sheet is someone else's record. We hold
// no Dragy screenshot and no datalog for it, so it is NEVER ✓ and never green:
//   held                 → ▲ HELD             (solid caution: we checked, it doesn't add up)
//   checked, plausible   → SHEET              (solid neutral: provenance, no verdict)
//   not checkable        → SHEET · UNCHECKED  (dashed, uncoloured: claim styling)
// The board and the Builds "From the leaderboard" cards both read this, so the
// two surfaces can't disagree about what a sheet row is.

export function sheetRowLabel({ held, checked }) {
  if (held) return {
    text: "▲ HELD", cls: "proof-held",
    sr: "Held, not ranked.",
  };
  if (checked) return {
    text: "SHEET", cls: "proof-sheet",
    sr: "From the community sheet. We hold no log for this time.",
  };
  return {
    text: "SHEET · UNCHECKED", cls: "proof-claim",
    sr: "From the community sheet. Not enough data to check, so it doesn't rank.",
  };
}
