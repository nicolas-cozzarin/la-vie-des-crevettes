/**
 * Two shrimp answering the same alarm differently (doc 18, `notAllSame`;
 * T166). An alarm reaches several shrimp, one a moment after the other. Each
 * has a short time to answer: it flees, or it holds where it is. When the
 * player has seen one of each, that was seen. Nothing here knows about the
 * engine.
 */

export interface AnswersTuning {
  /** BL from the player within which a shrimp's answer is seen. */
  seen: number;
  /** Seconds after the alarm reached it in which a shrimp answers. */
  within: number;
  /** Seconds after it reached the first in which it is still the same alarm. */
  same: number;
}

/** A shrimp on this step. */
export interface Answering {
  id: string;
  /** BL from the player. */
  gap: number;
  /** Making off, or making for cover. */
  fleeing: boolean;
}

export type Answer = 'fled' | 'held';

export class AlarmAnswers {
  /** Seconds since the alarm reached each shrimp that has not answered yet. */
  private readonly waiting = new Map<string, number>();
  private readonly given = new Set<Answer>();
  private readonly reachedOnce = new Set<string>();
  /** Seconds since the alarm reached the first, or null with none under way. */
  private age: number | null = null;

  constructor(private readonly tuning: AnswersTuning) {}

  /** Whether an alarm is still being answered. */
  get running(): boolean {
    return this.age !== null;
  }

  /** The alarm has reached a shrimp that was out in the open. */
  reached(id: string): void {
    if (this.age === null) this.age = 0;
    if (this.age > this.tuning.same || this.reachedOnce.has(id)) return;
    this.reachedOnce.add(id);
    this.waiting.set(id, 0);
  }

  /** Advances by `dt` seconds. True on the step where a second answer, unlike the first, is seen. */
  step(dt: number, shrimp: readonly Answering[]): boolean {
    if (this.age === null) return false;
    this.age += dt;
    const before = this.given.size;
    for (const [id, since] of this.waiting) {
      const one = shrimp.find((other) => other.id === id);
      const now = since + dt;
      const over = now >= this.tuning.within;
      if (one && one.gap <= this.tuning.seen) {
        if (one.fleeing) this.given.add('fled');
        else if (over) this.given.add('held');
      }
      if (over || !one || one.fleeing) this.waiting.delete(id);
      else this.waiting.set(id, now);
    }
    const apart = before < 2 && this.given.size === 2;
    if (this.waiting.size === 0 && this.age > this.tuning.same) this.clear();
    return apart;
  }

  private clear(): void {
    this.age = null;
    this.given.clear();
    this.reachedOnce.clear();
  }
}
