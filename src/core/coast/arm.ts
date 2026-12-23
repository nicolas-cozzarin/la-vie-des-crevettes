import type { Point } from '../movement/collision';

/**
 * An octopus's arm (doc 17, "Hunters"; doc 11, "The reef"; T227). The octopus
 * finds what it eats by touch: from its den it feels its way into the holes
 * round about. So a shelter near the den is the wrong place to be, and open
 * water is the right one. When the arm touches the shrimp, the shrimp starts
 * and the arm draws back: it never takes hold. Nothing here knows about the
 * engine.
 */
export interface ArmTuning {
  /** BL from the den that the arm can come. */
  reach: number;
  /** BL from the den at which it comes out into the open too. */
  near: number;
  /** Seconds something must stay in its reach before it comes. */
  waits: number;
  /** BL a second its tip comes, and draws back. */
  comes: number;
  draws: number;
  /** BL from its tip at which it touches. */
  touch: number;
  /** Seconds it feels about where the shrimp was, once it has lost it. */
  gropes: number;
  /** Seconds before it comes again. */
  rests: number;
}

export type ArmPart = 'home' | 'comes' | 'gropes' | 'draws';

/** The shrimp as the arm can feel it. */
export interface Felt extends Point {
  /** In a hole or under a ledge. */
  tucked: boolean;
}

export class Arm {
  part: ArmPart = 'home';
  /** Where its tip is. At the den's mouth when it is home. */
  readonly tip: Point;
  /** Seconds the shrimp has been in its reach. */
  private stayed = 0;
  private wait = 0;
  private goal: Point;
  private since = 0;

  constructor(
    readonly den: Point,
    private readonly bl: number,
    private readonly tuning: ArmTuning,
  ) {
    this.tip = { x: den.x, y: den.y };
    this.goal = { x: den.x, y: den.y };
  }

  /** How far out it is, in pixels. */
  get out(): number {
    return Math.hypot(this.tip.x - this.den.x, this.tip.y - this.den.y);
  }

  /** One step. Returns whether it touched the shrimp on it. */
  step(dt: number, felt: Felt): boolean {
    const { tuning, bl } = this;
    const away = Math.hypot(felt.x - this.den.x, felt.y - this.den.y) / bl;
    const inReach = away <= tuning.reach && (felt.tucked || away <= tuning.near);
    this.since += dt;
    switch (this.part) {
      case 'home': {
        this.wait = Math.max(0, this.wait - dt);
        this.stayed = inReach ? this.stayed + dt : 0;
        if (this.wait > 0 || this.stayed < tuning.waits) return false;
        this.turn('comes');
        this.goal = { x: felt.x, y: felt.y };
        return false;
      }
      case 'comes': {
        if (inReach) this.goal = { x: felt.x, y: felt.y };
        const there = this.go(this.goal, tuning.comes * dt * bl);
        if (Math.hypot(felt.x - this.tip.x, felt.y - this.tip.y) <= tuning.touch * bl) {
          this.turn('draws');
          return true;
        }
        if (there || !inReach) this.turn('gropes');
        return false;
      }
      case 'gropes': {
        // Round and about the place where the shrimp was.
        const angle = this.since * 3.1;
        const wide = 0.45 * bl;
        this.go(
          { x: this.goal.x + Math.cos(angle) * wide, y: this.goal.y + Math.sin(angle) * wide },
          tuning.comes * 0.7 * dt * bl,
        );
        if (inReach && felt.tucked) this.turn('comes');
        else if (this.since >= tuning.gropes) this.turn('draws');
        return false;
      }
      case 'draws': {
        if (this.go(this.den, tuning.draws * dt * bl)) {
          this.turn('home');
          this.wait = tuning.rests;
          this.stayed = 0;
        }
        return false;
      }
    }
  }

  private turn(part: ArmPart): void {
    this.part = part;
    this.since = 0;
  }

  /** Moves the tip toward a point. Returns whether it is there. */
  private go(to: Point, by: number): boolean {
    const [dx, dy] = [to.x - this.tip.x, to.y - this.tip.y];
    const gap = Math.hypot(dx, dy);
    if (gap <= by) {
      this.tip.x = to.x;
      this.tip.y = to.y;
      return true;
    }
    this.tip.x += (dx / gap) * by;
    this.tip.y += (dy / gap) * by;
    return false;
  }
}

/**
 * The arm as a line from the den's mouth to its tip, one point for each of
 * `count` along the whole arm: the part still inside lies at the mouth, so the
 * thin end comes out first. It winds as it goes, and its tip stays where the
 * rule has it.
 */
export function armLine(
  den: Point,
  tip: Point,
  whole: number,
  seconds: number,
  winds: number,
  count: number,
): Point[] {
  const [dx, dy] = [tip.x - den.x, tip.y - den.y];
  const out = Math.hypot(dx, dy);
  const [ux, uy] = out < 1 ? [1, 0] : [dx / out, dy / out];
  const inside = Math.max(0, 1 - out / whole);
  return Array.from({ length: count }, (_, index) => {
    const at = index / (count - 1);
    // A hair apart, not on top of one another: a rope needs a way to run.
    if (at < inside) {
      const back = (inside - at) * 0.5;
      return { x: den.x - ux * back, y: den.y - uy * back };
    }
    const along = (at - inside) / (1 - inside);
    const aside =
      Math.sin(Math.PI * along) *
      Math.sin(along * 7 - seconds * 2.3) *
      winds *
      Math.min(1, out / whole + 0.25);
    return {
      x: den.x + ux * out * along - uy * aside,
      y: den.y + uy * out * along + ux * aside,
    };
  });
}
