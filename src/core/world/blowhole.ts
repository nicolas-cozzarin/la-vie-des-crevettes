import type { Point } from '../movement/collision';

/**
 * The blowhole (doc 17, "Water, weather and sound"; T222): a hollow under the
 * rock that the swell runs into. When the sea stands high enough, each big
 * swell is driven up through the hole in a burst. Near it the water shoves
 * whatever is there outward. Nothing here knows about the engine.
 */
export interface BlowholeTuning {
  /** The tide's level from which it blows, 0 to 1. */
  from: number;
  /** Seconds between two bursts, least and most. */
  every: readonly [number, number];
  /** Seconds a burst lasts. */
  lasts: number;
  /** The share of a burst that pushes, from its start. */
  push: number;
  /** BL a second it pushes, right at the hole, and how far out it is felt, in BL. */
  shove: number;
  reach: number;
}

export class Blowhole {
  /** Seconds into the burst under way, or null between two. */
  private into: number | null = null;
  private wait: number;

  constructor(
    readonly at: Point,
    private readonly tuning: BlowholeTuning,
    private readonly random: () => number,
  ) {
    this.wait = this.pause() / 2;
  }

  /** How far the burst under way has gone, 0 to 1, or null when there is none. */
  get burst(): number | null {
    return this.into === null ? null : Math.min(1, this.into / this.tuning.lasts);
  }

  /** One step. Returns true when a burst begins. */
  step(dt: number, level: number): boolean {
    if (this.into !== null) {
      this.into += dt;
      if (this.into >= this.tuning.lasts) this.into = null;
      return false;
    }
    if (level < this.tuning.from) return false;
    this.wait -= dt;
    if (this.wait > 0) return false;
    this.wait = this.pause();
    this.into = 0;
    return true;
  }

  /** Pixels a second the burst pushes a body here, straight out from the hole. */
  push(x: number, y: number, bodyLengthPx: number): Point {
    const burst = this.burst;
    const { push, reach, shove } = this.tuning;
    if (burst === null || burst >= push) return { x: 0, y: 0 };
    const dx = x - this.at.x;
    const dy = y - this.at.y;
    const away = Math.hypot(dx, dy);
    const near = 1 - away / (reach * bodyLengthPx);
    if (near <= 0) return { x: 0, y: 0 };
    const speed = shove * bodyLengthPx * near * (1 - burst / push);
    return away < 1 ? { x: speed, y: 0 } : { x: (dx / away) * speed, y: (dy / away) * speed };
  }

  private pause(): number {
    const [least, most] = this.tuning.every;
    return least + (most - least) * this.random();
  }
}
