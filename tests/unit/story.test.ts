import { describe, expect, it } from 'vitest';
import { NarrationQueue, type NarrationLine } from '../../src/core/narration/NarrationQueue';
import { Story } from '../../src/core/progress/Story';
import { NARRATION_LINES, STORY_STEPS } from '../../src/data/story';
import { NARRATION } from '../../src/data/tuning';
import en from '../../src/locales/en.json';

const LINES: Record<string, NarrationLine> = {
  must: { must: true },
  must2: { must: true },
  fact: { must: true, yields: true },
  fact2: { must: true, yields: true },
  plain: {},
  plain2: {},
  again: { must: true, each: true, every: 40 },
  often: { each: true },
  warn: { must: true, now: true },
  warn2: { must: true, now: true },
};

/** Every line is 10 letters: 0.6 + 4 + 0.6 + 0.8 = 6 s on screen. */
const queue = () => new NarrationQueue(LINES, NARRATION, () => 10);

function run(narration: NarrationQueue, seconds: number): void {
  for (let t = 0; t < seconds - 1e-9; t += 0.1) narration.step(0.1);
}

describe('narration', () => {
  it('sets aside the facts that wait, but one, and tells which (T323)', () => {
    const narration = queue();
    narration.say('must');
    narration.say('fact');
    narration.say('fact2');
    narration.say('must2');
    expect(narration.setAside('fact2')).toEqual(['fact']);
    run(narration, 13);
    expect(narration.shown.has('must2')).toBe(true);
    run(narration, 13);
    expect(narration.shown.has('fact2')).toBe(true);
    expect(narration.shown.has('fact')).toBe(false);
  });

  it('begins no line that yields while they are held, and shows the others (T253)', () => {
    const narration = queue();
    narration.holdYielding = true;
    narration.say('fact');
    run(narration, 10);
    expect(narration.current).toBeNull();
    narration.say('must');
    expect(narration.current?.key).toBe('must');
    narration.holdYielding = false;
    run(narration, 5);
    expect(narration.current?.key).toBe('must');
    run(narration, 2);
    expect(narration.current?.key).toBe('fact');
  });

  it('names the lines it holds back, so that the next place can say them (T305)', () => {
    const narration = queue();
    narration.say('must');
    narration.say('fact');
    expect(narration.heldBack).toEqual([]);
    narration.holdYielding = true;
    expect(narration.heldBack).toEqual(['fact']);
    run(narration, 10);
    // Held for good: nothing shows, and it is still named.
    expect(narration.current).toBeNull();
    expect(narration.heldBack).toEqual(['fact']);
  });

  it('gives the line of the same moment 2 s to go ahead of a fact (T310)', () => {
    const narration = queue();
    narration.say('fact');
    run(narration, 1.5);
    expect(narration.current).toBeNull();
    narration.say('must');
    expect(narration.current?.key).toBe('must');
    run(narration, 6.2);
    expect(narration.current?.key).toBe('fact');
  });

  it('tells whether a line that yields is on screen, or waits and may begin (T254)', () => {
    const narration = queue();
    expect(narration.yielding).toBe(false);
    narration.say('must');
    expect(narration.yielding).toBe(false);
    narration.say('fact');
    expect(narration.yielding).toBe(true);
    narration.holdYielding = true;
    expect(narration.yielding).toBe(false);
    narration.holdYielding = false;
    run(narration, 7);
    expect(narration.current?.key).toBe('fact');
    // Begun already, it is said to its end.
    narration.holdYielding = true;
    expect(narration.yielding).toBe(true);
    run(narration, 7);
    expect(narration.yielding).toBe(false);
  });

  it('shows a line for 4 s plus 0.06 s a letter, with its fades', () => {
    const narration = queue();
    expect(narration.lengthOf('plain')).toBeCloseTo(6);
    narration.say('plain');
    run(narration, 0.3);
    expect(narration.current?.alpha).toBeCloseTo(0.5);
    run(narration, 2);
    expect(narration.current).toEqual({ key: 'plain', alpha: 1 });
    run(narration, 4);
    expect(narration.current).toBeNull();
  });

  it('shows one line at a time: a must line waits its turn', () => {
    const narration = queue();
    narration.say('plain');
    expect(narration.say('must')).toBe(true);
    expect(narration.current?.key).toBe('plain');
    run(narration, 6.05);
    expect(narration.current?.key).toBe('must');
  });

  it("lets the moment's own must lines go ahead of a waiting fact (D48)", () => {
    const narration = queue();
    narration.say('plain');
    narration.say('fact');
    narration.say('fact2');
    narration.say('must');
    narration.say('must2');
    const order: string[] = [];
    for (let t = 0; t < 40; t += 0.1) {
      narration.step(0.1);
      const key = narration.current?.key;
      if (key && order[order.length - 1] !== key) order.push(key);
    }
    expect(order).toEqual(['plain', 'must', 'must2', 'fact', 'fact2']);
  });

  it('lets a must line said in the same moment go ahead of a fact said just before it', () => {
    const narration = queue();
    narration.say('fact');
    narration.say('must');
    narration.step(0.1);
    expect(narration.current?.key).toBe('must');
    run(narration, 6);
    expect(narration.current?.key).toBe('fact');
  });

  it('hurries the line on screen: it goes once its words are read, or at once if they are (T326)', () => {
    // Ten letters: 0.6 s to come, 0.6 s to read, 0.8 s to go.
    const early = queue();
    early.say('must');
    run(early, 0.3);
    early.hurry();
    run(early, 1.5);
    expect(early.current?.key).toBe('must');
    run(early, 0.3);
    expect(early.current).toBeNull();

    const late = queue();
    late.say('must');
    run(late, 3);
    late.hurry();
    run(late, 0.4);
    expect(late.current?.alpha).toBeLessThan(0.6);
    run(late, 0.5);
    expect(late.current).toBeNull();
  });

  it('lets a voice end before a hurried line goes', () => {
    const spoken = new NarrationQueue(
      LINES,
      NARRATION,
      () => 10,
      new Set(),
      () => 3,
    );
    spoken.say('must');
    run(spoken, 1);
    spoken.hurry();
    run(spoken, 1.9);
    expect(spoken.current?.alpha).toBe(1);
    run(spoken, 1);
    expect(spoken.current).toBeNull();
  });

  it('hurries only a line with a voice when asked to, and leaves the others their time (T186)', () => {
    const stays = (voice: number): number => {
      const one = new NarrationQueue(
        LINES,
        NARRATION,
        () => 40,
        new Set(),
        () => voice,
      );
      one.say('must');
      let time = 0;
      while (one.current && time < 20) {
        one.hurry(true);
        one.step(0.1);
        time += 0.1;
      }
      return time;
    };
    expect(stays(3)).toBeCloseTo(3 + NARRATION.fadeOut, 0);
    expect(stays(0)).toBeCloseTo(
      NARRATION.fadeIn + NARRATION.hold + 40 * NARRATION.perLetter + NARRATION.fadeOut,
      0,
    );
  });

  it('knows which line it still has to tell, and for how long it has told one', () => {
    const narration = queue();
    narration.say('must');
    narration.say('fact');
    run(narration, 1);
    expect(narration.age).toBeCloseTo(1);
    expect(narration.tells('must')).toBe(true);
    expect(narration.tells('fact')).toBe(true);
    run(narration, 14);
    expect(narration.tells('fact')).toBe(false);
    expect(narration.age).toBe(0);
  });

  it('drops any other line within 20 s of the last, and lets it try again later', () => {
    const narration = queue();
    narration.say('must');
    run(narration, 7);
    expect(narration.say('plain')).toBe(false);
    run(narration, 14);
    expect(narration.say('plain')).toBe(true);
  });

  it('drops a line while a must line waits', () => {
    const narration = queue();
    narration.say('must');
    narration.say('must2');
    run(narration, 30);
    expect(narration.say('plain')).toBe(true);
    const busy = queue();
    busy.say('must');
    busy.say('must2');
    expect(busy.say('plain')).toBe(false);
  });

  it('shows a line once in a life, unless it shows each time', () => {
    const narration = queue();
    narration.say('must');
    run(narration, 30);
    expect(narration.say('must')).toBe(false);
    narration.say('often');
    run(narration, 30);
    expect(narration.say('often')).toBe(true);
  });

  it('keeps a line that shows each time to its own spacing', () => {
    const narration = queue();
    narration.say('again');
    run(narration, 30);
    expect(narration.say('again')).toBe(false);
    run(narration, 10);
    expect(narration.say('again')).toBe(true);
  });

  it('remembers what was shown in an earlier part of the life', () => {
    const narration = new NarrationQueue(LINES, NARRATION, () => 10, new Set(['must']));
    expect(narration.say('must')).toBe(false);
  });

  it('leaves out a line whose moment has passed when its turn comes (T310)', () => {
    const narration = queue();
    let still = true;
    narration.say('must');
    expect(narration.say('must2', () => still)).toBe(true);
    still = false;
    run(narration, 7);
    expect(narration.busy).toBe(false);
    // It has not been said, so it may be another time.
    still = true;
    expect(narration.say('must2', () => still)).toBe(true);
    expect(narration.current?.key).toBe('must2');
  });

  it('lets a warning go first, as soon as the words on screen have been read (T311)', () => {
    const narration = queue();
    narration.say('must');
    narration.say('must2');
    run(narration, 0.5);
    narration.say('warn');
    // 0.6 s to come in and 0.6 s to read ten letters, then 0.8 s to go.
    run(narration, 1.7);
    expect(narration.current?.key).toBe('warn');
    // A warning does not cut another short.
    narration.say('warn2');
    run(narration, 5);
    expect(narration.current?.key).toBe('warn');
    run(narration, 1.1);
    expect(narration.current?.key).toBe('warn2');
    run(narration, 6);
    expect(narration.current?.key).toBe('must2');
  });

  it("lets a line's voice end before a warning, and cuts a fact at once (T311)", () => {
    const voiced = new NarrationQueue(
      LINES,
      NARRATION,
      () => 10,
      new Set(),
      () => 4,
    );
    voiced.say('must');
    voiced.say('warn');
    run(voiced, 4.6);
    expect(voiced.current?.key).toBe('must');
    run(voiced, 0.4);
    expect(voiced.current?.key).toBe('warn');

    const narration = queue();
    narration.say('fact');
    run(narration, 2);
    narration.say('warn');
    expect(narration.current).toMatchObject({ key: 'fact', cut: true });
    run(narration, 0.9);
    expect(narration.current?.key).toBe('warn');
    // The fact is told again, from its start.
    run(narration, 6.1);
    expect(narration.current?.key).toBe('fact');
    expect(narration.current?.cut).toBeUndefined();
  });

  it('knows nothing of a line it was not given', () => {
    expect(queue().say('narr.unknown')).toBe(false);
  });

  it('has a text for every line in the game', () => {
    const texts: Record<string, string> = en;
    for (const key of Object.keys(NARRATION_LINES)) expect(texts, key).toHaveProperty([key]);
  });
});

