import { describe, expect, it } from 'vitest';
import { otherLifeOffered, PartClock, partAfter } from '../../src/core/farm/farmLife';
import { TankMotion } from '../../src/core/farm/tankMotion';
import { FARM } from '../../src/data/tuning';

describe('the other life, its parts (release 1.1)', () => {
  it('goes from the tank to the bag to the pond, and then back to the title', () => {
    expect(partAfter('tank')).toBe('bag');
    expect(partAfter('bag')).toBe('pond');
    expect(partAfter('pond')).toBeNull();
  });

  it('is offered once a life has ended in spawning, and only while open', () => {
    expect(otherLifeOffered(1, true)).toBe(false);
    expect(otherLifeOffered(2, true)).toBe(true);
    expect(otherLifeOffered(5, false)).toBe(false);
  });

  it("a part's clock ends once, at its length", () => {
    const clock = new PartClock(2);
    expect(clock.step(1.5)).toBe(false);
    expect(clock.through).toBeCloseTo(0.75, 5);
    expect(clock.step(1)).toBe(true);
    expect(clock.step(1)).toBe(false);
    expect(clock.over).toBe(true);
  });
});

describe('swimming in the tank (T152)', () => {
  const room = { x: 0, y: 0, r: 500 };

  it('goes the way the keys push, and turns toward it', () => {
    const motion = new TankMotion(FARM.tank.swim, 0, 0);
    for (let step = 0; step < 60; step++) motion.step(1 / 30, { x: 0, y: 1 }, room);
    expect(motion.y).toBeGreaterThan(50);
    expect(Math.abs(motion.x)).toBeLessThan(1);
    expect(motion.heading).toBeCloseTo(Math.PI / 2, 1);
  });

  it('never passes the wall, whichever way it swims', () => {
    for (const [x, y] of [
      [1, 0],
      [-1, 0.5],
      [0.3, -1],
    ] as const) {
      const motion = new TankMotion(FARM.tank.swim, 0, 0);
      for (let step = 0; step < 30 * 20; step++) motion.step(1 / 30, { x, y }, room);
      expect(Math.hypot(motion.x, motion.y)).toBeLessThanOrEqual(room.r + 1e-6);
      expect(motion.atWall(room, 2)).toBe(true);
    }
  });

  it('is slower in the cold', () => {
    const warm = new TankMotion(FARM.tank.swim, 0, 0);
    const cold = new TankMotion(FARM.tank.swim, 0, 0);
    for (let step = 0; step < 30; step++) {
      warm.step(1 / 30, { x: 1, y: 0 }, room);
      cold.step(1 / 30, { x: 1, y: 0 }, room, FARM.bag.cold);
    }
    expect(cold.x).toBeLessThan(warm.x * 0.6);
  });
});
