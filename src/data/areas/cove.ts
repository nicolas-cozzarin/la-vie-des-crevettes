import { fieldPoints } from '../../core/world/fields';
import {
  clearOf,
  clearOfRocks,
  crevice,
  film,
  goldenFilm,
  ledge,
  lettuce,
  rock,
  turned,
} from '../coastParts';
import type { AreaDef, CoverDef, FoodDef, LandmarkDef, ObstacleDef } from './types';

/**
 * The coast after the story. The cove: a bay of sand between two arms of
 * rock, with a beach along its top where the waves run up and drain back
 * (doc 17, "Rocky coast"; T225). The map and what is in each zone are in
 * docs/11-world-catalogue.md.
 *
 * The tide pools are to the right, the sea and the reef to the left. One body
 * length here is 124 pixels.
 */
const BL = 124;

const SIZE = { w: 16000, h: 10000 };

/** Where the beach's solid sand ends, and how far out its waves are felt. */
const BEACH = 280;
const SURF = { x: 0, y: BEACH, w: SIZE.w, h: 1500 };

const SPAWN = { x: 15300, y: 6200 };

/** Zone C: the turtle's hollow. */
const HOLLOW = { x: 7900, y: 6250 };

/** Zone F: the branch the sea brought from the mangrove. Its lifted end is to the upper right. */
const BRANCH = { x: 4700, y: 3500 };

/** Zone D: the seagrass, out of the way of the waves. */
const MEADOW = { x: 9800, y: 7500, w: 3900, h: 1950 };

const ROCKS: ObstacleDef[] = [
  // The ends of the edge strips, where the two ways lead out.
  rock(15880, 5400, 190, 'c', 0.2),
  rock(15880, 7000, 190, 'a', -0.2),
  rock(120, 4200, 190, 'b', 0.3),
  rock(120, 5800, 190, 'c', -0.1),
  // Zone A: the last of the pools' rock, half under sand.
  rock(14760, 5060, 150, 'a', 0.1),
  rock(14320, 5420, 115, 'b', -0.3),
  rock(14900, 7520, 170, 'c', 0.3),
  rock(14420, 7240, 110, 'b', 0.2),
  rock(13900, 7000, 130, 'a', -0.2),
  // Zone E: the ring, seven rocks round a court of still water.
  rock(11300, 3300, 190, 'c', 0.1),
  rock(11780, 3010, 140, 'a', -0.3),
  rock(12330, 3120, 170, 'b', 0.2),
  rock(12780, 3560, 150, 'a', 0.4),
  rock(12640, 4220, 185, 'c', -0.2),
  rock(11980, 4560, 130, 'b', 0.1),
  rock(11240, 4170, 165, 'a', -0.1),
  // Zone C: two pairs of rocks that keep the swell off the hollow.
  rock(6860, 5480, 170, 'c', -0.1),
  rock(6620, 6080, 130, 'a', 0.3),
  rock(9060, 6860, 160, 'b', 0.2),
  rock(8740, 7260, 120, 'a', -0.3),
  // Zone G: the far arm, where the rock comes back.
  rock(820, 6760, 180, 'c', 0.1),
  rock(1420, 6600, 130, 'a', -0.2),
  rock(1920, 7120, 200, 'c', 0.3),
  rock(2560, 6780, 140, 'b', 0.1),
  rock(2980, 7460, 170, 'a', -0.3),
  rock(1180, 7820, 160, 'b', 0.4),
  rock(1840, 8260, 190, 'c', -0.1),
  rock(2660, 8460, 150, 'a', 0.2),
  rock(3480, 8180, 180, 'c', -0.4),
  rock(3960, 7520, 130, 'b', 0.3),
  rock(760, 8960, 170, 'a', 0.1),
  rock(3260, 9120, 140, 'b', -0.2),
];

const inMeadow = (x: number, y: number): boolean =>
  x > MEADOW.x && x < MEADOW.x + MEADOW.w && y > MEADOW.y && y < MEADOW.y + MEADOW.h;

/** Open sand: off the edges, the surf, the ways in and out, and what has its own place. */
function onSand(x: number, y: number, clear: number): boolean {
  return (
    x > 700 &&
    x < SIZE.w - 700 &&
    y > SURF.y + SURF.h + 200 &&
    y < SIZE.h - 520 &&
    clearOf(x, y, [HOLLOW], 1000 + clear) &&
    clearOf(x, y, [BRANCH], 900 + clear) &&
    clearOf(x, y, [SPAWN], 700 + clear) &&
    clearOfRocks(x, y, ROCKS, 260 + clear)
  );
}

