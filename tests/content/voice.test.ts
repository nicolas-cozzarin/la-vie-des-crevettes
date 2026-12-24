import { existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { voiceFile } from '../../src/core/audio/voice';
import { VOICE } from '../../src/data/voice';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';
import waiting from '../../tools/voice/waiting.json';

/**
 * The narrator's files and the list in `src/data/voice.json` agree (doc 05,
 * "Voice"). A line whose text changed keeps its old recording until it is made
 * again: the game does not play it. That is not an error, so that a line can
 * be changed at any time; `npm run voice` lists what to record.
 */

const audio = join(
  resolve(dirname(fileURLToPath(import.meta.url)), '../..'),
  'public/assets/audio',
);

describe("the narrator's files", () => {
  for (const lang of Object.keys({ en, fr, es })) {
    const folder = join(audio, 'voice', lang);
    const there = existsSync(folder) ? readdirSync(folder).sort() : [];
    const listed = Object.keys(VOICE[lang] ?? {})
      .map((take) => voiceFile(lang, take).split('/').pop() as string)
      .sort();

    it(`${lang}: each recording listed has its file, and each file is listed`, () => {
      expect(there).toEqual(listed);
    });

    it(`${lang}: each recording has a length that a line can hold`, () => {
      const wrong = Object.entries(VOICE[lang] ?? {}).filter(
        ([, { of, seconds }]) => !/^[0-9a-f]{8}$/.test(of) || !(seconds > 0.3 && seconds < 20),
      );
      expect(wrong).toEqual([]);
    });
  }

  it('has only lines that exist on the list of those that wait', () => {
    expect(Object.keys(waiting).filter((key) => !(key in en) || !(key in fr))).toEqual([]);
  });
});
