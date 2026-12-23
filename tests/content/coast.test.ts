import { describe, expect, it } from 'vitest';
import { Cucumber, WAVERS } from '../../src/core/coast/cucumber';
import { overBed } from '../../src/core/movement/openWater';
import { isClear } from '../../src/core/npc/steer';
import { Shore } from '../../src/core/world/shore';
import { inRect } from '../../src/core/world/zones';
import { AREAS, COAST_AREAS } from '../../src/data/areas/index';
import { mirrorArea } from '../../src/data/areas/mirror';
import type { AreaDef } from '../../src/data/areas/types';
import { ARM, CUCUMBER, GARDENER, PARROTFISH, TURTLE_ASLEEP } from '../../src/data/tuning';

/**
 * The places of the coast beyond the story that the tide covers and leaves
 * (doc 17; T220, T222). Whatever the tide, the player must never be shut in,
 * and nothing that lives in the water may be left on the rock.
 */
const shores: [string, AreaDef][] = [...COAST_AREAS]
  .map((id): AreaDef => AREAS[id])
  .filter((area) => area.shore !== undefined)
  .flatMap((area): [string, AreaDef][] => [
    [area.id, area],
    [`${area.id}, mirrored`, mirrorArea(area)],
  ]);

/** A shrimp's half width, in BL. */
const HALF_WIDTH = 0.26;
/** Water is looked for on a grid this fine, in design pixels. */
const GRID = 40;

/** Whether a point is clear of the solid part of every edge strip. */
function offWalls(area: AreaDef, x: number, y: number, radius: number): boolean {
  return (area.walls ?? []).every(({ side, from, to, depth }) => {
    const upright = side === 'left' || side === 'right';
    const along = upright ? y : x;
    if (along < from || along > to) return true;
    const into = { left: x, right: area.size.w - x, top: y, bottom: area.size.h - y }[side];
    return into >= depth + radius;
  });
}

/** Which stretch of joined water each point of a grid is in, -1 where a shrimp cannot be. */
function stretches(area: AreaDef, shore: Shore | null) {
  const radius = HALF_WIDTH * (area.bodyLengthPx ?? 110);
  const solid = [...area.obstacles, ...(area.blocks ?? [])];
  const columns = Math.floor(area.size.w / GRID);
  const rows = Math.floor(area.size.h / GRID);
  const free = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns) * GRID;
    const y = Math.floor(index / columns) * GRID;
    const wet = shore ? shore.holds(x, y, radius) : offWalls(area, x, y, radius);
    return wet && isClear(x, y, radius, solid, null);
  });
  const of = new Array<number>(columns * rows).fill(-1);
  const sizes: number[] = [];
  for (let start = 0; start < of.length; start++) {
    if (!free[start] || of[start] !== -1) continue;
    const name = sizes.length;
    let size = 0;
    const next = [start];
    of[start] = name;
    while (next.length > 0) {
      const at = next.pop() as number;
      size++;
      const column = at % columns;
      const beside = [at - columns, at + columns];
      if (column > 0) beside.push(at - 1);
      if (column < columns - 1) beside.push(at + 1);
      for (const one of beside) {
        if (!free[one] || of[one] !== -1) continue;
        of[one] = name;
        next.push(one);
      }
    }
    sizes.push(size);
  }
  const at = (x: number, y: number) =>
    of[Math.round(y / GRID) * columns + Math.round(x / GRID)] ?? -1;
  return { at, sizes };
}

