import type { DayPhase } from '../feelings/types';
import { inRect, type Rect } from './zones';

/**
 * Thin water (doc 18, `thinWater`; T126): in still, weedy shallows the water
 * holds least oxygen at the end of the night, when plants and animals have
 * breathed it down in the dark and no light has made more. A shrimp in it
 * breathes hard and will not eat, and the others leave. Nothing here knows
 * about the engine.
 */

/** A place where the water runs thin, and when. */
export interface ThinWaterDef {
  zone: Rect;
  /**
   * The share of the night after which it is thin, 0 to 1. It stays thin
   * through dawn, and the day ends it.
   */
  nightFrom: number;
}

/** Whether the water of `def` is thin at this moment of the day cycle. */
export function thinNow(def: ThinWaterDef, phase: DayPhase | null, along: number): boolean {
  if (phase === 'dawn') return true;
  return phase === 'night' && along >= def.nightFrom;
}

/** The places whose water is thin now. */
export function thinPlaces(
  defs: readonly ThinWaterDef[],
  phase: DayPhase | null,
  along: number,
): Rect[] {
  return defs.filter((def) => thinNow(def, phase, along)).map((def) => def.zone);
}

/** Whether a point is in thin water now. */
export function inThin(places: readonly Rect[], x: number, y: number): boolean {
  return places.some((place) => inRect(x, y, place));
}

/**
 * The nearest point outside `place`, `margin` beyond its edge, for a shrimp
 * at x, y that is leaving it. An edge with less than `margin` of the area
 * (`bounds`) beyond it is no way out.
 */
export function wayOut(
  place: Rect,
  x: number,
  y: number,
  margin: number,
  bounds: { w: number; h: number },
): { x: number; y: number } {
  const left = place.x - margin;
  const right = place.x + place.w + margin;
  const top = place.y - margin;
  const bottom = place.y + place.h + margin;
  const ways = [
    { gap: x - place.x, to: { x: left, y }, open: left >= 0 },
    { gap: place.x + place.w - x, to: { x: right, y }, open: right <= bounds.w },
    { gap: y - place.y, to: { x, y: top }, open: top >= 0 },
    { gap: place.y + place.h - y, to: { x, y: bottom }, open: bottom <= bounds.h },
  ].filter((way) => way.open);
  ways.sort((a, b) => a.gap - b.gap);
  return ways[0]?.to ?? { x, y };
}
