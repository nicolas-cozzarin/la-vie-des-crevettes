import { seededRandom } from '../random';

/**
 * The strangers of the farm pond (doc 18, level 4, "The farm"; T155, T193):
 * one about every `spacing` BL in every direction, as far as the player
 * swims, and a few more swimming over them. Only those round the view exist:
 * each is made at its own place as the view comes near, and let go once it
 * is left behind, so the pond is never empty. Each does something of its
 * own: lies still, walks, picks at the film, cleans an antenna, swims a
 * little way, or flips off when startled.
 */

/** What a stranger is doing. `flip` is a tail flip, tail first; `dig` is lying dug into sand (D51). */
export type Doing = 'rest' | 'walk' | 'graze' | 'groom' | 'swim' | 'dig' | 'flip';
/** What one may choose to do next by itself. */
type Chosen = Exclude<Doing, 'flip'>;

export interface PondCrowdTuning {
  /** BL between neighbours. They sit on a triangular lattice, the same in every direction. */
  spacing: number;
  /** Share of the spacing each is moved off its place on the lattice, at most. */
  jitter: number;
  /** BL from the view's centre within which they are made, and beyond which they are let go. */
  made: number;
  gone: number;
  /** Their size against the player's, from and to. */
  size: [number, number];
  /** Sheltering (D51): how many of those whose place is within `reach` BL of a shelter live under it. */
  shelter: { share: number; reach: number };
  /** BL a second of a walk on the liner, and of a short swim. */
  walk: number;
  swim: number;
  /** Seconds each thing they do lasts, from and to. */
  lasts: Record<Chosen, [number, number]>;
  /** Seconds within which those dug in come out as the night falls (D51). */
  out: number;
  /** How often each is chosen next, against the others, by day and by night. */
  chosen: Record<'day' | 'night', Record<Chosen, number>>;
  /** BL from its own place at which one turns back. */
  stray: number;
  /** Seconds for a walk's speed to fall away at rest. */
  drag: number;
  /**
   * A tail flip: BL it carries, tail first, in `time` seconds. When the
   * player flips, each within `reach` BL flips too, this `share` of the
   * time, up to `late` seconds after; one that does startles its own
   * neighbours within `pass` BL in the same way, once.
   */
  flip: { far: number; time: number; reach: number; share: number; late: number; pass: number };
  /**
   * Those swimming over the others: how many round the view, BL a second
   * from and to, how fast they wander off their way, in radians a second,
   * and the BL they keep from the player.
   */
  over: { count: number; speed: [number, number]; wander: number; keep: number };
  /** BL they keep from each other, and from the player: they give way to it. */
  apart: number;
  keep: number;
  /** BL between centres at which two bodies touch. */
  touch: number;
  /** Radians a second the body turns toward its way. */
  turn: number;
  /**
   * In thin water (T156): everyone rises off the liner and drifts toward the
   * nearest bank, `drift` BL a second, no further than `reach` BL from where
   * it was as the water thinned, and stops `bank` BL short of the bank. So
   * the crowd shifts and hangs there, and the pond is no emptier after.
   */
  thin: { drift: number; reach: number; bank: number };
  /**
   * While the shrimp cannot be left alone, wanting to rest or soft after its
   * molt (T156, T192): one within `reach` BL walks into it now and then.
   */
  bother: { reach: number };
  /**
   * One stranger tends to stay near, night after night, with no name (doc 18,
   * "Company"): it comes back when further than `far` BL, swimming this many
   * BL a second, and keeps `away` BL off while the shrimp is soft.
   */
  follow: { far: number; speed: number; away: number };
}