describe('story', () => {
  it('is done with the motes after five', () => {
    const story = new Story(STORY_STEPS);
    for (let bite = 0; bite < 4; bite++) {
      expect(story.hear({ kind: 'eaten', food: 'microalgae' })).toEqual([]);
    }
    expect(story.hear({ kind: 'eaten', food: 'microalgae' })).toEqual(['s0.motes']);
    expect(story.hear({ kind: 'eaten', food: 'microalgae' })).toEqual([]);
  });

  it('prompts the first step of a chapter that is not done', () => {
    const story = new Story(STORY_STEPS);
    expect(story.current(0)).toBe('s0.motes');
    expect(story.current(1)).toBe('s1.fill');
  });

  it('does a later step even while an earlier one is open', () => {
    const story = new Story(STORY_STEPS);
    expect(story.hear({ kind: 'zone', area: 'drift', zone: 'D' })).toEqual(['s0.brown']);
    expect(story.current(0)).toBe('s0.motes');
    expect(story.hear({ kind: 'greeting' })).toEqual(['s1.greet']);
    expect(story.current(1)).toBe('s1.fill');
  });

  it('is full at a hunger of 0.15, and has used Sense after 1.5 s', () => {
    const story = new Story(STORY_STEPS);
    expect(story.hear({ kind: 'hunger', value: 0.2 })).toEqual([]);
    expect(story.hear({ kind: 'hunger', value: 0.15 })).toEqual(['s1.fill']);
    expect(story.hear({ kind: 'sense', seconds: 1 })).toEqual([]);
    expect(story.hear({ kind: 'sense', seconds: 1.6 })).toEqual(['s1.sense']);
  });

  it('is away from the bird when its visit reaches release, however it went', () => {
    const story = new Story(STORY_STEPS);
    expect(
      story.hear({ kind: 'threat', threat: 'bird', stage: 'chase', area: 'mangrove' }),
    ).toEqual([]);
    expect(
      story.hear({ kind: 'threat', threat: 'bird', stage: 'release', area: 'mangrove' }),
    ).toEqual(['s1.bird']);
  });

  it('molts in the mangrove, and the zone must be in the right place', () => {
    const story = new Story(STORY_STEPS);
    expect(story.hear({ kind: 'zone', area: 'mangrove', zone: 'D' })).toEqual([]);
    // A molt in the lagoon is chapter 2's, and never the mangrove's.
    expect(story.hear({ kind: 'molt', area: 'lagoon' })).toEqual(['s2.molt']);
    expect(story.has('s1.molt')).toBe(false);
    expect(story.hear({ kind: 'molt', area: 'mangrove' })).toEqual(['s1.molt']);
    expect(story.has('s1.molt')).toBe(true);
    expect(story.current(1)).toBe('s1.fill');
  });

  it('follows the tide to the pool, and gets away from the fish twice in the channel (chapter 3)', () => {
    const story = new Story(STORY_STEPS);
    expect(story.hear({ kind: 'zone', area: 'channel', zone: 'C' })).toEqual([]);
    expect(story.hear({ kind: 'zone', area: 'channel', zone: 'D' })).toEqual(['s3.tide']);
    const away = { kind: 'threat', threat: 'fish', stage: 'release', area: 'channel' } as const;
    // The lagoon's fish is not the channel's.
    expect(story.hear({ ...away, area: 'lagoon' })).toEqual(['s2.fish']);
    expect(story.hear(away)).toEqual([]);
    expect(story.hear(away)).toEqual(['s3.fish2']);
    expect(story.current(3)).toBeNull();
  });

  it('remembers a fish that went before the save (T115)', () => {
    const story = new Story(STORY_STEPS, new Set(), { 'released.channel.fish': 1, tailFlips: 4 });
    expect(
      story.hear({ kind: 'threat', threat: 'fish', stage: 'release', area: 'channel' }),
    ).toEqual(['s3.fish2']);
  });

  it('gets out from under the net, then finds the shoal again, not before (chapter 4, T121)', () => {
    const story = new Story(STORY_STEPS);
    const three = { kind: 'shoal', area: 'shadow', near: 3 } as const;
    // The shoal close before the net counts for nothing.
    expect(story.hear(three)).toEqual([]);
    const passed = { kind: 'threat', threat: 'net', stage: 'release', area: 'shadow' } as const;
    expect(story.hear({ ...passed, stage: 'cornered' })).toEqual([]);
    expect(story.hear(passed)).toEqual(['s4.net']);
    expect(story.current(4)).toBe('s4.shoal');
    expect(story.hear({ ...three, near: 2 })).toEqual([]);
    // Three of them close somewhere else are not the shadow's.
    expect(story.hear({ ...three, area: 'channel' })).toEqual([]);
    expect(story.hear(three)).toEqual(['s4.shoal']);
    expect(story.current(4)).toBeNull();
  });

  it('molts the last time, goes down into the blue, and spawns only once full grown (chapter 5, T123)', () => {
    const story = new Story(STORY_STEPS);
    const still = { kind: 'still', area: 'openSea', zones: ['B', 'D'], seconds: 3 } as const;
    // Still in the gathering before the last molt: not yet.
    expect(story.hear(still)).toEqual([]);
    expect(story.hear({ kind: 'molt', area: 'openSea' })).toEqual(['s5.molt']);
    expect(story.current(5)).toBe('s5.blue');
    expect(story.hear({ kind: 'zone', area: 'openSea', zone: 'B' })).toEqual(['s5.blue']);
    // Still, but not for long enough, or not among the others.
    expect(story.hear({ ...still, seconds: 2.9 })).toEqual([]);
    expect(story.hear({ ...still, zones: ['B'] })).toEqual([]);
    expect(story.hear({ ...still, area: 'shadow' })).toEqual([]);
    expect(story.hear(still)).toEqual(['s5.spawn']);
    expect(story.current(5)).toBeNull();
  });

  it('starts from the steps an earlier part of the life finished', () => {
    const story = new Story(STORY_STEPS, new Set(['s0.motes', 's0.brown']));
    expect(story.current(0)).toBeNull();
  });
});
