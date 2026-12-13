import type { DayPhase } from './types';

/** How sleep comes and goes (doc 18, `sleep`; T136). Seconds, and fear from 0 to 1. */
export interface SleepTuning {
  /** Seconds tucked in or dug in, by day, with nothing stirring and fear low, before sleep comes. */
  after: number;
  /** Fear at or above this keeps sleep away, and ends it. */
  fear: number;
  /** Seconds asleep in one day that leave the shrimp rested for the night after. */
  rested: number;
}

/** What sleep needs to know on each step. */
export interface SleepInput {
  /** Tucked in under cover, dug in, or resting there, with nothing else under way. */
  tucked: boolean;
  /** The day phase is `day`. */
  day: boolean;
  /** A key other than a held Hide: a direction or an action. */
  stirring: boolean;
  fear: number;
  /** A hunter is present: from its `presence` until it has gone. */
  threat: boolean;
  /** How fast the day runs on this step: faster while resting until dusk, and sleep with it. Left out, 1. */
  pace?: number;
}

/** `fell` asleep; `woke` by a key, by moving out, by fear or by the end of the day; `roused` by a hunter. */
export type SleepEvent = 'fell' | 'woke' | 'roused';

/**
 * Sleep (doc 18, `sleep`; T136). By day, tucked in or dug in, with nothing
 * stirring and fear low, the shrimp falls asleep after a few seconds. A key
 * wakes it at once, and so does a fear that gets through; a hunter's
 * presence wakes it with a start. One that slept long enough in a day is
 * rested from dusk until dawn; one a hunter woke, that did not, is short of
 * sleep until dawn. What sleep does to fear, comfort, the body,
 * the screen and the sound is for the others to read from `asleep` and
 * `rested`.
 */
export class Sleep {
  private calmFor = 0;
  private sleeping = false;
  /** Seconds asleep since the last dusk, at the pace of the day. */
  private sleptToday = 0;
  /** Woken by a hunter since the last dusk. */
  private rousedToday = false;
  private restedNow = false;
  private shortNow = false;

  constructor(private readonly tuning: SleepTuning) {}

  get asleep(): boolean {
    return this.sleeping;
  }

  /** Slept enough by day: from dusk until dawn. */
  get rested(): boolean {
    return this.restedNow;
  }

  /** Woken by a hunter and not slept enough after: from dusk until dawn. */
  get shortOfSleep(): boolean {
    return this.shortNow;
  }

  /** Seconds asleep since the last dusk. */
  get slept(): number {
    return this.sleptToday;
  }

  step(dt: number, input: SleepInput): SleepEvent | null {
    const t = this.tuning;
    if (this.sleeping) {
      if (input.threat) return this.end('roused');
      if (input.stirring || !input.tucked || !input.day || input.fear >= t.fear) {
        return this.end('woke');
      }
      this.sleptToday += dt * (input.pace ?? 1);
      return null;
    }
    const calm =
      input.tucked && input.day && !input.stirring && !input.threat && input.fear < t.fear;
    this.calmFor = calm ? this.calmFor + dt * (input.pace ?? 1) : 0;
    if (this.calmFor < t.after) return null;
    this.sleeping = true;
    return 'fell';
  }

  /**
   * A new phase of the day. At dusk, rested if it slept enough; short of
   * sleep if a hunter woke it and it did not; neither if it never slept.
   * At dawn, the night is over.
   */
  phase(phase: DayPhase): void {
    if (phase === 'dusk') {
      this.restedNow = this.sleptToday >= this.tuning.rested;
      this.shortNow = !this.restedNow && this.rousedToday;
      this.sleptToday = 0;
      this.rousedToday = false;
    } else if (phase === 'dawn') {
      this.restedNow = false;
      this.shortNow = false;
    }
  }

  private end(event: 'woke' | 'roused'): SleepEvent {
    if (event === 'roused') this.rousedToday = true;
    this.sleeping = false;
    this.calmFor = 0;
    return event;
  }
}
