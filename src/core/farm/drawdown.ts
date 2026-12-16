import type { Round } from './tankMotion';

/** The end of the tank: the water drawn down through the drain at its middle (doc 18; T151, T153). */
export interface DrawdownTuning {
  /** Seconds into the tank when the drain opens. */
  start: number;
  /** Pixels a second the water moves toward the drain at the last. */
  pull: number;
  /** Pixels from the drain within which the pull fades: everyone gathers there. */
  gather: number;
  /** How dark the view is at the last, 0 to 1. */
  dim: number;
}

/**
 * The drawdown. Before `start` nothing moves the water. Then it runs toward
 * the drain, slowly at first and faster as the level falls, until it is
 * stronger than a postlarva can swim; the light goes with it.
 */
export class Drawdown {
  constructor(
    private readonly tuning: DrawdownTuning,
    /** Seconds the tank lasts, so the drawdown ends with it. */
    private readonly length: number,
  ) {}

  /** How far through the drawdown, 0 before it and 1 at the end of the tank. */
  through(time: number): number {
    const { start } = this.tuning;
    if (time <= start) return 0;
    return Math.min(1, (time - start) / Math.max(1e-6, this.length - start));
  }

  /** Whether the drain is open. */
  open(time: number): boolean {
    return time > this.tuning.start;
  }

  /** Pixels a second the water carries anything at (x, y) toward the drain. */
  carry(time: number, x: number, y: number, drain: Round): { x: number; y: number } {
    const through = this.through(time);
    if (through <= 0) return { x: 0, y: 0 };
    const dx = drain.x - x;
    const dy = drain.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance < 1e-6) return { x: 0, y: 0 };
    // Slow at first, faster as the level falls.
    const speed = this.tuning.pull * through * through * Math.min(1, distance / this.tuning.gather);
    return { x: (dx / distance) * speed, y: (dy / distance) * speed };
  }

  /** How dark the view is, 0 to `dim`. */
  dark(time: number): number {
    const through = this.through(time);
    return this.tuning.dim * through * through;
  }
}