/** One of them. */
export interface Stranger {
  /** Its place on the lattice: the same stranger is made there every time. */
  readonly cell: number;
  /** For Greet: `stranger.` and its place. */
  readonly id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  /** Against the player's size. */
  readonly size: number;
  doing: Doing;
  /** Seconds left of it. */
  wait: number;
  /** Off the liner: risen in thin water, pulled by the draining, or the one that stays near catching up. */
  risen: boolean;
  /** Swims over the others, and never comes down. */
  readonly over: boolean;
  /** Seconds before it flips off, startled, or null; and whether it startles its neighbours in turn. */
  startle: { in: number; passes: boolean } | null;
  /** The one that tends to stay near. */
  follower: boolean;
  /** Where it was as the water thinned, while it is thin. */
  from: { x: number; y: number } | null;
  /** Its own place: it wanders, and never far from there. */
  readonly home: { x: number; y: number };
}

/** Where they may be, in pixels: the pond's floor inside its banks. */
export interface PondFloor {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Something in the water to be under, in pixels. */
export interface Shelter {
  x: number;
  y: number;
  r: number;
}

/** What one step brought about. */
export interface PondCrowdStep {
  /** The stranger that walked into the player, or null (doc 18, `crowded`: a harmless startle). */
  bumped: Stranger | null;
  /** Some stranger touches the player, whoever moved: a tail flip under way stops short. */
  met: boolean;
}

const ROW = Math.sqrt(3) / 2;
/** Lattice places are numbered row by row; no pond is this many places wide. */
const ROW_SPAN = 65536;
const DOINGS: readonly Chosen[] = ['rest', 'walk', 'graze', 'groom', 'swim', 'dig'];

/** A number from 0 to 1 that is this stranger's own, and never changes. */
function ownShare(one: Stranger): number {
  return (Math.abs(one.cell) * 0.618034) % 1;
}

/** Whether what it is doing takes it somewhere. */
function moves(one: Stranger): boolean {
  return one.doing === 'walk' || one.doing === 'swim' || one.doing === 'flip';
}

/** Whether it is off the liner now, and drawn so. */
export function swims(one: Stranger): boolean {
  return one.over || one.risen || one.doing === 'swim';
}

export class PondCrowd {
  /** Those made, round the view. */
  readonly members: Stranger[] = [];
  /** Those swimming over them, round the view. */
  readonly above: Stranger[] = [];
  private readonly byCell = new Map<number, Stranger>();
  private readonly px: (bl: number) => number;
  /** Where the view was when they were last made round it. */
  private lastX = Number.NaN;
  private lastY = Number.NaN;
  private night = false;
  private thin = false;
  private soft = false;
  /** Seconds between two sent into the player, or null; and before the next. */
  private every: number | null = null;
  private botherIn = 0;
  private pull = { x: 0, y: 0 };
  private made = 0;
  private drawn = 0;
  private time = 0;
  private follower: Stranger | null = null;

  constructor(
    private readonly tuning: PondCrowdTuning,
    private readonly floor: PondFloor,
    private readonly bodyLengthPx: number,
    private readonly seed: number,
    /** Where some of them shelter: the hanging sheets of "Another pond" (D51). */
    private readonly shelters: readonly Shelter[] = [],
  ) {
    this.px = (bl) => bl * bodyLengthPx;
  }

  /** By night they rest less and walk more (doc 18, "The pond": "At night they move"). */
  setNight(night: boolean): void {
    if (night && !this.night) {
      for (const one of this.members) {
        if (one.doing === 'dig') one.wait = Math.min(one.wait, this.draw(one) * this.tuning.out);
      }
    }
    this.night = night;
  }

  /** The water is thin (doc 18, `thinWater`): everyone rises and drifts to the banks. */
  setThin(thin: boolean): void {
    this.thin = thin;
  }

  /** The shrimp is soft after its molt: the one that stays near keeps off a little. */
  setSoft(soft: boolean): void {
    this.soft = soft;
  }

  /** One walks into the shrimp every so many seconds, or, with null, only by chance. */
  setBother(every: number | null): void {
    if (every !== null && this.every === null) this.botherIn = every / 2;
    this.every = every;
  }

