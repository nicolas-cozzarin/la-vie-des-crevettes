/**
 * The shrimp that run ahead of the net (doc 10, "The net"; D63, T332). They
 * come out of the dark before it, tire, turn and flip away, and the wall of
 * dust comes over them. What becomes of them is never shown: one is taken
 * away only once nothing of it can be seen. Some run out past the side
 * edges: the way out. In gentle mode, all of them do. Nothing here knows
 * about the engine.
 */

import { rotateToward } from '../movement/angles';
import type { Net } from './net';

export interface RunnerTuning {
  /** How many come. */
  count: number;
  /** Seconds after the hull in which they come, and BL from the player: out of view. */
  from: readonly [number, number];
  beyond: number;
  /** BL either side of the player in which they run, and beside her in which none does: not over her. */
  wide: number;
  apart: number;
  /** BL per second, fresh and tired, and the seconds they stay fresh. */
  fresh: number;
  tired: number;
  stamina: readonly [number, number];
  /** A tail flip: BL from the dust at which one is made, how far it throws, for how long, how many, and the rest between. */
  flip: { near: number; far: number; lasts: number; most: number; rest: number };
  /** The share that make for the side, and how steeply, in radians. */
  aside: number;
  slant: number;
}

export interface Runner {
  x: number;
  y: number;
  heading: number;
  mode: 'swim' | 'dart';
  /** 0 to 1, times a grown one's length. */
  size: number;
  /** How much of it is seen through the dust, 0 to 1. */
  seen: number;
  /** Seconds since it came, for its pictures. */
  time: number;
}

interface Running extends Runner {
  /** Seconds until it comes. */
  wait: number;
  /** Seconds it stays fresh. */
  breath: number;
  /** -1 up or 1 down for one that makes for the side, else 0. */
  side: -1 | 0 | 1;
  flips: number;
  flipping: number;
  rest: number;
}

export class Runners {
  private readonly waiting: Running[] = [];
  private readonly running: Running[] = [];
  /** How many the dust has come over. */
  lost = 0;

  constructor(
    private readonly tuning: RunnerTuning,
    private readonly bl: number,
    private readonly net: Net,
    /** BL across the net's strip. */
    private readonly across: number,
    player: { x: number; y: number },
    random: () => number,
    gentle: boolean,
  ) {
    const between = ([a, b]: readonly [number, number]): number => a + random() * (b - a);
    const half = (across / 2 - 0.6) * bl;
    for (let index = 0; index < tuning.count; index++) {
      // Spread over the width of the view, so that none runs through another.
      const place = (index + 0.2 + random() * 0.6) / tuning.count;
      const off = place * 2 - 1;
      const beside = tuning.apart + Math.abs(off) * (tuning.wide - tuning.apart);
      const y = player.y + Math.sign(off) * beside * bl;
      const aside = gentle || random() < tuning.aside;
      this.waiting.push({
        x: player.x - net.way * (tuning.beyond + random() * 1.2) * bl,
        y: Math.max(net.lane - half, Math.min(net.lane + half, y)),
        heading: net.way > 0 ? 0 : Math.PI,
        mode: 'swim',
        size: 0.55 + random() * 0.35,
        seen: 1,
        time: random() * 2,
        wait: between(tuning.from),
        breath: between(tuning.stamina),
        side: aside ? (y < player.y ? -1 : 1) : 0,
        flips: 0,
        flipping: 0,
        rest: 0,
      });
    }
  }

  /** Those that have come and are still there. */
  get list(): readonly Runner[] {
    return this.running;
  }

  get done(): boolean {
    return this.waiting.length === 0 && this.running.length === 0;
  }

  /** One step. `seen` says how much shows through the dust at a point, `inView` whether the view reaches it. */
  step(
    dt: number,
    seen: (x: number, y: number) => number,
    inView: (x: number, y: number) => boolean,
  ): void {
    for (let index = this.waiting.length - 1; index >= 0; index--) {
      const one = this.waiting[index] as Running;
      one.wait -= dt;
      if (one.wait > 0) continue;
      this.waiting.splice(index, 1);
      // The view may have come to where it was to come from: then it does not.
      if (!inView(one.x, one.y)) this.running.push(one);
    }
    for (let index = this.running.length - 1; index >= 0; index--) {
      const one = this.running[index] as Running;
      this.move(one, dt);
      // Once some of it is lost in the dust, no more of it is seen again.
      one.seen = Math.min(one.seen, seen(one.x, one.y));
      const passed = !inView(one.x, one.y) && one.time > 4;
      if (one.seen > 0 && !passed) continue;
      if (one.seen <= 0) this.lost += 1;
      this.running.splice(index, 1);
    }
  }

  private move(one: Running, dt: number): void {
    const { tuning, bl, net } = this;
    one.time += dt;
    one.breath -= dt;
    one.rest = Math.max(0, one.rest - dt);
    const ahead = net.way > 0 ? 0 : Math.PI;
    if (one.flipping > 0) {
      // Tail first, away from the net, faster than the eye follows.
      one.flipping = Math.max(0, one.flipping - dt);
      const speed = (tuning.flip.far / tuning.flip.lasts) * bl;
      one.x -= Math.cos(one.heading) * speed * dt;
      one.y -= Math.sin(one.heading) * speed * dt;
      if (one.flipping === 0) one.mode = 'swim';
      return;
    }
    const gap = net.front === null ? Infinity : ((one.x - net.front) * net.way) / bl;
    const clear = Math.abs(one.y - net.lane) > (this.across / 2) * bl;
    if (
      gap <= tuning.flip.near &&
      !clear &&
      one.side === 0 &&
      one.rest === 0 &&
      one.flips < tuning.flip.most
    ) {
      one.flips += 1;
      one.flipping = tuning.flip.lasts;
      one.rest = tuning.flip.rest;
      one.mode = 'dart';
      // It turns to face what comes, and is thrown the other way.
      one.heading = ahead + Math.PI + (one.y > net.lane ? -0.25 : 0.25) * net.way;
      return;
    }
    // Along the net's way, or slanting out to the side. Each weaves a little.
    const slant = one.side * tuning.slant * net.way;
    const weave = Math.sin(one.time * 3.1 + one.size * 20) * 0.16;
    one.heading = rotateToward(one.heading, ahead + slant + weave, 9 * dt);
    const fresh = one.side !== 0 || one.breath > 0;
    const speed = (fresh ? tuning.fresh : tuning.tired) * bl;
    one.x += Math.cos(one.heading) * speed * dt;
    one.y += Math.sin(one.heading) * speed * dt;
  }
}
