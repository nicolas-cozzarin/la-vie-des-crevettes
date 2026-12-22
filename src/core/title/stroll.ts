/** The shrimp of the title (doc 12, "Title"; T161). Seconds, and pixels of the design. */
export interface StrollTuning {
  /** Where it stops, clear of the words. The first is where it stands as the title opens. */
  stops: readonly { x: number; y: number }[];
  /** Seconds at a stop: least and most. */
  rest: readonly [number, number];
  /** Seconds after it stops before it cleans its antennae, and for how long. */
  groomAfter: number;
  groom: number;
  /** This close to a stop is there. */
  reach: number;
}

export interface StrollStep {
  /** Which way it walks, or none. */
  axis: { x: number; y: number };
  grooming: boolean;
}

/**
 * A shrimp with nothing asked of it: it stands a while, cleans its antennae,
 * walks a few steps to another place, and stands again.
 */
export class Stroll {
  private at = 0;
  private restFor: number;
  private stoodFor = 0;
  private walking = false;

  constructor(
    private readonly tuning: StrollTuning,
    private readonly random: () => number,
  ) {
    this.restFor = this.rest();
  }

  step(dt: number, x: number, y: number): StrollStep {
    const t = this.tuning;
    const stop = t.stops[this.at] ?? { x, y };
    if (this.walking) {
      const dx = stop.x - x;
      const dy = stop.y - y;
      const far = Math.hypot(dx, dy);
      if (far > t.reach) return { axis: { x: dx / far, y: dy / far }, grooming: false };
      this.walking = false;
      this.stoodFor = 0;
      this.restFor = this.rest();
    }
    this.stoodFor += dt;
    if (this.stoodFor >= this.restFor && t.stops.length > 1) {
      // Any other stop but this one.
      this.at = (this.at + 1 + Math.floor(this.random() * (t.stops.length - 1))) % t.stops.length;
      this.walking = true;
    }
    const since = this.stoodFor - t.groomAfter;
    return { axis: { x: 0, y: 0 }, grooming: !this.walking && since >= 0 && since < t.groom };
  }

  private rest(): number {
    const [least, most] = this.tuning.rest;
    return least + (most - least) * this.random();
  }
}
