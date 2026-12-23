import type { ActivityName } from '../activity/Activity';
import type { FoodSpot } from '../food/FoodPatch';
import type { CloseTuning } from './close';
import type { Mood } from '../feelings/mood';
import type { MoltStage } from '../molt/Molt';
import type { BondStage, Feelings } from '../feelings/types';
import type { Bounds, Obstacle } from '../movement/collision';
import type { MotionMode } from '../movement/ShrimpMotion';
import { distanceToCover, type CoverSpot } from '../world/cover';
import {
  chooseBehaviour,
  fleeAt,
  scoreBehaviours,
  type Behaviour,
  type NpcTuning,
  type Temperament,
} from './behaviours';
import { shoalMiddle, shoalPull, type ShoalMember, type ShoalTuning } from './shoal';
import { isClear, steer, type Axis, type SteerTuning } from './steer';
import { steerClear } from '../creatures/anemone';
import { isMarked, wayRound } from './keepOff';
import type { Water } from '../world/shore';

/**
 * The mind of another shrimp: every half second it weighs what it could do
 * and picks one thing (doc 10, "Choosing what to do"), then on every step it
 * turns that choice into what a player would press. The body is the same
 * `ShrimpMotion` and `Activity` as the player's. Nothing here knows about
 * the engine.
 */

/** Another shrimp as this one sees it. */
export interface SeenShrimp {
  id: string;
  x: number;
  y: number;
  heading: number;
  mode: MotionMode;
  player: boolean;
  /** For the player: the bond's stage. Between two others: they know each other. */
  stage: BondStage;
  /** Busy with something it should not be greeted in. */
  busy: boolean;
}

/** What the shoal system gathers for one shrimp on one step. */
export interface NpcWorld {
  time: number;
  x: number;
  y: number;
  heading: number;
  mode: MotionMode;
  feelings: Readonly<Feelings>;
  mood: Mood;
  wary: boolean;
  activity: ActivityName;
  tucked: boolean;
  covers: readonly CoverSpot[];
  foods: readonly FoodSpot[];
  /** Every other shrimp in the area, the player among them. */
  others: readonly SeenShrimp[];
  /** A threat's cue is under way (step 7). */
  cue: boolean;
  /** The player called within the follow time, and the bond is Companion or more. */
  called: boolean;
  /** From chapter 2, the shoal. Null in the mangrove. */
  shoal: readonly ShoalMember[] | null;
  lagoonDay: boolean;
  /** Where its own molt is (T104). Through it, the mind follows the molt's script. */
  molting?: MoltStage;
  /** At Close: the patch of its favourite it is leading the player to (T105). */
  leading?: FoodSpot | null;
  /** At Close: where the player keeps still, to rest touching (T105). */
  restBeside?: { x: number; y: number } | null;
  /** Travelling with the tide: where the shoal makes for now, a little ahead of the player (T113). */
  journey?: { x: number; y: number } | null;
  /** An engine is heard far off: no one greets (doc 18, `farEngine`; T135). */
  hushed?: boolean;
  /** Where danger was a short while ago: a calm walk keeps off these places (T206). */
  dangers?: readonly { x: number; y: number }[];
}

/** What the shrimp presses on this step, as a player would. */
export interface NpcIntent {
  axis: Axis;
  dart: boolean;
  hide: boolean;
  interact: boolean;
  greet: boolean;
  /** The shrimp it means to greet, so the activity greets no one else. */
  greetWith: string | null;
  /** What its antennae turn toward. */
  look: { x: number; y: number } | null;
  grooming: boolean;
}

export interface NpcSetup {
  id: string;
  temperament: Temperament;
  bodyLengthPx: number;
  radiusPx: number;
  home: { x: number; y: number };
  obstacles: readonly Obstacle[];
  bounds: Bounds | null;
  /** Where the tide leaves rock bare: what of the place holds water (T220). */
  water?: Water;
  random: () => number;
  /** Seconds before its first choice, so that not every shrimp chooses on the same step. */
  firstChoice: number;
}

