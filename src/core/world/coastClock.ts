import type { DayPhase } from '../feelings/types';
import type { Life } from '../progress/life';
import { DAY_PHASES, type DayCycleState } from './dayCycle';

/**
 * One clock for the whole coast (doc 17; T220). In the free life the time of
 * day and the tide come from the seconds this shrimp's line has lived, so they
 * go on from place to place and from one sitting to the next, and the save
 * needs no new field. When time is made to pass, as "Rest until dusk" does,
 * the seconds skipped are kept in the journal's counts.
 */

/** The count that holds the seconds the clock has been moved on by. */
const AHEAD = 'clockAhead';

export type Clock = Pick<Life, 'playSeconds' | 'stats'>;

export function coastSeconds(life: Clock): number {
  return life.playSeconds + (life.stats[AHEAD] ?? 0);
}

/** Makes this many more seconds pass. */
export function passTime(life: Clock, seconds: number): void {
  if (seconds > 0) life.stats[AHEAD] = (life.stats[AHEAD] ?? 0) + seconds;
}

type DayLength = Readonly<Record<DayPhase, number>>;

const wholeDay = (length: DayLength): number =>
  DAY_PHASES.reduce((sum, phase) => sum + length[phase], 0);

/** The time of day after this many seconds. At 0 the day has just begun. */
export function dayAt(seconds: number, length: DayLength): DayCycleState {
  const whole = wholeDay(length);
  let into = ((seconds % whole) + whole) % whole;
  for (const phase of DAY_PHASES) {
    if (into < length[phase]) return { phase, into };
    into -= length[phase];
  }
  return { phase: 'day', into: 0 };
}

/** Seconds until a part of the day next begins: none if it begins right now. */
export function untilPhase(seconds: number, phase: DayPhase, length: DayLength): number {
  const whole = wholeDay(length);
  let start = 0;
  for (const one of DAY_PHASES) {
    if (one === phase) break;
    start += length[one];
  }
  return (((start - seconds) % whole) + whole) % whole;
}
