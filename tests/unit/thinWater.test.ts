import { describe, expect, it } from 'vitest';
import { inThin, thinNow, thinPlaces, wayOut } from '../../src/core/world/thinWater';
import { lagoon } from '../../src/data/areas/lagoon';

const BANK = { x: 200, y: 3900, w: 2400, h: 1000 };
const DEF = { zone: BANK, nightFrom: 0.75 };

describe('thin water (doc 18, `thinWater`; T126)', () => {
  it('is thin in the last quarter of the night and through dawn, never by day or at dusk', () => {
    expect(thinNow(DEF, 'night', 0.5)).toBe(false);
    expect(thinNow(DEF, 'night', 0.75)).toBe(true);
    expect(thinNow(DEF, 'dawn', 0)).toBe(true);
    expect(thinNow(DEF, 'dawn', 1)).toBe(true);
    expect(thinNow(DEF, 'day', 0)).toBe(false);
    expect(thinNow(DEF, 'dusk', 0.9)).toBe(false);
    expect(thinNow(DEF, null, 1)).toBe(false);
  });

  it('finds the places thin now, and whether a point is in one', () => {
    expect(thinPlaces([DEF], 'day', 0)).toEqual([]);
    const places = thinPlaces([DEF], 'dawn', 0.2);
    expect(places).toEqual([BANK]);
    expect(inThin(places, 1400, 4400)).toBe(true);
    expect(inThin(places, 1400, 3800)).toBe(false);
  });

  it('leads out by the nearest edge that opens onto the area, a margin beyond it', () => {
    const size = { w: 8000, h: 5000 };
    // Near the top edge: out upward.
    expect(wayOut(BANK, 1400, 4000, 300, size)).toEqual({ x: 1400, y: 3600 });
    // Near the right edge: out to the right.
    expect(wayOut(BANK, 2500, 4500, 300, size)).toEqual({ x: 2900, y: 4500 });
    // Near the bottom and the left, which lie against the area's own edges: up instead.
    expect(wayOut(BANK, 300, 4850, 300, size)).toEqual({ x: 300, y: 3600 });
  });

  it('is in the lagoon only, over the weed bank, zone I', () => {
    const bank = lagoon.zones?.find((zone) => zone.id === 'I');
    expect(lagoon.thinWater?.map((one) => one.zone)).toEqual([bank?.zone]);
    expect(lagoon.dayCycle).toBe(true);
  });
});
