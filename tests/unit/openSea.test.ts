import { describe, expect, it } from 'vitest';
import { carried, currentAt, runAt, type Current } from '../../src/core/movement/currents';
import { amongOthers, fromAfar } from '../../src/core/npc/gathering';
import { seededRandom } from '../../src/core/random';
import { carriedOn } from '../../src/core/threat/cornered';
import { HuntingFish } from '../../src/core/threat/fish';
import {
  ThreatDirector,
  type ThreatEvent,
  type ThreatPlayer,
} from '../../src/core/threat/ThreatDirector';
import { GAME_WIDTH } from '../../src/config';
import { openSea } from '../../src/data/areas/openSea';
import { STORY_STEPS } from '../../src/data/story';
import { BIRD, CAMERA, CURRENT, FISH, MOTION, SEA, THREAT } from '../../src/data/tuning';

/** The way across the open sea (doc 11, "Chapter 5"; T320 to T322). */

const DT = 1 / 60;
const BL = openSea.bodyLengthPx ?? 110;
const GATHERING = (openSea.zones ?? []).find(({ id }) => id === openSea.gathering)?.zone;
const middle = GATHERING
  ? { x: GATHERING.x + GATHERING.w / 2, y: GATHERING.y + GATHERING.h / 2 }
  : { x: 0, y: 0 };

/** Seconds from the edge of the shelf to the gathering, at rest or swimming left, from this height. */
function crossing(y: number, swim: number): { seconds: number; y: number } {
  const at = { x: (openSea.bed?.zone.x ?? 0) - 200, y };
  let seconds = 0;
  while (GATHERING && at.x > GATHERING.x + GATHERING.w && seconds < 600) {
    const water = currentAt(openSea.currents ?? [], at.x, at.y);
    const moved = carried(water, { mode: 'rest', tucked: false, afloat: true }, DT, CURRENT);
    at.x += moved.dx - swim * DT;
    at.y += moved.dy;
    seconds += DT;
  }
  return { seconds, y: at.y };
}

describe('the current of the open sea (T320)', () => {
  it('waits for a step of the story that exists', () => {
    expect(STORY_STEPS.map(({ id }) => id)).toContain(openSea.currentsAfter);
  });

  it('takes a shrimp that does nothing to the others, from any height, in under two minutes', () => {
    for (const y of [600, 1500, 3000, 4500, 5400]) {
      const { seconds, y: end } = crossing(y, 0);
      expect(seconds, `from ${y}`).toBeLessThan(120);
      expect(end, `from ${y}`).toBeGreaterThan((GATHERING?.y ?? 0) - 4 * BL);
      expect(end, `from ${y}`).toBeLessThan((GATHERING?.y ?? 0) + (GATHERING?.h ?? 0) + 4 * BL);
    }
  });

  it('before the last molt, holds back a shrimp that swims out, with the ledge still in view (T324)', () => {
    const ledge = (openSea.cover ?? [])[0];
    expect(ledge).toBeDefined();
    const at = { x: openSea.spawn.x, y: openSea.spawn.y };
    for (let time = 0; time < 120; time += DT) {
      at.x += (currentAt(openSea.currentsBefore ?? [], at.x, at.y).vx - MOTION.swimSpeed * BL) * DT;
    }
    // Half the view's width over open water, less a body length.
    const seen = GAME_WIDTH / 2 / (CAMERA.zoom * SEA.view.share) - BL;
    expect((ledge?.x ?? 0) - at.x).toBeLessThan(seen + (ledge?.r ?? 0));
    // It never pushes over the bed, where she walks and molts.
    const bed = openSea.bed;
    for (const { zone } of openSea.currentsBefore ?? []) {
      expect(zone.x + zone.w).toBeLessThan(bed?.zone.x ?? 0);
    }
  });

  it('comes on by shares of its full run, in place', () => {
    const full: Current[] = [{ zone: { x: 0, y: 0, w: 10, h: 10 }, vx: -100, vy: 40 }];
    const now = full.map((current) => ({ ...current }));
    runAt(now, full, 0);
    expect(currentAt(now, 5, 5).vx).toBeCloseTo(0);
    runAt(now, full, 0.5);
    expect(currentAt(now, 5, 5)).toEqual({ vx: -50, vy: 20 });
    runAt(now, full, 1);
    expect(currentAt(now, 5, 5)).toEqual({ vx: -100, vy: 40 });
  });

  it('carries a shrimp at rest in full where there is no bed to hold on to', () => {
    const water = { vx: -100, vy: 0 };
    const rest = { mode: 'rest', tucked: false } as const;
    const tuning = { onBed: 0.25 };
    expect(carried(water, { ...rest, afloat: true }, 1, tuning).dx).toBe(-100);
    expect(carried(water, rest, 1, tuning).dx).toBe(-25);
  });
});

