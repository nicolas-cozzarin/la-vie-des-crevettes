import { describe, expect, it } from 'vitest';
import { Plunge } from '../../src/core/coast/plunge';
import { SandCrab } from '../../src/core/coast/sandCrab';
import { outFrom, Sleeper } from '../../src/core/coast/sleeper';
import { surfAt, surfShare } from '../../src/core/coast/surf';
import { seededRandom } from '../../src/core/random';
import { PLUNGE, SAND_CRAB, SURF } from '../../src/data/tuning';

describe('the surf (T225)', () => {
  it('runs in, stands, drains and waits, and brings back what it took', () => {
    const parts: string[] = [];
    let moved = 0;
    let most = 0;
    for (let now = 0; now < SURF.every; now += 0.01) {
      const { part, speed } = surfAt(now, SURF);
      if (parts[parts.length - 1] !== part) parts.push(part);
      moved += speed * 0.01;
      most = Math.max(most, moved);
      if (part === 'in') expect(speed).toBeGreaterThanOrEqual(0);
      if (part === 'out') expect(speed).toBeLessThanOrEqual(0);
    }
    expect(parts).toEqual(['in', 'stands', 'out', 'waits']);
    expect(most).toBeGreaterThan(0.5);
    // Nobody is carried up the beach wave by wave, nor out to sea.
    expect(Math.abs(moved)).toBeLessThan(0.1);
    expect(surfAt(SURF.every * 3 + 1, SURF)).toEqual(surfAt(1, SURF));
  });

  it('is felt less and less away from the beach', () => {
    expect(surfShare(0, 1000)).toBe(1);
    expect(surfShare(500, 1000)).toBeCloseTo(0.5);
    expect(surfShare(1400, 1000)).toBe(0);
  });
});

describe('a sand crab (T225)', () => {
  /** Plays waves over it, with something this far away, and says what it did. */
  function watch(gap: number, waves = 3) {
    const crab = new SandCrab(SAND_CRAB);
    const seen = { out: false, feathers: 0, dugAsItDrains: true };
    for (let now = 0; now < SURF.every * waves; now += 0.05) {
      const { part, along } = surfAt(now, SURF);
      crab.step(0.05, part, gap);
      if (crab.dug < 0.2) seen.out = true;
      seen.feathers = Math.max(seen.feathers, crab.feathers);
      if (part === 'out' && along > 0.4 && crab.dug < 1) seen.dugAsItDrains = false;
    }
    return seen;
  }

  it('rides the wave in, digs in as it drains, and holds its antennae up', () => {
    expect(watch(20)).toEqual({ out: true, feathers: 1, dugAsItDrains: true });
  });

  it('stays under, antennae in, while something is close', () => {
    expect(watch(SAND_CRAB.shy * 0.5)).toEqual({ out: false, feathers: 0, dugAsItDrains: true });
  });
});

describe('the pelican (T225)', () => {
  const player = { x: 5000, y: 3000 };

  it('strikes again and again by day, never close to the player', () => {
    const plunge = new Plunge(PLUNGE, seededRandom(3));
    let strikes = 0;
    for (let now = 0; now < 400; now += 0.1) {
      if (!plunge.step(0.1, player, 124, true, () => true)) continue;
      strikes++;
      const away = Math.hypot(plunge.at.x - player.x, plunge.at.y - player.y) / 124;
      expect(away).toBeGreaterThanOrEqual(PLUNGE.away[0] - 0.01);
      expect(away).toBeLessThanOrEqual(PLUNGE.away[1] + 0.01);
    }
    expect(strikes).toBeGreaterThan(3);
  });

  it('stays away at night, and where no place will do', () => {
    for (const [light, spot] of [
      [false, true],
      [true, false],
    ] as const) {
      const plunge = new Plunge(PLUNGE, seededRandom(3));
      for (let now = 0; now < 300; now += 0.1) {
        expect(plunge.step(0.1, player, 124, light, () => spot)).toBe(false);
      }
    }
  });
});

describe('the turtle and its hollow (T225)', () => {
  it('comes and goes only while nobody can see its place', () => {
    const turtle = new Sleeper(false);
    turtle.step(true, true);
    expect(turtle.here).toBe(false);
    turtle.step(true, false);
    expect(turtle.here).toBe(true);
    turtle.step(false, true);
    expect(turtle.here).toBe(true);
    turtle.step(false, false);
    expect(turtle.here).toBe(false);
  });

  it('has nobody under it, whatever way they came', () => {
    const body = { x: 100, y: 200, heading: 0.7, long: 300, wide: 240 };
    for (const [dx, dy] of [
      [0, 0],
      [1, 0],
      [0, -40],
      [200, 90],
      [-150, 150],
    ] as const) {
      const to = outFrom(body, { x: 100 + dx, y: 200 + dy }, 30);
      expect(to).not.toBeNull();
      if (to)
        expect(
          outFrom(body, { x: to.x + (to.x - 100) * 0.001, y: to.y + (to.y - 200) * 0.001 }, 30),
        ).toBeNull();
    }
    expect(outFrom(body, { x: 500, y: 200 }, 30)).toBeNull();
  });
});
