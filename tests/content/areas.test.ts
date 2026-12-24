import { describe, expect, it } from 'vitest';
import { imageFit } from '../../src/art/fit';
import { PAINTERS } from '../../src/art/painters';
import { burrowOf } from '../../src/core/creatures/crab';
import { currentAt, inCurrent } from '../../src/core/movement/currents';
import { inPlume } from '../../src/core/pond/plume';
import { isClear } from '../../src/core/npc/steer';
import { AREA_IDS, FOOD_KINDS } from '../../src/core/world/kinds';
import { channel } from '../../src/data/areas/channel';
import { lagoon } from '../../src/data/areas/lagoon';
import { mangrove } from '../../src/data/areas/mangrove';
import {
  AREAS,
  COAST_AREAS,
  areaFor,
  isPlayableArea,
  type PlayableArea,
} from '../../src/data/areas/index';
import { mirrorArea } from '../../src/data/areas/mirror';
import { opened } from '../../src/data/areas/openings';
import type { AreaDef, WallDef, Zone } from '../../src/data/areas/types';
import { changedPond } from '../../src/data/changedPond';
import { POND_CHANGES } from '../../src/core/farm/changes';
import { CREATURES, MOTION } from '../../src/data/tuning';

/**
 * Every file in src/data/areas is tested, including files added later, so
 * there is no list here to keep up to date. A file holds one area, exported
 * under the file's name, and the area's id is that name too. The types, the
 * list of playable areas, the mirror, the way back into an area and the
 * openings to the coast are the only other files there.
 */
const modules = import.meta.glob<Record<string, unknown>>(
  [
    '../../src/data/areas/*.ts',
    '!../../src/data/areas/types.ts',
    '!../../src/data/areas/index.ts',
    '!../../src/data/areas/mirror.ts',
    '!../../src/data/areas/comingBack.ts',
    '!../../src/data/areas/openings.ts',
  ],
  { eager: true },
);

function isArea(value: unknown): value is AreaDef {
  return typeof value === 'object' && value !== null && 'size' in value && 'spawn' in value;
}

const areas: Record<string, AreaDef> = {};
for (const module of Object.values(modules)) {
  for (const value of Object.values(module)) if (isArea(value)) areas[value.id] = value;
}

describe('the area files', () => {
  it('are found', () => {
    expect(Object.keys(areas)).toContain('mangrove');
  });

  it.each(Object.entries(modules))('%s holds one area, named like the file', (path, module) => {
    const name = path.split('/').pop()?.replace(/\.ts$/, '');
    const found = Object.entries(module).filter(([, value]) => isArea(value));
    expect(found.length).toBe(1);
    const [exported, area] = found[0] ?? [];
    expect(exported).toBe(name);
    expect((area as AreaDef).id).toBe(name);
  });
});

/** Every image an area asks for, with where it is asked. */
function imagesOf(area: AreaDef): [string, string][] {
  const images: [string, string][] = [['ground', area.ground]];
  for (const patch of area.groundPatches ?? []) images.push(['ground patch', patch.image]);
  for (const obstacle of area.obstacles) images.push(['obstacle', obstacle.image]);
  for (const wall of area.walls ?? []) images.push(['wall', wall.image]);
  for (const scatter of area.scatter) images.push(['scatter', scatter.image]);
  for (const cover of area.cover ?? []) if (cover.image) images.push([cover.id, cover.image]);
  for (const food of area.food ?? []) images.push([food.id, `food.${food.kind}`]);
  for (const run of area.drifting ?? []) images.push([run.id, `food.${run.kind}`]);
  for (const landmark of area.landmarks ?? []) images.push([landmark.id, landmark.image]);
  if (area.light?.dapple) images.push(['dapple', area.light.dapple]);
  if (area.light?.murk) images.push(['murk', area.light.murk]);
  return images;
}

function inside(area: AreaDef, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x <= area.size.w && y <= area.size.h;
}

function zoneInside(area: AreaDef, zone: Zone): boolean {
  return inside(area, zone.x, zone.y) && inside(area, zone.x + zone.w, zone.y + zone.h);
}

/** True when the point is inside something that stops the shrimp. */
function blocked(area: AreaDef, x: number, y: number, clear = 0): boolean {
  for (const shape of [...area.obstacles, ...(area.blocks ?? [])]) {
    if (shape.shape === 'circle') {
      if (Math.hypot(x - shape.x, y - shape.y) < shape.r + clear) return true;
    } else if (
      x > shape.x - clear &&
      x < shape.x + shape.w + clear &&
      y > shape.y - clear &&
      y < shape.y + shape.h + clear
    ) {
      return true;
    }
  }
  for (const wall of area.walls ?? []) {
    const along = wall.side === 'top' || wall.side === 'bottom' ? x : y;
    if (along < wall.from || along > wall.to) continue;
    const into =
      wall.side === 'top'
        ? y
        : wall.side === 'bottom'
          ? area.size.h - y
          : wall.side === 'left'
            ? x
            : area.size.w - x;
    if (into < wall.depth + clear) return true;
  }
  return false;
}

