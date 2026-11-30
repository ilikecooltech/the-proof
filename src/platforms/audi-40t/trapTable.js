// The 60–130-vs-trap reference curve the 4.0T board is checked against
// (platform registry, L-12). Moved verbatim from src/lib/boardData.js.

// ── TRAP SPEED REFERENCE LIBRARY ─────────────────────────────────────────────
// Maps a 60–130 mph roll time (seconds) → expected 1/4-mile trap speed (mph).
// Baseline reference curve sourced from the Dragy Talk 60-130-vs-trap-speed chart.
//
// This is intentionally a standalone, extensible data library — the product's
// reference "spine." As real runs accumulate (LEADERBOARD + user-logged runs), the
// Trap Chart overlays actual data points on top of this curve so the baseline can be
// tuned against reality over time. Extending it:
//   • Widen coverage      → add { t60130, trap } rows (keep it ordered slowest→fastest).
//   • Per-vehicle tables  → add sibling tables in the same shape and select by model.
//   • Blend with data     → weight trapForTime() toward observed points as they grow.
// Ordered slowest → fastest (descending t60130). Steps are non-uniform by design.
export const TRAP_TABLE = [
  { t60130:12.0, trap:109   }, { t60130:11.9, trap:109.5 }, { t60130:11.8, trap:110   }, { t60130:11.7, trap:110.5 }, { t60130:11.6, trap:111   },
  { t60130:11.5, trap:111.5 }, { t60130:11.4, trap:112   }, { t60130:11.3, trap:112.5 }, { t60130:11.2, trap:113   }, { t60130:11.1, trap:113.5 },
  { t60130:11.0, trap:114   }, { t60130:10.9, trap:114.5 }, { t60130:10.8, trap:115   }, { t60130:10.7, trap:115.5 }, { t60130:10.6, trap:116   },
  { t60130:10.5, trap:116.5 }, { t60130:10.4, trap:117   }, { t60130:10.3, trap:117.5 }, { t60130:10.2, trap:118   }, { t60130:10.1, trap:118.5 },
  { t60130:10.0, trap:119   }, { t60130:9.9,  trap:119.5 }, { t60130:9.8,  trap:120   }, { t60130:9.7,  trap:120.5 }, { t60130:9.6,  trap:121   },
  { t60130:9.5,  trap:121.5 }, { t60130:9.4,  trap:122   }, { t60130:9.3,  trap:122.5 }, { t60130:9.2,  trap:123   }, { t60130:9.1,  trap:123.5 },
  { t60130:9.0,  trap:124   }, { t60130:8.9,  trap:124.5 }, { t60130:8.8,  trap:125   }, { t60130:8.7,  trap:125.5 }, { t60130:8.6,  trap:126   },
  { t60130:8.5,  trap:126.5 }, { t60130:8.4,  trap:127   }, { t60130:8.3,  trap:127.5 }, { t60130:8.2,  trap:128   }, { t60130:8.1,  trap:128.5 },
  { t60130:8.0,  trap:129   }, { t60130:7.9,  trap:129.5 }, { t60130:7.8,  trap:130   }, { t60130:7.7,  trap:130.5 }, { t60130:7.6,  trap:131   },
  { t60130:7.5,  trap:131.5 }, { t60130:7.4,  trap:132   }, { t60130:7.3,  trap:132.5 }, { t60130:7.2,  trap:133   }, { t60130:7.1,  trap:133.5 },
  { t60130:7.0,  trap:134   }, { t60130:6.9,  trap:134.5 }, { t60130:6.8,  trap:135   }, { t60130:6.7,  trap:135.5 }, { t60130:6.6,  trap:136   },
  { t60130:6.5,  trap:136.5 }, { t60130:6.4,  trap:137   }, { t60130:6.3,  trap:137.5 }, { t60130:6.2,  trap:138   }, { t60130:6.1,  trap:138.5 },
  { t60130:6.0,  trap:139   }, { t60130:5.9,  trap:140   }, { t60130:5.8,  trap:142   }, { t60130:5.7,  trap:143   }, { t60130:5.6,  trap:144   },
  { t60130:5.5,  trap:145   }, { t60130:5.4,  trap:146   }, { t60130:5.3,  trap:147   }, { t60130:5.2,  trap:148   }, { t60130:5.1,  trap:148.5 },
  { t60130:5.0,  trap:149   }, { t60130:4.9,  trap:149.5 }, { t60130:4.8,  trap:150   }, { t60130:4.7,  trap:151   }, { t60130:4.6,  trap:152   },
  { t60130:4.5,  trap:153   }, { t60130:4.4,  trap:154.25}, { t60130:4.3,  trap:155.5 }, { t60130:4.2,  trap:156   }, { t60130:4.1,  trap:157.5 },
  { t60130:4.0,  trap:159   }, { t60130:3.9,  trap:160.5 }, { t60130:3.8,  trap:161.75}, { t60130:3.7,  trap:163   }, { t60130:3.6,  trap:164.25},
  { t60130:3.5,  trap:165.5 }, { t60130:3.4,  trap:166.75}, { t60130:3.3,  trap:168   }, { t60130:3.2,  trap:169.25}, { t60130:3.1,  trap:170.5 },
  { t60130:3.0,  trap:171.75}, { t60130:2.9,  trap:173   }, { t60130:2.8,  trap:174.5 }, { t60130:2.7,  trap:176   }, { t60130:2.6,  trap:177.5 },
  { t60130:2.5,  trap:180   }, { t60130:2.4,  trap:182   }, { t60130:2.3,  trap:184   }, { t60130:2.2,  trap:186   }, { t60130:2.1,  trap:188   },
  { t60130:2.0,  trap:190   },
];
