/** Showers (section 11 of the plan, "Water that moves" and "Not a postcard"; T149, T150). */
export interface RainTuning {
  /** Seconds before the first shower may come, and between the end of one and the next. */
  first: number;
  every: readonly [number, number];
  /** Seconds a shower lasts, and seconds it takes to come on and to die away. */
  lasts: readonly [number, number];
  ramp: number;
  /**
   * Where the place browns after rain: seconds of full rain for the water to
   * turn fully, and seconds for it to clear again once the rain has stopped.
   */
  stain: { rise: number; fade: number };
}

/**
 * Short showers by day, where a place is open to the sky. While one falls,
 * `intensity` comes up from 0 to 1 and goes back; the water browns as it
 * falls and clears slowly after (`stain`). Only seen: nothing in play
 * depends on it, and the shrimp is not startled. Nothing here draws.
 */
export class Showers {
  private wait: number;
  /** Seconds into the shower falling now, and how long it lasts; null between showers. */
  private shower: { elapsed: number; length: number } | null = null;
  private stained = 0;

  constructor(
    private readonly tuning: RainTuning,
    private readonly random: () => number,
  ) {
    this.wait = tuning.first;
  }

  /** `day`: a new shower may start. One that has started falls to its end. */
  step(dt: number, day: boolean): void {
    const { tuning } = this;
    if (this.shower) {
      this.shower.elapsed += dt;
      if (this.shower.elapsed >= this.shower.length) {
        this.shower = null;
        this.wait = this.pick(tuning.every);
      }
    } else if (day) {
      this.wait -= dt;
      if (this.wait <= 0) this.now();
    }
    const rain = this.intensity;
    if (rain > 0) this.stained = Math.min(1, this.stained + (dt * rain) / tuning.stain.rise);
    else this.stained = Math.max(0, this.stained - dt / tuning.stain.fade);
  }

  /** A shower at once (`?debug`, F2). */
  now(): void {
    if (this.shower) return;
    this.shower = { elapsed: 0, length: this.pick(this.tuning.lasts) };
  }

  /** How hard it is raining, 0 to 1. */
  get intensity(): number {
    if (!this.shower) return 0;
    const { elapsed, length } = this.shower;
    const ramp = this.tuning.ramp;
    return Math.max(0, Math.min(1, elapsed / ramp, (length - elapsed) / ramp));
  }

  /** How brown the water has turned, 0 to 1. */
  get stain(): number {
    return this.stained;
  }

  private pick([low, high]: readonly [number, number]): number {
    return low + (high - low) * this.random();
  }
}
