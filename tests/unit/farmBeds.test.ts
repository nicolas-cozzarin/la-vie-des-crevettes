import { describe, expect, it } from 'vitest';
import { bagBed, drainRush, pondBed, tankBed } from '../../src/core/audio/farmBeds';
import { SOUND } from '../../src/data/tuning';

/** The other life's beds, made by code (doc 18, level 4, "Sound"; T158). */

const RATE = 22050;
const T = SOUND.farm;

function rms(samples: Float32Array, from = 0, to = samples.length): number {
  let power = 0;
  for (let index = from; index < to; index++) power += (samples[index] ?? 0) ** 2;
  return Math.sqrt(power / Math.max(1, to - from));
}

/** How loud each window of this many seconds is, through the bed. */
function windows(samples: Float32Array, seconds: number): number[] {
  const size = Math.round(seconds * RATE);
  const out: number[] = [];
  for (let from = 0; from + size <= samples.length; from += size) {
    out.push(rms(samples, from, from + size));
  }
  return out;
}

const BEDS = [
  ['the tank', () => tankBed(RATE, T.tank), T.tank.length],
  ['the bag', () => bagBed(RATE, T.bag), T.bag.length],
  ['the pond', () => pondBed(RATE, T.pond), T.pond.length],
  ['the rush at the gate', () => drainRush(RATE, T.drain), T.drain.length],
] as const;

describe('the other life, heard (T158)', () => {
  for (const [name, make, seconds] of BEDS) {
    it(`${name}: a bed of its length, heard, never clipped, the same each time`, () => {
      const bed = make();
      expect(bed.length).toBe(Math.round(seconds * RATE));
      expect(bed.every((value) => value >= -1 && value <= 1)).toBe(true);
      const level = rms(bed);
      expect(level).toBeGreaterThan(0.02);
      expect(level).toBeLessThan(0.5);
      expect(make()).toEqual(bed);
    });

    it(`${name}: loops with no seam`, () => {
      const bed = make();
      let steepest = 0;
      for (let index = 1; index < bed.length; index++) {
        steepest = Math.max(steepest, Math.abs((bed[index] ?? 0) - (bed[index - 1] ?? 0)));
      }
      const seam = Math.abs((bed[0] ?? 0) - (bed[bed.length - 1] ?? 0));
      expect(seam).toBeLessThanOrEqual(steepest);
      // And the start is as loud as the end, with no swell or dip where they meet.
      const edge = windows(bed, 0.1);
      const first = edge[0] ?? 0;
      const last = edge[edge.length - 1] ?? 0;
      expect(Math.abs(first - last)).toBeLessThan(Math.max(first, last) * 0.8 + 0.01);
    });
  }

  it('the bag sloshes as it sways: louder and softer by turns', () => {
    const levels = windows(bagBed(RATE, T.bag), 0.1);
    expect(Math.max(...levels)).toBeGreaterThan(Math.min(...levels) * 1.5);
  });

  it("the pond's wheels beat as their paddles hit the water", () => {
    const beat = T.pond.length / T.pond.paddles;
    const levels = windows(pondBed(RATE, T.pond), beat / 4);
    expect(Math.max(...levels)).toBeGreaterThan(Math.min(...levels) * 1.3);
  });
});
