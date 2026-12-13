export interface LeafTuning {
  /** Seconds before the first leaf, and between leaves, from and to. */
  first: number;
  every: readonly [number, number];
  /** Pixels a second. */
  speed: number;
  /** Pixels upstream of the shrimp a leaf starts. */
  reach: number;
  /** Pixels to either side of the shrimp its shadow is aimed. */
  aim: number;
  /** Where the shadow lies from the leaf, in pixels. */
  shadow: { x: number; y: number };
  /** Pixels: the shadow is over the shrimp within this. */
  over: number;
}

export interface Leaf {
  x: number;
  y: number;
  /** Radians: the way it drifts. */
  heading: number;
  /** Pixels drifted so far. */
  gone: number;
  /** Its shadow is over the shrimp now. */
  over: boolean;
}

/**
 * Leaves drifting on the surface, and their shadows on the bed (doc 18,
 * `habit`; T133). Each is sent upstream of the shrimp and aimed so that its
 * shadow passes over it, if it stays where it is. A leaf that has drifted
 * twice `reach` is gone. Where the shrimp is does not change how they drift.
 */
export class DriftingLeaves {
  readonly leaves: Leaf[] = [];
  private wait: number;

  constructor(
    private readonly heading: number,
    private readonly tuning: LeafTuning,
    private readonly random: () => number,
  ) {
    this.wait = tuning.first;
  }

  /** A leaf now, upstream of `at`, to pass over it. */
  send(at: { x: number; y: number }): Leaf {
    const t = this.tuning;
    const fx = Math.cos(this.heading);
    const fy = Math.sin(this.heading);
    const side = (this.random() * 2 - 1) * t.aim;
    const leaf: Leaf = {
      x: at.x - t.shadow.x - fx * t.reach - fy * side,
      y: at.y - t.shadow.y - fy * t.reach + fx * side,
      heading: this.heading,
      gone: 0,
      over: false,
    };
    this.leaves.push(leaf);
    return leaf;
  }

  /** Where a leaf's shadow lies. */
  shadowOf(leaf: Leaf): { x: number; y: number } {
    return { x: leaf.x + this.tuning.shadow.x, y: leaf.y + this.tuning.shadow.y };
  }

  /** One step. The leaves whose shadow has just come over the shrimp. */
  step(dt: number, shrimp: { x: number; y: number }): Leaf[] {
    const t = this.tuning;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.send(shrimp);
      const [from, to] = t.every;
      this.wait = from + (to - from) * this.random();
    }
    const arrived: Leaf[] = [];
    for (const leaf of this.leaves) {
      const step = t.speed * dt;
      leaf.x += Math.cos(leaf.heading) * step;
      leaf.y += Math.sin(leaf.heading) * step;
      leaf.gone += step;
      const shade = this.shadowOf(leaf);
      const over = Math.hypot(shade.x - shrimp.x, shade.y - shrimp.y) <= t.over;
      if (over && !leaf.over) arrived.push(leaf);
      leaf.over = over;
    }
    for (let index = this.leaves.length - 1; index >= 0; index--) {
      if ((this.leaves[index] as Leaf).gone > 2 * t.reach) this.leaves.splice(index, 1);
    }
    return arrived;
  }
}