/** Stones that stand alone on the sand, each with a crack at its foot (T224's way of filling). */
const STONES = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2250,
  gap: 11 * BL,
  among: [HOLLOW, { x: 12000, y: 3800 }, { x: 2100, y: 7700 }],
  fits: (x, y) => onSand(x, y, 260) && !inMeadow(x, y),
}).map(({ x, y }, index) => ({
  ...rock(
    x,
    y,
    95 + ((index * 5) % 4) * 22,
    (['a', 'b', 'c'] as const)[index % 3] ?? 'a',
    turned(index),
  ),
  x,
  y,
}));

const SOLID: ObstacleDef[] = [...ROCKS, ...STONES];

const SHELTERS: CoverDef[] = [
  crevice('crevice.a', 14640, 5360, 0.3),
  ledge('ledge.a', 14460, 7640, -0.1),
  // Zone E: a crack on each side of the court, and one outside it.
  crevice('crevice.e1', 11720, 3380, -0.2),
  crevice('crevice.e2', 12420, 3860, 0.4),
  ledge('ledge.e', 11620, 4240, 0.1),
  crevice('crevice.e3', 13060, 3900, 0.2),
  // Zone C.
  crevice('crevice.c1', 7060, 5820, 0.4),
  crevice('crevice.c2', 8780, 6940, -0.3),
  // Zone F: under the lifted end of the branch. The landmark draws it.
  { id: 'branch.lift', kind: 'overhang', x: BRANCH.x + 316, y: BRANCH.y - 199, r: 190 },
  // Zone G: cracks and ledges between the rocks.
  crevice('crevice.g1', 1140, 6900, 0.2),
  crevice('crevice.g2', 2240, 6780, -0.4),
  ledge('ledge.g1', 2420, 7560, 0.15),
  crevice('crevice.g3', 1520, 8060, 0.1),
  crevice('crevice.g4', 2260, 8420, -0.2),
  ledge('ledge.g2', 3060, 8620, -0.15),
  crevice('crevice.g5', 3500, 7820, 0.5),
  crevice('crevice.g6', 1140, 9120, -0.3),
];

/** A crack at the foot of each stone on the sand, on one side or the other. */
const footCracks: CoverDef[] = STONES.map((stone, index) => {
  const side = index % 2 === 0 ? 1 : -1;
  const r = stone.shape === 'circle' ? stone.r : 0;
  return crevice(
    `crevice.stone.${index + 1}`,
    stone.x + side * (r + 135),
    stone.y + 40,
    turned(index + 3) * 0.6,
  );
});

/** Zone D: clumps close together, all bent the same way. */
const GRASS = ['a', 'c', 'b'] as const;
const meadow: CoverDef[] = fieldPoints({ zone: MEADOW, seed: 2251, gap: 4.1 * BL }).map(
  ({ x, y }, index) => ({
    id: `grass.${index + 1}`,
    kind: 'seagrass',
    x,
    y,
    r: 200 + ((index * 3) % 5) * 9,
    image: `lagoon.seagrass.${GRASS[index % 3] ?? 'a'}`,
    rotation: turned(index) * 0.25,
  }),
);

/** Tufts here and there on the sand, for whoever crosses it. */
const tufts: CoverDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2252,
  gap: 13 * BL,
  among: meadow,
  fits: (x, y) => onSand(x, y, 200) && clearOfRocks(x, y, STONES, 520) && !inMeadow(x, y),
}).map(({ x, y }, index) => ({
  id: `tuft.${index + 1}`,
  kind: 'seagrass',
  x,
  y,
  r: 175 + (index % 3) * 14,
  image: `lagoon.seagrass.${GRASS[(index + 1) % 3] ?? 'b'}`,
  rotation: turned(index + 5) * 0.3,
}));

const COVER: CoverDef[] = [...SHELTERS, ...footCracks, ...meadow, ...tufts];

/** The fuzz on every clump that can carry it, laid over it at the same size and turn. */
const fuzz: FoodDef[] = [...meadow, ...tufts]
  .filter((one) => one.image === 'lagoon.seagrass.a')
  .map((one) => ({
    id: `fuzz.${one.id}`,
    kind: 'seagrassFuzz',
    x: one.x,
    y: one.y,
    size: (2 * one.r) / 0.8,
    rotation: one.rotation ?? 0,
  }));

