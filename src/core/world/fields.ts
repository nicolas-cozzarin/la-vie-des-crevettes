/**
 * Filling a large place by rule (doc 17, "How a large place is filled"; T224).
 * What a place is known by is put there by hand. The rest is a field: "cracks
 * in the rock, never closer than this". A field gives the same points for
 * every player and every visit. It goes on until no more fit, so nowhere in it
 * is further from one of its things than the gap. Nothing here knows about
 * the engine.
 */
import type { Point } from '../movement/collision';
import { seededRandom } from '../random';

export interface FieldRule {
  zone: { x: number; y: number; w: number; h: number };
  seed: number;
  /** The least distance between the middles of two of them. */
  gap: number;
  /** Those already there, which keep the same gap: things of the same kind put there by hand. */
  among?: readonly Point[];
  /** Whether one may stand here. Without it, anywhere in the zone. */
  fits?: (x: number, y: number) => boolean;
  /** At most this many. Without it, as many as fit. */
  most?: number;
}

/** How finely the zone is looked at, as a share of the gap. */
const FINE = 0.18;

export function fieldPoints(rule: FieldRule): Point[] {
  const { zone, gap, fits, among = [], most = Infinity } = rule;
  const random = seededRandom(rule.seed);
  const step = gap * FINE;
  const spots: (Point & { turn: number })[] = [];
  for (let y = zone.y + step / 2; y < zone.y + zone.h; y += step) {
    for (let x = zone.x + step / 2; x < zone.x + zone.w; x += step) {
      // Off the grid by a little, so that no rows show.
      spots.push({
        x: x + (random() - 0.5) * step,
        y: y + (random() - 0.5) * step,
        turn: random(),
      });
    }
  }
  spots.sort((a, b) => a.turn - b.turn);
  const placed: Point[] = [];
  for (const { x, y } of spots) {
    if (placed.length >= most) break;
    const close = (one: Point) => Math.hypot(one.x - x, one.y - y) < gap;
    if (placed.some(close) || among.some(close)) continue;
    if (fits && !fits(x, y)) continue;
    placed.push({ x: Math.round(x), y: Math.round(y) });
  }
  return placed;
}
