import type { PondChange } from '../../core/farm/changes';
import type { AreaId, LifeStage } from '../../core/world/kinds';
import { changedPond } from '../changedPond';
import { WORLD } from '../tuning';
import { blueEdge } from './blueEdge';
import { boulders } from './boulders';
import { channel } from './channel';
import { comingBack } from './comingBack';
import { cove } from './cove';
import { lagoon } from './lagoon';
import { mangrove } from './mangrove';
import { mirrorArea } from './mirror';
import { opened } from './openings';
import { openSea } from './openSea';
import { pond } from './pond';
import { shadow } from './shadow';
import { reef } from './reef';
import { tidePools } from './tidePools';
import type { AreaDef } from './types';

/** Every area that can be played. More join as their data is written (doc 11). */
export const AREAS = {
  mangrove,
  lagoon,
  channel,
  shadow,
  openSea,
  pond,
  tidePools,
  cove,
  reef,
  boulders,
  blueEdge,
} as const;

export type PlayableArea = keyof typeof AREAS;

/** The stage the shrimp lives each area at (doc 11, "Scale"). */
export const STAGE_IN: Record<PlayableArea, LifeStage> = {
  mangrove: 'juvenile',
  lagoon: 'subAdult',
  channel: 'subAdult',
  shadow: 'subAdult',
  openSea: 'adult',
  // The other life's pond, at the lagoon's scale (doc 18, level 4).
  pond: 'subAdult',
  // The coast is met by a shrimp that has left the mangrove.
  tidePools: 'subAdult',
  cove: 'subAdult',
  reef: 'subAdult',
  boulders: 'subAdult',
  blueEdge: 'subAdult',
};

/**
 * The areas the story leads into. An area joins when its chapter's story is
 * built; until then it opens in explore mode only (T111).
 */
export const STORY_AREAS: ReadonlySet<PlayableArea> = new Set<PlayableArea>([
  'mangrove',
  'lagoon',
  'channel',
  'shadow',
  'openSea',
]);

/**
 * The places of the coast beyond the story (doc 17; D52). No story leads to
 * them. In the free life the story's places have openings to them
 * (`openings.ts`), and they lead to one another.
 */
export const COAST_AREAS: ReadonlySet<PlayableArea> = new Set<PlayableArea>([
  'tidePools',
  'cove',
  'reef',
  'boulders',
  'blueEdge',
]);

/** The area the story starts in, until the Drift is built (step 8). */
export const FIRST_AREA: PlayableArea = 'mangrove';

/** Whether an area is the other life's: its pond, which no story leads to (doc 18, level 4). */
export function farmPlace(id: PlayableArea): id is 'pond' {
  return id === 'pond';
}

/** The place of one life an area is, or null for the other life's pond. */
export function storyArea(id: PlayableArea): AreaId | null {
  return farmPlace(id) ? null : id;
}

export function isPlayableArea(id: string): id is PlayableArea {
  return Object.hasOwn(AREAS, id);
}

/**
 * How many molts the shrimp each area is drawn for has had: its body is
 * drawn at that size on arriving in the story (doc 11, "Scale"; T163).
 */
export const DRAWN_FOR: Record<PlayableArea, number> = {
  mangrove: 0,
  lagoon: 1,
  channel: 2,
  shadow: 2,
  // The last molt comes here, at the shelf's edge.
  openSea: 2,
  pond: 0,
  tidePools: 1,
  cove: 1,
  reef: 1,
  boulders: 1,
  blueEdge: 1,
};

/**
 * An area as it is played: turned round if the coast is (`WORLD.mirror`).
 * `from` is the place the shrimp comes from: back from beyond it, in the
 * free life, it arrives on the far side (T163). `free`: in the free life the
 * place has its openings to the coast too (T221). `changes` are those made in
 * the farm's pond so far, in "Another pond" (D51).
 */
export function areaFor(
  id: PlayableArea,
  from?: PlayableArea,
  {
    free = from !== undefined,
    changes = [],
  }: { free?: boolean; changes?: readonly PondChange[] } = {},
): AreaDef {
  const place = from === undefined ? null : storyArea(from);
  const own: AreaDef = farmPlace(id) ? changedPond(AREAS[id], changes) : AREAS[id];
  const played = free ? opened(own) : own;
  const area = place ? comingBack(played, place) : played;
  return WORLD.mirror ? mirrorArea(area) : area;
}

/**
 * A point given as the data file writes it, such as `?explore=…&at=x,y`,
 * where it is as played. The atelier's `?view=x,y` reads points the same way.
 */
export function pointFor(id: PlayableArea, x: number, y: number): { x: number; y: number } {
  return WORLD.mirror ? { x: AREAS[id].size.w - x, y } : { x, y };
}
