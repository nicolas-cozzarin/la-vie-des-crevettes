/**
 * One line of narration at a time (doc 12, "What shows over play"; doc 13,
 * "Narration"). A must line waits its turn and always shows. Any other line
 * is dropped if a line is showing, waiting, or began less than `gap` seconds
 * ago; it gets another chance the next time its moment comes. A line shows
 * once in a life unless it is marked to show each time, and then no more
 * often than its `every`. A must line that yields, such as a card's fact
 * (D48), lets any other must line that comes while it waits go first, and
 * waits a moment before it begins, for the line of what brought it.
 *
 * What is said is true when it is said (D59, T310). A line may come with a
 * test of its moment: when its turn comes and the moment has passed, it is
 * left out, and may still be said another time. A warning, marked `now`, goes
 * ahead of every other line, ends a fact at once, and lets any other line go
 * as soon as its words are over.
 */

export interface NarrationLine {
  /** Waits its turn and always shows. */
  must?: boolean;
  /** A must line that lets other must lines go ahead of it while it waits. */
  yields?: boolean;
  /** A line that yields, of something the line before it has just told: it does not wait `settle`. */
  told?: boolean;
  /** A must line that warns of what is happening: it goes first, and no line keeps it waiting for long. */
  now?: boolean;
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
  /** Seconds a line that yields waits before it may begin, for the lines of the same moment. */
  settle: number;
}

/** What shows now: a line's key and how visible it is. */
export interface NarrationShown {
  key: string;
  alpha: number;
  /** A warning has cut it short: its voice stops now, while its words fade. */
  cut?: boolean;
}

interface Showing {
  key: string;
  age: number;
  length: number;
  cut?: boolean;
}

/** A line that waits its turn, and whether its moment still lasts. */
interface Waiting {
  key: string;
  fits: () => boolean;
  /** When it came. */
  since: number;
}

const ALWAYS = (): boolean => true;

export class NarrationQueue {
  /** While true, no line that yields begins, as when the life is about to end. */
  holdYielding = false;
  private readonly waiting: Waiting[] = [];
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

  /** Takes the lines that yield and still wait out of the queue, but for `kept`. Returns them. */
  setAside(kept: string): string[] {
    const aside = this.waiting.filter(
      ({ key }) => key !== kept && this.lines[key]?.yields === true,
    );
    for (const one of aside) this.waiting.splice(this.waiting.indexOf(one), 1);
    return aside.map(({ key }) => key);
  }

  /**
   * A line's moment has come. Returns whether it will show. `fits` is asked
   * again when its turn comes: a line whose moment has passed is left out.
   */
  say(key: string, fits: () => boolean = ALWAYS): boolean {
    const line = this.lines[key];
    if (!line) return false;
    if (!line.each && this.shown.has(key)) return false;
    if (this.showing?.key === key || this.waiting.some((one) => one.key === key)) return false;
    const last = this.lastShown.get(key);
    if (line.each && line.every !== undefined && last !== undefined) {
      if (this.time - last < line.every) return false;
    }
    if (line.must) {
      this.waiting.splice(this.placeFor(line), 0, { key, fits, since: this.time });
      if (line.now) this.makeWay();
      // A line that yields never begins here, so that a line of the same
      // moment, said just after it, still goes first.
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
    return { key: showing.key, alpha, ...(showing.cut ? { cut: true } : {}) };
  }

  /**
   * What the line on screen speaks of is over: it goes as soon as its words
   * have been said, or read once. With `aloud`, only a line that has a voice.
   */
  hurry(aloud = false): void {
    const { showing } = this;
    if (!showing || (aloud && !this.spoken(showing.key))) return;
    const { fadeIn, perLetter, fadeOut } = this.tuning;
    const words = this.spoken(showing.key) || fadeIn + perLetter * this.letters(showing.key);
    showing.length = Math.min(showing.length, Math.max(showing.age, words) + fadeOut);
  }

  /** Seconds since the line on screen began, or 0. */
  get age(): number {
    return this.showing?.age ?? 0;
  }

  /** Whether a line that yields is showing, or waits and may begin. */
  get yielding(): boolean {
    const yields = (key: string) => this.lines[key]?.yields === true;
    if (this.showing && yields(this.showing.key)) return true;
    return !this.holdYielding && this.waiting.some(({ key }) => yields(key));
  }

  /** Whether this line is showing, or waits its turn. */
  tells(key: string): boolean {
    return this.showing?.key === key || this.waiting.some((one) => one.key === key);
  }

  /** Whether a line is showing or waiting. */
  get busy(): boolean {
    return this.showing !== null || this.waiting.length > 0;
  }

  /** The lines `holdYielding` keeps waiting, in their order. */
  get heldBack(): readonly string[] {
    if (!this.holdYielding) return [];
    return this.waiting.map(({ key }) => key).filter((key) => this.lines[key]?.yields === true);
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

  /** Where a line waits: warnings first, then must lines, then those that yield, each in turn. */
  private placeFor(line: NarrationLine): number {
    const rank = (one?: NarrationLine): number => (one?.now ? 0 : one?.yields ? 2 : 1);
    const behind = this.waiting.findIndex(({ key }) => rank(this.lines[key]) > rank(line));
    return behind < 0 ? this.waiting.length : behind;
  }

  /** A warning waits: the line on screen goes. A fact goes at once, and is told again from its start. */
  private makeWay(): void {
    const { showing } = this;
    if (!showing) return;
    const line = this.lines[showing.key];
    if (line?.now) return;
    const { fadeIn, perLetter, fadeOut } = this.tuning;
    if (line?.yields) {
      if (showing.cut) return;
      showing.cut = true;
      showing.length = Math.min(showing.length, showing.age + fadeOut);
      this.shown.delete(showing.key);
      this.waiting.splice(this.placeFor({ yields: true }), 0, {
        key: showing.key,
        fits: ALWAYS,
        since: this.time,
      });
      return;
    }
    // Its voice ends its words. Without one, the time to read them once.
    const words = this.spoken(showing.key) || fadeIn + perLetter * this.letters(showing.key);
    showing.length = Math.min(showing.length, Math.max(showing.age, words) + fadeOut);
  }

  private next(): void {
    while (!this.showing) {
      // The lines that yield are always behind the others.
      const first = this.waiting[0];
      if (!first) return;
      const line = this.lines[first.key];
      if (line?.yields) {
        if (this.holdYielding) return;
        if (!line.told && this.time - first.since < this.tuning.settle) return;
      }
      this.waiting.shift();
      if (first.fits()) this.begin(first.key);
    }
  }

  private begin(key: string): void {
    this.showing = { key, age: 0, length: this.lengthOf(key) };
    this.sinceLast = 0;
    this.shown.add(key);
    this.lastShown.set(key, this.time);
  }
}
