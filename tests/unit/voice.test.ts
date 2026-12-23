import { describe, expect, it } from 'vitest';
import {
  voiceAhead,
  voiceFile,
  voiceFor,
  voiceLeftOver,
  voiceMark,
  voiceNeeds,
  voiceTakeOf,
  type VoiceList,
} from '../../src/core/audio/voice';
import { NarrationQueue } from '../../src/core/narration/NarrationQueue';
import { NARRATION, SOUND } from '../../src/data/tuning';

const TEXTS = {
  en: { 'narr.a': 'Salt.', 'narr.b': '{name} is soft.', 'fact.c': 'Five eyes.', 'hud.x': 'Menu' },
  fr: { 'narr.a': 'Du sel.', 'narr.b': '{name} est molle.', 'fact.c': 'Cinq.', 'hud.x': 'Menu' },
};
const LIST: VoiceList = {
  en: {
    'narr.a': { of: voiceMark('Salt.'), seconds: 1 },
    'narr.b.ecume': { of: voiceMark('Écume is soft.'), seconds: 2 },
    'fact.c': { of: voiceMark('Four eyes.'), seconds: 1.5 },
    'narr.gone': { of: voiceMark('Gone.'), seconds: 1 },
  },
  fr: {},
};

describe("the narrator's recordings", () => {
  it('a recording says a line only while the words are the same', () => {
    expect(voiceFor(LIST, 'en', 'narr.a', 'Salt.')?.seconds).toBe(1);
    expect(voiceFor(LIST, 'en', 'narr.a', 'Salt, again.')).toBeNull();
    expect(voiceFor(LIST, 'fr', 'narr.a', 'Salt.')).toBeNull();
    expect(voiceFor(LIST, 'de', 'narr.a', 'Salt.')).toBeNull();
  });

  it('the same words give the same mark, however their accents are stored', () => {
    expect(voiceMark('Écume')).toBe(voiceMark('E\u0301cume'));
    expect(voiceMark('Écume')).not.toBe(voiceMark('Ecume'));
    expect(voiceMark('')).toMatch(/^[0-9a-f]{8}$/);
  });

  it('a line with a name in it has a take for each name', () => {
    expect(voiceTakeOf('narr.b', { name: 'Écume' })).toBe('narr.b.ecume');
    expect(voiceTakeOf('narr.a')).toBe('narr.a');
    expect(voiceFile('fr', 'narr.b.ecume')).toBe('voice/fr/narr.b.ecume.mp3');
  });

  it('says what is recorded, changed and missing, and what no line asks for', () => {
    const needs = voiceNeeds(TEXTS, LIST, ['Nacre', 'Écume']);
    const states = Object.fromEntries(
      needs.map(({ lang, take, state }) => [`${lang}/${take}`, state]),
    );
    expect(states).toEqual({
      'en/narr.a': 'recorded',
      'en/narr.b.nacre': 'missing',
      'en/narr.b.ecume': 'recorded',
      'en/fact.c': 'changed',
      'fr/narr.a': 'missing',
      'fr/narr.b.nacre': 'missing',
      'fr/narr.b.ecume': 'missing',
      'fr/fact.c': 'missing',
    });
    expect(voiceLeftOver(LIST, needs)).toEqual(['en/narr.gone']);
  });

  it("fetches ahead a chapter's own lines that this life has not heard", () => {
    const lines = ['narr.c1.a', 'narr.c1.b', 'narr.c2.a', 'narr.mood.calm'];
    expect(voiceAhead(lines, 1, new Set(['narr.c1.a']))).toEqual(['narr.c1.b']);
  });
});

describe('a line that is said', () => {
  const lines = { short: {}, long: {} };
  const spoken = (key: string) => (key === 'long' ? 9 : 2);
  const queue = new NarrationQueue(lines, NARRATION, () => 10, new Set(), spoken);

  it('stays until its voice has ended, and never less than the time to read it', () => {
    expect(queue.lengthOf('long')).toBeCloseTo(9 + NARRATION.fadeOut);
    expect(queue.lengthOf('short')).toBeCloseTo(
      NARRATION.fadeIn + NARRATION.hold + 10 * NARRATION.perLetter + NARRATION.fadeOut,
    );
  });

  it('a voice that loads late still ends before its line has gone', () => {
    const { late, lead, rest } = SOUND.voice;
    expect(late).toBeLessThan(lead + rest + NARRATION.fadeOut);
  });
});
