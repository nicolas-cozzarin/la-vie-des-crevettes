import { seededRandom } from '../random';

/**
 * The strangers of the farm pond (doc 18, level 4, "The farm"; T155): one
 * about every 1.2 BL in every direction, as far as the player swims. Only
 * those round the view exist: each is made at its own place as the view
 * comes near, and let go once it is left behind, so the pond is never empty
 * and never holds more than a few dozen at once.
 */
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
  /** A walk on the liner: BL a second, and seconds it lasts, from and to. */
  walk: { speed: number; length: [number, number] };
  /** Seconds lying still between walks, by day and by night, from and to. */
  rest: { day: [number, number]; night: [number, number] };
  /** Seconds for a walk's speed to fall away at rest. */
  drag: number;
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
  /** While the shrimp is soft after its molt (T156): one near it walks into it every so many seconds. */
  soft: { every: number; reach: number };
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
  /** Seconds left of the walk under way, or of the rest before the next. */
  wait: number;
  walking: boolean;
  /** Off the liner, swimming: risen in thin water, or the one that stays near catching up. */
  swimming: boolean;
  /** The one that tends to stay near. */
  follower: boolean;
  /** Where it was as the water thinned, while it is thin. */
  from: { x: number; y: number } | null;
}

/** Where they may be, in pixels: the pond's floor inside its banks. */
export interface PondFloor {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What one step brought about. */
export interface PondCrowdStep {
  /** A stranger walked into the player (doc 18, `crowded`: a harmless startle). */
  bumped: boolean;
  /** Some stranger touches the player, whoever moved: a tail flip under way stops short. */
  met: boolean;
}

const ROW = Math.sqrt(3) / 2;
/** Lattice places are numbered row by row; no pond is this many places wide. */
const ROW_SPAN = 65536;

export class PondCrowd {
  /** Those made, round the view. */
  readonly members: Stranger[] = [];
  private readonly byCell = new Map<number, Stranger>();
  private readonly px: (bl: number) => number;
  /** Where the view was when they were last made round it. */
  private lastX = Number.NaN;
  private lastY = Number.NaN;
  private night = false;
  private thin = false;
  private soft = false;
  private softIn = 0;
  private follower: Stranger | null = null;

  constructor(
    private readonly tuning: PondCrowdTuning,
    private readonly floor: PondFloor,
    private readonly bodyLengthPx: number,
    private readonly seed: number,
  ) {
    this.px = (bl) => bl * bodyLengthPx;
  }

  /** By night they rest less and walk more (doc 18, "The pond": "At night they move"). */
  setNight(night: boolean): void {
    this.night = night;
  }

  /** The water is thin (doc 18, `thinWater`): everyone rises and drifts to the banks. */
  setThin(thin: boolean): void {
    this.thin = thin;
  }

  /** The shrimp is soft after its molt: strangers bump into it, and nobody stays close. */
  setSoft(soft: boolean): void {
    if (soft && !this.soft) this.softIn = this.tuning.soft.every / 2;
    this.soft = soft;
  }

  /**
   * The view has gone somewhere else at once (the last night's cut, T157):
   * all but the one that stays near are let go, and it comes along, close
   * by. The rest are made round the new place on the next step.
   */
  moveTo(x: number, y: number): void {
    const keep = this.follower;
    this.members.splice(0, this.members.length);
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
   * Moves them on one step: rests and walks, carried by the water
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
    let bumped = false;
    this.sendAtSoft(dt, player);
    for (const one of this.members) {
      one.wait -= dt;
      one.swimming = false;
      if (one.wait <= 0) {
        if (one.walking) this.rest(one);
        else this.walk(one, one.heading + (this.draw(one) * 2 - 1) * 1.4);
      }
      if (this.thin) this.rise(one);
      else {
        one.from = null;
        if (one.follower) this.stayNear(one, player);
      }
      if (!one.walking && !one.swimming) {
        one.vx *= fade;
        one.vy *= fade;
      }
      const water = carry(one.x, one.y);
      one.x += (one.vx + water.x) * dt;
      one.y += (one.vy + water.y) * dt;
      if (Math.hypot(one.vx, one.vy) > this.px(0.05)) {
        let turn = Math.atan2(one.vy, one.vx) - one.heading;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const most = t.turn * dt;
        one.heading += Math.max(-most, Math.min(most, turn));
      }
      // Walking into the player: a bump, and it turns off another way.
      if (one.walking) {
        const dx = player.x - one.x;
        const dy = player.y - one.y;
        const toward = dx * one.vx + dy * one.vy > 0;
        if (toward && Math.hypot(dx, dy) < touch) {
          bumped = true;
          this.walk(one, Math.atan2(-dy, -dx) + (this.draw(one) * 2 - 1) * 0.6);
        }
      }
    }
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
    const ways = [
      { gap: one.x - f.x, x: -1, y: 0 },
      { gap: f.x + f.w - one.x, x: 1, y: 0 },
      { gap: one.y - f.y, x: 0, y: -1 },
      { gap: f.y + f.h - one.y, x: 0, y: 1 },
    ].sort((a, b) => a.gap - b.gap);
    const way = ways[0];
    one.walking = false;
    one.swimming = true;
    const gone = way ? (one.x - from.x) * way.x + (one.y - from.y) * way.y : 0;
    if (!way || way.gap <= this.px(t.bank) || gone >= this.px(t.reach)) {
      one.vx = 0;
      one.vy = 0;
      return;
    }
    const speed = this.px(t.drift);
    one.vx = way.x * speed;
    one.vy = way.y * speed;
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
    one.walking = false;
    one.swimming = true;
  }

