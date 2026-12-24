import { describe, expect, it } from 'vitest';
import { Aims } from '../../src/core/progress/aims';
import { Bag } from '../../src/core/farm/bag';
import { Crowd, scatterCrowd } from '../../src/core/farm/crowd';
import { Drawdown } from '../../src/core/farm/drawdown';
import { otherLifeOffered, PartClock, partAfter } from '../../src/core/farm/farmLife';
import { LastNight, WildShoal, type LastNightEvent } from '../../src/core/farm/lastNight';
import { Crowding, PondCrowd, swims } from '../../src/core/farm/pondCrowd';
import { PondNights, type PondBeat } from '../../src/core/farm/pondNights';
import { Scrape } from '../../src/core/farm/scrape';
import { tankMotes } from '../../src/core/farm/tankFood';
import { TankMotion } from '../../src/core/farm/tankMotion';
import { seededRandom } from '../../src/core/random';
import { DayCycle, next } from '../../src/core/world/dayCycle';
import type { DayPhase } from '../../src/core/feelings/types';
import { DAY, FARM, GREET } from '../../src/data/tuning';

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

  it("a part's clock waits where it is told to, and goes on from there (D50)", () => {
    const clock = new PartClock(10);
    expect(clock.step(5, 2)).toBe(false);
    expect(clock.time).toBe(2);
    clock.step(5, 2);
    expect(clock.time).toBe(2);
    clock.step(5);
    expect(clock.time).toBe(7);
  });

  it('a part of the day may be held just short of its end, and ends once let go (T192)', () => {
    const day = new DayCycle({ ...DAY, length: FARM.pond.day });
    expect(day.step(FARM.pond.day.day + 20, true)).toEqual([]);
    expect(day.phase).toBe('day');
    expect(day.step(0.1)).toEqual(['dusk']);
  });
});

