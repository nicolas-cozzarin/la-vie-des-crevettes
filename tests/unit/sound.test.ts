import { describe, expect, it } from 'vitest';
import { CaptionLine } from '../../src/core/audio/captions';
import {
  engineLevel,
  ownLoops,
  ownPace,
  RELIEF,
  stageCue,
  strikeCue,
} from '../../src/core/audio/cues';
import { QUIET_INPUT, SoundMix, type MixInput } from '../../src/core/audio/mix';
import { heardFrom } from '../../src/core/audio/near';
import { Patter } from '../../src/core/audio/patter';
import { busOf } from '../../src/core/audio/sounds';
import { SOUND } from '../../src/data/tuning';
import en from '../../src/locales/en.json';
import fr from '../../src/locales/fr.json';

const DT = 1 / 60;
const M = SOUND.mix;

function run(mix: SoundMix, seconds: number, input: Partial<MixInput>) {
  const full = { ...QUIET_INPUT, ...input };
  for (let time = 0; time < seconds - 1e-9; time += DT) mix.step(DT, full);
  return mix.levels;
}

/** Within a share of the way from `from` to `to`. */
function near(value: number, to: number, from: number, share = 0.06): boolean {
  return Math.abs(value - to) <= Math.abs(to - from) * share;
}

describe('her many small legs (T181)', () => {
  /** Every foot that comes down in some seconds at a pace, by when it does. */
  const falls = (seconds: number, pace: number, dt = DT) => {
    const feet = new Patter(SOUND.steps);
    const all: { at: number; level: number }[] = [];
    for (let step = 0; step < Math.round(seconds / dt); step++) {
      for (const { after, level } of feet.step(dt, pace))
        all.push({ at: step * dt + after, level });
    }
    return all;
  };

  it('each foot is heard once a stride, and half as often at half the pace', () => {
    const { strides, feet } = SOUND.steps;
    const whole = 4 * strides * feet.length;
    expect(Math.abs(falls(4, 1).length - whole)).toBeLessThanOrEqual(feet.length);
    expect(Math.abs(falls(4, 0.5).length - whole / 2)).toBeLessThanOrEqual(feet.length);
    expect(falls(4, 0)).toEqual([]);
  });

  it('slower steps are softer, and none is louder than its file', () => {
    const loudest = (pace: number) => Math.max(...falls(2, pace).map(({ level }) => level));
    expect(loudest(0.2)).toBeLessThan(loudest(1));
    expect(loudest(1)).toBeLessThanOrEqual(1);
  });

  it('the patter is the same on a slow machine', () => {
    const fast = falls(2, 0.7);
    const slow = falls(2, 0.7, 1 / 15);
    expect(Math.abs(slow.length - fast.length)).toBeLessThanOrEqual(1);
    slow.slice(0, fast.length).forEach(({ at }, n) => expect(at).toBeCloseTo(fast[n]?.at ?? 0, 5));
  });

  it('the feet of the back legs come down apart, as the rig sets them', () => {
    const at = SOUND.steps.feet.map((foot) => foot.at).sort((a, b) => a - b);
    const gaps = at.map((one, n) => (at[n + 1] ?? (at[0] ?? 0) + 1) - one);
    expect(Math.min(...gaps)).toBeGreaterThan(0.05);
  });

  it('walking and swimming are heard by their own full pace, and grazing and rest are not', () => {
    const full = { walk: 165, swim: 275 };
    expect(ownPace({ mode: 'walk', speed: 82.5, activity: 'free' }, full)).toEqual({
      walk: 0.5,
      swim: 0,
    });
    expect(ownPace({ mode: 'swim', speed: 400, activity: 'free' }, full).swim).toBe(1);
    expect(ownPace({ mode: 'walk', speed: 20, activity: 'grazing' }, full).walk).toBe(0);
    expect(ownPace({ mode: 'rest', speed: 0, activity: 'free' }, full)).toEqual({
      walk: 0,
      swim: 0,
    });
  });
});

