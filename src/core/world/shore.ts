/**
 * A rocky shore the tide covers and leaves (doc 17, "The shore"; T220). The
 * rock is given as the pools worn in it and the gullies that join them. Every
 * point has a height above the low tide's water: below nought inside a pool,
 * and higher the further from any. The tide's level says how high the water
 * reaches, so the waterline is one smooth line that creeps over the rock and
 * back. What swims is held inside it and carried down with it, into the
 * nearest pool. Heights are in design pixels along the bed, so a pool is as
 * wide as it is drawn. Nothing here knows about the engine.
 */

import type { Point } from '../movement/collision';

export interface PoolDef {
  id: string;
  x: number;
  y: number;
  r: number;
}

/** A narrow way worn between two pools. It holds water at low tide too. */
export interface GullyDef {
  from: Point;
  to: Point;
  /** Half its width. */
  r: number;
}

export type ShoreSide = 'top' | 'bottom' | 'left' | 'right';

/** Where the water runs on past the edge of the place: a way in or out. */
export interface MouthDef {
  side: ShoreSide;
  /** Along the edge. */
  from: number;
  to: number;
}

export interface ShoreDef {
  /** Round pools. Several that overlap make one of any shape. */
  pools: readonly PoolDef[];
  gullies: readonly GullyDef[];
  /** How far beyond the pools' edges the high tide comes. */
  reach: number;
  /** The rock climbs over this much along every edge but the mouths, and stays dry there. */
  bank: number;
  mouths: readonly MouthDef[];
  /** How ragged the rock's edge is. */
  ragged: number;
  /** The place is turned round, left to right: its ragged edge is too (D40). */
  turned?: boolean;
}

/** What moves in the water asks this of the shore. */
export interface Water {
  /** Whether a body this wide has water round it here, as the tide stands. */
  holds(x: number, y: number, radius: number): boolean;
  /** The nearest place with water for a body this wide: the point itself if it has. */
  keep(x: number, y: number, radius: number): Point;
  /** Those of these things that have water over them. */
  wet<T extends Point>(things: readonly T[]): readonly T[];
  /** Where to head now to get from one point to the other by water, or null when none leads there yet. */
  toward(from: Point, to: Point, radius: number): Point | null;
}

/** How far apart two shapes may be and still melt into one outline. */
const MELT = 170;
/** How much steeper the bank is than the rest of the rock. */
const BANK_ABOVE = 260;
/** Points this far apart are looked at along a way by water. */
const LOOK = 70;

interface Node extends Point {
  /** The next node on the shortest way to each other node, by index, and how long that way is. */
  next: number[];
  far: number[];
}

export class Shore implements Water {
  /** How high the water stands, 0 to 1. */
  level = 1;
  private readonly nodes: Node[];
  /** The rock's height under each thing asked about, kept while it stays where it is. */
  private readonly under = new WeakMap<Point, { x: number; y: number; height: number }>();

  constructor(
    readonly def: ShoreDef,
    readonly size: { w: number; h: number },
  ) {
    this.nodes = this.graph();
  }

  /** The height the water reaches at a level. */
  reach(level = this.level): number {
    return level * this.def.reach;
  }

  /** The rock's height at a point: below nought where a pool or a gully is. */
  height(x: number, y: number): number {
    const { pools, gullies, ragged } = this.def;
    let height = Infinity;
    for (const pool of pools) {
      height = melt(height, Math.hypot(x - pool.x, y - pool.y) - pool.r);
    }
    for (const gully of gullies) {
      height = melt(height, toSegment(x, y, gully.from, gully.to) - gully.r);
    }
    const u = this.def.turned ? this.size.w - x : x;
    const wave =
      Math.sin(u / 151 + 1.3) * Math.sin(y / 173 + 0.7) +
      0.45 * Math.sin((u + y) / 83) * Math.sin((u - y) / 97 + 2.1);
    return height + ragged * wave + this.bank(x, y);
  }

  /** How much the rock climbs toward the edges of the place, away from the mouths. */
  private bank(x: number, y: number): number {
    const { bank, mouths, reach } = this.def;
    if (bank <= 0) return 0;
    const { w, h } = this.size;
    let rise = 0;
    for (const [side, away, along] of [
      ['left', x, y],
      ['right', w - x, y],
      ['top', y, x],
      ['bottom', h - y, x],
    ] as const) {
      if (away >= bank) continue;
      // A mouth's shoulders ease the bank in over their own width.
      let open = 1;
      for (const mouth of mouths) {
        if (mouth.side !== side) continue;
        const beside = Math.max(mouth.from - along, along - mouth.to, 0);
        open = Math.min(open, beside / bank);
      }
      rise = Math.max(rise, (1 - away / bank) * open);
    }
    return rise * (reach + BANK_ABOVE);
  }

  holds(x: number, y: number, radius: number): boolean {
    return this.height(x, y) <= this.reach() - radius;
  }

  keep(x: number, y: number, radius: number): Point {
    const most = this.reach() - radius;
    const point = { x, y };
    // Down the slope of the rock, as far as the water has gone. A few steps settle it.
    for (let step = 0; step < 24; step++) {
      const over = this.height(point.x, point.y) - most;
      if (over <= 0) return point;
      const slope = this.slope(point.x, point.y);
      const steep = Math.hypot(slope.x, slope.y);
      if (steep < 1e-3) {
        // On the very ridge between two pools: either will do.
        point.x += 1;
        continue;
      }
      const go = (over + 0.5) / Math.max(steep, 0.4);
      point.x -= (slope.x / steep) * go;
      point.y -= (slope.y / steep) * go;
    }
    return this.holds(point.x, point.y, radius) ? point : this.nearestPool(point);
  }