/** The two ends of an edge strip, as points halfway into its solid part. */
function wallEnds(area: AreaDef, wall: WallDef): { x: number; y: number; at: number }[] {
  const length = wall.side === 'top' || wall.side === 'bottom' ? area.size.w : area.size.h;
  return [wall.from, wall.to]
    .filter((at) => at > 0 && at < length)
    .map((at) => {
      const into = wall.depth / 2;
      if (wall.side === 'top') return { x: at, y: into, at };
      if (wall.side === 'bottom') return { x: at, y: area.size.h - into, at };
      if (wall.side === 'left') return { x: into, y: at, at };
      return { x: area.size.w - into, y: at, at };
    });
}

/** The farm's pond with all four changes made (D51). */
const changed = changedPond(AREAS.pond, POND_CHANGES);

/**
 * Each area as written, as the free life has it with its openings to the
 * coast (T221), and turned round as it is when the coast is (D40, doc 19).
 */
const asPlayed: [string, AreaDef][] = [
  ...Object.entries(areas),
  ['pond, changed', changed] as [string, AreaDef],
].flatMap(([name, area]) => {
  const free = opened(area);
  const each: [string, AreaDef][] = [[name, area]];
  if (free !== area) each.push([`${name}, opened`, free]);
  return each.flatMap(([title, one]): [string, AreaDef][] => [
    [title, one],
    [`${title}, mirrored`, mirrorArea(one)],
  ]);
});

