import { describe, expect, it } from 'vitest';
import { bodyScale, stageAfter, viewShare } from '../../src/core/molt/growth';
import { DRAWN_FOR } from '../../src/data/areas/index';
import { STORY_STEPS } from '../../src/data/story';
import { MOLT } from '../../src/data/tuning';

/** The size of a body in a place, by its molts (doc 11, "Scale"; T163). */
describe('growth', () => {
  it("is the place's own size on arriving in the story", () => {
    // Each place is drawn for the molts the story has brought before it.
    let molts = 0;
    for (const area of ['mangrove', 'lagoon', 'channel', 'shadow', 'openSea'] as const) {
      expect(DRAWN_FOR[area], area).toBe(molts);
      expect(bodyScale(molts, DRAWN_FOR[area], MOLT), area).toBe(1);
      expect(viewShare(molts, DRAWN_FOR[area], MOLT), area).toBe(1);
      const molted = ({ when }: (typeof STORY_STEPS)[number]) =>
        when.kind === 'molt' && when.area === area;
      molts += STORY_STEPS.filter(molted).length;
    }
    expect(molts).toBe(MOLT.grown);
  });

  it('is larger after a molt, by the share of doc 10, and the view eases out', () => {
    expect(bodyScale(2, 1, MOLT)).toBeCloseTo(1.12);
    expect(viewShare(2, 1, MOLT)).toBeCloseTo(1.2 / 1.3);
  });

  it('is large for a grown shrimp back in the mangrove, and small for a young one at sea', () => {
    expect(bodyScale(3, DRAWN_FOR.mangrove, MOLT)).toBeCloseTo(1.12 ** 3);
    expect(viewShare(3, DRAWN_FOR.mangrove, MOLT)).toBeCloseTo(1.1 / 1.4);
    expect(bodyScale(0, DRAWN_FOR.openSea, MOLT)).toBeLessThan(1);
    expect(viewShare(0, DRAWN_FOR.openSea, MOLT)).toBeGreaterThan(1);
  });

  it('ends full grown: later molts change the shell and not the size', () => {
    expect(bodyScale(9, 0, MOLT)).toBe(bodyScale(MOLT.grown, 0, MOLT));
    expect(viewShare(9, 0, MOLT)).toBe(viewShare(MOLT.grown, 0, MOLT));
  });

  it('makes a juvenile, a sub-adult, then an adult', () => {
    expect([0, 1, 2, 3, 4].map((molts) => stageAfter(molts, MOLT))).toEqual([
      'juvenile',
      'subAdult',
      'subAdult',
      'adult',
      'adult',
    ]);
  });
});
