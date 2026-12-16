/**
 * Food found underfoot (doc 18, `footTaste`; section 11 of the plan, "A
 * world that answers"; T142). A shrimp tastes with its legs: walking onto a
 * patch with food on it, the patch brightens under its feet for a moment.
 * Swimming over it does nothing. At most once a patch every `every` seconds.
 * Nothing here draws.
 */
export interface UnderfootTuning {
  /** Seconds the patch stays bright, and before the same patch can brighten again. */
  pulse: number;
  every: number;
  /** How much brighter at the height of it, 0 to 1. */
  bright: number;
}

export interface UnderfootPatch {
  id: string;
  x: number;
  y: number;
  r: number;
  amount: number;
}

export class Underfoot {
  /** When each patch last brightened, on this clock. */
  private readonly since = new Map<string, number>();
  private clock = 0;
  /** The last patch found underfoot. */
  last: string | null = null;

  constructor(private readonly tuning: UnderfootTuning) {}

  /**
   * One step. `walking`: the shrimp is on its legs on the bed. Returns the
   * patch that is found underfoot on this step, if one is.
   */
  step(
    dt: number,
    shrimp: { x: number; y: number; walking: boolean },
    patches: readonly UnderfootPatch[],
  ): string | null {
    this.clock += dt;
    if (!shrimp.walking) return null;
    for (const patch of patches) {
      if (patch.amount <= 0) continue;
      if (Math.hypot(shrimp.x - patch.x, shrimp.y - patch.y) > patch.r) continue;
      const last = this.since.get(patch.id);
      if (last !== undefined && this.clock - last < this.tuning.every) continue;
      this.since.set(patch.id, this.clock);
      this.last = patch.id;
      return patch.id;
    }
    return null;
  }

  /** How much brighter a patch is now, 0 to `bright`: up and back down over `pulse` seconds. */
  brightness(id: string): number {
    const last = this.since.get(id);
    if (last === undefined) return 0;
    const age = this.clock - last;
    if (age >= this.tuning.pulse) return 0;
    return this.tuning.bright * Math.sin((Math.PI * age) / this.tuning.pulse);
  }
}
