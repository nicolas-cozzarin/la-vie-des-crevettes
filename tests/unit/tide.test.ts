import { describe, expect, it } from 'vitest';
import {
  TIDE_PHASES,
  tideAt,
  tideLength,
  tideStart,
  type TideTuning,
} from '../../src/core/world/tide';
import { coastSeconds, dayAt, passTime, untilPhase } from '../../src/core/world/coastClock';
import { DAY, TIDE } from '../../src/data/tuning';

const tuning: TideTuning = { high: 10, falling: 20, low: 10, rising: 20 };

describe('the tide (T220)', () => {
  it('stands high, goes down, stands low and comes back', () => {
    expect(tideLength(tuning)).toBe(60);
    expect(tideAt(0, tuning)).toMatchObject({ phase: 'high', level: 1, run: 0 });
    expect(tideAt(9.9, tuning).level).toBe(1);
    expect(tideAt(20, tuning)).toMatchObject({ phase: 'falling', along: 0.5 });
    expect(tideAt(20, tuning).level).toBeCloseTo(0.5);
    expect(tideAt(20, tuning).run).toBeCloseTo(-1);
    expect(tideAt(35, tuning)).toMatchObject({ phase: 'low', level: 0, run: 0 });
    expect(tideAt(50, tuning).run).toBeCloseTo(1);
    expect(tideAt(60, tuning)).toMatchObject({ phase: 'high', along: 0 });
  });

  it('never jumps', () => {
    let before = tideAt(0, tuning).level;
    for (let second = 0.1; second < 130; second += 0.1) {
      const { level } = tideAt(second, tuning);
      expect(Math.abs(level - before)).toBeLessThan(0.02);
      before = level;
    }
  });

  it('knows when each part of it begins', () => {
    for (const phase of TIDE_PHASES) {
      expect(tideAt(tideStart(phase, tuning) + 0.01, tuning).phase).toBe(phase);
    }
  });

  it('comes twice a day, so every hour of the day is seen at every tide', () => {
    const day = Object.values(DAY.length).reduce((sum, part) => sum + part, 0);
    expect(tideLength(TIDE)).toBe(day / 2);
  });
});

describe('the clock of the whole coast (T220)', () => {
  const length = { dawn: 10, day: 30, dusk: 10, night: 30 };

  it('is the seconds the shrimp has lived, and those it rested through', () => {
    const life = { playSeconds: 100, stats: {} as Record<string, number> };
    expect(coastSeconds(life)).toBe(100);
    passTime(life, 40);
    passTime(life, 5);
    passTime(life, -3);
    expect(coastSeconds(life)).toBe(145);
  });

  it('gives the time of day, and how long until another', () => {
    const start = dayAt(0, length);
    expect(start.into).toBe(0);
    for (const phase of ['dawn', 'day', 'dusk', 'night'] as const) {
      for (const now of [0, 17, 79, 230]) {
        const wait = untilPhase(now, phase, length);
        expect(wait).toBeGreaterThanOrEqual(0);
        expect(wait).toBeLessThan(80);
        const then = dayAt(now + wait, length);
        expect(then.phase).toBe(phase);
        expect(then.into).toBeCloseTo(0);
      }
    }
  });
});