export interface MindTuning {
  npc: NpcTuning;
  steer: SteerTuning;
  shoal: ShoalTuning;
  /** BL. Greeting starts this close (doc 10, "Activities"). */
  greetReach: number;
  /** Seconds a dart lasts with its glide, so the next is not asked too soon. */
  dartEvery: number;
  /** What it does at Close (T105). */
  close: CloseTuning;
}

const NOTHING: NpcIntent = {
  axis: { x: 0, y: 0 },
  dart: false,
  hide: false,
  interact: false,
  greet: false,
  greetWith: null,
  look: null,
  grooming: false,
};

export class NpcMind {
  behaviour: Behaviour = 'rest';
  /** Why the current behaviour is under way, for the browser test. */
  private startScore = 0;
  private started = 0;
  private nextChoice: number;
  private ended = false;

  private target: { x: number; y: number } | null = null;
  private food: FoodSpot | null = null;
  private greetWith: string | null = null;
  private until = 0;
  /** Seconds fear has been below the calm level while hiding. */
  private calmFor = 0;
  private darts = 0;
  private lastDart = -Infinity;
  /** Where the last fright came from, and when a neighbour's alarm last arrived. */
  private danger: { x: number; y: number } | null = null;
  private lastAlarm = -Infinity;
  private lastGreet = -Infinity;
  /** A Stranger stepping away from the player, until it reaches this point. */
  private avoid: { x: number; y: number } | null = null;
  /** The walk's rhythm: steps, then a pause. */
  private pulse = 0;
  /** Getting no closer to where it walks. */
  private stuckFor = 0;
  private bestGap = Infinity;
  /** Seconds standing at food without the graze starting. */
  private waiting = 0;
  /** The length of the step under way. */
  private dt = 0;
  /** Its molt was under way on the last step. */
  private wasMolting = false;
  /** No cover close enough: it molts where it stands (T104). */
  moltInOpen = false;
  /** Leading the player, it has reached the food (T105). */
  ledThere = false;
  /** Grazing where it led the player: it stays until it has eaten its fill. */
  private heldGraze = false;
  /** A sidestep asked for, to dart on the next step. */
  private dodge: Axis | null = null;
  /** Stung (doc 18, the sting): seconds of rubbing left, and the anemones it keeps away from. */
  private rubLeft = 0;
  private readonly hurtAt = new Map<string, { x: number; y: number }>();
  private keepAway = 0;
  /** The places its calm walks keep off now. None through a molt. */
  private dangers: readonly { x: number; y: number }[] = [];

  constructor(
    private readonly setup: NpcSetup,
    private readonly tuning: MindTuning,
  ) {
    this.nextChoice = setup.firstChoice;
  }

  get id(): string {
    return this.setup.id;
  }

  get temperament(): Temperament {
    return this.setup.temperament;
  }

  /** The fear at which it flees. */
  get fleeLevel(): number {
    return fleeAt(this.setup.temperament.boldness, this.tuning.npc);
  }

  /** A neighbour's fright has reached it, from (x, y). */
  alarmed(time: number, x: number, y: number): void {
    this.lastAlarm = time;
    this.danger = { x, y };
    this.nextChoice = time;
  }

  /** Something startled it from (x, y): a tail flip close by. */
  startled(time: number, x: number, y: number): void {
    this.danger = { x, y };
    this.nextChoice = time;
  }

  /** Its greeting is done. */
  greeted(time: number): void {
    this.lastGreet = time;
    if (this.behaviour === 'greet') this.ended = true;
  }

  /** The player greeted it, and it greets back: it turns and taps too. */
  greetBack(time: number, playerId: string): void {
    if (this.behaviour === 'flee' || this.behaviour === 'hide' || this.behaviour === 'freeze') {
      return;
    }
    this.begin('greet', time, 1);
    this.greetWith = playerId;
    this.avoid = null;
  }

  /** A fish's charge is coming at it: it darts aside on the next step (T105). */
  sidestep(axis: Axis): void {
    this.dodge = axis;
  }

  /**
   * An anemone stung it (doc 18, "One item apart: the sting"): it flips away at
   * once, rubs the touched antenna for `rub` seconds, and from then on keeps
   * `near` BL from that anemone.
   */
  stung(anemone: { id: string; x: number; y: number }, rub: number, near: number): void {
    const dx = this.at.x - anemone.x;
    const dy = this.at.y - anemone.y;
    const length = Math.hypot(dx, dy) || 1;
    this.dodge = { x: dx / length, y: dy / length };
    this.rubLeft = rub;
    this.keepAway = near;
    this.hurtAt.set(anemone.id, { x: anemone.x, y: anemone.y });
  }

