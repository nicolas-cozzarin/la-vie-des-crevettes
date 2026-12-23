import { describe, expect, it } from 'vitest';
import { isClear } from '../../src/core/npc/steer';
import { Shore } from '../../src/core/world/shore';
import { AREAS, COAST_AREAS } from '../../src/data/areas/index';
import { mirrorArea } from '../../src/data/areas/mirror';
import type { AreaDef } from '../../src/data/areas/types';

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

/** Which stretch of joined water each point of a grid is in, -1 where a shrimp cannot be. */
function stretches(area: AreaDef, shore: Shore) {
  const radius = HALF_WIDTH * (area.bodyLengthPx ?? 110);
  const solid = [...area.obstacles, ...(area.blocks ?? [])];
  const columns = Math.floor(area.size.w / GRID);
  const rows = Math.floor(area.size.h / GRID);
  const free = Array.from({ length: columns * rows }, (_, index) => {
    const x = (index % columns) * GRID;
    const y = Math.floor(index / columns) * GRID;
    return shore.holds(x, y, radius) && isClear(x, y, radius, solid, null);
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
