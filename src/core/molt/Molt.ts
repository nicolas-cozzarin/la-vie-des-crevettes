import type { MoltMoment, MoltPhase } from '../gameEvents';

/** Where a molt is: not at all, one of the phases of doc 10, or hardening. */
export type MoltStage = 'none' | MoltPhase | 'hardened';

export interface MoltTuning {
  /** Seconds of Hide in cover before the molt begins. */
  shelter: number;
  /** Seconds of the molt itself, without input. */
  molt: number;
  /** Seconds soft afterwards. */
  soft: number;
  /** The same two for every molt after a life's first, which needs no explaining. */
  later: { molt: number; soft: number };
  /** Seconds the body takes to harden and grow. */
  hardened: number;
  /** Seconds of one premolt scratch, and the gap before the next, from and to. */
  scratch: number;
  scratchGap: [number, number];
  /** Speed while soft, as a share. */
  softSpeed: number;
}

/** `moment`: the old shell opens, or the body is free of it, within the molt itself (T325). */
export type MoltEvent =
  { type: 'phase'; phase: MoltStage } | { type: 'moment'; moment: MoltMoment } | { type: 'done' };

/**
 * One molt (doc 10, "Molting"). The signal waits until the shrimp shelters.
 * A moment of Hide in any cover begins the molt: some seconds without input
 * while the body gets out of its old shell (`emerging`). Then it is soft and
 * slow for a while, and hardens and grows. A life's first molt takes longer
 * than the later ones, since the narrator explains it (T327).
 */
export class Molt {
  stage: MoltStage = 'none';
  /** Seconds in the stage. */
  time = 0;
  private sheltered = 0;
  private nextScratch = 0;
  /** Seconds this molt lasts, and the soft time after it. */
  private lengths: { molt: number; soft: number };

  constructor(
    private readonly tuning: MoltTuning,
    private readonly random: () => number,
  ) {
    this.lengths = tuning;
  }

  /** The shell has become too small. `later`: this life has molted before. */
  signal(later = false): MoltEvent[] {
    if (this.stage !== 'none') return [];
    this.lengths = later ? this.tuning.later : this.tuning;
    this.nextScratch = this.gap();
    return this.enter('signal');
  }

  /** `tucked`: the shrimp is hidden under cover on this step. */
  step(dt: number, tucked: boolean): MoltEvent[] {
    if (this.stage === 'none') return [];
    this.time += dt;
    const t = this.tuning;
    switch (this.stage) {
      case 'signal':
        if (tucked) return this.enter('shelter');
        return [];
      case 'shelter':
        if (!tucked) return this.enter('signal');
        this.sheltered += dt;
        if (this.sheltered >= t.shelter) return this.enter('molt');
        return [];
      case 'molt':
        return this.time >= this.lengths.molt ? this.enter('soft') : [];
      case 'soft':
        return this.time >= this.lengths.soft ? this.enter('hardened') : [];
      case 'hardened':
        if (this.time < t.hardened) return [];
        this.stage = 'none';
        this.time = 0;
        return [{ type: 'phase', phase: 'none' }, { type: 'done' }];
    }
  }

  /** The keys do nothing: the molt itself. */
  get locked(): boolean {
    return this.stage === 'molt';
  }

  /** No threat may start, from the shelter until the shell is hard. */
  get guarded(): boolean {
    return this.stage === 'shelter' || this.stage === 'molt' || this.stage === 'soft';
  }

  /** Waiting to molt: the `premolt` condition. */
  get premolt(): boolean {
    return this.stage === 'signal' || this.stage === 'shelter';
  }

  /** Share of the player's speed. */
  get speed(): number {
    return this.stage === 'soft' ? this.tuning.softSpeed : 1;
  }

  /** 0 to 1 through the molt itself, or 0. */
  get through(): number {
    return this.stage === 'molt' ? Math.min(1, this.time / this.lengths.molt) : 0;
  }

  /** Seconds this molt leaves the body soft. */
  get softFor(): number {
    return this.lengths.soft;
  }

  /** 0 to 1 through the hardening, when the body takes its colour and grows. 0 otherwise. */
  get hardening(): number {
    return this.stage === 'hardened' ? Math.min(1, this.time / this.tuning.hardened) : 0;
  }

  /** A rear leg scratches the shell now, while waiting to molt. */
  get scratching(): boolean {
    if (!this.premolt) return false;
    while (this.time >= this.nextScratch + this.tuning.scratch) {
      this.nextScratch += this.tuning.scratch + this.gap();
    }
    return this.time >= this.nextScratch;
  }

  private gap(): number {
    const [from, to] = this.tuning.scratchGap;
    return from + (to - from) * this.random();
  }

  private enter(stage: MoltStage): MoltEvent[] {
    // Waiting and sheltering are one stretch of time for the scratches.
    const keepTime =
      (stage === 'shelter' && this.stage === 'signal') ||
      (stage === 'signal' && this.stage === 'shelter');
    if (stage === 'signal' && this.stage === 'shelter') this.sheltered = 0;
    if (stage === 'shelter') this.sheltered = 0;
    if (!keepTime) this.time = 0;
    this.stage = stage;
    return [{ type: 'phase', phase: stage }];
  }
}