  /** The water runs out, this way (BL a second, any length): all of them swim against it. */
  setPull(x: number, y: number): void {
    this.pull = { x, y };
  }

  /** The player has flipped here: many of those close by flip off too, a moment later. */
  startledBy(x: number, y: number): void {
    const t = this.tuning.flip;
    for (const one of this.members) {
      if (Math.hypot(one.x - x, one.y - y) <= this.px(t.reach)) this.startle(one, true);
    }
  }

  /**
   * The view has gone somewhere else at once (the last night's cut, T157):
   * all but the one that stays near are let go, and it comes along, close
   * by. The rest are made round the new place on the next step.
   */
  moveTo(x: number, y: number): void {
    const keep = this.follower;
    this.members.splice(0, this.members.length);
    this.above.splice(0, this.above.length);
    this.byCell.clear();
    if (keep) {
      keep.x = x + this.px(this.tuning.follow.far * 0.6);
      keep.y = y;
      keep.vx = 0;
      keep.vy = 0;
      keep.from = null;
      this.members.push(keep);
      this.byCell.set(keep.cell, keep);
    }
    this.lastX = Number.NaN;
    this.lastY = Number.NaN;
  }

  /** The one that tends to stay near, once chosen. */
  get near1(): Stranger | null {
    return this.follower;
  }

  /**
   * Makes those round the view that are not made yet, at their own places,
   * and lets go those left too far behind. Cheap when the view has hardly
   * moved.
   */
  around(x: number, y: number): void {
    const t = this.tuning;
    const spacing = this.px(t.spacing);
    if (Math.hypot(x - this.lastX, y - this.lastY) < spacing / 2) return;
    this.lastX = x;
    this.lastY = y;
    this.fillAbove(x, y);
    const gone = this.px(t.gone);
    for (let index = this.members.length - 1; index >= 0; index--) {
      const one = this.members[index];
      if (!one || one.follower || Math.hypot(one.x - x, one.y - y) <= gone) continue;
      this.members.splice(index, 1);
      this.byCell.delete(one.cell);
    }
    const made = this.px(t.made);
    const rowHeight = spacing * ROW;
    const firstRow = Math.max(0, Math.floor((y - made - this.floor.y) / rowHeight));
    const lastRow = Math.ceil((y + made - this.floor.y) / rowHeight);
    for (let row = firstRow; row <= lastRow; row++) {
      const shift = row % 2 === 1 ? spacing / 2 : 0;
      const firstCol = Math.max(0, Math.floor((x - made - this.floor.x - shift) / spacing));
      const lastCol = Math.ceil((x + made - this.floor.x - shift) / spacing);
      for (let col = firstCol; col <= lastCol; col++) {
        const cell = row * ROW_SPAN + col;
        if (this.byCell.has(cell)) continue;
        const homeX = this.floor.x + shift + col * spacing;
        const homeY = this.floor.y + row * rowHeight;
        if (Math.hypot(homeX - x, homeY - y) > made) continue;
        const one = this.make(cell, homeX, homeY);
        if (!one) continue;
        this.members.push(one);
        this.byCell.set(cell, one);
      }
    }
    // The first time, the nearest becomes the one that tends to stay near.
    if (!this.follower) {
      const first = this.nearest(x, y, made, 1)[0];
      if (first) {
        first.follower = true;
        this.follower = first;
      }
    }
  }

