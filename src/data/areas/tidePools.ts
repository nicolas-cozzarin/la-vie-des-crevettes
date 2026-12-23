import { fieldPoints } from '../../core/world/fields';
import { Shore, type GullyDef, type PoolDef, type ShoreDef } from '../../core/world/shore';
import type {
  AnemoneDef,
  AreaDef,
  CoverDef,
  CurrentDef,
  FoodDef,
  LandmarkDef,
  ObstacleDef,
} from './types';

/**
 * The coast beyond the story. The tide pools: old lava that the sea covers
 * and leaves twice a day (doc 17, "Rocky coast"; T222). The map, the pools and
 * what is in each are in docs/11-world-catalogue.md.
 *
 * The mangrove is above, the sea to the left, the shore to the right. At high
 * tide it is all one water. At low tide the pools are left, joined by gullies,
 * and two of them, I and K, are joined to nothing. One body length here is
 * 124 pixels.
 */
const BL = 124;

/** A round of a pool. Rounds of one name overlap and make one pool. */
function pool(id: string, x: number, y: number, r: number): PoolDef {
  return { id, x, y, r };
}

function gully(x1: number, y1: number, x2: number, y2: number, r = 105): GullyDef {
  return { from: { x: x1, y: y1 }, to: { x: x2, y: y2 }, r };
}

function boulder(x: number, y: number, r: number, which: 'a' | 'b', rotation = 0): ObstacleDef {
  return { shape: 'circle', x, y, r, image: `pools.boulder.${which}`, rotation };
}

function crevice(id: string, x: number, y: number, rotation = 0): CoverDef {
  return { id, kind: 'crevice', x, y, r: 88, image: 'pools.crevice', width: 280, rotation };
}

function ledge(id: string, x: number, y: number, rotation = 0): CoverDef {
  return { id, kind: 'overhang', x, y, r: 170, image: 'rock.overhang', width: 520, rotation };
}

function film(id: string, x: number, y: number, size = 210, rotation = 0): FoodDef {
  return { id, kind: 'algaeFilm', x, y, size, rotation };
}

function lettuce(id: string, x: number, y: number, size = 230, rotation = 0): FoodDef {
  return { id, kind: 'seaLettuce', x, y, size, rotation };
}

/** Urchins, each sunk in the hole it has worn: x, y and how wide. */
const URCHINS: readonly [number, number, number][] = [
  [5040, 2480, 118],
  [5180, 2640, 104],
  [5330, 2510, 126],
  [5480, 2720, 112],
  [5230, 2210, 108],
  [5640, 2560, 98],
  [5900, 2890, 120],
  [6080, 2990, 106],
  [6240, 2860, 114],
  [4800, 2120, 102],
  [1190, 3980, 118],
  [1350, 4090, 104],
  [7050, 4640, 112],
];

/** Chitons, on rock that the tide leaves bare: x, y and the way they lie. */
const CHITONS: readonly [number, number, number][] = [
  [6660, 2720, 0.4],
  [8630, 2520, -0.3],
  [3270, 2150, 0.2],
  [6350, 4220, -0.5],
  [9350, 5640, 0.1],
];

/** Barnacles, higher on the rock: x, y and how wide. */
const BARNACLES: readonly [number, number, number][] = [
  [8420, 760, 260],
  [10280, 1560, 240],
  [8950, 2150, 280],
  [6300, 1480, 250],
  [4500, 1500, 240],
  [2300, 1700, 260],
  [2350, 3300, 280],
  [3300, 4250, 250],
  [6350, 3700, 240],
  [9700, 6100, 260],
  [6000, 5900, 250],
];

const URCHIN_SPOTS = URCHINS.map(([x, y]) => ({ x, y }));

/** Where the creek comes in from the mangrove. */
const SPAWN = { x: 9200, y: 560 };

/** Zone G: the octopus's den. */
const DEN = { x: 4480, y: 4390 };

/** On the ledge between F and the gutter, over a hollow the swell runs into. */
const BLOWHOLE = { x: 2620, y: 1640 };

const urchins: LandmarkDef[] = URCHINS.map(([x, y, width], index) => ({
  id: `urchin.${index + 1}`,
  image: 'pools.urchin',
  x,
  y,
  width: width * 1.3,
  layer: 'ground',
  discovery: 'creature.urchin',
}));