describe('the aims of the farm (D50, T190)', () => {
  const t = FARM.aims;
  const step = (aims: Aims, seconds: number) => {
    let over: string | null = null;
    for (let time = 0; time < seconds; time += 1 / 30) over = aims.step(1 / 30) ?? over;
    return over;
  };

  it('comes to the screen, is struck through once done, stays a moment and goes', () => {
    const aims = new Aims(t);
    aims.begin('eat', 30);
    expect(aims.shown?.alpha).toBe(0);
    step(aims, t.come + 0.1);
    expect(aims.shown).toMatchObject({ id: 'eat', alpha: 1, struck: 0 });
    expect(aims.finish('edge')).toBe(false);
    expect(aims.finish('eat')).toBe(true);
    expect(aims.current).toBeNull();
    step(aims, t.stroke / 2);
    expect(aims.shown?.struck).toBeGreaterThan(0.3);
    expect(aims.shown?.struck).toBeLessThan(0.8);
    step(aims, t.stroke / 2 + t.stay / 2);
    expect(aims.shown).toMatchObject({ alpha: 1, struck: 1 });
    step(aims, t.stay + t.go);
    expect(aims.shown).toBeNull();
    expect(aims.done).toEqual(['eat']);
  });

  it('nobody can be stuck: after its longest time an aim goes, not done and not struck through', () => {
    const aims = new Aims(t);
    aims.begin('hide', 5);
    expect(step(aims, 4.8)).toBeNull();
    expect(step(aims, 0.4)).toBe('hide');
    expect(aims.current).toBeNull();
    expect(aims.shown?.struck).toBe(0);
    expect(aims.done).toEqual([]);
    expect(aims.finish('hide')).toBe(false);
  });

  it('every aim has a longest time, and the whole life can be no longer than about nine minutes', () => {
    const all = Object.values(t.longest);
    expect(all.every((seconds) => seconds > 0 && seconds <= 120)).toBe(true);
    const asked = all.reduce((sum, seconds) => sum + seconds, 0) - t.longest.hold;
    const { day, dusk, night, dawn } = FARM.pond.day;
    const rest = 2 * (dusk + dawn) + dusk + FARM.pond.last.drain.length + FARM.pond.last.cut;
    // Nobody trying anything, at the very most, with the narrator's lines on top.
    expect(asked + rest).toBeLessThan(9 * 60);
    expect(day + night).toBeLessThan(60);
  });

  it('the next aim waits for the tag of the one before to go', () => {
    const aims = new Aims(t);
    aims.begin('eat', 30);
    step(aims, 1);
    aims.finish('eat');
    aims.begin('edge', 30);
    expect(aims.current).toBe('edge');
    expect(aims.shown?.id).toBe('eat');
    step(aims, t.stroke + t.stay + t.go + 0.2);
    expect(aims.shown?.id).toBe('edge');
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

describe('the pond and its strangers (T155)', () => {
  const BL = 124;
  const floor = { x: 560, y: 560, w: 10880, h: 10880 };
  const still = () => ({ x: 0, y: 0 });
  const crowd = () => new PondCrowd(FARM.pond.crowd, floor, BL, 7);
  /** Steps the crowd for a while round a player who keeps still. */
  const settle = (one: PondCrowd, at: { x: number; y: number }, seconds: number) => {
    let met = false;
    let bumped = false;
    for (let time = 0; time < seconds; time += 1 / 30) {
      one.around(at.x, at.y);
      const step = one.step(1 / 30, at, still);
      met = met || step.met;
      bumped = bumped || step.bumped !== null;
    }
    return { met, bumped };
  };

  it('makes them twice as close as before round the view, and more than 14 within 2 BL (T193)', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    one.around(at.x, at.y);
    // A triangular lattice 0.72 BL apart: about 2.2 a square BL.
    const area = Math.PI * FARM.pond.crowd.made ** 2;
    expect(one.members.length / area).toBeGreaterThan(1.9);
    expect(one.members.length / area).toBeLessThan(2.6);
    settle(one, at, 3);
    expect(one.near(at.x, at.y, 2 * BL)).toBeGreaterThan(FARM.pond.crowded.more);
    // They cross, and none is left with its middle on another's.
    for (const a of one.members) {
      const closest = Math.min(
        ...one.members.filter((b) => b !== a).map((b) => Math.hypot(a.x - b.x, a.y - b.y)),
      );
      expect(closest / BL).toBeGreaterThan(0.2);
    }
  });

  it('stays as full round a shrimp that never moves (T193)', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    settle(one, at, 1);
    const before = one.near(at.x, at.y, 3 * BL);
    settle(one, at, 90);
    expect(one.near(at.x, at.y, 3 * BL)).toBeGreaterThan(before * 0.8);
  });

  it('one being greeted stays among those Greet can reach, however many cross (T195)', () => {
    const at = { x: 6000, y: 4200 };
    for (let seed = 1; seed <= 6; seed++) {
      const one = new PondCrowd(FARM.pond.crowd, floor, BL, seed);
      one.setNight(true);
      settle(one, at, 5);
      for (let time = 0; time < 8; time++) {
        const [greeted] = one.nearest(at.x, at.y, GREET.reach * BL, 1);
        expect(greeted).toBeDefined();
        for (let held = 0; held < GREET.seconds; held += 1 / 30) {
          settle(one, at, 1 / 30);
          expect(one.within(at.x, at.y, FARM.pond.greet * BL)).toContain(greeted);
        }
      }
    }
  });

  it('each does something of its own, and by night more of them move (T193)', () => {
    const at = { x: 6000, y: 4200 };
    const share = (night: boolean) => {
      const one = crowd();
      one.setNight(night);
      let moving = 0;
      let all = 0;
      const seen = new Set<string>();
      for (let time = 0; time < 30; time += 0.5) {
        settle(one, at, 0.5);
        for (const each of one.members) {
          seen.add(each.doing);
          all += 1;
          if (each.doing === 'walk' || each.doing === 'swim') moving += 1;
        }
      }
      for (const doing of ['rest', 'walk', 'graze', 'groom', 'swim']) expect(seen).toContain(doing);
      return moving / all;
    };
    expect(share(true)).toBeGreaterThan(share(false) * 1.2);
  });

  it('a tail flip of the player sends many of those close by off, tail first (T193)', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    settle(one, at, 2);
    const close = one.nearest(at.x, at.y, FARM.pond.crowd.flip.reach * BL, 100);
    one.startledBy(at.x, at.y);
    const flipped = new Set<string>();
    for (let time = 0; time < 1; time += 1 / 30) {
      one.step(1 / 30, at, still);
      for (const each of one.members) {
        if (each.doing !== 'flip') continue;
        flipped.add(each.id);
        // Tail first: it goes the way its tail points.
        const forward = each.vx * Math.cos(each.heading) + each.vy * Math.sin(each.heading);
        expect(forward).toBeLessThan(0);
      }
    }
    const among = close.filter((each) => flipped.has(each.id)).length;
    expect(among).toBeGreaterThan(close.length * 0.3);
    expect(among).toBeLessThan(close.length);
    settle(one, at, 2);
    expect(one.members.some((each) => each.doing === 'flip')).toBe(false);
  });

  it('some swim over the others, round the player and never over it (T193)', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    one.around(at.x, at.y);
    expect(one.above).toHaveLength(FARM.pond.crowd.over.count);
    for (let time = 0; time < 40; time += 1 / 30) {
      one.step(1 / 30, at, still);
      for (const each of one.above) {
        const away = Math.hypot(each.x - at.x, each.y - at.y) / BL;
        expect(away).toBeGreaterThan(FARM.pond.crowd.over.keep - 0.05);
        expect(away).toBeLessThan(FARM.pond.crowd.gone + 0.2);
      }
    }
  });

  it('as the pond drains all swim, head against the water (T193)', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    settle(one, at, 1);
    // The water runs down the picture.
    one.setPull(0, 2);
    settle(one, at, 3);
    const against = one.members.filter((each) => each.vy < 0 && swims(each));
    expect(against.length).toBeGreaterThan(one.members.length * 0.6);
  });

  it('is never empty: far across the pond there are as many, and those left behind are let go', () => {
    const one = crowd();
    one.around(2000, 2000);
    const here = one.members.length;
    one.around(9000, 9000);
    expect(one.members.length).toBeGreaterThan(here * 0.8);
    // All but the one that stays near (T156), which is never let go.
    for (const stranger of one.members.filter((each) => !each.follower)) {
      expect(Math.hypot(stranger.x - 9000, stranger.y - 9000) / BL).toBeLessThanOrEqual(
        FARM.pond.crowd.gone,
      );
    }
    expect(one.members.filter((each) => each.follower)).toHaveLength(1);
  });

  it('makes the same stranger at the same place each time it comes back into view', () => {
    const one = crowd();
    one.around(4000, 4000);
    const before = one.members.map((s) => `${s.id}:${Math.round(s.x)}:${Math.round(s.y)}`).sort();
    one.around(9000, 9000);
    one.around(4000, 4000);
    const after = one.members.map((s) => `${s.id}:${Math.round(s.x)}:${Math.round(s.y)}`).sort();
    expect(after).toEqual(before);
  });

  it('keeps them on the floor, inside the banks', () => {
    const one = crowd();
    one.around(700, 700);
    settle(one, { x: 700, y: 700 }, 5);
    for (const stranger of one.members) {
      expect(stranger.x).toBeGreaterThanOrEqual(floor.x);
      expect(stranger.y).toBeGreaterThanOrEqual(floor.y);
    }
  });

  it('gives way to the player when it rests, and one walking into it bumps it', () => {
    const one = crowd();
    const at = { x: 6000, y: 4200 };
    settle(one, at, 2);
    const nearest = one.nearest(at.x, at.y, 10 * BL, 1)[0];
    expect(nearest && Math.hypot(nearest.x - at.x, nearest.y - at.y) / BL).toBeGreaterThan(
      FARM.pond.crowd.keep - 0.01,
    );
    // One sent walking straight at the player.
    const walker = one.nearest(at.x, at.y, 10 * BL, 1)[0];
    if (!walker) throw new Error('nobody near');
    const speed = FARM.pond.crowd.walk * BL;
    const way = Math.atan2(at.y - walker.y, at.x - walker.x);
    walker.vx = Math.cos(way) * speed;
    walker.vy = Math.sin(way) * speed;
    walker.doing = 'walk';
    walker.wait = 5;
    const { bumped } = settle(one, at, 2);
    expect(bumped).toBe(true);
  });

  it('says when one touches a body: a flip into them stops short', () => {
    const one = crowd();
    one.around(6000, 4200);
    const someone = one.members[0];
    if (!someone) throw new Error('nobody made');
    expect(one.touching(someone.x + 0.3 * BL, someone.y)).toBe(true);
    // Out on the bank, nobody.
    expect(one.touching(100, 100)).toBe(false);
  });

  it('crowded: more than so many within reach, held 2 s after it drops', () => {
    const { more } = FARM.pond.crowded;
    const crowding = new Crowding(FARM.pond.crowded);
    expect(crowding.step(0.1, more)).toBe(false);
    expect(crowding.step(0.1, more + 1)).toBe(true);
    expect(crowding.step(1.5, 6)).toBe(true);
    expect(crowding.step(0.6, 6)).toBe(false);
  });
});