  /**
   * Moves them on one step: what each is doing, carried by the water
   * (`carry`, pixels a second at a point), apart from each other and out of
   * the player's way.
   */
  step(
    dt: number,
    player: { x: number; y: number },
    carry: (x: number, y: number) => { x: number; y: number },
  ): PondCrowdStep {
    const t = this.tuning;
    const fade = Math.exp(-dt / t.drag);
    const touch = this.px(t.touch);
    let bumped: Stranger | null = null;
    this.bother(dt, player);
    for (const one of this.members) {
      this.flipIfStartled(one, dt);
      one.wait -= dt;
      one.risen = false;
      if (one.wait <= 0) this.choose(one);
      if (one.doing !== 'flip') {
        if (this.pull.x !== 0 || this.pull.y !== 0) this.struggle(one, dt);
        else if (this.thin) this.rise(one);
        else {
          one.from = null;
          if (one.follower) this.stayNear(one, player);
        }
      }
      if (!one.risen && !moves(one)) {
        one.vx *= fade;
        one.vy *= fade;
      }
      if (one.doing === 'dig') {
        // In the sand the water does not carry it. Walked into, it comes out and goes.
        one.vx = 0;
        one.vy = 0;
        const dx = one.x - player.x;
        const dy = one.y - player.y;
        if (Math.hypot(dx, dy) < touch) this.walk(one, Math.atan2(dy, dx));
        else continue;
      }
      const water = carry(one.x, one.y);
      one.x += (one.vx + water.x) * dt;
      one.y += (one.vy + water.y) * dt;
      // A flip goes tail first: the head stays as it was.
      if (one.doing !== 'flip') this.turnToWay(one, dt);
      // Walking into the player: a bump, and it turns off another way.
      if (one.doing === 'walk') {
        const dx = player.x - one.x;
        const dy = player.y - one.y;
        const toward = dx * one.vx + dy * one.vy > 0;
        if (toward && Math.hypot(dx, dy) < touch) {
          bumped = one;
          this.walk(one, Math.atan2(-dy, -dx) + (this.draw(one) * 2 - 1) * 0.6);
        }
      }
    }
    this.stepAbove(dt, player, carry);
    const met = this.touching(player.x, player.y);
    this.keepApart(player);
    return { bumped, met };
  }

  /** Whether any of them touches a body at this point. */
  touching(x: number, y: number): boolean {
    const touch = this.px(this.tuning.touch);
    for (const one of this.members) {
      if (Math.abs(one.x - x) > touch || Math.abs(one.y - y) > touch) continue;
      if (Math.hypot(one.x - x, one.y - y) < touch) return true;
    }
    return false;
  }

  /** How many are within `r` pixels of a point. */
  near(x: number, y: number, r: number): number {
    let count = 0;
    for (const one of this.members) {
      if (Math.abs(one.x - x) > r || Math.abs(one.y - y) > r) continue;
      if (Math.hypot(one.x - x, one.y - y) <= r) count += 1;
    }
    return count;
  }

  /**
   * All of those within `r` pixels, for Greet. Not the nearest few: with so
   * many crossing, the one being greeted would drop out of them, and the
   * greeting would end before the antennae have touched (T195).
   */
  within(x: number, y: number, r: number): Stranger[] {
    return this.members.filter((one) => Math.hypot(one.x - x, one.y - y) <= r);
  }

  /** The nearest few, nearest first, within `r` pixels. */
  nearest(x: number, y: number, r: number, count: number): Stranger[] {
    return this.members
      .map((one) => ({ one, d: Math.hypot(one.x - x, one.y - y) }))
      .filter(({ d }) => d <= r)
      .sort((a, b) => a.d - b.d)
      .slice(0, count)
      .map(({ one }) => one);
  }

  /** The one made at this place, if it is made now. */
  get(id: string): Stranger | null {
    return this.members.find((one) => one.id === id) ?? null;
  }

