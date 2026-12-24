import type { EventBus } from '../core/events';
import type { Mood } from '../core/feelings/mood';
import type { DayPhase } from '../core/feelings/types';
import type { GameEvents, ThreatKind } from '../core/gameEvents';
import type { GateMomentStage } from '../core/pond/moment';
import { Story, type StoryEvent } from '../core/progress/Story';
import { hasEaten, isFree, type Life } from '../core/progress/life';
import type { AreaId, FoodKind } from '../core/world/kinds';
import { CHAPTERS } from '../data/challenges';
import { STORY_STEPS } from '../data/story';
import { BURROW, MOLT, STORY } from '../data/tuning';
import type { Narrator } from './Narrator';

/** What the play scene tells the story on each frame. */
export interface StoryFrame {
  dt: number;
  hunger: number;
  mood: Mood;
  sensing: boolean;
  /** Sense shows at least one trail (doc 13, `narr.c1.sensed`). */
  trails?: boolean;
  /** Sense shows where danger was (doc 13, `narr.sensedDanger`). */
  sensedDanger?: boolean;
  tucked: boolean;
  wary: boolean;
  tired: boolean;
  frozen: boolean;
  /** Cleaning its antennae (T160). */
  grooming?: boolean;
  veryHungry: boolean;
  /** A threat's visit is under way. */
  visit: boolean;
  /** The hunter that is here now, until it goes. */
  hunter?: ThreatKind | null;
  /** Something she eats grows or drifts in this place. */
  foodHere?: boolean;
  /** BL to the nearest other shrimp. */
  nearestShrimp: number;
  /** In the way out of the place. */
  atWayOut: boolean;
  /** Waiting to molt. */
  premolt: boolean;
  /** Shoal members within 4 BL, from chapter 2. */
  shoalNear?: number;
  /** Dug into the sand. */
  burrowed?: boolean;
  /** Soft after the molt, with a companion within 3 BL. */
  softNotAlone?: boolean;
  /** The player is close to the pistol shrimp and goby, and they are out (doc 13, `narr.c2.door`). */
  atTheDoor?: boolean;
  /** The name of a companion soft now, the player near her since her molt began. */
  herSoft?: string | null;
  /** A clump of seaweed riding the current has come close (doc 13, `narr.c3.food`). */
  seaweedNear?: boolean;
  /** The named zones of the place the shrimp is in now. */
  zones?: ReadonlySet<string>;
  /** The net's cue: its engine is heard and nothing yet seen (doc 13, `narr.c4.sound`). */
  netCue?: boolean;
  /** Seconds with no key held (doc 12, `s5.spawn`). */
  stillFor?: number;
  /**
   * A pond's gate (doc 18, "Level 3"): the player is in its water, or near
   * its mesh with one of them there, and where the shoal is in passing it.
   */
  pond?: { water: boolean; atMesh: boolean; moment: GateMomentStage | null };
  /**
   * The coast after the story (doc 17): close to a way there from the
   * story's places, the tide going out, and in a pool it has cut off.
   */
  coast?: { door: boolean; ebb: boolean; alone: boolean; arm: boolean };
}

const PLAYER = 'player';

/** The chapter each place tells. The coast beyond the story tells none: 0. */
const CHAPTER_OF: Partial<Record<AreaId, number>> = {
  mangrove: 1,
  lagoon: 2,
  channel: 3,
  shadow: 4,
  openSea: 5,
};

/** The first line of each place of the coast after the story (doc 13; T229). */
const COAST_FIRST: Partial<Record<AreaId, string>> = {
  tidePools: 'narr.coast.pools',
  cove: 'narr.coast.cove',
  reef: 'narr.coast.reef',
  boulders: 'narr.coast.boulders',
  blueEdge: 'narr.coast.edge',
};

/**
 * Each chapter's lines for being in a zone of its place (doc 13). Said on
 * every frame there, so a line on screen when the shrimp comes in does not
 * take its moment away (T82). The pool's comes with `s3.tide`, which is
 * reaching it.
 */
