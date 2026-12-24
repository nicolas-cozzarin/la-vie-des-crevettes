import { describe, expect, it } from 'vitest';
import { EventBus } from '../../src/core/events';
import type { GameEvents } from '../../src/core/gameEvents';
import { voiceFor } from '../../src/core/audio/voice';
import { NarrationQueue } from '../../src/core/narration/NarrationQueue';
import { newLife } from '../../src/core/progress/life';
import type { AreaId } from '../../src/core/world/kinds';
import { NARRATION_LINES } from '../../src/data/story';
import { MOLT, NARRATION, SOUND, STORY } from '../../src/data/tuning';
import { VOICE } from '../../src/data/voice';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';
import type { Narrator } from '../../src/systems/Narrator';
import { StoryTeller, type StoryFrame } from '../../src/systems/StoryTeller';

/** A quiet moment: nothing near, nothing felt. */
const QUIET: StoryFrame = {
  dt: 0.1,
  hunger: 0.4,
  mood: 'calm',
  sensing: false,
  tucked: false,
  wary: false,
  tired: false,
  frozen: false,
  veryHungry: false,
  visit: false,
  hunter: null,
  foodHere: true,
  nearestShrimp: Infinity,
  atWayOut: false,
  premolt: false,
};

/** The story of a place told to the real queue, and every line in the order it was said. */
function telling(
  area: AreaId,
  said: readonly string[] = [],
  letters: (key: string) => number = () => 40,
  spoken?: (key: string) => number,
) {
  const life = newLife();
  for (const key of said) life.narrated.add(key);
  const bus = new EventBus<GameEvents>();
  const queue = new NarrationQueue(NARRATION_LINES, NARRATION, letters, life.narrated, spoken);
  const narrator = {
    say: (key: string, _params?: Record<string, string>, fits?: () => boolean) =>
      queue.say(key, fits),
    fact: (card: string) => queue.say(`fact.${card}`),
    tells: (key: string) => queue.tells(key),
    holdFacts: (held: boolean) => {
      queue.holdYielding = held;
    },
    hurry: (aloud?: boolean) => queue.hurry(aloud),
    get tellsFacts() {
      return queue.yielding;
    },
  } as unknown as Narrator;
  const teller = new StoryTeller(bus, narrator, life, area, 'algaeFilm');
  const order: string[] = [];
  const run = (seconds: number, frame: Partial<StoryFrame> = {}): void => {
    for (let t = 0; t < seconds - 1e-9; t += 0.1) {
      teller.update({ ...QUIET, ...frame });
      queue.step(0.1);
      const key = queue.current?.key;
      if (key && order[order.length - 1] !== key) order.push(key);
    }
  };
  return { life, bus, queue, teller, order, run };
}

