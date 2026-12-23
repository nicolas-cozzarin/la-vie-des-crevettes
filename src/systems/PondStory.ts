import type { PondBeat, PondNights } from '../core/farm/pondNights';
import { FARM } from '../data/tuning';
import type { AimId, FarmGuide } from './FarmGuide';
import type { FarmPond } from './FarmPond';

/** What the pond's story needs to know of this frame. */
export interface PondNow {
  /** The shrimp lies still on the liner. */
  still: boolean;
  /** It is dug into the sand, or tucked in under a sheet, or on its way there; and eats (D51). */
  dug: boolean;
  tucked: boolean;
  sheltering: boolean;
  eating: boolean;
  /** The water has thinned, and here a wheel churns it. */
  thin: boolean;
  airy: boolean;
  /** Soft after the molt. */
  soft: boolean;
  x: number;
  y: number;
  heading: number;
}

/**
 * What the pond asks of the player, and what comes of it (doc 18, level 4,
 * "The pond"; D50, T192): each day and each night one thing to try, a line,
 * and a fact. When each comes is `PondNights`; what they look like is
 * `FarmPond`.
 */
export class PondStory {
  /** The aims asked so far: tried later, one still brings its card. */
  private readonly asked = new Set<AimId>();
  protected readonly told = new Set<string>();
  private bumps = 0;
  /** Seconds since the shell became too small, or null. */
  private tight: number | null = null;

  constructor(
    protected readonly guide: FarmGuide,
    protected readonly nights: PondNights,
    private readonly farm: FarmPond,
    /** The shell has become too small. */
    private readonly signal: () => void,
  ) {}

  get aim(): AimId | null {
    return this.guide.current;
  }

  get done(): readonly string[] {
    return this.guide.done;
  }

  /** Whether the part of the day under way must wait: it has something still to bring, or to finish. */
  get holds(): boolean {
    return this.nights.waiting || this.guide.current !== null || this.guide.talking;
  }

  /** Nothing to shelter under: whether the molt begins now, wherever the shrimp is. */
  get mustMolt(): boolean {
    return this.tight !== null && this.tight >= FARM.pond.moltWait;
  }

  /** Seconds between two strangers sent into the shrimp now, or null for none sent. */
  bother(now: { still: boolean; soft: boolean; sheltering: boolean }): number | null {
    if (this.aim === 'rest' && now.still) return FARM.pond.rest.every;
    return now.soft ? FARM.pond.softEvery : null;
  }

  /** Once a frame, before the narrator's own step. */
  update(dt: number, now: PondNow): void {
    if (this.tight !== null) this.tight += dt;
    if (this.nights.waiting && this.aim === null) {
      const what = this.nights.take(this.guide.ready(dt));
      if (what) this.bring(what, now);
    }
    if (this.aim === 'breathe' && now.airy) this.tried('breathe', 'breathe', 'nightWater');
    if (!now.thin && this.aim !== 'breathe') this.farm.endAir();
    this.guide.update(dt);
  }

  /** The debug key moves time on: the aim under way is let go. */
  skipped(): void {
    this.guide.drop();
  }

  /** The legs have scraped the plastic. */
  scraped(): void {
    this.tried('hide', 'liner', 'noSand');
  }

  /** Antennae touched, with one of the strangers. */
  greeted(): void {
    this.tried('greet', 'short', 'shortAntennae');
  }

  /** One walked into the shrimp. */
  bumped(): void {
    if (this.aim !== 'rest') return;
    this.bumps += 1;
    if (this.bumps >= FARM.pond.rest.bumps) this.tried('rest', 'noRoom', 'howDense');
  }

  /** The old shell is off. */
  softened(): void {
    this.tight = null;
    this.tried('molt', 'soft', 'softAmong');
  }

  /** The view is back, a little way from the gate. */
  toGate(): void {
    this.ask('gate', 'gate');
  }

  /** At the gate, or not in time. */
  atGate(there: boolean): void {
    if (!there || !this.guide.finish('gate')) this.guide.drop();
  }

  /** The wild one is at the screen. Said once. */
  sawWild(): void {
    if (this.told.has('wild')) return;
    this.told.add('wild');
    this.guide.say('wild');
  }

  /** The gate opens. */
  drains(): void {
    this.ask('hold', 'pull');
    this.tell('lastMinutes');
  }

  protected bring(what: PondBeat, now: PondNow): void {
    switch (what) {
      case 'hide':
        this.ask('hide', 'pond');
        return;
      case 'greet':
        this.ask('greet', 'others');
        return;
      case 'dark':
        this.guide.say('dark');
        this.tell('paleDark');
        return;
      case 'rest':
        this.bumps = 0;
        this.ask('rest', 'rest');
        return;
      case 'breathe':
        this.farm.callAir(now);
        this.ask('breathe', 'thin');
        return;
      case 'molt':
        this.tight = 0;
        this.ask('molt', 'narr.c1.tight');
        this.signal();
        return;
      default:
        // The rest is brought in "Another pond" (`ChangedPondStory`).
        return;
    }
  }

  protected ask(aim: AimId, line?: string): void {
    this.asked.add(aim);
    this.guide.ask(aim, line);
  }

  /** Something tried: in time it ends the aim, with its line; later it still brings its card. */
  protected tried(aim: AimId, line: string, card: string): void {
    if (this.guide.finish(aim)) this.guide.say(line);
    else if (!this.asked.has(aim)) return;
    this.tell(card);
  }

  /** A card, once in this pond. */
  private tell(card: string): void {
    if (this.told.has(card)) return;
    this.told.add(card);
    this.guide.card(card);
  }
}
