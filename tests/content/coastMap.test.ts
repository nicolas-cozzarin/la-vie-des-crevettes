import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { AREA_IDS } from '../../src/core/world/kinds';
import { COAST_AREAS } from '../../src/data/areas/index';
import { COAST_ROWS, findsIn, MAP_PLACES } from '../../src/data/coastMap';
import {
  DISCOVERIES,
  DISCOVERY_IDS,
  OTHER_LIFE_PLACES,
  STORY_DISCOVERY_IDS,
} from '../../src/data/discoveries';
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

  /**
   * A find that is listed and never placed keeps the carnet from ever being
   * full: three of the mangrove's were missing so until T298. `findsIn` reads
   * the places' own data, so a new find is placed there, or named here with
   * where it comes from.
   */
  it('shows every find of the carnet somewhere (T298)', () => {
    const shown = new Set(MAP_PLACES.flatMap((place) => findsIn(place).map((one) => one.id)));
    const elsewhere = new Set([
      // Each place is found by coming to it: the map's own, the Drift and the other life's.
      ...DISCOVERIES.map((one) => one.id).filter((id) =>
        [...MAP_PLACES, 'drift'].some((place) => id === `place.${place}`),
      ),
      ...OTHER_LIFE_PLACES,
      // Met on the way in, in the Drift.
      'food.microalgae',
      'drift.copepod',
      'drift.bell',
    ]);
    const missing = DISCOVERY_IDS.filter((id) => !shown.has(id) && !elsewhere.has(id));
    expect(missing).toEqual([]);
  });

  it("shows every find of the story in the story's places, before the coast opens (T298)", () => {
    const story = new Set(COAST_ROWS[0].flatMap((place) => findsIn(place).map((one) => one.id)));
    const onlyLater = STORY_DISCOVERY_IDS.filter(
      (id) =>
        !story.has(id) &&
        COAST_ROWS[1].some((place) => findsIn(place).some((one) => one.id === id)),
    );
    expect(onlyLater).toEqual([]);
  });
});
