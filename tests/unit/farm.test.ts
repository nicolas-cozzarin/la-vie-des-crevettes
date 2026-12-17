import { describe, expect, it } from 'vitest';
import { Bag } from '../../src/core/farm/bag';
import { Crowd, scatterCrowd } from '../../src/core/farm/crowd';
import { Drawdown } from '../../src/core/farm/drawdown';
import { otherLifeOffered, PartClock, partAfter } from '../../src/core/farm/farmLife';
import { tankMotes } from '../../src/core/farm/tankFood';
import { TankMotion } from '../../src/core/farm/tankMotion';
import { seededRandom } from '../../src/core/random';
import { FARM } from '../../src/data/tuning';

describe('the other life, its parts (release 1.1)', () => {
  it('goes from the tank to the bag to the pond, and then back to the title', () => {
    expect(partAfter('tank')).toBe('bag');
    expect(partAfter('bag')).toBe('pond');
    expect(partAfter('pond')).toBeNull();
  });

  it('is offered once a life has ended in spawning, and only while open', () => {
    expect(otherLifeOffered(1, true)).toBe(false);
    expect(otherLifeOffered(2, true)).toBe(true);
    expect(otherLifeOffered(5, false)).toBe(false);
  });

  it("a part's clock ends once, at its length", () => {
    const clock = new PartClock(2);
    expect(clock.step(1.5)).toBe(false);
    expect(clock.through).toBeCloseTo(0.75, 5);
    expect(clock.step(1)).toBe(true);
    expect(clock.step(1)).toBe(false);
    expect(clock.over).toBe(true);
  });
});

describe('swimming in the tank (T152)', () => {
  const room = { x: 0, y: 0, r: 500 };

  it('goes the way the keys push, and turns toward it', () => {
    const motion = new TankMotion(FARM.tank.swim, 0, 0);
    for (let step = 0; step < 60; step++) motion.step(1 / 30, { x: 0, y: 1 }, room);
    expect(motion.y).toBeGreaterThan(50);
    expect(Math.abs(motion.x)).toBeLessThan(1);
    expect(motion.heading).toBeCloseTo(Math.PI / 2, 1);
  });

  it('never passes the wall, whichever way it swims', () => {
    for (const [x, y] of [
      [1, 0],
      [-1, 0.5],
      [0.3, -1],
    ] as const) {
      const motion = new TankMotion(FARM.tank.swim, 0, 0);
      for (let step = 0; step < 30 * 20; step++) motion.step(1 / 30, { x, y }, room);
      expect(Math.hypot(motion.x, motion.y)).toBeLessThanOrEqual(room.r + 1e-6);
      expect(motion.atWall(room, 2)).toBe(true);
    }
  });

  it('is slower in the cold', () => {
    const warm = new TankMotion(FARM.tank.swim, 0, 0);
    const cold = new TankMotion(FARM.tank.swim, 0, 0);
    for (let step = 0; step < 30; step++) {
      warm.step(1 / 30, { x: 1, y: 0 }, room);
      cold.step(1 / 30, { x: 1, y: 0 }, room, FARM.bag.cold);
    }
    expect(cold.x).toBeLessThan(warm.x * 0.6);
  });
});