  wet<T extends Point>(things: readonly T[]): readonly T[] {
    const most = this.reach();
    return things.filter((thing) => {
      let known = this.under.get(thing);
      if (!known || known.x !== thing.x || known.y !== thing.y) {
        known = { x: thing.x, y: thing.y, height: this.height(thing.x, thing.y) };
        this.under.set(thing, known);
      }
      return known.height <= most;
    });
  }

  toward(from: Point, to: Point, radius: number): Point | null {
    const goal = this.keep(to.x, to.y, radius);
    if (this.open(from, goal, radius)) return goal;
    // By the pools and gullies, which hold water at any tide: the node in sight of here
    // from which the whole way is the shortest.
    let best: Point | null = null;
    let shortest = Infinity;
    const ends = this.near(goal).filter((index) => this.open(this.nodes[index] as Node, goal, 0));
    if (ends.length === 0) return null;
    for (const index of this.near(from)) {
      const node = this.nodes[index] as Node;
      const first = Math.hypot(node.x - from.x, node.y - from.y);
      for (const end of ends) {
        const last = this.nodes[end] as Node;
        const whole =
          first + (node.far[end] ?? Infinity) + Math.hypot(last.x - goal.x, last.y - goal.y);
        if (whole >= shortest || !this.open(from, node, 0)) continue;
        // Standing at a node, the way goes on to the one after it.
        const onward = node.next[end];
        const arrived = first < 2 * radius && index !== end && onward !== undefined;
        best = arrived ? (this.nodes[onward] as Node) : node;
        shortest = whole;
      }
    }
    return best && { x: best.x, y: best.y };
  }

  /** Whether the pool here is joined to no way in or out once the tide is out. */
  cutOff(x: number, y: number): boolean {
    const here = this.near({ x, y }).find((index) =>
      this.open({ x, y }, this.nodes[index] as Node, 0, 0),
    );
    if (here === undefined) return false;
    const { far } = this.nodes[here] as Node;
    return this.def.mouths.every(({ side, from, to }) => {
      const along = (from + to) / 2;
      const { w, h } = this.size;
      const mouth =
        side === 'left' || side === 'right'
          ? { x: side === 'left' ? 0 : w, y: along }
          : { x: along, y: side === 'top' ? 0 : h };
      return far[this.near(mouth)[0] as number] === Infinity;
    });
  }

  private slope(x: number, y: number): Point {
    const d = 3;
    return {
      x: (this.height(x + d, y) - this.height(x - d, y)) / (2 * d),
      y: (this.height(x, y + d) - this.height(x, y - d)) / (2 * d),
    };
  }

  private nearestPool(from: Point): Point {
    let best: Point = from;
    let nearest = Infinity;
    for (const pool of this.def.pools) {
      const away = Math.hypot(pool.x - from.x, pool.y - from.y) - pool.r;
      if (away < nearest) {
        nearest = away;
        best = { x: pool.x, y: pool.y };
      }
    }
    return best;
  }

  /** Whether water lies all along the line between two points, as the tide stands. */
  private open(a: Point, b: Point, radius: number, level = this.level): boolean {
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const steps = Math.max(1, Math.ceil(length / LOOK));
    const most = this.reach(level) - radius;
    for (let step = 0; step <= steps; step++) {
      const t = step / steps;
      if (this.height(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t) > most) return false;
    }
    return true;
  }

  /** The few nodes nearest a point. */
  private near(point: Point): number[] {
    return this.nodes
      .map((node, index) => ({ index, away: Math.hypot(node.x - point.x, node.y - point.y) }))
      .sort((a, b) => a.away - b.away)
      .slice(0, 6)
      .map((one) => one.index);
  }

  /** The ways between pools at low tide: every pool's middle, every gully's ends, and which see each other. */
  private graph(): Node[] {
    const { pools, gullies } = this.def;
    const points: Point[] = [
      ...pools.map(({ x, y }) => ({ x, y })),
      ...gullies.flatMap((gully) => [gully.from, gully.to]),
    ];
    const count = points.length;
    const nodes: Node[] = points.map((point) => ({
      ...point,
      next: new Array<number>(count).fill(-1),
      far: new Array<number>(count).fill(Infinity),
    }));
    nodes.forEach((a, i) => {
      a.far[i] = 0;
      a.next[i] = i;
      nodes.forEach((b, j) => {
        if (j <= i || !this.open(a, b, 0, 0)) return;
        const away = Math.hypot(b.x - a.x, b.y - a.y);
        a.far[j] = away;
        a.next[j] = j;
        b.far[i] = away;
        b.next[i] = i;
      });
    });
    for (let via = 0; via < count; via++) {
      const middle = nodes[via] as Node;
      for (const a of nodes) {
        const first = a.far[via] as number;
        if (first === Infinity) continue;
        for (let j = 0; j < count; j++) {
          const whole = first + (middle.far[j] as number);
          if (whole < (a.far[j] as number)) {
            a.far[j] = whole;
            a.next[j] = a.next[via] as number;
          }
        }
      }
    }
    return nodes;
  }
}

/** The lower of two heights, rounded where they meet, so that two pools join in one outline. */
function melt(a: number, b: number): number {
  if (a === Infinity) return b;
  const near = Math.max(MELT - Math.abs(a - b), 0) / MELT;
  return Math.min(a, b) - near * near * MELT * 0.25;
}

/** How far a point is from the line between two others. */
function toSegment(x: number, y: number, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length));
  return Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
}
