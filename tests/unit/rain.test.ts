import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { Showers } from '../../src/core/world/rain';
import { RAIN } from '../../src/data/tuning';

/** Steps the showers a second at a time and calls `see` after each. */
function run(showers: Showers, seconds: number, day: boolean, see?: () => void): void {
  for (let second = 0; second < seconds; second++) {
    showers.step(1, day);
    see?.();
  }
}

describe('showers by day (T149)', () => {
  it('none before the first wait, then one comes', () => {
    const showers = new Showers(RAIN, seededRandom(1));
    run(showers, RAIN.first - 1, true);
    expect(showers.intensity).toBe(0);
    let rained = false;
    run(showers, 10, true, () => (rained ||= showers.intensity > 0));
    expect(rained).toBe(true);
  });

  it('never starts at night', () => {
    const showers = new Showers(RAIN, seededRandom(2));
    run(showers, RAIN.first + RAIN.every[1] * 3, false, () => expect(showers.intensity).toBe(0));
  });

  it('comes on and dies away over the ramp, and lasts as tuned', () => {
    const showers = new Showers(RAIN, seededRandom(3));
    showers.now();
    showers.step(RAIN.ramp / 2, true);
    expect(showers.intensity).toBeCloseTo(0.5, 5);
    let length = RAIN.ramp / 2;
    while (showers.intensity > 0) {
      showers.step(0.5, true);
      length += 0.5;
    }
    expect(length).toBeGreaterThanOrEqual(RAIN.lasts[0]);
    expect(length).toBeLessThanOrEqual(RAIN.lasts[1] + 0.5);
  });

  it('leaves a gap between one shower and the next', () => {
    const showers = new Showers(RAIN, seededRandom(4));
    showers.now();
    while (showers.intensity > 0 || showers.stain === 0) showers.step(0.5, true);
    run(showers, RAIN.every[0] - 1, true, () => expect(showers.intensity).toBe(0));
  });
});

describe('brown water after rain (T150)', () => {
  it('browns as the rain falls and clears slowly after', () => {
    const showers = new Showers(RAIN, seededRandom(5));
    showers.now();
    let most = 0;
    while (showers.intensity > 0 || most === 0) {
      showers.step(0.5, true);
      most = Math.max(most, showers.stain);
    }
    expect(most).toBeGreaterThan(0.5);
    const after = showers.stain;
    run(showers, 30, false);
    expect(showers.stain).toBeLessThan(after);
    expect(showers.stain).toBeGreaterThan(0);
    run(showers, RAIN.stain.fade, false);
    expect(showers.stain).toBe(0);
  });
});
