/**
 * The hunting fish of the lagoon and the channel, seen from above: a long
 * spindle in mid-water with its shadow on the bed. How it comes in, circles,
 * follows the shrimp for as long as it sees it, holds still, charges,
 * overshoots, looks about where it lost it, and leaves, and whether a charge
 * lands. The stages it goes through are the director's.
 * See docs/10-feelings-and-states.md, "The hunting fish".
 * Nothing here knows about the engine.
 */

import { angleDiff, rotateToward } from '../movement/angles';
import type { Bounds, Point } from '../movement/collision';
import { isUnder, type CoverSpot } from '../world/cover';

export interface FishTuning {
  /** BL from tail tip to snout. */
  length: number;
  /** On patrol: BL per second, BL out from the middle it circles, and its speed when left behind. */
  patrol: { speed: number; radius: number; behind: number };
  /** BL from the shrimp that the middle of its circle keeps within, so that it is seen. */
  near: number;
  /** Coming in during the cue: BL beyond its circle it starts, and BL per second. */
  arrive: { from: number; speed: number };
  /** Radians a second it turns on patrol. */
  turn: number;
  /** How fast it notices the shrimp, as the director's own numbers. */
  notice: NoticeTuning;
  /**
   * The chase: BL per second and radians a second as it swims after the
   * shrimp, seconds it follows before each charge at the least, and the BL
   * over which it slows down so as to stay behind and not on top of it.
   */
  follow: { speed: number; turn: number; before: number; slowing: number };
  /**
   * BL within which it sees the shrimp in a chase: one that moves, one that
   * keeps still, and one that moves while it is looking about.
   */
  see: { moving: number; still: number; again: number };
  /** Seconds after a tail flip begins for which it goes on toward where the shrimp was. */
  flipLag: number;
  /** Out of its sight, it goes at this speed to where it saw the shrimp last, is there within `at` BL, and circles it `radius` BL out. */
  search: { at: number; radius: number; speed: number };
  /** It holds still for a charge from this close (BL), once it points at the shrimp within `aim` radians. */
  strike: { from: number; aim: number };
  /** BL it keeps from the shrimp before it holds still: it needs room to charge. */
  room: number;
  /** BL nearer than that at which it is too close, and swims off until it has its room again. */
  roomMargin: number;
  /** Seconds held dead straight before a charge: the warning. The first one in a place is longer. */
  pause: number;
  firstPause: number;
  /** BL beside the shrimp that this first charge passes: it shows what a charge is. */
  firstWide: number;
  /** The charge: BL per second, and BL at most. */
  charge: { speed: number; reach: number };
  /** BL from the line within which the head's passing lands. */
  hit: number;
  /** Seconds of the wide slow turn after a charge, and BL per second at its end. */
  recover: number;
  recoverSpeed: number;
  /** Charges in one chase. */
  charges: number;
  /** It gives up once it has not seen the shrimp for this long, or after a chase of this many seconds. */
  giveUp: { unseen: number; seconds: number };
  /** BL. Movement this close raises notice. Beyond half of it, gains are halved. */
  range: number;
  /** BL. A shrimp this close sees the fish: the predator is in sight. */
  sight: number;
  /** BL. Its shadow coming this close in the cue is felt. So is a charge that misses. */
  shadowReach: number;
  missReach: number;
  /** A charge that passes within `near` BL during a tail flip or `after` seconds after one is sidestepped. */
  sidestep: { near: number; after: number };
  /** Leaving: BL per second, and radians a second it bends away. */
  leave: { speed: number; bend: number };
}

/** Notice, per second, and at once for a tail flip. `far` scales gains beyond half the range; `first` those of a first visit. */
export interface NoticeTuning {
  hidden: number;
  still: number;
  walk: number;
  swim: number;
  flip: number;
  far: number;
  first: number;
}

export type FishPhase =
  'arrive' | 'circle' | 'follow' | 'pause' | 'charge' | 'recover' | 'search' | 'leave';

/** What the fish needs to know about the shrimp it hunts. */
export interface FishPrey {
  x: number;
  y: number;
  /** Tucked in, dug in, or under a cover's spread: the fish cannot see it or reach it there. */
  safe: boolean;
  /** It walks, swims or flips. Keeping still, it is seen from close by only. */
  moving: boolean;
  /** Seconds since its last tail flip began. */
  sinceFlip: number;
}

export type FishEvent =
  | { type: 'charge'; x: number; y: number; heading: number }
  | { type: 'passed'; x: number; y: number; hit: boolean; near: boolean; sidestep: boolean }
  | { type: 'recovered' };