describe.each(asPlayed)('area %s', (_name, area) => {
  const bl = area.bodyLengthPx ?? 110;

  it('asks only for images that have a painter', () => {
    for (const [where, image] of imagesOf(area)) {
      expect(PAINTERS[image], `${where}: ${image}`).toBeDefined();
    }
  });

  it('gives every thing its own id', () => {
    const ids = [
      ...(area.cover ?? []),
      ...(area.food ?? []),
      ...(area.landmarks ?? []),
      ...(area.creatures ?? []),
      ...(area.shrimp ?? []),
      ...(area.triggers ?? []),
      ...(area.shedShells ?? []),
    ].map((thing) => thing.id);
    expect(new Set(ids).size).toBe(ids.length);
    const zones = (area.zones ?? []).map((zone) => zone.id);
    expect(new Set(zones).size).toBe(zones.length);
  });

  it('offers only foods from the closed list', () => {
    for (const food of area.food ?? []) expect(FOOD_KINDS, food.id).toContain(food.kind);
    for (const run of area.drifting ?? []) expect(FOOD_KINDS, run.id).toContain(run.kind);
  });

  it('lets drifting food ride water that runs, inside the area (T112)', () => {
    for (const run of area.drifting ?? []) {
      expect(zoneInside(area, run.run), run.id).toBe(true);
      const middle = { x: run.run.x + run.run.w / 2, y: run.run.y + run.run.h / 2 };
      expect(inCurrent(area.currents ?? [], middle.x, middle.y), run.id).toBe(true);
      expect(run.count, run.id).toBeGreaterThan(0);
    }
  });

  it('lays the journey inside the area, clear of rock, and sends travellers only along one (T113, T114)', () => {
    const route = area.journey ?? [];
    if (area.travellers) expect(route.length, 'travellers need a journey').toBeGreaterThan(1);
    const solid = [...area.obstacles, ...(area.blocks ?? [])];
    // A shrimp's half width, about a third of a body length.
    const radius = (area.bodyLengthPx ?? 110) * 0.3;
    for (let index = 1; index < route.length; index++) {
      const a = route[index - 1] as { x: number; y: number };
      const b = route[index] as { x: number; y: number };
      expect(inside(area, a.x, a.y) && inside(area, b.x, b.y), `journey ${index}`).toBe(true);
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 40);
      for (let step = 0; step <= steps; step++) {
        const x = a.x + ((b.x - a.x) * step) / steps;
        const y = a.y + ((b.y - a.y) * step) / steps;
        expect(
          isClear(x, y, radius, solid, null),
          `journey at ${Math.round(x)},${Math.round(y)}`,
        ).toBe(true);
      }
    }
  });

  it('gathers a scattered shoal in one of its own zones, clear of rock (T121)', () => {
    if (area.regroup === undefined) return;
    const zone = (area.zones ?? []).find((one) => one.id === area.regroup)?.zone;
    expect(zone, `zone ${area.regroup}`).toBeDefined();
    if (!zone) return;
    const solid = [...area.obstacles, ...(area.blocks ?? [])];
    const middle = { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 };
    expect(isClear(middle.x, middle.y, area.bodyLengthPx ?? 110, solid, null)).toBe(true);
  });

  it('keeps every thing inside the area', () => {
    const things = [
      ...area.obstacles.map((thing, index) => ({ ...thing, id: `obstacle ${index}` })),
      ...(area.cover ?? []),
      ...(area.food ?? []),
      ...(area.landmarks ?? []),
      ...(area.creatures ?? []),
      ...(area.shrimp ?? []),
      ...(area.shedShells ?? []),
    ];
    for (const thing of things) expect(inside(area, thing.x, thing.y), thing.id).toBe(true);
    for (const zone of area.zones ?? []) expect(zoneInside(area, zone.zone), zone.id).toBe(true);
    for (const trigger of area.triggers ?? []) {
      expect(zoneInside(area, trigger.zone), trigger.id).toBe(true);
    }
    for (const exit of area.exits ?? []) expect(zoneInside(area, exit.zone), exit.to).toBe(true);
  });

  it('starts the player in open water', () => {
    expect(blocked(area, area.spawn.x, area.spawn.y, bl * 0.5)).toBe(false);
  });

  it('puts no shrimp and no food inside something solid', () => {
    for (const shrimp of area.shrimp ?? []) {
      expect(blocked(area, shrimp.x, shrimp.y, bl * 0.25), shrimp.id).toBe(false);
    }
    for (const food of area.food ?? []) expect(blocked(area, food.x, food.y), food.id).toBe(false);
    for (const shell of area.shedShells ?? []) {
      expect(blocked(area, shell.x, shell.y, bl * 0.5), shell.id).toBe(false);
    }
  });

  it('sizes round obstacles and edge strips from the fit table', () => {
    for (const obstacle of area.obstacles) {
      if (obstacle.shape === 'circle') {
        expect(imageFit(obstacle.image).fill, obstacle.image).toBeGreaterThan(0);
      }
    }
    for (const wall of area.walls ?? []) {
      const fit = imageFit(wall.image);
      expect(fit.tile, wall.image).toBe('x');
      expect(fit.solid, wall.image).toBeGreaterThan(0);
      expect(wall.to).toBeGreaterThan(wall.from);
    }
  });

  it('turns pictures with painted light only a little', () => {
    for (const obstacle of area.obstacles) {
      if (!obstacle.image.startsWith('mangrove.root.')) continue;
      expect(Math.abs(obstacle.rotation ?? 0), `${obstacle.x}, ${obstacle.y}`).toBeLessThanOrEqual(
        0.5,
      );
    }
  });

  it('lays litter on the bed, lit like the rest, with no food on or beside it (D43)', () => {
    for (const piece of (area.landmarks ?? []).filter((thing) =>
      thing.image.startsWith('waste.'),
    )) {
      // Over open water, with no bed beneath, it floats and drifts overhead instead (doc 11; T122).
      if (area.bed) {
        expect(piece.layer, piece.id).toBe('surface');
        expect(piece.drift, piece.id).toBeDefined();
      } else {
        expect(piece.layer, piece.id).toBe('ground');
      }
      expect(Math.abs(piece.rotation ?? 0), piece.id).toBeLessThanOrEqual(0.6);
      for (const food of area.food ?? []) {
        const gap =
          Math.hypot(food.x - piece.x, food.y - piece.y) - piece.width / 2 - food.size / 2;
        expect(gap, `${piece.id} and ${food.id}`).toBeGreaterThanOrEqual(bl);
      }
    }
  });

  it('closes every end of an edge strip that the player can see', () => {
    for (const wall of area.walls ?? []) {
      for (const end of wallEnds(area, wall)) {
        const closed = area.obstacles.some(
          (obstacle) =>
            obstacle.shape === 'circle' &&
            Math.hypot(end.x - obstacle.x, end.y - obstacle.y) < obstacle.r,
        );
        expect(closed, `${wall.side} strip ends at ${end.at} with nothing over it`).toBe(true);
      }
    }
  });

  it('leads only to places that exist', () => {
    for (const exit of area.exits ?? []) expect(AREA_IDS).toContain(exit.to);
  });
});

describe('the playable areas', () => {
  it('are areas with a file', () => {
    for (const [id, area] of Object.entries(AREAS)) {
      expect(areas[id], id).toBe(area);
      expect(isPlayableArea(id)).toBe(true);
    }
    expect(isPlayableArea('toString')).toBe(false);
    expect(isPlayableArea('nowhere')).toBe(false);
  });

  it('are played as written while the coast is not turned round', () => {
    expect(areaFor('mangrove')).toBe(mangrove);
  });
});

