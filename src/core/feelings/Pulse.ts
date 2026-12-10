import { approach } from '../movement/angles';
import type { Mood } from './mood';

/** Numbers for the heart (doc 18, `pulse`). The game's are `PULSE` in `src/data/tuning.ts`. */
export interface PulseTuning {
  /** Beats per second for each mood, for a wary shrimp and for a sleeping one. */
  rates: Readonly<Record<Mood | 'wary' | 'asleep', number>>;
  /** Seconds the beat after a fright comes late. */
  late: number;
  /** From the late beat on, the rate is this many times its value... */
  race: number;
  /** ...and eases back to it over this many seconds. */
  easeBack: number;
  /** Seconds the rate takes to follow a change of mood. */
  follow: number;
  /** Seconds a beat's swell lasts at most. Never more than half a beat. */
  swell: number;
}

/** What the heart answers to on one step. */
export interface PulseState {
  mood: Mood;
  wary: boolean;
  /** The `startled` condition. Its start is the fright: the next beat comes late. */
  startled: boolean;
  /** Not built yet (doc 18, `sleep`). Left out, awake. */
  asleep?: boolean;
}

/** The rate the heart settles to: afraid first, then asleep, then wary, then the mood. */
export function restingRate(state: PulseState, tuning: PulseTuning): number {
  const rates = tuning.rates;
  if (state.mood === 'afraid') return rates.afraid;
  if (state.asleep === true) return rates.asleep;
  if (state.wary) return rates.wary;
  return rates[state.mood];
}

/**
 * The heart of one shrimp, seen through the shell. It beats slowly at rest
 * and quickly in fear. At a fright it misses: the next beat comes late, then
 * it races and eases back. Crayfish hearts do this (SCHAPKER2002). See doc
 * 18, `pulse`.
 */
export class Pulse {
  /** 0 to 1 through one beat. A beat comes as it reaches 1. */
  private phase = 0;
  private rate: number | null = null;
  private lateLeft = 0;
  /** The fright's race begins with the late beat. */
  private raceWaits = false;
  private raceLeft = 0;
  private wasStartled = false;
  private sinceBeat = Infinity;

  constructor(private readonly tuning: PulseTuning) {}

  /** Beats per second now, with the race after a fright. 0 while a beat is held back. */
  get beatsPerSecond(): number {
    if (this.lateLeft > 0) return 0;
    return (this.rate ?? 0) * this.raceFactor();
  }

  /** 0 to 1: how far the beat swells the heart now. */
  get swell(): number {
    const rate = (this.rate ?? 1) * this.raceFactor();
    const length = Math.min(this.tuning.swell, 0.5 / rate);
    if (this.sinceBeat >= length) return 0;
    return Math.sin((Math.PI * this.sinceBeat) / length);
  }

  /** One step. Returns how many beats came in it: 0, or 1 on any frame but a very long one. */
  step(dt: number, state: PulseState): number {
    const t = this.tuning;
    if (state.startled && !this.wasStartled) {
      this.lateLeft = t.late;
      this.raceWaits = true;
    }
    this.wasStartled = state.startled;

    const target = restingRate(state, t);
    this.rate =
      this.rate === null ? target : this.rate + (target - this.rate) * approach(dt, t.follow);
    this.sinceBeat += dt;
    this.raceLeft = Math.max(0, this.raceLeft - dt);

    // A held beat waits; the rest of the step runs.
    const held = Math.min(dt, this.lateLeft);
    this.lateLeft -= held;
    let running = dt - held;
    let beats = 0;
    while (running > 0) {
      const perSecond = this.rate * this.raceFactor();
      const toBeat = (1 - this.phase) / perSecond;
      if (toBeat > running) {
        this.phase += running * perSecond;
        break;
      }
      running -= toBeat;
      this.phase = 0;
      beats += 1;
      this.sinceBeat = running;
      if (this.raceWaits) {
        this.raceWaits = false;
        this.raceLeft = t.easeBack;
      }
    }
    return beats;
  }

  private raceFactor(): number {
    if (this.raceLeft <= 0) return 1;
    return 1 + (this.tuning.race - 1) * (this.raceLeft / this.tuning.easeBack);
  }
}
