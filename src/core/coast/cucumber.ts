import type { Point } from '../movement/collision';

/**
 * A sea cucumber (doc 17, "Life"; doc 11, "The boulders"; T231). It creeps
 * round over the sand, always, too slowly to be seen to move at a glance. What
 * it swallows at one end it leaves at the other: a string of clean sand along
 * the way it came. Nothing here knows about the engine.
 */
export interface CucumberTuning {
  /** BL a second it creeps. */
  creeps: number;
  /** How many heaps of sand lie behind it, and BL between two. */
  heaps: number;
  apart: number;
  /** BL from its middle to its hind end. */
  behind: number;
}

export interface Round extends Point {
  /** Pixels from the middle of its round to its path. */
  r: number;
  /** Where on it it begins, in radians, and which way round it goes. */
  from: number;
  way: 1 | -1;
}

/** How far its round goes in and out, as a share of how wide it is. */
export const WAVERS = 0.12;

export class Cucumber {
  x = 0;
  y = 0;
  heading = 0;
  /** The heaps, the freshest first. */
  readonly trail: Point[] = [];
  /** Pixels gone along its round. */
  private gone = 0;
  private sinceHeap = 0;

  constructor(
    private readonly round: Round,
    private readonly bl: number,
    private readonly tuning: CucumberTuning,
  ) {
    // It has been at it for a long time.
    for (let index = 0; index < tuning.heaps; index++) {
      this.trail.push(this.pathAt(-(tuning.behind + index * tuning.apart) * bl));
    }
    this.place();
  }

  /** One step. Returns whether it left a heap on it. */
  step(dt: number): boolean {
    const { creeps, apart, behind } = this.tuning;
    const by = creeps * this.bl * dt;
    this.gone += by;
    this.sinceHeap += by;
    this.place();
    if (this.sinceHeap < apart * this.bl) return false;
    this.sinceHeap -= apart * this.bl;
    // The oldest is worked back into the sand.
    this.trail.pop();
    this.trail.unshift(this.pathAt(this.gone - behind * this.bl));
    return true;
  }

  private place(): void {
    const at = this.pathAt(this.gone);
    this.x = at.x;
    this.y = at.y;
    const ahead = this.pathAt(this.gone + 0.2 * this.bl);
    this.heading = Math.atan2(ahead.y - at.y, ahead.x - at.x);
  }

  /** Its round is not quite a circle: it wavers in and out. */
  private pathAt(along: number): Point {
    const { x, y, r, from, way } = this.round;
    const angle = from + (way * along) / r;
    const out = r * (1 + WAVERS * Math.sin((along / r) * 3));
    return { x: x + Math.cos(angle) * out, y: y + Math.sin(angle) * out };
  }
}