interface Line {
  from: Point;
  dx: number;
  dy: number;
  travelled: number;
  passed: boolean;
}

export class HuntingFish {
  x: number;
  y: number;
  heading: number;
  phase: FishPhase = 'arrive';
  /** Charges made in this chase. */
  charges = 0;
  /** BL per second it swims now. */
  speed: number;
  /** How hard the tail beats, 0 on patrol to 1 in the pause before a charge. */
  urgency = 0;
  /** Seconds into the current phase. */
  phaseTime = 0;
  private centre: Point;
  /** +1 circles one way, -1 the other. */
  private readonly way: number;
  private line: Line | null = null;
  /** The way it turns after a charge. */
  private recoverWay = 1;
  private leaveWay = 1;
  /** Too close to charge: swimming away until it has room and a little more. */
  private makingRoom = false;
  /** In a chase, where it last saw the shrimp, and the seconds since. */
  private last: Point = { x: 0, y: 0 };
  unseenFor = 0;
  /** The next charge is the first in this place: a longer warning, and it goes wide. */
  private first = false;

  constructor(
    private readonly tuning: FishTuning,
    private readonly bl: number,
    centre: Point,
    /** The way it comes from, as an angle seen from the middle it will circle. */
    from: number,
    way: 1 | -1,
  ) {
    this.centre = { ...centre };
    this.way = way;
    const out = (tuning.patrol.radius + tuning.arrive.from) * bl;
    this.x = centre.x + Math.cos(from) * out;
    this.y = centre.y + Math.sin(from) * out;
    this.heading = from + Math.PI;
    this.speed = tuning.arrive.speed;
  }

  /** The tip of its snout. */
  get head(): Point {
    const half = (this.tuning.length / 2) * this.bl;
    return { x: this.x + Math.cos(this.heading) * half, y: this.y + Math.sin(this.heading) * half };
  }

  /**
   * The water takes it along by (dx, dy), and with it the place it circles,
   * the one where it last saw the shrimp, and the line of its charge (T321).
   */
  carry(dx: number, dy: number): void {
    this.x += dx;
    this.y += dy;
    for (const point of [this.centre, this.last, this.line?.from]) {
      if (!point) continue;
      point.x += dx;
      point.y += dy;
    }
  }

  /** In the cue: swims in toward its circle round `centre`. */
  arrive(dt: number, centre: Point): void {
    this.patrol(dt, centre, this.tuning.arrive.speed);
  }

  /** In presence: circles round `centre`, which moves with the shoal. */
  circle(dt: number, centre: Point): void {
    if (this.phase === 'arrive') this.enter('circle');
    // A shrimp that swims off takes the middle with it: it keeps up.
    const { patrol } = this.tuning;
    const out = Math.hypot(centre.x - this.x, centre.y - this.y) / this.bl;
    this.patrol(dt, centre, out > patrol.radius + 1 ? patrol.behind : patrol.speed);
  }

  /** The chase begins: it has seen the shrimp at `at`. `first`: it has not charged in this place before. */
  hunt(at: Point, first = false): void {
    this.makingRoom = false;
    this.last = { x: at.x, y: at.y };
    this.unseenFor = 0;
    this.first = first;
    this.enter('follow');
  }

