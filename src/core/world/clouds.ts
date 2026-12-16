import type { Rect } from './zones';

/** Cloud shadows passing over the bed (section 11 of the plan, "Water that moves"). */
export interface CloudTuning {
  /** Seconds before the first, and between one and the next. */
  first: number;
  every: readonly [number, number];
  /** Pixels per second, and the way the wind blows, in radians. */
  speed: number;
  heading: number;
  /** Length along the wind and width across it, as shares of the view's width. */
  length: readonly [number, number];
  width: readonly [number, number];
}

export interface Cloud {
  /** Its middle, in the world. */
  x: number;
  y: number;
  /** Along the wind and across it, in pixels. */
  length: number;
  width: number;
}

/**
 * Cloud shadows: now and then by day, a soft shadow comes in on the wind
 * from beyond the view, passes over, and goes. Only seen: nothing is
 * startled by it. Nothing here draws.
 */
export class CloudShadows {
  readonly clouds: Cloud[] = [];
  private wait: number;

  constructor(
    private readonly tuning: CloudTuning,
    private readonly random: () => number,
  ) {
    this.wait = tuning.first;
  }

  /** `sky`: the sky can be seen and it is day, so a new cloud may come. */
  step(dt: number, sky: boolean, view: Rect): void {
    const t = this.tuning;
    const dx = Math.cos(t.heading);
    const dy = Math.sin(t.heading);
    const cx = view.x + view.w / 2;
    const cy = view.y + view.h / 2;
    const reach = Math.hypot(view.w, view.h) / 2;
    for (let index = this.clouds.length - 1; index >= 0; index--) {
      const cloud = this.clouds[index] as Cloud;
      cloud.x += dx * t.speed * dt;
      cloud.y += dy * t.speed * dt;
      // Gone downwind, past the view by its own length.
      const along = (cloud.x - cx) * dx + (cloud.y - cy) * dy;
      if (along > reach + cloud.length) this.clouds.splice(index, 1);
    }
    if (!sky) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    const [shortest, longest] = t.every;
    this.wait = shortest + this.random() * (longest - shortest);
    const length = view.w * between(t.length, this.random());
    const width = view.w * between(t.width, this.random());
    const back = reach + length / 2;
    const side = (this.random() - 0.5) * view.h * 0.8;
    this.clouds.push({
      x: cx - dx * back - dy * side,
      y: cy - dy * back + dx * side,
      length,
      width,
    });
  }

  /** How much shadow lies on a point, 0 to 1: full in a cloud's middle, fading to its edge. */
  coverAt(x: number, y: number): number {
    const dx = Math.cos(this.tuning.heading);
    const dy = Math.sin(this.tuning.heading);
    let most = 0;
    for (const cloud of this.clouds) {
      const along = ((x - cloud.x) * dx + (y - cloud.y) * dy) / (cloud.length / 2);
      const across = ((y - cloud.y) * dx - (x - cloud.x) * dy) / (cloud.width / 2);
      const distance = Math.hypot(along, across);
      if (distance >= 1) continue;
      most = Math.max(most, 1 - smooth(Math.max(0, (distance - 0.35) / 0.65)));
    }
    return most;
  }
}

function between(range: readonly [number, number], share: number): number {
  return range[0] + (range[1] - range[0]) * share;
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t);
}
