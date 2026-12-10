/** Numbers for `Unsteady`, from `MOLT.unsteady` in the tuning. */
export interface UnsteadyTuning {
  /** Seconds the shrimp must stand still on the bed to find its balance again. */
  stand: number;
}

/** What the shrimp is doing on this step. */
export interface UnsteadyStep {
  /** Moving under its own steering, walking or swimming. */
  moving: boolean;
  /** On the bed and not swimming: standing, if it is not moving. */
  onBed: boolean;
}

/**
 * Clumsy after the molt (doc 18, `unsteady`; T132). The balance organ's
 * grains leave with the old shell. From the moment the shell is off, the
 * shrimp sways as it moves, until, having moved, it has stood still on the
 * bed for `stand` seconds. A stand before the first move does not count, so
 * the sway is always seen. Standing must be unbroken: moving starts it again.
 */
export class Unsteady {
  private on = false;
  private moved = false;
  private stood = 0;

  constructor(private readonly tuning: UnsteadyTuning) {}

  /** The old shell is off. */
  begin(): void {
    this.on = true;
    this.moved = false;
    this.stood = 0;
  }

  /** True on the step the balance is found again. */
  step(dt: number, now: UnsteadyStep): boolean {
    if (!this.on) return false;
    if (now.moving) {
      this.moved = true;
      this.stood = 0;
      return false;
    }
    if (!this.moved || !now.onBed) {
      this.stood = 0;
      return false;
    }
    this.stood += dt;
    if (this.stood < this.tuning.stand) return false;
    this.on = false;
    return true;
  }

  /** Swaying as it moves, until the balance is found. */
  get active(): boolean {
    return this.on;
  }
}