  /** While the shrimp is soft, now and then the nearest at rest walks straight into it. */
  private sendAtSoft(dt: number, player: { x: number; y: number }): void {
    if (!this.soft) return;
    this.softIn -= dt;
    if (this.softIn > 0) return;
    this.softIn = this.tuning.soft.every;
    const reach = this.px(this.tuning.soft.reach);
    const one = this.nearest(player.x, player.y, reach, 4).find(
      (each) => !each.walking && !each.follower,
    );
    if (!one) return;
    this.walk(one, Math.atan2(player.y - one.y, player.x - one.x));
    // Far enough to reach it: a short walk might stop just short.
    const speed = Math.max(1, Math.hypot(one.vx, one.vy));
    one.wait = Math.max(one.wait, Math.hypot(player.x - one.x, player.y - one.y) / speed + 0.5);
  }

  /** A stranger at its place, a little off it, at rest for its own while. */
  private make(cell: number, homeX: number, homeY: number): Stranger | null {
    const t = this.tuning;
    const random = seededRandom((this.seed ^ Math.imul(cell + 1, 2654435761)) >>> 0);
    const spacing = this.px(t.spacing);
    const reach = spacing * t.jitter;
    const angle = random() * Math.PI * 2;
    const off = Math.sqrt(random()) * reach;
    const x = homeX + Math.cos(angle) * off;
    const y = homeY + Math.sin(angle) * off;
    const f = this.floor;
    const margin = this.px(t.apart) / 2;
    if (x < f.x + margin || x > f.x + f.w - margin || y < f.y + margin || y > f.y + f.h - margin) {
      return null;
    }
    const [least, most] = t.size;
    const rest = this.night ? t.rest.night : t.rest.day;
    return {
      cell,
      id: `stranger.${cell}`,
      x,
      y,
      vx: 0,
      vy: 0,
      heading: random() * Math.PI * 2,
      size: least + (most - least) * random(),
      wait: random() * rest[1],
      walking: false,
      swimming: false,
      follower: false,
      from: null,
    };
  }

  /** Off on a short walk, this way. */
  private walk(one: Stranger, way: number): void {
    const t = this.tuning;
    const speed = this.px(t.walk.speed) * (0.7 + 0.6 * this.draw(one));
    one.vx = Math.cos(way) * speed;
    one.vy = Math.sin(way) * speed;
    one.walking = true;
    const [least, most] = t.walk.length;
    one.wait = least + (most - least) * this.draw(one);
  }

  /** Lies still again, for a while: longer by day. */
  private rest(one: Stranger): void {
    const [least, most] = this.night ? this.tuning.rest.night : this.tuning.rest.day;
    one.walking = false;
    one.wait = least + (most - least) * this.draw(one);
  }

  /**
   * A number from 0 to 1 for this stranger's next choice. Seeded by its
   * place and where it is, so a run replays without one shared draw.
   */
  private draw(one: Stranger): number {
    const mix = Math.imul((one.x * 7.31 + one.y * 3.17) | 0, 2246822519) ^ one.cell;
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
        one.x -= dx * push;
        one.y -= dy * push;
        other.x += dx * push;
        other.y += dy * push;
      }
      // At rest it gives way; one on a walk may walk into the player, and bumps it.
      const px = one.x - player.x;
      const py = one.y - player.y;
      const away = Math.hypot(px, py);
      if (!one.walking && away < keep && away > 0) {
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
