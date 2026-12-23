import type { Point } from '../movement/collision';

/**
 * A pelican that fishes over the bay (doc 17, "Neighbours that take no
 * notice"; T225). Its shadow closes on a spot, it strikes the water there in a
 * burst of bubbles, and it is gone. It never strikes close to a shrimp: a
 * fright and nothing more. Nothing here knows about the engine.
 */
export interface PlungeTuning {
  /** Seconds between two, least and most. */
  every: readonly [number, number];
  /** Seconds its shadow closes, and the burst lasts. */
  falls: number;
  bursts: number;
  /** BL from the player it strikes, least and most. */
  away: readonly [number, number];
}

export type PlungePart = 'away' | 'falling' | 'burst';

export class Plunge {
  part: PlungePart = 'away';
  /** Where it strikes. */
  at: Point = { x: 0, y: 0 };
  private into = 0;
  private wait: number;

  constructor(
    private readonly tuning: PlungeTuning,
    private readonly random: () => number,
  ) {
    this.wait = this.pause() * 0.6;
  }

  /** How far into its part it is, 0 to 1. */
  get along(): number {
    const { falls, bursts } = this.tuning;
    if (this.part === 'away') return 0;
    return Math.min(1, this.into / (this.part === 'falling' ? falls : bursts));
  }

  /**
   * One step. `spot` says whether a place will do. Returns true when it hits
   * the water. By night, and with nowhere that will do, it stays away.
   */
  step(
    dt: number,
    player: Point,
    bodyLengthPx: number,
    light: boolean,
    spot: (x: number, y: number) => boolean,
  ): boolean {
    this.into += dt;
    if (this.part === 'falling' && this.into >= this.tuning.falls) {
      this.part = 'burst';
      this.into = 0;
      return true;
    }
    if (this.part === 'burst' && this.into >= this.tuning.bursts) this.part = 'away';
    if (this.part !== 'away' || !light) return false;
    this.wait -= dt;
    if (this.wait > 0) return false;
    this.wait = this.pause();
    const [least, most] = this.tuning.away;
    for (let attempt = 0; attempt < 12; attempt++) {
      const angle = this.random() * Math.PI * 2;
      const far = (least + (most - least) * this.random()) * bodyLengthPx;
      const x = player.x + Math.cos(angle) * far;
      const y = player.y + Math.sin(angle) * far;
      if (!spot(x, y)) continue;
      this.at = { x, y };
      this.part = 'falling';
      this.into = 0;
      return false;
    }
    return false;
  }

  private pause(): number {
    const [least, most] = this.tuning.every;
    return least + (most - least) * this.random();
  }
}
