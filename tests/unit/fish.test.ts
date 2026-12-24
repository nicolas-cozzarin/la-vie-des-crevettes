import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { angleDiff } from '../../src/core/movement/angles';
import { HuntingFish, type FishEvent, type FishPrey } from '../../src/core/threat/fish';
import {
  ThreatDirector,
  type DirectorStage,
  type ThreatEvent,
  type ThreatPlayer,
} from '../../src/core/threat/ThreatDirector';
import { isUnder } from '../../src/core/world/cover';
import { BIRD, FISH, THREAT } from '../../src/data/tuning';

const BL = 100;
const DT = 1 / 60;
const BOUNDS = { x: 0, y: 0, w: 8000, h: 5000 };
const COVERS = [{ x: 6000, y: 2500, r: 200 }];
const WORLD = { covers: COVERS, obstacles: [], bounds: BOUNDS, bl: BL };
const SHOAL = { x: 3000, y: 2500 };

function player(over: Partial<ThreatPlayer> = {}): ThreatPlayer {
  return {
    x: 3000,
    y: 2500,
    vx: 0,
    vy: 0,
    mode: 'rest',
    hidden: false,
    underCover: false,
    darted: false,
    soft: false,
    coverGap: 0,
    shoal: SHOAL,
    ...over,
  };
}

function director(seed = 1, gentle = false): ThreatDirector {
  return new ThreatDirector(
    THREAT,
    BIRD,
    WORLD,
    seededRandom(seed),
    { gentle, kinds: ['fish'] },
    FISH,
  );
}

function until(
  threat: ThreatDirector,
  stage: DirectorStage,
  who: (time: number) => ThreatPlayer,
  seconds = 60,
): ThreatEvent[] {
  const events: ThreatEvent[] = [];
  for (let time = 0; time < seconds; time += DT) {
    events.push(...threat.step(DT, who(time)));
    if (threat.stage === stage) return events;
  }
  throw new Error(`Never reached ${stage}; stuck in ${threat.stage}`);
}

/** A fish already in its chase, facing a shrimp at (3000, 2500) from 6 BL to the west. */
function hunting(): HuntingFish {
  const fish = new HuntingFish(FISH, BL, SHOAL, Math.PI, 1);
  fish.x = 2400;
  fish.y = 2500;
  fish.heading = 0;
  fish.hunt({ x: 3000, y: 2500 });
  return fish;
}

/** The chase goes on, against a shrimp that `where` places, until `done` or so many seconds. */
function chase(
  fish: HuntingFish,
  where: (time: number) => FishPrey,
  done: (events: FishEvent[]) => boolean,
  seconds = 12,
  covers = COVERS,
): { events: FishEvent[]; time: number } {
  const events: FishEvent[] = [];
  let time = 0;
  while (time < seconds && !done(events)) {
    events.push(...fish.chase(DT, where(time), covers, BOUNDS));
    time += DT;
  }
  return { events, time };
}

/** So many BL square to the way the fish points, from where the shrimp was. */
function asideOf(fish: HuntingFish, bls: number): Partial<FishPrey> {
  return {
    x: 3000 - Math.sin(fish.heading) * bls * BL,
    y: 2500 + Math.cos(fish.heading) * bls * BL,
  };
}

/** Until a charge has gone by. */
const passed = (events: FishEvent[]): boolean => events.some((one) => one.type === 'passed');
const passing = (events: FishEvent[]) => events.find((one) => one.type === 'passed');

function prey(over: Partial<FishPrey> = {}): FishPrey {
  return { x: 3000, y: 2500, safe: false, moving: true, sinceFlip: Infinity, ...over };
}