  /** Rubbing an antenna after a sting. For the browser test. */
  get rubbing(): boolean {
    return this.rubLeft > 0;
  }

  /** The player called. It starts to come at its next choice. */
  hearCall(time: number): void {
    this.nextChoice = Math.min(this.nextChoice, time);
  }

  /** Whether it may start a greeting now: once per `every` seconds. */
  canGreet(time: number): boolean {
    return time - this.lastGreet >= this.tuning.npc.greet.every;
  }

  step(dt: number, world: NpcWorld): NpcIntent {
    this.at = { x: world.x, y: world.y };
    const intent = this.decide(dt, world);
    if (this.hurtAt.size === 0) return intent;
    const axis = steerClear(
      [...this.hurtAt.values()],
      world.x,
      world.y,
      intent.axis,
      this.setup.bodyLengthPx,
      this.keepAway,
    );
    return { ...intent, axis };
  }

  /** Where it was on its last step. */
  private at = { x: 0, y: 0 };

  private decide(dt: number, world: NpcWorld): NpcIntent {
    const npc = this.tuning.npc;
    this.dangers = world.dangers ?? [];
    // Through a molt it does nothing else (doc 10, "Molt: scripted").
    if (world.molting && world.molting !== 'none') {
      this.dangers = [];
      this.dt = dt;
      this.pulse += dt;
      this.wasMolting = true;
      this.avoid = null;
      return this.molt(world);
    }
    if (this.wasMolting) {
      this.wasMolting = false;
      this.ended = true;
    }
    if (this.dodge) {
      const axis = this.dodge;
      this.dodge = null;
      this.lastDart = world.time;
      return { ...NOTHING, axis, dart: true };
    }
    // Stung: it stays and rubs the antenna, unless fear sends it off.
    if (this.rubLeft > 0) {
      this.rubLeft = Math.max(0, this.rubLeft - dt);
      if (world.feelings.fear < this.fleeLevel) {
        this.dt = dt;
        this.pulse += dt;
        return { ...NOTHING, grooming: true };
      }
    }
    // Leading the player to its favourite, unless something frightens it.
    if (world.leading && !this.ledThere && world.feelings.fear < npc.hide.fear) {
      this.dt = dt;
      this.pulse += dt;
      return this.lead(world, world.leading);
    }
    if (!world.leading) this.ledThere = false;
    // Fear past its level makes it choose at once, whatever the clock says.
    const fleeing = this.behaviour === 'flee' || this.behaviour === 'hide';
    if (world.feelings.fear >= this.fleeLevel && !fleeing) this.nextChoice = world.time;
    if (world.time >= this.nextChoice || this.ended) {
      this.choose(world);
      this.nextChoice = world.time + npc.decideEvery;
    }
    this.dt = dt;
    this.pulse += dt;
    const intent = this.act(dt, world);
    return this.towardPlayer(world, intent);
  }

  private choose(world: NpcWorld): void {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    const coverGap = this.nearestCover(world)?.gap ?? null;
    const greetable = this.greetTarget(world) !== null;
    const middle = world.shoal ? shoalMiddle(this.id, world.shoal) : null;
    const scores = scoreBehaviours(
      {
        feelings: world.feelings,
        calm: world.mood === 'calm',
        wary: world.wary,
        cue: world.cue,
        sinceAlarm: world.time - this.lastAlarm,
        coverGap: coverGap === null ? null : coverGap / bl,
        food: this.pickFood(world) !== null,
        greetable,
        called: world.called,
        shoalGap: middle ? Math.hypot(middle.x - world.x, middle.y - world.y) / bl : null,
        lagoonDay: world.lagoonDay,
        restBeside: world.restBeside != null,
        journeyGap: world.journey
          ? Math.hypot(world.journey.x - world.x, world.journey.y - world.y) / bl
          : null,
      },
      this.setup.temperament,
      npc,
    );
    // A behaviour under way keeps what it started with until it has ended.
    let current: Behaviour | null = null;
    if (!this.ended && !this.hasEnded(world)) {
      current = this.behaviour;
      const held = this.behaviour === 'flee' || this.behaviour === 'hide' || this.heldGraze;
      const hold = held ? 1 : this.startScore;
      if (!['graze', 'freeze'].includes(this.behaviour) || this.heldGraze) {
        scores[this.behaviour] = Math.max(scores[this.behaviour], hold);
      }
    } else {
      scores[this.behaviour] = this.behaviour === 'wander' ? scores.wander : 0;
    }
    const next = chooseBehaviour(scores, current, npc.keep);
    if (next !== this.behaviour || current === null)
      this.begin(next, world.time, scores[next], world);
  }