/** The ebb runs down the gullies, toward the sea on the left, and the flood back up them. */
function ebb(x: number, y: number, w: number, h: number, vx: number, vy: number): CurrentDef {
  return { zone: { x, y, w, h }, vx: vx * BL, vy: vy * BL, tide: true };
}

const SIZE = { w: 12000, h: 8000 };

const SHORE: ShoreDef = {
  pools: [
    pool('A', 9200, 60, 430),
    pool('A', 9200, 700, 560),
    pool('A', 9700, 1000, 380),
    pool('B', 7500, 1500, 640),
    pool('B', 6950, 1900, 430),
    pool('C', 10300, 2650, 560),
    pool('C', 10750, 3000, 380),
    pool('D', 5400, 2350, 640),
    pool('D', 6000, 2750, 460),
    pool('D', 4900, 2050, 380),
    pool('E', 8200, 4100, 900),
    pool('E', 7400, 4400, 600),
    pool('E', 8950, 4450, 540),
    pool('F', 3450, 1450, 480),
    pool('F', 3850, 1800, 330),
    pool('G', 4700, 4650, 560),
    pool('G', 5150, 5000, 420),
    pool('H', 10800, 5000, 480),
    pool('H', 10400, 5300, 340),
    pool('I', 10900, 6900, 400),
    pool('J', 7500, 6700, 680),
    pool('J', 8250, 6900, 480),
    pool('J', 6850, 6500, 420),
    pool('K', 3700, 6900, 420),
    pool('L', 1300, 1200, 430),
    pool('L', 1250, 2500, 470),
    pool('L', 1400, 3800, 430),
    pool('L', 1250, 5100, 500),
    pool('L', 1500, 6500, 470),
  ],
  gullies: [
    gully(8900, 1000, 8000, 1300, 130),
    gully(9800, 1300, 10200, 2200),
    gully(6700, 2150, 6300, 2500),
    gully(10000, 3050, 8900, 3700),
    gully(6200, 3100, 7400, 3900),
    gully(4650, 1900, 4100, 1850),
    gully(3100, 1700, 1650, 2400),
    gully(5400, 2900, 4850, 4200),
    gully(9400, 4650, 10200, 5150),
    gully(8000, 4900, 7700, 6100),
    gully(6500, 6350, 5500, 5250),
    gully(4250, 4800, 1700, 5100),
    // Zone L: the sea's own gutter, wide and always deep.
    gully(1300, 1200, 1250, 2500, 280),
    gully(1250, 2500, 1400, 3800, 280),
    gully(1400, 3800, 1250, 5100, 280),
    gully(1250, 5100, 1500, 6500, 280),
  ],
  reach: 800,
  bank: 700,
  mouths: [{ side: 'top', from: 8700, to: 9700 }],
  ragged: 42,
};

const STONES: ObstacleDef[] = [
  // Zone A: one rock where the creek opens.
  boulder(9640, 760, 120, 'a', 0.2),
  // Zone B.
  boulder(7820, 1240, 130, 'b', -0.2),
  boulder(7060, 1640, 120, 'a', 0.4),
  // Zone C.
  boulder(10560, 2420, 135, 'a', -0.3),
  // Zone E: the great pool's own hills.
  boulder(8480, 3760, 220, 'b', 0.1),
  boulder(7820, 4360, 190, 'a', -0.3),
  boulder(8900, 4300, 170, 'b', 0.4),
  boulder(7300, 4080, 150, 'a', 0.2),
  // Zone G.
  boulder(4980, 4380, 130, 'b', -0.1),
  // Zone J.
  boulder(7180, 6560, 140, 'a', 0.3),
  boulder(8180, 7080, 130, 'b', -0.4),
  // Zone L: stones the sea has rolled in the gutter.
  boulder(1420, 1120, 170, 'b', 0.2),
  boulder(1080, 2620, 160, 'a', -0.2),
  boulder(1520, 3660, 150, 'b', 0.4),
  boulder(1060, 5160, 180, 'a', 0.1),
  boulder(1640, 6380, 150, 'b', -0.3),
];

