import type { Obstacle } from '../core/movement/collision';
import type { CoverDef, FoodDef, LandmarkDef, ObstacleDef } from './areas/types';

/**
 * What the places of the coast after the story are made of (doc 17), so that
 * a crack or a patch of film is the same size in each.
 */

export function boulder(
  x: number,
  y: number,
  r: number,
  which: 'a' | 'b',
  rotation = 0,
): ObstacleDef {
  return { shape: 'circle', x, y, r, image: `pools.boulder.${which}`, rotation };
}

export function rock(
  x: number,
  y: number,
  r: number,
  which: 'a' | 'b' | 'c',
  rotation = 0,
): ObstacleDef {
  return { shape: 'circle', x, y, r, image: `rock.${which}`, rotation };
}

export function crevice(id: string, x: number, y: number, rotation = 0): CoverDef {
  return { id, kind: 'crevice', x, y, r: 88, image: 'pools.crevice', width: 280, rotation };
}

export function ledge(id: string, x: number, y: number, rotation = 0): CoverDef {
  return { id, kind: 'overhang', x, y, r: 170, image: 'rock.overhang', width: 520, rotation };
}

export function film(id: string, x: number, y: number, size = 210, rotation = 0): FoodDef {
  return { id, kind: 'algaeFilm', x, y, size, rotation };
}

export function goldenFilm(id: string, x: number, y: number, size = 230, rotation = 0): FoodDef {
  return { id, kind: 'sandFilm', x, y, size, rotation };
}

export function lettuce(id: string, x: number, y: number, size = 230, rotation = 0): FoodDef {
  return { id, kind: 'seaLettuce', x, y, size, rotation };
}

/** Whether a point is at least this far from every one of these. */
export function clearOf(
  x: number,
  y: number,
  things: readonly { x: number; y: number }[],
  by: number,
): boolean {
  return things.every((one) => Math.hypot(one.x - x, one.y - y) >= by);
}

/** Whether a point is at least this far from the edge of every one of these rocks. */
export function clearOfRocks(
  x: number,
  y: number,
  rocks: readonly ObstacleDef[],
  by: number,
): boolean {
  return rocks.every((one) => one.shape !== 'circle' || clearOf(x, y, [one], one.r + by));
}

/** Turned one way and another, each its own: radians, half of one at most. */
export const turned = (index: number): number => ((index * 37) % 21) * 0.05 - 0.5;

export function turf(id: string, x: number, y: number, size = 230, rotation = 0): FoodDef {
  return { id, kind: 'turf', x, y, size, rotation };
}

/** A sea fan bent over by the swell. It sways and parts as seagrass does, from its foot. */
export function seaFan(
  id: string,
  x: number,
  y: number,
  which: 'a' | 'b',
  rotation = 0,
  r = 200,
): CoverDef {
  return { id, kind: 'seagrass', x, y, r, image: `reef.seaFan.${which}`, rotation };
}

/** An urchin whose long spines are a roof (T226). */
export function longSpines(id: string, x: number, y: number, rotation = 0, r = 195): CoverDef {
  return {
    id,
    kind: 'overhang',
    x,
    y,
    r,
    image: 'reef.longSpines',
    rotation,
    discovery: 'creature.longSpines',
  };
}

/** A spiny lobster's hole and what of it shows, and the slab it is under. The rest is `coast.lobsters`. */
export function lobsterHole(
  id: string,
  { x, y, heading }: { x: number; y: number; heading: number },
  width: number,
): { landmark: LandmarkDef; block: Obstacle } {
  // The slab is the left part of the picture, which faces right.
  const back = width * 0.16;
  return {
    landmark: {
      id,
      image: 'reef.lobster',
      x,
      y,
      width,
      rotation: heading,
      layer: 'ground',
      discovery: 'creature.lobster',
    },
    block: {
      shape: 'circle',
      x: Math.round(x - Math.cos(heading) * back),
      y: Math.round(y - Math.sin(heading) * back),
      r: Math.round(width * 0.25),
    },
  };
}
