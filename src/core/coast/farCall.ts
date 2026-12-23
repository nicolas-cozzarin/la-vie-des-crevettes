/**
 * The long call at the blue edge (doc 17, "Blue edge"; T234). In the open sea
 * it is heard once. Out here, over the deep, whoever stays hears it again and
 * again, a good while apart. Nobody is seen, and nothing is explained.
 * Nothing here knows about the engine.
 */
export interface FarCallTuning {
  /** Seconds over the deep before the first. */
  first: number;
  /** Seconds between two, from and to. */
  every: readonly [number, number];
}

export class FarCall {
  private left: number;

  constructor(
    private readonly tuning: FarCallTuning,
    private readonly random: () => number,
  ) {
    this.left = tuning.first;
  }

  /** One step. `over`: the shrimp is over the deep. Returns whether it calls now. */
  step(dt: number, over: boolean): boolean {
    if (!over) return false;
    this.left -= dt;
    if (this.left > 0) return false;
    const [least, most] = this.tuning.every;
    this.left = least + (most - least) * this.random();
    return true;
  }
}
