import { COAST_IDS, type AreaId } from '../../core/world/kinds';
import { BODY_LENGTH_PX } from '../tuning';
import type { AreaDef, ShrimpSpawnDef, Zone } from './types';

/** How far in from the way out the shrimp arrives, in BL. */
const IN_FROM_EDGE = 1.5;
/** Those waiting this close to the area's own way in come with the player, in BL. */
const WITH_PLAYER = 8;
/** Coming in from the coast, they keep closer together than where they waited: this share of it. */
const COME_ALONG = 0.7;
/** Never placed closer to the area's edge than this, in BL. */
const CLEAR_OF_EDGE = 0.5;

/**
 * Where a shrimp stands that has just come in by a way out: a little way in
 * from it, half way along, facing in.
 */
function justInside(area: AreaDef, way: Zone): AreaDef['spawn'] {
  const bl = area.bodyLengthPx ?? BODY_LENGTH_PX;
  const { w, h } = area.size;
  const middle = { x: way.x + way.w / 2, y: way.y + way.h / 2 };
  const inFrom = IN_FROM_EDGE * bl;
  if (way.x <= 0) return { x: way.x + way.w + inFrom, y: middle.y, heading: 0 };
  if (way.x + way.w >= w) return { x: way.x - inFrom, y: middle.y, heading: Math.PI };
  if (way.y <= 0) return { x: middle.x, y: way.y + way.h + inFrom, heading: Math.PI / 2 };
  if (way.y + way.h >= h) return { x: middle.x, y: way.y - inFrom, heading: -Math.PI / 2 };
  return area.spawn;
}

/**
 * The same area for a shrimp that comes into it from a place of the coast
 * beyond the story (T221): it arrives at the way that leads there, facing in,
 * and those who wait at the usual way in come with it. Nothing else changes:
 * the shoal's journey and its tide are the story's.
 */
function comingFromCoast(area: AreaDef, way: Zone): AreaDef {
  const bl = area.bodyLengthPx ?? BODY_LENGTH_PX;
  const spawn = justInside(area, way);
  if (Math.hypot(spawn.x - area.spawn.x, spawn.y - area.spawn.y) < bl) return area;
  const turn = (spawn.heading ?? 0) - (area.spawn.heading ?? 0);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return {
    ...area,
    spawn,
    shrimp: area.shrimp?.map((one) => {
      const dx = one.x - area.spawn.x;
      const dy = one.y - area.spawn.y;
      if (Math.hypot(dx, dy) > WITH_PLAYER * bl) return one;
      // Where it stood beside the player, turned with the way they face, and close.
      const near = COME_ALONG;
      return {
        ...one,
        x: spawn.x + (dx * cos - dy * sin) * near,
        y: spawn.y + (dx * sin + dy * cos) * near,
        heading: one.heading === undefined ? undefined : one.heading + turn,
      };
    }),
  };
}

/**
 * The same area for a shrimp that comes into it from its far side, back from
 * the place it leads on to (doc 02, "Free life"; T163). It arrives at that
 * way out, facing in. Those who wait at the usual way in arrive with it. A
 * journey with the tide goes the other way, and the tide with it: it has
 * turned. An area whose way in is its way out, as the mangrove's creek mouth
 * is, stays as it is, and so does any area entered the way the story comes.
 */
export function comingBack(area: AreaDef, from: AreaId): AreaDef {
  // A story's place has no way in from the coast but the one that leads there (T233).
  const usual = COAST_IDS.some((id) => id === area.id);
  const exit = area.exits?.find(
    (one) => one.to === from && (!one.back || (one.coast === true && !usual)),
  );
  if (!exit) return area;
  const way = exit.zone;
  if (exit.coast) return comingFromCoast(area, way);
  const bl = area.bodyLengthPx ?? BODY_LENGTH_PX;
  const left = way.x <= 0;
  const spawnedLeft = area.spawn.x < area.size.w / 2;
  if (left === spawnedLeft) return area;

  const spawn = {
    x: left ? way.x + way.w + IN_FROM_EDGE * bl : way.x - IN_FROM_EDGE * bl,
    y: way.y + way.h / 2,
    heading: left ? 0 : Math.PI,
  };
  const edge = CLEAR_OF_EDGE * bl;
  const moved = (one: ShrimpSpawnDef): ShrimpSpawnDef => {
    // As far ahead of the player or behind as at the usual way in, the other way round.
    const along = area.spawn.x - one.x;
    const aside = one.y - area.spawn.y;
    if (Math.hypot(along, aside) > WITH_PLAYER * bl) return one;
    return {
      ...one,
      x: Math.max(edge, Math.min(area.size.w - edge, spawn.x + along)),
      y: spawn.y + aside,
      heading: one.heading === undefined ? undefined : Math.PI - one.heading,
    };
  };

  const back: AreaDef = { ...area, spawn, shrimp: area.shrimp?.map(moved) };
  if (!area.journey) return back;
  return {
    ...back,
    journey: [...area.journey].reverse(),
    currents: area.currents?.map((one) => ({ ...one, vx: -one.vx, vy: -one.vy })),
    // Strangers pass on their way to the sea, not from it. After the net the shoal
    // goes on with the player, rather than gather again at the far end.
    travellers: false,
    regroup: undefined,
  };
}
