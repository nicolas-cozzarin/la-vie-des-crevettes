/** The bag, from the hatchery to the pond (doc 18, level 4; T151, T154). */
export interface BagTuning {
  /** Seconds the bag lasts in all. */
  length: number;
  /** Share of speed and turning left in the cold water. */
  cold: number;
  /** Seconds in when the bag is set floating on the pond, and when it opens. */
  float: number;
  open: number;
  /** Share of speed and turning by the time it opens: the pond's warmth through the plastic. */
  warm: number;
  /** Pixels a second the water pours out of the open bag at the last. */
  pour: number;
  /** While carried: radians the bag tilts, seconds a sway takes, pixels a second it moves the water. */
  sway: { angle: number; period: number; drift: number };
  /** Share of light the plastic takes away while carried, and once floating in the open. */
  dim: { carried: number; floating: number };
}

export type BagPhase = 'carried' | 'floating' | 'opening';

/** 0 to 1 eased at both ends. */
function smooth(value: number): number {
  const at = Math.max(0, Math.min(1, value));
  return at * at * (3 - 2 * at);
}

/**
 * The bag's time. Carried first, cold and swaying in dim light. Then set
 * floating on the pond: it stills, the pond's warmth comes through the
 * plastic and its water is let in by degrees, so the taste changes slowly,
 * as most farms do it (T151). Then it opens, the light comes, and its water
 * pours out into the pond, carrying everyone with it.
 */
export class Bag {
  constructor(private readonly tuning: BagTuning) {}

  phase(time: number): BagPhase {
    if (time < this.tuning.float) return 'carried';
    if (time < this.tuning.open) return 'floating';
    return 'opening';
  }

  /** How far through floating, 0 to 1. */
  private floated(time: number): number {
    const { float, open } = this.tuning;
    return smooth((time - float) / Math.max(1e-6, open - float));
  }

  /** How open the bag is, 0 to 1. */
  opened(time: number): number {
    const { open, length } = this.tuning;
    return smooth((time - open) / Math.max(1e-6, length - open));
  }

  /** Share of speed and turning left: the cold, then the pond's warmth coming through. */
  slow(time: number): number {
    const { cold, warm } = this.tuning;
    if (time < this.tuning.float) return cold;
    if (time < this.tuning.open) return cold + (warm - cold) * this.floated(time);
    return warm + (1 - warm) * this.opened(time);
  }

  /** Share of the pond's water in the bag, 0 to 1: how much its taste has changed. */
  taste(time: number): number {
    if (time < this.tuning.float) return 0;
    if (time < this.tuning.open) return 0.6 * this.floated(time);
    return 0.6 + 0.4 * this.opened(time);
  }

  /** Share of light the plastic takes away. */
  dim(time: number): number {
    const { carried, floating } = this.tuning.dim;
    if (time < this.tuning.float) return carried;
    if (time < this.tuning.open) return carried + (floating - carried) * this.floated(time);
    return floating * (1 - this.opened(time));
  }

  /** Radians the bag is tilted by its sway: while carried, and a little while it floats. */
  tilt(time: number): number {
    const { angle, period } = this.tuning.sway;
    const wave = Math.sin((time / period) * Math.PI * 2);
    if (time < this.tuning.float) return angle * wave;
    return angle * wave * (1 - 0.7 * this.floated(time)) * (1 - this.opened(time));
  }

  /**
   * How the bag moves its water, in pixels a second, the same all through
   * it: to and fro while carried, nearly still while it floats, and out of
   * its mouth, toward the top of the view, once it is open.
   */
  carry(time: number): { x: number; y: number } {
    const { drift, period } = this.tuning.sway;
    const wave = Math.cos((time / period) * Math.PI * 2);
    if (time < this.tuning.float) return { x: drift * wave, y: 0 };
    if (time < this.tuning.open) return { x: drift * 0.3 * wave * (1 - this.floated(time)), y: 0 };
    return { x: 0, y: -this.tuning.pour * this.opened(time) };
  }
}