  private begin(behaviour: Behaviour, time: number, score: number, world?: NpcWorld): void {
    const npc = this.tuning.npc;
    const random = this.setup.random;
    this.behaviour = behaviour;
    this.startScore = score;
    this.heldGraze = false;
    this.started = time;
    this.ended = false;
    this.target = null;
    this.food = null;
    this.greetWith = null;
    this.stuckFor = 0;
    this.bestGap = Infinity;
    this.pulse = 0;
    this.waiting = 0;
    if (behaviour === 'flee') {
      this.darts = 0;
      this.lastDart = -Infinity;
    }
    if (behaviour === 'hide') this.calmFor = 0;
    if (behaviour === 'groom')
      this.until = time + npc.groom.min + (npc.groom.max - npc.groom.min) * random();
    if (behaviour === 'rest') {
      this.until =
        time +
        npc.rest.min +
        npc.rest.span * (1 - this.setup.temperament.activity) * (0.5 + random());
    }
    if (behaviour === 'follow') this.until = time + npc.follow.seconds;
    if (!world) return;
    if (behaviour === 'wander') this.target = this.wanderPoint(world);
    if (behaviour === 'graze') this.food = this.pickFood(world);
    if (behaviour === 'greet') this.greetWith = this.greetTarget(world)?.id ?? null;
  }

  /** Whether the behaviour under way has reached its end, by doc 10's "Ends when". */
  private hasEnded(world: NpcWorld): boolean {
    const npc = this.tuning.npc;
    const time = world.time;
    switch (this.behaviour) {
      case 'flee': {
        const gap = this.nearestCover(world)?.gap ?? Infinity;
        const reached = gap <= npc.hide.reach * this.setup.bodyLengthPx;
        const spent = this.darts >= npc.flee.darts && time - this.lastDart > npc.flee.swim;
        return reached || spent;
      }
      case 'hide':
        return (
          this.calmFor >=
          npc.hide.holdScale * (npc.hide.holdFactor - this.setup.temperament.boldness)
        );
      case 'freeze':
        return !world.cue && time - this.lastAlarm >= npc.freeze.afterAlarm;
      case 'graze':
        return (
          !this.food ||
          this.food.amount <= 0 ||
          world.feelings.hunger < npc.graze.stop ||
          // Danger came to the patch before it did.
          (world.activity !== 'grazing' && this.marked(this.food))
        );
      case 'greet':
        return (
          this.greetWith === null ||
          !world.others.some((other) => other.id === this.greetWith) ||
          (time - this.started > npc.greet.giveUp && world.activity !== 'greeting')
        );
      case 'follow':
        return !world.called && time >= this.until;
      case 'travel':
        return (
          !world.journey ||
          Math.hypot(world.journey.x - world.x, world.journey.y - world.y) <=
            npc.travel.arrive * 0.5 * this.setup.bodyLengthPx
        );
      case 'groom':
      case 'rest':
        return time >= this.until;
      case 'wander':
        return this.target === null || time - this.started > npc.wander.giveUp;
    }
  }

