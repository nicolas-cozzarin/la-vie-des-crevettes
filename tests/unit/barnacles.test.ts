import { describe, expect, it } from 'vitest';
import { Barnacles, type BarnaclePasser } from '../../src/core/creatures/barnacles';
import { seededRandom } from '../../src/core/random';
import { CREATURES } from '../../src/data/tuning';

const BL = 100;
const DT = 1 / 30;
const RULE = CREATURES.barnacles;

function crowd(): Barnacles {
  return new Barnacles(RULE, 0, 0, 8, BL, seededRandom(7));
}

function run(rule: Barnacles, seconds: number, passer: BarnaclePasser | null): void {
  for (let time = 0; time < seconds - 1e-9; time += DT) rule.step(DT, passer);
}

/** A shrimp some body lengths off. */
const at = (away: number, how: Partial<BarnaclePasser> = {}): BarnaclePasser => ({
  x: away * BL,
  y: 0,
  fast: false,
  walking: false,
  ...how,
});

const openOnes = (rule: Barnacles) => rule.all.filter((one) => one.open > 0).length;

describe('the barnacles', () => {
  it('comb the water one by one, over and over, while all is calm', () => {
    const rule = crowd();
    const reached = rule.all.map(() => 0);
    let together = 0;
    for (let time = 0; time < 10; time += DT) {
      rule.step(DT, null);
      rule.all.forEach((one, index) => {
        if (one.hand > 0.95) reached[index] = (reached[index] ?? 0) + 1;
      });
      if (rule.all.every((one) => one.hand > 0.5)) together++;
    }
    for (const times of reached) expect(times).toBeGreaterThan(2);
    // Not in step, as a machine would be.
    expect(together).toBe(0);
  });

  it('stay open beside a shrimp that is still', () => {
    const rule = crowd();
    run(rule, 5, at(0.5));
    expect(openOnes(rule)).toBe(8);
  });

  it('shut together when a shrimp walks close by or swims past, not further off', () => {
    for (const [how, reach] of [
      [{ walking: true }, RULE.near],
      [{ fast: true }, RULE.rushed],
    ] as const) {
      const far = crowd();
      run(far, 1, at(reach + 0.1, how));
      expect(openOnes(far)).toBe(8);
      const close = crowd();
      run(close, RULE.shut + DT, at(reach - 0.1, how));
      expect(close.shut).toBe(true);
      expect(close.all.every((one) => one.hand === 0)).toBe(true);
    }
  });

  it('open again one after another, once it has been calm for a while', () => {
    const rule = crowd();
    rule.startle();
    run(rule, RULE.calm - DT, at(1));
    expect(rule.shut).toBe(true);
    run(rule, RULE.spread / 2, at(1));
    expect(openOnes(rule)).toBeGreaterThan(0);
    expect(openOnes(rule)).toBeLessThan(8);
    run(rule, RULE.spread / 2 + RULE.open, at(1));
    expect(rule.all.every((one) => one.open === 1)).toBe(true);
  });
});
