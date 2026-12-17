import type { DayPhase } from '../feelings/types';

/**
 * The pond's days and nights (doc 18, level 4, "What happens in the pond,
 * night by night"; T156): four of them, each about 90 s. The first dusk
 * brings how crowded ponds are. From the second night the water thins
 * everywhere at its end, and the first dawn after that brings why. As the
 * third night falls the shell becomes too small, so the shrimp is soft
 * among strangers before the water thins. The fourth night is the last.
 * Nothing here knows about the engine.
 */
export interface PondNightsTuning {
  /** How many days and nights there are; the last night ends the pond. */
  nights: number;
  /** From this night on, the water thins at the end of the night, through dawn. */
  thinFrom: number;
  /** The share of the night after which it is thin. */
  thinAt: number;
  /** The night whose dusk finds the shell too small. */
  molt: number;
}

/** What a phase of the day brings to the pond, as it begins. */
export type PondMoment = 'howDense' | 'nightWater' | 'molt' | 'lastNight';

export class PondNights {
  /** Which day it is, from 1. A day and the night after it, and its dawn, share a number. */
  day = 1;

  constructor(private readonly tuning: PondNightsTuning) {}

  /** A phase of the day has begun: what it brings. */
  begin(phase: DayPhase): PondMoment[] {
    const t = this.tuning;
    if (phase === 'day') this.day += 1;
    const moments: PondMoment[] = [];
    if (phase === 'dusk' && this.day === 1) moments.push('howDense');
    if (phase === 'dawn' && this.day === t.thinFrom) moments.push('nightWater');
    if (phase === 'dusk' && this.day === t.molt) moments.push('molt');
    if (phase === 'night' && this.day === t.nights) moments.push('lastNight');
    return moments;
  }

  /** Whether the water is thin now, everywhere at once, with nowhere better to go. */
  thin(phase: DayPhase, along: number): boolean {
    const t = this.tuning;
    if (this.day < t.thinFrom || this.day >= t.nights) return false;
    return phase === 'dawn' || (phase === 'night' && along >= t.thinAt);
  }
}