describe('a sound that comes from one spot (T180)', () => {
  it('is whole beside it, less with every step away, and gone at its reach', () => {
    const { blowhole } = SOUND.reach;
    expect(heardFrom(0, blowhole)).toBe(1);
    let last = 1;
    for (let away = 1; away < blowhole; away++) {
      const now = heardFrom(away, blowhole);
      expect(now).toBeGreaterThan(0);
      expect(now).toBeLessThan(last);
      last = now;
    }
    expect(heardFrom(blowhole, blowhole)).toBe(0);
    expect(heardFrom(blowhole * 3, blowhole)).toBe(0);
  });
});

describe('the music follows the shrimp', () => {
  it('starts calm: the area track as recorded, open, and nothing else', () => {
    const levels = new SoundMix(M).levels;
    expect(levels).toMatchObject({ area: 1, areaBright: M.bright.normal, uneasy: 0, chime: 0 });
    expect(levels.heard).toBe(1);
  });

  it('a cave muffles it by how far in she is, and cover there muffles it no less (T180)', () => {
    const under = (underRock: number, hidden = false) =>
      new SoundMix(M).target({ ...QUIET_INPUT, underRock, hidden }).muffle;
    expect(under(0)).toBe(M.open);
    expect(under(1)).toBeCloseTo(M.cave);
    expect(under(0.5)).toBeLessThan(under(0.2));
    expect(under(0.2, true)).toBe(M.hidden);
    expect(under(1, true)).toBe(Math.min(M.hidden, M.cave));
  });

  it('fear dulls the area track and brings the uneasy track up, over 1.5 s', () => {
    const mix = new SoundMix(M);
    const early = run(mix, 0.3, { mood: 'afraid' });
    expect(early.areaBright).toBeGreaterThan(2000);
    expect(early.uneasy).toBeLessThan(M.uneasy.afraid * 0.6);
    const levels = run(mix, 1.2, { mood: 'afraid' });
    expect(near(levels.area, M.area.afraid, 1)).toBe(true);
    expect(levels.areaBright).toBeLessThan(M.bright.afraid * 1.25);
    expect(near(levels.uneasy, M.uneasy.afraid, 0)).toBe(true);
  });

  it('after the threat, the uneasy track falls to its wary level over 4 s and the area track opens', () => {
    const mix = new SoundMix(M);
    run(mix, 3, { mood: 'afraid' });
    const wary = { mood: 'calm' as const, wary: true };
    const halfway = run(mix, 1, { ...wary, waryLeft: 20 });
    // Still on its way after one second: relief is slow.
    expect(halfway.areaBright).toBeLessThan(M.bright.normal / 2);
    expect(halfway.uneasy).toBeGreaterThan(M.uneasy.wary * 1.5);
    let left = 19;
    for (let time = 0; time < 3; time += DT) {
      left -= DT;
      mix.step(DT, { ...QUIET_INPUT, ...wary, waryLeft: left });
    }
    const opened = mix.levels;
    expect(opened.areaBright).toBeGreaterThan(M.bright.normal * 0.8);
    expect(opened.area).toBeGreaterThan(0.95);
    expect(opened.uneasy).toBeLessThan(M.uneasy.wary * 1.1);
    expect(opened.uneasy).toBeGreaterThan(M.uneasy.wary * 0.6);
  });

  it('the uneasy track fades out over the wary time, and is gone when it ends', () => {
    const mix = new SoundMix(M);
    run(mix, 3, { mood: 'afraid' });
    let left = 20;
    const levels: number[] = [];
    while (left > 0) {
      mix.step(DT, { ...QUIET_INPUT, wary: true, waryLeft: left });
      left -= DT;
      levels.push(mix.levels.uneasy);
    }
    const at10 = levels[Math.round(10 / DT)] ?? 1;
    expect(at10).toBeLessThan(M.uneasy.wary * 0.6);
    expect(at10).toBeGreaterThan(M.uneasy.wary * 0.4);
    run(mix, 2, {});
    expect(mix.levels.uneasy).toBeLessThan(0.01);
  });

  it('content lifts the track a little and brightens it; hungry drops it a little', () => {
    const content = run(new SoundMix(M), 2, { mood: 'content' });
    expect(content.area).toBeGreaterThan(1.05);
    expect(content.areaBright).toBeGreaterThan(M.bright.normal * 1.4);
    const hungry = run(new SoundMix(M), 2, { mood: 'hungry' });
    expect(hungry.area).toBeLessThan(0.9);
    expect(hungry.area).toBeGreaterThan(0.6);
  });

  it('a chime joins in company and a shimmer while curious, one at a time', () => {
    const social = run(new SoundMix(M), 3, { mood: 'social' });
    expect(near(social.chime, M.chime, 0)).toBe(true);
    expect(social.shimmer).toBe(0);
    const curious = run(new SoundMix(M), 3, { mood: 'curious' });
    expect(near(curious.shimmer, M.shimmer, 0)).toBe(true);
    expect(curious.chime).toBe(0);
  });

  it('hidden under cover muffles the music and the ambience', () => {
    const levels = run(new SoundMix(M), 1, { hidden: true });
    expect(levels.muffle).toBeLessThan(M.hidden * 1.3);
    const out = run(new SoundMix(M), 1, {});
    expect(out.muffle).toBeCloseTo(M.open);
  });

  it('frozen stops the shrimp’s own sounds and brings the ambience forward; soft lowers and dulls them', () => {
    const frozen = run(new SoundMix(M), 1, { frozen: true });
    expect(frozen.own).toBeLessThan(0.05);
    expect(frozen.ambience).toBeGreaterThan(1.3);
    const soft = run(new SoundMix(M), 1, { soft: true });
    expect(near(soft.own, M.soft.level, 1)).toBe(true);
    expect(soft.ownBright).toBeLessThan(M.soft.bright * 1.3);
  });

  it('being cornered takes the sound with the dark, and gives it back slowly', () => {
    const mix = new SoundMix(M);
    expect(run(mix, DT, { mood: 'afraid', dark: 1 }).heard).toBe(0);
    const soon = run(mix, 1, { mood: 'afraid', dark: 0 });
    expect(soon.heard).toBeLessThan(0.75);
    expect(soon.heard).toBeGreaterThan(0);
    expect(run(mix, 3, { mood: 'afraid', dark: 0 }).heard).toBeGreaterThan(0.95);
  });

  it('never changes in under half a second', () => {
    for (const input of [
      { mood: 'content' as const },
      { mood: 'hungry' as const },
      { mood: 'social' as const },
      { hidden: true },
    ]) {
      const mix = new SoundMix(M);
      const before = { ...mix.levels };
      const target = mix.target({ ...QUIET_INPUT, ...input });
      const after = run(mix, 0.1, input);
      for (const key of ['area', 'chime'] as const) {
        if (target[key] === before[key]) continue;
        expect(near(after[key], target[key], before[key], 0.5), `${key} after 0.1 s`).toBe(false);
      }
      // Filters move by octaves.
      const log = Math.log2;
      if (target.muffle !== before.muffle) {
        expect(near(log(after.muffle), log(target.muffle), log(before.muffle), 0.5)).toBe(false);
      }
    }
  });
});