  private act(dt: number, world: NpcWorld): NpcIntent {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    const here = { x: world.x, y: world.y };
    switch (this.behaviour) {
      case 'flee':
        return this.flee(world);
      case 'hide': {
        if (world.feelings.fear < npc.hide.calm) this.calmFor += dt;
        else this.calmFor = 0;
        const cover = this.nearestCover(world);
        if (!cover) return NOTHING;
        if (cover.gap <= npc.hide.reach * bl * 0.9 || world.activity === 'hiding') {
          return { ...NOTHING, hide: true };
        }
        return { ...NOTHING, axis: this.walkTo(here, cover.cover, 1, false) };
      }
      case 'freeze':
        return { ...NOTHING, look: this.danger };
      case 'graze': {
        const food = this.food;
        if (!food) return NOTHING;
        if (world.activity === 'grazing') return { ...NOTHING, interact: true, look: food };
        const gap = Math.hypot(food.x - world.x, food.y - world.y) - food.r;
        // Close enough for the mouth to reach: stand still and press.
        if (gap <= 0.85 * bl) {
          this.waiting += dt;
          if (this.waiting > 3) this.ended = true;
          return { ...NOTHING, interact: true, look: food };
        }
        return {
          ...NOTHING,
          axis: this.walkTo(here, food, npc.walk.strength, true, world),
          look: food,
        };
      }
      case 'greet': {
        const other = world.others.find((one) => one.id === this.greetWith);
        if (!other) return NOTHING;
        const distance = Math.hypot(other.x - world.x, other.y - world.y);
        if (world.activity === 'greeting' || distance <= npc.greet.touch * bl) {
          return { ...NOTHING, greet: true, greetWith: other.id, look: other };
        }
        return {
          ...NOTHING,
          axis: this.walkTo(here, other, npc.walk.strength, true, world),
          look: other,
        };
      }
      case 'follow': {
        const player = world.others.find((one) => one.player);
        if (world.called && player) {
          const distance = Math.hypot(player.x - world.x, player.y - world.y);
          if (distance <= npc.follow.far * bl) {
            return { ...NOTHING, look: player };
          }
          return { ...NOTHING, axis: this.walkTo(here, player, 1, false, world), look: player };
        }
        const middle = world.shoal ? shoalMiddle(this.id, world.shoal) : null;
        if (!middle) return NOTHING;
        return { ...NOTHING, axis: this.walkTo(here, middle, npc.walk.strength, true, world) };
      }
      case 'travel': {
        // It swims for where the shoal makes for; the water does the rest.
        const goal = world.journey;
        if (!goal) return NOTHING;
        return {
          ...NOTHING,
          axis: this.walkTo(here, goal, 1, false, world),
          look: this.social(world),
        };
      }
      case 'groom':
        return { ...NOTHING, grooming: true };
      case 'rest': {
        // At Close, beside a player keeping still: it comes to touch, then rests there.
        const beside = world.restBeside;
        if (beside) {
          const touch = this.tuning.close.rest.touch * bl;
          const gap = Math.hypot(beside.x - world.x, beside.y - world.y);
          if (gap <= touch * 1.2) return { ...NOTHING, look: beside };
          const spot = {
            x: beside.x + ((world.x - beside.x) / gap) * touch,
            y: beside.y + ((world.y - beside.y) / gap) * touch,
          };
          return {
            ...NOTHING,
            axis: this.walkTo(here, spot, npc.walk.strength, true),
            look: beside,
          };
        }
        // By day in the lagoon it digs into the sand, or tucks into cover close by.
        return { ...NOTHING, hide: world.lagoonDay, look: this.social(world) };
      }
      case 'wander': {
        if (!this.target) return NOTHING;
        const axis = this.walkTo(here, this.target, npc.walk.strength, true, world);
        if (axis.x === 0 && axis.y === 0 && this.arrived(here, this.target)) this.ended = true;
        return { ...NOTHING, axis, look: this.social(world) };
      }
    }
  }

  /**
   * Leading the player to a patch of its favourite: it walks there, and
   * waits, turned toward the player, whenever the player falls behind. At
   * the patch it grazes, and the lead is done.
   */
  private lead(world: NpcWorld, food: FoodSpot): NpcIntent {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    const here = { x: world.x, y: world.y };
    const gap = Math.hypot(food.x - world.x, food.y - world.y) - food.r;
    if (gap <= 0.85 * bl) {
      this.ledThere = true;
      this.begin('graze', world.time, 1);
      this.food = food;
      this.heldGraze = true;
      return { ...NOTHING, interact: true, look: food };
    }
    const player = world.others.find((one) => one.player);
    if (player) {
      const behind = Math.hypot(player.x - world.x, player.y - world.y);
      if (behind > this.tuning.close.lead.wait * bl) return { ...NOTHING, look: player };
    }
    return { ...NOTHING, axis: this.walkTo(here, food, npc.walk.strength, true), look: food };
  }

