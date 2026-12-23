import { describe, expect, it } from 'vitest';
import { caveWall, darkAt, underRock, type Cave } from '../../src/core/coast/cave';
import { Cucumber, WAVERS, type Round } from '../../src/core/coast/cucumber';
import { CAVE, CUCUMBER, DAY, MOTION } from '../../src/data/tuning';

const BL = 100;

describe('a cave under a great rock (T230)', () => {
  const cave: Cave = { x: 0, y: 0, r: 700, doors: [0, Math.PI / 2] };
  const shut: Cave = { ...cave, doors: [] };

  it('is shut by its stones all the way round, but for its doors', () => {
    const gaps = (stones: { x: number; y: number }[]) => {
      const angles = stones.map(({ x, y }) => Math.atan2(y, x)).sort((a, b) => a - b);
      return angles
        .map((angle, index) => (angles[index + 1] ?? (angles[0] ?? 0) + 2 * Math.PI) - angle)
        .map((turn) => turn * cave.r - 2 * CAVE.stone);
    };
    // Stones that overlap leave no gap at all.
    expect(Math.max(...gaps(caveWall(shut, [shut], CAVE)))).toBeLessThan(0);
    const open = gaps(caveWall(cave, [cave], CAVE)).filter((gap) => gap > 0);
    expect(open.length).toBe(2);
    // Wide enough for several shrimp side by side.
    for (const gap of open) expect(gap).toBeGreaterThanOrEqual(CAVE.door - 30);
  });

  it('opens into the cave beside it', () => {
    const other: Cave = { x: 1100, y: 0, r: 700, doors: [] };
    const stones = [
      ...caveWall(shut, [shut, other], CAVE),
      ...caveWall(other, [shut, other], CAVE),
    ];
    // Straight from one middle to the other, nothing is in the way.
    for (const { x, y } of stones) {
      if (x > 0 && x < 1100) expect(Math.abs(y) - CAVE.stone).toBeGreaterThan(MOTION.radius * BL);
    }
  });

  it('is dark inside, open outside, and grows dark on the way in', () => {
    const edge = CAVE.edge * BL;
    expect(darkAt([cave], 0, 0, edge)).toBe(1);
    expect(darkAt([cave], 800, 0, edge)).toBe(0);
    const half = darkAt([cave], 700 - edge / 2, 0, edge);
    expect(half).toBeCloseTo(0.5);
    expect(darkAt([], 0, 0, edge)).toBe(0);
  });

  it('has the light of night by day, no moon, and no light play', () => {
    const noon = { dusk: 0, night: 0, caustics: 1, plankton: 0 };
    expect(underRock(noon, 1, DAY.night)).toEqual({
      dusk: 0,
      night: DAY.night,
      caustics: 0,
      plankton: 0,
      moon: 0,
    });
    const midnight = { dusk: 0, night: DAY.night, caustics: 0, plankton: 1 };
    expect(underRock(midnight, 1, DAY.night)).toEqual({ ...midnight, moon: 0 });
    expect(underRock(midnight, 0, DAY.night)).toEqual({ ...midnight, moon: DAY.night });
  });
});

describe('the sea cucumber (T231)', () => {
  const round: Round = { x: 500, y: 500, r: 300, from: 1, way: 1 };

  it('creeps on without a stop, far slower than a walk, and stays on its round', () => {
    const one = new Cucumber(round, BL, CUCUMBER);
    let before = { x: one.x, y: one.y };
    for (let now = 0; now < 300; now += 0.5) {
      one.step(0.5);
      const by = Math.hypot(one.x - before.x, one.y - before.y) / 0.5 / BL;
      expect(by).toBeGreaterThan(CUCUMBER.creeps * 0.6);
      expect(by).toBeLessThan(MOTION.walkSpeed * 0.1);
      const away = Math.hypot(one.x - round.x, one.y - round.y);
      expect(away).toBeGreaterThanOrEqual(round.r * (1 - WAVERS) - 1);
      expect(away).toBeLessThanOrEqual(round.r * (1 + WAVERS) + 1);
      before = { x: one.x, y: one.y };
    }
  });

  it('leaves heaps of sand along the way it came, the freshest at its hind end', () => {
    const one = new Cucumber(round, BL, CUCUMBER);
    expect(one.trail.length).toBe(CUCUMBER.heaps);
    let left = 0;
    for (let now = 0; now < 60; now += 0.1) {
      const oldest = one.trail.at(-1);
      if (!one.step(0.1)) continue;
      left += 1;
      expect(one.trail).not.toContain(oldest);
      const fresh = one.trail[0] ?? { x: 0, y: 0 };
      const behind = Math.hypot(fresh.x - one.x, fresh.y - one.y) / BL;
      expect(behind).toBeGreaterThan(CUCUMBER.behind * 0.75);
      expect(behind).toBeLessThan(CUCUMBER.behind * 1.25);
      // Behind it, not in front.
      const ahead =
        (fresh.x - one.x) * Math.cos(one.heading) + (fresh.y - one.y) * Math.sin(one.heading);
      expect(ahead).toBeLessThan(0);
    }
    expect(left).toBe(Math.floor((60 * CUCUMBER.creeps) / CUCUMBER.apart + 1e-6));
    expect(one.trail.length).toBe(CUCUMBER.heaps);
  });

  it('goes the other way round on a coast turned round', () => {
    const one = new Cucumber(round, BL, CUCUMBER);
    const turned = new Cucumber(
      { ...round, x: 1000 - round.x, from: Math.PI - round.from, way: -1 },
      BL,
      CUCUMBER,
    );
    for (let now = 0; now < 40; now++) {
      one.step(1);
      turned.step(1);
      expect(turned.x).toBeCloseTo(1000 - one.x);
      expect(turned.y).toBeCloseTo(one.y);
    }
  });
});