describe('the pond as it changes (D51, T211)', () => {
  const { pond } = AREAS;
  const bl = pond.bodyLengthPx ?? 110;

  it('is the same pond until something has changed, and each change is its own', () => {
    expect(changedPond(pond, [])).toBe(pond);
    expect(areaFor('pond', undefined, { changes: ['sand'] }).sand).toBe(true);
    expect(areaFor('pond').sand).not.toBe(true);
    const sand = changedPond(pond, ['sand']);
    expect(sand.cover).toEqual(pond.cover);
    expect(sand.farmPond).toBe(pond.farmPond);
    expect(changedPond(pond, ['sheets']).ground).toBe(pond.ground);
    // Fewer shrimp is not in the place itself.
    expect(changedPond(pond, ['fewer'])).toEqual(pond);
  });

  it('has a sheet close to wherever the shrimp is, and none over the sludge or at the gate', () => {
    const hung = changed.cover ?? [];
    const near = Math.min(
      ...hung.map((one) => Math.hypot(one.x - pond.spawn.x, one.y - pond.spawn.y)),
    );
    expect(near).toBeLessThan(5 * bl);
    const farm = pond.farmPond;
    expect(farm).toBeDefined();
    if (!farm) return;
    for (const one of hung) {
      expect(Math.hypot(one.x - farm.sludge.x, one.y - farm.sludge.y)).toBeGreaterThan(
        farm.sludge.r,
      );
      expect(Math.hypot(one.x - farm.gate.x, one.y - farm.gate.y)).toBeGreaterThan(6 * bl);
    }
    // They hang where they hung before.
    expect(changedPond(pond, ['sheets']).cover).toEqual(hung);
  });

  it('with more air has twice the wheels, inside the pond, and faster water', () => {
    const wheels = changed.farmPond?.wheels ?? [];
    expect(wheels).toHaveLength(2 * (pond.farmPond?.wheels.length ?? 0));
    for (const wheel of wheels) expect(inside(changed, wheel.x, wheel.y)).toBe(true);
    const speed = (area: AreaDef) =>
      Math.max(...(area.currents ?? []).map((one) => Math.hypot(one.vx, one.vy)));
    expect(speed(changed)).toBeGreaterThan(speed(pond));
  });
});

describe('the ways between places (T163)', () => {
  const places = Object.keys(AREAS) as PlayableArea[];
  // Every way the free life has: the story's, and those of the coast beyond it (T221).
  const ways = places.flatMap((id) =>
    (areaFor(id, undefined, { free: true }).exits ?? []).map((exit) => ({ from: id, ...exit })),
  );

  it('lead both ways: each one out has one back', () => {
    for (const way of ways) {
      const other = ways.find((one) => one.from === way.to && one.to === way.from);
      expect(other, `${way.to} has no way to ${way.from}`).toBeDefined();
      expect(other?.back === true, `${way.from} and ${way.to}`).toBe(way.back !== true);
    }
    const out = ways.filter((way) => !way.back);
    const named = (some: typeof out) => some.map((way) => `${way.from} ${way.to}`);
    expect(named(out.filter((way) => !way.coast))).toEqual([
      'mangrove lagoon',
      'lagoon channel',
      'channel shadow',
      'shadow openSea',
    ]);
    expect(named(out.filter((way) => way.coast))).toEqual([
      'mangrove tidePools',
      'tidePools cove',
      'cove reef',
      'reef boulders',
      'boulders blueEdge',
      'blueEdge openSea',
    ]);
  });

  it('leave the story as it was: no place of it has a way to the coast (T221)', () => {
    for (const id of places) {
      if (COAST_AREAS.has(id)) continue;
      expect(areaFor(id), id).toBe(AREAS[id]);
      const toCoast = (areaFor(id).exits ?? []).filter((exit) => exit.coast);
      expect(toCoast, id).toEqual([]);
    }
  });

  it("are marked as the coast's wherever they touch it, so that the story keeps them shut (T221)", () => {
    for (const way of ways) {
      const touches = COAST_AREAS.has(way.from) || COAST_AREAS.has(way.to as PlayableArea);
      expect(way.coast === true, `${way.from} to ${way.to}`).toBe(touches);
    }
  });

  it.each(ways)(
    'coming from $from into $to, all are in the clear and out of the way out',
    (way) => {
      const area = areaFor(way.to as PlayableArea, way.from);
      const bl = area.bodyLengthPx ?? 110;
      const places = [{ id: 'player', ...area.spawn }, ...(area.shrimp ?? [])];
      for (const { id, x, y } of places) {
        expect(blocked(area, x, y, 0.26 * bl), id).toBe(false);
        expect(inside(area, x, y), id).toBe(true);
      }
      const { x, y } = area.spawn;
      // By the way it came, not at the far end of the place.
      const came = area.exits?.find((exit) => exit.to === way.from)?.zone;
      if (came && way.coast) {
        const dx = Math.max(came.x - x, 0, x - (came.x + came.w));
        const dy = Math.max(came.y - y, 0, y - (came.y + came.h));
        expect(Math.hypot(dx, dy) / bl, 'from the way it came').toBeLessThan(7);
      }
      for (const exit of area.exits ?? []) {
        const { zone } = exit;
        const within = x >= zone.x && x <= zone.x + zone.w && y >= zone.y && y <= zone.y + zone.h;
        expect(within, `${way.to} to ${exit.to}`).toBe(false);
      }
    },
  );

  it('bring the shoal, and turn the tide, on the way back up the channel', () => {
    const back = areaFor('channel', 'shadow');
    expect(back.spawn.x).toBeLessThan(500);
    expect(Math.cos(back.spawn.heading ?? 0)).toBe(1);
    for (const one of back.shrimp ?? []) {
      expect(Math.hypot(one.x - back.spawn.x, one.y - back.spawn.y), one.id).toBeLessThan(8 * 140);
    }
    expect(currentAt(back.currents ?? [], 7000, 1300).vx).toBeGreaterThan(0);
    expect(back.journey?.[0]).toEqual(channel.journey?.[channel.journey.length - 1]);
    expect(areaFor('channel', 'lagoon')).toBe(channel);
  });
});