  /**
   * The molt's script: waiting, it walks to the nearest cover within reach
   * and tucks in, or stays where it is if there is none. From then on it
   * keeps still, tucked if it is, until the shell is hard.
   */
  private molt(world: NpcWorld): NpcIntent {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    if (world.activity === 'hiding') return { ...NOTHING, hide: true };
    if (world.molting !== 'signal') return NOTHING;
    const cover = this.nearestCover(world);
    this.moltInOpen = !cover || cover.gap > npc.molt.cover * bl;
    if (!cover || this.moltInOpen) return NOTHING;
    if (cover.gap <= npc.hide.reach * bl * 0.9) return { ...NOTHING, hide: true };
    const here = { x: world.x, y: world.y };
    return { ...NOTHING, axis: this.walkTo(here, cover.cover, npc.walk.strength, true, world) };
  }

  /** Tail flips toward cover and away from the fright, up to three, then a swim. */
  private flee(world: NpcWorld): NpcIntent {
    const npc = this.tuning.npc;
    const here = { x: world.x, y: world.y };
    const cover = this.nearestCover(world, this.danger);
    let goal: { x: number; y: number };
    if (cover) goal = cover.cover;
    else if (this.danger) {
      const dx = world.x - this.danger.x;
      const dy = world.y - this.danger.y;
      const length = Math.hypot(dx, dy) || 1;
      const away = 6 * this.setup.bodyLengthPx;
      goal = { x: world.x + (dx / length) * away, y: world.y + (dy / length) * away };
    } else return { ...NOTHING, hide: true };
    const axis = this.walkTo(here, goal, 1, false);
    const dart =
      this.darts < npc.flee.darts &&
      world.time - this.lastDart >= this.tuning.dartEvery &&
      (axis.x !== 0 || axis.y !== 0);
    if (dart) {
      this.darts++;
      this.lastDart = world.time;
    }
    return { ...NOTHING, axis, dart, hide: true };
  }

  /**
   * Toward the player, by the bond's stage (doc 10, "Toward the player"). A
   * Stranger keeps its distance and backs off when rushed. Fleeing, hiding and
   * freezing come first.
   */
  private towardPlayer(world: NpcWorld, intent: NpcIntent): NpcIntent {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    if (['flee', 'hide', 'freeze'].includes(this.behaviour)) {
      this.avoid = null;
      return intent;
    }
    const player = world.others.find((one) => one.player);
    if (!player || player.stage !== 'stranger' || this.greetWith === player.id) {
      this.avoid = null;
      return intent;
    }
    const dx = world.x - player.x;
    const dy = world.y - player.y;
    const distance = Math.hypot(dx, dy) || 1;
    const rushed =
      distance < npc.stranger.rushed * bl && player.mode !== 'walk' && player.mode !== 'rest';
    if (!this.avoid && (rushed || distance < npc.stranger.keep * bl)) {
      const away = (rushed ? npc.stranger.backOff : npc.stranger.rushed) * bl;
      this.avoid = this.freePoint(
        world.x + (dx / distance) * (away - distance),
        world.y + (dy / distance) * (away - distance),
        world,
      );
    }
    if (!this.avoid) return intent;
    const here = { x: world.x, y: world.y };
    const axis = this.walkTo(here, this.avoid, rushed ? 1 : npc.walk.strength, false);
    if ((axis.x === 0 && axis.y === 0) || this.stuckFor > npc.stuck) {
      this.avoid = null;
      this.stuckFor = 0;
      return intent;
    }
    return { ...NOTHING, axis, look: player };
  }

  /** The shrimp nearest to it, for a social shrimp's antennae. */
  private social(world: NpcWorld): { x: number; y: number } | null {
    if (world.mood !== 'social') return null;
    let best: SeenShrimp | null = null;
    let bestDistance = Infinity;
    for (const other of world.others) {
      const distance = Math.hypot(other.x - world.x, other.y - world.y);
      if (distance < bestDistance) {
        best = other;
        bestDistance = distance;
      }
    }
    return best;
  }

