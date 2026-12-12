import type { DayPhase } from '../feelings/types';

/** Where the shrimp is on this step, as glare needs it. */
export interface GlareInput {
  /** The day phase is `day`. */
  day: boolean;
  /** Out on open sand: a sandy place, not tucked in, dug in or by cover. */
  open: boolean;
}

/**
 * Glare on open sand (doc 18, `nightEyes`; T137). By day, out on open sand,
 * the light is hard on an eye that works best in the dark: the edges of the
 * view wash pale. Burrowing, hiding or reaching cover ends it, and so does
 * dusk. The first dusk after a day of it brings the card.
 */
export class Glare {
  private glaring = false;
  private feltToday = false;

  get on(): boolean {
    return this.glaring;
  }

  step(input: GlareInput): boolean {
    this.glaring = input.day && input.open;
    if (this.glaring) this.feltToday = true;
    return this.glaring;
  }

  /** A new phase of the day. Returns true at a dusk that ends a day of glare. */
  phase(phase: DayPhase): boolean {
    if (phase !== 'dusk') return false;
    const felt = this.feltToday;
    this.feltToday = false;
    this.glaring = false;
    return felt;
  }
}
