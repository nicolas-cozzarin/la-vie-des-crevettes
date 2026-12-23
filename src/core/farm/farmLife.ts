/**
 * The other life (doc 18, level 4; D39, T49 to T52): a separate life on a
 * farm, opened from the title once the story has been lived to its end. Its
 * parts come in one order, each for its own time, and it ends in the title.
 * Nothing here draws.
 */

/** The parts lived in turn: the hatchery's tank, the bag, then the pond and its draining. */
export const FARM_PARTS = ['tank', 'bag', 'pond'] as const;
export type FarmPart = (typeof FARM_PARTS)[number];

/** The part after this one, or null when the life is over and the title comes back. */
export function partAfter(part: FarmPart): FarmPart | null {
  return FARM_PARTS[FARM_PARTS.indexOf(part) + 1] ?? null;
}

/**
 * Whether the title offers "Another life": once a life has ended in spawning,
 * so the next generation has begun (T52; doc 09, still open 22), and only
 * while the release is open. `generation` is the highest reached: beginning
 * the story again does not take the other life away (T163).
 */
export function otherLifeOffered(generation: number, open: boolean): boolean {
  return open && generation >= 2;
}

/** How long a part lasts, and how far into it the life is. */
export class PartClock {
  private elapsed = 0;
  private ended = false;

  constructor(readonly length: number) {}

  /**
   * One step. True on the one step the part ends. Time goes no further than
   * `wait`, where the part waits for the player (T191).
   */
  step(dt: number, wait = Infinity): boolean {
    if (this.ended) return false;
    this.elapsed = Math.max(this.elapsed, Math.min(this.elapsed + dt, wait));
    if (this.elapsed < this.length) return false;
    this.ended = true;
    return true;
  }

  /** Seconds in. */
  get time(): number {
    return this.elapsed;
  }

  /** How far through, 0 to 1. */
  get through(): number {
    return Math.min(1, this.elapsed / this.length);
  }

  get over(): boolean {
    return this.ended;
  }
}
