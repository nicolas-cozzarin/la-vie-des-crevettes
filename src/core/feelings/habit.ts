/** Harmless things a shrimp can get used to (doc 18, `habit`). Never a predator, never the net. */
export type HabitKind = 'leafShadow';

export interface HabitTuning {
  /** The fear left after each meeting, as a share. */
  halve: number;
  /** Seconds for the count of meetings to fall by one. */
  forget: number;
}

/**
 * Getting used to it (doc 18, `habit`; T133). Each time a harmless kind is
 * met, the fear it brings is halved again; the count of meetings falls by
 * one every `forget` seconds after the last. Only the kinds listed can be
 * got used to: the bird's shadow never loses its bite, as nothing here
 * touches it.
 */
export class Habit {
  private readonly met = new Map<HabitKind, { count: number; since: number }>();

  constructor(private readonly tuning: HabitTuning) {}

  step(dt: number): void {
    for (const [kind, one] of this.met) {
      one.since += dt;
      while (one.since >= this.tuning.forget && one.count > 0) {
        one.since -= this.tuning.forget;
        one.count -= 1;
      }
      if (one.count === 0) this.met.delete(kind);
    }
  }

  /** It is met again: the share of its fear that is still felt, 1 the first time. */
  meet(kind: HabitKind): number {
    const one = this.met.get(kind) ?? { count: 0, since: 0 };
    const share = Math.pow(this.tuning.halve, one.count);
    this.met.set(kind, { count: one.count + 1, since: 0 });
    return share;
  }

  /** How many times it counts as met now. */
  count(kind: HabitKind): number {
    return this.met.get(kind)?.count ?? 0;
  }
}
