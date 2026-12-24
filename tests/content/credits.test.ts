import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CREDITS_SHOWN, MUSIC_SHOWN, RECORDISTS } from '../../src/data/credits';

/** The About page credits the same files as `CREDITS.md` (doc 05, "Licences": CC BY needs both). */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const credits = readFileSync(join(root, 'CREDITS.md'), 'utf8');
const assets = credits.split('## Third-party assets')[1]?.split('## Software')[0] ?? '';

/** The filled rows of the asset tables, cell by cell. */
const rows = assets
  .split('\n')
  .filter((line) => line.startsWith('|') && !line.startsWith('|--') && !line.startsWith('| File'))
  .map((line) => line.split('|').map((cell) => cell.trim()))
  .filter((cells) => cells[1] !== '');
/** Sounds in the public domain are thanked together, by who recorded them. */
const isFreeSound = (cells: string[]) =>
  cells[5] === 'CC0 1.0' && (cells[4] ?? '').startsWith('freesound.org/');

/** The music is credited together too: one composer, every title. */
const isMusic = (cells: string[]) => cells[3] === MUSIC_SHOWN.author;

/** The narrator's voice is generated: the About page says so, and with what (D47). */
const isVoice = (cells: string[]) => (cells[1] ?? '').startsWith('audio/voice/');

describe('the credits', () => {
  it('shows on the About page every file that CREDITS.md credits, and no other', () => {
    const files = rows
      .filter((cells) => !isFreeSound(cells) && !isMusic(cells) && !isVoice(cells))
      .map((cells) => cells[1] ?? '');
    expect(CREDITS_SHOWN.map((row) => row.file).sort()).toEqual(files.sort());
  });

  it('names there every piece of music, with its composer and licence', () => {
    const pieces = rows.filter(isMusic);
    expect([...MUSIC_SHOWN.titles].sort()).toEqual(
      [...new Set(pieces.map((cells) => cells[2] ?? ''))].sort(),
    );
    expect(new Set(pieces.map((cells) => cells[5]))).toEqual(new Set(['CC BY 4.0']));
    expect(MUSIC_SHOWN.terms).toContain('CC-BY 4.0');
  });

  it('says there, in every language, that the voice is generated, and with what', () => {
    const [voice, ...others] = rows.filter(isVoice);
    expect(others).toEqual([]);
    const model = /Generated with (\w+)/.exec(voice?.[3] ?? '')?.[1];
    expect(model).toBeDefined();
    for (const lang of ['en', 'fr', 'es']) {
      const texts = JSON.parse(readFileSync(join(root, `src/locales/${lang}.json`), 'utf8'));
      expect(texts['about.voice']).toContain(model);
    }
  });

  it('names there everyone who recorded a sound in the public domain, and no one else', () => {
    const names = rows.filter(isFreeSound).flatMap((cells) => (cells[3] ?? '').split('; '));
    expect([...RECORDISTS].sort()).toEqual([...new Set(names)].sort());
  });
});
