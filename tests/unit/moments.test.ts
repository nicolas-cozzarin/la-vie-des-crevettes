import { describe, expect, it } from 'vitest';
import { CardMoments, type MomentFrame } from '../../src/core/progress/moments';

/** Moments that only a card waits for (doc 18, "Five facts of the coast"; T251). */

const NOTHING: MomentFrame = { creekWay: false, inPondWater: false, onNetMarks: false };

describe('moments for a card', () => {
  it('come once a visit, however long they last', () => {
    const moments = new CardMoments();
    expect(moments.step(NOTHING)).toEqual([]);
    expect(moments.step({ ...NOTHING, onNetMarks: true })).toEqual(['netMarks']);
    expect(moments.step({ ...NOTHING, onNetMarks: true })).toEqual([]);
    expect(moments.step(NOTHING)).toEqual([]);
    expect(moments.step({ ...NOTHING, onNetMarks: true })).toEqual([]);
    expect(moments.step({ ...NOTHING, creekWay: true })).toEqual(['creekWay']);
  });

  it("the pond's water counts on leaving it, not on coming into it", () => {
    const moments = new CardMoments();
    expect(moments.step({ ...NOTHING, inPondWater: true })).toEqual([]);
    expect(moments.step({ ...NOTHING, inPondWater: true })).toEqual([]);
    expect(moments.step(NOTHING)).toEqual(['pondWaterLeft']);
    expect(moments.step({ ...NOTHING, inPondWater: true })).toEqual([]);
    expect(moments.step(NOTHING)).toEqual([]);
  });
});
