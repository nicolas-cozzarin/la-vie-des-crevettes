import type { DayPhase } from '../feelings/types';

/**
 * The pond's days and nights (doc 18, level 4, "The pond"; T156, D50, T192):
 * three of them, each about a minute. Each phase of the day may bring one
 * thing: something to try, or something seen. It waits for the narrator to
 * be free, and the day waits for it: a phase that brings something does not
 * end before that has come and gone. On the second night the water thins
 * everywhere, until dawn. The third night is the last. Nothing here knows
 * about the engine.
 */

/** What the pond brings, by name: the aims, and the body turned dark. */
export type PondBeat =
  | 'hide'
  | 'greet'
  | 'dark'
  | 'rest'
  | 'breathe'
  | 'molt'
  // In "Another pond" (D51): the first night as it was, what each change brings, and the last calm day.
  | 'again'
  | 'room'
  | 'sand'
  | 'sheets'
  | 'stirred'
  | 'eat'
  | 'stay';

export interface PondNightsTuning {
  /** The phase the first day opens at. Left out, day. */
  start?: DayPhase;
  /** How many days and nights there are; the last night ends the pond. */
  nights: number;
  /** The day after whose dawn the pond is left for a while, and something in it changes (D51). Left out, none. */
  until?: number;
  /** The night on which the water thins, until the dawn has passed; each night; or none. */
  thin: number | 'each' | null;
  /** The share of that night after which it is thin. */
  thinAt: number;
  /** What each phase of each day brings, in order. */
  brings: readonly { day: number; phase: DayPhase; what: PondBeat }[];
}

export class PondNights {
  /** Which day it is, from 1. A day and the night after it, and its dawn, share a number. */
  day = 1;
  /** What the phase under way has still to bring, or null. */
  private due: PondBeat | null;

  constructor(private readonly tuning: PondNightsTuning) {
    this.due = this.brought(tuning.start ?? 'day');
  }

  /**
   * A phase of the day has begun. What the one before had still to bring is
   * let go. Returns whether this is the last night.
   */
  begin(phase: DayPhase): boolean {
    if (phase === 'day') this.day += 1;
    this.due = this.brought(phase);
    return phase === 'night' && this.day >= this.tuning.nights;
  }

  /** The dawn of the last day here has passed: something in the pond changes now (D51). */
  get over(): boolean {
    return this.tuning.until !== undefined && this.day > this.tuning.until;
  }

  /** What comes now, once: when `ready`, the narrator being free. */
  take(ready: boolean): PondBeat | null {
    if (!ready || this.due === null) return null;
    const what = this.due;
    this.due = null;
    return what;
  }

  /** Whether the phase under way has still something to bring. */
  get waiting(): boolean {
    return this.due !== null;
  }

  /** Whether the water is thin now, everywhere but where a wheel churns it. */
  thin(phase: DayPhase, along: number): boolean {
    const t = this.tuning;
    if (t.thin !== 'each' && this.day !== t.thin) return false;
    return phase === 'dawn' || (phase === 'night' && along >= t.thinAt);
  }

  private brought(phase: DayPhase): PondBeat | null {
    const found = this.tuning.brings.find((one) => one.day === this.day && one.phase === phase);
    return found?.what ?? null;
  }
}