describe('what is heard, and what is captioned', () => {
  it('the bird: a low swell and its shadow, then it steps in, then a splash, then the water settles', () => {
    expect(stageCue('bird', 'cue')).toEqual({ sound: 'threatCue', caption: 'caption.shadow' });
    expect(stageCue('bird', 'presence')).toEqual({ sound: 'step', caption: 'caption.step' });
    expect(stageCue('bird', 'chase')).toBeNull();
    expect(strikeCue('bird')).toEqual({ sound: 'splash', caption: 'caption.strike' });
    expect(RELIEF).toEqual({ sound: 'relief', caption: 'caption.relief' });
    expect(strikeCue('fish')).toEqual({ sound: 'rush', caption: 'caption.rush' });
  });

  it('the net: its engine far off, then overhead', () => {
    expect(stageCue('net', 'cue')).toEqual({ sound: 'threatCue', caption: 'caption.engineFar' });
    expect(stageCue('net', 'presence')).toEqual({ sound: null, caption: 'caption.engineNear' });
    expect(stageCue('net', 'release')).toBeNull();
  });

  it('every caption is written in both languages', () => {
    const english: Record<string, string> = en;
    const french: Record<string, string> = fr;
    const keys = ['caption.shadow', 'caption.step', 'caption.strike', 'caption.rush'];
    for (const key of [
      ...keys,
      'caption.relief',
      'caption.alarm',
      'caption.engineFar',
      'caption.engineNear',
    ]) {
      expect(english[key], key).toMatch(/^\[.+\]$/);
      expect(french[key], key).toMatch(/^\[.+\]$/);
    }
  });

  it('the shrimp’s own lasting sounds follow what it does', () => {
    expect(ownLoops({ mode: 'walk', speed: 10, activity: 'grazing' }).graze).toBe(1);
    expect(ownLoops({ mode: 'rest', speed: 0, activity: 'sensing' }).sense).toBe(1);
    expect(ownLoops({ mode: 'rest', speed: 0, activity: 'free' })).toEqual({
      graze: 0,
      sense: 0,
      burrow: 0,
    });
    // The sand hisses while it digs, not while it lies dug in.
    const dig = (depth: number) =>
      ownLoops({ mode: 'rest', speed: 0, activity: 'burrowing', depth }).burrow;
    expect([dig(0), dig(0.5), dig(1)]).toEqual([0, 1, 0]);
  });

  it('the engine grows from the cue to the hull overhead, and goes with the net', () => {
    const at = (stage: Parameters<typeof engineLevel>[1]) =>
      engineLevel('net', stage, SOUND.engine) as number;
    expect(at('cue')).toBeLessThan(at('presence'));
    expect(at('chase')).toBe(at('presence'));
    expect([at('release'), at('idle')]).toEqual([0, 0]);
    expect(SOUND.engine.far).toBeLessThan(at('cue'));
    expect(engineLevel('bird', 'cue', SOUND.engine)).toBeNull();
  });

  it('a caption holds as long as its sound, at least 2 s, and a new one takes its place', () => {
    const line = new CaptionLine(SOUND.caption);
    line.show({ key: 'caption.shadow', params: {} }, null);
    const { fade, least } = SOUND.caption;
    let shown = 0;
    while (line.step(DT).caption) shown += DT;
    expect(shown).toBeGreaterThan(least + 2 * fade - 2 * DT);
    expect(shown).toBeLessThan(least + 2 * fade + 2 * DT);

    line.show({ key: 'caption.shadow', params: {} }, 5);
    shown = 0;
    while (line.step(DT).caption) shown += DT;
    expect(shown).toBeGreaterThan(5);

    line.show({ key: 'caption.shadow', params: {} }, null);
    line.step(0.5);
    line.show({ key: 'caption.alarm', params: { name: 'Nacre' } }, null);
    expect(line.showing?.key).toBe('caption.alarm');
    expect(line.step(DT).alpha).toBeLessThan(0.2);
  });

  it('each sound has its slider', () => {
    expect(busOf('music.uneasy')).toBe('music');
    expect(busOf('layer.chime')).toBe('music');
    expect(busOf('amb.mangrove')).toBe('ambience');
    expect(busOf('bell')).toBe('effects');
    expect(busOf('tap')).toBe('effects');
  });
});