const ZONE_LINES: Readonly<Record<number, Readonly<Record<string, string>>>> = {
  3: { C: 'narr.c3.narrows', D: 'narr.c3.pool', F: 'narr.c3.bar' },
  5: { D: 'narr.c5.others', deepest: 'narr.c5.deep' },
};

/**
 * The story of a place and its narration (doc 12, "Story steps"; doc 13,
 * "Narration"): it hears the game, marks the steps done, and says each line
 * when its moment comes. Built for the mangrove, chapter 1, in step 8, the
 * lagoon, chapter 2, in release 0.2, and the channel, the shadow and the
 * open sea, chapters 3 to 5, in release 0.3. The lines of any chapter are
 * said in each. In the free life there are no steps: molts come by feeding,
 * and what is still said is what this shrimp's line has not met yet (T163).
 *
 * Each line is true when it is said (D59, T310): one that has to wait for its
 * turn carries a test of its moment, and is left out if the moment has passed.
 */
export class StoryTeller {
  readonly story: Story;
  private readonly stops: (() => void)[] = [];
  private time = 0;
  /** This frame, for the lines that wait: does their moment still last? */
  private now: StoryFrame | null = null;
  private mood: Mood = 'calm';
  private calmFor = 0;
  private senseFor = 0;
  private waryFor = 0;
  /** Seconds since the shrimp was full, or null before. */
  private sinceFull: number | null = null;
  /** Seconds since the first greeting, or null before. */
  private sinceGreet: number | null = null;
  private sinceHard: number | null = null;
  /** The shell is off, and its line waits until its fact has been said (T326). */
  private softDue = false;
  private premoltFor = 0;
  private moltSignalled = false;
  /** The line for waking after being cornered, until it is said. */
  private wokeNow: string | null = null;
  readonly chapter: number;
  /** The free life: no steps, and no way out closed. */
  private readonly free: boolean;
  /** The time of day, from chapter 2. */
  private phase: DayPhase | null = null;
  private shoalNear = 0;
  /** Chapter 2: seconds since the dawn fish went, and since the molt, or null before. */
  private sinceFish: number | null = null;
  private sinceMolt: number | null = null;
  /** Chapter 2: the shrimp has dug in at least once in this life. */
  private everBurrowed: boolean;
  /** The shoal is smaller and has not yet been seen together since. */
  private fewerDue = false;
  /** The pistol shrimp and goby were found: their line comes while the player watches them. */
  private doorDue = false;
  /** Chapter 4: seconds since the net passed, or null before (doc 13, `narr.c4.alone`). */
  private sinceNet: number | null = null;
  /** Someone of the shoal has gone missing in this place: it is not "every one" (T121). */
  private lostHere: boolean;
  /** The player has been at the pond's mesh, with one of them there (doc 13, `narr.c3.many`). */
  private sawOthers = false;

