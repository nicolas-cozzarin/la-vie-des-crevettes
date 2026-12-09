import { describe, expect, it } from 'vitest';
import {
  Anemone,
  sideToward,
  slowToward,
  steerClear,
  Stung,
} from '../../src/core/creatures/anemone';
import { ANEMONE, STING } from '../../src/data/tuning';
import { lagoon } from '../../src/data/areas/lagoon';
import { mangrove } from '../../src/data/areas/mangrove';

const BL = 100;

/** Steps for `seconds` in steps of 1/30 s. */
function steps(seconds: number, step: (dt: number) => void): void {
  // One more step than the seconds hold, so that a phase of exactly that length ends.
  const count = Math.ceil(seconds * 30) + 1;
  for (let index = 0; index < count; index++) step(1 / 30);
}

describe('the anemone (doc 18, "One item apart: the sting")', () => {
  it('stings a shrimp whose head reaches its open tentacles', () => {
    const anemone = new Anemone('a', 0, 0, ANEMONE);
    // Facing it, the head is 0.4 BL ahead of the middle: 0.8 BL away, the head is within 0.45.
    expect(anemone.touchedBy(-80, 0, 0, BL)).toBe(true);
    // Facing away, the head is further off.
    expect(anemone.touchedBy(-80, 0, Math.PI, BL)).toBe(false);
    expect(anemone.touchedBy(-100, 0, 0, BL)).toBe(false);
  });

  it('folds shut when brushed, stings nothing while shut, and opens again', () => {
    const anemone = new Anemone('a', 0, 0, ANEMONE);
    anemone.brushed();
    steps(1, (dt) => anemone.step(dt));
    expect(anemone.openness).toBe(0);
    expect(anemone.touchedBy(-80, 0, 0, BL)).toBe(false);
    steps(ANEMONE.shut - 1 + ANEMONE.open, (dt) => anemone.step(dt));
    expect(anemone.openness).toBeCloseTo(1, 5);
    expect(anemone.touchedBy(-80, 0, 0, BL)).toBe(true);
  });

  it('touches the antenna on its own side', () => {
    // Facing right (+x), with y down: an anemone below is on side 1, above on side -1.
    expect(sideToward(0, 0, 0, { x: 50, y: 20 })).toBe(1);
    expect(sideToward(0, 0, 0, { x: 50, y: -20 })).toBe(-1);
  });
});

describe('the sting on a shrimp', () => {
  it('goes touch, rub, sore, none, the rubbing waiting while it walks', () => {
    const stung = new Stung(STING);
    expect(stung.mayBeStung).toBe(true);
    stung.start({ id: 'a', x: 0, y: 0 }, -1);
    expect(stung.phase).toBe('touch');
    expect(stung.mayBeStung).toBe(false);
    steps(STING.touch, (dt) => stung.step(dt, false));
    expect(stung.phase).toBe('rub');
    expect(stung.speed).toBe(STING.rubSpeed);
    expect(stung.sore).toBe(true);
    // Walking pauses the rubbing.
    steps(30, (dt) => stung.step(dt, true));
    expect(stung.phase).toBe('rub');
    expect(stung.rubbing(true)).toBe(false);
    expect(stung.rubbing(false)).toBe(true);
    steps(STING.rub, (dt) => stung.step(dt, false));
    expect(stung.phase).toBe('sore');
    expect(stung.speed).toBe(1);
    expect(stung.mayBeStung).toBe(true);
    steps(STING.sore, (dt) => stung.step(dt, true));
    expect(stung.phase).toBe('none');
    expect(stung.sore).toBe(false);
    expect(stung.side).toBe(-1);
  });

  it('keeps the anemone in mind for the visit: steering straight at it within 2 BL loses a third', () => {
    const stung = new Stung(STING);
    stung.start({ id: 'a', x: 0, y: 0 }, 1);
    expect(stung.keep(-150, 0, { x: 1, y: 0 }, BL)).toBeCloseTo(2 / 3, 5);
    // Across it or away from it, nothing.
    expect(stung.keep(-150, 0, { x: 0, y: 1 }, BL)).toBeCloseTo(1, 5);
    expect(stung.keep(-150, 0, { x: -1, y: 0 }, BL)).toBe(1);
    // Further than 2 BL, nothing.
    expect(stung.keep(-250, 0, { x: 1, y: 0 }, BL)).toBe(1);
    // Half toward it, a share of the slowing.
    const half = slowToward([{ x: 0, y: 0 }], -150, 0, { x: 0.7071, y: 0.7071 }, BL, STING);
    expect(half).toBeCloseTo(1 - STING.slow * 0.7071, 3);
  });

  it('a shrimp of the shoal steers clear: the part of its way toward the anemone is taken out', () => {
    const axis = steerClear([{ x: 0, y: 0 }], -150, 0, { x: 0.6, y: 0.8 }, BL, STING.near);
    expect(axis.x).toBeCloseTo(0, 5);
    expect(axis.y).toBeCloseTo(0.8, 5);
    expect(steerClear([{ x: 0, y: 0 }], -500, 0, { x: 1, y: 0 }, BL, STING.near)).toEqual({
      x: 1,
      y: 0,
    });
  });
});

describe('where the anemones are (doc 11, `creature.anemone`)', () => {
  it('one at the mangrove creek mouth, two in the lagoon rock garden', () => {
    const creek = { x: 0, y: 1300, w: 700, h: 1400 };
    const garden = { x: 2700, y: 3900, w: 2300, h: 1000 };
    const inside = (p: { x: number; y: number }, z: typeof creek) =>
      p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
    expect(mangrove.anemones?.length).toBe(1);
    expect(mangrove.anemones?.every((one) => inside(one, creek))).toBe(true);
    expect(lagoon.anemones?.length).toBe(2);
    expect(lagoon.anemones?.every((one) => inside(one, garden))).toBe(true);
  });

  it('each beside food, so the player weighs it up, and none inside a rock', () => {
    for (const area of [mangrove, lagoon]) {
      const bl = area.bodyLengthPx ?? 100;
      for (const one of area.anemones ?? []) {
        const nearest = Math.min(
          ...(area.food ?? []).map(
            (food) => Math.hypot(food.x - one.x, food.y - one.y) - food.size / 2,
          ),
        );
        if (one.id !== 'anemone.rock') expect(nearest).toBeLessThan(1.5 * bl);
        for (const rock of area.obstacles ?? []) {
          if (rock.shape !== 'circle') continue;
          expect(Math.hypot(rock.x - one.x, rock.y - one.y)).toBeGreaterThan(rock.r);
        }
      }
    }
  });
});
