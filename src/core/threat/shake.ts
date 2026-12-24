/**
 * How the bed shakes as the net comes (doc 10, "The net"; D63, T331): from
 * the first throb of its engine, harder under the hull, hardest where the
 * grid drags. Nothing here knows about the engine.
 */

import type { Net } from './net';

export interface ShakeTuning {
  /** How hard it shakes, 0 to 1, at the end of the cue and with the hull overhead. */
  cue: number;
  hull: number;
  /** BL from the hull, and from the grid, at which each is no longer felt. */
  hullReach: number;
  gridReach: number;
  /** Seconds it takes to grow and to die down. */
  ease: number;
  /** The view: design pixels at its hardest, and shakes a second. Not with reduced motion. */
  view: { px: number; often: number };
}

/** What shakes the bed now. */
export interface Shaking {
  net: Net | null;
  /** How far the net's cue has come, 0 to 1, or null outside it. */
  cue: number | null;
}

const near = (gap: number, reach: number): number => Math.max(0, 1 - gap / reach);

/** How close the grid drags to (x, y), 0 to 1: as loud as it is heard. */
export function dragAt(
  tuning: ShakeTuning,
  bl: number,
  net: Net | null,
  x: number,
  y: number,
): number {
  return net ? near(net.gapToBand(x, y), tuning.gridReach * bl) : 0;
}

/** How hard the bed shakes at (x, y), 0 to 1. */
export function shakeAt(
  tuning: ShakeTuning,
  bl: number,
  { net, cue }: Shaking,
  x: number,
  y: number,
): number {
  if (cue !== null) return tuning.cue * Math.max(0, Math.min(1, cue));
  if (!net) return 0;
  const hull = tuning.hull * near(net.gapToHull(x, y), tuning.hullReach * bl);
  return Math.max(hull, dragAt(tuning, bl, net, x, y));
}

/** Where the view is pushed to at a time, in design pixels: a rumble, never a swing. */
export function shakeOffset(
  tuning: ShakeTuning,
  time: number,
  level: number,
): { x: number; y: number } {
  const far = tuning.view.px * level * level;
  const turn = time * tuning.view.often * Math.PI * 2;
  return {
    x: far * (0.6 * Math.sin(turn) + 0.4 * Math.sin(turn * 1.73 + 1.1)),
    y: far * (0.6 * Math.sin(turn * 1.21 + 2.4) + 0.4 * Math.sin(turn * 0.67 + 0.3)),
  };
}
