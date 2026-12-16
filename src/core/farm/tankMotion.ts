/** A small swimmer seen from above in a round tank or bag (doc 18, level 4). */
export interface SwimTuning {
  /** Pixels per second at full push. */
  speed: number;
  /** Seconds to reach the speed asked for. */
  response: number;
  /** Beats a second of the limbs, and how much of the push comes in beats. */
  beat: { rate: number; depth: number };
  /** Radians a second the body can turn toward its way. */
  turn: number;
}

/** A round room: its middle and its radius, in pixels. */
export interface Round {
  x: number;
  y: number;
  r: number;
}

/**
 * The postlarva in the hatchery's tank and in the bag. The keys push it any
 * way on the floor's plane, in beats of the limbs; the body turns toward the
 * way it goes. The round wall stops it, whichever way it swims: what pushes
 * into the wall is taken away, what runs along it stays. `slow` is a share
 * of speed and turning, 1 for none, as the cold gives (`cold`, doc 18).
 */
export class TankMotion {
  vx = 0;
  vy = 0;
  heading = 0;
  beat = 0;

  constructor(
    private readonly tuning: SwimTuning,
    public x: number,
    public y: number,
  ) {}

  /** 0 to 1: how hard the limbs push on this beat. */
  get push(): number {
    return 0.5 + 0.5 * Math.sin(this.beat);
  }

  /**
   * One step. `carry` is how the water itself moves at the swimmer, in
   * pixels a second, whatever the limbs do (the drawdown, T153).
   */
  step(
    dt: number,
    input: { x: number; y: number },
    room: Round,
    slow = 1,
    carry: { x: number; y: number } = { x: 0, y: 0 },
  ): void {
    const t = this.tuning;
    this.beat += t.beat.rate * slow * 2 * Math.PI * dt;
    const own = 1 - t.beat.depth + t.beat.depth * 2 * this.push;
    const length = Math.hypot(input.x, input.y);
    const scale = length > 1 ? 1 / length : 1;
    const wantX = input.x * scale * t.speed * slow * own;
    const wantY = input.y * scale * t.speed * slow * own;
    const ease = 1 - Math.exp((-dt * slow) / t.response);
    this.vx += (wantX - this.vx) * ease;
    this.vy += (wantY - this.vy) * ease;
    this.x += (this.vx + carry.x) * dt;
    this.y += (this.vy + carry.y) * dt;
    this.keepIn(room);
    // The body turns toward the way it goes, no faster than it can.
    if (Math.hypot(this.vx, this.vy) > 2) {
      const want = Math.atan2(this.vy, this.vx);
      let turn = want - this.heading;
      turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      const most = t.turn * slow * dt;
      this.heading += Math.max(-most, Math.min(most, turn));
    }
  }

  /** Back inside the wall, with what pushed into it taken away. */
  private keepIn(room: Round): void {
    const dx = this.x - room.x;
    const dy = this.y - room.y;
    const away = Math.hypot(dx, dy);
    if (away <= room.r || away === 0) return;
    const nx = dx / away;
    const ny = dy / away;
    this.x = room.x + nx * room.r;
    this.y = room.y + ny * room.r;
    const into = this.vx * nx + this.vy * ny;
    if (into > 0) {
      this.vx -= into * nx;
      this.vy -= into * ny;
    }
  }

  /** At the wall, or within `near` pixels of it. */
  atWall(room: Round, near = 1): boolean {
    return Math.hypot(this.x - room.x, this.y - room.y) >= room.r - near;
  }
}