describe('the mirror', () => {
  it.each(Object.entries(areas))('turned twice gives %s back', (_name, area) => {
    const twice = mirrorArea(mirrorArea(area));
    const points = (each: AreaDef) => [
      each.spawn,
      ...each.obstacles,
      ...(each.cover ?? []),
      ...(each.food ?? []),
      ...(each.landmarks ?? []),
      ...(each.creatures ?? []),
      ...(each.shrimp ?? []),
      ...(each.shedShells ?? []),
      ...(each.tufts ?? []),
    ];
    const before = points(area);
    const after = points(twice);
    expect(after.length).toBe(before.length);
    before.forEach((point, index) => {
      expect(after[index]?.x).toBeCloseTo(point.x);
      expect(after[index]?.y).toBeCloseTo(point.y);
    });
    expect(twice.walls).toEqual(area.walls);
    (area.tufts ?? []).forEach((tuft, index) => {
      expect(twice.tufts?.[index]?.turn).toBeCloseTo(tuft.turn);
    });
    (area.zones ?? []).forEach((zone, index) => {
      expect(twice.zones?.[index]?.zone.x).toBeCloseTo(zone.zone.x);
    });
  });

  it('puts the left side on the right', () => {
    const turned = mirrorArea(mangrove);
    expect(turned.spawn.x).toBeCloseTo(mangrove.size.w - mangrove.spawn.x);
    expect(turned.spawn.y).toBe(mangrove.spawn.y);
    const sides = (each: AreaDef) => (each.walls ?? []).map((wall) => wall.side);
    expect(sides(turned)).toEqual(
      sides(mangrove).map((side) => (side === 'left' ? 'right' : side === 'right' ? 'left' : side)),
    );
    const exit = (mangrove.exits ?? [])[0];
    const turnedExit = (turned.exits ?? [])[0];
    if (exit && turnedExit) {
      expect(turnedExit.zone.x + turnedExit.zone.w).toBeCloseTo(mangrove.size.w - exit.zone.x);
    }
  });
});

