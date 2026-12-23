/**
 * What the net leaves on the bed (doc 10, "The net"; T250): a strip of swept
 * sand between two furrows, from the edge of the place it came in by to its
 * back edge, and on to the far edge once it is out of sight. The strip stays
 * for the whole visit. Nothing here knows about the engine.
 */

import type { Net } from './net';

export interface NetTrailTuning {
  /** BL across the strip, from furrow to furrow: as wide as the grid. */
  across: number;
  /** BL per second the strip grows once the net is out of sight. */
  speed: number;
  /** BL beyond a furrow from which a shrimp still comes upon it. */
  near: number;
}

/** One pass of a net: the strip it left, along x from `from` to `to`. */
export interface NetPass {
  readonly way: 1 | -1;
  /** The y of the middle of the strip. */
  readonly lane: number;
  readonly from: number;
  to: number;
}

export class NetTrail {
  readonly passes: NetPass[] = [];
  /** The net that is leaving the last strip. */
  private net: Net | null = null;

  constructor(
    private readonly tuning: NetTrailTuning,
    private readonly bl: number,
    private readonly bounds: { w: number },
  ) {}

  /** A net that passed before this visit, right across the place. */
  passedBefore(lane: number, way: 1 | -1): void {
    this.passes.push({ way, lane, from: this.start(way), to: this.start(way === 1 ? -1 : 1) });
  }

  /** One step, with the net that is about, if there is one. */
  step(dt: number, net: Net | null): void {
    const back = net?.back ?? null;
    if (net && back !== null) {
      if (this.net !== net) {
        this.net = net;
        const from = this.start(net.way);
        this.passes.push({ way: net.way, lane: net.lane, from, to: from });
      }
      const pass = this.passes[this.passes.length - 1];
      if (pass) pass.to = this.inside(back);
      return;
    }
    // Out of sight, each net goes on to the far edge.
    this.net = null;
    for (const pass of this.passes) {
      pass.to = this.inside(pass.to + pass.way * this.tuning.speed * this.bl * dt);
    }
  }

  /** Whether (x, y) is on a strip, or close enough to one of its furrows to come upon it. */
  isOn(x: number, y: number): boolean {
    const reach = (this.tuning.across / 2 + this.tuning.near) * this.bl;
    return this.passes.some(
      ({ lane, from, to }) =>
        Math.abs(y - lane) <= reach && x >= Math.min(from, to) && x <= Math.max(from, to),
    );
  }

  /** The edge of the place a net going this way comes in by. */
  private start(way: 1 | -1): number {
    return way > 0 ? 0 : this.bounds.w;
  }

  private inside(x: number): number {
    return Math.max(0, Math.min(this.bounds.w, x));
  }
}