  /**
   * One step of the chase: it follows the shrimp while it sees it, holds
   * still, charges, recovers, and follows again. Out of its sight, it goes to
   * where it last saw the shrimp and looks about. A charge cannot go into
   * cover or out of the place.
   */
  chase(dt: number, prey: FishPrey, covers: readonly CoverSpot[], bounds: Bounds): FishEvent[] {
    const t = this.tuning;
    const events: FishEvent[] = [];
    this.phaseTime += dt;
    const seen = this.look(dt, prey);
    const toLast = Math.atan2(this.last.y - this.y, this.last.x - this.x);
    const gap = Math.hypot(this.last.x - this.x, this.last.y - this.y) / this.bl;
    switch (this.phase) {
      case 'arrive':
      case 'circle':
      case 'leave':
        this.enter('follow');
        break;
      case 'follow': {
        // Lost: it goes on to where it last saw the shrimp, then looks about.
        if (!seen && gap <= t.search.at) {
          this.enter('search');
          break;
        }
        // Too close to charge: it swims away first, to have room.
        if (seen && gap < t.room - t.roomMargin) this.makingRoom = true;
        else if (!seen || gap >= t.room) this.makingRoom = false;
        const way = this.makingRoom ? toLast + Math.PI : toLast;
        this.heading = rotateToward(this.heading, way, t.follow.turn * dt);
        this.speed = approach(this.speed, this.followSpeed(seen, gap), dt, 0.3);
        this.urgency = approach(this.urgency, seen ? FOLLOWING : LOOKING, dt, 0.4);
        this.glide(dt, bounds);
        if (
          seen &&
          !this.makingRoom &&
          this.phaseTime >= t.follow.before &&
          gap <= t.strike.from &&
          Math.abs(angleDiff(toLast, this.heading)) <= t.strike.aim
        ) {
          // Its line is set now, through where the shrimp is.
          this.heading = toLast;
          this.enter('pause');
        }
        break;
      }
      case 'search':
        if (seen) {
          this.enter('follow');
          break;
        }
        this.circleRound(this.last, t.search.radius, t.follow.turn, dt);
        this.speed = approach(this.speed, t.search.speed, dt, 0.4);
        this.urgency = approach(this.urgency, LOOKING, dt, 0.4);
        this.glide(dt, bounds);
        break;
      case 'pause':
        // Dead straight, and nearly still. This is the warning.
        this.speed = approach(this.speed, 0, dt, 0.2);
        this.urgency = 1;
        this.glide(dt);
        if (this.phaseTime >= (this.first ? t.firstPause : t.pause)) {
          // Straight along the line it has held: whoever has left it by now is missed.
          const wide = this.first ? Math.atan2(t.firstWide, gap) * this.way : 0;
          this.first = false;
          this.heading += wide;
          const dx = Math.cos(this.heading);
          const dy = Math.sin(this.heading);
          this.line = { from: { x: this.x, y: this.y }, dx, dy, travelled: 0, passed: false };
          this.charges += 1;
          this.speed = t.charge.speed;
          this.enter('charge');
          events.push({ type: 'charge', x: this.x, y: this.y, heading: this.heading });
        }
        break;
      case 'charge':
        this.stepCharge(dt, prey, covers, bounds, events);
        break;
      case 'recover': {
        // Overshoots, and turns back in a wide slow arc.
        this.heading += (this.recoverWay * Math.PI * dt) / t.recover;
        this.speed = approach(this.speed, t.recoverSpeed, dt, 0.15);
        this.urgency = Math.max(0, this.urgency - dt / t.recover);
        this.glide(dt, bounds);
        if (this.phaseTime >= t.recover) {
          this.enter('follow');
          events.push({ type: 'recovered' });
        }
        break;
      }
    }
    return events;
  }

  /** It gives up: it swims on, bending away from the shrimp, and out of the view. */
  goAway(from: Point): void {
    const away = Math.atan2(this.y - from.y, this.x - from.x);
    this.leaveWay = angleDiff(away, this.heading) >= 0 ? 1 : -1;
    this.line = null;
    this.enter('leave');
  }

  /** One step of leaving. */
  leave(dt: number): void {
    this.phaseTime += dt;
    const t = this.tuning;
    this.heading += this.leaveWay * t.leave.bend * dt;
    this.speed = approach(this.speed, t.leave.speed, dt, 0.6);
    this.urgency = Math.max(0, this.urgency - dt);
    this.glide(dt);
  }

  /**
   * Whether it sees the shrimp now. Not in cover or dug in, not out of its
   * sight, and not for a moment after a tail flip, which is too quick for it.
   * A shrimp that keeps still is seen from close by only.
   */
  private look(dt: number, prey: FishPrey): boolean {
    const { see, flipLag } = this.tuning;
    const gap = Math.hypot(prey.x - this.x, prey.y - this.y) / this.bl;
    const moving = this.phase === 'search' ? see.again : see.moving;
    const seen =
      !prey.safe && prey.sinceFlip >= flipLag && gap <= (prey.moving ? moving : see.still);
    if (seen) {
      this.last = { x: prey.x, y: prey.y };
      this.unseenFor = 0;
    } else {
      this.unseenFor += dt;
    }
    return seen;
  }

  /** BL per second as it follows: all it can while the shrimp is far, and no faster than she is once behind her. */
  private followSpeed(seen: boolean, gap: number): number {
    const { follow, search, room, roomMargin } = this.tuning;
    if (!seen) return search.speed;
    if (this.makingRoom) return follow.speed;
    const share = (gap - room + roomMargin / 2) / follow.slowing;
    return follow.speed * Math.min(1, Math.max(0, share));
  }