const FOOD: FoodDef[] = [
  film('film.a', 14540, 4820, 200, 0.2),
  film('film.a2', 14160, 7080, 200, -0.6),
  // Zone E: the court is the best table in the cove.
  lettuce('lettuce.e1', 12060, 3540, 250, 0.3),
  lettuce('lettuce.e2', 12120, 4180, 230, -0.8),
  goldenFilm('gold.e', 11880, 3880, 260, 0.4),
  film('film.e', 12960, 4500, 210, 0.7),
  film('film.c', 6900, 6300, 200, -0.2),
  film('film.c2', 9260, 7220, 200, 0.5),
  // Zone F: film on the wood (D45).
  film('film.f1', BRANCH.x - 420, BRANCH.y + 40, 190, -0.5),
  film('film.f2', BRANCH.x - 60, BRANCH.y + 170, 180, 0.4),
  lettuce('lettuce.g1', 1660, 7600, 240, 0.9),
  lettuce('lettuce.g2', 2920, 7960, 240, -0.3),
  film('film.g1', 1180, 7300, 210, 0.1),
  film('film.g2', 2360, 8020, 210, 1.2),
  film('film.g3', 3760, 8560, 200, -0.7),
  film('film.g4', 1240, 8560, 200, 0.6),
];

/** Golden film lies on the sand wherever nothing else does. */
const gold: FoodDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2253,
  gap: 8 * BL,
  among: FOOD,
  fits: (x, y) =>
    onSand(x, y, 0) &&
    !inMeadow(x, y) &&
    clearOf(x, y, COVER, 330) &&
    clearOfRocks(x, y, STONES, 170),
}).map(({ x, y }, index) =>
  goldenFilm(`gold.${index + 1}`, x, y, 200 + (index % 4) * 20, turned(index) * 3),
);

/** Film at the foot of the stones, on the side away from the crack. */
const stoneFilm: FoodDef[] = STONES.map((stone, index) => {
  const side = index % 2 === 0 ? -1 : 1;
  const r = stone.shape === 'circle' ? stone.r : 0;
  return film(
    `film.stone.${index + 1}`,
    stone.x + side * (r + 110),
    stone.y + 60,
    190,
    turned(index) * 2,
  );
}).filter(({ x, y }) => clearOfRocks(x, y, SOLID, 40));

const star = (id: string, x: number, y: number, width: number, rotation: number): LandmarkDef => ({
  id: `seaStar.${id}`,
  image: 'seaStar',
  x,
  y,
  width,
  rotation,
  layer: 'ground',
  discovery: 'creature.seaStar',
});

