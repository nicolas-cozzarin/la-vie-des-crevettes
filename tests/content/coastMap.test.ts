import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { AREA_IDS } from '../../src/core/world/kinds';
import { COAST_AREAS } from '../../src/data/areas/index';
import { COAST_ROWS, findsIn, MAP_PLACES } from '../../src/data/coastMap';
import { DISCOVERIES } from '../../src/data/discoveries';
import en from '../../src/locales/en.json';
import fr from '../../src/locales/fr.json';

/** The carnet's map of the coast (doc 12, "Pages"; T235). */
describe("the carnet's map", () => {
  it('has every place of the wild life once, but the Drift', () => {
    const places = AREA_IDS.filter((id) => id !== 'drift');
    expect([...MAP_PLACES].sort()).toEqual([...places].sort());
    expect(new Set(MAP_PLACES).size).toBe(MAP_PLACES.length);
    // The story's stretch above, the rocky one below, as wide as each other.
    expect([...COAST_ROWS[1]].sort()).toEqual([...COAST_AREAS].map(String).sort());
    expect(COAST_ROWS[0].length).toBe(COAST_ROWS[1].length);
  });

  it.each(MAP_PLACES)('%s has a watercolour, a name and something to find', (place) => {
    expect(PAINTERS[`map.${place}`]).toBeDefined();
    for (const locale of [en, fr]) expect(locale).toHaveProperty([`name.place.${place}`]);
    const finds = findsIn(place);
    expect(finds.length).toBeGreaterThan(0);
    // Three rows of eight at most, under the large picture.
    expect(finds.length).toBeLessThanOrEqual(24);
    expect(finds.map((one) => one.id)).not.toContain(`place.${place}`);
  });

  it('shows every find of the coast somewhere', () => {
    const shown = new Set(MAP_PLACES.flatMap((place) => findsIn(place).map((one) => one.id)));
    const missing = DISCOVERIES.filter(
      (one) => one.coast && !one.id.startsWith('place.') && !shown.has(one.id),
    );
    expect(missing.map((one) => one.id)).toEqual([]);
  });
});