  /** In thin water: off the liner, toward the nearest bank, a little way, and there it hangs. */
  private rise(one: Stranger): void {
    const t = this.tuning.thin;
    const f = this.floor;
    const from = one.from ?? { x: one.x, y: one.y };
    one.from = from;
    one.risen = true;
    const ways = [
      { gap: one.x - f.x, x: -1, y: 0 },
      { gap: f.x + f.w - one.x, x: 1, y: 0 },
      { gap: one.y - f.y, x: 0, y: -1 },
      { gap: f.y + f.h - one.y, x: 0, y: 1 },
    ].sort((a, b) => a.gap - b.gap);
    const way = ways[0];
    if (one.doing !== 'rest') this.lie(one);
    const gone = way ? (one.x - from.x) * way.x + (one.y - from.y) * way.y : 0;
    if (!way || way.gap <= this.px(t.bank) || gone >= this.px(t.reach)) {
      one.vx = 0;
      one.vy = 0;
      return;
    }
    // Each on its own slant, weaving a little: a crowd, and not rows.
    const slant = (ownShare(one) - 0.5) * 2.2 + 0.25 * Math.sin(this.time * 0.9 + one.cell);
    const speed = this.px(t.drift);
    one.vx = (way.x * Math.cos(slant) - way.y * Math.sin(slant)) * speed;
    one.vy = (way.y * Math.cos(slant) + way.x * Math.sin(slant)) * speed;
  }

  /** The one that tends to stay near: back when too far, and off a little while the shrimp is soft. */
  private stayNear(one: Stranger, player: { x: number; y: number }): void {
    const t = this.tuning.follow;
    const dx = player.x - one.x;
    const dy = player.y - one.y;
    const away = Math.hypot(dx, dy);
    if (this.soft && away < this.px(t.away)) {
      this.walk(one, Math.atan2(-dy, -dx));
      return;
    }
    if (this.soft || away <= this.px(t.far)) return;
    const speed = this.px(t.speed);
    one.vx = (dx / away) * speed;
    one.vy = (dy / away) * speed;
    if (one.doing !== 'rest') this.lie(one);
    one.risen = true;
  }

  /** The water runs out of the pond: off the liner, head against it, some flipping. */
  private struggle(one: Stranger, dt: number): void {
    const { x, y } = this.pull;
    one.risen = true;
    if (one.doing !== 'rest') this.lie(one);
    // Each its own way a little, and always the same.
    const way = Math.atan2(-y, -x) + (ownShare(one) - 0.5) * 0.9;
    const speed = this.px(this.tuning.swim) * Math.min(1, Math.hypot(x, y));
    const ease = Math.min(1, dt * 3);
    one.vx += (Math.cos(way) * speed - one.vx) * ease;
    one.vy += (Math.sin(way) * speed - one.vy) * ease;
    // About one flip in six seconds each, against a hard pull.
    if (this.draw(one) < (dt / 6) * Math.hypot(x, y)) this.flip(one);
  }

  /** While the shrimp is to be bothered, now and then the nearest that lies still walks straight into it. */
  private bother(dt: number, player: { x: number; y: number }): void {
    if (this.every === null || this.thin) return;
    this.botherIn -= dt;
    if (this.botherIn > 0) return;
    const reach = this.px(this.tuning.bother.reach);
    const one = this.nearest(player.x, player.y, reach, 6).find(
      (each) => !moves(each) && each.doing !== 'dig' && !each.follower,
    );
    if (!one) return;
    this.botherIn = this.every;
    this.walk(one, Math.atan2(player.y - one.y, player.x - one.x));
    // Far enough to reach it: a short walk might stop just short.
    const speed = Math.max(1, Math.hypot(one.vx, one.vy));
    one.wait = Math.max(one.wait, Math.hypot(player.x - one.x, player.y - one.y) / speed + 0.5);
  }

  /** The body turns toward the way it goes. */
  private turnToWay(one: Stranger, dt: number): void {
    if (Math.hypot(one.vx, one.vy) <= this.px(0.05)) return;
    let turn = Math.atan2(one.vy, one.vx) - one.heading;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    const most = this.tuning.turn * dt;
    one.heading += Math.max(-most, Math.min(most, turn));
  }

  /** Startled, perhaps: it flips off a moment later. */
  private startle(one: Stranger, passes: boolean): void {
    const t = this.tuning.flip;
    if (one.startle || one.doing === 'flip' || one.doing === 'dig' || one.follower) return;
    const draw = this.draw(one);
    if (draw >= t.share) return;
    one.startle = { in: (draw / t.share) * t.late, passes };
  }