  constructor(
    private readonly bus: EventBus<GameEvents>,
    private readonly narrator: Narrator,
    private readonly life: Life,
    private readonly area: AreaId,
    private readonly favourite: FoodKind,
  ) {
    this.chapter = CHAPTER_OF[area] ?? 0;
    this.free = isFree(life);
    this.story = new Story(this.free ? [] : STORY_STEPS, life.stepsDone, life.stats);
    this.everBurrowed = life.narrated.has('narr.c2.burrowed') || this.story.has('s2.burrow');
    // Coming back from the save, the clocks between steps start again where they matter.
    if (this.chapter === 1) {
      if (this.story.has('s1.fill') && !this.story.has('s1.sense')) {
        this.sinceFull = STORY.senseHint;
      }
      if (this.story.has('s1.greet') && !this.story.has('s1.molt')) this.sinceGreet = 0;
    } else if (this.chapter === 2) {
      if (this.story.has('s2.fish') && !this.story.has('s2.molt')) this.sinceFish = 0;
    } else if (this.chapter === 4) {
      if (this.story.has('s4.net') && !this.story.has('s4.shoal')) this.sinceNet = STORY.aloneAfter;
    }
    this.lostHere = (life.stats[`missing.${area}`] ?? 0) > 0;
    const on = <K extends keyof GameEvents>(type: K, handler: (event: GameEvents[K]) => void) =>
      this.stops.push(bus.on(type, handler));

    on('mood:changed', ({ who, to }) => {
      if (who !== PLAYER) return;
      this.mood = to;
      if (to === 'content' && !hasEaten(life)) return;
      // Hunger sends her looking for food, so only where there is some.
      if (to === 'hungry' && this.now?.foodHere === false) return;
      if (to !== 'calm') this.narrator.say(`narr.mood.${to}`, undefined, () => this.mood === to);
    });
    on('card:unlocked', ({ id }) => this.narrator.fact(id));
    on('food:eaten', ({ who, kind, first, full, cleared }) => {
      if (who !== PLAYER) return;
      this.hear({
        kind: 'eaten',
        food: kind,
        phase: this.phase,
        whole: full || cleared === true,
        shoal: this.shoalNear,
      });
      if (first && kind === this.favourite) this.sayOf('narr.favourite');
    });
    on('greeting', ({ a, b }) => {
      if (a !== PLAYER && b !== PLAYER) return;
      this.hear({ kind: 'greeting' });
    });
    on('bond:changed', ({ with: id, stage, value }) => {
      if (id === 'nacre' && stage === 'familiar') this.sayOf('narr.c1.nacre');
      if (this.chapter === 2 && stage === 'familiar') {
        if (id === 'brise') this.sayOf('narr.c2.brise');
        if (id === 'ecume') this.sayOf('narr.c2.ecume');
      }
      this.hear({ kind: 'bond', value });
    });
    on('threat:stage', ({ kind, stage }) => {
      // In the blue there is nothing to hide under: the way out is said as the chase begins (T321).
      if (this.chapter === 5 && kind === 'fish' && stage === 'chase') {
        this.sayWhile('narr.c5.fish', (now) => now.hunter === 'fish');
      }
      this.hear({ kind: 'threat', threat: kind, stage, area: this.area });
    });
    on('molt:done', ({ who }) => {
      if (who !== PLAYER) return;
      if (this.free) this.moltSignalled = false;
      this.hear({ kind: 'molt', area: this.area });
    });
    on('zone:entered', ({ area: where, zone }) => {
      if (where === this.area) this.hear({ kind: 'zone', area: where, zone });
    });
  }

  /** The first step of the chapter not done, for the narration to prompt. */
  get current(): string | null {
    return this.story.current(this.chapter);
  }

  /** Arriving in the place: its first line. */
  arrive(): void {
    // The shadow has no first line: it begins with the open bed, and then the sound.
    // The open sea's first comes with the blue, past the shelf.
    const first =
      { 1: 'narr.c1.arrive', 2: 'narr.c2.arrive', 3: 'narr.c3.start' }[this.chapter] ??
      COAST_FIRST[this.area];
    if (first) this.narrator.say(first);
    // A bond already made in the place before counts toward this chapter's.
    if (this.chapter === 2) {
      for (const value of Object.values(this.life.bonds)) this.hear({ kind: 'bond', value });
    }
  }

  /** A phase of the day began. At dusk, the shrimp is hidden or burrowed, or not. */
  dayPhase(phase: DayPhase, hidden: boolean): void {
    this.phase = phase;
    if (phase === 'dusk') {
      this.hear({ kind: 'dusk', hidden });
      this.narrator.say('narr.c2.dusk', undefined, () => this.phase === 'dusk');
    }
  }

  /** Chapter 2: the sand has been hinted and never yet dug into. Its prompt shows. */
  get wantsBurrow(): boolean {
    return this.chapter === 2 && this.time >= BURROW.hint && !this.everBurrowed;
  }

  /** "Rest until dusk" was chosen. It counts as burrowing through a day. */
  rested(): void {
    this.hear({ kind: 'rest' });
  }

