import { describe, expect, it } from 'vitest';
import { looseness, nextGive, swayOffsets } from '../../src/core/world/sway';
import { SWAY } from '../../src/data/tuning';

const ALONGS = Array.from({ length: SWAY.points }, (_, index) => index / (SWAY.points - 1));

const offsets = (time: number, phase = 0, among: Parameters<typeof swayOffsets>[3] = null) => {
  const out: number[] = [];
  swayOffsets(ALONGS, time, phase, among, SWAY, out);
  return out;
};

describe('seagrass that sways and parts (section 11 of the plan; T140)', () => {
  it('holds still at the roots and swings most at the tips', () => {
    expect(looseness(0, SWAY.root)).toBe(0);
    expect(looseness(SWAY.root, SWAY.root)).toBe(0);
    expect(looseness(1, SWAY.root)).toBe(1);
    expect(looseness(0.7, SWAY.root)).toBeLessThan(looseness(0.9, SWAY.root));
    let most = 0;
    for (let time = 0; time < 1 / SWAY.rate; time += 0.1) {
      const now = offsets(time);
      ALONGS.forEach((along, index) => {
        if (along <= SWAY.root) expect(Math.abs(now[index] ?? 1)).toBe(0);
      });
      most = Math.max(most, Math.abs(now[now.length - 1] ?? 0));
    }
    expect(most).toBeGreaterThan(SWAY.reach * 0.9);
    expect(most).toBeLessThanOrEqual(SWAY.reach);
  });

  it('swings slowly, and a clump further along the wave swings later', () => {
    const tip = (time: number, phase: number) => offsets(time, phase).at(-1) ?? 0;
    // One swing takes several seconds.
    expect(1 / SWAY.rate).toBeGreaterThan(4);
    // The same swing comes to a clump with a later phase that much later.
    const later = Math.PI / 2;
    const delay = later / (SWAY.rate * Math.PI * 2);
    expect(tip(1 + delay, later)).toBeCloseTo(tip(1, 0), 10);
  });

  it('gives way to the shrimp among the blades, pushing them away from its side', () => {
    const still = offsets(0);
    const pushed = offsets(0, 0, { along: 0.7, across: 0.05, give: 1 });
    const index = ALONGS.findIndex((along) => along >= 0.7);
    // The shrimp is on the positive side: the blades there go the other way.
    expect((pushed[index] ?? 0) - (still[index] ?? 0)).toBeLessThan(-SWAY.part.reach * 0.8);
    const other = offsets(0, 0, { along: 0.7, across: -0.05, give: 1 });
    expect((other[index] ?? 0) - (still[index] ?? 0)).toBeGreaterThan(SWAY.part.reach * 0.8);
    // Far from it along the blades, and at the roots, nothing gives.
    expect(pushed[0]).toBeCloseTo(still[0] ?? 1, 10);
    const half = offsets(0, 0, { along: 0.7, across: 0.05, give: 0.5 });
    expect((half[index] ?? 0) - (still[index] ?? 0)).toBeCloseTo(
      ((pushed[index] ?? 0) - (still[index] ?? 0)) / 2,
      10,
    );
  });

  it('gives way quickly and comes back slowly', () => {
    let give = 0;
    let seconds = 0;
    while (give < 1) {
      give = nextGive(give, true, 0.1, SWAY);
      seconds += 0.1;
    }
    expect(seconds).toBeLessThan(1);
    let back = 0;
    while (give > 0) {
      give = nextGive(give, false, 0.1, SWAY);
      back += 0.1;
    }
    expect(back).toBeGreaterThan(seconds * 2);
  });
});
