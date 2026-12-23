/**
 * Danger remembered (doc 10, "Danger memory"; T205): the places where a
 * predator stood or struck, each kept a while after the last time. The
 * player sees them with Sense, and the other shrimp keep away from them.
 * Nothing here knows about the engine.
 */

import type { Point } from '../movement/collision';
import type { ThreatEvent } from './ThreatDirector';

export interface DangerMemoryTuning {
  /** Seconds a place is remembered, from the last time danger was there. */
  seconds: number;
  /** BL. Danger again this close to a place already remembered is the same place. */
  same: number;
}

/** A place where danger was. */
export interface DangerMark extends Point {
  id: string;
}

interface Kept extends DangerMark {
  left: number;
}

export class DangerMemory {
  private kept: Kept[] = [];
  private made = 0;

  constructor(
    private readonly tuning: DangerMemoryTuning,
    private readonly bl: number,
  ) {}

  /** The places remembered now, the oldest first. */
  get marks(): readonly DangerMark[] {
    return this.kept;
  }

  /**
   * One step of time, with what the threat did on it. `standing` is where a
   * predator stands now, or null. A strike and a charge both count where they
   * passed, whether they landed or not.
   */
  step(dt: number, events: readonly ThreatEvent[], standing: Point | null): void {
    if (this.kept.length > 0) {
      for (const mark of this.kept) mark.left -= dt;
      if (this.kept.some((mark) => mark.left <= 0)) {
        this.kept = this.kept.filter((mark) => mark.left > 0);
      }
    }
    if (standing) this.remember(standing);
    for (const event of events) if (event.type === 'strike') this.remember(event);
  }

  /** Danger was here: a new place, or one already known, whose time starts again. */
  private remember({ x, y }: Point): void {
    const reach = this.tuning.same * this.bl;
    const known = this.kept.find((mark) => Math.hypot(mark.x - x, mark.y - y) <= reach);
    if (known) {
      known.left = this.tuning.seconds;
      return;
    }
    this.made += 1;
    this.kept.push({ id: `danger.${this.made}`, x, y, left: this.tuning.seconds });
  }
}
