import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { SiltField, type SiltShrimp } from '../../src/core/world/silt';
import { SILT } from '../../src/data/tuning';

const BL = 100;
const STILL = () => ({ vx: 0, vy: 0 });
const shrimp = (over: Partial<SiltShrimp> = {}): SiltShrimp => ({
  x: 0,
  y: 0,
  heading: 0,
  mode: 'rest',
  burrowDepth: 0,
  ...over,
});

describe('silt stirred from the bed (section 11 of the plan; T141)', () => {
  it('walking lifts a puff every stride, under the legs, one side then the other', () => {
    const field = new SiltField(SILT, BL, seededRandom(1));
    field.step(0.1, shrimp(), STILL);
    let x = 0;
    for (let step = 0; step < 40; step++) {
      x += 5;
      field.step(0.02, shrimp({ x, mode: 'walk' }), STILL);
    }
    // 200 px walked, a puff every 45.
    expect(field.puffs).toHaveLength(Math.floor(200 / (SILT.stride * BL)));
    const [first, second] = field.puffs;
    expect(Math.sign(first?.y ?? 0)).toBe(-Math.sign(second?.y ?? 0));
    expect(Math.abs(first?.y ?? 0)).toBeCloseTo(SILT.side * BL, 5);
  });

  it('swimming, resting and gliding lift nothing', () => {
    const field = new SiltField(SILT, BL, seededRandom(2));
    let x = 0;
    for (const mode of ['swim', 'rest', 'glide']) {
      for (let step = 0; step < 40; step++) {
        x += 5;
        field.step(0.02, shrimp({ x, mode }), STILL);
      }
    }
    expect(field.puffs).toHaveLength(0);
  });

  it('digging in raises a cloud along the body, coming out a smaller one', () => {
    const field = new SiltField(SILT, BL, seededRandom(3));
    field.step(0.1, shrimp(), STILL);
    field.step(0.1, shrimp({ burrowDepth: 0.1 }), STILL);
    expect(field.puffs).toHaveLength(SILT.dig.count);
    field.step(0.1, shrimp({ burrowDepth: 0.5 }), STILL);
    field.step(0.1, shrimp({ burrowDepth: 1 }), STILL);
    expect(field.puffs).toHaveLength(SILT.dig.count);
    field.step(0.1, shrimp({ burrowDepth: 0.8 }), STILL);
    expect(field.puffs).toHaveLength(SILT.dig.count + SILT.out);
  });

  it('a flip off the bed kicks silt from the tail; a flip in open water does not', () => {
    const field = new SiltField(SILT, BL, seededRandom(4));
    field.step(0.1, shrimp({ mode: 'walk' }), STILL);
    field.step(0.1, shrimp({ mode: 'dart' }), STILL);
    expect(field.puffs).toHaveLength(1);
    expect(field.puffs[0]?.x).toBeCloseTo(SILT.kick.along * BL, 5);
    field.step(0.1, shrimp({ mode: 'swim' }), STILL);
    field.step(0.1, shrimp({ mode: 'dart' }), STILL);
    expect(field.puffs).toHaveLength(1);
  });

  it('each puff spreads, thins, drifts a little with the water and settles', () => {
    const field = new SiltField(SILT, BL, seededRandom(5));
    field.step(0.1, shrimp(), STILL);
    field.step(0.1, shrimp({ burrowDepth: 0.1 }), STILL);
    const puff = field.puffs[0];
    if (!puff) throw new Error('no puff');
    const x = puff.x;
    const early = SiltField.look({ ...puff, age: SILT.dig.life * 0.15 });
    const late = SiltField.look({ ...puff, age: SILT.dig.life * 0.8 });
    expect(late.size).toBeGreaterThan(early.size);
    expect(late.alpha).toBeLessThan(early.alpha);
    expect(early.alpha).toBeLessThanOrEqual(SILT.dig.alpha);
    field.step(1, shrimp({ burrowDepth: 0.2 }), () => ({ vx: 10, vy: 0 }));
    expect(puff.x).toBeCloseTo(x + 10 * SILT.drift, 5);
    field.step(SILT.dig.life, shrimp({ burrowDepth: 0.3 }), STILL);
    expect(field.puffs).toHaveLength(0);
  });

  it('never holds more than the tuned number', () => {
    const field = new SiltField({ ...SILT, most: 6 }, BL, seededRandom(6));
    field.step(0.1, shrimp(), STILL);
    for (let round = 0; round < 4; round++) {
      field.step(0.1, shrimp({ burrowDepth: 0.1 }), STILL);
      field.step(0.1, shrimp({ burrowDepth: 0 }), STILL);
    }
    expect(field.puffs).toHaveLength(6);
  });
});

describe('silt as the shrimp lifts off (T141)', () => {
  it('a small puff from under the tail as it lifts off to swim', () => {
    const field = new SiltField(SILT, BL, seededRandom(7));
    field.step(0.1, shrimp({ mode: 'walk' }), STILL);
    field.step(0.1, shrimp({ mode: 'swim' }), STILL);
    expect(field.puffs).toHaveLength(1);
    expect(field.puffs[0]?.kind).toBe(SILT.step);
  });
});
