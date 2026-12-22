/** When a calm shrimp cleans itself (doc 02; doc 10, "Comfort"; T160). Seconds, and comfort from 0 to 1. */
export interface GroomingTuning {
  /** Comfort above which it begins. */
  comfort: number;
  /** Seconds idle and at ease before it begins. */
  after: number;
  /** Seconds a bout lasts: one antenna, then the other. */
  bout: number;
  /** Seconds after a bout before the next may begin. */
  again: number;
}

/** What grooming needs to know on each step. */
export interface GroomingInput {
  /** Standing on the bed with no key held and nothing under way. */
  idle: boolean;
  /** The mood is a quiet one, with no wariness, no hunter about and no antenna sore. */
  atEase: boolean;
  comfort: number;
}

/**
 * Grooming is not a button (doc 02). A calm, idle shrimp draws one antenna
 * through its front legs, then the other. A key or a fright ends it at once,
 * and a bout that was cut short does not count.
 */
export class Grooming {
  private readyFor = 0;
  private groomedFor: number | null = null;
  private since = Infinity;

  constructor(private readonly tuning: GroomingTuning) {}

  /** The antennae are being cleaned now. */
  get on(): boolean {
    return this.groomedFor !== null;
  }

  /** Returns true on the step that a bout is finished. */
  step(dt: number, input: GroomingInput): boolean {
    const t = this.tuning;
    this.since += dt;
    if (!input.idle || !input.atEase) {
      this.readyFor = 0;
      this.groomedFor = null;
      return false;
    }
    if (this.groomedFor !== null) {
      this.groomedFor += dt;
      if (this.groomedFor < t.bout) return false;
      this.groomedFor = null;
      this.readyFor = 0;
      this.since = 0;
      return true;
    }
    this.readyFor = input.comfort > t.comfort ? this.readyFor + dt : 0;
    if (this.readyFor >= t.after && this.since >= t.again) this.groomedFor = 0;
    return false;
  }
}