describe('the others, seen from far off (T322)', () => {
  const eye = { x: 0, y: 0, halfW: 800, halfH: 450 };

  it('stand near the edge of the view, on their side, small and in full, while they are far', () => {
    const afar = fromAfar(eye, { x: -9000, y: 100 }, SEA.afar);
    expect(afar.x).toBeLessThan(-0.7 * eye.halfW * SEA.afar.edge);
    expect(afar.x).toBeGreaterThan(-eye.halfW);
    expect(Math.abs(afar.y)).toBeLessThan(eye.halfH / 4);
    expect(afar.scale).toBe(SEA.afar.least);
    expect(afar.shown).toBe(1);
  });

  it('come to their true place and size as she nears, and give way to the others themselves', () => {
    const near = fromAfar(eye, { x: -60, y: 0 }, SEA.afar);
    expect(near.x).toBeCloseTo(-60, 0);
    expect(near.scale).toBeGreaterThan(0.95);
    expect(near.shown).toBe(0);
    let last = 1;
    for (let x = -3000; x < 0; x += 50) {
      const { shown } = fromAfar(eye, { x, y: 0 }, SEA.afar);
      expect(shown).toBeLessThanOrEqual(last);
      last = shown;
    }
  });

  it('do not break when she is right on them', () => {
    expect(fromAfar(eye, { x: 0, y: 0 }, SEA.afar)).toEqual({ x: 0, y: 0, scale: 1, shown: 0 });
  });
});

describe('the fish of the open sea (T321)', () => {
  it('goes with the water, and so does all it remembers', () => {
    const still = new HuntingFish(FISH, BL, { x: 0, y: 0 }, 1, 1);
    const taken = new HuntingFish(FISH, BL, { x: 0, y: 0 }, 1, 1);
    const bounds = { x: -1e5, y: -1e5, w: 2e5, h: 2e5 };
    let dx = 0;
    for (const fish of [still, taken]) fish.hunt({ x: 0, y: 0 });
    for (let time = 0; time < 12; time += DT) {
      const prey = { safe: false, moving: true, sinceFlip: Infinity };
      still.chase(DT, { x: 0, y: 0, ...prey }, [], bounds);
      dx -= 200 * DT;
      taken.carry(-200 * DT, 0);
      taken.chase(DT, { x: dx, y: 0, ...prey }, [], bounds);
      expect(taken.phase).toBe(still.phase);
      expect(taken.x - dx).toBeCloseTo(still.x, 3);
      expect(taken.y).toBeCloseTo(still.y, 3);
    }
  });

  /** She swims straight for the others and does nothing else. In water that moves with her. */
  function swimAcross(seed: number, hiddenAfter = Infinity): ThreatEvent[] {
    const threat = new ThreatDirector(
      THREAT,
      BIRD,
      { covers: [], obstacles: [], bounds: { x: -1e5, y: -1e5, w: 2e5, h: 2e5 }, bl: BL },
      seededRandom(seed),
      { gentle: false, kinds: ['fish'] },
      FISH,
    );
    threat.request('fish', false, Math.PI - SEA.fishAside);
    const speed = MOTION.swimSpeed * BL;
    const events: ThreatEvent[] = [];
    for (let time = 0; time < 30; time += DT) {
      const x = -speed * time;
      const player: ThreatPlayer = {
        x,
        y: 0,
        vx: -speed,
        vy: 0,
        mode: 'swim',
        hidden: time > hiddenAfter,
        underCover: false,
        darted: false,
        soft: false,
        coverGap: 0,
        shoal: { x: x - speed * SEA.fishAhead, y: 0 },
      };
      events.push(...threat.step(DT, player));
    }
    return events;
  }

  it('sees a shrimp that swims straight on, whatever the chance, and nearly always charges', () => {
    let charged = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const events = swimAcross(seed);
      const stages = events.flatMap((one) => (one.type === 'stage' ? [one.stage] : []));
      expect(stages, `seed ${seed}`).toContain('chase');
      if (events.some((one) => one.type === 'strike')) charged += 1;
    }
    expect(charged).toBeGreaterThan(90);
  });

  it('gives up on a shrimp that has reached the others', () => {
    for (let seed = 1; seed <= 10; seed++) {
      const events = swimAcross(seed, 6);
      const stages = events.flatMap((one) => (one.type === 'stage' ? [one.stage] : []));
      expect(stages, `seed ${seed}`).not.toContain('cornered');
      expect(stages, `seed ${seed}`).toContain('release');
    }
  });

  it('among the others counts from enough of them close by', () => {
    const at = (x: number) => ({ x: x * BL, y: 0 });
    const { near, count } = SEA.among;
    const close = Array.from({ length: count }, (_, index) => at((near * index) / count));
    expect(amongOthers(at(0), close, BL, SEA.among)).toBe(true);
    expect(amongOthers(at(0), close.slice(1), BL, SEA.among)).toBe(false);
    expect(amongOthers(at(0), [...close.slice(1), at(near + 1)], BL, SEA.among)).toBe(false);
  });

  it('caught in the blue, she wakes further along the way, and never past its end', () => {
    const journey = openSea.journey ?? [];
    const on = SEA.carriedOn * BL;
    const woken = carriedOn(journey, { x: 8000, y: 3400 }, on);
    expect(8000 - woken.x).toBeGreaterThan(on * 0.9);
    expect(8000 - woken.x).toBeLessThan(on * 1.2);
    const end = journey[journey.length - 1];
    expect(carriedOn(journey, { x: 3300, y: 3000 }, on)).toEqual(end);
    // The end of the way is among the others.
    expect(Math.hypot((end?.x ?? 0) - middle.x, (end?.y ?? 0) - middle.y)).toBeLessThan(2 * BL);
  });
});