describe('the narrator says what is happening (D59)', () => {
  it('sends her to look for food only while she is hungry, and where there is some', () => {
    const story = telling('mangrove', ['narr.mood.calm']);
    story.bus.emit('card:unlocked', { id: 'toLight' });
    story.run(NARRATION.settle + 1);
    story.bus.emit('mood:changed', { who: 'player', from: 'calm', to: 'hungry' });
    story.run(2, { mood: 'hungry' });
    // She ate before the line's turn came.
    story.bus.emit('mood:changed', { who: 'player', from: 'hungry', to: 'calm' });
    story.run(20);
    expect(story.order).toEqual(['fact.toLight']);

    const sea = telling('openSea', ['narr.mood.calm']);
    sea.run(0.1, { foodHere: false });
    sea.bus.emit('mood:changed', { who: 'player', from: 'calm', to: 'hungry' });
    sea.run(20, { mood: 'hungry', veryHungry: true, foodHere: false });
    expect(sea.order).toEqual([]);
  });

  it('warns of the bird at once, over a fact, which is told again once it has gone', () => {
    const story = telling('mangrove', ['narr.mood.calm']);
    story.bus.emit('card:unlocked', { id: 'toLight' });
    story.run(2);
    expect(story.queue.current?.key).toBe('fact.toLight');
    story.run(1.5, { hunter: 'bird', visit: true });
    expect(story.queue.current?.key).toBe('narr.c1.bird');
    story.run(12, { hunter: 'bird', visit: true, tucked: true });
    expect(story.order).toEqual(['fact.toLight', 'narr.c1.bird', 'narr.c1.cover']);
    story.run(10);
    expect(story.order.at(-1)).toBe('fact.toLight');
  });

  it('does not tell her to hide when she is hidden already', () => {
    const story = telling('mangrove', ['narr.mood.calm', 'narr.c1.cover']);
    story.run(5, { hunter: 'bird', visit: true, tucked: true });
    expect(story.order).toEqual([]);
  });

  it('says what the trails are only while there is one to see', () => {
    const story = telling('mangrove', ['narr.mood.calm']);
    story.run(5, { sensing: true, trails: false });
    expect(story.order).toEqual([]);
    story.run(STORY.trails + 0.2, { sensing: true, trails: true });
    expect(story.order).toEqual(['narr.c1.sensed']);
  });

  it('tells of the net in time, and not once it has gone', () => {
    const story = telling('shadow', ['narr.mood.calm']);
    story.run(4, { hunter: 'net', visit: true, netCue: true });
    story.run(2, { hunter: 'net', visit: true });
    expect(story.order).toEqual(['narr.c4.sound', 'narr.c4.hull']);

    const late = telling('shadow', ['narr.mood.calm']);
    late.run(0.5, { hunter: 'net', visit: true, netCue: true });
    late.run(0.5, { hunter: 'net', visit: true });
    late.run(10);
    expect(late.order).toEqual(['narr.c4.sound']);
  });

  it('finds the others again after the net, all of them or not', () => {
    for (const [missing, line] of [
      [0, 'narr.c4.all'],
      [1, 'narr.c4.some'],
    ] as const) {
      const story = telling('shadow', ['narr.mood.calm', 'narr.c4.after', 'narr.c4.alone']);
      if (missing) story.teller.lost();
      story.bus.emit('threat:stage', { kind: 'net', stage: 'release' });
      story.run(1, { shoalNear: 3 });
      expect(story.order).toEqual([line]);
      expect(story.teller.tellsFound).toBe(true);
      // The loss is told once.
      story.run(30, { shoalNear: 3 });
      expect(story.order).toEqual([line]);
      expect(story.teller.tellsFound).toBe(false);
    }
  });

  it('leaves out what happened too long ago', () => {
    const story = telling('mangrove', ['narr.mood.calm']);
    const long = STORY.late + 1;
    story.queue.say('narr.c5.others');
    story.queue.say('narr.c5.one');
    story.bus.emit('bond:changed', { with: 'nacre', stage: 'familiar', value: 0.2 });
    story.run(long + 10);
    expect(story.order).toEqual(['narr.c5.others', 'narr.c5.one']);
    expect(story.life.narrated.has('narr.c1.nacre')).toBe(false);
  });

  it('says that the new shell is soft while it is soft, in every voice and without one (T328)', () => {
    for (const [lang, texts] of Object.entries({ fr, en, es })) {
      for (const aloud of [true, false]) {
        const text = (key: string): string => (texts as Record<string, string>)[key] ?? '';
        const spoken = (key: string): number => {
          const take = aloud ? voiceFor(VOICE, lang, key, text(key)) : null;
          return take ? SOUND.voice.lead + take.seconds + SOUND.voice.rest : 0;
        };
        const story = telling('mangrove', ['narr.mood.calm'], (key) => text(key).length, spoken);
        story.teller.moltPhase('molt');
        story.run(MOLT.molt);
        // The old shell is off, and its card comes.
        story.bus.emit('card:unlocked', { id: 'molt' });
        story.teller.moltPhase('soft');
        story.run(MOLT.soft);
        expect(story.order).toEqual(['narr.c1.molt', 'fact.molt', 'narr.c1.soft']);
        // Its words are over as the shell hardens, so that it is not said of a hard one.
        const words =
          spoken('narr.c1.soft') ||
          NARRATION.fadeIn + NARRATION.perLetter * text('narr.c1.soft').length;
        expect(story.queue.age, `${lang}, ${aloud ? 'aloud' : 'read'}`).toBeGreaterThan(words);
        story.teller.moltPhase('hardened');
        story.run(NARRATION.fadeOut + 0.2);
        expect(story.order.at(-1)).toBe('narr.c1.hard');
      }
    }
  });
});
