/** Numbers for `Weighing`, from `WEIGH` in the tuning. */
export interface WeighTuning {
  /** Seconds hidden while very hungry that count as staying hidden. */
  hidden: number;
}

/**
 * Weighing it up (doc 18, `weigh`; T134). No new rule for the shrimp: the
 * journal notices when one need is set against another. Leaving cover to
 * eat while still wary is one; staying hidden `hidden` seconds while very
 * hungry is the other. Each stretch of hiding counts once.
 */
export class Weighing {
  private hungryHidden = 0;

  constructor(private readonly tuning: WeighTuning) {}

  /** A meal begins. True if it was taken out in the open while wary. */
  mealBegins(now: { wary: boolean; tucked: boolean }): boolean {
    return now.wary && !now.tucked;
  }

  /** True on the step a hungry stay in hiding reaches `hidden` seconds. */
  step(dt: number, now: { tucked: boolean; veryHungry: boolean }): boolean {
    if (!now.tucked || !now.veryHungry) {
      this.hungryHidden = 0;
      return false;
    }
    const before = this.hungryHidden;
    this.hungryHidden += dt;
    return before < this.tuning.hidden && this.hungryHidden >= this.tuning.hidden;
  }
}
