import { describe, expect, it } from 'vitest';
import { Arm, armLine, type Felt } from '../../src/core/coast/arm';
import { Gardener } from '../../src/core/coast/gardener';
import { Lobster } from '../../src/core/coast/lobster';
import { seededRandom } from '../../src/core/random';
import { ARM, GARDENER, LOBSTER, MOTION } from '../../src/data/tuning';

const BL = 100;
const DT = 0.05;

describe('the gardener fish (T226)', () => {
  const lawn = { x: 0, y: 0, r: 250 };
  const far = { x: 3000, y: 0 };

  it('stays over its lawn, but for its errands', () => {
    const fish = new Gardener(lawn, BL, GARDENER, seededRandom(1));
    let errands = 0;
    let before = fish.part;
    let alone = 0;
    for (let now = 0; now < 200; now += DT) {
      expect(fish.step(DT, far)).toBe(false);
      if (fish.part === 'errand' && before !== 'errand') errands += 1;
      before = fish.part;
      if (Math.hypot(fish.x, fish.y) > lawn.r + BL) alone += DT;
      expect(Math.hypot(fish.x, fish.y)).toBeLessThanOrEqual(lawn.r + (GARDENER.far + 0.1) * BL);
    }
    expect(errands).toBeGreaterThanOrEqual(4);
    // Long enough for a meal of turf each time.
    expect(alone / errands).toBeGreaterThan(5);
  });

  it('bumps a visitor off its lawn, one bump after another, and never follows it', () => {
    const fish = new Gardener(lawn, BL, GARDENER, seededRandom(2));
    const visitor = { x: 60, y: 20 };
    let bumps = 0;
    for (let now = 0; now < 12; now += DT) {
      if (fish.step(DT, visitor)) bumps += 1;
      visitor.x += fish.push.x * DT;
      visitor.y += fish.push.y * DT;
    }
    expect(bumps).toBeGreaterThanOrEqual(2);
    expect(bumps).toBeLessThanOrEqual(5);
    // Off the lawn, by the side it was on.
    expect(Math.hypot(visitor.x, visitor.y)).toBeGreaterThan(lawn.r);
    expect(visitor.x).toBeGreaterThan(0);
    // It is home again, and done.
    expect(fish.part).not.toBe('dashes');
    expect(fish.push).toEqual({ x: 0, y: 0 });
  });

  it('leaves its lawn alone while it is on an errand', () => {
    const fish = new Gardener(lawn, BL, GARDENER, seededRandom(3));
    const waiting = { x: lawn.r + 2 * BL, y: 0 };
    for (let now = 0; now < 60 && !fish.away; now += DT) fish.step(DT, waiting);
    expect(fish.away).toBe(true);
    // It goes off on the far side of its lawn.
    let grazed = 0;
    while (fish.away) {
      expect(fish.step(DT, { x: 0, y: 0 })).toBe(false);
      grazed += DT;
    }
    expect(grazed).toBeGreaterThan(GARDENER.errand[0] - 0.2);
    let bumped = false;
    for (let now = 0; now < 6 && !bumped; now += DT) bumped = fish.step(DT, { x: 0, y: 0 });
    expect(bumped).toBe(true);
  });
});

describe("the octopus's arm (T227)", () => {
  const den = { x: 0, y: 0 };
  function watch(felt: (seconds: number) => Felt, seconds = 20) {
    const arm = new Arm(den, BL, ARM);
    let touches = 0;
    let furthest = 0;
    let first: number | null = null;
    for (let now = 0; now < seconds; now += DT) {
      if (arm.step(DT, felt(now))) {
        touches += 1;
        first ??= now;
      }
      furthest = Math.max(furthest, arm.out);
    }
    return { touches, furthest, first, arm };
  }

  it('comes into a shelter near its den, touches, and draws back', () => {
    const { touches, first, arm } = watch(() => ({ x: 400, y: 0, tucked: true }), 9);
    expect(touches).toBe(1);
    // Time enough to see it come.
    expect(first).toBeGreaterThan(ARM.waits + 2);
    expect(arm.part).not.toBe('comes');
  });

  it('leaves a shelter further off alone, and whoever is in the open', () => {
    const out = (ARM.reach + 0.5) * BL;
    expect(watch(() => ({ x: out, y: 0, tucked: true })).furthest).toBe(0);
    const open = (ARM.near + 0.5) * BL;
    expect(watch(() => ({ x: open, y: 0, tucked: false })).furthest).toBe(0);
  });

  it('comes out for whoever stays close to the den', () => {
    const close = (ARM.near - 0.5) * BL;
    expect(watch(() => ({ x: close, y: 0, tucked: false })).touches).toBeGreaterThan(0);
  });

  it('loses whoever leaves, feels about, and goes home', () => {
    const { touches, furthest, arm } = watch((now) =>
      now < ARM.waits + 1 ? { x: 400, y: 0, tucked: true } : { x: 700, y: 300, tucked: false },
    );
    expect(touches).toBe(0);
    expect(furthest).toBeGreaterThan(BL);
    expect(furthest).toBeLessThanOrEqual((ARM.reach + 0.6) * BL);
    expect(arm.part).toBe('home');
    expect(arm.out).toBe(0);
  });

  it('is slower than a walk, so that there is always time to leave', () => {
    expect(ARM.comes).toBeLessThan(MOTION.walkSpeed * 0.9);
  });

  it('is drawn from the den to its tip, its thin end first', () => {
    const line = armLine(den, { x: 280, y: 0 }, 560, 3, 40, 21);
    expect(line).toHaveLength(21);
    expect(line[20]?.x).toBeCloseTo(280);
    expect(line[20]?.y).toBeCloseTo(0);
    // The half still inside stays at the mouth, and no two points are the same.
    expect(Math.abs(line[9]?.x ?? 99)).toBeLessThan(1);
    line.slice(1).forEach((point, index) => {
      const before = line[index] ?? point;
      expect(Math.hypot(point.x - before.x, point.y - before.y)).toBeGreaterThan(0);
    });
  });
});

describe('the spiny lobster (T228)', () => {
  it('turns its antennae to what comes, each to its own side again after', () => {
    const lobster = new Lobster(LOBSTER);
    for (let now = 0; now < 3; now += DT) lobster.step(DT, 3, 0.8, false);
    expect(lobster.antennae[0]).toBeGreaterThan(0.4);
    expect(lobster.antennae[1]).toBeGreaterThan(0.6);
    for (let now = 0; now < 4; now += DT) lobster.step(DT, 20, 0.8, false);
    expect(lobster.antennae[0]).toBeLessThan(0);
    expect(lobster.antennae[1]).toBeGreaterThan(0);
  });

  it('rasps when something is close or a hunter is about, with a rest between', () => {
    const count = (gap: number, hunted: boolean) => {
      const lobster = new Lobster(LOBSTER);
      let rasps = 0;
      for (let now = 0; now < 20; now += DT) if (lobster.step(DT, gap, 0, hunted)) rasps += 1;
      return rasps;
    };
    expect(count(1.5, false)).toBe(3);
    expect(count(6, true)).toBe(3);
    expect(count(6, false)).toBe(0);
  });
});