describe('Hide on the liner (T155)', () => {
  const t = FARM.pond.scrape;
  /** Steps the scrape for a while; returns whether it came to its end. */
  const hold = (scrape: Scrape, seconds: number, hide = true, may = true) => {
    let ended = 0;
    for (let time = 0; time < seconds; time += 1 / 30) {
      if (scrape.step(1 / 30, hide, may)) ended += 1;
    }
    return ended;
  };

  it('scrapes twice and stops, and holding on does nothing more', () => {
    const scrape = new Scrape(t);
    expect(hold(scrape, 0.2)).toBe(0);
    expect(scrape.scraping).toBe(true);
    expect(hold(scrape, t.strokes * t.stroke)).toBe(1);
    expect(scrape.scraping).toBe(false);
    expect(hold(scrape, 3)).toBe(0);
    expect(scrape.scraping).toBe(false);
  });

  it('scrapes twice again when Hide is let go and pressed again', () => {
    const scrape = new Scrape(t);
    hold(scrape, 2);
    hold(scrape, 0.1, false);
    expect(hold(scrape, 2)).toBe(1);
  });

  it('stops at once on moving off or letting go, with nothing found', () => {
    const scrape = new Scrape(t);
    hold(scrape, 0.3);
    expect(hold(scrape, 2, true, false)).toBe(0);
    expect(scrape.scraping).toBe(false);
    const again = new Scrape(t);
    hold(again, 0.3);
    expect(hold(again, 0.1, false)).toBe(0);
    expect(again.scraping).toBe(false);
  });

  it('dips the body through each stroke', () => {
    const scrape = new Scrape(t);
    hold(scrape, t.stroke / 2);
    expect(scrape.stroke).toBeGreaterThan(0.3);
    expect(scrape.stroke).toBeLessThan(0.7);
  });
});