  /** The plankton lit up in the shrimp's own wake. */
  glowed(): void {
    this.sayOf('narr.c2.glow');
  }

  /** Chapter 2: at dawn the fish comes, until it has come and gone once (doc 12, `s2.fish`). */
  get wantsDawnFish(): boolean {
    if (this.free) return false;
    return this.chapter === 2 && this.phase === 'dawn' && !this.story.has('s2.fish');
  }

  /** Someone of the shoal has gone missing, unseen (D42). */
  lost(): void {
    if (!this.life.narrated.has('narr.fewer')) this.fewerDue = true;
    this.lostHere = true;
  }

  /** Something new came into the journal. Some finds have a line (doc 13). */
  found(id: string): void {
    if (this.chapter === 2 && id === 'creature.pistolAndGoby') this.doorDue = true;
  }

  /** The fish turned to face the shrimp and held still: the warning. */
  fishFaced(): void {
    if (this.chapter === 5) return;
    this.narrator.say('narr.c2.faces', undefined, () => this.now?.hunter === 'fish');
  }

  /** The shoal is found again, and it is being told: the way on, open now, waits for it (T310). */
  get tellsFound(): boolean {
    return this.narrator.tells('narr.c4.all') || this.narrator.tells('narr.c4.some');
  }

  /** Sense has been hinted and not yet used: its prompt shows. */
  get wantsSense(): boolean {
    return (
      this.sinceFull !== null && this.sinceFull >= STORY.senseHint && !this.story.has('s1.sense')
    );
  }

  /**
   * The molt signal is due: a moment after the first greeting, once the bird has
   * gone; in the lagoon after the dawn fish; in the open sea a while after
   * arriving, or on leaving the shelf (T123, T303). In the free life, after enough full
   * meals since the last (T37). True once, on the frame it comes due.
   */
  takeMoltDue(): boolean {
    if (this.moltSignalled) return false;
    if (this.free) {
      if ((this.life.stats.mealsSinceMolt ?? 0) < MOLT.meals) return false;
    } else if (this.chapter === 5) {
      if (this.story.has('s5.molt')) return false;
      if (this.time < STORY.moltAfterArrive && !this.story.has('s5.blue')) return false;
    } else if (this.chapter === 2) {
      if (this.story.has('s2.molt')) return false;
      if (this.sinceFish === null || this.sinceFish < STORY.moltAfterFish) return false;
    } else if (this.chapter === 1) {
      if (this.story.has('s1.molt')) return false;
      if (this.sinceGreet === null || this.sinceGreet < STORY.moltAfterGreet) return false;
    } else {
      return false;
    }
    this.moltSignalled = true;
    return true;
  }

