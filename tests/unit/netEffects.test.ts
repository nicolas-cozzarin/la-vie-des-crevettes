import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { NetDust } from '../../src/core/threat/dust';
import { Net } from '../../src/core/threat/net';
import { Runners, type Runner } from '../../src/core/threat/runners';
import { dragAt, shakeAt, shakeOffset } from '../../src/core/threat/shake';
import { TornGrass } from '../../src/core/threat/tornGrass';
import { NET } from '../../src/data/tuning';

/** What the net does to the place as it passes (doc 10, "The net"; D63, T330 to T333). */

const BL = 140;
const DT = 1 / 30;
const BOUNDS = { w: 7000, h: 3200 };
const LANE = 1600;
const PLAYER = { x: 4000, y: LANE };
const AWAY = { x: 4000, y: 100, inCrevice: false };

const netGoing = (way: 1 | -1) => new Net(NET, BL, way, LANE, PLAYER, BOUNDS);
const makeDust = () =>
  new NetDust({ ...NET.dust, across: NET.grid.across, speed: NET.grid.speed }, BL, BOUNDS);

/** Runs a net for so many seconds, the player out of its way, and something beside it on each step. */
function pass(net: Net, seconds: number, each: (dt: number) => void): void {
  for (let time = 0; time < seconds; time += DT) {
    net.step(DT, AWAY, true);
    each(DT);
  }
}

describe('the wall of dust (T330)', () => {
  it('is not there before the grid', () => {
    const net = netGoing(1);
    const dust = makeDust();
    pass(net, NET.grid.follow - 0.1, (dt) => dust.step(dt, net));
    expect(dust.about).toBe(false);
    expect(dust.at(PLAYER.x, PLAYER.y)).toBe(0);
    expect(dust.seen(PLAYER.x, PLAYER.y)).toBe(1);
  });

  it.each([1, -1] as const)('stands behind the front and not before it (way %i)', (way) => {
    const net = netGoing(way);
    const dust = makeDust();
    pass(net, NET.grid.follow + 4, (dt) => dust.step(dt, net));
    const front = net.front ?? NaN;
    expect(dust.at(front + way * BL, LANE)).toBe(0);
    expect(dust.seen(front + way * BL, LANE)).toBe(1);
    expect(dust.at(front - way * 4 * BL, LANE)).toBe(1);
    expect(dust.seen(front - way * 4 * BL, LANE)).toBe(0);
    // Well past its side edges the water is clear: the way out.
    const beside = LANE + (NET.grid.across / 2 + NET.dust.spill + 0.1) * BL;
    expect(dust.at(front - way * 4 * BL, beside)).toBe(0);
  });

  it('hangs, then thins to nothing, the net long gone', () => {
    const net = netGoing(1);
    const dust = makeDust();
    pass(net, NET.grid.follow + 6, (dt) => dust.step(dt, net));
    const x = net.front ?? NaN;
    dust.step(NET.dust.hang * 0.9, null);
    expect(dust.at(x, LANE)).toBe(1);
    dust.step(NET.dust.hang * 0.1 + NET.dust.thin / 2, null);
    expect(dust.at(x, LANE)).toBeGreaterThan(0);
    expect(dust.at(x, LANE)).toBeLessThan(1);
    dust.step(NET.dust.thin, null);
    expect(dust.at(x, LANE)).toBe(0);
    for (let second = 0; second < 60; second++) dust.step(1, null);
    expect(dust.about).toBe(false);
  });

  it('is drawn where it lies, and with reduced motion it only comes, hangs and thins', () => {
    const net = netGoing(1);
    const dust = makeDust();
    pass(net, NET.grid.follow + 4, (dt) => dust.step(dt, net));
    const view = { x: 3000, y: 1200, width: 1400, height: 800 };
    const look = (time: number, still: boolean) =>
      dust.inView(view, time, still).map(({ x, y, size, turn }) => ({ x, y, size, turn }));
    expect(look(0, false).length).toBeGreaterThan(10);
    for (const { x } of look(0, true)) expect(x).toBeLessThan((net.front ?? 0) + BL);
    expect(look(0, false)).not.toEqual(look(1, false));
    expect(look(0, true).map(({ x, y }) => [x, y])).toEqual(
      look(1, true).map(({ x, y }) => [x, y]),
    );
  });
});

