/**
 * The wall of dust the net raises (doc 10, "The net"; D63, T330). It rises at
 * the grid's front edge, fills the strip the net has passed over and a little
 * beyond its side edges, hangs, then thins to nothing. It is worked out from
 * where the front is and nothing else, so it lies wherever it should, however
 * the view moves. Nothing here knows about the engine.
 */

import type { Net } from './net';

export interface DustTuning {
  /** BL across the net's strip, and BL per second it goes. */
  across: number;
  speed: number;
  /** BL ahead of the grid's front edge where the dust begins. */
  lead: number;
  /** Seconds from its first grain to its thickest, how long it hangs, and how long it takes to thin. */
  rise: number;
  hang: number;
  thin: number;
  /** BL it spreads past each side edge, the seconds that takes, and BL over which its side thins. */
  spill: number;
  spread: number;
  soft: number;
  /** How thick it is where a shrimp begins to be lost from sight, and where none of it is seen. */
  hides: readonly [number, number];
  /** The billows it is drawn with: BL between two, BL across from new to old, and seconds they stray in. */
  billow: { gap: number; size: readonly [number, number]; late: number };
}

/** One strip of dust: the way its net goes, the middle of it, and where its front is. */
interface Bank {
  readonly way: 1 | -1;
  readonly lane: number;
  front: number;
}

/** One soft heap of dust, as it is drawn. */
export interface Billow {
  x: number;
  y: number;
  /** Pixels across. */
  size: number;
  /** Radians, never far from upright: its light is painted in. */
  turn: number;
  /** 0 to 1. */
  alpha: number;
  /** 0 fresh, just off the bed, to 1 old and grey. */
  age: number;
  /** Which picture of the few there are, 0 to 1. */
  pick: number;
}

const clamp = (value: number): number => Math.max(0, Math.min(1, value));
/** 0 to 1, slow at both ends. */
export const ease = (value: number): number => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** A number from 0 to 1 that a place in the bed always gives, and four more like it. */
function chance(column: number, row: number, salt: number): number {
  let hash = Math.imul(column, 374761393) ^ Math.imul(row, 668265263) ^ Math.imul(salt, 2246822519);
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
  return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
}

export class NetDust {
  private readonly banks: Bank[] = [];
  /** The net raising the last one. */
  private net: Net | null = null;
  private readonly billows: Billow[] = [];

  constructor(
    private readonly tuning: DustTuning,
    private readonly bl: number,
    private readonly bounds: { w: number },
  ) {}

  /** One step, with the net that is about, if there is one. */
  step(dt: number, net: Net | null): void {
    const front = net?.front ?? null;
    if (net && front !== null && this.net !== net) {
      this.net = net;
      this.banks.push({ way: net.way, lane: net.lane, front });
    }
    const going = net && front !== null ? this.banks[this.banks.length - 1] : undefined;
    for (const bank of this.banks) {
      // Out of sight, each net goes on.
      if (bank === going && front !== null) bank.front = front;
      else bank.front += bank.way * this.tuning.speed * this.bl * dt;
    }
    if (!net) this.net = null;
    // Settled everywhere in the place: nothing is left of it.
    const { hang, thin, speed } = this.tuning;
    const settled = (hang + thin) * speed * this.bl;
    for (let index = this.banks.length - 1; index >= 0; index--) {
      const bank = this.banks[index] as Bank;
      const end = bank.way > 0 ? this.bounds.w : 0;
      if ((bank.front - end) * bank.way > settled) this.banks.splice(index, 1);
    }
  }

  /** Any dust is in the water of this place. */
  get about(): boolean {
    return this.banks.length > 0;
  }

  /** How thick the dust is at (x, y), 0 to 1. */
  at(x: number, y: number): number {
    let most = 0;
    for (const bank of this.banks) most = Math.max(most, this.inBank(bank, x, y, 0));
    return most;
  }

