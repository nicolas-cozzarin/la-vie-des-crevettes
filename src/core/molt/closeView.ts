/**
 * The closer view of the molt (doc 10, "Molting"; T325): the view comes near
 * as soon as the shrimp shelters, stays through the molt, and for a while
 * after, so that the empty shell is seen and its explanation heard. It goes
 * back as soon as the player moves.
 */
export interface CloseViewTuning {
  /** Seconds to come near, and to go back. */
  in: number;
  out: number;
  /** Seconds it stays at least once the shell is off, unless the player moves. */
  hold: number;
}

export interface CloseViewInput {
  /** As `Molt.stage`. */
  stage: string;
  /** The player steers or flips. */
  moving: boolean;
  /** The narrator still explains the shell. */
  telling: boolean;
}

export class CloseView {
  private way = 0;
  private sinceOff = 0;
  /** The player has walked off since the shell came off. */
  private left = false;

  constructor(private readonly tuning: CloseViewTuning) {}

  step(dt: number, { stage, moving, telling }: CloseViewInput): void {
    const t = this.tuning;
    let near = stage === 'shelter' || stage === 'molt';
    if (near) {
      this.sinceOff = 0;
      this.left = false;
    } else if (stage === 'soft') {
      this.sinceOff += dt;
      if (moving) this.left = true;
      near = !this.left && (this.sinceOff < t.hold || telling);
    }
    this.way = near ? Math.min(1, this.way + dt / t.in) : Math.max(0, this.way - dt / t.out);
  }

  /** 0 for the usual view, 1 for the nearest. */
  get amount(): number {
    return this.way * this.way * (3 - 2 * this.way);
  }
}