describe.each(shores)('the shore of %s', (_name, area) => {
  const shore = new Shore(area.shore as NonNullable<AreaDef['shore']>, area.size);
  const bl = area.bodyLengthPx ?? 110;
  const height = (x: number, y: number) => shore.height(x, y);

  it('at high tide is one water, from the way in to every pool', () => {
    shore.level = 1;
    const water = stretches(area, shore);
    const home = water.at(area.spawn.x, area.spawn.y);
    expect(home).toBeGreaterThanOrEqual(0);
    for (const pool of shore.def.pools) {
      for (const [dx, dy] of [
        [0, 0],
        [0.6, 0],
        [-0.6, 0],
        [0, 0.6],
        [0, -0.6],
      ] as const) {
        const [x, y] = [pool.x + dx * pool.r, pool.y + dy * pool.r];
        if (y < 0 || water.at(x, y) === -1) continue;
        expect(water.at(x, y), `pool ${pool.id}`).toBe(home);
      }
    }
    // No pocket the player could be carried into and not leave.
    expect(water.sizes.filter((size) => size > 1).length).toBe(1);
  });

  it('at low tide is the pools joined by their gullies, and those joined to nothing', () => {
    shore.level = 0;
    const water = stretches(area, shore);
    const home = water.at(area.spawn.x, area.spawn.y);
    const alone = new Set<string>();
    for (const pool of shore.def.pools) {
      if (pool.y <= 0) continue;
      // A boulder may lie in the very middle: look beside it too.
      const near = [0, 0.5, -0.5]
        .map((along) => water.at(pool.x + along * pool.r, pool.y))
        .find((one) => one >= 0);
      expect(near, `pool ${pool.id}`).toBeDefined();
      if (near !== home) alone.add(pool.id);
    }
    expect([...alone].sort()).toEqual(area.id === 'tidePools' ? ['I', 'K'] : []);
    // The narrator says so in those, and in no other.
    for (const pool of shore.def.pools) {
      if (pool.y > 0) expect(shore.cutOff(pool.x, pool.y), pool.id).toBe(alone.has(pool.id));
    }
  });

  it('keeps what lives in the water in a pool when the tide is out', () => {
    shore.level = 0;
    const solid = area.obstacles.map((one, index) => ({ ...one, id: `obstacle ${index}` }));
    for (const one of [
      ...(area.creatures ?? []),
      ...(area.shrimp ?? []),
      ...(area.shedShells ?? []),
      ...(area.anemones ?? []),
      ...(area.cover ?? []).filter((cover) => !cover.id.includes('.high.')),
      ...solid,
      { id: 'spawn', ...area.spawn },
    ]) {
      expect(height(one.x, one.y), one.id).toBeLessThan(0);
    }
  });

  it('leaves the food of the high rock out of reach at low tide only', () => {
    const high = (area.food ?? []).filter((food) => food.id.includes('.high.'));
    expect(high.length).toBeGreaterThan(0);
    for (const food of area.food ?? []) {
      if (high.includes(food)) {
        expect(height(food.x, food.y), food.id).toBeGreaterThan(0.2 * shore.def.reach);
        // Wet, with room, for a good part of the tide.
        expect(height(food.x, food.y), food.id).toBeLessThan(0.75 * shore.def.reach);
      } else {
        expect(height(food.x, food.y), food.id).toBeLessThan(0);
      }
    }
  });

  it('has shelter within seven body lengths of anywhere the sea comes, at high tide and at low', () => {
    for (const level of [1, 0]) {
      shore.level = level;
      const wet = shore.wet(area.cover ?? []);
      let furthest = 0;
      let where = '';
      for (let y = 0; y <= area.size.h; y += 80) {
        for (let x = 0; x <= area.size.w; x += 80) {
          if (!shore.holds(x, y, HALF_WIDTH * bl)) continue;
          const gap = Math.min(...wet.map((one) => Math.hypot(one.x - x, one.y - y) - one.r));
          if (gap <= furthest) continue;
          furthest = gap;
          where = `${x}, ${y} at level ${level}`;
        }
      }
      expect(furthest / bl, where).toBeLessThanOrEqual(7);
    }
  });

  it('has nowhere to hide against an anemone', () => {
    for (const cover of area.cover ?? []) {
      for (const one of area.anemones ?? []) {
        const gap = Math.hypot(one.x - cover.x, one.y - cover.y) - cover.r;
        expect(gap, `${cover.id} and ${one.id}`).toBeGreaterThan(0);
      }
    }
  });

  it('has water at each way out and nothing over it at any tide', () => {
    for (const exit of area.exits ?? []) {
      const x = Math.max(0, Math.min(area.size.w, exit.zone.x + exit.zone.w / 2));
      const y = Math.max(0, Math.min(area.size.h, exit.zone.y + exit.zone.h / 2));
      expect(height(x, y), exit.to).toBeLessThan(-HALF_WIDTH * bl);
    }
  });
});

