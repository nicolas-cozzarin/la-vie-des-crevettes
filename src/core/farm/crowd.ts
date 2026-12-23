import type { Round } from './tankMotion';

/** The others of one age in the hatchery's tank (doc 18, level 4; T153). */
export interface CrowdTuning {
  /** How many share the tank with the player. */
  count: number;
  /** Their size against the player's, from and to. */
  size: [number, number];
  /** A burst of the limbs: pixels a second, and seconds it lasts. */
  burst: { speed: number; length: number };
  /** Seconds of rest between bursts, from and to. */
  rest: [number, number];
  /** Seconds for a burst's speed to fall away at rest. */
  drag: number;
  /** Pixels they keep from each other, and from the player. */
  apart: number;
  keep: number;
  /** Radians a second the body turns toward its way. */
  turn: number;
  /** Beats a second of the limbs, at rest and in a burst. */
  beats: { rest: number; burst: number };
}

/** One of the others. */
export interface Postlarva {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  heading: number;
  /** Seconds left of the burst under way, or of the rest before the next. */
  wait: number;
  bursting: boolean;
  /** Where its limbs are in their beat, counted up: fast in a burst, slow at rest. */
  beat: number;
  /** Against the player's size. */
  size: number;
}

/** A point and how far to keep from it. */
export interface Clearing {
  x: number;
  y: number;
  r: number;
}

/**
 * The others, spread evenly over the floor and kept off `clear`, where the
 * player starts. Each starts at rest for a different while, so they never
 * all move at once.
 */
export function scatterCrowd(
  room: Round,
  tuning: CrowdTuning,
  random: () => number,
  clear: Clearing,
): Postlarva[] {
  const members: Postlarva[] = [];
  // As far out as `Crowd` lets them go.
  const edge = room.r - tuning.apart / 2;
  let tries = 0;
  while (members.length < tuning.count && tries < tuning.count * 20) {
    tries += 1;
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * edge;
    const x = room.x + Math.cos(angle) * distance;
    const y = room.y + Math.sin(angle) * distance;
    if (Math.hypot(x - clear.x, y - clear.y) < clear.r) continue;
    const [least, most] = tuning.size;
    members.push({
      id: members.length,
      x,
      y,
      vx: 0,
      vy: 0,
      heading: random() * Math.PI * 2,
      wait: random() * tuning.rest[1],
      bursting: false,
      beat: random(),
      size: least + (most - least) * random(),
    });
  }
  return members;
}

/**
 * How the others move: they rest, drifting to a stop, then dart a short way
 * in a burst of the limbs, mostly on the way they face. They keep a little
 * apart and out of the player's way, never pass the wall, and are carried by
 * the water when it moves (`carry`, pixels a second at a point).
 */
export class Crowd {
  private readonly cells = new Map<number, Postlarva[]>();

  constructor(
    readonly members: Postlarva[],
    private readonly tuning: CrowdTuning,
    private readonly random: () => number,
  ) {}

  step(
    dt: number,
    room: Round,
    player: { x: number; y: number },
    carry: (x: number, y: number) => { x: number; y: number },
  ): void {
    const t = this.tuning;
    const fade = Math.exp(-dt / t.drag);
    for (const one of this.members) {
      one.wait -= dt;
      if (one.wait <= 0) {
        if (one.bursting) {
          one.bursting = false;
          one.wait = t.rest[0] + (t.rest[1] - t.rest[0]) * this.random();
        } else {
          this.burst(one, room);
        }
      }
      one.beat += (one.bursting ? t.beats.burst : t.beats.rest) * dt;
      if (!one.bursting) {
        one.vx *= fade;
        one.vy *= fade;
      }
      const moved = carry(one.x, one.y);
      one.x += (one.vx + moved.x) * dt;
      one.y += (one.vy + moved.y) * dt;
      if (Math.hypot(one.vx, one.vy) > 4) {
        let turn = Math.atan2(one.vy, one.vx) - one.heading;
        turn = Math.atan2(Math.sin(turn), Math.cos(turn));
        const most = t.turn * dt;
        one.heading += Math.max(-most, Math.min(most, turn));
      }
    }
    this.keepApart(player);
    for (const one of this.members) keepIn(one, room, t.apart / 2);
  }

  /** How many are within `r` of a point. */
  near(x: number, y: number, r: number): number {
    let count = 0;
    for (const one of this.members) {
      if (Math.abs(one.x - x) > r || Math.abs(one.y - y) > r) continue;
      if (Math.hypot(one.x - x, one.y - y) <= r) count += 1;
    }
    return count;
  }

  /** A burst: off on the way it faces, turned a little, and away from the wall when near it. */
  private burst(one: Postlarva, room: Round): void {
    const t = this.tuning;
    let way = one.heading + (this.random() * 2 - 1) * 1.2;
    const dx = one.x - room.x;
    const dy = one.y - room.y;
    if (Math.hypot(dx, dy) > room.r - t.apart * 3) {
      way = Math.atan2(-dy, -dx) + (this.random() * 2 - 1) * 1.1;
    }
    const speed = t.burst.speed * (0.7 + 0.6 * this.random());
    one.vx = Math.cos(way) * speed;
    one.vy = Math.sin(way) * speed;
    one.bursting = true;
    one.wait = t.burst.length * (0.7 + 0.6 * this.random());
  }

  /** Each nudges its near neighbours apart, and all give way to the player. */
  private keepApart(player: { x: number; y: number }): void {
    const t = this.tuning;
    const size = t.apart;
    const cells = this.cells;
    for (const list of cells.values()) list.length = 0;
    const key = (cx: number, cy: number) => (cx + 4096) * 8192 + (cy + 4096);
    for (const one of this.members) {
      const at = key(Math.floor(one.x / size), Math.floor(one.y / size));
      const list = cells.get(at);
      if (list) list.push(one);
      else cells.set(at, [one]);
    }
    for (const one of this.members) {
      const cx = Math.floor(one.x / size);
      const cy = Math.floor(one.y / size);
      for (let ox = -1; ox <= 1; ox++) {
        for (let oy = -1; oy <= 1; oy++) {
          for (const other of cells.get(key(cx + ox, cy + oy)) ?? []) {
            if (other.id <= one.id) continue;
            const dx = other.x - one.x;
            const dy = other.y - one.y;
            const distance = Math.hypot(dx, dy);
            if (distance >= size || distance === 0) continue;
            const push = ((size - distance) / distance) * 0.25;
            one.x -= dx * push;
            one.y -= dy * push;
            other.x += dx * push;
            other.y += dy * push;
          }
        }
      }
      const px = one.x - player.x;
      const py = one.y - player.y;
      const away = Math.hypot(px, py);
      if (away < t.keep && away > 0) {
        const push = (t.keep - away) / away;
        one.x += px * push;
        one.y += py * push;
      }
    }
  }
}

function keepIn(one: Postlarva, room: Round, margin: number): void {
  const dx = one.x - room.x;
  const dy = one.y - room.y;
  const away = Math.hypot(dx, dy);
  const most = room.r - margin;
  if (away <= most || away === 0) return;
  one.x = room.x + (dx / away) * most;
  one.y = room.y + (dy / away) * most;
}
