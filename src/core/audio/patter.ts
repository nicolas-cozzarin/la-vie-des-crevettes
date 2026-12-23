/**
 * The many small legs of a shrimp, heard one by one (doc 05, "Steps"; T181).
 * Walking, each foot comes down once a stride; swimming, each pair of
 * swimmerets beats once a stroke, one after the other. The feet keep their
 * places in the stride, so the patter slows down and stops as she does. Nothing
 * here knows about the engine.
 */
export interface PatterTuning {
  /** Strides a second at a full walk, or at a full swim. */
  strides: number;
  /** Each foot heard: when in the stride it comes down, 0 to 1, and how firmly, 0 to 1. */
  feet: readonly { at: number; level: number }[];
  /** How firm a foot is when she barely moves, as a share of its level at full pace. */
  gentle: number;
}

/** One foot down. */
export interface Footfall {
  /** Seconds into the step at which it comes. */
  after: number;
  level: number;
}

export class Patter {
  /** Strides made, whole ones and the part of the one under way. */
  private made = 0;

  constructor(private readonly tuning: PatterTuning) {}

  /** The feet that come down in the next `dt` seconds, at this share of the full pace. */
  step(dt: number, pace: number): Footfall[] {
    const share = Math.max(0, Math.min(1, pace));
    const rate = share * this.tuning.strides;
    if (rate <= 0 || dt <= 0) return [];
    const from = this.made;
    const until = from + rate * dt;
    const level = this.tuning.gentle + (1 - this.tuning.gentle) * share;
    const falls: Footfall[] = [];
    for (const foot of this.tuning.feet) {
      for (let next = Math.ceil(from - foot.at) + foot.at; next < until; next += 1) {
        falls.push({ after: (next - from) / rate, level: foot.level * level });
      }
    }
    // Only where in the stride she is matters: kept small, it stays exact.
    this.made = until % 1;
    return falls.sort((a, b) => a.after - b.after);
  }
}