describe('the hunting fish (doc 10, "The hunting fish")', () => {
  it('comes in during the cue and circles 5 BL out from the middle of the shoal, at 2 BL a second', () => {
    const threat = director();
    threat.request('fish', false, Math.PI, true);
    threat.step(DT, player());
    expect(threat.stage).toBe('cue');
    const start = threat.fish;
    expect(start).not.toBeNull();
    expect(Math.hypot((start?.x ?? 0) - SHOAL.x, (start?.y ?? 0) - SHOAL.y)).toBeCloseTo(
      11 * BL,
      -1,
    );
    until(threat, 'presence', () => player());
    // Circling: after a few seconds it stays about 5 BL out.
    const out: number[] = [];
    for (let time = 0; time < 5; time += DT) {
      threat.step(DT, player());
      if (time > 3 && threat.fish)
        out.push(Math.hypot(threat.fish.x - SHOAL.x, threat.fish.y - SHOAL.y));
    }
    for (const one of out) {
      expect(one / BL).toBeGreaterThan(4);
      expect(one / BL).toBeLessThan(6.5);
    }
    expect(threat.fish?.speed).toBeCloseTo(FISH.patrol.speed, 0);
  });

  it('does not see a shrimp that is still or burrowed, and passes on', () => {
    for (const hidden of [false, true]) {
      const threat = director(3);
      threat.request('fish', false, null, true);
      threat.step(DT, player({ hidden }));
      const events = until(threat, 'idle', () => player({ hidden }), 40);
      expect(events.some((one) => one.type === 'stage' && one.stage === 'chase')).toBe(false);
      expect(events.some((one) => one.type === 'escaped' && one.still)).toBe(true);
    }
  });

  it('a shrimp swimming close is noticed, and the chase begins; in gentle mode it never does', () => {
    const swimming = (time: number) =>
      player({ mode: 'swim', x: 3000 + 50 * Math.sin(time), vx: 50 });
    const threat = director(4);
    threat.request('fish', false, null, true);
    threat.step(DT, swimming(0));
    const seen = until(threat, 'chase', swimming);
    expect(threat.fish?.phase).toBe('follow');
    // It is told as the chase begins.
    expect(seen.some((one) => one.type === 'faced')).toBe(true);
    const gentle = director(4, true);
    gentle.request('fish', false, null, true);
    gentle.step(DT, swimming(0));
    const events = until(gentle, 'idle', swimming, 40);
    expect(events.some((one) => one.type === 'stage' && one.stage === 'chase')).toBe(false);
  });

  it('a shrimp that swims in its view is soon noticed, within 2 s', () => {
    const swimming = () => player({ mode: 'swim', shoal: null });
    const threat = director(2);
    threat.request('fish', false, null, true);
    threat.step(DT, swimming());
    until(threat, 'presence', swimming);
    until(threat, 'chase', swimming, 2);
  });

  it('circles near enough to the shrimp to be seen, even when the shoal is far', () => {
    const threat = director(9);
    const far = () => player({ shoal: { x: 3000 + 8 * BL, y: 2500 } });
    threat.request('fish', false, 0, true);
    threat.step(DT, far());
    until(threat, 'presence', far);
    for (let time = 0; time < 5 && threat.stage === 'presence'; time += DT) {
      threat.step(DT, far());
      const x = (threat.fish?.x ?? 0) - (3000 + FISH.near * BL);
      expect(Math.hypot(x, (threat.fish?.y ?? 0) - 2500) / BL).toBeLessThan(
        FISH.patrol.radius + 2.5,
      );
    }
  });

  it('follows a shrimp that swims away, gaining on it, before it charges', () => {
    const fish = hunting();
    // Away at a swim, along x.
    const at = (time: number) => prey({ x: 3000 + 2.5 * BL * time });
    let followed = 0;
    const { events } = chase(
      fish,
      (time) => {
        if (fish.phase === 'follow') followed = time;
        return at(time);
      },
      (seen) => seen.some((one) => one.type === 'charge'),
    );
    expect(events.at(-1)?.type).toBe('charge');
    expect(followed).toBeGreaterThanOrEqual(FISH.follow.before - 0.05);
    // It went after the shrimp for a good way: this is a pursuit, not a leap from where it was.
    expect((fish.x - 2400) / BL).toBeGreaterThan(5);
  });

  it('turns after a shrimp that turns', () => {
    const fish = hunting();
    // Straight, then square to it.
    const at = (time: number) =>
      time < 1
        ? prey({ x: 3000 + 2.5 * BL * time })
        : prey({ x: 3000 + 2.5 * BL, y: 2500 + 2.5 * BL * (time - 1) });
    const { time } = chase(fish, at, () => false, FISH.follow.before - 0.1);
    const now = at(time);
    const aim = Math.atan2(now.y - fish.y, now.x - fish.x);
    expect(Math.abs(angleDiff(fish.heading, aim))).toBeLessThan(0.35);
  });

  it('holds dead straight for 0.6 s, then charges along that line at 9 BL a second', () => {
    const fish = hunting();
    chase(
      fish,
      () => prey(),
      () => fish.phase === 'pause',
    );
    const heading = fish.heading;
    let time = 0;
    while (fish.phase === 'pause') {
      // It moves aside: the line was set when the fish held still.
      fish.chase(DT, prey({ y: 2500 + time * 100 }), COVERS, BOUNDS);
      time += DT;
      expect(fish.heading).toBe(heading);
    }
    expect(time).toBeCloseTo(FISH.pause, 1);
    expect(fish.phase).toBe('charge');
    expect(fish.speed).toBe(FISH.charge.speed);
    expect(fish.charges).toBe(1);
  });

  it('its first charge in a place warns for longer, and goes wide', () => {
    for (let side = 0; side < 8; side++) {
      const angle = (side / 8) * Math.PI * 2;
      const fish = hunting();
      fish.x = 3000 + 6 * BL * Math.cos(angle);
      fish.y = 2500 + 6 * BL * Math.sin(angle);
      fish.hunt({ x: 3000, y: 2500 }, true);
      chase(
        fish,
        () => prey(),
        () => fish.phase === 'pause',
      );
      let time = 0;
      while (fish.phase === 'pause') {
        fish.chase(DT, prey(), COVERS, BOUNDS);
        time += DT;
      }
      expect(time).toBeCloseTo(FISH.firstPause, 1);
      const first = chase(fish, () => prey(), passed);
      expect(passing(first.events)).toMatchObject({ hit: false, near: true });
      // The next one does not.
      const next = chase(fish, () => prey(), passed);
      expect(passing(next.events)).toMatchObject({ hit: true });
    }
  });

  it('lands on a shrimp that stays on the line, and misses one that moved a body length aside', () => {
    expect(passing(chase(hunting(), () => prey(), passed).events)).toMatchObject({ hit: true });

    const aside = hunting();
    // It moves aside once the fish holds still: the line was set by then.
    const where = () =>
      aside.phase === 'pause' || aside.phase === 'charge' ? prey(asideOf(aside, 1)) : prey();
    expect(passing(chase(aside, where, passed).events)).toMatchObject({
      hit: false,
      near: true,
      sidestep: false,
    });
  });

  it('swimming straight away along its line does not work: it is nearly four times faster', () => {
    const fish = hunting();
    const away = (time: number) => prey({ x: 3000 + 2.5 * BL * time });
    expect(passing(chase(fish, away, passed).events)).toMatchObject({ hit: true });
  });

  it('a sideways tail flip, at any moment of the warning, clears the line and counts as a sidestep', () => {
    for (const late of [0, 0.2, 0.4, FISH.pause]) {
      const fish = hunting();
      let flipAt: number | null = null;
      const where = (time: number) => {
        const warned = fish.phase === 'pause' && fish.phaseTime >= late;
        if ((warned || fish.phase === 'charge') && flipAt === null) flipAt = time;
        if (flipAt === null) return prey();
        // The flip throws it 3 BL aside in a quarter of a second.
        const since = time - flipAt;
        return prey({ ...asideOf(fish, 3 * Math.min(1, since / 0.25)), sinceFlip: since });
      };
      // At a swim's distance behind, as in a chase.
      const { events } = chase(fish, where, passed);
      expect(passing(events), `${late} s into the warning`).toMatchObject({
        hit: false,
        sidestep: true,
      });
    }
  });

  it('loses a shrimp that goes into cover, swims to where it saw it last, and looks about there', () => {
    const fish = hunting();
    // Away along x, and under cover after 1.5 s.
    const edge = 3000 + 2.5 * BL * 1.5;
    const where = (time: number) =>
      prey({ x: Math.min(edge + BL, 3000 + 2.5 * BL * time), safe: time >= 1.5 });
    const { events } = chase(fish, where, () => fish.phase === 'search');
    expect(events).toHaveLength(0);
    expect(fish.phase).toBe('search');
    expect(Math.hypot(fish.x - edge, fish.y - 2500) / BL).toBeLessThan(1);
    // It never charges at what it cannot see, and stays about.
    const search = chase(
      fish,
      () => prey({ x: edge + BL, safe: true }),
      () => false,
      4,
    );
    expect(search.events).toHaveLength(0);
    expect(Math.hypot(fish.x - edge, fish.y - 2500) / BL).toBeLessThan(
      FISH.search.radius + FISH.search.speed,
    );
    // Out again close by, it is seen, and the fish follows.
    fish.chase(DT, prey({ x: fish.x + 3 * BL, y: fish.y }), COVERS, BOUNDS);
    expect(fish.phase).toBe('follow');
    expect(fish.unseenFor).toBe(0);
  });

  it('for a moment after a tail flip it goes on toward where the shrimp was', () => {
    const flipped = (sinceFlip: number) => prey({ x: 3000, y: 2500 + 3 * BL, sinceFlip });
    // The first step sees nothing new; half a second on, it turns after it.
    const again = hunting();
    again.chase(DT, flipped(0), COVERS, BOUNDS);
    expect(again.unseenFor).toBeGreaterThan(0);
    again.chase(DT, flipped(FISH.flipLag), COVERS, BOUNDS);
    expect(again.unseenFor).toBe(0);
  });

  it('three tail flips in a row take the shrimp out of its sight, in open water too', () => {
    const fish = hunting();
    // 3.6 BL each, 0.8 s apart, then a swim.
    const where = (time: number) => {
      const flips = Math.min(3, Math.floor(time / 0.8) + 1);
      const since = time - (flips - 1) * 0.8;
      const gone = (flips - 1) * 3.6 + 3.6 * Math.min(1, since / 0.6);
      const swum = Math.max(0, time - 2.4) * 2.5;
      return prey({ x: 3000 + (gone + swum) * BL, sinceFlip: since });
    };
    const { events } = chase(fish, where, () => fish.unseenFor >= FISH.giveUp.unseen, 10, []);
    expect(events).toHaveLength(0);
    expect(fish.unseenFor).toBeGreaterThanOrEqual(FISH.giveUp.unseen);
  });

  it('never charges into cover, and never lands on a shrimp in it', () => {
    // It was seen at the edge, and goes in as the fish holds still.
    const fish = hunting();
    const covers = [{ x: 3200, y: 2500, r: 200 }];
    const where = () => prey({ safe: fish.phase === 'pause' || fish.phase === 'charge' });
    const { events } = chase(
      fish,
      () => {
        if (fish.phase === 'charge') {
          expect(covers.some((cover) => isUnder(fish.head.x, fish.head.y, cover))).toBe(false);
        }
        return where();
      },
      passed,
      12,
      covers,
    );
    expect(passing(events)).toMatchObject({ hit: false });
  });

  it('after a charge it overshoots and turns back in 1.6 s, then follows again', () => {
    const fish = hunting();
    const where = () =>
      fish.phase === 'charge' || fish.phase === 'recover' ? prey({ y: 2500 + 2 * BL }) : prey();
    const { events } = chase(fish, where, (seen) => seen.some((e) => e.type === 'recovered'));
    expect(events.some((e) => e.type === 'recovered')).toBe(true);
    expect(fish.phase).toBe('follow');
  });

  /** A chase begun, against a shrimp that `who` places. */
  function chased(seed: number, who: (fish: HuntingFish | null) => ThreatPlayer) {
    const threat = director(seed);
    threat.request('fish', false, null, true);
    threat.step(DT, who(null));
    until(threat, 'presence', () => who(threat.fish));
    threat.notice = 1;
    threat.step(DT, player({ mode: 'swim' }));
    expect(threat.stage).toBe('chase');
    return threat;
  }

  it('gives up after its last charge, when each one is dodged', () => {
    // It steps out of the line each time the fish holds still, and back.
    const dodging = (fish: HuntingFish | null) => {
      const out = fish?.phase === 'pause' || fish?.phase === 'charge';
      const side = out ? 1.5 * BL : 0;
      const heading = fish?.heading ?? 0;
      return player({
        mode: 'swim',
        x: 3000 - Math.sin(heading) * side,
        y: 2500 + Math.cos(heading) * side,
      });
    };
    const threat = chased(5, dodging);
    const events = until(threat, 'release', () => dodging(threat.fish), FISH.giveUp.seconds + 3);
    expect(threat.fish?.phase).toBe('leave');
    const strikes = events.filter((one) => one.type === 'strike');
    expect(strikes.length).toBeGreaterThanOrEqual(FISH.charges - 1);
    expect(strikes.length).toBeLessThanOrEqual(FISH.charges);
    expect(strikes.every((one) => one.type === 'strike' && !one.hit)).toBe(true);
  });

  it('gives up once it has not seen the shrimp for 3 s, whether hidden or only under a cover', () => {
    for (const over of [{ hidden: true }, { underCover: true, mode: 'walk' as const }]) {
      const threat = chased(6, () => player({ mode: 'swim' }));
      let time = 0;
      while (threat.stage === 'chase' && time < 10) {
        threat.step(DT, player(over));
        time += DT;
      }
      expect(threat.stage).toBe('release');
      expect(time).toBeCloseTo(FISH.giveUp.unseen, 0);
      expect(threat.strikes).toBe(0);
    }
  });

  it('a shrimp that only swims away is caught in the end, or gets out of its sight: no chase lasts', () => {
    const threat = chased(11, () => player({ mode: 'swim' }));
    let time = 0;
    while (threat.stage === 'chase' && time < 60) {
      threat.step(DT, player({ mode: 'swim', x: 3000 + 2.5 * BL * time, shoal: null }));
      time += DT;
    }
    expect(['release', 'cornered']).toContain(threat.stage);
    expect(time).toBeLessThan(FISH.giveUp.seconds + 4);
  });

  it('a charge that lands corners the shrimp, and the fish leaves', () => {
    const threat = director(7);
    threat.request('fish', false, null, true);
    threat.step(DT, player({ mode: 'walk' }));
    until(threat, 'presence', () => player({ mode: 'walk' }));
    threat.notice = 1;
    const events = until(threat, 'cornered', () => player({ mode: 'walk' }), 20);
    expect(events.some((one) => one.type === 'strike' && one.hit)).toBe(true);
    expect(threat.fish?.phase).toBe('leave');
    until(threat, 'idle', () => player({ hidden: true }), 20);
    expect(threat.fish).toBeNull();
  });

  it('seen within 8 BL it is in sight', () => {
    const threat = director(8);
    threat.request('fish', false, null, true);
    threat.step(DT, player({ mode: 'swim' }));
    until(threat, 'presence', () => player({ mode: 'swim' }));
    expect(threat.view(3000, 2500, true)?.inSight).toBe(true);
    expect(threat.view(3000 + 20 * BL, 2500, false)?.inSight).toBe(false);
  });
});

