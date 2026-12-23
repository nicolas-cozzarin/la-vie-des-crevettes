import type { AreaId } from '../../core/world/kinds';
import type { AreaDef, CurrentDef, ExitDef, GroundPatchDef, ObstacleDef, WallDef } from './types';

/** How wide the way out itself is, inside the edge, in design pixels. */
const DEEP = 90;

/**
 * A way worn through one of a place's edges, to the coast beyond the story
 * (doc 17; T221). It is there in the free life only, so the story and its
 * place's own data stay as they are.
 */
interface OpeningDef {
  to: AreaId;
  side: WallDef['side'];
  /** Where the opening starts and ends along the edge. */
  from: number;
  until: number;
  /** The way back, from a place whose own way on leads here. */
  back?: boolean;
  /** Open water, with no strip to open. */
  water?: boolean;
  /** What closes the strip's two ends, so that neither shows its square cut. */
  ends: readonly ObstacleDef[];
  /** What shows that water comes and goes there. */
  groundPatches?: readonly GroundPatchDef[];
  currents?: readonly CurrentDef[];
}

const OPENINGS: Partial<Record<AreaDef['id'], readonly OpeningDef[]>> = {
  // South of the clearing, where nothing grows against the wall of roots:
  // a creek that runs on down the coast, over paler, sandier mud.
  mangrove: [
    {
      to: 'tidePools',
      side: 'bottom',
      from: 3420,
      until: 4180,
      ends: [
        { shape: 'circle', x: 3400, y: 3880, r: 165, image: 'mangrove.clump', rotation: 0.3 },
        { shape: 'circle', x: 4200, y: 3880, r: 165, image: 'mangrove.clump', rotation: -0.4 },
      ],
      groundPatches: [
        { image: 'mangrove.sandmud', zone: { x: 3150, y: 3300, w: 1300, h: 1100 }, feather: 380 },
      ],
      currents: [{ zone: { x: 3500, y: 3480, w: 600, h: 520 }, vx: 0, vy: 34 }],
    },
  ],
  // Down the coast through the deep water, to the edge of the shelf again (T233).
  openSea: [
    { to: 'blueEdge', side: 'bottom', from: 1500, until: 4500, back: true, water: true, ends: [] },
  ],
};

/** The place as the free life has it, with its openings to the coast. A place with none is itself. */
export function opened(area: AreaDef): AreaDef {
  const openings = OPENINGS[area.id];
  if (!openings) return area;
  const walls = [...(area.walls ?? [])];
  const obstacles = [...area.obstacles];
  const exits: ExitDef[] = [...(area.exits ?? [])];
  const groundPatches = [...(area.groundPatches ?? [])];
  const currents = [...(area.currents ?? [])];
  for (const opening of openings) {
    const { side, from, until: to } = opening;
    if (!opening.water) {
      const at = walls.findIndex(
        (wall) => wall.side === side && wall.from <= from && wall.to >= to,
      );
      const wall = walls[at];
      if (!wall) throw new Error(`${area.id} has no edge strip to open on its ${side}`);
      walls.splice(at, 1, { ...wall, to: from }, { ...wall, from: to });
    }
    obstacles.push(...opening.ends);
    groundPatches.push(...(opening.groundPatches ?? []));
    currents.push(...(opening.currents ?? []));
    const { w, h } = area.size;
    const upright = side === 'left' || side === 'right';
    exits.push({
      to: opening.to,
      coast: true,
      ...(opening.back ? { back: true } : {}),
      zone: upright
        ? { x: side === 'left' ? 0 : w - DEEP, y: from, w: DEEP, h: to - from }
        : { x: from, y: side === 'top' ? 0 : h - DEEP, w: to - from, h: DEEP },
    });
  }
  return { ...area, walls, obstacles, exits, groundPatches, currents };
}