describe('the mangrove', () => {
  /** How near a wall or a root the shrimp's middle comes. */
  const SHRIMP = MOTION.radius * MOTION.bodyLengthPx;
  const bank = (mangrove.walls ?? []).find((wall) => wall.image === 'mangrove.bank');

  it('keeps the fiddler crabs on the bank, out of the water', () => {
    expect(bank).toBeDefined();
    for (const creature of mangrove.creatures ?? []) {
      if (creature.kind !== 'fiddlerCrab') continue;
      expect(creature.y, creature.id).toBeLessThan((bank as WallDef).depth - 60);
    }
  });

  it('has a crab whose mud balls can be seen from the water (T295)', () => {
    // As near the bank as a shrimp gets.
    const water = (bank as WallDef).depth + SHRIMP;
    const crabs = (mangrove.creatures ?? []).filter((one) => one.kind === 'fiddlerCrab');
    const seen = crabs.filter(
      (crab) => water - burrowOf(crab, 110).y < CREATURES.pellets.seen * 110 - 40,
    );
    expect(seen.length).toBe(crabs.length);
  });

  it('has its barnacles on root feet that show them (T296)', () => {
    const feet = mangrove.obstacles.filter((one) => one.image === 'mangrove.root.barnacled');
    const crowds = (mangrove.creatures ?? []).filter((one) => one.kind === 'barnacles');
    expect(crowds.length).toBeGreaterThan(0);
    expect(crowds.map(({ x, y }) => [x, y]).sort()).toEqual(feet.map(({ x, y }) => [x, y]).sort());
  });

  it('has a field of breathing roots to weave through, with no pocket to be shut in (T297)', () => {
    const pegs = mangrove.obstacles.filter((one) => one.image === 'thing.breathingRoot');
    expect(pegs.length).toBeGreaterThan(20);
    // Between two tufts the shrimp does not fit at all, or passes with ease.
    pegs.forEach((one, index) => {
      for (const other of pegs.slice(index + 1)) {
        if (one.shape !== 'circle' || other.shape !== 'circle') continue;
        const gap = Math.hypot(one.x - other.x, one.y - other.y) - one.r - other.r;
        if (gap > 2 * SHRIMP) expect(gap, `${one.x}, ${one.y}`).toBeGreaterThan(0.75 * 110);
      }
    });
    const [xs, ys] = [pegs.map((one) => one.x), pegs.map((one) => one.y)];
    const box = {
      left: Math.min(...xs) - 100,
      right: Math.max(...xs) + 100,
      top: Math.min(...ys) - 100,
      bottom: Math.max(...ys) + 100,
    };
    // Spread out from the rim, as a shrimp moves, and see that all the open mud is reached.
    const step = 10;
    const [wide, high] = [(box.right - box.left) / step, (box.bottom - box.top) / step];
    const open = new Set<string>();
    for (let c = 0; c <= wide; c++) {
      for (let r = 0; r <= high; r++) {
        if (!blocked(mangrove, box.left + c * step, box.top + r * step, SHRIMP))
          open.add(`${c},${r}`);
      }
    }
    const next = [...open].filter((key) => {
      const [c, r] = key.split(',').map(Number) as [number, number];
      return c === 0 || r === 0 || c + 1 > wide || r + 1 > high;
    });
    for (const key of next) open.delete(key);
    for (let key = next.pop(); key !== undefined; key = next.pop()) {
      const [c, r] = key.split(',').map(Number) as [number, number];
      for (const beside of [`${c + 1},${r}`, `${c - 1},${r}`, `${c},${r + 1}`, `${c},${r - 1}`]) {
        if (open.delete(beside)) next.push(beside);
      }
    }
    expect([...open]).toEqual([]);
  });

  it('leaves the creek mouth open', () => {
    const exit = (mangrove.exits ?? [])[0];
    expect(exit).toBeDefined();
    if (!exit) return;
    // A way at least six body lengths wide between the two clumps.
    const x = exit.zone.x + exit.zone.w + 200;
    let open = 0;
    for (let y = exit.zone.y; y <= exit.zone.y + exit.zone.h; y += 10) {
      if (!blocked(mangrove, x, y, 30)) open += 10;
    }
    expect(open).toBeGreaterThan(6 * 110);
  });

  it('has cover within five body lengths of every point of the clearing', () => {
    const clearing = (mangrove.zones ?? []).find((zone) => zone.id === 'D');
    expect(clearing).toBeDefined();
    if (!clearing) return;
    const { x, y, w, h } = clearing.zone;
    for (let px = x; px <= x + w; px += 100) {
      for (let py = y; py <= y + h; py += 100) {
        const nearest = Math.min(
          ...(mangrove.cover ?? []).map((cover) =>
            Math.max(0, Math.hypot(px - cover.x, py - cover.y) - cover.r),
          ),
        );
        expect(nearest, `${px}, ${py}`).toBeLessThanOrEqual(5 * 110);
      }
    }
  });
});

/** Open length along a line across the area, in steps of 10 px. */
function openAlong(area: AreaDef, points: { x: number; y: number }[], clear: number): number {
  return points.filter((point) => !blocked(area, point.x, point.y, clear)).length * 10;
}

function zoneOf(area: AreaDef, id: string): Zone {
  const zone = (area.zones ?? []).find((each) => each.id === id);
  expect(zone, `zone ${id}`).toBeDefined();
  return (zone as { zone: Zone }).zone;
}

function inZone(zone: Zone, x: number, y: number): boolean {
  return x >= zone.x && y >= zone.y && x <= zone.x + zone.w && y <= zone.y + zone.h;
}