describe('the tank (T153)', () => {
  const room = { x: 4000, y: 4000, r: FARM.tank.radius - 35 };
  const still = () => ({ x: 0, y: 0 });

  it('holds hundreds of others over the floor, none where the player starts', () => {
    const clear = { x: 5000, y: 4000, r: 100 };
    const members = scatterCrowd(room, FARM.tank.crowd, seededRandom(7), clear);
    expect(members.length).toBe(FARM.tank.crowd.count);
    for (const one of members) {
      expect(Math.hypot(one.x - room.x, one.y - room.y)).toBeLessThanOrEqual(room.r);
      expect(Math.hypot(one.x - clear.x, one.y - clear.y)).toBeGreaterThanOrEqual(clear.r);
    }
  });

  it('the others move, stay inside the wall, and give way to the player', () => {
    const random = seededRandom(11);
    const player = { x: 4000, y: 4000 };
    const members = scatterCrowd(room, FARM.tank.crowd, random, { ...player, r: 0 });
    const crowd = new Crowd(members, FARM.tank.crowd, random);
    const before = members.map((one) => ({ x: one.x, y: one.y }));
    for (let step = 0; step < 300; step++) crowd.step(1 / 30, room, player, still);
    const moved = members.filter(
      (one, index) => Math.hypot(one.x - before[index]!.x, one.y - before[index]!.y) > 20,
    );
    expect(moved.length).toBeGreaterThan(members.length / 2);
    for (const one of members) {
      expect(Math.hypot(one.x - room.x, one.y - room.y)).toBeLessThanOrEqual(room.r + 1e-6);
      expect(Math.hypot(one.x - player.x, one.y - player.y)).toBeGreaterThan(
        FARM.tank.crowd.keep * 0.75,
      );
    }
  });

  it('has clouds of motes inside the wall', () => {
    const clear = { x: 4000, y: 4000, r: 150 };
    const motes = tankMotes(room, 20, FARM.tank.motes, seededRandom(3), clear);
    expect(motes.length).toBeGreaterThan(20 * FARM.tank.motes.cloud[0] * 0.8);
    for (const mote of motes) {
      expect(Math.hypot(mote.x - room.x, mote.y - room.y)).toBeLessThanOrEqual(room.r);
      expect(Math.hypot(mote.x - clear.x, mote.y - clear.y)).toBeGreaterThanOrEqual(clear.r);
    }
  });

  it('is drawn down at the end: the water carries all toward the drain, at last faster than a postlarva swims', () => {
    const { start, dim } = FARM.tank.drawdown;
    const length = FARM.tank.length;
    const drawdown = new Drawdown(FARM.tank.drawdown, length);
    const drain = { x: 4000, y: 4000, r: FARM.tank.drain };
    expect(drawdown.carry(start - 1, 5000, 4000, drain)).toEqual({ x: 0, y: 0 });
    expect(drawdown.dark(start - 1)).toBe(0);
    const early = drawdown.carry(start + 5, 5000, 4000, drain);
    const late = drawdown.carry(length, 5000, 4000, drain);
    expect(early.x).toBeLessThan(0);
    expect(Math.abs(early.y)).toBeLessThan(1e-9);
    expect(-late.x).toBeGreaterThan(-early.x);
    expect(-late.x).toBeGreaterThan(FARM.tank.swim.speed);
    expect(drawdown.dark(length)).toBeCloseTo(dim, 5);
    // Swimming away with all its strength, the postlarva is carried in all the same.
    const motion = new TankMotion(FARM.tank.swim, 5000, 4000);
    for (let time = length - 5; time < length; time += 1 / 30) {
      motion.step(1 / 30, { x: 1, y: 0 }, room, 1, drawdown.carry(time, motion.x, motion.y, drain));
    }
    expect(motion.x).toBeLessThan(5000);
  });
});

describe('the bag (T154)', () => {
  const bag = new Bag(FARM.bag);
  const { float, open, length, cold, warm } = FARM.bag;

  it('is carried, then floats on the pond, then opens', () => {
    expect(bag.phase(0)).toBe('carried');
    expect(bag.phase(float + 0.1)).toBe('floating');
    expect(bag.phase(open + 0.1)).toBe('opening');
    expect(bag.opened(open)).toBe(0);
    expect(bag.opened(length)).toBeCloseTo(1, 5);
  });

  it('is cold until it floats, then warms by degrees', () => {
    expect(bag.slow(1)).toBe(cold);
    expect(bag.slow(float - 0.1)).toBe(cold);
    const midway = bag.slow((float + open) / 2);
    expect(midway).toBeGreaterThan(cold);
    expect(midway).toBeLessThan(warm);
    expect(bag.slow(open)).toBeCloseTo(warm, 5);
    expect(bag.slow(length)).toBeCloseTo(1, 5);
  });

  it("takes in the pond's water slowly while it floats, so its taste changes by degrees", () => {
    expect(bag.taste(float - 1)).toBe(0);
    let last = 0;
    for (let time = float; time <= open; time += 1) {
      const taste = bag.taste(time);
      expect(taste).toBeGreaterThanOrEqual(last);
      expect(taste - last).toBeLessThan(0.1);
      last = taste;
    }
    expect(bag.taste(length)).toBeCloseTo(1, 5);
  });

  it('sways while carried, stills as it floats, pours out once open', () => {
    const sways = [0, 1, 2, 3].map((time) => Math.abs(bag.carry(time).x));
    expect(Math.max(...sways)).toBeGreaterThan(5);
    expect(Math.abs(bag.carry(open - 0.01).x)).toBeLessThan(1);
    expect(bag.carry(length).y).toBeLessThan(-FARM.tank.swim.speed);
    expect(Math.abs(bag.tilt(length))).toBeLessThan(1e-6);
  });

  it('holds others pressed close round the player', () => {
    const room = { x: 0, y: 0, r: FARM.bag.radius - 35 };
    const members = scatterCrowd(room, FARM.bag.crowd, seededRandom(5), {
      x: 0,
      y: 0,
      r: FARM.bag.crowd.apart,
    });
    expect(members.length).toBe(FARM.bag.crowd.count);
  });

  it('lets light in as it floats and opens', () => {
    expect(bag.dim(1)).toBe(FARM.bag.dim.carried);
    expect(bag.dim(open)).toBeCloseTo(FARM.bag.dim.floating, 5);
    expect(bag.dim(length)).toBeCloseTo(0, 5);
  });
});