  /**
   * Walks toward a point. A calm walk goes in runs of steps with pauses
   * between, longer for a less active shrimp; an afraid one moves in short
   * bursts (doc 10, "Movement"). Returns no direction once there.
   */
  private walkTo(
    from: { x: number; y: number },
    to: { x: number; y: number },
    strength: number,
    paced: boolean,
    world?: NpcWorld,
  ): Axis {
    const bl = this.setup.bodyLengthPx;
    // Where the tide has left rock between, the way goes round by the gullies (T220).
    const { water, radiusPx } = this.setup;
    if (water) {
      const by = water.toward(from, to, radiusPx);
      if (!by) return { x: 0, y: 0 };
      to = by;
    }
    const gap = Math.hypot(to.x - from.x, to.y - from.y);
    if (gap < this.bestGap - 0.02 * bl) {
      this.bestGap = gap;
      this.stuckFor = 0;
    } else if (!paced || this.pulseOn(world)) {
      this.stuckFor += this.dt;
    }
    if (paced && !this.pulseOn(world)) return { x: 0, y: 0 };
    // A calm walk goes round where danger was. A flight, a call or the tide does not wait for that.
    const { keep } = this.tuning.npc.danger;
    const dangers = paced ? this.dangers : [];
    const round = wayRound(from, to, dangers, keep * bl, this.setup.radiusPx);
    if (!round) return { x: 0, y: 0 };
    const outside = (axis: Axis): Axis => steerClear(dangers, from.x, from.y, axis, bl, keep);
    const axis = steer(
      from,
      to,
      bl,
      this.setup.radiusPx,
      round.length > 0 ? [...this.setup.obstacles, ...round] : this.setup.obstacles,
      this.setup.bounds,
      this.tuning.steer,
      strength,
    );
    const pulled = ['wander', 'follow', 'travel'].includes(this.behaviour);
    if (!world?.shoal || !pulled) return outside(axis);
    if (axis.x === 0 && axis.y === 0) return axis;
    const self = world.shoal.find((member) => member.id === this.id) ?? {
      id: this.id,
      x: from.x,
      y: from.y,
      heading: world.heading,
    };
    const pull = shoalPull(self, world.shoal, bl, this.tuning.shoal);
    const { x, y } = outside({ x: axis.x + pull.x, y: axis.y + pull.y });
    const length = Math.hypot(x, y);
    return length > strength
      ? { x: (x / length) * strength, y: (y / length) * strength }
      : { x, y };
  }

  private pulseOn(world?: NpcWorld): boolean {
    const npc = this.tuning.npc;
    const afraid = world?.mood === 'afraid';
    const hungry = world?.mood === 'hungry' && this.behaviour === 'graze';
    if (hungry) return true;
    const on = afraid ? npc.afraidWalk.on : npc.walk.on;
    const idle = 1 - this.setup.temperament.activity;
    const off = afraid ? npc.afraidWalk.off : npc.walk.off + npc.walk.offIdle * idle;
    return this.pulse % (on + off) < on;
  }

  private arrived(from: { x: number; y: number }, to: { x: number; y: number }): boolean {
    const reach = this.tuning.steer.arrive * this.setup.bodyLengthPx;
    return (
      Math.hypot(to.x - from.x, to.y - from.y) <= reach || this.stuckFor > this.tuning.npc.stuck
    );
  }

  /** The nearest cover, and the gap to its edge. Away from a danger if one is given. */
  private nearestCover(
    world: NpcWorld,
    danger: { x: number; y: number } | null = null,
  ): { cover: CoverSpot; gap: number } | null {
    let best: { cover: CoverSpot; gap: number } | null = null;
    let bestCost = Infinity;
    for (const cover of world.covers) {
      const gap = distanceToCover(world.x, world.y, cover);
      let cost = gap;
      if (danger) {
        // Cover that lies past the danger costs twice as much.
        const toCover = Math.atan2(cover.y - world.y, cover.x - world.x);
        const toDanger = Math.atan2(danger.y - world.y, danger.x - world.x);
        if (Math.cos(toCover - toDanger) > 0.5) cost *= 2;
      }
      if (cost < bestCost) {
        best = { cover, gap };
        bestCost = cost;
      }
    }
    return best;
  }

