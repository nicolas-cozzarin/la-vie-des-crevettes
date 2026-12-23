import { describe, expect, it } from 'vitest';
import { FarCall } from '../../src/core/coast/farCall';
import { wellPush } from '../../src/core/coast/well';
import { overBed } from '../../src/core/movement/openWater';
import { seededRandom } from '../../src/core/random';
import { FAR_CALL, MOTION, WELL } from '../../src/data/tuning';

describe('cold water welling up (T233)', () => {
  const well = { x: 0, y: 0, r: 1000 };

  it('carries outward, most half way out, and not at all in the middle or beyond', () => {
    expect(wellPush([well], 0, 0, 90)).toEqual({ x: 0, y: 0 });
    expect(wellPush([well], 1000, 0, 90)).toEqual({ x: 0, y: 0 });
    const half = wellPush([well], 0, -500, 90);
    expect(half.x).toBeCloseTo(0);
    expect(half.y).toBeCloseTo(-90);
    for (const away of [100, 300, 700, 900]) {
      const push = wellPush([well], away, 0, 90).x;
      expect(push).toBeGreaterThan(0);
      expect(push).toBeLessThan(90);
    }
  });

  it('is weaker than a walk, so nobody is kept out of it or in it', () => {
    expect(WELL.strong).toBeLessThan(MOTION.walkSpeed * 0.75);
  });
});

describe('the long call over the deep (T234)', () => {
  it('waits for whoever stays, and then is far between', () => {
    const call = new FarCall(FAR_CALL, seededRandom(4));
    for (let now = 0; now < 300; now++) expect(call.step(1, false)).toBe(false);
    const heard: number[] = [];
    for (let now = 0; now < 600; now += 0.5) if (call.step(0.5, true)) heard.push(now);
    expect(heard[0]).toBeCloseTo(FAR_CALL.first - 0.5);
    expect(heard.length).toBeGreaterThanOrEqual(5);
    for (const [index, at] of heard.entries()) {
      const before = heard[index - 1];
      if (before !== undefined) expect(at - before).toBeGreaterThanOrEqual(FAR_CALL.every[0]);
    }
  });
});

describe('a bed with lobes (T233)', () => {
  const bed = {
    zone: { x: 1000, y: 0, w: 1000, h: 1000 },
    lobes: [{ x: 300, y: 500, r: 100 }],
    fade: 200,
  };

  it('lies under its zone and under each lobe, and fades from both', () => {
    expect(overBed(bed, 1500, 500)).toBe(1);
    expect(overBed(bed, 300, 420)).toBe(1);
    expect(overBed(bed, 500, 500)).toBeCloseTo(0.5);
    expect(overBed(bed, 700, 500)).toBe(0);
    // Between the two, whichever is nearer.
    expect(overBed(bed, 900, 500)).toBeCloseTo(0.5);
  });
});
