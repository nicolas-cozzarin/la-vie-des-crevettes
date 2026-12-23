/**
 * How another shrimp keeps off a place where danger was (doc 10, "Danger
 * memory"; T206): a calm walk goes round it, and stops at its edge when what
 * it wants lies inside. Nothing here knows about the engine.
 */

import type { Obstacle, Point } from '../movement/collision';

/** Whether a point lies within `reach` pixels of one of the places. */
export function isMarked(point: Point, marks: readonly Point[], reach: number): boolean {
  return marks.some((mark) => Math.hypot(mark.x - point.x, mark.y - point.y) < reach);
}

/**
 * What a walk from one point to another has to go round, or null when it has
 * to stop: it wants something inside a place it stands at the edge of. A
 * shrimp already inside a place may go out, or along, and never further in.
 */
export function wayRound(
  from: Point,
  to: Point,
  marks: readonly Point[],
  reach: number,
  radiusPx: number,
): Obstacle[] | null {
  const round: Obstacle[] = [];
  for (const mark of marks) {
    const gap = Math.hypot(mark.x - from.x, mark.y - from.y);
    if (Math.hypot(mark.x - to.x, mark.y - to.y) < reach) {
      if (gap <= reach + radiusPx) return null;
      continue;
    }
    // Its own circle, or the one it stands on when it is inside.
    const r = Math.min(reach, gap - radiusPx - 1);
    if (r > 0) round.push({ shape: 'circle', x: mark.x, y: mark.y, r });
  }
  return round;
}
