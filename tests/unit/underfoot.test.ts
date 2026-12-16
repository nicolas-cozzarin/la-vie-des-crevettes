import { describe, expect, it } from 'vitest';
import { Underfoot } from '../../src/core/food/underfoot';
import { UNDERFOOT } from '../../src/data/tuning';

const PATCH = { id: 'film', x: 100, y: 100, r: 50, amount: 1 };

describe('food found underfoot (doc 18, footTaste; T142)', () => {
  it('walking onto food, the patch brightens for a moment and goes back', () => {
    const underfoot = new Underfoot(UNDERFOOT);
    expect(underfoot.step(0.1, { x: 0, y: 100, walking: true }, [PATCH])).toBeNull();
    expect(underfoot.step(0.1, { x: 90, y: 100, walking: true }, [PATCH])).toBe('film');
    underfoot.step(UNDERFOOT.pulse / 2, { x: 95, y: 100, walking: true }, [PATCH]);
    expect(underfoot.brightness('film')).toBeCloseTo(UNDERFOOT.bright, 5);
    underfoot.step(UNDERFOOT.pulse, { x: 95, y: 100, walking: true }, [PATCH]);
    expect(underfoot.brightness('film')).toBe(0);
  });

  it('swimming over it does nothing, nor an empty patch', () => {
    const underfoot = new Underfoot(UNDERFOOT);
    expect(underfoot.step(0.1, { x: 100, y: 100, walking: false }, [PATCH])).toBeNull();
    expect(underfoot.brightness('film')).toBe(0);
    expect(
      underfoot.step(0.1, { x: 100, y: 100, walking: true }, [{ ...PATCH, amount: 0 }]),
    ).toBeNull();
  });

  it('the same patch brightens again only after the tuned wait', () => {
    const underfoot = new Underfoot(UNDERFOOT);
    expect(underfoot.step(0.1, { x: 100, y: 100, walking: true }, [PATCH])).toBe('film');
    let again: string | null = null;
    let seconds = 0;
    while (again === null && seconds < 60) {
      again = underfoot.step(0.5, { x: 100, y: 100, walking: true }, [PATCH]);
      seconds += 0.5;
    }
    expect(seconds).toBeGreaterThanOrEqual(UNDERFOOT.every);
    expect(seconds).toBeLessThan(UNDERFOOT.every + 1);
  });
});
