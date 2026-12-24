/**
 * Silt stirred from the bed (section 11 of the plan, "A world that answers";
 * T141): a small puff at each step the shrimp takes on the bed, a cloud as it
 * digs in and a smaller one as it comes out, a puff from the tail when a flip
 * lifts it off the bed, and a small one as it lifts off to swim. Each puff spreads, drifts a little with the
 * water and settles. Nothing here draws.
 */
export interface PuffTuning {
  /** Size as it rises and as it ends, in body lengths. */
  from: number;
  to: number;
  /** Seconds it lasts. */
  life: number;
  /** How thick at its thickest, 0 to 1. */
  alpha: number;
}

export interface SiltTuning {
  /** Body lengths walked between one step's puff and the next. */
  stride: number;
  /** Where a step's puff rises, under the walking legs: ahead of the body's middle and to one side, in body lengths, sides in turn. */
  along: number;
  side: number;
  step: PuffTuning;
  /** The cloud as it digs in: so many puffs, spread along the body this far either way. */
  dig: PuffTuning & { count: number; spread: number };
  /** As it comes out: so many of the same. */
  out: number;
  /** From the tail as a flip lifts it off the bed, this far ahead of the body's middle (behind it, so less than 0). */
  kick: PuffTuning & { along: number };
  /** Under something large rushing over the bed: one puff every so many body lengths of its way (T318). */
  wash: PuffTuning & { every: number };
  /** How much of the water's speed the silt takes. */
  drift: number;
  /** Never more puffs than this at once; the oldest goes. */
  most: number;
}

export interface SiltPuff {
  x: number;
  y: number;
  age: number;
  kind: PuffTuning;
  /** Its turn, in radians, so no two look alike. */
  turn: number;
}

export interface SiltShrimp {
  x: number;
  y: number;
  /** Radians, the way the head points. */
  heading: number;
  /** As `MotionMode`. */
  mode: string;
  /** 0 out, 1 dug in. */
  burrowDepth: number;
}

type Flow = (x: number, y: number) => { vx: number; vy: number };

export class SiltField {
  readonly puffs: SiltPuff[] = [];
  private walked = 0;
  private side = 1;
  /** Where the last puff of a wash rose. */
  private washed: { x: number; y: number } | null = null;
  private last: { x: number; y: number; mode: string; depth: number } | null = null;

  constructor(
    private readonly tuning: SiltTuning,
    private readonly bl: number,
    private readonly random: () => number,
  ) {}

  step(dt: number, shrimp: SiltShrimp, flow: Flow): void {
    const t = this.tuning;
    for (let index = this.puffs.length - 1; index >= 0; index--) {
      const puff = this.puffs[index] as SiltPuff;
      puff.age += dt;
      if (puff.age >= puff.kind.life) {
        this.puffs.splice(index, 1);
        continue;
      }
      const water = flow(puff.x, puff.y);
      puff.x += water.vx * t.drift * dt;
      puff.y += water.vy * t.drift * dt;
    }
    const last = this.last;
    this.last = { x: shrimp.x, y: shrimp.y, mode: shrimp.mode, depth: shrimp.burrowDepth };
    if (!last) return;
    const ahead = { x: Math.cos(shrimp.heading), y: Math.sin(shrimp.heading) };
    // A point `along` ahead of the body's middle and `side` to its right, in body lengths.
    const at = (along: number, side: number) => ({
      x: shrimp.x + (ahead.x * along - ahead.y * side) * this.bl,
      y: shrimp.y + (ahead.y * along + ahead.x * side) * this.bl,
    });
    if (shrimp.mode === 'walk') {
      this.walked += Math.hypot(shrimp.x - last.x, shrimp.y - last.y);
      if (this.walked >= t.stride * this.bl) {
        this.walked = 0;
        this.side = -this.side;
        this.add(at(t.along, t.side * this.side), t.step);
      }
    }
    if (shrimp.mode === 'dart' && (last.mode === 'walk' || last.mode === 'rest')) {
      this.add(at(t.kick.along, 0), t.kick);
    }
    // Lifting off to swim, the swimmerets beat close over the bed.
    if (shrimp.mode === 'swim' && last.mode === 'walk') this.add(at(t.kick.along, 0), t.step);
    if (shrimp.burrowDepth > 0 && last.depth === 0) {
      for (let index = 0; index < t.dig.count; index++) {
        const along = (index / Math.max(1, t.dig.count - 1) - 0.5) * 2 * t.dig.spread;
        this.add(at(along, (this.random() - 0.5) * t.dig.spread), t.dig);
      }
    }
    if (shrimp.burrowDepth < 1 && last.depth === 1) {
      for (let index = 0; index < t.out; index++) {
        this.add(
          at((this.random() - 0.5) * t.dig.spread, (this.random() - 0.5) * t.dig.spread),
          t.dig,
        );
      }
    }
  }

  /** Something large rushes over the bed at `at`, or null once it has gone by. */
  wash(at: { x: number; y: number } | null): void {
    const { wash } = this.tuning;
    const last = this.washed;
    if (at && last && Math.hypot(at.x - last.x, at.y - last.y) < wash.every * this.bl) return;
    this.washed = at && { x: at.x, y: at.y };
    if (at) this.add(at, wash);
  }

  /** A puff as from a flip, where the tail of a molting shrimp comes free (T325). */
  kick(x: number, y: number): void {
    this.add({ x, y }, this.tuning.kick);
  }

  /** How a puff looks now: its size in body lengths and how thick, 0 to 1. */
  static look(puff: SiltPuff): { size: number; alpha: number } {
    const done = Math.min(1, puff.age / puff.kind.life);
    // Swells fast and spreads on as it thins.
    const spread = 1 - (1 - done) ** 2;
    const size = puff.kind.from + (puff.kind.to - puff.kind.from) * spread;
    // Thickest a moment after it rises, then slowly settling away.
    const rise = Math.min(1, done / 0.1);
    return { size, alpha: puff.kind.alpha * rise * (1 - done ** 1.5) };
  }

  private add(point: { x: number; y: number }, kind: PuffTuning): void {
    if (this.puffs.length >= this.tuning.most) this.puffs.shift();
    this.puffs.push({ x: point.x, y: point.y, age: 0, kind, turn: this.random() * Math.PI * 2 });
  }
}
