/**
 * The tide on the open coast (doc 17, "One clock for the whole coast"; T220):
 * the sea stands high, goes down, stands low and comes back. It is a pure
 * function of the seconds played, so every place of the coast agrees on it and
 * a save needs nothing new. Nothing here knows about the engine.
 */

export const TIDE_PHASES = ['high', 'falling', 'low', 'rising'] as const;
export type TidePhase = (typeof TIDE_PHASES)[number];

/** Seconds each part of the tide lasts. */
export type TideTuning = Readonly<Record<TidePhase, number>>;

export interface TideNow {
  phase: TidePhase;
  /** How far into the phase it is, 0 to 1. */
  along: number;
  /** How high the water stands: 0 at low tide, 1 at high tide. */
  level: number;
  /** How the water runs: 1 as it comes in fastest, -1 as it goes out fastest, 0 when it stands. */
  run: number;
}

/** Seconds of one whole tide. */
export function tideLength(tuning: TideTuning): number {
  return TIDE_PHASES.reduce((sum, phase) => sum + tuning[phase], 0);
}

/** Seconds into the tide at which a phase begins. */
export function tideStart(phase: TidePhase, tuning: TideTuning): number {
  let start = 0;
  for (const one of TIDE_PHASES) {
    if (one === phase) return start;
    start += tuning[one];
  }
  return start;
}

/** The tide after this many seconds of play. At 0 it has just come up. */
export function tideAt(seconds: number, tuning: TideTuning): TideNow {
  const whole = tideLength(tuning);
  let into = ((seconds % whole) + whole) % whole;
  for (const phase of TIDE_PHASES) {
    const length = tuning[phase];
    if (into < length) {
      const along = into / length;
      return { phase, along, ...stand(phase, along) };
    }
    into -= length;
  }
  return { phase: 'high', along: 0, level: 1, run: 0 };
}

/** Slow to turn and quickest half way, as a tide runs. */
function stand(phase: TidePhase, along: number): { level: number; run: number } {
  if (phase === 'high') return { level: 1, run: 0 };
  if (phase === 'low') return { level: 0, run: 0 };
  const eased = (1 - Math.cos(Math.PI * along)) / 2;
  const speed = Math.sin(Math.PI * along);
  return phase === 'rising' ? { level: eased, run: speed } : { level: 1 - eased, run: -speed };
}
