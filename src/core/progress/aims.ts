/**
 * What a place asks of the player, one thing at a time: the farm (doc 18,
 * level 4; D50, T190) and the story of the wild life (D57, T300). An aim
 * holds until it is done, or until its longest time has passed where it has
 * one: nobody can fail or be stuck. Nothing here draws.
 */

export interface AimTuning {
  /** Seconds the tag takes to come. */
  come: number;
  /** Seconds of the pencil stroke through an aim that is done. */
  stroke: number;
  /** Seconds it stays struck through. */
  stay: number;
  /** Seconds it takes to go. */
  go: number;
}

/** What the tag shows now. */
export interface AimShown {
  id: string;
  alpha: number;
  /** How far the stroke is through the words, 0 to 1. */
  struck: number;
}

interface Going {
  id: string;
  done: boolean;
  age: number;
  /** How visible it was when it ended. */
  from: number;
}

export class Aims {
  private now: { id: string; longest: number; age: number } | null = null;
  /** The tag of the aim before, on its way out. The next one waits for it. */
  private going: Going | null = null;
  /** Seconds the tag of the aim under way has shown. */
  private seen = 0;
  /** The aims done so far, in order. */
  readonly done: string[] = [];

  constructor(private readonly tuning: AimTuning) {}

  /** The aim under way, or null. */
  get current(): string | null {
    return this.now?.id ?? null;
  }

  /** Seconds the aim under way has lasted. */
  get age(): number {
    return this.now?.age ?? 0;
  }

  /** A new aim, for `longest` seconds at most. The one before, if any, is dropped. */
  begin(id: string, longest = Infinity): void {
    if (this.now?.id === id) return;
    this.end(false);
    this.now = { id, longest, age: 0 };
    this.seen = 0;
  }

  /** The next aim cannot wait: the tag before it goes now, its stroke or not. */
  hurry(): void {
    if (!this.going) return;
    const { age } = this.going;
    this.going.age = Math.max(age, this.lasting(this.going) - this.tuning.go);
  }

  /** The aim is done. False when it is not the one under way. */
  finish(id: string): boolean {
    if (this.now?.id !== id) return false;
    this.done.push(id);
    this.end(true);
    return true;
  }

  /** The aim under way goes, not done. */
  drop(): void {
    this.end(false);
  }

  /** One step. Returns the aim whose longest time has just passed, or null. */
  step(dt: number): string | null {
    if (this.going) {
      this.going.age += dt;
      if (this.going.age >= this.lasting(this.going)) this.going = null;
    } else if (this.now) this.seen += dt;
    if (!this.now) return null;
    this.now.age += dt;
    if (this.now.age < this.now.longest) return null;
    const { id } = this.now;
    this.end(false);
    return id;
  }

  get shown(): AimShown | null {
    const t = this.tuning;
    if (this.going) {
      const { id, done, age, from } = this.going;
      const left = this.lasting(this.going) - age;
      const alpha = Math.max(0, Math.min(1, left / t.go)) * (done ? 1 : from);
      return { id, alpha, struck: done ? Math.min(1, age / t.stroke) : 0 };
    }
    if (!this.now) return null;
    return { id: this.now.id, alpha: Math.min(1, this.seen / t.come), struck: 0 };
  }

  private lasting(going: Going): number {
    const t = this.tuning;
    return going.done ? t.stroke + t.stay + t.go : t.go;
  }

  private end(done: boolean): void {
    const now = this.now;
    if (!now) return;
    this.now = null;
    // An aim that never came to the screen has nothing to take away.
    if (this.going && !done) return;
    this.going = { id: now.id, done, age: 0, from: Math.min(1, this.seen / this.tuning.come) };
  }
}