describe('the hunting fish keeps room to charge', () => {
  it('from any side and any way it was swimming, it charges, and never from on top of the shrimp', () => {
    // Turning to face once took it inside its room, and it began again, forever (CI, T102, T117).
    for (const gap of [0.5, FISH.room - FISH.roomMargin, FISH.room, 6]) {
      for (let way = 0; way < 8; way++) {
        for (let side = 0; side < 8; side++) {
          const angle = (side / 8) * Math.PI * 2;
          const fish = new HuntingFish(FISH, BL, SHOAL, Math.PI, 1);
          fish.x = 3000 + Math.cos(angle) * gap * BL;
          fish.y = 2500 + Math.sin(angle) * gap * BL;
          fish.heading = (way / 8) * Math.PI * 2;
          fish.speed = FISH.patrol.speed;
          fish.hunt({ x: 3000, y: 2500 });
          let held = Infinity;
          const { events } = chase(
            fish,
            () => {
              if (fish.phase === 'pause')
                held = Math.min(held, Math.hypot(fish.x - 3000, fish.y - 2500) / BL);
              return prey({ moving: false });
            },
            (seen) => seen.some((one) => one.type === 'charge'),
          );
          const what = `${gap} BL off, heading ${way}/8, from ${side}/8`;
          expect(
            events.some((one) => one.type === 'charge'),
            what,
          ).toBe(true);
          // Its snout is half its length ahead of its middle.
          expect(held, what).toBeGreaterThan(FISH.length / 2);
        }
      }
    }
  });
});