  /** How much of a shrimp at (x, y) can be seen through it: 1 all, 0 none. */
  seen(x: number, y: number): number {
    if (this.banks.length === 0) return 1;
    const [from, to] = this.tuning.hides;
    return 1 - ease((this.at(x, y) - from) / (to - from));
  }

  /**
   * The billows to draw inside a view, `still` without their rolling. The
   * list and what is in it are used again on the next call.
   */
  inView(
    view: { x: number; y: number; width: number; height: number },
    time: number,
    still: boolean,
  ): readonly Billow[] {
    const { gap, size, late } = this.tuning.billow;
    const cell = gap * this.bl;
    const margin = size[1] * this.bl * 0.55;
    let count = 0;
    for (const bank of this.banks) {
      const reach = (this.tuning.across / 2 + this.tuning.spill) * this.bl;
      const left = Math.floor((view.x - margin) / cell);
      const right = Math.ceil((view.x + view.width + margin) / cell);
      const top = Math.floor((Math.max(view.y - margin, bank.lane - reach) - bank.lane) / cell);
      const bottom = Math.ceil(
        (Math.min(view.y + view.height + margin, bank.lane + reach) - bank.lane) / cell,
      );
      for (let column = left; column <= right; column++) {
        for (let row = top; row <= bottom; row++) {
          // Each stands a little off its place, and rises a little late.
          const x = (column + 0.5 + (chance(column, row, 1) - 0.5) * 0.9) * cell;
          const y = bank.lane + (row + 0.5 + (chance(column, row, 2) - 0.5) * 0.9) * cell;
          const wait = chance(column, row, 3) * late;
          const alpha = this.inBank(bank, x, y, wait);
          if (alpha <= 0.01) continue;
          const billow = (this.billows[count] ??= {
            x: 0,
            y: 0,
            size: 0,
            turn: 0,
            alpha: 0,
            age: 0,
            pick: 0,
          });
          count += 1;
          const age = this.secondsSince(bank, x) - wait;
          const phase = chance(column, row, 4) * Math.PI * 2;
          const grown = still ? 1 : 1 - Math.exp(-age / 1.6);
          // Carried a little after the net, out to the sides, and never quite still.
          const after = still ? 0 : bank.way * 0.55 * grown;
          const out = still ? 0 : ((y - bank.lane) / reach) * 0.7 * (1 - Math.exp(-age / 5));
          const roll = still ? 0 : 0.07 + 0.12 * Math.exp(-age / 3);
          billow.x = x + (after + Math.sin(time * 0.9 + phase) * roll) * this.bl;
          billow.y = y + (out + Math.cos(time * 0.7 + phase * 1.7) * roll) * this.bl;
          billow.size =
            (size[0] +
              (size[1] - size[0]) * (0.75 * grown + 0.25 * clamp(age / this.tuning.hang))) *
            (0.85 + chance(column, row, 5) * 0.3) *
            this.bl;
          billow.turn =
            (chance(column, row, 6) - 0.5) * 0.9 +
            (still ? 0 : (chance(column, row, 7) - 0.5) * 1.1 * grown);
          billow.alpha = alpha;
          billow.age = clamp(age / this.tuning.hang);
          billow.pick = chance(column, row, 8);
        }
      }
    }
    this.billows.length = count;
    return this.billows;
  }

  /** Seconds since the dust's edge came to x. Below 0, it has not. */
  private secondsSince(bank: Bank, x: number): number {
    const { lead, speed } = this.tuning;
    return ((bank.front - x) * bank.way + lead * this.bl) / (speed * this.bl);
  }

  private inBank(bank: Bank, x: number, y: number, wait: number): number {
    const { across, rise, hang, thin, spill, spread, soft } = this.tuning;
    const age = this.secondsSince(bank, x) - wait;
    if (age <= 0 || age >= hang + thin) return 0;
    const half = across / 2 + spill * clamp(age / spread);
    const inside = half - Math.abs(y - bank.lane) / this.bl;
    if (inside <= 0) return 0;
    return ease(age / rise) * (1 - ease((age - hang) / thin)) * ease(inside / soft);
  }
}
