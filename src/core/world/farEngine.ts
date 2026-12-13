/** Numbers for `FarEngine`, from `FAR_ENGINE` in the tuning. */
export interface FarEngineTuning {
  /** Seconds of day in the place before it comes. */
  after: number;
  /** Seconds it lasts. */
  lasts: number;
}

/**
 * An engine far off (doc 18, `farEngine`; T135). Once a life, by day, a low
 * throb passes for `lasts` seconds. Nothing is seen. While it lasts, no
 * shrimp greets another. Day time counts only while it is day, and starts
 * again in each place.
 */
export class FarEngine {
  private dayTime = 0;
  private left = 0;
  private done: boolean;

  constructor(
    private readonly tuning: FarEngineTuning,
    /** It has been heard already in this life. */
    heard: boolean,
  ) {
    this.done = heard;
  }

  /** One step. `start` when it comes, `end` when it has gone. */
  step(dt: number, day: boolean): 'start' | 'end' | null {
    if (this.left > 0) {
      this.left -= dt;
      return this.left <= 0 ? 'end' : null;
    }
    if (this.done || !day) return null;
    this.dayTime += dt;
    if (this.dayTime < this.tuning.after) return null;
    this.done = true;
    this.left = this.tuning.lasts;
    return 'start';
  }

  /** The throb is heard now. */
  get on(): boolean {
    return this.left > 0;
  }
}
