/**
 * Every entry of the journal's Discoveries page, by group, in the order
 * shown (doc 12, "Pages"; doc 13, "Names"). The name is `name.<id>`. The
 * picture is a painter's name, drawn small in the grid and large on the
 * right page; null draws a pencil spiral until the entry has its own. Under
 * the name, once found, some have a note: one fact, with its source.
 */
export type DiscoveryGroup = 'foods' | 'places' | 'creatures' | 'things';

export interface DiscoveryEntry {
  id: string;
  group: DiscoveryGroup;
  image: string | null;
  /** The sources of its note, `note.<id>` (doc 13, "Notes"; T165). Without them it has no note. */
  note?: readonly string[];
  /** Of the coast beyond the story: listed in the free life only, or once one is found (T221). */
  coast?: true;
}

/** The places of the other life: the only discoveries it keeps (doc 12; T158). */
export const OTHER_LIFE_PLACES: readonly string[] = [
  'place.tank',
  'place.bag',
  'place.pond',
  'place.gate',
];

export const DISCOVERY_GROUPS: readonly DiscoveryGroup[] = [
  'foods',
  'places',
  'creatures',
  'things',
];

export const DISCOVERIES: readonly DiscoveryEntry[] = [
  { id: 'food.microalgae', group: 'foods', image: 'food.microalgae.b' },
  { id: 'food.algaeFilm', group: 'foods', image: 'food.algaeFilm' },
  { id: 'food.mangroveLeaf', group: 'foods', image: 'food.mangroveLeaf' },
  { id: 'food.sandFilm', group: 'foods', image: 'food.sandFilm' },
  { id: 'food.seagrassFuzz', group: 'foods', image: 'food.seagrassFuzz' },
  { id: 'food.seaweed', group: 'foods', image: 'food.seaweed' },
  { id: 'food.seaLettuce', group: 'foods', image: 'food.seaLettuce', coast: true },
  { id: 'food.turf', group: 'foods', image: 'food.turf', coast: true },
  { id: 'place.drift', group: 'places', image: 'drift.shaft', note: ['NOAAPLANKTON'] },
  { id: 'place.mangrove', group: 'places', image: 'mangrove.tangle.a', note: ['NOAAMANGROVE'] },
  { id: 'place.hollow', group: 'places', image: 'mangrove.hollow' },
  { id: 'place.lagoon', group: 'places', image: 'lagoon.seagrass.a' },
  { id: 'place.seagrass', group: 'places', image: 'lagoon.seagrass.b', note: ['NOAASEAGRASS'] },
  { id: 'place.channel', group: 'places', image: 'channel.boulder.a' },
  { id: 'place.wall', group: 'places', image: 'pond.outlet' },
  { id: 'place.shadow', group: 'places', image: 'shadow.hull' },
  { id: 'place.openSea', group: 'places', image: null },
  { id: 'place.deep', group: 'places', image: null },
  {
    id: 'place.tidePools',
    group: 'places',
    image: 'pools.boulder.b',
    note: ['NOAATIDEPOOL'],
    coast: true,
  },
  { id: 'place.cove', group: 'places', image: 'lagoon.shore', coast: true },
  { id: 'place.reef', group: 'places', image: 'reef.coral.b', coast: true },
  { id: 'place.boulders', group: 'places', image: 'boulders.giant.a', coast: true },
  {
    id: 'place.blueEdge',
    group: 'places',
    image: 'sea.ledge',
    note: ['NOAAUPWELLING'],
    coast: true,
  },
  // The other life's four places (T52), drawings with no words (T158).
  { id: 'place.tank', group: 'places', image: 'farm.place.tank' },
  { id: 'place.bag', group: 'places', image: 'farm.bag' },
  { id: 'place.pond', group: 'places', image: 'farm.place.pond' },
  { id: 'place.gate', group: 'places', image: 'farm.place.gate' },
  { id: 'creature.shrimp', group: 'creatures', image: 'larva.late' },
  {
    id: 'drift.copepod',
    group: 'creatures',
    image: 'drift.copepod',
    note: ['KIORBOE2010', 'WHOICOPEPOD'],
  },
  { id: 'drift.bell', group: 'creatures', image: 'drift.bell', note: ['NHMJELLYFISH'] },
  { id: 'creature.fiddlerCrab', group: 'creatures', image: 'crab.body', note: ['MURAI2006'] },
  { id: 'creature.snail', group: 'creatures', image: 'snail.shell' },
  { id: 'creature.smallFish', group: 'creatures', image: 'fish.small', note: ['UTFISHSENSE'] },
  { id: 'creature.bird', group: 'creatures', image: 'bird.shadow.body', note: ['ADWEGRET'] },
  { id: 'creature.hermitCrab', group: 'creatures', image: 'hermit.legs', note: ['SIHERMITCRAB'] },
  { id: 'creature.barnacles', group: 'creatures', image: 'barnacle', note: ['NOAABARNACLES'] },
  { id: 'creature.anemone', group: 'creatures', image: 'anemone.crown', note: ['SIANEMONES'] },
  { id: 'creature.turtle', group: 'creatures', image: 'turtle.shell', note: ['NOAATURTLE'] },
  {
    id: 'creature.pistolAndGoby',
    group: 'creatures',
    image: 'pistol.body',
    note: ['UTCOOPERATION'],
  },
  {
    id: 'creature.huntingFish',
    group: 'creatures',
    image: 'fish.hunter.body',
    note: ['UTFISHSENSE', 'FWCSNOOK'],
  },
  { id: 'creature.seaStar', group: 'creatures', image: 'seaStar', note: ['NOAASTARFISH'] },
  {
    id: 'creature.urchin',
    group: 'creatures',
    image: 'pools.urchin',
    note: ['HAYES2025'],
    coast: true,
  },
  {
    id: 'creature.chiton',
    group: 'creatures',
    image: 'pools.chiton',
    note: ['AGUILAR2022'],
    coast: true,
  },
  {
    id: 'creature.sandCrab',
    group: 'creatures',
    image: 'cove.sandCrab',
    note: ['FWCMOLECRAB'],
    coast: true,
  },
  {
    id: 'creature.gardener',
    group: 'creatures',
    image: 'reef.gardener',
    note: ['DISANTO2020'],
    coast: true,
  },
  {
    id: 'creature.longSpines',
    group: 'creatures',
    image: 'reef.longSpines',
    note: ['HAYES2022'],
    coast: true,
  },
  {
    id: 'creature.lobster',
    group: 'creatures',
    image: 'reef.lobster',
    note: ['PATEKLAB'],
    coast: true,
  },
  { id: 'creature.arm', group: 'creatures', image: 'octopus.arm', coast: true },
  {
    id: 'creature.seaCucumber',
    group: 'creatures',
    image: 'boulders.seaCucumber',
    note: ['EOSCUCUMBER'],
    coast: true,
  },
  {
    id: 'creature.parrotfish',
    group: 'creatures',
    image: 'boulders.parrotfish',
    note: ['GRUTTER2011'],
    coast: true,
  },
  { id: 'thing.seedPod', group: 'things', image: 'thing.seedPod.lying', note: ['SIPROPAGULES'] },
  { id: 'thing.sunkenBranch', group: 'things', image: 'thing.sunkenBranch' },
  { id: 'thing.crabPellets', group: 'things', image: 'thing.crabPellets' },
  {
    id: 'thing.breathingRoots',
    group: 'things',
    image: 'thing.breathingRoot',
    note: ['FLMANGROVE'],
  },
  { id: 'thing.sandVolcano', group: 'things', image: 'thing.sandVolcano' },
  { id: 'thing.shedShell', group: 'things', image: null },
  { id: 'thing.glowingPlankton', group: 'things', image: null, note: ['SCRIPPS2015'] },
  { id: 'thing.crackle', group: 'things', image: null, note: ['HATCH2021'] },
  { id: 'thing.longSound', group: 'things', image: null },
  { id: 'thing.eggs', group: 'things', image: 'thing.eggs' },
  { id: 'thing.den', group: 'things', image: 'pools.den', note: ['VANGIESEN2020'], coast: true },
  {
    id: 'thing.turtleHollow',
    group: 'things',
    image: 'cove.turtleAsleep',
    note: ['HART2016'],
    coast: true,
  },
  { id: 'thing.blowhole', group: 'things', image: 'pools.blowhole', coast: true },
];

export const DISCOVERY_IDS: readonly string[] = DISCOVERIES.map((entry) => entry.id);

/** Those of the story's places, the Drift and the other life: what a full carnet asks for. */
export const STORY_DISCOVERY_IDS: readonly string[] = DISCOVERIES.filter(
  (entry) => !entry.coast,
).map((entry) => entry.id);

/** Whether the carnet knows of the coast beyond the story: in the free life, or once something of it is found. */
export function coastKnown(free: boolean, found: ReadonlySet<string>): boolean {
  return free || DISCOVERIES.some((entry) => entry.coast && found.has(entry.id));
}

/**
 * Those the Discoveries page lists. The coast's do not show as empty places
 * before the coast can be reached, so the story's page is as it was (T221).
 */
export function listedDiscoveries(
  free: boolean,
  found: ReadonlySet<string>,
): readonly DiscoveryEntry[] {
  return coastKnown(free, found) ? DISCOVERIES : DISCOVERIES.filter((entry) => !entry.coast);
}
