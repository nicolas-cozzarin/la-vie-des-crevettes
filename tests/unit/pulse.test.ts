import { describe, expect, it } from 'vitest';
import { gutFullness } from '../../src/core/feelings/gut';
import { Pulse, restingRate, type PulseState } from '../../src/core/feelings/Pulse';
import { GUT, PULSE } from '../../src/data/tuning';

const DT = 1 / 240;
const CALM: PulseState = { mood: 'calm', wary: false, startled: false };

/** Steps the heart for `seconds` and returns the time of each beat, counted from `from`. */
function beats(pulse: Pulse, seconds: number, state: PulseState, from = 0): number[] {
  const times: number[] = [];
  const steps = Math.round(seconds / DT);
  for (let index = 1; index <= steps; index++) {
    if (pulse.step(DT, state) > 0) times.push(from + index * DT);
  }
  return times;
}

function gaps(times: readonly number[]): number[] {
  return times.slice(1).map((time, index) => time - (times[index] as number));
}

describe('the pulse', () => {
  it('beats at the rate of the mood, and of wariness over it', () => {
    expect(restingRate(CALM, PULSE)).toBe(1.2);
    expect(restingRate({ ...CALM, mood: 'content' }, PULSE)).toBe(1.0);
    expect(restingRate({ ...CALM, mood: 'hungry' }, PULSE)).toBe(1.3);
    expect(restingRate({ ...CALM, mood: 'curious' }, PULSE)).toBe(1.5);
    expect(restingRate({ ...CALM, wary: true }, PULSE)).toBe(1.8);
    expect(restingRate({ ...CALM, mood: 'afraid', wary: true }, PULSE)).toBe(2.4);
    expect(restingRate({ ...CALM, asleep: true }, PULSE)).toBe(0.6);
  });

  it('keeps a steady beat at rest', () => {
    const pulse = new Pulse(PULSE);
    const times = beats(pulse, 10, CALM);
    expect(times.length).toBeGreaterThanOrEqual(11);
    for (const gap of gaps(times)) expect(gap).toBeCloseTo(1 / 1.2, 1);
  });

  it('follows a new mood within a few seconds', () => {
    const pulse = new Pulse(PULSE);
    beats(pulse, 2, CALM);
    beats(pulse, 8, { ...CALM, mood: 'afraid' });
    expect(pulse.beatsPerSecond).toBeCloseTo(2.4, 1);
  });

  it('misses a beat at a fright, then races', () => {
    const quiet = new Pulse(PULSE);
    const fright = new Pulse(PULSE);
    beats(quiet, 3, CALM);
    beats(fright, 3, CALM);
    const due = beats(quiet, 2, CALM, 3)[0] as number;
    const startled = { ...CALM, startled: true };
    const after = [...beats(fright, 0.5, startled, 3), ...beats(fright, 1.5, CALM, 3.5)];
    // The next beat comes 0.6 s late.
    expect((after[0] as number) - due).toBeCloseTo(0.6, 2);
    // Then the beats come 1.6 times as fast.
    expect(gaps(after)[0]).toBeCloseTo(1 / (1.2 * 1.6), 1);
  });

  it('eases back to its rate over six seconds', () => {
    const pulse = new Pulse(PULSE);
    beats(pulse, 3, CALM);
    beats(pulse, 0.3, { ...CALM, startled: true });
    beats(pulse, 1.5, CALM);
    const racing = pulse.beatsPerSecond;
    expect(racing).toBeGreaterThan(1.2 * 1.3);
    beats(pulse, 3, CALM);
    expect(pulse.beatsPerSecond).toBeLessThan(racing);
    expect(pulse.beatsPerSecond).toBeGreaterThan(1.2);
    beats(pulse, 3, CALM);
    expect(pulse.beatsPerSecond).toBeCloseTo(1.2, 5);
  });

  it('shows no swell while the beat is held back', () => {
    const pulse = new Pulse(PULSE);
    beats(pulse, 3, CALM);
    beats(pulse, 0.3, { ...CALM, startled: true });
    expect(pulse.beatsPerSecond).toBe(0);
    expect(pulse.swell).toBe(0);
  });

  it('swells just after each beat', () => {
    const pulse = new Pulse(PULSE);
    let peak = 0;
    for (let index = 0; index < 480; index++) {
      pulse.step(DT, CALM);
      peak = Math.max(peak, pulse.swell);
    }
    expect(peak).toBeGreaterThan(0.95);
  });
});

describe('the gut line', () => {
  it('is full when fed and empty when very hungry', () => {
    expect(gutFullness(0, GUT)).toBe(1);
    expect(gutFullness(GUT.full, GUT)).toBe(1);
    expect(gutFullness(0.55, GUT)).toBeCloseTo(0.5, 5);
    expect(gutFullness(GUT.empty, GUT)).toBe(0);
    expect(gutFullness(1, GUT)).toBe(0);
  });
});
