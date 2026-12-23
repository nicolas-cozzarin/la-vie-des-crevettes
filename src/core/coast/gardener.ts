import type { Point } from '../movement/collision';

/**
 * A small fish that keeps a lawn of algae on the rock (doc 11, "The reef";
 * T226). It swims about over its lawn and drives every visitor off with a
 * bump of its snout: a shove, and no harm. Now and then it goes off after
 * another fish, and its lawn is left alone for a while: whoever waited close
 * by can graze. Nothing here knows about the engine.
 */
export interface GardenerTuning {
  /** Seconds it stays over its lawn between two errands, least and most. */
  stays: readonly [number, number];
  /** Seconds an errand takes, least and most, and how far off the lawn it goes, in BL. */
  errand: readonly [number, number];
  far: number;
  /** BL a second it swims about, and goes at a visitor. */
  swims: number;
  dashes: number;
  /** BL past the lawn's edge at which a visitor is one too many. */
  minds: number;
  /** BL from its middle to the visitor's at which it bumps. */
  bumps: number;
  /** BL a second a bump sends the visitor off, at first, and the seconds it is felt. */
  shove: number;
  shoved: number;
  /** Seconds between two bumps. */
  draws: number;
}

export type GardenerPart = 'tends' | 'dashes' | 'draws' | 'errand';

export interface Lawn extends Point {
  /** Pixels from its middle to its edge. */
  r: number;
}

export class Gardener {
  x: number;
  y: number;
  heading = 0;
  part: GardenerPart = 'tends';
  /** What is left of the last bump: a push in pixels a second. */
  readonly push = { x: 0, y: 0 };
  private left: number;
  private goal: Point;
  /** Seconds since the last bump. */
  private since = Infinity;
  private readonly from = { x: 0, y: 0 };

  constructor(
    readonly lawn: Lawn,
    private readonly bl: number,
    private readonly tuning: GardenerTuning,
    private readonly random: () => number,
  ) {
    this.x = lawn.x;
    this.y = lawn.y;
    this.left = this.between(tuning.stays) * 0.6;
    this.goal = this.overLawn();
  }

  /** Whether it is off its lawn, on an errand. */
  get away(): boolean {
    return this.part === 'errand';
  }

  /** One step. Returns whether it bumped the visitor on it. */
  step(dt: number, visitor: Point): boolean {
    const { tuning, bl, lawn } = this;
    this.since += dt;
    this.left -= dt;
    const felt = Math.max(0, 1 - this.since / tuning.shoved) * tuning.shove * bl;
    this.push.x = this.from.x * felt;
    this.push.y = this.from.y * felt;

    if (this.part === 'errand') {
      if (this.left <= 0) this.tend();
      this.swim(dt, tuning.dashes * 0.6);
      return false;
    }
    if (this.part === 'draws') {
      if (this.since >= tuning.draws) this.tend();
      this.swim(dt, tuning.swims);
      return false;
    }
    const trespasses =
      Math.hypot(visitor.x - lawn.x, visitor.y - lawn.y) < lawn.r + tuning.minds * bl;
    if (!trespasses) {
      if (this.part === 'dashes') this.tend();
      if (this.left <= 0) {
        this.leave(visitor);
        return false;
      }
      if (this.swim(dt, tuning.swims)) this.goal = this.overLawn();
      return false;
    }
    this.part = 'dashes';
    this.goal = { x: visitor.x, y: visitor.y };
    this.swim(dt, tuning.dashes);
    const [dx, dy] = [visitor.x - this.x, visitor.y - this.y];
    if (Math.hypot(dx, dy) > tuning.bumps * bl) return false;
    // Always off the lawn, whichever side it came from.
    const [ox, oy] = [visitor.x - lawn.x, visitor.y - lawn.y];
    const out = Math.hypot(ox, oy);
    this.from.x = out > 1 ? ox / out : Math.cos(this.heading);
    this.from.y = out > 1 ? oy / out : Math.sin(this.heading);
    this.since = 0;
    this.part = 'draws';
    this.goal = this.overLawn();
    return true;
  }

  private tend(): void {
    if (this.part === 'errand') this.left = this.between(this.tuning.stays);
    this.part = 'tends';
    this.goal = this.overLawn();
  }

  /** Off after another fish, on the side away from the visitor. */
  private leave(visitor: Point): void {
    const { lawn, tuning, bl } = this;
    const away = Math.atan2(lawn.y - visitor.y, lawn.x - visitor.x) + (this.random() - 0.5) * 1.2;
    const far = lawn.r + tuning.far * bl;
    this.part = 'errand';
    this.left = this.between(tuning.errand);
    this.goal = { x: lawn.x + Math.cos(away) * far, y: lawn.y + Math.sin(away) * far };
  }

  /** Swims toward its goal, turning as it goes. Returns whether it is there. */
  private swim(dt: number, speed: number): boolean {
    const [dx, dy] = [this.goal.x - this.x, this.goal.y - this.y];
    const gap = Math.hypot(dx, dy);
    if (gap < 0.12 * this.bl) return true;
    const turn = Math.atan2(dy, dx) - this.heading;
    this.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 9);
    const go = Math.min(gap, speed * this.bl * dt);
    this.x += (dx / gap) * go;
    this.y += (dy / gap) * go;
    return false;
  }

  private overLawn(): Point {
    const angle = this.random() * Math.PI * 2;
    const r = Math.sqrt(this.random()) * this.lawn.r * 0.75;
    return { x: this.lawn.x + Math.cos(angle) * r, y: this.lawn.y + Math.sin(angle) * r };
  }

  private between([least, most]: readonly [number, number]): number {
    return least + this.random() * (most - least);
  }
}
