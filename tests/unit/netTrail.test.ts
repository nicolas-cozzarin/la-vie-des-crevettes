import { describe, expect, it } from 'vitest';
import { Net } from '../../src/core/threat/net';
import { NetTrail } from '../../src/core/threat/netTrail';
import { NET } from '../../src/data/tuning';

/** What the net leaves on the bed (doc 10, "The net"; T250). */

const BL = 140;
const DT = 1 / 30;
const BOUNDS = { w: 7000, h: 3200 };
const LANE = 1600;
const TUNING = { across: NET.grid.across, speed: NET.grid.speed, near: NET.trail.near };

const trail = () => new NetTrail(TUNING, BL, BOUNDS);
const netGoing = (way: 1 | -1) =>
  new Net(NET, BL, way, LANE, { x: 4000, y: LANE }, { w: BOUNDS.w });

/** Steps the net and its strip together, the player out of the way. */
function pass(net: Net, strip: NetTrail, seconds: number): void {
  for (let time = 0; time < seconds; time += DT) {
    net.step(DT, { x: 4000, y: 100, inCrevice: false }, true);
    strip.step(DT, net);
  }
}

describe('what the net leaves', () => {
  it('is nothing before the grid has come in', () => {
    const net = netGoing(-1);
    const strip = trail();
    pass(net, strip, NET.grid.follow - 0.1);
    expect(strip.passes).toEqual([]);
    expect(strip.isOn(4000, LANE)).toBe(false);
  });

  it.each([1, -1] as const)(
    'runs from the edge the net came in by to the back edge of the grid (way %i)',
    (way) => {
      const net = netGoing(way);
      const strip = trail();
      pass(net, strip, NET.grid.follow + 4);
      expect(strip.passes).toHaveLength(1);
      const [left] = strip.passes;
      expect(left?.from).toBe(way > 0 ? 0 : BOUNDS.w);
      expect(left?.to).toBeCloseTo(net.back ?? NaN, 5);
      expect(left?.lane).toBe(LANE);
    },
  );

  it('goes on to the far edge once the net is out of sight, and stays', () => {
    const net = netGoing(-1);
    const strip = trail();
    pass(net, strip, NET.grid.follow + 4);
    const reached = strip.passes[0]?.to ?? 0;
    strip.step(1, null);
    expect(strip.passes[0]?.to).toBeCloseTo(reached - NET.grid.speed * BL, 5);
    for (let index = 0; index < 60; index++) strip.step(1, null);
    expect(strip.passes[0]).toMatchObject({ from: BOUNDS.w, to: 0 });
  });

  it('is come upon between the furrows and a little beyond them, behind the net only', () => {
    const net = netGoing(-1);
    const strip = trail();
    pass(net, strip, NET.grid.follow + 4);
    const back = net.back ?? 0;
    const half = (NET.grid.across / 2) * BL;
    expect(strip.isOn(back + 1, LANE)).toBe(true);
    expect(strip.isOn(back - 1, LANE)).toBe(false);
    expect(strip.isOn(back + 1, LANE + half + NET.trail.near * BL - 1)).toBe(true);
    expect(strip.isOn(back + 1, LANE + half + NET.trail.near * BL + 1)).toBe(false);
  });

  it('keeps a strip for each net, and one from before the visit', () => {
    const strip = trail();
    strip.passedBefore(LANE, -1);
    expect(strip.passes[0]).toMatchObject({ from: BOUNDS.w, to: 0 });
    pass(netGoing(-1), strip, NET.grid.follow + 1);
    expect(strip.passes).toHaveLength(2);
    // The strip from before is not pulled back by the new net.
    expect(strip.passes[0]?.to).toBe(0);
  });
});
