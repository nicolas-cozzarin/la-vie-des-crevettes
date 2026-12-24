/**
 * How much of a sound is heard `away` from it: all of it beside it, half of
 * that much sooner than half way, and nothing from `reach` on. Both in the
 * same unit (doc 05, "Near and far"; T180).
 */
export function heardFrom(away: number, reach: number): number {
  const near = Math.max(0, Math.min(1, 1 - away / reach));
  return near * near;
}