describe('three days and nights in the pond (D50, T192)', () => {
  const t = FARM.pond.nights;

  it('lasts about a minute a day', () => {
    const { day, dusk, night, dawn } = FARM.pond.day;
    expect(day + dusk + night + dawn).toBe(60);
  });

  it('brings one thing at a time, in order, and the third night is the last', () => {
    const nights = new PondNights(t);
    const seen: { day: number; phase: DayPhase; what: PondBeat }[] = [];
    let phase: DayPhase = 'day';
    let last = false;
    for (let step = 0; step < 20 && !last; step++) {
      const what = nights.take(true);
      if (what) seen.push({ day: nights.day, phase, what });
      expect(nights.take(true)).toBeNull();
      phase = next(phase);
      last = nights.begin(phase);
    }
    expect(seen).toEqual(t.brings);
    expect(nights.day).toBe(3);
    expect(phase).toBe('night');
  });

  it('what a phase brings waits for the narrator, and the phase waits for it', () => {
    const nights = new PondNights(t);
    expect(nights.waiting).toBe(true);
    expect(nights.take(false)).toBeNull();
    expect(nights.waiting).toBe(true);
    expect(nights.take(true)).toBe('hide');
    expect(nights.waiting).toBe(false);
    // Moved on by the debug key, what had not come is let go.
    nights.begin('dusk');
    nights.begin('night');
    nights.begin('dawn');
    expect(nights.take(true)).toBe('dark');
  });

  it('thins the water on the second night only, until its dawn has passed', () => {
    const nights = new PondNights(t);
    expect(nights.thin('night', 0.9)).toBe(false);
    for (const phase of ['dusk', 'night', 'dawn', 'day', 'dusk', 'night'] as const) {
      nights.begin(phase);
    }
    expect(nights.day).toBe(t.thin);
    expect(nights.thin('night', t.thinAt - 0.05)).toBe(false);
    expect(nights.thin('night', t.thinAt + 0.05)).toBe(true);
    nights.begin('dawn');
    expect(nights.thin('dawn', 0.5)).toBe(true);
    nights.begin('day');
    expect(nights.thin('day', 0.1)).toBe(false);
    nights.begin('dusk');
    nights.begin('night');
    expect(nights.thin('night', 0.9)).toBe(false);
  });
});

