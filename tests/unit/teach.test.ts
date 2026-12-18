import { describe, expect, it } from 'vitest';
import { newRecord, Progress } from '../../src/core/progress/Progress';
import { DaySleep, StingVisit, WithTheTide } from '../../src/core/progress/teach';
import { Underfoot } from '../../src/core/food/underfoot';
import { PROGRESS_DEFS } from '../../src/data/progress';
import { DAY, TEACH, UNDERFOOT } from '../../src/data/tuning';

const DT = 1 / 60;

describe('the challenges that teach (T159)', () => {
  describe('With the tide', () => {
    it('is carried in when the larva only steers, or leans with the flow', () => {
      const tide = new WithTheTide(TEACH.tide);
      for (let i = 0; i < 600; i++) tide.step(DT, i % 2 ? 1 : 0, 1);
      expect(tide.secondsAgainst).toBe(0);
      expect(tide.carried).toBe(true);
    });

    it('forgives a moment against the flow, and not more', () => {
      const tide = new WithTheTide(TEACH.tide);
      for (let t = 0; t < TEACH.tide.forgiven - 0.1; t += DT) tide.step(DT, -1, 1);
      expect(tide.carried).toBe(true);
      for (let t = 0; t < 0.3; t += DT) tide.step(DT, -1, 1);
      expect(tide.carried).toBe(false);
    });

    it('reads against the way the water runs, when the coast is turned round', () => {
      const tide = new WithTheTide(TEACH.tide);
      for (let t = 0; t < 3; t += DT) tide.step(DT, -1, -1);
      expect(tide.carried).toBe(true);
      for (let t = 0; t < 3; t += DT) tide.step(DT, 1, -1);
      expect(tide.carried).toBe(false);
    });

    it('does not count a slight lean back', () => {
      const tide = new WithTheTide(TEACH.tide);
      for (let t = 0; t < 5; t += DT) tide.step(DT, -TEACH.tide.lean / 2, 1);
      expect(tide.secondsAgainst).toBe(0);
    });
  });

  describe("A day's sleep", () => {
    const need = TEACH.daySleep * DAY.length.day;
    const asleep = { asleep: true, resting: false, dugIn: true, day: true };

    it('counts one sleep in the sand that lasts until dusk', () => {
      const sleep = new DaySleep(need);
      sleep.phase('day');
      for (let t = 0; t < DAY.length.day - 8; t += DT) sleep.step(DT, asleep);
      expect(sleep.phase('dusk')).toBe(true);
    });

    it('counts the day at its own pace while resting until dusk', () => {
      const sleep = new DaySleep(need);
      for (let t = 0; t < (need + 1) / 15; t += DT) sleep.step(DT, { ...asleep, pace: 15 });
      expect(sleep.phase('dusk')).toBe(true);
    });

    it('keeps the sleep going while the shrimp rests until dusk, the key that chose it included', () => {
      const sleep = new DaySleep(need);
      for (let t = 0; t < 10; t += DT) sleep.step(DT, asleep);
      // The key wakes it, and the rest begins on the same step.
      sleep.step(DT, { ...asleep, asleep: false, resting: true });
      for (let t = 0; t < (need - 10) / 15 + 0.1; t += DT) {
        sleep.step(DT, { ...asleep, resting: true, pace: 15 });
      }
      expect(sleep.phase('dusk')).toBe(true);
    });

    it('starts again when the shrimp wakes, or is not dug in', () => {
      const woken = new DaySleep(need);
      for (let t = 0; t < need - 10; t += DT) woken.step(DT, asleep);
      woken.step(DT, { ...asleep, asleep: false });
      for (let t = 0; t < 15; t += DT) woken.step(DT, asleep);
      expect(woken.phase('dusk')).toBe(false);

      const tucked = new DaySleep(need);
      for (let t = 0; t < need + 5; t += DT) tucked.step(DT, { ...asleep, dugIn: false });
      expect(tucked.phase('dusk')).toBe(false);
    });

    it('does not count a sleep that ended before dusk', () => {
      const sleep = new DaySleep(need);
      for (let t = 0; t < need + 5; t += DT) sleep.step(DT, asleep);
      for (let t = 0; t < 2; t += DT) sleep.step(DT, { ...asleep, asleep: false });
      expect(sleep.phase('dusk')).toBe(false);
    });

    it('judges the sleep as it stood when the day ended, whatever comes after', () => {
      const sleep = new DaySleep(need);
      for (let t = 0; t < need + 1; t += DT) sleep.step(DT, asleep);
      // The first step of dusk wakes the sleeper before the phase is answered.
      sleep.step(DT, { asleep: false, resting: false, dugIn: false, day: false });
      expect(sleep.phase('dusk')).toBe(true);
      // Each day stands alone.
      expect(sleep.phase('dusk')).toBe(false);
    });
  });

  describe('Not again', () => {
    it('is kept clear once stung, and not before', () => {
      const visit = new StingVisit();
      expect(visit.keptClear).toBe(false);
      visit.stung('anemone.creek');
      expect(visit.keptClear).toBe(true);
    });

    it('is lost when the same anemone stings twice, not when another does', () => {
      const two = new StingVisit();
      two.stung('anemone.creek');
      two.stung('anemone.film');
      expect(two.keptClear).toBe(true);
      two.stung('anemone.creek');
      expect(two.keptClear).toBe(false);
    });
  });

  describe('On foot', () => {
    it('finds a patch only by walking onto it, and the challenge counts different patches', () => {
      const underfoot = new Underfoot(UNDERFOOT);
      const patches = [0, 1, 2, 3, 4, 5].map((i) => ({
        id: `film.${i}`,
        x: i * 100,
        y: 0,
        r: 20,
        amount: 1,
      }));
      const progress = new Progress(PROGRESS_DEFS, newRecord());
      expect(underfoot.step(DT, { x: 0, y: 0, walking: false }, patches)).toBeNull();
      for (let i = 0; i < 5; i++) {
        const found = underfoot.step(DT, { x: i * 100, y: 0, walking: true }, patches);
        expect(found).toBe(`film.${i}`);
        progress.hear({ kind: 'stat', stat: `underfoot.mangrove.${found}` });
        // The same patch again is not a new one.
        progress.hear({ kind: 'stat', stat: `underfoot.mangrove.${found}` });
        expect(progress.value('c1.foot')).toBe(i + 1);
      }
      expect(progress.isDone('c1.foot')).toBe(true);
    });
  });
});
