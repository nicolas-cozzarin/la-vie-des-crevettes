import type { Rect } from './zones';

/** Fine specks hanging in the water (section 11 of the plan, "Water that moves"). */
export interface SpeckTuning {
  /** How many are in view at once. */
  count: number;
  /** Pixels per second each wanders of its own, in still water. */
  wander: number;
  /** Seconds each one lives, fading in and out. */
  life: readonly [number, number];
}

export interface Speck {
  x: number;
  y: number;
  /** Its own slow wander, in pixels per second. */
  wx: number;
  wy: number;
  age: number;
  life: number;
  /** 0 to 1, fixed for its life: how large and how clear it is. */
  size: number;
}

/** The water's speed at a point, in pixels per second. */
export type Flow = (x: number, y: number) => { vx: number; vy: number };

/**
 * Specks of silt hanging in the water, in view. Each is carried by the water
 * where it runs, however slowly, so the player sees which way it goes; in
 * still water they only wander a little. Each fades in and out over a few
 * seconds, and comes back somewhere else in view. Nothing here draws.
 */
export class SpeckField {
  readonly specks: Speck[] = [];

  constructor(
    private readonly tuning: SpeckTuning,
    private readonly random: () => number,
    view: Rect,
  ) {
    for (let index = 0; index < tuning.count; index++) {
      const speck: Speck = { x: 0, y: 0, wx: 0, wy: 0, age: 0, life: 1, size: 0 };
      this.place(speck, view);
      // Each starts part way through its life, so they do not all fade in at once.
      speck.age = this.random() * speck.life;
      this.specks.push(speck);
    }
  }

  step(dt: number, view: Rect, flow: Flow): void {
    for (const speck of this.specks) {
      speck.age += dt;
      const outside =
        speck.x < view.x ||
        speck.y < view.y ||
        speck.x > view.x + view.w ||
        speck.y > view.y + view.h;
      if (speck.age >= speck.life || outside) {
        this.place(speck, view);
        continue;
      }
      const water = flow(speck.x, speck.y);
      speck.x += (water.vx + speck.wx) * dt;
      speck.y += (water.vy + speck.wy) * dt;
    }
  }

  /** 0 at birth and at the end of its life, 1 halfway. */
  static fade(speck: Speck): number {
    return Math.max(0, Math.sin((Math.PI * speck.age) / speck.life));
  }

  private place(speck: Speck, view: Rect): void {
    const [from, to] = this.tuning.life;
    const angle = this.random() * Math.PI * 2;
    const wander = this.tuning.wander * (0.3 + 0.7 * this.random());
    speck.x = view.x + this.random() * view.w;
    speck.y = view.y + this.random() * view.h;
    speck.wx = Math.cos(angle) * wander;
    speck.wy = Math.sin(angle) * wander;
    speck.age = 0;
    speck.life = from + this.random() * (to - from);
    speck.size = this.random();
  }
}
