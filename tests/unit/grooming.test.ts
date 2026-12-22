import { describe, expect, it } from 'vitest';
import { FeelingsModel } from '../../src/core/feelings/FeelingsModel';
import { Grooming, type GroomingInput } from '../../src/core/feelings/grooming';
import { QUIET_CONTEXT } from '../../src/core/feelings/types';
import {
  COMFORT,
  COMPANY,
  CURIOSITY,
  FEAR,
  GROOMING,
  HUNGER,
  MOOD,
  WARY,
} from '../../src/data/tuning';

const AT_EASE: GroomingInput = { idle: true, atEase: true, comfort: 0.6 };

/** Steps for `seconds` in tenths; how many bouts were finished. */
function run(grooming: Grooming, seconds: number, input: Partial<GroomingInput> = {}): number {
  let bouts = 0;
  for (let index = 0; index < Math.round(seconds * 10); index++) {
    if (grooming.step(0.1, { ...AT_EASE, ...input })) bouts++;
  }
  return bouts;
}

describe('grooming (doc 02; doc 10, "Comfort"; T160)', () => {
  it('begins after 4 s idle and at ease, and one bout is both antennae', () => {
    const grooming = new Grooming(GROOMING);
    run(grooming, 3.8);
    expect(grooming.on).toBe(false);
    run(grooming, 0.4);
    expect(grooming.on).toBe(true);
    expect(run(grooming, 5.2)).toBe(1);
    expect(grooming.on).toBe(false);
  });

  it.each([
    ['while a key is held or something is under way', { idle: false }],
    ['when it is not at ease', { atEase: false }],
    ['with little comfort', { comfort: 0.5 }],
  ] as const)('does not begin %s', (_label, input) => {
    const grooming = new Grooming(GROOMING);
    expect(run(grooming, 30, input)).toBe(0);
    expect(grooming.on).toBe(false);
  });

  it('a key or a fright ends it at once, and the bout does not count', () => {
    const grooming = new Grooming(GROOMING);
    run(grooming, 7);
    expect(grooming.on).toBe(true);
    expect(run(grooming, 0.1, { atEase: false })).toBe(0);
    expect(grooming.on).toBe(false);
    // It waits its 4 s again.
    expect(run(grooming, 3.8)).toBe(0);
    expect(grooming.on).toBe(false);
  });

  it('leaves 10 s between two bouts', () => {
    const grooming = new Grooming(GROOMING);
    expect(run(grooming, 60)).toBe(4);
  });

  it('brings comfort up while it lasts, as rest does', () => {
    const tuning = {
      hunger: HUNGER,
      fear: FEAR,
      comfort: COMFORT,
      curiosity: CURIOSITY,
      company: COMPANY,
      wary: WARY,
    };
    const still = new FeelingsModel(tuning, MOOD, { hunger: 0 });
    const cleaning = new FeelingsModel(tuning, MOOD, { hunger: 0 });
    for (let index = 0; index < 300; index++) {
      still.step(0.1, QUIET_CONTEXT);
      cleaning.step(0.1, { ...QUIET_CONTEXT, grooming: true });
    }
    expect(cleaning.values.comfort - still.values.comfort).toBeCloseTo(COMFORT.settled, 2);
  });
});
