import { describe, expect, it } from 'vitest';
import { FeelingsModel } from '../../src/core/feelings/FeelingsModel';
import { Pulse } from '../../src/core/feelings/Pulse';
import { Sleep, type SleepEvent, type SleepInput } from '../../src/core/feelings/sleep';
import { QUIET_CONTEXT } from '../../src/core/feelings/types';
import { SoundMix } from '../../src/core/audio/mix';
import { Glare } from '../../src/core/world/glare';
import {
  COMFORT,
  COMPANY,
  CURIOSITY,
  FEAR,
  HUNGER,
  MOOD,
  PULSE,
  SLEEP,
  SOUND,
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

/** Tucked in by day, nothing stirring, calm: where sleep comes. */
const SETTLED: SleepInput = { tucked: true, day: true, stirring: false, fear: 0, threat: false };

/** Steps `sleep` for `seconds` in half-second steps; the events, in order. */
function run(sleep: Sleep, seconds: number, input: Partial<SleepInput> = {}): SleepEvent[] {
  const events: SleepEvent[] = [];
  for (let index = 0; index < seconds * 2; index++) {
    const event = sleep.step(0.5, { ...SETTLED, ...input });
    if (event) events.push(event);
  }
  return events;
}

describe('sleep (doc 18, `sleep`; T136)', () => {
  it('comes after 5 s tucked in by day, with nothing stirring and fear low', () => {
    const sleep = new Sleep(SLEEP);
    expect(run(sleep, 4.5)).toEqual([]);
    expect(sleep.asleep).toBe(false);
    expect(run(sleep, 0.5)).toEqual(['fell']);
    expect(sleep.asleep).toBe(true);
  });

  it.each([
    ['out in the open', { tucked: false }],
    ['at dusk', { day: false }],
    ['with a key held', { stirring: true }],
    ['afraid', { fear: 0.1 }],
    ['with a hunter about', { threat: true }],
  ] as const)('does not come %s', (_label, input) => {
    const sleep = new Sleep(SLEEP);
    expect(run(sleep, 30, input)).toEqual([]);
  });

  it('starts counting again after a stir', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 4);
    run(sleep, 0.5, { stirring: true });
    expect(run(sleep, 4.5)).toEqual([]);
    expect(run(sleep, 0.5)).toEqual(['fell']);
  });

  it.each([
    ['a key', { stirring: true }],
    ['coming out', { tucked: false }],
    ['dusk', { day: false }],
    ['a fear that gets through', { fear: 0.2 }],
  ] as const)('ends at once with %s', (_label, input) => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 6);
    expect(sleep.step(0.5, { ...SETTLED, ...input })).toBe('woke');
    expect(sleep.asleep).toBe(false);
  });

  it("ends with a start at a hunter's presence", () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 6);
    expect(sleep.step(0.5, { ...SETTLED, threat: true })).toBe('roused');
    expect(sleep.asleep).toBe(false);
  });

  it('20 s asleep in a day leaves the shrimp rested from dusk until dawn', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 5);
    run(sleep, 20);
    expect(sleep.slept).toBe(20);
    expect(sleep.rested).toBe(false);
    sleep.phase('dusk');
    expect(sleep.rested).toBe(true);
    sleep.phase('night');
    expect(sleep.rested).toBe(true);
    sleep.phase('dawn');
    expect(sleep.rested).toBe(false);
  });

  it('less than 20 s takes nothing away: the night is as it would have been', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 5);
    run(sleep, 19);
    sleep.phase('dusk');
    expect(sleep.rested).toBe(false);
    expect(sleep.shortOfSleep).toBe(false);
    expect(sleep.slept).toBe(0);
  });

  it('woken by a hunter and not slept 20 s after, the shrimp is short of sleep that night', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 6);
    sleep.step(0.5, { ...SETTLED, threat: true });
    run(sleep, 10);
    sleep.phase('dusk');
    expect(sleep.rested).toBe(false);
    expect(sleep.shortOfSleep).toBe(true);
    sleep.phase('night');
    expect(sleep.shortOfSleep).toBe(true);
    sleep.phase('dawn');
    expect(sleep.shortOfSleep).toBe(false);
  });

  it('woken by a hunter but asleep 20 s that day, it is rested, not short of sleep', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 6);
    sleep.step(0.5, { ...SETTLED, threat: true });
    run(sleep, 5);
    run(sleep, 20);
    sleep.phase('dusk');
    expect(sleep.rested).toBe(true);
    expect(sleep.shortOfSleep).toBe(false);
  });

  it('a key that wakes it is not a hunter: no shortness of sleep', () => {
    const sleep = new Sleep(SLEEP);
    run(sleep, 6);
    sleep.step(0.5, { ...SETTLED, stirring: true });
    sleep.phase('dusk');
    expect(sleep.shortOfSleep).toBe(false);
  });

  it('runs at the pace of the day while resting until dusk', () => {
    const sleep = new Sleep(SLEEP);
    expect(run(sleep, 0.5, { pace: 15 })).toEqual(['fell']);
    run(sleep, 1.5, { pace: 15 });
    sleep.phase('dusk');
    expect(sleep.rested).toBe(true);
  });
});

