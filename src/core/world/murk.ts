/** How the murk thickens and clears (section 11 of the plan, "Not a postcard"; T146). */
export interface MurkTuning {
  /** Seconds for the slow swell and for the quicker one laid over it. */
  slow: number;
  quick: number;
  /** How much of the change the quick swell makes, from 0 to 1. */
  quickShare: number;
}

/**
 * The water's murk over time: 0 when it is clearest, 1 when it is thickest.
 * Two slow swells of different lengths, each started at its own point, so
 * the water never repeats the same way and no two places keep in step.
 * Nothing here draws, and nothing in play depends on it: it is only seen.
 */
export class Murk {
  private time = 0;
  private readonly phases: readonly [number, number];

  constructor(
    private readonly tuning: MurkTuning,
    random: () => number,
  ) {
    this.phases = [random() * Math.PI * 2, random() * Math.PI * 2];
  }

  step(dt: number): void {
    this.time += dt;
  }

  /** From 0, clear, to 1, thick. */
  get thickness(): number {
    const { slow, quick, quickShare } = this.tuning;
    const wave = (period: number, phase: number) =>
      Math.sin((this.time / period) * Math.PI * 2 + phase);
    const swell =
      (1 - quickShare) * wave(slow, this.phases[0]) + quickShare * wave(quick, this.phases[1]);
    return 0.5 + 0.5 * swell;
  }
}
