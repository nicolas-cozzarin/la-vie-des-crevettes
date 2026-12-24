/**
 * One line of narration at a time (doc 12, "What shows over play"; doc 13,
 * "Narration"). A must line waits its turn and always shows. Any other line
 * is dropped if a line is showing, waiting, or began less than `gap` seconds
 * ago; it gets another chance the next time its moment comes. A line shows
 * once in a life unless it is marked to show each time, and then no more
 * often than its `every`. A must line that yields, such as a card's fact
 * (D48), lets any other must line that comes while it waits go first.
 */

export interface NarrationLine {
  /** Waits its turn and always shows. */
  must?: boolean;
  /** A must line that lets other must lines go ahead of it while it waits. */
  yields?: boolean;
  /** Shows each time its moment comes, not once in a life. */
  each?: boolean;
  /** Seconds that must pass before a line shown each time may show again. */
  every?: number;
}

export interface NarrationTuning {
  /** Seconds between the start of one line and the next that is not a must line. */
  gap: number;
  fadeIn: number;
  hold: number;
  /** Extra seconds held for each letter. */
  perLetter: number;
  fadeOut: number;
}

/** What shows now: a line's key and how visible it is. */
export interface NarrationShown {
  key: string;
  alpha: number;
}

interface Showing {
  key: string;
  age: number;
  length: number;
}

export class NarrationQueue {
  /** While true, no line that yields begins, as when the life is about to end. */
  holdYielding = false;
  private readonly waiting: string[] = [];
  private showing: Showing | null = null;
  /** Seconds since the last line began. */
  private sinceLast = Infinity;
  private readonly lastShown = new Map<string, number>();
  private time = 0;

  constructor(
    private readonly lines: Readonly<Record<string, NarrationLine>>,
    private readonly tuning: NarrationTuning,
    /** How many letters a line has, for how long it holds. */
    private readonly letters: (key: string) => number,
    /** Lines already shown in this life. */
    readonly shown: Set<string> = new Set(),
    /** Seconds from a line's start to when its voice lets it go; 0 for a line that is only shown. */
    private readonly spoken: (key: string) => number = () => 0,
  ) {}

  /** A line's moment has come. Returns whether it will show. */
  say(key: string): boolean {
    const line = this.lines[key];
    if (!line) return false;
    if (!line.each && this.shown.has(key)) return false;
    if (this.waiting.includes(key) || this.showing?.key === key) return false;
    const last = this.lastShown.get(key);
    if (line.each && line.every !== undefined && last !== undefined) {
      if (this.time - last < line.every) return false;
    }
    if (line.must) {
      // A line that does not yield goes ahead of the lines that do.
      const behind = line.yields
        ? -1
        : this.waiting.findIndex((other) => this.lines[other]?.yields === true);
      if (behind < 0) this.waiting.push(key);
      else this.waiting.splice(behind, 0, key);
      // A line that yields begins at the next step at the soonest, so that a
      // line of the same moment, said just after it, still goes first.
      if (!line.yields) this.next();
      return true;
    }
    const busy = this.showing !== null || this.waiting.length > 0;
    if (busy || this.sinceLast < this.tuning.gap) return false;
    this.begin(key);
    return true;
  }

  /** Advances by `dt` seconds. */
  step(dt: number): void {
    this.time += dt;
    this.sinceLast += dt;
    if (this.showing) {
      this.showing.age += dt;
      if (this.showing.age >= this.showing.length) this.showing = null;
    }
    this.next();
  }

  /** The line on screen now, if any. */
  get current(): NarrationShown | null {
    const showing = this.showing;
    if (!showing) return null;
    const { fadeIn, fadeOut } = this.tuning;
    const left = showing.length - showing.age;
    const alpha = Math.max(0, Math.min(1, showing.age / fadeIn, left / fadeOut));
    return { key: showing.key, alpha };
  }

  /** What the line on screen speaks of is over: it goes as soon as its words have been said, or read once. */
  hurry(): void {
    const { showing } = this;
    if (!showing) return;
    const { fadeIn, perLetter, fadeOut } = this.tuning;
    const words = this.spoken(showing.key) || fadeIn + perLetter * this.letters(showing.key);
    showing.length = Math.min(showing.length, Math.max(showing.age, words) + fadeOut);
  }

  /** Seconds since the line on screen began, or 0. */
  get age(): number {
    return this.showing?.age ?? 0;
  }

  /** Whether this line is showing, or waits its turn. */
  tells(key: string): boolean {
    return this.showing?.key === key || this.waiting.includes(key);
  }

  /** Whether a line that yields is showing, or waits and may begin. */
  get yielding(): boolean {
    const yields = (key: string) => this.lines[key]?.yields === true;
    if (this.showing && yields(this.showing.key)) return true;
    return !this.holdYielding && this.waiting.some(yields);
  }

  /** Whether a line is showing or waiting. */
  get busy(): boolean {
    return this.showing !== null || this.waiting.length > 0;
  }

  /**
   * Seconds a line stays, from the start of its fade in to the end of its fade
   * out: time to read it, or until its voice has ended when that is longer.
   */
  lengthOf(key: string): number {
    const t = this.tuning;
    const read = t.fadeIn + t.hold + t.perLetter * this.letters(key);
    return Math.max(read, this.spoken(key)) + t.fadeOut;
  }

  private next(): void {
    if (this.showing) return;
    // The lines that yield are always behind the others.
    const key = this.waiting[0];
    if (key === undefined || (this.holdYielding && this.lines[key]?.yields === true)) return;
    this.waiting.shift();
    this.begin(key);
  }

  private begin(key: string): void {
    this.showing = { key, age: 0, length: this.lengthOf(key) };
    this.sinceLast = 0;
    this.shown.add(key);
    this.lastShown.set(key, this.time);
  }
}
