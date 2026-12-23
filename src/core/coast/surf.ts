/**
 * The surf along a beach (doc 11, "The cove"; T225): a wave runs in, stands,
 * and drains back, again and again. Under it the water shoves toward the
 * beach, then pulls away from it, hardest at the beach and not at all where
 * the zone ends. It is a function of the seconds, so everything that lives in
 * it agrees on where the wave is. Nothing here knows about the engine.
 */
export interface SurfTuning {
  /** Seconds from one wave to the next. */
  every: number;
  /** The share of that the wave runs in for, and from when to when it drains. */
  runsIn: number;
  drains: readonly [number, number];
  /** BL a second at the beach, running in and draining. */
  shove: number;
  pull: number;
}

export type SurfPart = 'in' | 'stands' | 'out' | 'waits';

export interface SurfNow {
  part: SurfPart;
  /** How far into the part it is, 0 to 1. */
  along: number;
  /** How the water moves at the beach: BL a second, toward it when positive. */
  speed: number;
}

export function surfAt(seconds: number, tuning: SurfTuning): SurfNow {
  const { every, runsIn, shove, pull } = tuning;
  const [from, until] = tuning.drains;
  const at = (((seconds % every) + every) % every) / every;
  if (at < runsIn) {
    const along = at / runsIn;
    return { part: 'in', along, speed: shove * Math.sin(Math.PI * along) };
  }
  if (at < from) return { part: 'stands', along: (at - runsIn) / (from - runsIn), speed: 0 };
  if (at < until) {
    const along = (at - from) / (until - from);
    return { part: 'out', along, speed: -pull * Math.sin(Math.PI * along) };
  }
  return { part: 'waits', along: (at - until) / (1 - until), speed: 0 };
}

/** How much of the surf is felt this far from the beach: all of it there, none at the zone's end. */
export function surfShare(fromBeach: number, reach: number): number {
  return Math.max(0, Math.min(1, 1 - fromBeach / reach));
}
