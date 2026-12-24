/**
 * The buttons, taught one at a time, each the first time it is of use (doc 03,
 * "Lessons"; D58, T306). A lesson shows its key and a few words, and stays
 * until the player has done it once. Doing it unasked counts as well, so
 * nobody is taught what they already do. Nothing here draws.
 */

/** Every lesson, by the end of its key `lesson.<id>` (doc 13), the first to teach first. */
export const LESSONS = [
  'steer',
  'grains',
  'move',
  'eat',
  'sense',
  'hide',
  'burrow',
  'greet',
  'dart',
  'journal',
  'pause',
] as const;
export type LessonId = (typeof LESSONS)[number];

export interface LessonsTuning {
  /** Seconds between two lessons. */
  rest: number;
  /** Seconds a lesson stays once it is done, with its tick. */
  tick: number;
  /** Seconds it stays when it can no longer be done here, so that it does not flicker. */
  linger: number;
  /**
   * The lessons nothing in the story waits for: seconds each stays if the
   * player lets it be, and how many times it comes, once in each place.
   */
  optional: Readonly<Partial<Record<LessonId, { stay: number; times: number }>>>;
}

/** What is on the screen: a lesson, and whether it has just been done. */
export interface LessonShown {
  id: LessonId;
  done: boolean;
}

/** Where what has been learned is kept: the save's own record of prompts. */
export type LessonRecord = Record<string, number>;

const didKey = (id: LessonId): string => `lesson.${id}`;
const letBeKey = (id: LessonId): string => `lesson.${id}.letBe`;

export class Lessons {
  private now: { id: LessonId; age: number; away: number; doneFor: number | null } | null = null;
  /** Seconds since the last lesson went. The first waits as the others do. */
  private rested = 0;
  /** Let be in this place: they come back in another. */
  private readonly letBeHere = new Set<LessonId>();

  constructor(
    private readonly tuning: LessonsTuning,
    private readonly record: LessonRecord,
  ) {}

  get shown(): LessonShown | null {
    return this.now && { id: this.now.id, done: this.now.doneFor !== null };
  }

  knows(id: LessonId): boolean {
    return (this.record[didKey(id)] ?? 0) > 0;
  }

  /** The player did it, asked or not. */
  did(id: LessonId): void {
    if (this.knows(id)) return;
    this.record[didKey(id)] = 1;
    if (this.now?.id === id) this.now.doneFor = 0;
  }

  /**
   * One step. `can` are the lessons that could be done now. `urgent` is the
   * one a hunter makes needed at once: it takes the place of any other.
   */
  step(dt: number, can: ReadonlySet<LessonId>, urgent: LessonId | null = null): void {
    const wanted = urgent !== null && !this.knows(urgent) ? urgent : null;
    if (wanted !== null && this.now?.id !== wanted) {
      this.begin(wanted);
      return;
    }
    const { now } = this;
    if (!now) {
      this.rested += dt;
      const next = this.rested >= this.tuning.rest ? this.next(can) : null;
      if (next) this.begin(next);
      return;
    }
    now.age += dt;
    if (now.doneFor !== null) {
      now.doneFor += dt;
      if (now.doneFor >= this.tuning.tick) this.end();
      return;
    }
    now.away = can.has(now.id) || wanted === now.id ? 0 : now.away + dt;
    if (now.away >= this.tuning.linger) {
      this.end();
      return;
    }
    const optional = this.tuning.optional[now.id];
    if (optional && wanted !== now.id && now.age >= optional.stay) {
      this.record[letBeKey(now.id)] = this.letBe(now.id) + 1;
      this.letBeHere.add(now.id);
      this.end();
    }
  }

  private next(can: ReadonlySet<LessonId>): LessonId | null {
    return LESSONS.find((id) => can.has(id) && !this.knows(id) && !this.givenUp(id)) ?? null;
  }

  private givenUp(id: LessonId): boolean {
    const optional = this.tuning.optional[id];
    if (!optional) return false;
    return this.letBeHere.has(id) || this.letBe(id) >= optional.times;
  }

  /** How many times the player let it be. */
  private letBe(id: LessonId): number {
    return this.record[letBeKey(id)] ?? 0;
  }

  private begin(id: LessonId): void {
    this.now = { id, age: 0, away: 0, doneFor: null };
  }

  private end(): void {
    this.now = null;
    this.rested = 0;
  }
}