export const cove: AreaDef = {
  id: 'cove',
  size: SIZE,
  bodyLengthPx: BL,
  ground: 'lagoon.bed',
  groundPatches: [
    // Zone A: the pools' coarse floor runs out under the sand.
    { image: 'pools.bed', zone: { x: 14700, y: 5100, w: 1700, h: 2200 }, feather: 420 },
    // Zone G: broken shell between the rocks of the far arm.
    { image: 'pools.bed', zone: { x: 700, y: 6500, w: 1900, h: 2000 }, feather: 480 },
  ],
  spawn: { ...SPAWN, heading: Math.PI },
  light: { dapple: 'light.caustics', dappleStrength: 0.4 },
  sky: 1,
  silt: { strength: 0.8, tint: 0xf2e6cc },
  dayCycle: true,
  sand: true,
  threats: ['fish'],
  music: 'music.lagoon',
  ambience: 'amb.sea',

  walls: [
    // Top: the beach, from one side to the other.
    { image: 'lagoon.shore', side: 'top', from: 0, to: 16000, depth: BEACH },
    { image: 'lagoon.reef', side: 'right', from: 0, to: 5400, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 7000, to: 10000, depth: 240 },
    { image: 'lagoon.reef', side: 'bottom', from: 0, to: 16000, depth: 240 },
    { image: 'lagoon.reef', side: 'left', from: 0, to: 4200, depth: 240 },
    { image: 'lagoon.reef', side: 'left', from: 5800, to: 10000, depth: 240 },
  ],

  obstacles: SOLID,
  // Zone F: the part of the branch that lies on the sand.
  blocks: Array.from({ length: 9 }, (_, index) => ({
    shape: 'circle' as const,
    x: Math.round(BRANCH.x - 446 + index * 63.5),
    y: Math.round(BRANCH.y + 271 - index * 39),
    r: 26 + index,
  })),
  cover: COVER,
  food: [...FOOD, ...gold, ...stoneFilm, ...fuzz],

  coast: {
    surf: SURF,
    sandCrabs: fieldPoints({
      zone: { x: 700, y: BEACH + 260, w: SIZE.w - 1400, h: 620 },
      seed: 2254,
      gap: 2.1 * BL,
      most: 80,
    }),
    turtleHollow: { ...HOLLOW, heading: 2.7 },
    pelican: { x: 900, y: 2300, w: SIZE.w - 1800, h: 6800 },
  },

  landmarks: [
    {
      id: 'turtleHollow',
      image: 'cove.hollow',
      ...HOLLOW,
      width: 1120,
      layer: 'ground',
      discovery: 'thing.turtleHollow',
    },
    {
      id: 'sunkenBranch',
      image: 'thing.sunkenBranch',
      ...BRANCH,
      width: 1300,
      rotation: -0.5,
      layer: 'cover',
      discovery: 'thing.sunkenBranch',
    },
    star('a', 14060, 5980, 180, 0.4),
    star('e', 12240, 3400, 170, -0.3),
    star('c', 8320, 5160, 190, 0.2),
    star('g', 2080, 7480, 180, -0.5),
    star('g2', 960, 8360, 160, 0.1),
  ],

  creatures: [
    { id: 'hermit.a', kind: 'hermitCrab', x: 14420, y: 6400, heading: 2.8 },
    { id: 'hermit.b', kind: 'hermitCrab', x: 10150, y: 2450, heading: 0.6 },
    { id: 'hermit.f', kind: 'hermitCrab', x: 4060, y: 4300, heading: -1.1 },
    { id: 'hermit.g', kind: 'hermitCrab', x: 2700, y: 7820, heading: 1.9 },
    { id: 'hermit.g2', kind: 'hermitCrab', x: 1500, y: 8600, heading: 0.2 },
    { id: 'snail.e', kind: 'snail', x: 12240, y: 4000, heading: 0.9 },
    { id: 'snail.d', kind: 'snail', x: 11600, y: 8400, heading: 2.4 },
    { id: 'snail.g', kind: 'snail', x: 3240, y: 8420, heading: -0.7 },
    { id: 'fish.e', kind: 'smallFish', x: 12000, y: 3820, heading: 0.4, count: 18 },
    { id: 'fish.d', kind: 'smallFish', x: 11200, y: 8200, heading: 2.8, count: 26 },
    { id: 'fish.g', kind: 'smallFish', x: 2300, y: 7380, heading: 1.6, count: 22 },
    { id: 'fish.b', kind: 'smallFish', x: 6400, y: 2700, heading: 0.1, count: 30 },
  ],

  shrimp: [
    { id: 'nacre', who: 'nacre', x: 15380, y: 5960, heading: 2.9 },
    { id: 'brise', who: 'brise', x: 15060, y: 6440, heading: 3.4 },
    { id: 'ecume', who: 'ecume', x: 15480, y: 6460, heading: 3.0 },
    { id: 'young.1', who: 'young', x: 14960, y: 6060, heading: 2.7 },
    { id: 'young.2', who: 'young', x: 14820, y: 6300, heading: 3.6 },
    { id: 'young.3', who: 'young', x: 15180, y: 6700, heading: 3.1 },
  ],

  shedShells: [
    { id: 'shell.b', x: 10480, y: 2300, heading: 0.4 },
    { id: 'shell.c', x: 8420, y: 6960, heading: 2.2 },
    { id: 'shell.g', x: 2120, y: 7760, heading: -0.5 },
  ],

  currents: [
    // What the waves bring up goes back out here, all the time.
    { zone: { x: 8300, y: 700, w: 900, h: 3000 }, vx: 0, vy: 0.75 * BL },
  ],
  drifting: [
    {
      id: 'seaweed.rip',
      kind: 'seaweed',
      run: { x: 8350, y: 750, w: 800, h: 2900 },
      count: 4,
      size: 220,
    },
  ],

  zones: [
    { id: 'A', zone: { x: 13600, y: 4700, w: 2300, h: 3100 } },
    { id: 'B', zone: { x: 0, y: 0, w: 16000, h: 1780 } },
    { id: 'C', zone: { x: 6900, y: 5400, w: 2000, h: 1700 } },
    { id: 'D', zone: { x: 9600, y: 7300, w: 4300, h: 2350 } },
    { id: 'E', zone: { x: 11300, y: 3200, w: 1500, h: 1300 } },
    { id: 'F', zone: { x: 3800, y: 2800, w: 1800, h: 1500 } },
    { id: 'G', zone: { x: 500, y: 6400, w: 3700, h: 3100 } },
  ],

  exits: [
    { to: 'tidePools', zone: { x: 15910, y: 5400, w: 90, h: 1600 }, back: true, coast: true },
    { to: 'reef', zone: { x: 0, y: 4200, w: 90, h: 1600 }, coast: true },
  ],

  scatter: [
    {
      image: 'pebble',
      zone: { x: 0, y: 1500, w: 16000, h: 8500 },
      count: 420,
      seed: 91,
      size: [10, 28],
    },
    {
      image: 'lagoon.litter.a',
      zone: { x: 0, y: 400, w: 16000, h: 9600 },
      count: 420,
      seed: 92,
      size: [16, 40],
    },
    {
      image: 'lagoon.litter.b',
      zone: { x: 0, y: 400, w: 16000, h: 9600 },
      count: 380,
      seed: 93,
      size: [14, 36],
    },
  ],
};