describe('what sleep does to the feelings (T136)', () => {
  it('asleep, a fright worth less than 0.15 fear does not get through', () => {
    const feelings = new FeelingsModel(TUNING, MOOD);
    feelings.setAsleep(true);
    feelings.stimulus('missNearby');
    feelings.stimulus('engine', 0.1);
    expect(feelings.values.fear).toBe(0);
    expect(feelings.has('asleep')).toBe(true);
    feelings.stimulus('alarm');
    expect(feelings.values.fear).toBeCloseTo(FEAR.gains.alarm, 5);
  });

  it('awake, the same small fright gets through', () => {
    const feelings = new FeelingsModel(TUNING, MOOD);
    feelings.stimulus('missNearby');
    expect(feelings.values.fear).toBeCloseTo(FEAR.gains.missNearby, 5);
  });

  it('rested, comfort aims 0.05 higher', () => {
    const rested = new FeelingsModel(TUNING, MOOD, { comfort: 0.5, hunger: 0.3 });
    const not = new FeelingsModel(TUNING, MOOD, { comfort: 0.5, hunger: 0.3 });
    rested.setNight(true, false);
    const context = { ...QUIET_CONTEXT, dayPhase: 'night' as const };
    for (let index = 0; index < 60 * 30; index++) {
      rested.step(1 / 30, context);
      not.step(1 / 30, context);
    }
    expect(rested.has('rested')).toBe(true);
    // Hunger rises alike in both, so the gap is the rested share alone.
    expect(rested.values.comfort - not.values.comfort).toBeCloseTo(COMFORT.rested, 2);
  });

  it('short of sleep, comfort aims 0.05 lower', () => {
    const short = new FeelingsModel(TUNING, MOOD, { comfort: 0.5, hunger: 0.3 });
    const not = new FeelingsModel(TUNING, MOOD, { comfort: 0.5, hunger: 0.3 });
    short.setNight(false, true);
    const context = { ...QUIET_CONTEXT, dayPhase: 'night' as const };
    for (let index = 0; index < 60 * 30; index++) {
      short.step(1 / 30, context);
      not.step(1 / 30, context);
    }
    expect(short.has('shortOfSleep')).toBe(true);
    expect(not.values.comfort - short.values.comfort).toBeCloseTo(COMFORT.shortOfSleep, 2);
  });

  it('the heart slows to 0.6 beats a second', () => {
    const pulse = new Pulse(PULSE);
    for (let index = 0; index < 300; index++)
      pulse.step(1 / 30, { mood: 'calm', wary: false, startled: false, asleep: true });
    expect(pulse.beatsPerSecond).toBeCloseTo(PULSE.rates.asleep, 2);
  });

  it('the music and the ambience go down to 0.6', () => {
    const mix = new SoundMix(SOUND.mix);
    const quiet = {
      mood: 'calm',
      hidden: true,
      wary: false,
      waryLeft: 0,
      frozen: false,
      soft: false,
      dark: 0,
    } as const;
    const awake = mix.target(quiet);
    const asleep = mix.target({ ...quiet, asleep: true });
    expect(asleep.area).toBeCloseTo(awake.area * SOUND.mix.asleep, 5);
    expect(asleep.ambience).toBeCloseTo(awake.ambience * SOUND.mix.asleep, 5);
    expect(asleep.own).toBe(awake.own);
  });
});

describe('glare on open sand (doc 18, `nightEyes`; T137)', () => {
  it('is on by day out on open sand, and off under cover, dug in, or after the day', () => {
    const glare = new Glare();
    expect(glare.step({ day: true, open: true })).toBe(true);
    expect(glare.step({ day: true, open: false })).toBe(false);
    expect(glare.step({ day: false, open: true })).toBe(false);
  });

  it('the first dusk after a day of it is told once; a day without it, not', () => {
    const glare = new Glare();
    glare.step({ day: true, open: true });
    glare.step({ day: true, open: false });
    expect(glare.phase('dusk')).toBe(true);
    expect(glare.on).toBe(false);
    glare.phase('night');
    glare.phase('dawn');
    glare.phase('day');
    glare.step({ day: true, open: false });
    expect(glare.phase('dusk')).toBe(false);
  });
});
