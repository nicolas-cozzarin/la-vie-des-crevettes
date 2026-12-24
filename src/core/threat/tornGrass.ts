/**
 * The small plants on the bed where the net passes (doc 10, "The net"; D63,
 * T333). They lean away as it comes. Under its front edge they are torn off:
 * stubs stay in the sand, and the blades go up in the dust, tumble, and come
 * to lie on the bed. What the net has torn stays torn. Nothing here knows
 * about the engine.
 */

import type { Net } from './net';

export interface GrassTuning {
  /** BL ahead of the net's front edge from which a plant leans, and radians it is turned at the most. */
  leans: number;
  turn: number;
  /** Blades torn off each plant, how fast they go, in BL per second, and the seconds before each lies still. */
  blades: readonly [number, number];
  speed: readonly [number, number];
  settle: readonly [number, number];
}

export interface Tuft {
  x: number;
  y: number;
  /** The way its blades stream, in radians. */
  turn: number;
}

/** A blade torn off, from the instant it goes. */
export interface LooseBlade {
  readonly x: number;
  readonly y: number;
  /** The way it goes, radians, and how far in all, in pixels. */
  readonly way: number;
  readonly far: number;
  readonly turn: number;
  /** Radians it turns over before it lies still. */
  readonly spin: number;
  readonly settle: number;
  /** 0 to 1. */
  readonly size: number;
  /** Seconds since it was torn off. */
  age: number;
}

export interface BladeLook {
  x: number;
  y: number;
  turn: number;
  /** How far up in the water it is, 0 on the bed to 1. */
  up: number;
}

export class TornGrass {
  readonly torn: boolean[];
  readonly loose: LooseBlade[] = [];

  constructor(
    private readonly tuning: GrassTuning,
    private readonly bl: number,
    readonly tufts: readonly Tuft[],
    private readonly random: () => number,
  ) {
    this.torn = tufts.map(() => false);
  }

  /** A net passed here before this visit: what stood in its way is torn, and the blades lie about. */
  passedBefore(under: (x: number, y: number) => boolean, way: 1 | -1): void {
    this.tufts.forEach((tuft, index) => {
      if (under(tuft.x, tuft.y)) this.tear(index, way, true);
    });
  }

  /** One step, with the net that is about, if there is one. Returns the plants torn on it. */
  step(dt: number, net: Net | null): Tuft[] {
    for (const blade of this.loose) blade.age += dt;
    const now: Tuft[] = [];
    if (!net?.band) return now;
    this.tufts.forEach((tuft, index) => {
      if (this.torn[index] || !net.isUnder(tuft.x, tuft.y)) return;
      this.tear(index, net.way, false);
      now.push(tuft);
    });
    return now;
  }

  /**
   * How far a plant is pushed over by the water ahead of the net, 0 to 1. One
   * outside the net's strip leans less the further it is.
   */
  lean(tuft: Tuft, net: Net | null): number {
    const band = net?.band;
    if (!net || !band || net.front === null) return 0;
    const ahead = ((tuft.x - net.front) * net.way) / this.bl;
    const beside = Math.max(0, band.y - tuft.y, tuft.y - (band.y + band.h)) / this.bl;
    const gap = Math.max(ahead, -ahead - band.w / this.bl, 0) + beside;
    const near = Math.max(0, 1 - gap / this.tuning.leans);
    return near * near;
  }

  /** Where a torn blade is now. `still`: it is not seen tumbling, only where it comes to lie. */
  static look(blade: LooseBlade, still = false): BladeLook {
    const t = still ? 1 : Math.min(1, blade.age / blade.settle);
    const gone = 1 - Math.pow(1 - t, 3);
    return {
      x: blade.x + Math.cos(blade.way) * blade.far * gone,
      y: blade.y + Math.sin(blade.way) * blade.far * gone,
      turn: blade.turn + blade.spin * gone,
      // Up at once, then slowly down.
      up: t >= 1 ? 0 : Math.min(1, t * 12) * Math.pow(1 - t, 1.4),
    };
  }

  private tear(index: number, way: 1 | -1, before: boolean): void {
    this.torn[index] = true;
    const tuft = this.tufts[index] as Tuft;
    const between = ([a, b]: readonly [number, number]): number => a + this.random() * (b - a);
    const count = Math.round(between(this.tuning.blades));
    for (let blade = 0; blade < count; blade++) {
      const settle = between(this.tuning.settle);
      this.loose.push({
        x: tuft.x + (this.random() - 0.5) * 0.6 * this.bl,
        y: tuft.y + (this.random() - 0.5) * 0.6 * this.bl,
        way: (way > 0 ? 0 : Math.PI) + (this.random() - 0.5) * 2,
        far: (between(this.tuning.speed) * settle * this.bl) / 3,
        turn: this.random() * Math.PI * 2,
        spin: (this.random() - 0.5) * 14,
        settle,
        size: 0.6 + this.random() * 0.4,
        age: before ? settle : 0,
      });
    }
  }
}