  update(frame: StoryFrame): void {
    const { dt } = frame;
    this.now = frame;
    this.mood = frame.mood;
    const before = this.time;
    this.time += dt;
    // While a hunter is here, only what is happening is told.
    this.narrator.holdFacts(!!frame.hunter, 'danger');
    this.tellHunter(frame);
    if (this.chapter === 2) {
      if (before < BURROW.hint && this.time >= BURROW.hint && !this.everBurrowed) {
        this.narrator.say('narr.c2.sand');
      }
      if (frame.burrowed && !this.everBurrowed) {
        this.everBurrowed = true;
        this.sayWhile('narr.c2.burrowed', (now) => now.burrowed);
      }
    }
    // Soft, with a companion close; or close to a companion who is soft (T104).
    if (this.chapter >= 2 && frame.softNotAlone) this.narrator.say('narr.c2.notAlone');
    if (frame.herSoft) {
      const name = frame.herSoft;
      this.narrator.say('narr.c2.herMolt', { name }, () => this.now?.herSoft === name);
    }
    this.shoalNear = frame.shoalNear ?? 0;
    this.hear({ kind: 'shoal', area: this.area, near: this.shoalNear });
    if (this.sinceNet !== null) {
      this.sinceNet += dt;
      const searching = () => !this.story.has('s4.shoal') && this.shoalNear === 0;
      if (this.sinceNet >= STORY.aloneAfter && searching()) {
        this.narrator.say('narr.c4.alone', undefined, searching);
      }
    }
    // The first time the shoal is together again after a loss, it is fewer.
    if (this.fewerDue && this.shoalNear >= STORY.regrouped && this.narrator.say('narr.fewer')) {
      this.fewerDue = false;
    }
    if (this.doorDue && frame.atTheDoor) this.sayWhile('narr.c2.door', (now) => now.atTheDoor);
    // Still among the others, full grown: the spawning (doc 12, `s5.spawn`).
    if (frame.stillFor && frame.stillFor > 0) {
      const zones = [...(frame.zones ?? [])];
      this.hear({ kind: 'still', area: this.area, zones, seconds: frame.stillFor });
    }
    if (this.chapter === 3 && frame.seaweedNear) this.narrator.say('narr.c3.food');
    // The pond's gate: its water, the others behind the mesh, and leaving them there (T124).
    const pond = frame.pond;
    if (pond) {
      if (pond.water) this.sayWhile('narr.c3.taste', (now) => now.pond?.water);
      if (pond.atMesh) {
        this.sawOthers = true;
        this.sayWhile('narr.c3.many', (now) => now.pond?.atMesh);
      } else if (this.sawOthers && pond.moment === 'after') {
        this.narrator.say('narr.c3.stay');
      }
    }
    if (frame.coast) this.tellCoast(frame.coast);
    // Full grown and over open water, the current has her (T320).
    if (this.chapter === 5 && this.story.has('s5.molt') && frame.zones?.has('B')) {
      this.sayWhile('narr.c5.edge', (now) => now.zones?.has('B') && !now.zones.has('D'));
    }
    const zoneLines = ZONE_LINES[this.chapter];
    for (const zone of frame.zones ?? []) {
      const line = zoneLines?.[zone];
      // Not once the eggs have left her: what it asks is done.
      if (line) {
        this.sayWhile(line, (now) => now.zones?.has(zone) && !this.story.has('s5.spawn'));
      }
    }
    if (this.sinceFish !== null) this.sinceFish += dt;
    if (this.sinceMolt !== null) {
      const before = this.sinceMolt;
      this.sinceMolt += dt;
      if (before < STORY.leanAfterMolt && this.sinceMolt >= STORY.leanAfterMolt) {
        this.narrator.say('narr.c2.lean');
      }
    }
    this.hear({ kind: 'hunger', value: frame.hunger });
    this.senseFor = frame.sensing ? this.senseFor + dt : 0;
    if (frame.sensing) this.hear({ kind: 'sense', seconds: this.senseFor });
    // The trails are on the screen: the line that says what they are.
    if (frame.trails && this.senseFor >= STORY.trails) {
      this.sayWhile('narr.c1.sensed', (now) => now.trails);
    }
    // Remembered, so not while it is still there.
    if (frame.sensedDanger && !frame.visit) {
      this.sayWhile('narr.sensedDanger', (now) => now.sensedDanger);
    }
    if (this.sinceFull !== null) {
      const before = this.sinceFull;
      this.sinceFull += dt;
      if (before < STORY.senseHint && this.sinceFull >= STORY.senseHint) {
        if (!this.story.has('s1.sense')) this.narrator.say('narr.c1.senseHint');
      }
    }
    if (this.sinceGreet !== null && this.story.has('s1.bird')) this.sinceGreet += dt;
    // The fact's silence after its voice is given to the line that waits for it (T186).
    if (this.softDue && this.narrator.tellsFacts) this.narrator.hurry(true);
    else if (this.softDue) {
      this.softDue = false;
      this.narrator.say('narr.c1.soft');
    }
    if (this.sinceHard !== null) {
      const before = this.sinceHard;
      this.sinceHard += dt;
      if (before < STORY.saltAfterHard && this.sinceHard >= STORY.saltAfterHard) {
        // Only the mangrove opens on that taste, and only in the story does she wait for it.
        if (this.chapter === 1 && !this.free) this.narrator.say('narr.c1.salt');
      }
    }

    // The first calm that lasts 10 s.
    this.calmFor = frame.mood === 'calm' ? this.calmFor + dt : 0;
    if (this.calmFor >= STORY.calmFor) {
      this.sayWhile('narr.mood.calm', (now) => now.mood === 'calm');
    }
    this.waryFor = frame.wary ? this.waryFor + dt : 0;
    if (this.waryFor >= STORY.waryLine && !frame.hunter) this.narrator.say('narr.c1.wary');
    if (frame.tucked) this.sayWhile('narr.c1.cover', (now) => now.tucked);
    if (frame.tired) this.narrator.say('narr.tired');
    if (frame.grooming) this.narrator.say('narr.groom');
    if (frame.frozen && frame.hunter) {
      this.sayWhile('narr.frozen', (now) => now.frozen && now.hunter);
    }
    if (frame.veryHungry && frame.foodHere !== false && !frame.hunter) {
      this.narrator.say('narr.veryHungry');
    }
    if (frame.nearestShrimp <= STORY.meet && !frame.hunter) {
      this.sayWhile('narr.c1.meet', (now) => now.nearestShrimp <= 2 * STORY.meet && !now.hunter);
    }
    // Waiting to molt out in the open, the body asks for cover.
    this.premoltFor = frame.premolt ? this.premoltFor + dt : 0;
    if (this.premoltFor >= STORY.notHere && !frame.tucked) {
      this.sayWhile('narr.c1.notHere', (now) => now.premolt && !now.tucked);
    }
    // At a way out that is still closed. Beyond the channel, the life is still being made.
    if (frame.atWayOut && !this.free && !this.tellsFound) {
      const end = CHAPTERS.find((one) => one.chapter === this.chapter)?.end;
      const open = end !== undefined && this.story.has(end);
      this.sayWhile(open ? 'end.continued' : 'narr.c1.closed', (now) => now.atWayOut);
    }
    if (this.wokeNow) {
      this.narrator.say(this.wokeNow);
      this.wokeNow = null;
    }
  }