  private flipIfStartled(one: Stranger, dt: number): void {
    const startle = one.startle;
    if (!startle) return;
    startle.in -= dt;
    if (startle.in > 0) return;
    one.startle = null;
    this.flip(one);
    if (!startle.passes) return;
    const pass = this.px(this.tuning.flip.pass);
    for (const other of this.members) {
      if (other !== one && Math.hypot(other.x - one.x, other.y - one.y) <= pass) {
        this.startle(other, false);
      }
    }
  }

  /** Off, tail first. */
  private flip(one: Stranger): void {
    const t = this.tuning.flip;
    const speed = this.px(t.far) / t.time;
    one.vx = -Math.cos(one.heading) * speed;
    one.vy = -Math.sin(one.heading) * speed;
    one.doing = 'flip';
    one.wait = t.time;
  }

  /** The ones above, as many as there should be, placed anywhere round the view. */
  private fillAbove(x: number, y: number): void {
    const t = this.tuning;
    while (this.above.length < t.over.count) {
      this.made += 1;
      const random = seededRandom((this.seed ^ Math.imul(this.made, 1597334677)) >>> 0);
      const [slow, fast] = t.over.speed;
      const [least, most] = t.size;
      const angle = random() * Math.PI * 2;
      const away = Math.sqrt(random()) * this.px(t.made);
      const heading = random() * Math.PI * 2;
      const speed = this.px(slow + (fast - slow) * random());
      const f = this.floor;
      this.above.push({
        cell: -this.made,
        id: `above.${this.made}`,
        x: Math.min(f.x + f.w, Math.max(f.x, x + Math.cos(angle) * away)),
        y: Math.min(f.y + f.h, Math.max(f.y, y + Math.sin(angle) * away)),
        vx: Math.cos(heading) * speed,
        vy: Math.sin(heading) * speed,
        heading,
        size: least + (most - least) * random(),
        doing: 'swim',
        wait: speed,
        risen: false,
        over: true,
        startle: null,
        follower: false,
        from: null,
        home: { x, y },
      });
    }
  }

  /**
   * Those above swim on, wandering, round the player and never over it. One
   * left behind comes in again from the far side.
   */
  private stepAbove(
    dt: number,
    player: { x: number; y: number },
    carry: (x: number, y: number) => { x: number; y: number },
  ): void {
    const t = this.tuning;
    const f = this.floor;
    const keep = this.px(t.over.keep);
    this.above.forEach((one, index) => {
      // Its own slow weave, out of time with the others.
      one.heading += Math.sin(this.time * 0.7 + index * 2.4) * t.over.wander * dt;
      const dx = one.x - player.x;
      const dy = one.y - player.y;
      const away = Math.hypot(dx, dy) || 1;
      const turnTo = (way: number, most: number) => {
        const turn = Math.atan2(Math.sin(way - one.heading), Math.cos(way - one.heading));
        one.heading += Math.max(-most, Math.min(most, turn));
      };
      const pulled = this.pull.x !== 0 || this.pull.y !== 0;
      if (pulled) turnTo(Math.atan2(-this.pull.y, -this.pull.x), t.turn * dt);
      else if (away < keep * 1.6) turnTo(Math.atan2(dy, dx), t.turn * 1.5 * dt);
      // `wait` holds its own speed, in pixels a second.
      one.vx = Math.cos(one.heading) * one.wait;
      one.vy = Math.sin(one.heading) * one.wait;
      const water = carry(one.x, one.y);
      one.x += (one.vx + water.x * 2) * dt;
      one.y += (one.vy + water.y * 2) * dt;
      if (away < keep) {
        one.x = player.x + (dx / away) * keep;
        one.y = player.y + (dy / away) * keep;
      }
      if (away > this.px(t.gone)) {
        one.x = player.x - (dx / away) * this.px(t.made);
        one.y = player.y - (dy / away) * this.px(t.made);
      }
      const inside = one.x > f.x && one.x < f.x + f.w && one.y > f.y && one.y < f.y + f.h;
      if (!inside) {
        one.x = Math.min(f.x + f.w, Math.max(f.x, one.x));
        one.y = Math.min(f.y + f.h, Math.max(f.y, one.y));
        turnTo(Math.atan2(f.y + f.h / 2 - one.y, f.x + f.w / 2 - one.x), t.turn * dt);
      }
    });
    this.time += dt;
  }