describe('the lagoon', () => {
  const bl = lagoon.bodyLengthPx ?? 110;
  const column = (x: number, from: number, to: number) =>
    Array.from({ length: Math.floor((to - from) / 10) + 1 }, (_, index) => ({
      x,
      y: from + index * 10,
    }));

  it('puts each creature and companion in the zone doc 11 gives it', () => {
    const where: Record<string, string> = {
      turtle: 'C',
      pistolAndGoby: 'D',
      huntingFish: 'G',
      brise: 'E',
      ecume: 'E',
      nacre: 'A',
      seaStar: 'H',
      'burrow.pistol': 'D',
      'shell.1': 'I',
      'shell.2': 'I',
      'shell.3': 'I',
    };
    const things = [
      ...(lagoon.creatures ?? []),
      ...(lagoon.shrimp ?? []),
      ...(lagoon.landmarks ?? []),
      ...(lagoon.shedShells ?? []),
    ];
    for (const [id, zoneId] of Object.entries(where)) {
      const thing = things.find((each) => each.id === id);
      expect(thing, id).toBeDefined();
      if (!thing) continue;
      expect(inZone(zoneOf(lagoon, zoneId), thing.x, thing.y), `${id} in ${zoneId}`).toBe(true);
    }
  });

  it('sends the turtle round the meadow from clump to clump, about 40 BL round (T106)', () => {
    const turtle = (lagoon.creatures ?? []).find((each) => each.kind === 'turtle');
    const route = (turtle?.route ?? []).map((id) =>
      (lagoon.cover ?? []).find((cover) => cover.id === id),
    );
    expect(route.length).toBeGreaterThan(3);
    const meadow = zoneOf(lagoon, 'C');
    let round = 0;
    route.forEach((cover, index) => {
      expect(cover?.kind).toBe('seagrass');
      if (!cover) return;
      expect(inZone(meadow, cover.x, cover.y), cover.id).toBe(true);
      const next = route[(index + 1) % route.length];
      if (next) round += Math.hypot(next.x - cover.x, next.y - cover.y) / bl;
    });
    expect(round).toBeGreaterThan(35);
    expect(round).toBeLessThan(50);
  });

  it('leaves the way in from the mangrove open', () => {
    const open = openAlong(lagoon, column(lagoon.size.w - 300, 1800, 3500), bl * 0.25);
    expect(open).toBeGreaterThan(6 * bl);
  });

  it('leaves the pass to the channel open', () => {
    const exit = (lagoon.exits ?? []).find((each) => each.to === 'channel');
    expect(exit).toBeDefined();
    if (!exit) return;
    const x = exit.zone.x + exit.zone.w + 200;
    const open = openAlong(lagoon, column(x, exit.zone.y, exit.zone.y + exit.zone.h), bl * 0.25);
    expect(open).toBeGreaterThan(6 * bl);
  });

  it('has seagrass within five body lengths of every point of the meadow', () => {
    const { x, y, w, h } = zoneOf(lagoon, 'C');
    const grass = (lagoon.cover ?? []).filter((cover) => cover.kind === 'seagrass');
    expect(grass.length).toBeGreaterThan(0);
    for (let px = x; px <= x + w; px += 100) {
      for (let py = y; py <= y + h; py += 100) {
        const nearest = Math.min(
          ...grass.map((cover) => Math.max(0, Math.hypot(px - cover.x, py - cover.y) - cover.r)),
        );
        expect(nearest, `${px}, ${py}`).toBeLessThanOrEqual(5 * bl);
      }
    }
  });
});

describe('litter (D43)', () => {
  const count = (area: AreaDef): number =>
    (area.landmarks ?? []).filter((thing) => thing.image.startsWith('waste.')).length;

  it('grows toward the farm: rare in the mangrove, more in the lagoon, most in the channel', () => {
    expect(count(mangrove)).toBeGreaterThan(0);
    expect(count(mangrove)).toBeLessThanOrEqual(3);
    expect(count(lagoon)).toBeGreaterThan(count(mangrove));
    expect(count(channel)).toBeGreaterThan(count(lagoon));
  });

  it('lies about half within 10 BL of the pond gate in the channel (doc 11)', () => {
    const gate = channel.pond?.gate;
    const bl = channel.bodyLengthPx ?? 110;
    const pieces = (channel.landmarks ?? []).filter((thing) => thing.image.startsWith('waste.'));
    const near = pieces.filter(
      (piece) => gate && Math.hypot(piece.x - gate.x, piece.y - gate.y) <= 10 * bl,
    );
    expect(pieces.length).toBeGreaterThanOrEqual(18);
    expect(near.length).toBeGreaterThanOrEqual(pieces.length * 0.4);
  });

  it('has sacks and pipes only near a farm', () => {
    for (const area of Object.values(areas)) {
      const bl = area.bodyLengthPx ?? 110;
      for (const piece of area.landmarks ?? []) {
        if (piece.image !== 'waste.sack' && piece.image !== 'waste.pipe') continue;
        const gate = area.pond?.gate;
        expect(gate, `${area.id}: ${piece.id}`).toBeDefined();
        if (!gate) continue;
        const away = Math.hypot(piece.x - gate.x, piece.y - gate.y) / bl;
        expect(away, `${area.id}: ${piece.id}`).toBeLessThanOrEqual(15);
      }
    }
  });

  it('is never in the first view of an area', () => {
    for (const area of Object.values(areas)) {
      const bl = area.bodyLengthPx ?? 110;
      for (const piece of area.landmarks ?? []) {
        if (!piece.image.startsWith('waste.')) continue;
        // The view is about 12 by 7 body lengths; a piece reaches half its width beyond its middle.
        const reach = piece.width / 2;
        const seen =
          Math.abs(piece.x - area.spawn.x) < 6 * bl + reach &&
          Math.abs(piece.y - area.spawn.y) < 3.5 * bl + reach;
        expect(seen, `${area.id}: ${piece.id}`).toBe(false);
      }
    }
  });
});

