import { describe, expect, it } from 'vitest';
import { FeelingsModel } from '../../src/core/feelings/FeelingsModel';
import { Habit } from '../../src/core/feelings/habit';
import { DriftingLeaves, type LeafTuning } from '../../src/core/world/leaves';
import {
  COMFORT,
  COMPANY,
  CURIOSITY,
  FEAR,
  HABIT,
  HUNGER,
  LEAVES,
  MOOD,
  WARY,
} from '../../src/data/tuning';

const TUNING = {
  hunger: HUNGER,
  fear: FEAR,
  comfort: COMFORT,
  curiosity: CURIOSITY,
  company: COMPANY,
  wary: WARY,
};

/** What a leaf shadow adds to fear, after getting used to it so far. */
function leafFear(habit: Habit): number {
  const feelings = new FeelingsModel(TUNING, MOOD, {});
  const before = feelings.values.fear;
  feelings.stimulus('leafShadow', habit.meet('leafShadow'));
  return feelings.values.fear - before;
}

describe('getting used to it (doc 18, `habit`; T133)', () => {
  it('halves the fear each time the same harmless kind is met', () => {
    const habit = new Habit(HABIT);
    expect(habit.meet('leafShadow')).toBe(1);
    expect(habit.meet('leafShadow')).toBe(0.5);
    expect(habit.meet('leafShadow')).toBe(0.25);
    expect(habit.count('leafShadow')).toBe(3);
  });

  it('the fourth leaf shadow in a minute adds less than 0.02 fear, and goes unminded', () => {
    const habit = new Habit(HABIT);
    expect(leafFear(habit)).toBeCloseTo(FEAR.gains.leafShadow, 5);
    habit.step(20);
    leafFear(habit);
    habit.step(20);
    leafFear(habit);
    habit.step(20);
    const share = habit.meet('leafShadow');
    expect(FEAR.gains.leafShadow * share).toBeLessThan(HABIT.unminded);
  });

  it('forgets one meeting every 180 s after the last', () => {
    const habit = new Habit(HABIT);
    for (let index = 0; index < 4; index++) habit.meet('leafShadow');
    habit.step(HABIT.forget - 1);
    expect(habit.count('leafShadow')).toBe(4);
    habit.step(1);
    expect(habit.count('leafShadow')).toBe(3);
    habit.step(HABIT.forget * 3);
    expect(habit.count('leafShadow')).toBe(0);
    expect(habit.meet('leafShadow')).toBe(1);
  });

  it('a leaf shadow flinches the first time and brings no wariness; a bird after ten leaves adds its full amount', () => {
    const habit = new Habit(HABIT);
    const feelings = new FeelingsModel(TUNING, MOOD, {});
    feelings.stimulus('leafShadow', habit.meet('leafShadow'));
    expect(feelings.waryRemaining).toBe(0);
    for (let index = 0; index < 9; index++) habit.meet('leafShadow');
    const calm = new FeelingsModel(TUNING, MOOD, {});
    calm.stimulus('shadow');
    expect(calm.values.fear).toBeCloseTo(FEAR.gains.shadow, 5);
  });
});

describe('drifting leaves (T133)', () => {
  const BL = 100;
  const tuning: LeafTuning = {
    first: LEAVES.first,
    every: LEAVES.every,
    speed: LEAVES.speed * BL,
    reach: LEAVES.reach * BL,
    aim: LEAVES.aim * BL,
    shadow: { x: LEAVES.shadow.x * BL, y: LEAVES.shadow.y * BL },
    over: LEAVES.over * BL,
  };
  const run = (leaves: DriftingLeaves, seconds: number, at: { x: number; y: number }) => {
    let over = 0;
    for (let time = 0; time < seconds - 1e-9; time += 0.1) over += leaves.step(0.1, at).length;
    return over;
  };

  it('the first leaf comes after `first` seconds, and its shadow passes over a shrimp that stays', () => {
    const leaves = new DriftingLeaves(Math.PI, tuning, () => 0.5);
    const at = { x: 2000, y: 1000 };
    run(leaves, LEAVES.first - 1, at);
    expect(leaves.leaves).toHaveLength(0);
    expect(run(leaves, 2 + LEAVES.reach / LEAVES.speed, at)).toBe(1);
    expect(leaves.leaves).toHaveLength(1);
  });

  it('a sent leaf comes from upstream, passes once, and is gone after twice its reach', () => {
    const leaves = new DriftingLeaves(0, tuning, () => 0);
    const at = { x: 2000, y: 1000 };
    const leaf = leaves.send(at);
    expect(leaf.x).toBeLessThan(at.x - tuning.reach + 1);
    expect(run(leaves, 30, at)).toBe(1);
    expect(leaves.leaves).not.toContain(leaf);
  });

  it('a shrimp out of the way is not passed over', () => {
    const leaves = new DriftingLeaves(0, tuning, () => 0.5);
    leaves.send({ x: 2000, y: 1000 });
    expect(run(leaves, 25, { x: 2000, y: 1300 })).toBe(0);
  });
});
