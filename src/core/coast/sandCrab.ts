import type { SurfPart } from './surf';

/**
 * A sand crab in the wash of the surf (doc 11, "The cove"; T225). As a wave
 * runs in, it lets go and rides it a little way. As the wave drains, it digs
 * in tail first and holds up its feathery antennae in the water that runs
 * past. When something comes close, it digs in whole. Nothing here knows
 * about the engine.
 */
export interface SandCrabTuning {
  /** Seconds to dig in, and to come out. */
  dig: number;
  /** Seconds the antennae take to go up, or in. */
  feathers: number;
  /** BL at which something makes it dig in, and seconds it then stays under. */
  shy: number;
  hides: number;
  /** BL a wave carries it. */
  ride: number;
}

export class SandCrab {
  /** How much of it is under the sand, 0 to 1. */
  dug = 1;
  /** How far its antennae are up, 0 to 1. */
  feathers = 0;
  /** How far up the beach it has ridden from its place, 0 to 1 of `ride`. */
  rode = 0;
  private hidden = 0;

  constructor(private readonly tuning: SandCrabTuning) {}

  /** One step. `gap` is how far the nearest shrimp is, in BL. */
  step(dt: number, part: SurfPart, gap: number): void {
    const { dig, feathers, shy, hides } = this.tuning;
    if (gap <= shy) this.hidden = hides;
    else this.hidden = Math.max(0, this.hidden - dt);
    const rides = part === 'in' && this.hidden === 0;
    this.dug = toward(this.dug, rides ? 0 : 1, dt / dig);
    const sifts = part === 'out' && this.hidden === 0 && this.dug >= 1;
    this.feathers = toward(this.feathers, sifts ? 1 : 0, dt / feathers);
    // Up with the wave, and slowly back to its place while it digs along.
    if (rides && this.dug < 0.5) this.rode = toward(this.rode, 1, dt * 0.7);
    else if (part === 'out') this.rode = toward(this.rode, 0, dt * 0.35);
  }
}

function toward(from: number, to: number, by: number): number {
  return from < to ? Math.min(to, from + by) : Math.max(to, from - by);
}
