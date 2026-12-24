import type { AreaId } from '../core/world/kinds';
import { AREAS } from './areas/index';
import type { AreaDef } from './areas/types';
import { DISCOVERIES, type DiscoveryEntry } from './discoveries';

/**
 * The carnet's map of the coast (doc 12, "Pages"; doc 17, "The journal's
 * map"; T235): the places as they lie, the deep to the left and the land to
 * the right, the story's stretch above the rocky one. Its small pictures are
 * `map.<place>`.
 */
export const COAST_ROWS = [
  ['openSea', 'shadow', 'channel', 'lagoon', 'mangrove'],
  ['blueEdge', 'boulders', 'reef', 'cove', 'tidePools'],
] as const satisfies readonly (readonly AreaId[])[];

export type MapPlace = (typeof COAST_ROWS)[number][number];

/** The order Up and Down follow: out to sea by the story's places, and back to land by the rocky ones. */
export const MAP_PLACES: readonly MapPlace[] = [...[...COAST_ROWS[0]].reverse(), ...COAST_ROWS[1]];

/** Finds that are not a thing lying in the place's data: what is met or done there. */
const ALSO: Partial<Record<MapPlace, readonly string[]>> = {
  // She meets her kind everywhere. The first ones are here.
  mangrove: ['creature.shrimp'],
  openSea: ['thing.eggs'],
};

/** What the journal can find in a place, from the place's own data. */
function finds(area: AreaDef): Set<string> {
  const coast = area.coast ?? {};
  const some = (list: readonly unknown[] | undefined, id: string) =>
    list && list.length > 0 ? [id] : [];
  const placed = [
    ...area.obstacles,
    ...(area.landmarks ?? []),
    ...(area.cover ?? []),
    ...(area.zones ?? []),
    area.pond,
    area.blowhole,
  ];
  const crabs = area.creatures?.filter((one) => one.kind === 'fiddlerCrab');
  return new Set([
    ...(area.creatures ?? []).map((one) => `creature.${one.kind}`),
    ...some(crabs, 'thing.crabPellets'),
    ...[...(area.food ?? []), ...(area.drifting ?? [])].map((one) => `food.${one.kind}`),
    ...placed.flatMap((one) => (one?.discovery ? [one.discovery] : [])),
    ...some(area.shedShells, 'thing.shedShell'),
    ...some(area.anemones, 'creature.anemone'),
    ...(area.threats?.includes('bird') ? ['creature.bird'] : []),
    ...(area.threats?.includes('fish') ? ['creature.huntingFish'] : []),
    // Where night falls, the water glows in the wake of what moves.
    ...(area.dayCycle ? ['thing.glowingPlankton'] : []),
    ...some(coast.sandCrabs, 'creature.sandCrab'),
    ...some(coast.gardeners, 'creature.gardener'),
    ...some(coast.dens, 'creature.arm'),
    ...some(coast.cucumbers, 'creature.seaCucumber'),
    ...some(coast.bubbles, 'creature.parrotfish'),
    ...(coast.farCall ? ['thing.longSound'] : []),
  ]);
}

/** What can be found in a place, in the order of the Discoveries page. The place itself is not among them. */
export function findsIn(place: MapPlace): readonly DiscoveryEntry[] {
  const here = finds(AREAS[place]);
  for (const id of ALSO[place] ?? []) here.add(id);
  return DISCOVERIES.filter((one) => here.has(one.id));
}