describe('the strangers by night, in thin water, and round a soft shrimp (T156)', () => {
  const BL = 124;
  const floor = { x: 560, y: 560, w: 10880, h: 10880 };
  const still = () => ({ x: 0, y: 0 });
  const run = (one: PondCrowd, at: { x: number; y: number }, seconds: number) => {
    let bumped = 0;
    for (let time = 0; time < seconds; time += 1 / 30) {
      one.around(at.x, at.y);
      if (one.step(1 / 30, at, still).bumped) bumped += 1;
    }
    return bumped;
  };

  it('in thin water they rise off the liner and drift toward the nearest bank', () => {
    const one = new PondCrowd(FARM.pond.crowd, floor, BL, 7);
    const at = { x: 2400, y: 6000 };
    one.around(at.x, at.y);
    const before = new Map(one.members.map((each) => [each.id, each.x]));
    one.setThin(true);
    run(one, at, 4);
    const moved = one.members.filter((each) => {
      const x = before.get(each.id);
      return x !== undefined && x - each.x > 0.25 * BL;
    });
    // The left bank is nearest: most of them have gone that way, each on its own slant, swimming.
    expect(moved.length).toBeGreaterThan(one.members.length * 0.5);
    expect(one.members.every(swims)).toBe(true);
    expect(new Set(one.members.map((each) => each.heading.toFixed(1))).size).toBeGreaterThan(8);
    // A little way only: the crowd shifts and hangs there, and the pond is no emptier.
    run(one, at, 20);
    for (const each of one.members) {
      const x = before.get(each.id);
      if (x !== undefined) expect((x - each.x) / BL).toBeLessThan(FARM.pond.crowd.thin.reach + 1.2);
    }
    expect(one.near(at.x, at.y, 2 * BL)).toBeGreaterThan(8);
    one.setThin(false);
    run(one, at, 1);
    expect(one.members.some((each) => each.risen && !each.follower)).toBe(false);
  });

  it('stops at the bank', () => {
    const one = new PondCrowd(FARM.pond.crowd, floor, BL, 7);
    const at = { x: floor.x + 0.5 * BL, y: 6000 };
    one.setThin(true);
    run(one, at, 3);
    const near = one.members.filter((each) => each.x - floor.x < FARM.pond.crowd.thin.bank * BL);
    for (const each of near) {
      expect(Math.hypot(each.vx, each.vy)).toBeLessThan(FARM.pond.crowd.thin.drift * BL * 0.5);
    }
  });

  it('one stays near, and catches up when the shrimp goes off', () => {
    const one = new PondCrowd(FARM.pond.crowd, floor, BL, 7);
    let at = { x: 6000, y: 4200 };
    run(one, at, 1);
    const follower = one.near1;
    if (!follower) throw new Error('nobody stays near');
    at = { x: 6000 + 8 * BL, y: 4200 };
    run(one, at, 12);
    expect(Math.hypot(follower.x - at.x, follower.y - at.y) / BL).toBeLessThanOrEqual(
      FARM.pond.crowd.follow.far + 0.5,
    );
    expect(one.members).toContain(follower);
  });

  it('while the shrimp is soft, strangers walk into it, and the one that stays near keeps off', () => {
    const one = new PondCrowd(FARM.pond.crowd, floor, BL, 7);
    const at = { x: 6000, y: 4200 };
    run(one, at, 2);
    const calm = run(one, at, 20);
    one.setSoft(true);
    one.setBother(FARM.pond.softEvery);
    const soft = run(one, at, 20);
    expect(soft).toBeGreaterThan(calm);
    expect(soft).toBeGreaterThanOrEqual(3);
    const follower = one.near1;
    if (!follower) throw new Error('nobody stays near');
    expect(Math.hypot(follower.x - at.x, follower.y - at.y) / BL).toBeGreaterThan(1.5);
  });
});

