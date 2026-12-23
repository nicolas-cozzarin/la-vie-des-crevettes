/**
 * When Sense is asked for to find the way of an aim (doc 12, "The aim"; T304):
 * once the aim has stood for a while and is not done, and again some time
 * after Sense was last used, for as long as the aim is the same. Nothing here
 * draws.
 */

export interface SenseAskTuning {
  /** Seconds into an aim. */
  after: number;
  /** Seconds since Sense was last used for it. */
  again: number;
}

export class SenseAsk {
  private aim: string | null = null;
  private wait = 0;

  constructor(private readonly tuning: SenseAskTuning) {}

  /** One step. `aim`: the one under way if Sense shows its way, or null. */
  step(dt: number, aim: string | null, sensing: boolean): void {
    if (aim !== this.aim) {
      this.aim = aim;
      this.wait = this.tuning.after;
    }
    if (sensing) this.wait = this.tuning.again;
    else this.wait = Math.max(0, this.wait - dt);
  }

  get due(): boolean {
    return this.aim !== null && this.wait === 0;
  }
}
