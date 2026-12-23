/**
 * Moments that only a card waits for (doc 18, "Five facts of the coast"; T251).
 * Each is counted into the stat of its name, once a visit. Nothing here knows
 * about the engine.
 */

export type CardMoment =
  /** Molted for the first time, and on the way out by the creek mouth. */
  | 'creekWay'
  /** Out of the water that comes through the pond's gate. */
  | 'pondWaterLeft'
  /** On the marks a net has left on the bed, the net gone. */
  | 'netMarks';

/** What is true of the player on this step. */
export interface MomentFrame {
  creekWay: boolean;
  inPondWater: boolean;
  onNetMarks: boolean;
}

export class CardMoments {
  private readonly had = new Set<CardMoment>();
  private wasInPondWater = false;

  /** One step. Returns the moments that come with it. */
  step(frame: MomentFrame): CardMoment[] {
    const now: Record<CardMoment, boolean> = {
      creekWay: frame.creekWay,
      pondWaterLeft: this.wasInPondWater && !frame.inPondWater,
      netMarks: frame.onNetMarks,
    };
    this.wasInPondWater = frame.inPondWater;
    const come = (Object.keys(now) as CardMoment[]).filter((id) => now[id] && !this.had.has(id));
    for (const id of come) this.had.add(id);
    return come;
  }
}