  /** The hunter that is here: what it is, and what to do (doc 13; T311). */
  private tellHunter(frame: StoryFrame): void {
    if (frame.hunter === 'bird' && !frame.tucked) {
      this.sayWhile('narr.c1.bird', (now) => now.hunter === 'bird' && !now.tucked);
    }
    // The net: a sound first, then the boat, as its shadow comes in, and what it pulls.
    if (frame.hunter === 'net') {
      if (frame.netCue) this.sayWhile('narr.c4.sound', (now) => now.netCue);
      else this.sayWhile('narr.c4.hull', (now) => now.hunter === 'net');
    }
  }

  /** Says a line that is true while `lasts`, a test of the frame its turn comes on. */
  private sayWhile(key: string, lasts: (now: StoryFrame) => unknown): void {
    this.narrator.say(key, undefined, () => this.now !== null && !!lasts(this.now));
  }

  /** Says a line about something that has just happened: soon, or not this time. */
  private sayOf(key: string): void {
    const from = this.time;
    this.narrator.say(key, undefined, () => this.time - from <= STORY.late);
  }

  /** The coast after the story: the way to it, and what its tide does (doc 13; T229). */
  private tellCoast({ door, ebb, alone, arm }: NonNullable<StoryFrame['coast']>): void {
    if (door && this.chapter > 0) this.sayWhile('narr.coast.door', (now) => now.coast?.door);
    if (ebb) this.sayWhile('narr.coast.ebb', (now) => now.coast?.ebb);
    if (alone) this.sayWhile('narr.coast.alone', (now) => now.coast?.alone);
    if (arm) this.sayOf('narr.coast.arm');
    if (this.area === 'tidePools' && this.time >= STORY.coastPassing) {
      this.narrator.say('narr.coast.passing');
    }
  }

