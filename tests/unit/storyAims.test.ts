import { describe, expect, it } from 'vitest';
import {
  isAimDone,
  isUrgent,
  STORY_AIMS,
  storyAim,
  type StoryMoment,
} from '../../src/core/progress/storyAims';
import { WayHint } from '../../src/core/progress/wayHint';
import { atSide } from '../../src/core/world/zones';
import { AIM_LEADS, AIM_PROMPTS } from '../../src/data/aims';
import { channel } from '../../src/data/areas/channel';
import { lagoon } from '../../src/data/areas/lagoon';
import { mangrove } from '../../src/data/areas/mangrove';
import { openSea } from '../../src/data/areas/openSea';
import { shadow } from '../../src/data/areas/shadow';
import { STORY_STEPS } from '../../src/data/story';
import en from '../../src/locales/en.json';

const at = (
  chapter: number,
  done: string[] = [],
  more: Partial<StoryMoment> = {},
): StoryMoment => ({
  chapter,
  done: new Set(done),
  hunter: null,
  molt: 'none',
  phase: null,
  zones: new Set(),
  ...more,
});

describe("the story's aims (doc 12, D57)", () => {
  it('the Drift asks for the brown water from its start, then for the roots', () => {
    expect(storyAim(at(0))).toBe('brown');
    expect(storyAim(at(0, ['s0.motes']))).toBe('brown');
    expect(storyAim(at(0, ['s0.brown']))).toBe('roots');
    const landed = at(0, ['s0.brown'], { over: true });
    expect(storyAim(landed)).toBeNull();
    expect(isAimDone('roots', landed)).toBe(true);
  });

  it('the mangrove asks for each thing that opens its way out, in order', () => {
    const steps = ['s1.fill', 's1.sense', 's1.bird', 's1.greet', 's1.molt'];
    const asked = steps.map((_, index) => storyAim(at(1, steps.slice(0, index))));
    expect(asked).toEqual(['fill', 'sense', 'deeper', 'greet', 'look']);
    expect(storyAim(at(1, steps.slice(0, 4), { molt: 'signal' }))).toBe('shell');
    expect(storyAim(at(1, steps.slice(0, 4), { molt: 'shelter' }))).toBe('shell');
    expect(storyAim(at(1, steps.slice(0, 4), { molt: 'molt' }))).toBeNull();
    expect(storyAim(at(1, steps.slice(0, 4), { molt: 'soft' }))).toBe('soft');
    expect(storyAim(at(1, steps))).toBe('salt');
  });

  it('someone greeted before the bird came is still sent to the clearing', () => {
    expect(storyAim(at(1, ['s1.fill', 's1.sense', 's1.greet']))).toBe('deeper');
  });

  it('a hunter comes before anything else, and is done once it has gone', () => {
    const bird = at(1, ['s1.fill', 's1.sense'], { hunter: 'bird' });
    expect(storyAim(bird)).toBe('shadow');
    expect(storyAim({ ...bird, molt: 'signal' })).toBe('shadow');
    expect(isAimDone('shadow', bird)).toBe(false);
    expect(isAimDone('shadow', at(1))).toBe(true);
    expect(storyAim(at(3, [], { hunter: 'fish' }))).toBe('fish');
    expect(storyAim(at(4, [], { hunter: 'net' }))).toBe('net');
    // In the blue there is nowhere to hide, and the others are the way out.
    const grown = ['s5.molt', 's5.blue'];
    expect(storyAim(at(5, grown, { hunter: 'fish' }))).toBe('join');
    expect(storyAim(at(5, grown, { hunter: 'fish', zones: new Set(['D']) }))).toBe('still');
    expect(isUrgent('shadow')).toBe(true);
    expect(isUrgent('greet')).toBe(false);
  });

  it('the lagoon asks for what its time of day allows', () => {
    expect(storyAim(at(2, [], { phase: 'day' }))).toBe('sand');
    expect(storyAim(at(2, ['s2.burrow'], { phase: 'dusk' }))).toBe('dusk');
    expect(storyAim(at(2, [], { phase: 'dusk' }))).toBe('dusk');
    expect(storyAim(at(2, ['s2.dusk'], { phase: 'dusk' }))).toBe('bond');
    expect(storyAim(at(2, [], { phase: 'night' }))).toBe('bond');
    expect(storyAim(at(2, ['s2.bond'], { phase: 'night' }))).toBe('dawn');
    // Once the dawn's fish has gone, the molt and the way out are all that is left.
    expect(storyAim(at(2, ['s2.fish'], { phase: 'day' }))).toBe('look');
    expect(storyAim(at(2, ['s2.fish', 's2.molt'], { phase: 'day' }))).toBe('sea');
  });

  it('the channel, the shadow and the open sea', () => {
    expect(storyAim(at(3))).toBe('tide');
    // Closed until the fish has gone twice: nobody is sent to it before.
    expect(storyAim(at(3, ['s3.tide']))).toBe('tide');
    expect(storyAim(at(3, ['s3.tide', 's3.fish2']))).toBe('sea');
    expect(storyAim(at(4))).toBe('sea');
    expect(storyAim(at(4, ['s4.net']))).toBe('others');
    expect(storyAim(at(4, ['s4.net', 's4.shoal']))).toBe('sea');
    expect(storyAim(at(5))).toBe('look');
    expect(storyAim(at(5, ['s5.blue'], { molt: 'signal' }))).toBe('shell');
    expect(storyAim(at(5, ['s5.molt']))).toBe('blue');
    const grown = ['s5.molt', 's5.blue'];
    expect(storyAim(at(5, grown, { zones: new Set(['B']) }))).toBe('join');
    expect(storyAim(at(5, grown, { zones: new Set(['B', 'D']) }))).toBe('still');
    expect(storyAim(at(5, [...grown, 's5.spawn']))).toBeNull();
  });

  it('an aim that only gives way to another is not struck through', () => {
    expect(isAimDone('deeper', at(1, ['s1.bird']))).toBe(false);
    expect(isAimDone('look', at(1, [], { molt: 'signal' }))).toBe(false);
    expect(isAimDone('greet', at(1, ['s1.greet']))).toBe(true);
    expect(isAimDone('shell', at(1, [], { molt: 'molt' }))).toBe(true);
    expect(isAimDone('soft', at(1, [], { molt: 'hardened' }))).toBe(true);
    expect(isAimDone('sea', at(3, [], { over: true }))).toBe(true);
  });

  it('no step of the story leaves the player with nothing asked', () => {
    // Whatever was done before, in any order, each place has an aim until it is over.
    for (let chapter = 0; chapter <= 5; chapter++) {
      const steps = STORY_STEPS.filter((step) => step.chapter === chapter).map(({ id }) => id);
      const open = steps.filter((id) => id !== 's5.spawn');
      for (let mask = 0; mask < 1 << open.length; mask++) {
        const done = open.filter((_, bit) => mask & (1 << bit));
        for (const phase of ['day', 'dusk', 'night', 'dawn'] as const) {
          expect(storyAim(at(chapter, done, { phase }))).not.toBeNull();
        }
      }
    }
  });

  it('each aim has its words, and leads only to what its place has', () => {
    for (const aim of STORY_AIMS) expect(en).toHaveProperty([`line.aim.${aim}`]);
    for (const prompt of Object.values(AIM_PROMPTS)) expect(en).toHaveProperty([prompt]);
    const { deeper, blue, join, others } = AIM_LEADS;
    expect(
      mangrove.triggers?.some(({ id }) => id === (deeper as { trigger: string }).trigger),
    ).toBe(true);
    for (const lead of [blue, join]) {
      expect(openSea.zones?.some(({ id }) => id === (lead as { zone: string }).zone)).toBe(true);
    }
    expect((others as { zone: string }).zone).toBe(shadow.regroup);
    for (const area of [mangrove, lagoon, channel, shadow]) {
      expect(area.exits?.some((exit) => !exit.back)).toBe(true);
    }
  });
});