  private stepCharge(
    dt: number,
    prey: FishPrey,
    covers: readonly CoverSpot[],
    bounds: Bounds,
    events: FishEvent[],
  ): void {
    const line = this.line;
    if (!line) {
      this.enter('recover');
      return;
    }
    const t = this.tuning;
    const bl = this.bl;
    const reach = t.charge.reach * bl;
    const step = Math.min(t.charge.speed * bl * dt, reach - line.travelled);
    // The head ahead, after this step: it may not go into cover or out of the place.
    const half = (t.length / 2) * bl;
    const next = line.travelled + step;
    const headX = line.from.x + line.dx * (next + half);
    const headY = line.from.y + line.dy * (next + half);
    const blocked =
      headX < bounds.x ||
      headY < bounds.y ||
      headX > bounds.x + bounds.w ||
      headY > bounds.y + bounds.h ||
      covers.some((cover) => isUnder(headX, headY, cover));
    if (!blocked) {
      line.travelled = next;
      this.x = line.from.x + line.dx * next;
      this.y = line.from.y + line.dy * next;
    }
    // The head comes level with the shrimp, or the charge ends short of it.
    const ended = blocked || line.travelled >= reach - 1e-6;
    const along = (prey.x - line.from.x) * line.dx + (prey.y - line.from.y) * line.dy;
    const reached = line.travelled + half >= along;
    if (!line.passed && (reached || ended)) {
      line.passed = true;
      // It lands only on a shrimp close to the line as the head passes, and out of cover.
      const across = Math.abs((prey.x - line.from.x) * -line.dy + (prey.y - line.from.y) * line.dx);
      const close = reached ? across : Math.hypot(this.head.x - prey.x, this.head.y - prey.y);
      const hit = reached && !prey.safe && across <= t.hit * bl;
      const near = !hit && close <= t.sidestep.near * bl;
      const sidestep = near && prey.sinceFlip <= t.sidestep.after;
      const head = this.head;
      events.push({ type: 'passed', x: head.x, y: head.y, hit, near, sidestep });
      // Which side the shrimp is on: it turns back that way.
      const side = (prey.x - this.x) * -line.dy + (prey.y - this.y) * line.dx;
      this.recoverWay = side >= 0 ? 1 : -1;
    }
    if (ended) {
      this.line = null;
      this.enter('recover');
    }
  }

  /** Swims round its circle. */
  private patrol(dt: number, centre: Point, speed: number): void {
    // The middle moves with the shoal, gently.
    const ease = 1 - Math.exp(-dt / 1.5);
    this.centre.x += (centre.x - this.centre.x) * ease;
    this.centre.y += (centre.y - this.centre.y) * ease;
    this.circleRound(this.centre, this.tuning.patrol.radius, this.tuning.turn, dt);
    this.speed = approach(this.speed, speed, dt, 0.8);
    this.urgency = Math.max(0, this.urgency - dt);
    this.glide(dt);
  }

  /** Turns toward a point on a circle of `radius` BL round `centre`, a little ahead of where it is. */
  private circleRound(centre: Point, radius: number, turn: number, dt: number): void {
    const ahead = Math.atan2(this.y - centre.y, this.x - centre.x) + this.way * 0.6;
    const x = centre.x + Math.cos(ahead) * radius * this.bl;
    const y = centre.y + Math.sin(ahead) * radius * this.bl;
    const toward = Math.atan2(y - this.y, x - this.x);
    this.heading = rotateToward(this.heading, toward, turn * dt);
  }

  /** Moves along its heading at its speed, held inside the place when it is given. */
  private glide(dt: number, bounds?: Bounds): void {
    const distance = this.speed * this.bl * dt;
    let x = this.x + Math.cos(this.heading) * distance;
    let y = this.y + Math.sin(this.heading) * distance;
    if (bounds) {
      x = Math.max(bounds.x, Math.min(bounds.x + bounds.w, x));
      y = Math.max(bounds.y, Math.min(bounds.y + bounds.h, y));
    }
    this.x = x;
    this.y = y;
  }

  private enter(phase: FishPhase): void {
    this.phase = phase;
    this.phaseTime = 0;
  }
}

/** How hard the tail beats as it follows the shrimp, and as it looks about for it. */
const FOLLOWING = 0.7;
const LOOKING = 0.35;

/** Moves `value` toward `goal` with a time constant of `tau` seconds. */
function approach(value: number, goal: number, dt: number, tau: number): number {
  return value + (goal - value) * (1 - Math.exp(-dt / tau));
}
