import { readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { PAINTED } from '../../src/atelier/painted';
import { AREAS } from '../../src/data/areas';
import {
  PAINTED_BODY,
  PAINTED_FILES,
  PAINTED_IN,
  paintedFile,
  paintedIn,
} from '../../src/data/painted';

/**
 * The pictures painted ahead of time and kept as files (docs/14-art-production.md,
 * "Painted files"). Each stands in for a painter of the same name.
 */
const at = (name: string): URL => new URL(`../../public/${paintedFile(name)}`, import.meta.url);

/** The pictures of one place. Doc 06 allows 4 MB before play starts, the game itself among it. */
const MOST_BYTES = 1.6 * 1024 * 1024;

/** The size of a WebP picture, from its first bytes: with transparency (VP8X) or without (VP8). */
function sizeOf(name: string): { w: number; h: number } {
  const file = readFileSync(at(name));
  const kind = file.toString('latin1', 12, 16);
  if (kind === 'VP8X') return { w: file.readUIntLE(24, 3) + 1, h: file.readUIntLE(27, 3) + 1 };
  if (kind === 'VP8 ') {
    return { w: file.readUInt16LE(26) & 0x3fff, h: file.readUInt16LE(28) & 0x3fff };
  }
  throw new Error(`${name}: not a WebP picture this test can read (${kind})`);
}

describe('the painted files', () => {
  it('are the ones listed, no more and no fewer', () => {
    const folder = new URL('../../public/assets/images/', import.meta.url);
    const there = readdirSync(folder).map((file) => `assets/images/${file}`);
    expect(there.sort()).toEqual(PAINTED_FILES.map(paintedFile).sort());
    expect(Object.keys(PAINTED).sort()).toEqual([...PAINTED_FILES].sort());
  });

  it.each(PAINTED_FILES.map((name) => [name]))('%s keeps the shape of its painter', (name) => {
    const painter = PAINTERS[name];
    expect(painter, 'a painter draws it if the file does not come').toBeDefined();
    const { w, h } = sizeOf(name);
    expect({ w, h }).toEqual({ w: PAINTED[name]?.width, h: PAINTED[name]?.height });
    expect(w / h).toBeCloseTo((painter?.width ?? 0) / (painter?.height ?? 1), 5);
    expect(Math.max(w, h)).toBeLessThanOrEqual(2048);
  });

  it('keeps the exact size where a joint is measured on the picture', () => {
    const jointed = [
      'snail.shell',
      'hermit.legs',
      'crab.body',
      'crab.claw',
      'turtle.shell',
      'turtle.head',
      'turtle.flipper.front',
      'turtle.flipper.rear',
      'fish.hunter.body',
      'fish.hunter.tail',
      'pistol.body',
      'pistol.claw',
      'reef.lobster',
      'reef.lobster.antenna',
    ];
    for (const name of [...jointed, ...PAINTED_BODY]) {
      const { width: w, height: h } = PAINTERS[name] ?? {};
      expect(sizeOf(name), name).toEqual({ w, h });
    }
  });

  it.each(Object.keys(PAINTED_IN).map((place) => [place]))('of %s are light enough', (place) => {
    const all = paintedIn(place).reduce((sum, name) => sum + statSync(at(name)).size, 0);
    expect(all).toBeLessThan(MOST_BYTES);
  });

  it.each(Object.keys(PAINTED_IN).map((place) => [place]))(
    'of %s are all the painted ones it shows',
    (place) => {
      // Any name in the place's own data: its images, and its foods as `food.<kind>`.
      // The tank and the bag are scenes of their own and have none.
      const text = JSON.stringify(AREAS[place as keyof typeof AREAS] ?? {});
      const shown = PAINTED_FILES.filter(
        (name) =>
          text.includes(`"${name}"`) ||
          (name.startsWith('food.') && text.includes(`"kind":"${name.slice(5)}"`)),
      );
      expect(paintedIn(place)).toEqual(expect.arrayContaining(shown));
    },
  );
});