describe('the last night: the wild shoal, the gate, the draining (T157)', () => {
  const T = FARM.pond.last;
  /** `away`: BL from the gate's mouth, far off unless told. */
  const run = (last: LastNight, seconds: number, away = 20) => {
    const events: LastNightEvent[] = [];
    for (let time = 0; time < seconds; time += 1 / 30) events.push(...last.step(1 / 30, away));
    return events;
  };
  /** A last night whose gate has just opened. */
  const opened = () => {
    const last = new LastNight(T, T.screen, seededRandom(5));
    for (let step = 0; step < 3; step++) last.skip();
    expect(last.stage).toBe('draining');
    return last;
  };

  it('the shoal passes the far end, one comes to the screen facing in, stays, and goes on', () => {
    const shoal = new WildShoal(T.shoal, T.screen, seededRandom(3));
    let stayed = 0;
    let came: { x: number; y: number; heading: number } | null = null;
    for (let time = 0; time < 120 && !shoal.passed; time += 1 / 30) {
      shoal.step(1 / 30);
      const one = shoal.atScreen;
      if (one) {
        stayed += 1 / 30;
        came = { ...one };
      }
    }
    if (!came) throw new Error('none came to the screen');
    expect(came.x).toBeCloseTo(0);
    expect(came.y).toBeCloseTo(T.screen);
    expect(came.heading).toBeCloseTo(-Math.PI / 2);
    expect(stayed).toBeGreaterThan(T.shoal.stay - 0.1);
    expect(stayed).toBeLessThan(T.shoal.stay + 0.1);
    expect(shoal.passed).toBe(true);
    // The others kept to the channel, beyond the gate's far end.
    expect(shoal.ones.every((one) => one.y > T.screen)).toBe(true);
  });

  it('goes dark, comes back, brings the shoal once the shrimp is at the gate, opens once it has passed, and ends after its length', () => {
    const last = new LastNight(T, T.screen, seededRandom(5));
    expect(last.stage).toBe('cut');
    const cut = run(last, T.cut + 0.05);
    expect(cut).toEqual(['dark', 'back']);
    expect(last.stage).toBe('going');
    expect(run(last, 5)).toEqual([]);
    expect(run(last, 0.1, T.arrive - 0.1)).toEqual(['shoal']);
    expect(last.stage).toBe('night');
    expect(last.pull).toBe(0);
    expect(last.fear).toBe(0);
    const night = run(last, T.open + 30);
    expect(night).toEqual(['open']);
    expect(last.stage).toBe('draining');
    expect(last.shoal?.passed).toBe(true);
    const over = run(last, T.drain.length + 1);
    expect(over).toEqual(['over']);
    expect(last.stage).toBe('over');
    expect(last.fallen).toBe(1);
  });

  it('a shrimp that never goes to the gate is not waited for longer than the longest time', () => {
    const last = new LastNight(T, T.screen, seededRandom(5));
    expect(run(last, T.cut + T.wait - 1)).toEqual(['dark', 'back']);
    expect(run(last, 1.2)).toEqual(['shoal']);
  });

  it('nobody swims out of the draining: from the gate, swimming off at once, it comes back in time (T192)', () => {
    const last = opened();
    const swim = 2.5;
    let away = 0.5;
    let farthest = 0;
    let at = 0;
    while (last.stage === 'draining') {
      last.step(1 / 30, away);
      away = Math.max(0.3, away + (swim * last.hold - last.pull) / 30);
      farthest = Math.max(farthest, away);
      at += 1 / 30;
    }
    expect(farthest).toBeGreaterThan(3);
    expect(farthest).toBeLessThan(16);
    expect(away).toBeLessThanOrEqual(T.drain.near + 0.1);
    expect(at).toBeLessThan(T.drain.length - 5);
  });

  it('as it drains the pull grows from slow to hard, and fear is held up to 0.8', () => {
    const last = opened();
    const first = last.pull;
    expect(first).toBeCloseTo(T.drain.pull.from);
    run(last, T.drain.pull.over / 2);
    const middle = last.pull;
    run(last, T.drain.pull.over / 2);
    const end = last.pull;
    expect(middle).toBeGreaterThan(first);
    expect(end - middle).toBeGreaterThan(middle - first);
    expect(end).toBeCloseTo(T.drain.pull.to, 1);
    expect(last.fear).toBeCloseTo(T.drain.fear.to);
    expect(last.fallen).toBeGreaterThan(0.4);
    expect(last.fallen).toBeLessThan(1);
  });

  it('ends near the mouth only once the least time has passed', () => {
    const last = opened();
    expect(run(last, T.drain.least - 1, 0.5)).toEqual([]);
    expect(run(last, 1.1, 0.5)).toEqual(['over']);
  });

  it('the debug key goes on a stage at a time', () => {
    const last = new LastNight(T, T.screen, seededRandom(5));
    expect(last.skip()).toEqual(['dark', 'back']);
    expect(last.skip()).toEqual(['shoal']);
    expect(last.skip()).toEqual(['open']);
    expect(last.shoal).toBeNull();
    expect(last.skip()).toEqual(['over']);
    expect(last.skip()).toEqual([]);
  });

  it('brought to the gate, the crowd is made afresh round the shrimp, and the one that stays near comes too', () => {
    const BL = 124;
    const floor = { x: 560, y: 560, w: 10880, h: 10880 };
    const one = new PondCrowd(FARM.pond.crowd, floor, BL, 7);
    one.around(6000, 4200);
    one.step(1 / 30, { x: 6000, y: 4200 }, () => ({ x: 0, y: 0 }));
    const follower = one.near1;
    if (!follower) throw new Error('nobody stays near');
    const at = { x: 4080, y: 11200 };
    one.moveTo(at.x, at.y);
    expect(one.members).toEqual([follower]);
    expect(Math.hypot(follower.x - at.x, follower.y - at.y) / BL).toBeLessThan(
      FARM.pond.crowd.follow.far,
    );
    one.around(at.x, at.y);
    expect(one.near(at.x, at.y, 2 * BL)).toBeGreaterThan(8);
    expect(one.members.every((each) => Math.hypot(each.x - at.x, each.y - at.y) < 20 * BL)).toBe(
      true,
    );
  });
});
