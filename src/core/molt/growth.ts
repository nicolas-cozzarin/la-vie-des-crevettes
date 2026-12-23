import type { LifeStage } from '../world/kinds';

export interface GrowthTuning {
  /** The body grows by this share at each molt. */
  growth: number;
  /** How far the view is eased in, by molts. */
  viewByMolts: readonly number[];
  /** Full grown after this many molts: later ones change the shell and not the size. */
  grown: number;
}

/**
 * How large the body is drawn, after `molts`, in a place drawn at the scale
 * of a shrimp that has molted `drawnFor` times (doc 11, "Scale"). 1 in the
 * story on arriving; more for a grown shrimp back in a place of the young,
 * less for a young one far from home (T163).
 */
export function bodyScale(molts: number, drawnFor: number, tuning: GrowthTuning): number {
  return (1 + tuning.growth) ** (Math.min(molts, tuning.grown) - drawnFor);
}

/** How far the view is eased out, as a share of the zoom, likewise. */
export function viewShare(molts: number, drawnFor: number, tuning: GrowthTuning): number {
  const by = tuning.viewByMolts;
  const at = (count: number) => by[Math.min(count, tuning.grown, by.length - 1)] ?? 1;
  return at(molts) / at(drawnFor);
}

/** The stage of a shrimp after `molts` (doc 10, "Growth by molt count"). */
export function stageAfter(molts: number, tuning: Pick<GrowthTuning, 'grown'>): LifeStage {
  if (molts <= 0) return 'juvenile';
  return molts < tuning.grown ? 'subAdult' : 'adult';
}
