/**
 * A sea anemone and its sting (doc 18, "One item apart: the sting"; D46,
 * T127). Brushed, it stings and folds shut, and opens again a while later.
 * The shrimp it stung flips away, rubs the touched antenna, then holds it low,
 * and for the rest of the visit is slow to go back. Nothing here knows about
 * the engine.
 */

export interface AnemoneTuning {
  /** BL from its middle that the open tentacles reach. */
  reach: number;
  /** BL ahead of a shrimp's middle at which its head and antennae brush. */
  head: number;
  /** Seconds it stays shut after a touch. */
  shut: number;
  /** Seconds to close, and to open again. */
  close: number;
  open: number;
}

export interface StingTuning {
  /** Seconds of the flinch. */
  touch: number;
  /** Seconds of rubbing, counted only while the shrimp is not walking. */
  rub: number;
  /** Share of its speed the shrimp keeps while it still has rubbing to do. */
  rubSpeed: number;
  /** Seconds the touched antenna is held low after the rubbing. */
  sore: number;
  /** BL. Within this of an anemone that stung it, steering toward it is slowed. */
  near: number;
  /** Share of speed taken off when steered straight at it. */
  slow: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Which antenna: -1 and 1, as the rig numbers its two sides. */
export type Side = -1 | 1;

export class Anemone {
  /** 0 shut, 1 open. */
  openness = 1;
  private shutLeft = 0;

  constructor(
    readonly id: string,
    readonly x: number,
    readonly y: number,
    private readonly tuning: AnemoneTuning,
  ) {}

  /** Open enough to sting. A shut one, or one still opening, does not. */
  get open(): boolean {
    return this.shutLeft <= 0 && this.openness >= 0.9;
  }

  /** Whether a shrimp at (x, y), facing `heading`, brushes the open tentacles with its head. */
  touchedBy(x: number, y: number, heading: number, bl: number): boolean {
    if (!this.open) return false;
    const headX = x + Math.cos(heading) * this.tuning.head * bl;
    const headY = y + Math.sin(heading) * this.tuning.head * bl;
    return Math.hypot(headX - this.x, headY - this.y) <= this.tuning.reach * bl;
  }

  /** Brushed: it folds shut, and stays shut a while. */
  brushed(): void {
    this.shutLeft = this.tuning.shut;
  }

  step(dt: number): void {
    const t = this.tuning;
    if (this.shutLeft > 0) {
      this.shutLeft = Math.max(0, this.shutLeft - dt);
      this.openness = Math.max(0, this.openness - dt / t.close);
    } else {
      this.openness = Math.min(1, this.openness + dt / t.open);
    }
  }
}

/** Which antenna is on the anemone's side of a shrimp facing `heading`. */
export function sideToward(x: number, y: number, heading: number, to: Point): Side {
  const toward = Math.atan2(to.y - y, to.x - x);
  const turn = Math.atan2(Math.sin(toward - heading), Math.cos(toward - heading));
  return turn >= 0 ? 1 : -1;
}

export type StingPhase = 'none' | 'touch' | 'rub' | 'sore';

/** The sting on one shrimp, through its four steps. */
export class Stung {
  phase: StingPhase = 'none';
  /** The touched antenna. */
  side: Side = 1;
  /** The anemones that stung it in this visit, by id, with where they are. */
  readonly marks = new Map<string, Point>();
  private left = 0;

  constructor(private readonly tuning: StingTuning) {}

  /** It may be stung again only once the rubbing is done. */
  get mayBeStung(): boolean {
    return this.phase === 'none' || this.phase === 'sore';
  }

  /** Touched by this anemone, on this side. */
  start(anemone: { id: string; x: number; y: number }, side: Side): void {
    this.phase = 'touch';
    this.side = side;
    this.left = this.tuning.touch;
    this.marks.set(anemone.id, { x: anemone.x, y: anemone.y });
  }

  /**
   * One step. `walking`: the shrimp moves under its own steering, which pauses
   * the rubbing. Returns the phase begun on this step, or null.
   */
  step(dt: number, walking: boolean): StingPhase | null {
    const t = this.tuning;
    switch (this.phase) {
      case 'none':
        return null;
      case 'touch':
        this.left -= dt;
        if (this.left > 0) return null;
        this.phase = 'rub';
        this.left = t.rub;
        return 'rub';
      case 'rub':
        if (!walking) this.left -= dt;
        if (this.left > 0) return null;
        this.phase = 'sore';
        this.left = t.sore;
        return 'sore';
      case 'sore':
        this.left -= dt;
        if (this.left > 0) return null;
        this.phase = 'none';
        return 'none';
    }
  }

  /** The antenna is drawn through the front legs now: rubbing, and keeping still. */
  rubbing(walking: boolean): boolean {
    return this.phase === 'rub' && !walking;
  }

  /** Share of its speed the shrimp keeps. */
  get speed(): number {
    return this.phase === 'rub' ? this.tuning.rubSpeed : 1;
  }

  /** Rubbing or holding the antenna low: fear does not fall below its floor. */
  get sore(): boolean {
    return this.phase === 'rub' || this.phase === 'sore';
  }

  /** Share of its own steering kept near the anemones that stung it. */
  keep(x: number, y: number, axis: Point, bl: number): number {
    return slowToward([...this.marks.values()], x, y, axis, bl, this.tuning);
  }
}

/**
 * How much of a steering direction is kept near places that hurt: steered
 * straight at one within `near` BL, it loses `slow`; across it, nothing.
 */
export function slowToward(
  marks: readonly Point[],
  x: number,
  y: number,
  axis: Point,
  bl: number,
  tuning: Pick<StingTuning, 'near' | 'slow'>,
): number {
  const length = Math.hypot(axis.x, axis.y);
  if (length < 1e-6) return 1;
  let keep = 1;
  for (const mark of marks) {
    const dx = mark.x - x;
    const dy = mark.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance > tuning.near * bl || distance < 1e-6) continue;
    const toward = (axis.x * dx + axis.y * dy) / (length * distance);
    if (toward > 0) keep = Math.min(keep, 1 - tuning.slow * toward);
  }
  return keep;
}

/**
 * A steering direction with the part toward places that hurt taken out, for a
 * shrimp of the shoal that keeps away (doc 18: "keeps away afterwards").
 */
export function steerClear(
  marks: readonly Point[],
  x: number,
  y: number,
  axis: Point,
  bl: number,
  near: number,
): Point {
  let out = { x: axis.x, y: axis.y };
  for (const mark of marks) {
    const dx = mark.x - x;
    const dy = mark.y - y;
    const distance = Math.hypot(dx, dy);
    if (distance > near * bl || distance < 1e-6) continue;
    const ux = dx / distance;
    const uy = dy / distance;
    const toward = out.x * ux + out.y * uy;
    if (toward > 0) out = { x: out.x - toward * ux, y: out.y - toward * uy };
  }
  return out;
}
