import { describe, expect, it } from 'vitest';
import { voiceMark } from '../../src/core/audio/voice';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';
import marks from '../../tools/spanish/written-from.json';

/**
 * The Spanish follows the other two languages, and is Argentina's (doc 20,
 * D64). `es.json` is its only home: doc 13 has no column for it.
 */

const english: Record<string, string> = en;
const french: Record<string, string> = fr;
const spanish: Record<string, string> = es;
const writtenFrom: Record<string, string> = marks;

describe('the Spanish', () => {
  it('was written from the English and the French as they now are', () => {
    // Look at each line named here again in es.json, then: npm run spanish -- done <key>
    const behind = Object.keys(spanish).filter(
      (key) => writtenFrom[key] !== voiceMark(`${english[key]}\n${french[key]}`),
    );
    expect(behind).toEqual([]);
  });

  it('says "vos", and never "tú", "ti" or "vosotros"', () => {
    const peninsular =
      /(?<!\p{L})(tú|ti|contigo|vosotros|vuestr[oa]s?|os|eres|tienes|puedes|quieres|sabes|estás tú|aquí|coger|coge|cogen)(?!\p{L})/iu;
    const wrong = Object.entries(spanish).filter(([, text]) => peninsular.test(text));
    expect(wrong).toEqual([]);
  });

  it('opens each question it closes, and has no exclamation mark', () => {
    for (const [key, text] of Object.entries(spanish)) {
      expect(text, key).not.toMatch(/[¡!]/);
      // The titles of sources stay in their own language.
      if (key.startsWith('source.')) continue;
      expect(text.split('¿').length, key).toBe(text.split('?').length);
    }
  });

  it('writes numbers as Argentina does: 440.000 and 1,5', () => {
    // A licence's version is not a number to read: "Apache 2.0".
    const names = /^(source\.|about\.voice$)/;
    const wrong = Object.entries(spanish).filter(
      ([key, text]) =>
        !names.test(key) && /\d,\d{3}(?!\d)|\d \d{3}(?!\d)|\d\.\d{1,2}(?!\d)/.test(text),
    );
    expect(wrong).toEqual([]);
  });
});
