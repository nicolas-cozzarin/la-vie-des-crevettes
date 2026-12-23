import { describe, expect, it } from 'vitest';
import { fieldPoints } from '../../src/core/world/fields';

const zone = { x: 100, y: 200, w: 3000, h: 2000 };

describe('a field, for filling a large place (T224)', () => {
  it('is the same every time, and another with another seed', () => {
    const one = fieldPoints({ zone, seed: 7, gap: 300 });
    expect(one.length).toBeGreaterThan(20);
    expect(fieldPoints({ zone, seed: 7, gap: 300 })).toEqual(one);
    expect(fieldPoints({ zone, seed: 8, gap: 300 })).not.toEqual(one);
  });

  it('keeps the gap, among its own and those already there', () => {
    const among = [
      { x: 700, y: 700 },
      { x: 2000, y: 1200 },
    ];
    const points = fieldPoints({ zone, seed: 7, gap: 300, among });
    const all = [...points, ...among];
    all.forEach((a, index) => {
      for (const b of all.slice(index + 1)) {
        expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(299);
      }
    });
  });

  it('leaves no hole much wider than the gap', () => {
    const points = fieldPoints({ zone, seed: 7, gap: 300 });
    for (let y = zone.y; y <= zone.y + zone.h; y += 50) {
      for (let x = zone.x; x <= zone.x + zone.w; x += 50) {
        const nearest = Math.min(...points.map((one) => Math.hypot(one.x - x, one.y - y)));
        expect(nearest, `${x}, ${y}`).toBeLessThan(1.25 * 300);
      }
    }
  });

  it('stands only where it fits, and stops at the most asked for', () => {
    const left = fieldPoints({ zone, seed: 7, gap: 200, fits: (x) => x < 1000 });
    expect(left.length).toBeGreaterThan(5);
    for (const one of left) expect(one.x).toBeLessThanOrEqual(1000);
    expect(fieldPoints({ zone, seed: 7, gap: 200, most: 4 })).toHaveLength(4);
  });
});