  /** A stranger at its place, a little off it, at rest for its own while. */
  private make(cell: number, homeX: number, homeY: number): Stranger | null {
    const t = this.tuning;
    const random = seededRandom((this.seed ^ Math.imul(cell + 1, 2654435761)) >>> 0);
    const spacing = this.px(t.spacing);
    const reach = spacing * t.jitter;
    const angle = random() * Math.PI * 2;
    const off = Math.sqrt(random()) * reach;
    const under = this.shelterFor(homeX, homeY, random);
    // Under a shelter, anywhere under it; else a little off its place.
    const x = under
      ? under.x + Math.cos(angle) * under.r * 0.8 * (off / reach)
      : homeX + Math.cos(angle) * off;
    const y = under
      ? under.y + Math.sin(angle) * under.r * 0.8 * (off / reach)
      : homeY + Math.sin(angle) * off;
    const f = this.floor;
    const margin = this.px(t.apart) / 2;
    if (x < f.x + margin || x > f.x + f.w - margin || y < f.y + margin || y > f.y + f.h - margin) {
      return null;
    }
    const [least, most] = t.size;
    // Each is already in the middle of something as the view comes to it.
    const doing = this.pick(random());
    const [, longest] = t.lasts[doing];
    const heading = random() * Math.PI * 2;
    const speed = doing === 'walk' ? this.px(t.walk) : doing === 'swim' ? this.px(t.swim) : 0;
    return {
      cell,
      id: `stranger.${cell}`,
      x,
      y,
      vx: Math.cos(heading) * speed,
      vy: Math.sin(heading) * speed,
      heading,
      size: least + (most - least) * random(),
      doing,
      wait: random() * longest,
      risen: false,
      over: false,
      startle: null,
      follower: false,
      from: null,
      home: { x, y },
    };
  }

  /** The shelter one lives under, for a share of those with one near their place, or null. */
  private shelterFor(x: number, y: number, random: () => number): Shelter | null {
    if (this.shelters.length === 0) return null;
    const { share, reach } = this.tuning.shelter;
    let best: Shelter | null = null;
    let gap = this.px(reach);
    for (const one of this.shelters) {
      const away = Math.hypot(one.x - x, one.y - y);
      if (away > gap) continue;
      best = one;
      gap = away;
    }
    return best && random() < share ? best : null;
  }

  /** What it does next: after anything that moves it, something that does not, and by night more moving. */
  private choose(one: Stranger): void {
    if (one.doing === 'flip') {
      // Out of a flip it glides, then lies still a moment.
      this.lie(one, 0.4 + 1.2 * this.draw(one));
      return;
    }
    const { home } = one;
    const strayed = Math.hypot(home.x - one.x, home.y - one.y);
    // Off its place, it goes back, so that the pond is as full wherever the shrimp stays.
    const back = !one.follower && strayed > this.px(this.tuning.stray);
    const doing = back ? 'walk' : this.pick(this.draw(one));
    const wander = (this.draw(one) * 2 - 1) * 1.4;
    const way = back
      ? Math.atan2(home.y - one.y, home.x - one.x) + wander * 0.4
      : one.heading + wander;
    if (doing === 'walk') this.walk(one, way);
    else if (doing === 'swim') this.go(one, 'swim', way, this.tuning.swim);
    else {
      const [least, most] = this.tuning.lasts[doing];
      one.doing = doing;
      one.wait = least + (most - least) * this.draw(one);
    }
  }

