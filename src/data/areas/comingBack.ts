import type { AreaId } from '../../core/world/kinds';
import { BODY_LENGTH_PX } from '../tuning';
import type { AreaDef, ShrimpSpawnDef } from './types';

/** How far in from the way out the shrimp arrives, in BL. */
const IN_FROM_EDGE = 1.5;
/** Those waiting this close to the area's own way in come with the player, in BL. */
const WITH_PLAYER = 8;
/** Never placed closer to the area's edge than this, in BL. */
const CLEAR_OF_EDGE = 0.5;

/**
 * The same area for a shrimp that comes into it from its far side, back from
 * the place it leads on to (doc 02, "Free life"; T163). It arrives at that
 * way out, facing in. Those who wait at the usual way in arrive with it. A
 * journey with the tide goes the other way, and the tide with it: it has
 * turned. An area whose way in is its way out, as the mangrove's creek mouth
 * is, stays as it is, and so does any area entered the way the story comes.
 */
export function comingBack(area: AreaDef, from: AreaId): AreaDef {
  const way = area.exits?.find((one) => one.to === from && !one.back)?.zone;
  if (!way) return area;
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
