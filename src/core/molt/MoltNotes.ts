/**
 * The two labels on the picture while the narrator explains the shell (doc
 * 10, "Molting"; doc 13, `label.molt.*`; T326). The old shell is named as she
 * says that the shrimp comes out of it, the new one with the second sentence
 * of the fact. Both go when the fact has been said, or with the closer view.
 */
export interface MoltNotesTuning {
  /** Seconds a label takes to come and to go. */
  fade: number;
  /** Seconds the first label stays between the two lines. */
  gap: number;
}

export interface MoltNotesInput {
  /** What the narrator says now. */
  line: 'leaving' | 'fact' | null;
  /** She has reached the second sentence of the fact. */
  second: boolean;
  /** The shell of the head is off, so there is an old shell to point at. */
  open: boolean;
  /** The view is near enough to read the picture. */
  near: boolean;
}

export class MoltNotes {
  /** How visible each label is, 0 to 1. */
  old = 0;
  fresh = 0;
  private quiet = Infinity;

  constructor(private readonly tuning: MoltNotesTuning) {}

  step(dt: number, { line, second, open, near }: MoltNotesInput): void {
    this.quiet = line === null ? this.quiet + dt : 0;
    const telling =
      near && open && (line !== null || (this.old > 0 && this.quiet < this.tuning.gap));
    this.old = this.ease(this.old, telling, dt);
    // Once named, the new shell keeps its label as long as the old one.
    const fresh = telling && ((line === 'fact' && second) || this.fresh > 0);
    this.fresh = this.ease(this.fresh, fresh, dt);
  }

  private ease(now: number, shown: boolean, dt: number): number {
    const step = dt / this.tuning.fade;
    return shown ? Math.min(1, now + step) : Math.max(0, now - step);
  }
}
