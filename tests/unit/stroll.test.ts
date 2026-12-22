import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { Stroll, type StrollTuning } from '../../src/core/title/stroll';
import { TITLE } from '../../src/data/tuning';
import { GAME_HEIGHT, GAME_WIDTH } from '../../src/config';

const TUNING: StrollTuning = {
  stops: [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 0, y: 100 },
  ],
  rest: [4, 4],
  groomAfter: 1,
  groom: 2,
  reach: 5,
};
const DT = 0.1;

/** Lives for some seconds, walking 50 px a second the way it is told. */
function live(seconds: number, seed = 1) {
  const stroll = new Stroll(TUNING, seededRandom(seed));
  let x = 0;
  let y = 0;
  const seen: { at: number; walking: boolean; grooming: boolean; x: number; y: number }[] = [];
  for (let at = 0; at < seconds; at += DT) {
    const { axis, grooming } = stroll.step(DT, x, y);
    x += axis.x * 50 * DT;
    y += axis.y * 50 * DT;
    seen.push({ at, walking: axis.x !== 0 || axis.y !== 0, grooming, x, y });
  }
  return seen;
}

describe('the shrimp of the title (T161)', () => {
  it('stands first, then walks to another stop and stands there', () => {
    const seen = live(12);
    expect(seen.filter(({ at }) => at < 3.8).some(({ walking }) => walking)).toBe(false);
    const walked = seen.filter(({ walking }) => walking);
    expect(walked.length).toBeGreaterThan(10);
    const after = seen.find(({ at, walking }) => at > 5 && !walking);
    const near = TUNING.stops.slice(1).some(({ x, y }) => {
      return Math.hypot((after?.x ?? 0) - x, (after?.y ?? 0) - y) <= TUNING.reach;
    });
    expect(near).toBe(true);
  });

  it('cleans its antennae a while after it stops, and never while it walks', () => {
    const seen = live(60);
    const bout = seen.filter(({ at, grooming }) => at < 4 && grooming);
    expect(bout[0]?.at).toBeGreaterThanOrEqual(0.8);
    expect(bout.length * DT).toBeCloseTo(2, 0);
    expect(seen.some(({ walking, grooming }) => walking && grooming)).toBe(false);
  });

  it('stands on the screen, left of the words', () => {
    for (const { x, y } of TITLE.stroll.stops) {
      expect(x - TITLE.length / 2).toBeGreaterThan(0);
      expect(x + TITLE.length / 2).toBeLessThan(GAME_WIDTH / 2 - 150);
      expect(y - TITLE.length / 2).toBeGreaterThan(0);
      expect(y + TITLE.length / 2).toBeLessThan(GAME_HEIGHT);
    }
  });
});