/** Shelter and food put there by hand, for what each pool is known for. */
const SHELTERS: CoverDef[] = [
  crevice('crevice.a', 9080, 1080, 0.2),
  ledge('ledge.b', 7360, 1880, 0.1),
  crevice('crevice.b', 7700, 1720, -0.4),
  crevice('crevice.c', 10160, 2860, 0.3),
  crevice('crevice.c2', 10800, 2860, -0.5),
  crevice('crevice.d', 5560, 2130, 0.2),
  crevice('crevice.d2', 5860, 2620, -0.3),
  ledge('ledge.e', 8240, 4620, -0.1),
  crevice('crevice.e', 8650, 4060, 0.4),
  crevice('crevice.e2', 7520, 4640, -0.2),
  crevice('crevice.f', 3480, 1660, 0.1),
  crevice('crevice.g', 5180, 4860, 0.5),
  crevice('crevice.h', 10900, 5230, -0.2),
  crevice('crevice.i', 10980, 6800, 0.3),
  ledge('ledge.j', 7780, 6420, 0.15),
  crevice('crevice.j', 7480, 7060, -0.3),
  crevice('crevice.k', 3600, 7060, 0.2),
  crevice('crevice.l', 1330, 1420, -0.2),
  crevice('crevice.l2', 1240, 2290, 0.3),
  crevice('crevice.l3', 1360, 4760, -0.4),
  crevice('crevice.l4', 1400, 6680, 0.2),
];

const FOOD: FoodDef[] = [
  film('film.a', 9040, 860, 200, 0.4),
  film('film.b', 7560, 1180, 220, -0.3),
  film('film.b2', 6860, 2020, 190, 1.1),
  film('film.c', 10440, 2900, 210, 0.7),
  film('film.d', 4960, 1900, 200, -0.8),
  film('film.d2', 5700, 2820, 190, 0.2),
  film('film.e', 8240, 3480, 240, 0.1),
  film('film.e2', 8620, 4660, 210, 1.4),
  film('film.e3', 7080, 4300, 200, -0.5),
  film('film.f', 3260, 1280, 210, 0.6),
  film('film.g', 4860, 4980, 200, -0.2),
  film('film.h', 10680, 4840, 200, 0.9),
  film('film.l', 1260, 3300, 220, 0.3),
  film('film.l2', 1240, 5760, 220, -0.7),
  // Zone J: the meadow of sea lettuce.
  lettuce('lettuce.j1', 7260, 6320, 250, 0.2),
  lettuce('lettuce.j2', 7560, 6700, 270, -0.4),
  lettuce('lettuce.j3', 7040, 6820, 240, 1.0),
  lettuce('lettuce.j4', 7920, 6860, 250, 0.5),
  lettuce('lettuce.j5', 8420, 6760, 230, -0.9),
  lettuce('lettuce.j6', 6720, 6460, 220, 1.7),
  lettuce('lettuce.e', 8060, 3980, 230, 0.8),
  lettuce('lettuce.c', 10060, 2440, 210, -0.2),
  // Zones I and K, joined to nothing at low tide: the richest of it.
  lettuce('lettuce.i1', 10760, 6980, 250, 0.3),
  lettuce('lettuce.i2', 11060, 7060, 230, -1.1),
  { id: 'gold.i', kind: 'sandFilm', x: 10800, y: 6700, size: 230 },
  lettuce('lettuce.k1', 3860, 6760, 250, 0.6),
  lettuce('lettuce.k2', 3560, 6760, 220, -0.3),
  // On the bare rock: out of reach until the sea comes back over it.
  lettuce('lettuce.high.1', 8620, 1760, 240, 0.4),
  lettuce('lettuce.high.2', 6480, 4760, 250, -0.6),
  lettuce('lettuce.high.3', 9100, 2900, 230, 0.9),
  lettuce('lettuce.high.4', 2500, 2650, 240, 0.1),
  lettuce('lettuce.high.5', 4400, 5700, 250, -0.2),
  lettuce('lettuce.high.6', 9120, 6720, 240, 0.7),
];