  /** The shrimp woke after being cornered: in cover, or in open water, carried on (T321). */
  woke(inCover: boolean): void {
    this.wokeNow = inCover || this.chapter !== 5 ? 'narr.cornered' : 'narr.c5.carried';
  }

  /** Nacre noticed a threat first, and the player felt her alarm (doc 13, `narr.c2.alarm`). */
  nacreAlarm(): void {
    if (this.chapter === 2) this.sayWhile('narr.c2.alarm', (now) => now.hunter);
  }

  /** The turtle's shadow over the player, the first time (doc 13, `narr.c2.turtle`). */
  turtleShadow(): void {
    if (this.chapter === 2) this.sayOf('narr.c2.turtle');
  }

  /** The player's tail flip startled a shrimp that does not know it yet. */
  startledStranger(): void {
    this.sayOf('narr.tooFast');
  }

  /** A phase of the player's molt began. The last one has its own lines (doc 13). */
  moltPhase(phase: string): void {
    // In the free life the last to make her grow may come anywhere, and each is told again.
    const last = this.free ? this.life.molts + 1 === MOLT.grown : this.chapter === 5;
    if (this.free) {
      if (phase === 'signal') this.life.narrated.delete('narr.c1.tight');
      if (phase === 'hardened' && last) this.life.narrated.delete('narr.c5.grown');
    }
    if (phase === 'signal') {
      this.narrator.say(last && !this.free ? 'narr.c5.last' : 'narr.c1.tight');
    }
    // Each line goes with what is seen: the one before it does not hold it up (T326).
    if (phase !== 'signal') this.narrator.hurry();
    if (phase === 'molt') this.narrator.say('narr.c1.molt');
    // The card's fact first, while the empty shell is seen from close.
    if (phase === 'soft') this.softDue = true;
    if (phase === 'hardened') {
      this.softDue = false;
      if (last) {
        this.narrator.say('narr.c5.grown');
        return;
      }
      this.narrator.say('narr.c1.hard');
      // The taste of salt comes a moment later.
      this.sinceHard = 0;
    }
  }

  /** The free life: still among the others at sea, and not full grown yet (T163, T167). */
  notYetGrown(): void {
    this.sayOf('narr.c5.notYet');
  }

  /** A part of the spawning began: the eggs rising, and the one that opens (doc 13). */
  spawnPhase(phase: string): void {
    if (phase === 'rise') this.narrator.say('narr.c5.spawn');
    if (phase === 'hatch') this.narrator.say('narr.c5.one');
  }

  destroy(): void {
    for (const stop of this.stops) stop();
    this.stops.length = 0;
  }

  private hear(event: StoryEvent): void {
    for (const id of this.story.hear(event)) {
      this.bus.emit('step:done', { id });
      this.stepDone(id);
    }
  }

  private stepDone(id: string): void {
    if (id === 's1.fill') {
      this.sayOf('narr.c1.full');
      this.sinceFull = 0;
    } else if (id === 's1.bird') {
      this.sayOf('narr.c1.birdGone');
    } else if (id === 's1.greet') {
      this.sayOf('narr.c1.greet');
      this.sinceGreet = 0;
    } else if (id === 's2.dusk') {
      this.sayOf('narr.c2.graze');
    } else if (id === 's2.bond') {
      this.sayOf('narr.c2.call');
    } else if (id === 's2.fish') {
      this.sayOf('narr.c2.fishGone');
      this.sinceFish = 0;
    } else if (id === 's2.molt') {
      this.sinceMolt = 0;
    } else if (id === 's4.net') {
      this.sayOf('narr.c4.after');
      this.sinceNet = 0;
    } else if (id === 's4.shoal') {
      // "All here" only if they are (T121). The loss is told here, not a second time.
      this.narrator.say(this.lostHere ? 'narr.c4.some' : 'narr.c4.all');
      this.fewerDue = false;
      this.sinceNet = null;
    }
  }
}