  /** One of the things they do, by how often each is chosen now. `at` is from 0 to 1. */
  private pick(at: number): Chosen {
    const shares = this.tuning.chosen[this.night ? 'night' : 'day'];
    let left = at * DOINGS.reduce((sum, one) => sum + shares[one], 0);
    for (const one of DOINGS) {
      left -= shares[one];
      if (left < 0) return one;
    }
    return 'rest';
  }

  /** Off on a short walk, this way. */
  private walk(one: Stranger, way: number): void {
    this.go(one, 'walk', way, this.tuning.walk);
  }

  private go(one: Stranger, doing: 'walk' | 'swim', way: number, blPerSecond: number): void {
    const speed = this.px(blPerSecond) * (0.7 + 0.6 * this.draw(one));
    one.vx = Math.cos(way) * speed;
    one.vy = Math.sin(way) * speed;
    one.doing = doing;
    const [least, most] = this.tuning.lasts[doing];
    one.wait = least + (most - least) * this.draw(one);
  }

  /** Lies still, for a while. */
  private lie(one: Stranger, seconds?: number): void {
    const [least, most] = this.tuning.lasts.rest;
    one.doing = 'rest';
    one.wait = seconds ?? least + (most - least) * this.draw(one);
  }

  /**
   * A number from 0 to 1 for this stranger's next choice, seeded, so a run
   * replays.
   */
  private draw(one: Stranger): number {
    this.drawn = (this.drawn + 1) | 0;
    const mix = Math.imul((one.x * 7.31 + one.y * 3.17) | 0, 2246822519) ^ one.cell ^ this.drawn;
    return seededRandom((this.seed ^ mix) >>> 0)();
  }

  /** Each nudges its near neighbours apart, those at rest give way to the player, and none leave the floor. */
  private keepApart(player: { x: number; y: number }): void {
    const t = this.tuning;
    const apart = this.px(t.apart);
    const keep = this.px(t.keep);
    const list = this.members;
    for (let a = 0; a < list.length; a++) {
      const one = list[a];
      if (!one) continue;
      for (let b = a + 1; b < list.length; b++) {
        const other = list[b];
        if (!other) continue;
        const dx = other.x - one.x;
        const dy = other.y - one.y;
        if (Math.abs(dx) >= apart || Math.abs(dy) >= apart) continue;
        const distance = Math.hypot(dx, dy);
        if (distance >= apart || distance === 0) continue;
        const push = ((apart - distance) / distance) * 0.25;
        // One dug in stays where it is: the other goes round.
        if (one.doing !== 'dig') {
          one.x -= dx * push;
          one.y -= dy * push;
        }
        if (other.doing !== 'dig') {
          other.x += dx * push;
          other.y += dy * push;
        }
      }
      // At rest it gives way; one on a walk may walk into the player, and bumps it.
      const px = one.x - player.x;
      const py = one.y - player.y;
      const away = Math.hypot(px, py);
      if (one.doing !== 'walk' && one.doing !== 'dig' && away < keep && away > 0) {
        const push = (keep - away) / away;
        one.x += px * push;
        one.y += py * push;
      }
      const f = this.floor;
      const margin = apart / 2;
      one.x = Math.min(f.x + f.w - margin, Math.max(f.x + margin, one.x));
      one.y = Math.min(f.y + f.h - margin, Math.max(f.y + margin, one.y));
    }
  }
}

/**
 * Whether the shrimp is crowded (doc 18, `crowded`): more than `more`
 * others within reach. It holds for `hold` seconds after the count drops,
 * so a stranger stepping in and out at the edge does not flicker it.
 */
export class Crowding {
  private left = 0;

  constructor(private readonly tuning: { more: number; hold: number }) {}

  step(dt: number, count: number): boolean {
    if (count > this.tuning.more) this.left = this.tuning.hold;
    else this.left = Math.max(0, this.left - dt);
    return this.left > 0;
  }
}
