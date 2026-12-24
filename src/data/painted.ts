import type { PlaceId } from '../core/world/kinds';

/**
 * Pictures painted ahead of time and kept as files in `public/assets/images/`,
 * by the name the game asks for (doc 14, "Painted files"; D54). Each place
 * lists its own: a place is painted whole, shown to the author, and added
 * here. In a place that lists nothing, every picture is drawn by code, and so
 * is one whose file does not come.
 */
export const PAINTED_IN: Partial<Record<PlaceId, readonly string[]>> = {
  drift: [
    'larva.early',
    'larva.mid',
    'larva.late',
    'drift.copepod',
    'drift.bell',
    'food.microalgae.a',
    'food.microalgae.b',
    'food.microalgae.c',
  ],
  mangrove: [
    'mangrove.mud',
    'mangrove.sandmud',
    'mangrove.bank',
    'mangrove.wall',
    'mangrove.clump',
    'mangrove.root.a',
    'mangrove.root.b',
    'mangrove.root.c',
    'mangrove.root.d',
    'mangrove.root.e',
    'mangrove.root.f',
    'mangrove.tangle.a',
    'mangrove.tangle.b',
    'mangrove.hollow',
    'mangrove.leaf.floating.a',
    'mangrove.leaf.floating.b',
    'mangrove.litter.a',
    'mangrove.litter.b',
    'mangrove.litter.c',
    'food.algaeFilm',
    'food.mangroveLeaf',
    'food.sandFilm',
    'snail.shell',
    'thing.seedPod.lying',
    'thing.seedPod.standing',
    'thing.sunkenBranch',
    'crab.body',
    'crab.claw',
    'crab.burrow',
    'hermit.legs',
    'fish.small',
    'anemone.crown',
    'anemone.disc',
    'anemone.shut',
    'bird.foot',
    'bird.beak',
    'waste.bottle',
    'waste.foam',
    // Seen in the journal alone, for now.
    'barnacle',
    'thing.crabPellets',
  ],
  lagoon: [
    'lagoon.bed',
    'lagoon.seagrass.a',
    'lagoon.seagrass.b',
    'lagoon.seagrass.c',
    'lagoon.reef',
    'lagoon.shore',
    'lagoon.litter.a',
    'lagoon.litter.b',
    'rock.a',
    'rock.b',
    'rock.c',
    'rock.overhang',
    'pebble',
    'burrow.mouth',
    'food.algaeFilm',
    'food.mangroveLeaf',
    'food.sandFilm',
    'food.seagrassFuzz',
    'mangrove.clump',
    'mangrove.litter.a',
    'mangrove.sandmud',
    'mangrove.wall',
    'thing.sandVolcano',
    'turtle.shell',
    'turtle.head',
    'turtle.flipper.front',
    'turtle.flipper.rear',
    'fish.hunter.body',
    'fish.hunter.tail',
    'fish.small',
    'goby',
    'pistol.body',
    'pistol.claw',
    'seaStar',
    'anemone.crown',
    'anemone.disc',
    'anemone.shut',
    'waste.bottle',
    'waste.bag',
    'waste.rope',
    'waste.sandal',
    'waste.foam',
  ],
  channel: [
    'channel.bed',
    'channel.wall',
    'channel.boulder.a',
    'channel.boulder.b',
    'channel.crevice',
    'channel.seaFan',
    'food.algaeFilm',
    'food.seaweed',
    'lagoon.bed',
    'pond.wall',
    'pond.outlet',
    'waste.bottle',
    'waste.bag',
    'waste.foam',
    'waste.sandal',
    'waste.sack',
    'waste.pipe',
  ],
  // The net passes here, over the channel's own bed and rocks.
  shadow: [
    'channel.bed',
    'channel.boulder.a',
    'channel.boulder.b',
    'channel.crevice',
    'food.algaeFilm',
    'lagoon.bed',
    // The torn blades, and the tufts they come from, whole and torn (T333).
    'lagoon.litter.a',
    'shadow.tuft.a',
    'shadow.tuft.b',
    'shadow.tuft.a.torn',
    'shadow.tuft.b.torn',
    'waste.bottle',
    'waste.bag',
    'waste.rope',
    'waste.foam',
  ],
  openSea: [
    'channel.bed',
    'sea.ledge',
    'waste.bottle',
    'waste.bag',
    'waste.foam',
    // The next life opens from its egg here.
    'larva.early',
  ],
  tank: [
    'farm.tank.floor',
    'farm.tank.wall',
    'farm.tank.drain',
    'farm.larva.tank.0',
    'farm.larva.tank.1',
    'farm.larva.tank.2',
    'farm.larva.tank.3',
    'food.microalgae.a',
    'food.microalgae.b',
    'food.microalgae.c',
  ],
  bag: ['farm.bag', 'farm.larva.bag.0', 'farm.larva.bag.1', 'farm.larva.bag.2', 'farm.larva.bag.3'],
  pond: [
    'farm.pond.liner',
    'farm.pond.bank',
    'farm.pond.sludge',
    'farm.pond.wheel',
    'farm.pond.gate',
    'farm.pond.boards',
    'farm.pond.screen',
    // "Another pond": what can change in it (D51).
    'farm.pond.sand',
    'farm.pond.dug',
    'farm.pond.sheet',
    'food.algaeFilm',
  ],
};

/** The shrimp's own body, seen in every place and in the journal: loaded once, as the game starts. */
export const PAINTED_BODY: readonly string[] = [
  'shrimp.carapace',
  'shrimp.segment',
  'shrimp.telson',
  'shrimp.uropod',
  'shrimp.scale',
  'shrimp.eye',
];

/** The water behind the title lies over the lagoon's sand. */
export const PAINTED_TITLE: readonly string[] = ['lagoon.bed'];

/** The painted pictures of one place. None, if it is not painted yet. */
export const paintedIn = (place: string): readonly string[] =>
  (PAINTED_IN as Readonly<Record<string, readonly string[] | undefined>>)[place] ?? [];

/** Every painted picture, once each. */
export const PAINTED_FILES: readonly string[] = [
  ...new Set([
    ...PAINTED_BODY,
    ...Object.values(PAINTED_IN).flatMap((names) => [...(names ?? [])]),
  ]),
];

export const paintedFile = (name: string): string => `assets/images/${name}.webp`;