/** The places of the coast that no tide leaves: under water all the time. */
const deeper = [...COAST_AREAS]
  .map((id): AreaDef => AREAS[id])
  .filter((area) => !area.shore)
  .flatMap((area): [string, AreaDef][] => [
    [area.id, area],
    [`${area.id}, mirrored`, mirrorArea(area)],
  ]);

describe.each(deeper)('the coast below the tide: %s', (_name, area) => {
  const water = stretches(area, null);
  const home = water.at(area.spawn.x, area.spawn.y);
  const bl = area.bodyLengthPx ?? 110;

  it('is one water, with every way out in it', () => {
    for (const { to, zone } of area.exits ?? []) {
      const inward = zone.x <= 0 ? zone.w + bl : zone.x + zone.w >= area.size.w ? -bl : zone.w / 2;
      expect(water.at(zone.x + inward, zone.y + zone.h / 2), to).toBe(home);
    }
    // No pocket the player could be shoved into and not leave.
    expect(water.sizes.filter((size) => size > 1).length).toBe(1);
  });

  it('has every food and every shelter within reach', () => {
    for (const thing of [...(area.food ?? []), ...(area.cover ?? [])]) {
      expect(water.at(thing.x, thing.y), thing.id).toBe(home);
    }
  });

  it('has nobody and nothing lying inside a rock', () => {
    const solid = [...area.obstacles, ...(area.blocks ?? [])];
    for (const one of [
      ...(area.creatures ?? []),
      ...(area.shrimp ?? []),
      ...(area.shedShells ?? []),
      ...(area.landmarks ?? []).filter((thing) => thing.image === 'seaStar'),
    ]) {
      expect(isClear(one.x, one.y, 0.25 * bl, solid, null), one.id).toBe(true);
    }
  });

  it('has a gardener fish on every lawn, turf all over it, and a shelter to wait in', () => {
    for (const lawn of area.coast?.gardeners ?? []) {
      const at = `the lawn at ${lawn.x}, ${lawn.y}`;
      const from = (one: { x: number; y: number }) => Math.hypot(one.x - lawn.x, one.y - lawn.y);
      expect(isClear(lawn.x, lawn.y, lawn.r, area.obstacles, null), at).toBe(true);
      const grown = (area.food ?? []).filter((food) => from(food) < lawn.r);
      expect(grown.length, at).toBeGreaterThanOrEqual(5);
      expect(new Set(grown.map((food) => food.kind)), at).toEqual(new Set(['turf']));
      // Off the lawn, or the fish would mind, and no further than a short dash.
      const gaps = (area.cover ?? []).map(from).filter((gap) => gap > lawn.r + GARDENER.minds * bl);
      expect(Math.min(...gaps) - lawn.r, at).toBeLessThan(3 * bl);
    }
  });

  it("has nothing but the octopus's own holes in the reach of its arm, and a way round them", () => {
    for (const den of area.coast?.dens ?? []) {
      const near = (area.cover ?? []).filter(
        (cover) => Math.hypot(cover.x - den.x, cover.y - den.y) < ARM.reach * bl,
      );
      expect(near.length).toBeGreaterThanOrEqual(3);
      for (const { zone } of area.exits ?? []) {
        const away = Math.hypot(zone.x + zone.w / 2 - den.x, zone.y + zone.h / 2 - den.y);
        expect(away).toBeGreaterThan(2 * ARM.reach * bl);
      }
    }
  });

  it('has caves with a way in for a shrimp, and a floor that is all within reach', () => {
    const caves = area.coast?.caves ?? [];
    for (const cave of caves) {
      const at = `the cave at ${cave.x}, ${cave.y}`;
      expect(water.at(cave.x, cave.y), at).toBe(home);
      for (const angle of cave.doors) {
        // Straight through the door, from inside to outside.
        for (const away of [cave.r - 1.5 * bl, cave.r, cave.r + 1.5 * bl]) {
          const [x, y] = [cave.x + Math.cos(angle) * away, cave.y + Math.sin(angle) * away];
          expect(water.at(x, y), `${at}, door ${angle}`).toBe(home);
        }
      }
    }
    // Under a great rock there is always more than one way out.
    for (const cave of caves) {
      const joined = caves.filter(
        (other) => Math.hypot(other.x - cave.x, other.y - cave.y) < cave.r + other.r,
      );
      expect(joined.flatMap((one) => one.doors).length).toBeGreaterThanOrEqual(2);
    }
  });

  it('has food, shelter and rocks on the bed only, and room over the deep', () => {
    if (!area.bed) return;
    const bed = (x: number, y: number) => overBed(area.bed, x, y);
    for (const thing of [...(area.food ?? []), ...(area.cover ?? [])]) {
      expect(bed(thing.x, thing.y), thing.id).toBe(1);
    }
    for (const rock of area.obstacles) {
      // One that stands at the very rim may lean out over it.
      if (rock.shape === 'circle') expect(bed(rock.x, rock.y)).toBeGreaterThan(0.4);
    }
    expect(bed(area.spawn.x, area.spawn.y)).toBe(1);
    const { wells = [], farCall } = area.coast ?? {};
    for (const well of wells) {
      // It comes up from below: not through the rock.
      expect(bed(well.x, well.y), `the well at ${well.x}, ${well.y}`).toBe(0);
    }
    if (farCall) expect(bed(farCall.x + farCall.w / 2, farCall.h * 0.65)).toBe(0);
  });

  it('leaves its sea cucumbers and its sleepers room', () => {
    const solid = [...area.obstacles, ...(area.blocks ?? [])];
    const { cucumbers = [], bubbles = [] } = area.coast ?? {};
    for (const round of cucumbers) {
      const one = new Cucumber(round, bl, CUCUMBER);
      const once = (2 * Math.PI * round.r * (1 + WAVERS)) / (CUCUMBER.creeps * bl);
      for (let now = 0; now < once; now += 4) {
        one.step(4);
        const at = `the round at ${round.x}, ${round.y}`;
        // Room for the shrimp to be put out to the side of it.
        expect(isClear(one.x, one.y, 0.8 * bl, solid, null), at).toBe(true);
      }
    }
    for (const { x, y } of bubbles) {
      const clear = (PARROTFISH.body.wide + 0.6) * bl;
      expect(isClear(x, y, clear, solid, null), `the bubble at ${x}, ${y}`).toBe(true);
    }
  });

  it('keeps its own animals where they belong', () => {
    const { surf, sandCrabs = [], turtleHollow, pelican } = area.coast ?? {};
    if (sandCrabs.length > 0) expect(surf, 'sand crabs need surf').toBeDefined();
    for (const crab of sandCrabs) {
      if (surf) expect(inRect(crab.x, crab.y, surf)).toBe(true);
      expect(water.at(crab.x, crab.y)).toBe(home);
    }
    if (turtleHollow) {
      // The turtle's bulk pushes the shrimp out from under it: nothing solid may stand in the way.
      const solid = [...area.obstacles, ...(area.blocks ?? [])];
      const clear = (TURTLE_ASLEEP.body.long + 1) * bl;
      expect(isClear(turtleHollow.x, turtleHollow.y, clear, solid, null)).toBe(true);
    }
    if (pelican) {
      expect(inRect(pelican.x, pelican.y, { x: 0, y: 0, ...area.size })).toBe(true);
      if (surf) expect(pelican.y).toBeGreaterThan(surf.y + surf.h);
    }
  });
});
