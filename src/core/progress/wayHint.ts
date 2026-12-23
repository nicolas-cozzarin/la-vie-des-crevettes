/**
 * When the way of an aim is shown without being asked for (doc 12, "The
 * aim"; T304): once the player has gone a while without getting nearer to it.
 * From then on it stays until the aim is done, and rests while the place is
 * near. Nothing here draws.
 */

export interface WayHintTuning {
  /** Seconds without getting nearer. */
  after: number;
  /** The same when it cannot wait: shelter, with a hunter about. */
  hurry: number;
  /** What counts as nearer. BL. */
  step: number;
  /** Closer than this, there is nothing left to show. BL. */
  near: number;
}

export class WayHint {
  private aim: string | null = null;
  /** The closest the player has been to it since it was asked. */
  private closest = Infinity;
  private lost = 0;
  private shown = false;
  private away = Infinity;

  constructor(private readonly tuning: WayHintTuning) {}

  /**
   * One step. `away`: how far the aim's place is, in BL, or null when it has
   * none. `busy`: eating, hidden or the like, which is not being lost.
   */
  step(
    dt: number,
    aim: string | null,
    away: number | null,
    { busy = false, hurry = false } = {},
  ): void {
    if (aim !== this.aim) {
      this.aim = aim;
      this.closest = away ?? Infinity;
      this.lost = 0;
      this.shown = false;
    }
    this.away = away ?? 0;
    if (away === null || this.shown || busy) return;
    if (away <= this.closest - this.tuning.step) {
      this.closest = away;
      this.lost = 0;
    } else if (away > this.tuning.near) {
      this.lost += dt;
    }
    this.shown = this.lost >= (hurry ? this.tuning.hurry : this.tuning.after);
  }

  /** Whether to show the way now. */
  get due(): boolean {
    return this.shown && this.away > this.tuning.near;
  }
}
