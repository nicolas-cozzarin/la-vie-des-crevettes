/** Where the gut is full and where it is empty, in hunger (doc 18, `gutLine`). */
export interface GutTuning {
  /** At this hunger or less the gut is full. */
  full: number;
  /** At this hunger or more it is empty. */
  empty: number;
}

/**
 * How full the gut is, 0 empty to 1 full, from hunger. The gut shows
 * through the body: dark when full, clear when empty (GAMBERONI2026).
 */
export function gutFullness(hunger: number, tuning: GutTuning): number {
  const share = (tuning.empty - hunger) / (tuning.empty - tuning.full);
  return Math.min(1, Math.max(0, share));
}
