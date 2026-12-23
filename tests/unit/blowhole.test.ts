import { describe, expect, it } from 'vitest';
import { Blowhole } from '../../src/core/world/blowhole';
import { seededRandom } from '../../src/core/random';

const tuning = {
  from: 0.5,
  every: [4, 6] as const,
  lasts: 2,
  push: 0.5,
  shove: 3,
  reach: 4,
};

/** The seconds at which it blows, over a stretch of time at one level of the tide. */
function bursts(level: number, seconds: number): number[] {
  const hole = new Blowhole({ x: 0, y: 0 }, tuning, seededRandom(5));
  const at: number[] = [];
  for (let now = 0; now < seconds; now += 0.1) if (hole.step(0.1, level)) at.push(now);
  return at;
}

describe('the blowhole (T222)', () => {
  it('blows again and again while the sea stands high, and not while it is low', () => {
    const times = bursts(1, 60);
    expect(times.length).toBeGreaterThan(5);
    for (let index = 1; index < times.length; index++) {
      const gap = (times[index] as number) - (times[index - 1] as number);
      expect(gap).toBeGreaterThanOrEqual(tuning.every[0]);
      expect(gap).toBeLessThanOrEqual(tuning.every[1] + tuning.lasts + 0.3);
    }
    expect(bursts(0.4, 60)).toEqual([]);
  });

  it('pushes outward, harder close by, and only at the start of a burst', () => {
    const hole = new Blowhole({ x: 0, y: 0 }, tuning, seededRandom(5));
    expect(hole.push(100, 0, 100)).toEqual({ x: 0, y: 0 });
    while (!hole.step(0.1, 1));
    const near = hole.push(100, 0, 100);
    const far = hole.push(300, 0, 100);
    expect(near.x).toBeGreaterThan(far.x);
    expect(far.x).toBeGreaterThan(0);
    expect(hole.push(-100, 0, 100).x).toBeLessThan(0);
    expect(hole.push(500, 0, 100)).toEqual({ x: 0, y: 0 });
    hole.step(1.2, 1);
    expect(hole.push(100, 0, 100)).toEqual({ x: 0, y: 0 });
    expect(hole.burst).toBeCloseTo(0.6);
  });
});