  /** Whether a point lies where danger was. */
  private marked(point: { x: number; y: number }): boolean {
    const reach = this.tuning.npc.danger.keep * this.setup.bodyLengthPx;
    return isMarked(point, this.dangers, reach);
  }

  /** The nearest patch with food within its range, away from where danger was. */
  private pickFood(world: NpcWorld): FoodSpot | null {
    const range = this.tuning.npc.graze.range * this.setup.bodyLengthPx;
    let best: FoodSpot | null = null;
    let bestDistance = range;
    for (const food of world.foods) {
      if (food.amount <= 0 || this.marked(food)) continue;
      const distance = Math.hypot(food.x - world.x, food.y - world.y);
      if (distance < bestDistance) {
        best = food;
        bestDistance = distance;
      }
    }
    return best;
  }

  /**
   * Someone to greet: the nearest other shrimp within its greeting distance
   * that is not busy. The player only once it is no longer a Stranger.
   */
  private greetTarget(world: NpcWorld): SeenShrimp | null {
    const npc = this.tuning.npc;
    if (world.hushed === true || !this.canGreet(world.time)) return null;
    const reach =
      (npc.greet.base + npc.greet.perSociability * this.setup.temperament.sociability) *
      this.setup.bodyLengthPx;
    let best: SeenShrimp | null = null;
    let bestDistance = reach;
    for (const other of world.others) {
      if (other.busy || (other.player && other.stage === 'stranger')) continue;
      if (this.marked(other)) continue;
      const distance = Math.hypot(other.x - world.x, other.y - world.y);
      if (distance < bestDistance) {
        best = other;
        bestDistance = distance;
      }
    }
    return best;
  }

  /** A point within reach to wander to: near home, or near cover when wary. */
  private wanderPoint(world: NpcWorld): { x: number; y: number } | null {
    const npc = this.tuning.npc;
    const bl = this.setup.bodyLengthPx;
    const random = this.setup.random;
    let centre = this.setup.home;
    let span = npc.wander.home * bl;
    if (world.wary) {
      const cover = this.nearestCover(world);
      if (cover) {
        centre = cover.cover;
        span = cover.cover.r + npc.wander.waryCover * bl;
      }
    } else if (world.journey) {
      // On the journey, home is where the shoal makes for.
      centre = world.journey;
    } else if (world.shoal) {
      centre = shoalMiddle(this.id, world.shoal) ?? centre;
    }
    for (let attempt = 0; attempt < 8; attempt++) {
      const angle = random() * Math.PI * 2;
      const distance = (0.3 + 0.7 * random()) * npc.wander.reach * bl;
      let x = world.x + Math.cos(angle) * distance;
      let y = world.y + Math.sin(angle) * distance;
      const fromCentre = Math.hypot(x - centre.x, y - centre.y);
      if (fromCentre > span) {
        x = centre.x + ((x - centre.x) / fromCentre) * span * random();
        y = centre.y + ((y - centre.y) / fromCentre) * span * random();
      }
      if (!this.marked({ x, y }) && this.clearAt(x, y)) {
        return { x, y };
      }
    }
    return null;
  }

  /** Whether it could stand here: not inside anything, and with water round it. */
  private clearAt(x: number, y: number): boolean {
    const { radiusPx, obstacles, bounds, water } = this.setup;
    return isClear(x, y, radiusPx, obstacles, bounds) && (water?.holds(x, y, radiusPx) ?? true);
  }

  /** A point near the one asked for that is not inside anything. */
  private freePoint(x: number, y: number, world: NpcWorld): { x: number; y: number } {
    if (this.clearAt(x, y)) return { x, y };
    for (let turn = 1; turn <= 6; turn++) {
      for (const side of [1, -1]) {
        const angle = Math.atan2(y - world.y, x - world.x) + side * turn * 0.4;
        const distance = Math.hypot(x - world.x, y - world.y);
        const px = world.x + Math.cos(angle) * distance;
        const py = world.y + Math.sin(angle) * distance;
        if (this.clearAt(px, py)) return { x: px, y: py };
      }
    }
    return { x, y };
  }
}
