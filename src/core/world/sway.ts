/**
 * Seagrass that sways and parts (section 11 of the plan, "A world that
 * answers"; T140). A clump's picture runs with the water: its blades leave
 * their roots at `root` along it and stream toward the far end. Each point
 * along it is moved across the blades: a slow wave, none at the roots and
 * most at the tips, the tips a little behind; and where the shrimp is among
 * the blades, a push away from it, which comes quickly and goes slowly.
 * Nothing here draws.
 */
export interface SwayTuning {
  /** Where the blades leave their roots, as a share of the picture's length from its upstream end. */
  root: number;
  /** How far the tips swing, as a share of the picture's length. */
  reach: number;
  /** Swings a second. */
  rate: number;
  /** How far behind the roots the tips swing, in radians. */
  lag: number;
  /** The push away from the shrimp. */
  part: {
    /** How far, as a share of the picture's length. */
    reach: number;
    /** How wide along the blades, as a share of the picture's length. */
    width: number;
    /** Seconds to give way, and to come back. */
    give: number;
    back: number;
  };
}

/** Where the shrimp is among a clump's blades, in shares of the picture's length. */
export interface Among {
  /** From the upstream end, 0, to the far end, 1. */
  along: number;
  /** Across the blades, from their middle line. */
  across: number;
  /** How far the blades have given way, 0 to 1. */
  give: number;
}

/** How much a point moves with the water: nothing at the roots, most at the tips. */
export function looseness(along: number, root: number): number {
  const free = Math.min(1, Math.max(0, (along - root) / (1 - root)));
  return free ** 1.6;
}

/**
 * The shift across the blades of each point at `alongs`, as shares of the
 * picture's length, written into `out`. `phase` is the clump's place in the
 * wave that crosses the meadow, in radians.
 */
export function swayOffsets(
  alongs: readonly number[],
  time: number,
  phase: number,
  among: Among | null,
  tuning: SwayTuning,
  out: number[],
): void {
  const beat = time * tuning.rate * Math.PI * 2 - phase;
  const part = tuning.part;
  alongs.forEach((along, index) => {
    const loose = looseness(along, tuning.root);
    let shift = tuning.reach * loose * Math.sin(beat - tuning.lag * along);
    if (among && among.give > 0) {
      // Away from the shrimp's side, most where it is, and only where the blades are free.
      const away = among.across < 0 ? 1 : -1;
      const near = Math.exp(-(((along - among.along) / part.width) ** 2));
      const free = Math.min(1, Math.max(0, (along - tuning.root) / (part.width * 1.5)));
      shift += away * part.reach * among.give * near * free;
    }
    out[index] = shift;
  });
}

/** How far the blades have given way after `dt`: quickly while the shrimp is among them, slowly back. */
export function nextGive(give: number, among: boolean, dt: number, tuning: SwayTuning): number {
  return among
    ? Math.min(1, give + dt / tuning.part.give)
    : Math.max(0, give - dt / tuning.part.back);
}
