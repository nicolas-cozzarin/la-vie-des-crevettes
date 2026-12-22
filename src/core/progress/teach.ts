import type { DayPhase } from '../feelings/types';

/**
 * What three of the challenges that teach (doc 12, "Challenges"; T159) need
 * to follow over time, before a stat is counted. The other two read what is
 * already counted: patches found underfoot, and leaving thin water. Nothing
 * here knows about the engine.
 */

/** "With the tide" (`c0.tide`): how much leaning against the flow is forgiven. */
export interface WithTheTideTuning {
  /** How far the input must point against the flow to count as swimming against it, 0 to 1. */
  lean: number;
  /** Seconds against the flow forgiven over the whole crossing. */
  forgiven: number;
}

/**
 * "With the tide" (`c0.tide`): the larva reaches landfall carried in by the
 * water, without swimming against it. A moment's lean back is forgiven.
 */
export class WithTheTide {
  private against = 0;

  constructor(private readonly tuning: WithTheTideTuning) {}

  /** One step. `push`: the input along the way the water runs, -1 to 1. `direction`: that way. */
  step(dt: number, push: number, direction: 1 | -1): void {
    if (push * direction <= -this.tuning.lean) this.against += dt;
  }

  /** Seconds spent swimming against the flow so far. */
  get secondsAgainst(): number {
    return this.against;
  }

  /** Carried in: no more than the forgiven seconds against the flow. */
  get carried(): boolean {
    return this.against <= this.tuning.forgiven;
  }
}

/** What a day's sleep needs to know on each step. */
export interface DaySleepInput {
  asleep: boolean;
  /** Lying still until dusk ("Rest until dusk"): choosing it does not break the sleep. */
  resting: boolean;
  /** Dug into the sand, all the way. */
  dugIn: boolean;
  /** The day phase is `day`. */
  day: boolean;
  /** How fast the day runs on this step. Left out, 1. */
  pace?: number;
}

/**
 * "A day's sleep" (`c2.daySleep`): asleep, dug into the sand, from early in
 * the day until dusk, without once waking or coming out. Resting until dusk
 * counts as the same sleep: the key that chooses it wakes the sleeper for a
 * moment, and it sleeps again at once. `need` is the seconds of the day that
 * one sleep must cover, at the day's pace.
 */
export class DaySleep {
  /** Seconds of the day the sleep under way has lasted, dug in throughout. */
  private run = 0;

  constructor(private readonly need: number) {}

  step(dt: number, input: DaySleepInput): void {
    // Dusk is judged on the sleep as it stood when the day ended.
    if (!input.day) return;
    const still = input.asleep || input.resting;
    this.run = still && input.dugIn ? this.run + dt * (input.pace ?? 1) : 0;
  }

  /** A new phase of the day. True at dusk if one sleep in the sand lasted until it, long enough. */
  phase(phase: DayPhase): boolean {
    const slept = phase === 'dusk' && this.run >= this.need;
    this.run = 0;
    return slept;
  }
}

/**
 * "Not again" (`c1.notAgain`): over one visit to a place, the anemones that
 * stung. Kept clear when at least one stung and none stung twice.
 */
export class StingVisit {
  private readonly stings = new Map<string, number>();

  stung(anemone: string): void {
    this.stings.set(anemone, (this.stings.get(anemone) ?? 0) + 1);
  }

  /** Stung, and never again by the same anemone, so far in this visit. */
  get keptClear(): boolean {
    if (this.stings.size === 0) return false;
    for (const times of this.stings.values()) if (times > 1) return false;
    return true;
  }
}