const ANEMONES: AnemoneDef[] = [
  // Zone B: the garden.
  { id: 'anemone.b1', x: 7400, y: 1400 },
  { id: 'anemone.b2', x: 7620, y: 1560 },
  { id: 'anemone.b3', x: 7180, y: 1820 },
  { id: 'anemone.b4', x: 6900, y: 1760 },
  { id: 'anemone.b5', x: 7900, y: 1500 },
  { id: 'anemone.b6', x: 7440, y: 1040 },
  { id: 'anemone.b7', x: 6760, y: 1960 },
  { id: 'anemone.c', x: 10620, y: 3080 },
  { id: 'anemone.e', x: 7600, y: 4160 },
  { id: 'anemone.k', x: 3480, y: 6920 },
  { id: 'anemone.l1', x: 1140, y: 1040 },
  { id: 'anemone.l2', x: 1420, y: 5320 },
];

/** The rock with the sea in, to fill what lies between the pools by rule (doc 17; T224). */
const rock = new Shore(SHORE, SIZE);

function clearOf(x: number, y: number, things: readonly { x: number; y: number }[], by: number) {
  return things.every((one) => Math.hypot(one.x - x, one.y - y) >= by);
}

/** Where a crack can be: off the stones, the food and whatever else has its place. */
function roomForShelter(x: number, y: number): boolean {
  return (
    STONES.every((one) => one.shape !== 'circle' || clearOf(x, y, [one], one.r + 150)) &&
    clearOf(x, y, ANEMONES, 300) &&
    clearOf(x, y, FOOD, 230) &&
    clearOf(x, y, URCHIN_SPOTS, 220) &&
    clearOf(x, y, [DEN, BLOWHOLE], 450) &&
    clearOf(x, y, [SPAWN], 420)
  );
}

/** Turned one way and another, each its own. */
const turned = (index: number) => ((index * 37) % 21) * 0.05 - 0.5;

/**
 * Cracks by rule, so that shelter is within 7 BL anywhere the sea comes: first
 * in the pools and gullies, for when it is out, then over the rock between,
 * with a ledge now and then.
 */
const lowCracks = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2240,
  gap: 5 * BL,
  among: SHELTERS,
  fits: (x, y) => rock.height(x, y) < -45 && roomForShelter(x, y),
}).map(({ x, y }, index) => crevice(`crevice.low.${index + 1}`, x, y, turned(index)));

const highCracks = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2241,
  gap: 6.3 * BL,
  among: [...SHELTERS, ...lowCracks],
  fits: (x, y) => rock.height(x, y) < 0.85 * SHORE.reach && roomForShelter(x, y),
}).map(({ x, y }, index) =>
  index % 6 === 5
    ? ledge(`ledge.high.${index + 1}`, x, y, turned(index) * 0.6)
    : crevice(`crevice.high.${index + 1}`, x, y, turned(index)),
);

const COVER: CoverDef[] = [...SHELTERS, ...lowCracks, ...highCracks];

/** Film on the rock between the pools: bare at low tide, and the best grazing while the sea is over it. */
const highFilm = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2242,
  gap: 9.5 * BL,
  among: FOOD.filter((one) => one.id.includes('.high.')),
  fits: (x, y) => {
    const height = rock.height(x, y);
    return (
      height > 0.25 * SHORE.reach &&
      height < 0.7 * SHORE.reach &&
      clearOf(x, y, COVER, 330) &&
      clearOf(x, y, URCHIN_SPOTS, 260) &&
      clearOf(x, y, [DEN, BLOWHOLE], 520)
    );
  },
}).map(({ x, y }, index) =>
  film(`film.high.${index + 1}`, x, y, 200 + (index % 3) * 20, index * 0.7),
);

