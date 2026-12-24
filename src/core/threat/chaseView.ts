/**
 * What the view does while the hunting fish is about (doc 10, "The hunting
 * fish"; T318): it draws back a little as the fish circles and more as it
 * gives chase, and looks a little toward it, so that whoever flees can see
 * what follows. Nothing here knows about the engine.
 */

import type { Point } from '../movement/collision';

export interface ChaseViewTuning {
  /** The view's zoom, as a share of the usual one: during the visit, and in a chase. */
  visit: number;
  chase: number;
  /** Seconds to draw back, and to come close again. */
  out: number;
  back: number;
  /** In a chase it looks this share of the way toward the fish, and this many BL at most. */
  lean: number;
  leanMost: number;
}

export interface ChaseSight {
  /** The fish while its visit can be seen, or null. */
  fish: Point | null;
  chasing: boolean;
  /** Reduced motion: the view stays as near as it was. */
  steady: boolean;
}

export class ChaseView {
  zoom = 1;
  readonly lean = { x: 0, y: 0 };

  constructor(
    private readonly tuning: ChaseViewTuning,
    private readonly bl: number,
  ) {}

  step(dt: number, from: Point, sight: ChaseSight): void {
    const t = this.tuning;
    const { fish, chasing, steady } = sight;
    const want = !fish || steady ? 1 : chasing ? t.chase : t.visit;
    const time = want < this.zoom ? t.out : t.back;
    const ease = 1 - Math.exp(-dt / time);
    this.zoom += (want - this.zoom) * ease;
    let x = 0;
    let y = 0;
    if (fish && chasing) {
      const dx = (fish.x - from.x) * t.lean;
      const dy = (fish.y - from.y) * t.lean;
      const most = t.leanMost * this.bl;
      const share = Math.min(1, most / Math.max(1, Math.hypot(dx, dy)));
      x = dx * share;
      y = dy * share;
    }
    this.lean.x += (x - this.lean.x) * ease;
    this.lean.y += (y - this.lean.y) * ease;
  }
}
