// The Audi 4.0T model table: stock anchors for the time model (platform registry, L-12).
// Moved verbatim from src/lib/boardData.js; nothing in the rows changed.

// ── MODELS ─────────────────────────────────────────────────────────────────
// t60130 is the stock 60–130 anchor of the time model (lib/timeModel.js). The
// 4.0T anchors are on the OWNER-DRAGY basis, like the board (P1-11 ruling S1):
// a rolling GPS 60–130, about 0.94 s quicker than a magazine 0–130 minus 0–60
// split. RS6, S7, S8 and A8 are low-confidence derivations; a stock Dragy run
// from a beta driver replaces them (D14 item 4). ETs and hp are unchanged.
export const MODELS = [
  { id:"a6_20t", label:"A6 2.0T", engine:"2.0T TFSI",    hp:252, torque:273, t060:6.1, t60130:null, et:15.1 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a6_30t", label:"A6 3.0T", engine:"3.0T TFSI SC", hp:310, torque:325, t060:5.5, t60130:null, et:13.8 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a7_20t", label:"A7 2.0T", engine:"2.0T TFSI",    hp:252, torque:273, t060:6.2, t60130:null, et:15.2 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"a7_30t", label:"A7 3.0T", engine:"3.0T TFSI SC", hp:310, torque:325, t060:5.6, t60130:null, et:13.9 },   // no sourced stock 60-130 (P1-11 S2): whp only
  { id:"s6",     label:"S6",      engine:"4.0T TFSI",    hp:450, torque:516, t060:4.4, t60130:11.5, et:12.6 },   // S6: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low–medium: 2 magazine splits, no Dragy)
  { id:"s7",     label:"S7",      engine:"4.0T TFSI",    hp:450, torque:516, t060:4.5, t60130:11.5, et:12.7 },   // S7: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: assumed = S6, no sourced 60-130)
  { id:"rs6",    label:"RS6",     engine:"4.0T TFSI",    hp:560, torque:516, t060:3.9, t60130:8.7,  et:11.8 },   // RS6: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: assumed = RS7, no US test)
  { id:"rs7",    label:"RS7",     engine:"4.0T TFSI",    hp:560, torque:516, t060:3.9, t60130:8.7,  et:11.9 },   // RS7: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (medium: owner Dragy 8.72; C&D 9.7 − 0.94)
  { id:"a8",     label:"A8 4.0T", engine:"4.0T TFSI",    hp:420, torque:479, t060:4.9, t60130:12.4, et:13.0 },   // A8: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low: derived from S6-420 by trap)
  { id:"s8",     label:"S8",      engine:"4.0T TFSI",    hp:520, torque:479, t060:3.9, t60130:10.5, et:12.2 },   // S8: owner-Dragy basis; see bizdev/p1-11-stock-figures.md §3 (low–medium: derived from S8 Plus owner Dragy 9.5)
];