export const tidePools: AreaDef = {
  id: 'tidePools',
  size: SIZE,
  bodyLengthPx: BL,
  ground: 'pools.bed',
  groundPatches: [
    // Where the creek comes in from the mangrove, its sandy mud.
    { image: 'mangrove.sandmud', zone: { x: 8450, y: -350, w: 1500, h: 1300 }, feather: 420 },
    // The great pool's sand.
    { image: 'lagoon.bed', zone: { x: 7250, y: 3450, w: 1900, h: 1450 }, feather: 520 },
  ],
  spawn: { ...SPAWN, heading: Math.PI / 2 },
  light: {
    dapple: 'light.caustics',
    dappleStrength: 0.42,
  },
  // Open to the whole sky: clouds pass over, and the moon lights the bed.
  sky: 1,
  silt: { strength: 0.35, tint: 0xe6dcc6 },
  dayCycle: true,
  threats: ['bird'],
  music: 'music.lagoon',
  ambience: 'amb.sea',

  shore: SHORE,
  obstacles: STONES,
  cover: COVER,
  food: [...FOOD, ...highFilm],
  anemones: ANEMONES,

  // The urchins are solid, spines and all, and so are the slab over the den and its stones.
  blocks: [
    ...URCHINS.map(([x, y, width]) => ({ shape: 'circle' as const, x, y, r: width * 0.5 })),
    { shape: 'rect', x: 4300, y: 4190, w: 350, h: 150 },
  ],

  // Zone L: clumps of seaweed that go out with the ebb and come in with the flood.
  drifting: [
    {
      id: 'seaweed.l',
      kind: 'seaweed',
      run: { x: 900, y: 1500, w: 800, h: 4600 },
      count: 5,
      size: 230,
    },
  ],

  landmarks: [
    ...urchins,
    ...CHITONS.map(([x, y, rotation], index): LandmarkDef => ({
      id: `chiton.${index + 1}`,
      image: 'pools.chiton',
      x,
      y,
      width: 130,
      rotation,
      layer: 'ground',
      discovery: 'creature.chiton',
    })),
    ...BARNACLES.map(([x, y, width], index): LandmarkDef => ({
      id: `barnacles.${index + 1}`,
      image: 'pools.barnacles',
      x,
      y,
      width,
      rotation: ((index * 7) % 5) * 0.2 - 0.4,
      layer: 'ground',
      discovery: 'creature.barnacles',
    })),
    // Zone G: the den, and its ring of empty shells.
    {
      id: 'den',
      image: 'pools.den',
      ...DEN,
      width: 440,
      layer: 'ground',
      discovery: 'thing.den',
    },
    {
      id: 'seaStar.b',
      image: 'seaStar',
      x: 7140,
      y: 1420,
      width: 170,
      rotation: 0.3,
      layer: 'ground',
      discovery: 'creature.seaStar',
    },
    {
      id: 'seaStar.e',
      image: 'seaStar',
      x: 8160,
      y: 4260,
      width: 190,
      rotation: -0.4,
      layer: 'ground',
      discovery: 'creature.seaStar',
    },
    {
      id: 'seaStar.k',
      image: 'seaStar',
      x: 3820,
      y: 7080,
      width: 150,
      rotation: 0.1,
      layer: 'ground',
      discovery: 'creature.seaStar',
    },
    {
      id: 'seaStar.l',
      image: 'seaStar',
      x: 1240,
      y: 3560,
      width: 180,
      rotation: 0.5,
      layer: 'ground',
      discovery: 'creature.seaStar',
    },
  ],

  blowhole: { ...BLOWHOLE, width: 300, discovery: 'thing.blowhole' },

  creatures: [
    { id: 'hermit.a', kind: 'hermitCrab', x: 9420, y: 900, heading: 2.4 },
    // Zone H: the hermit crabs' terrace.
    { id: 'hermit.h1', kind: 'hermitCrab', x: 10620, y: 5060, heading: 0.4 },
    { id: 'hermit.h2', kind: 'hermitCrab', x: 10860, y: 4840, heading: 2.0 },
    { id: 'hermit.h3', kind: 'hermitCrab', x: 10460, y: 5330, heading: -0.8 },
    { id: 'hermit.h4', kind: 'hermitCrab', x: 10980, y: 5060, heading: 2.9 },
    { id: 'hermit.h5', kind: 'hermitCrab', x: 10360, y: 5180, heading: 1.2 },
    { id: 'hermit.j', kind: 'hermitCrab', x: 8040, y: 6980, heading: 3.0 },
    { id: 'snail.b', kind: 'snail', x: 7220, y: 1240, heading: 0.6 },
    { id: 'snail.d', kind: 'snail', x: 5820, y: 2320, heading: 2.2 },
    { id: 'snail.f', kind: 'snail', x: 3640, y: 1360, heading: -1.0 },
    { id: 'snail.h', kind: 'snail', x: 10760, y: 5320, heading: 1.8 },
    { id: 'snail.i', kind: 'snail', x: 10900, y: 6960, heading: 0.2 },
    { id: 'fish.c', kind: 'smallFish', x: 10300, y: 2640, heading: 0.4, count: 16 },
    { id: 'fish.e', kind: 'smallFish', x: 8400, y: 4180, heading: 2.8, count: 24 },
    { id: 'fish.l', kind: 'smallFish', x: 1260, y: 2900, heading: 1.6, count: 12 },
  ],

  shrimp: [
    { id: 'nacre', who: 'nacre', x: 9420, y: 480, heading: 1.8 },
    { id: 'brise', who: 'brise', x: 9010, y: 760, heading: 1.4 },
    { id: 'ecume', who: 'ecume', x: 8900, y: 480, heading: 1.2 },
    { id: 'young.1', who: 'young', x: 9300, y: 980, heading: 2.0 },
    { id: 'young.2', who: 'young', x: 8860, y: 900, heading: 2.8 },
    { id: 'young.3', who: 'young', x: 9560, y: 1040, heading: 0.9 },
  ],

  shedShells: [
    { id: 'shell.k1', x: 3680, y: 6880, heading: 0.7 },
    { id: 'shell.k2', x: 3900, y: 6960, heading: 2.4 },
    { id: 'shell.d', x: 6040, y: 2540, heading: -0.6 },
  ],

  currents: [
    // The gullies run hardest: out with the ebb, in with the flood.
    ebb(8000, 900, 900, 500, -0.9, 0.3),
    ebb(9750, 1350, 500, 850, -0.2, -0.7),
    ebb(6250, 2100, 500, 500, -0.6, 0.5),
    ebb(8950, 3050, 1050, 650, -0.8, 0.4),
    ebb(6250, 3100, 1100, 800, -0.7, -0.5),
    ebb(4050, 1750, 650, 300, -1.0, 0),
    ebb(1700, 1650, 1450, 800, -1.0, 0.45),
    ebb(4800, 2950, 700, 1250, -0.3, 0.9),
    ebb(9450, 4600, 750, 600, -0.8, -0.4),
    ebb(7600, 5050, 500, 1050, 0.1, -0.8),
    ebb(5500, 5300, 1000, 1050, -0.6, -0.7),
    ebb(1750, 4700, 2500, 500, -1.1, 0.1),
    // The gutter draws down to the sea.
    ebb(750, 1200, 1000, 5200, 0, 0.5),
  ],

  zones: [
    { id: 'A', zone: { x: 8600, y: 100, w: 1500, h: 1250 } },
    { id: 'B', zone: { x: 6500, y: 850, w: 1650, h: 1500 } },
    { id: 'C', zone: { x: 9700, y: 2050, w: 1450, h: 1350 } },
    { id: 'D', zone: { x: 4500, y: 1650, w: 2000, h: 1600 } },
    { id: 'E', zone: { x: 6750, y: 3150, w: 2800, h: 1900 } },
    { id: 'F', zone: { x: 2950, y: 950, w: 1250, h: 1200 } },
    { id: 'G', zone: { x: 4100, y: 4050, w: 1500, h: 1400 } },
    { id: 'H', zone: { x: 10000, y: 4500, w: 1300, h: 1150 } },
    { id: 'I', zone: { x: 10500, y: 6500, w: 800, h: 800 } },
    { id: 'J', zone: { x: 6400, y: 5950, w: 2400, h: 1500 } },
    { id: 'K', zone: { x: 3250, y: 6450, w: 900, h: 900 } },
    { id: 'L', zone: { x: 750, y: 750, w: 1250, h: 6250 } },
  ],

  exits: [
    // Up the creek to the mangrove.
    { to: 'mangrove', zone: { x: 8750, y: 0, w: 900, h: 90 }, back: true, coast: true },
  ],

  scatter: [
    {
      image: 'pebble',
      zone: { x: 0, y: 0, w: 12000, h: 8000 },
      count: 760,
      seed: 81,
      size: [12, 34],
    },
    {
      image: 'lagoon.litter.b',
      zone: { x: 0, y: 0, w: 12000, h: 8000 },
      count: 320,
      seed: 82,
      size: [14, 34],
    },
  ],
};