describe('the shaking bed (T331)', () => {
  const at = (net: Net | null, cue: number | null = null) =>
    shakeAt(NET.shake, BL, { net, cue }, PLAYER.x, PLAYER.y);

  it('is still with no net, and grows through the cue', () => {
    expect(at(null)).toBe(0);
    expect(at(null, 0)).toBe(0);
    expect(at(null, 0.5)).toBeCloseTo(NET.shake.cue / 2, 5);
    expect(at(null, 1)).toBe(NET.shake.cue);
  });

  it('is hardest under the grid, with the drag at its loudest, and dies down as it goes', () => {
    const net = netGoing(1);
    let hardest = 0;
    let loudest = 0;
    pass(net, NET.grid.follow - 0.1, () => {
      expect(dragAt(NET.shake, BL, net, PLAYER.x, PLAYER.y)).toBe(0);
    });
    pass(net, 25, () => {
      hardest = Math.max(hardest, at(net));
      loudest = Math.max(loudest, dragAt(NET.shake, BL, net, PLAYER.x, PLAYER.y));
    });
    expect(hardest).toBe(1);
    expect(loudest).toBe(1);
    expect(at(net)).toBe(0);
  });

  it('never pushes the view further than its few pixels', () => {
    for (let time = 0; time < 5; time += 0.013) {
      const { x, y } = shakeOffset(NET.shake, time, 1);
      expect(Math.hypot(x, y)).toBeLessThanOrEqual(NET.shake.view.px * Math.SQRT2);
    }
    const { x, y } = shakeOffset(NET.shake, 3, 0);
    expect(Math.hypot(x, y)).toBe(0);
  });
});

describe('the shrimp that run ahead of it (T332)', () => {
  const VIEW = { w: 5.5 * BL, h: 3.2 * BL };
  const inView = (x: number, y: number) =>
    Math.abs(x - PLAYER.x) < VIEW.w && Math.abs(y - PLAYER.y) < VIEW.h;

  function run(seed: number, gentle: boolean, each?: (runners: Runners) => void): Runners {
    const net = netGoing(seed % 2 ? 1 : -1);
    const dust = makeDust();
    const { runners: tuning, grid } = NET;
    const runners = new Runners(tuning, BL, net, grid.across, PLAYER, seededRandom(seed), gentle);
    pass(net, 40, (dt) => {
      dust.step(dt, net);
      runners.step(dt, (x, y) => dust.seen(x, y), inView);
      each?.(runners);
    });
    return runners;
  }

  it('come from out of view, and none is taken away while any of it is seen', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let before = new Map<Runner, number>();
      run(seed, false, (runners) => {
        const now = new Map<Runner, number>();
        for (const one of runners.list) {
          const last = before.get(one);
          if (last === undefined) expect(inView(one.x, one.y)).toBe(false);
          // Lost from sight a little at a time, and never seen again after.
          else expect(one.seen).toBeLessThanOrEqual(last);
          now.set(one, one.seen);
        }
        for (const [one, last] of before) {
          if (now.has(one) || !inView(one.x, one.y)) continue;
          expect(last).toBeLessThan(0.25);
        }
        before = now;
      });
    }
  });

  it('some are lost in the dust, some get out by the side, and it ends', () => {
    let lost = 0;
    for (let seed = 1; seed <= 12; seed++) {
      const runners = run(seed, false);
      expect(runners.done).toBe(true);
      expect(runners.lost).toBeLessThan(NET.runners.count);
      lost += runners.lost;
    }
    expect(lost / 12).toBeGreaterThan(3);
  });

  it('in gentle mode every one gets out', () => {
    for (let seed = 1; seed <= 12; seed++) expect(run(seed, true).lost).toBe(0);
  });
});

describe('the plants it tears (T333)', () => {
  const TUFTS = [
    { x: 4000, y: LANE, turn: 0 },
    { x: 4400, y: LANE + 500, turn: 1 },
    // Past the side edge.
    { x: 4000, y: LANE + (NET.grid.across / 2 + 1) * BL, turn: 0 },
  ];
  const grass = () => new TornGrass(NET.grass, BL, TUFTS, seededRandom(3));

  it('lean as it comes, are torn under it once, and stay torn; one beside it is left', () => {
    const net = netGoing(1);
    const plants = grass();
    const gone: unknown[] = [];
    let leaned = 0;
    pass(net, 25, (dt) => {
      if (!plants.torn[0]) leaned = Math.max(leaned, plants.lean(TUFTS[0]!, net));
      gone.push(...plants.step(dt, net));
    });
    expect(leaned).toBeGreaterThan(0.8);
    expect(gone).toEqual([TUFTS[0], TUFTS[1]]);
    expect(plants.torn).toEqual([true, true, false]);
    expect(plants.loose.length).toBeGreaterThanOrEqual(2 * NET.grass.blades[0]);
  });

  it('their blades go up, tumble and come to lie on the bed', () => {
    const net = netGoing(1);
    const plants = grass();
    while (plants.loose.length === 0) pass(net, DT, (dt) => plants.step(dt, net));
    const [blade] = plants.loose;
    if (!blade) throw new Error('no blade');
    blade.age = blade.settle * 0.1;
    expect(TornGrass.look(blade).up).toBeGreaterThan(0.5);
    const lying = TornGrass.look(blade, true);
    expect(lying.up).toBe(0);
    blade.age = blade.settle;
    expect(TornGrass.look(blade)).toEqual(lying);
  });

  it('on a later visit what stood in its way is torn already, the blades lying still', () => {
    const plants = grass();
    plants.passedBefore((_x, y) => Math.abs(y - LANE) < (NET.grid.across / 2) * BL, 1);
    expect(plants.torn).toEqual([true, true, false]);
    for (const blade of plants.loose) expect(TornGrass.look(blade).up).toBe(0);
  });
});
