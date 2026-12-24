import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../../src/core/input/actions';
import { PRESET_IDS } from '../../src/core/input/bindings';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';

const locales: Record<string, Record<string, string>> = { fr, en, es };
/** The page for teachers is in French and English; in Spanish the game has only its button (T338). */
const inSpanish = Object.keys(en).filter(
  (key) => !key.startsWith('teach.') || key === 'teach.title',
);

describe('locale files', () => {
  it('have exactly the same keys in every language', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(fr).sort());
    // Doc 20 says how to write one that is missing. `npm run spanish` lists them.
    expect(Object.keys(es).sort()).toEqual(inSpanish.sort());
  });

  it.each(Object.entries(locales))('%s has no empty text', (_lang, dictionary) => {
    for (const [key, text] of Object.entries(dictionary)) {
      expect(text.trim(), key).not.toBe('');
    }
  });

  it('use the same placeholders in every language', () => {
    const placeholders = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
    const english: Record<string, string> = en;
    for (const dictionary of Object.values(locales)) {
      for (const [key, text] of Object.entries(dictionary)) {
        expect(placeholders(text), key).toEqual(placeholders(english[key] ?? ''));
      }
    }
  });

  it('name every action and every preset', () => {
    for (const dictionary of Object.values(locales)) {
      for (const action of ACTIONS) expect(dictionary, action).toHaveProperty([`action.${action}`]);
      for (const preset of PRESET_IDS) {
        expect(dictionary, preset).toHaveProperty([`controls.preset.${preset}`]);
      }
    }
  });

  it('keep each line of the narrator to twelve words (doc 13; D59)', () => {
    for (const dictionary of Object.values(locales)) {
      for (const [key, text] of Object.entries(dictionary)) {
        if (!key.startsWith('narr.')) continue;
        const words = text.split(/\s+/).filter((word) => /[\p{L}\d]/u.test(word));
        expect(words.length, `${key}: ${text}`).toBeLessThanOrEqual(12);
      }
    }
  });

  it('contain no exclamation marks, as the writing rules ask', () => {
    for (const dictionary of Object.values(locales)) {
      for (const [key, text] of Object.entries(dictionary)) {
        expect(text, key).not.toContain('!');
      }
    }
  });
});
