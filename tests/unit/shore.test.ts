import { describe, expect, it } from 'vitest';
import { Shore, type ShoreDef } from '../../src/core/world/shore';

/** Two pools with a gully between them, and a third joined to nothing. */
const def: ShoreDef = {
  pools: [
    { id: 'a', x: 1000, y: 1000, r: 400 },
    { id: 'b', x: 2600, y: 1000, r: 400 },
    { id: 'c', x: 1800, y: 2600, r: 300 },
  ],
  gullies: [{ from: { x: 1300, y: 1000 }, to: { x: 2300, y: 1000 }, r: 100 }],
  reach: 900,
  bank: 500,
  mouths: [{ side: 'top', from: 800, to: 1200 }],
  ragged: 20,
};
const size = { w: 4000, h: 4000 };

describe('a shore the tide covers and leaves (T220)', () => {
  const shore = new Shore(def, size);

  it('has water in its pools and gullies at any tide, and over the rock at high tide', () => {
    for (const level of [0, 0.5, 1]) {
      shore.level = level;
      expect(shore.holds(1000, 1000, 30), `pool at ${level}`).toBe(true);
      expect(shore.holds(1800, 1000, 30), `gully at ${level}`).toBe(true);
    }
    shore.level = 0;
    expect(shore.holds(1800, 1700, 30)).toBe(false);
    shore.level = 1;
    expect(shore.holds(1800, 1700, 30)).toBe(true);
  });

  it('stays dry along its edges, but for the mouths', () => {
    shore.level = 1;
    expect(shore.holds(3990, 1000, 30)).toBe(false);
    expect(shore.holds(1000, 3990, 30)).toBe(false);
    expect(shore.holds(1000, 10, 30)).toBe(true);
  });

  it('carries what is on the rock down with the water, and never leaves it dry', () => {
    let [x, y] = [1800, 1750];
    for (let level = 1; level >= 0; level -= 0.01) {
      shore.level = level;
      const kept = shore.keep(x, y, 30);
      expect(shore.holds(kept.x, kept.y, 30), `at ${level.toFixed(2)}`).toBe(true);
      // Carried, not thrown.
      expect(Math.hypot(kept.x - x, kept.y - y)).toBeLessThan(80);
      ({ x, y } = kept);
    }
  });

  it('leaves alone what has water round it', () => {
    shore.level = 0;
    expect(shore.keep(1000, 1000, 30)).toEqual({ x: 1000, y: 1000 });
  });

  it('finds the way by the gullies when the rock is bare, and straight across when it is not', () => {
    const from = { x: 900, y: 800 };
    const to = { x: 2700, y: 1200 };
    shore.level = 1;
    expect(shore.toward(from, to, 30)).toEqual(to);
    shore.level = 0;
    // Follow it, one short step at a time, and it gets there without leaving the water.
    let at = from;
    for (let step = 0; step < 200 && Math.hypot(at.x - to.x, at.y - to.y) > 20; step++) {
      const next = shore.toward(at, to, 30);
      expect(next, `from ${Math.round(at.x)}, ${Math.round(at.y)}`).not.toBeNull();
      if (!next) return;
      const away = Math.hypot(next.x - at.x, next.y - at.y);
      const go = Math.min(20, away) / (away || 1);
      at = { x: at.x + (next.x - at.x) * go, y: at.y + (next.y - at.y) * go };
      expect(shore.holds(at.x, at.y, 0)).toBe(true);
    }
    expect(Math.hypot(at.x - to.x, at.y - to.y)).toBeLessThanOrEqual(20);
  });

  it('says when no water leads there', () => {
    shore.level = 0;
    expect(shore.toward({ x: 1000, y: 1000 }, { x: 1800, y: 2600 }, 30)).toBeNull();
  });
});