describe('the arrow for a player who is lost (T304)', () => {
  const tuning = { after: 20, hurry: 2, step: 2, near: 3 };

  it('comes after a while without getting nearer, and stays until the aim is done', () => {
    const hint = new WayHint(tuning);
    hint.step(1, 'shell', 30);
    hint.step(18, 'shell', 35);
    expect(hint.due).toBe(false);
    hint.step(1, 'shell', 35);
    expect(hint.due).toBe(true);
    // On the way at last, it still shows it.
    hint.step(1, 'shell', 12);
    expect(hint.due).toBe(true);
    hint.step(1, 'shell', 2.5);
    expect(hint.due).toBe(false);
    hint.step(1, 'shell', 6);
    expect(hint.due).toBe(true);
    hint.step(1, 'join', 20);
    expect(hint.due).toBe(false);
  });

  it('never comes to someone who gets nearer, is busy, or has nowhere to go', () => {
    const hint = new WayHint(tuning);
    for (let away = 40; away > 4; away -= 2) hint.step(15, 'salt', away);
    expect(hint.due).toBe(false);
    hint.step(100, 'salt', 4, { busy: true });
    expect(hint.due).toBe(false);
    hint.step(100, 'look', null);
    expect(hint.due).toBe(false);
  });

  it('comes much sooner to someone a hunter is after', () => {
    const hint = new WayHint(tuning);
    hint.step(1.9, 'fish', 8, { hurry: true });
    expect(hint.due).toBe(false);
    hint.step(0.2, 'fish', 8, { hurry: true });
    expect(hint.due).toBe(true);
  });

  it('small steps to and fro are not progress', () => {
    const hint = new WayHint(tuning);
    for (let second = 0; second < 21; second++) hint.step(1, 'deeper', 20 - (second % 2));
    expect(hint.due).toBe(true);
  });
});

describe('the open edges of a place (T303)', () => {
  it('are felt close to the sides named, and only there', () => {
    const { size, openEdges = [] } = openSea;
    expect(openEdges).toEqual(['left', 'top', 'bottom']);
    expect(atSide(41, 2300, size, openEdges, 90)).toBe(true);
    expect(atSide(3000, 5960, size, openEdges, 90)).toBe(true);
    expect(atSide(5990, 3000, size, openEdges, 90)).toBe(false);
    expect(atSide(3000, 3000, size, openEdges, 90)).toBe(false);
  });
});