describe('the pond seen from the channel (D39)', () => {
  describe.each([
    ['as written', channel],
    ['mirrored', mirrorArea(channel)],
  ])('%s', (_name, area) => {
    const pond = area.pond;
    const bl = area.bodyLengthPx ?? 110;
    if (!pond) throw new Error('The channel has no pond');
    const { gate, plume } = pond;

    it('has its gate in the pond bank along the top edge of the pool', () => {
      const bank = (area.walls ?? []).find((wall) => wall.image === 'pond.wall');
      expect(bank?.side).toBe('top');
      const from = bank?.from ?? 0;
      const to = bank?.to ?? 0;
      expect(to - from).toBe(2000);
      expect(gate.x - gate.width / 2).toBeGreaterThan(from);
      expect(gate.x + gate.width / 2).toBeLessThan(to);
      expect(gate.y).toBeGreaterThanOrEqual(bank?.depth ?? 0);
      const pool = area.zones?.find((zone) => zone.id === 'D')?.zone;
      expect(pool && gate.x > pool.x && gate.x < pool.x + pool.w).toBe(true);
    });

    it('is 3 BL across, and stands out as a block the shrimp cannot pass', () => {
      expect(gate.width / bl).toBeCloseTo(3, 1);
      const apron = (area.blocks ?? []).find(
        (block) =>
          block.shape === 'rect' &&
          block.x <= gate.x - gate.width / 2 + 1 &&
          block.x + block.w >= gate.x + gate.width / 2 - 1 &&
          block.y + block.h >= gate.y,
      );
      expect(apron).toBeDefined();
    });

    it('lets out a plume about 10 BL long, from the gate, bent downstream by the tide', () => {
      expect(Math.hypot(plume.from.x - gate.x, plume.from.y - gate.y)).toBeLessThan(
        plume.width / 2,
      );
      const length = Math.hypot(plume.to.x - plume.from.x, plume.to.y - plume.from.y) / bl;
      expect(length).toBeGreaterThan(8);
      expect(length).toBeLessThan(12);
      const tide = currentAt(area.currents ?? [], gate.x, gate.y + 400);
      expect(tide.vx).not.toBe(0);
      expect(Math.sign(plume.to.x - plume.from.x)).toBe(Math.sign(tide.vx));
      expect(plume.to.y).toBeGreaterThan(plume.from.y);
    });

    it('has no food in its water', () => {
      for (const food of area.food ?? []) {
        expect(inPlume(plume, food.x, food.y), food.id).toBe(false);
        const edge = Math.min(
          ...[0, 0.25, 0.5, 0.75, 1].map((t) =>
            Math.hypot(
              plume.from.x + (plume.to.x - plume.from.x) * t - food.x,
              plume.from.y + (plume.to.y - plume.from.y) * t - food.y,
            ),
          ),
        );
        expect(edge - plume.width / 2 - food.size / 2, food.id).toBeGreaterThan(0);
      }
    });

    it('has a crowd behind the mesh', () => {
      expect(pond.crowd).toBeGreaterThanOrEqual(6);
    });
  });
});

describe('the farm pond from inside (T155)', () => {
  const area = areas.pond;
  const farm = area?.farmPond;
  if (!area || !farm) throw new Error('The pond has no farm');

  it('is lined all round: a bank on every side', () => {
    expect((area.walls ?? []).map((wall) => wall.side).sort()).toEqual([
      'bottom',
      'left',
      'right',
      'top',
    ]);
    for (const wall of area.walls ?? []) expect(wall.image).toBe('farm.pond.bank');
  });

  it('has nothing to hide under, and no sand', () => {
    expect(area.cover ?? []).toEqual([]);
    expect(area.obstacles).toEqual([]);
    expect(area.sand).toBeUndefined();
  });

  it('grows film all over the liner but not on the sludge in the middle', () => {
    const film = area.food ?? [];
    expect(film.length).toBeGreaterThan(100);
    for (const food of film) {
      expect(food.kind).toBe('algaeFilm');
      expect(Math.hypot(food.x - farm.sludge.x, food.y - farm.sludge.y), food.id).toBeGreaterThan(
        farm.sludge.r,
      );
    }
    expect(Math.hypot(farm.sludge.x - area.size.w / 2, farm.sludge.y - area.size.h / 2)).toBe(0);
  });

  it('turns the water round one way, clockwise, and leaves the middle still', () => {
    const at = (x: number, y: number) => {
      let vx = 0;
      let vy = 0;
      for (const current of area.currents ?? []) {
        const { zone } = current;
        if (x < zone.x || x > zone.x + zone.w || y < zone.y || y > zone.y + zone.h) continue;
        vx += current.vx;
        vy += current.vy;
      }
      return { vx, vy };
    };
    const { w, h } = area.size;
    expect(at(w / 2, 1000).vx).toBeGreaterThan(0);
    expect(at(w - 1000, h / 2).vy).toBeGreaterThan(0);
    expect(at(w / 2, h - 1000).vx).toBeLessThan(0);
    expect(at(1000, h / 2).vy).toBeLessThan(0);
    expect(at(w / 2, h / 2)).toEqual({ vx: 0, vy: 0 });
  });

  it('has a paddle wheel on each side, in the water that runs', () => {
    expect(farm.wheels.length).toBe(4);
    for (const wheel of farm.wheels) {
      const edge = Math.min(wheel.x, wheel.y, area.size.w - wheel.x, area.size.h - wheel.y);
      expect(edge).toBeLessThan(area.size.w / 4);
    }
  });
});
