import { caveWall } from '../../core/coast/cave';
import { WAVERS, type Round } from '../../core/coast/cucumber';
import { fieldPoints } from '../../core/world/fields';
import { gapToSegment } from '../../core/world/zones';
import {
  boulder,
  clearOf,
  clearOfRocks,
  crevice,
  film,
  goldenFilm,
  lawnGround,
  lawnTurf,
  ledge,
  lobsterHole,
  longSpines,
  turf,
  turned,
  waitingCrack,
} from '../coastParts';
import { CAVE, CUCUMBER, LOBSTER } from '../tuning';
import type { AreaDef, CaveDef, CoverDef, FoodDef, LandmarkDef, ObstacleDef } from './types';

/**
 * The coast after the story. The boulders: rocks as large as houses, with
 * sand between them and caves under some (doc 17, "Rocky coast"; T230 to
 * T232). The map and what is in each zone are in docs/11-world-catalogue.md.
 *
 * The reef is to the right, the blue edge to the left. One body length here is
 * 124 pixels.
 */
const BL = 124;

const SIZE = { w: 18000, h: 12000 };

const SPAWN = { x: 17300, y: 6000 };

/** The caves. The first three open into one another: the way through goes under them. */
const CAVES: CaveDef[] = [
  { x: 9900, y: 5300, r: 690, doors: [0.12, -1.75], image: 'boulders.giant.a', rotation: 0.3 },
  { x: 9000, y: 6050, r: 700, doors: [0.85], image: 'boulders.giant.b', rotation: -0.2 },
  { x: 8100, y: 6750, r: 690, doors: [3.2], image: 'boulders.giant.c', rotation: 0.1 },
  { x: 15000, y: 3300, r: 640, doors: [2.1, -0.5], image: 'boulders.giant.a', rotation: -0.4 },
  { x: 5200, y: 9300, r: 720, doors: [-1.1, 2.9], image: 'boulders.giant.b', rotation: 0.4 },
  { x: 12800, y: 9500, r: 780, doors: [-1.9, 0.25], image: 'boulders.giant.c', rotation: 0 },
  { x: 3000, y: 2800, r: 780, doors: [1.15, -2.5], image: 'boulders.giant.a', rotation: -0.3 },
  { x: 6900, y: 2500, r: 620, doors: [0.8, 3], image: 'boulders.giant.b', rotation: 0.2 },
];
const WALLS: ObstacleDef[] = CAVES.flatMap((cave, index) =>
  caveWall(cave, CAVES, CAVE).map(({ x, y }, stone) =>
    boulder(
      x,
      y,
      CAVE.stone - ((stone * 5 + index) % 3) * 9,
      stone % 2 === 0 ? 'a' : 'b',
      turned(stone),
    ),
  ),
);

/** A lane of open sand from one way out to the other. It goes under the first three caves. */
const LANE = [
  { x: 18000, y: 6000 },
  { x: 16300, y: 6200 },
  { x: 14700, y: 5500 },
  { x: 13000, y: 6200 },
  { x: 11500, y: 5550 },
  { x: 9900, y: 5300 },
  { x: 9000, y: 6050 },
  { x: 8100, y: 6750 },
  { x: 6300, y: 6600 },
  { x: 4500, y: 5700 },
  { x: 2500, y: 6300 },
  { x: 1100, y: 5950 },
  { x: 0, y: 6000 },
];
const offLane = (x: number, y: number): number =>
  Math.min(...LANE.slice(1).map((to, index) => gapToSegment(x, y, LANE[index] ?? to, to)));

/** The octopus's den, at the back of its cave. */
const DEN = { x: 5230, y: 9700 };

/** Two lobsters at the back of one cave, and one in the heart of the three. */
const LOBSTERS = [
  { x: 2560, y: 3130, heading: -0.7 },
  { x: 3400, y: 2380, heading: 2.5 },
  { x: 8830, y: 6480, heading: -1.2 },
];
const HOLES = LOBSTERS.map((one, index) =>
  lobsterHole(`lobster.${index + 1}`, one, Math.round(LOBSTER.width * BL)),
);

/** The sea cucumbers, each creeping round a clearing of its own. The first is by the way in. */
const CUCUMBERS: Round[] = [
  { x: 16100, y: 7300, r: 320, from: -1.4, way: 1 },
  { x: 11500, y: 7700, r: 350, from: 2.3, way: -1 },
  { x: 6200, y: 4300, r: 330, from: 0.6, way: 1 },
  { x: 2100, y: 8300, r: 340, from: -0.4, way: -1 },
  { x: 15000, y: 3300, r: 230, from: 1.1, way: 1 },
];

/** Where the parrotfish sleep: two in a cave, the others in the lee of a great rock. */
const BUBBLES = [
  { x: 12560, y: 9200, heading: 0.5 },
  { x: 13000, y: 9830, heading: 2.9 },
  { x: 14200, y: 7500, heading: -0.6 },
  { x: 11300, y: 3600, heading: 2.4 },
  { x: 4200, y: 7300, heading: 0.9 },
];

const LAWNS = [
  { x: 13000, y: 3900, r: 270 },
  { x: 1700, y: 4600, r: 280 },
  { x: 8500, y: 9300, r: 280 },
];
const WAITING: CoverDef[] = LAWNS.map(waitingCrack);

const PLACED: ObstacleDef[] = [
  // The ends of the edge strips, where the ways in and out are.
  boulder(17880, 5180, 190, 'a', 0.2),
  boulder(17880, 6820, 190, 'b', -0.2),
  boulder(120, 5180, 190, 'b', 0.4),
  boulder(120, 6820, 190, 'a', -0.3),
  ...WALLS,
];

/** Whether a rock or a plant of this radius may stand here: off the edges, and off what has its own place. */
function open(x: number, y: number, r: number): boolean {
  return (
    x > 380 + r &&
    x < SIZE.w - 380 - r &&
    y > 380 + r &&
    y < SIZE.h - 380 - r &&
    clearOf(x, y, [SPAWN], 420 + r) &&
    offLane(x, y) > 210 + r &&
    CAVES.every((cave) => clearOf(x, y, [cave], cave.r + CAVE.stone + 330 + r)) &&
    CUCUMBERS.every((round) =>
      clearOf(x, y, [round], round.r * (1 + WAVERS) + CUCUMBER.width * 0.6 * BL + 60 + r),
    ) &&
    clearOf(x, y, BUBBLES, 400 + r) &&
    LAWNS.every((lawn) => clearOf(x, y, [lawn], lawn.r + 110 + r)) &&
    clearOf(x, y, WAITING, 220 + r)
  );
}

const GIANTS = ['a', 'b', 'c'] as const;

/** Rocks as large as houses, wherever nothing has its own place, with room to swim between any two. */
const giants: ObstacleDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2300,
  gap: 13.4 * BL,
  fits: (x, y) => open(x, y, 480),
}).map(({ x, y }, index) => {
  // As large as its place allows.
  let r = 480;
  while (r < 640 + ((index * 7) % 4) * 20 && open(x, y, r + 20)) r += 20;
  return {
    shape: 'circle',
    x,
    y,
    r,
    image: `boulders.giant.${GIANTS[index % 3] ?? 'a'}`,
    // Turned a little only: the light on it comes from the upper left.
    rotation: turned(index) * 0.8,
  };
});

/** What has rolled down between them. */
const small: ObstacleDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2301,
  gap: 6.4 * BL,
  fits: (x, y) => open(x, y, 170) && clearOfRocks(x, y, giants, 330),
}).map(({ x, y }, index) =>
  boulder(x, y, 105 + ((index * 5) % 6) * 16, index % 3 === 0 ? 'b' : 'a', turned(index)),
);

const ROCKS: ObstacleDef[] = [...PLACED, ...giants, ...small];

/** Room for a shrimp here. */
const free = (x: number, y: number, by: number): boolean =>
  clearOfRocks(x, y, ROCKS, by) && clearOf(x, y, LOBSTERS, 300);

const SHELTERS: CoverDef[] = [
  ...WAITING,
  // In the octopus's cave: three good holes, and none of them good.
  crevice('crevice.den1', DEN.x + 330, DEN.y - 280, 0.5),
  crevice('crevice.den2', DEN.x - 360, DEN.y - 240, -0.5),
  crevice('crevice.den3', DEN.x + 20, DEN.y - 560, 0.1),
  // One in each of the other caves.
  crevice('crevice.cave1', 10220, 5620, 0.4),
  crevice('crevice.cave3', 7820, 7080, -0.7),
  ledge('ledge.cave6', 12420, 9760, 0.2),
  crevice('crevice.cave7', 3330, 3180, 0.9),
  crevice('crevice.cave8', 6660, 2260, -0.4),
];

/** Cracks at the feet of the great rocks, a ledge or an urchin now and then. */
const lee: CoverDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2302,
  gap: 6.2 * BL,
  among: SHELTERS,
  fits: (x, y) => open(x, y, 40) && free(x, y, 80),
}).map(({ x, y }, index): CoverDef => {
  const id = `${index + 1}`;
  if (index % 6 === 4 && free(x, y, 190)) return ledge(`ledge.${id}`, x, y, turned(index));
  if (index % 6 === 1 && free(x, y, 130)) {
    return longSpines(`spines.${id}`, x, y, turned(index) * 6, 180);
  }
  return crevice(`crevice.${id}`, x, y, turned(index) * 2);
});

const COVER: CoverDef[] = [...SHELTERS, ...lee];

/** Turf where the light falls, film in the shade, golden film on the sand. Little grows in the caves. */
const grazing: FoodDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2303,
  gap: 6 * BL,
  fits: (x, y) => open(x, y, -30) && free(x, y, 80) && clearOf(x, y, COVER, 260),
}).map(({ x, y }, index) => {
  const id = `${index + 1}`;
  if (index % 3 === 0) return turf(`turf.${id}`, x, y, 200, turned(index) * 4);
  if (index % 3 === 1) return film(`film.${id}`, x, y, 200, turned(index) * 3);
  return goldenFilm(`gold.${id}`, x, y, 220, turned(index) * 3);
});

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

export const boulders: AreaDef = {
  id: 'boulders',
  size: SIZE,
  bodyLengthPx: BL,
  ground: 'pools.bed',
  groundPatches: [
    ...LAWNS.map(lawnGround),
    // Bare rock under the caves.
    ...CAVES.map(({ x, y, r }) => ({
      image: 'pools.rock',
      zone: { x: x - r, y: y - r, w: 2 * r, h: 2 * r },
      feather: 260,
    })),
  ],
  spawn: { ...SPAWN, heading: Math.PI },
  light: { dapple: 'light.caustics', dappleStrength: 0.34 },
  sky: 1,
  dayCycle: true,
  sand: true,
  threats: ['fish'],
  music: 'music.lagoon',
  ambience: 'amb.sea',

  walls: [
    { image: 'lagoon.reef', side: 'top', from: 0, to: 18000, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 0, to: 5200, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 6800, to: 12000, depth: 240 },
    { image: 'lagoon.reef', side: 'bottom', from: 0, to: 18000, depth: 240 },
    { image: 'lagoon.reef', side: 'left', from: 0, to: 5200, depth: 240 },
    { image: 'lagoon.reef', side: 'left', from: 6800, to: 12000, depth: 240 },
  ],

  obstacles: ROCKS,
  blocks: HOLES.map((hole) => hole.block),
  cover: COVER,
  food: [
    ...LAWNS.flatMap(lawnTurf),
    ...grazing,
    film('film.cave1', 9560, 5120, 180),
    film('film.cave5', 5420, 9020, 180, 0.7),
    film('film.cave6', 13250, 9330, 190, 1.4),
    film('film.cave8', 7100, 2720, 180, 2.2),
  ],

  coast: {
    caves: CAVES,
    cucumbers: CUCUMBERS,
    bubbles: BUBBLES,
    gardeners: LAWNS,
    dens: [{ x: DEN.x, y: DEN.y + 6 }],
    lobsters: LOBSTERS,
  },

  landmarks: [
    {
      id: 'den',
      image: 'pools.den',
      ...DEN,
      width: 440,
      layer: 'ground',
      discovery: 'thing.den',
    },
    ...HOLES.map((hole) => hole.landmark),
    star('a', 16700, 5700, 170, 0.3),
    star('c', 11180, 5880, 180, -0.4),
    star('g', 3200, 6120, 170, 0.6),
  ],

  creatures: [
    { id: 'hermit.a', kind: 'hermitCrab', x: 16700, y: 6330, heading: 2.7 },
    { id: 'hermit.b', kind: 'hermitCrab', x: 12700, y: 5900, heading: 0.5 },
    { id: 'hermit.c', kind: 'hermitCrab', x: 9250, y: 5750, heading: -2.4 },
    { id: 'hermit.g', kind: 'hermitCrab', x: 2560, y: 6330, heading: 1.2 },
    { id: 'fish.a', kind: 'smallFish', x: 16200, y: 5900, heading: 2.9, count: 24 },
    { id: 'fish.b', kind: 'smallFish', x: 13400, y: 5700, heading: 0.4, count: 30 },
    { id: 'fish.c', kind: 'smallFish', x: 6500, y: 6300, heading: 1.2, count: 28 },
    { id: 'fish.d', kind: 'smallFish', x: 2150, y: 6240, heading: -0.6, count: 30 },
  ],

  shrimp: [
    { id: 'nacre', who: 'nacre', x: 17380, y: 5760, heading: 2.9 },
    { id: 'brise', who: 'brise', x: 17060, y: 6240, heading: 3.4 },
    { id: 'ecume', who: 'ecume', x: 17480, y: 6260, heading: 3.0 },
    { id: 'young.1', who: 'young', x: 16960, y: 5860, heading: 2.7 },
    { id: 'young.2', who: 'young', x: 16820, y: 6100, heading: 3.6 },
    { id: 'young.3', who: 'young', x: 17180, y: 6460, heading: 3.1 },
  ],

  shedShells: [
    { id: 'shell.b', x: 15250, y: 3650, heading: 0.4 },
    { id: 'shell.c', x: 8350, y: 6450, heading: 2.1 },
  ],

  zones: [
    { id: 'A', zone: { x: 15600, y: 5000, w: 2300, h: 3100 } },
    { id: 'B', zone: { x: 12200, y: 2500, w: 3600, h: 2100 } },
    { id: 'C', zone: { x: 7300, y: 4500, w: 3400, h: 3100 } },
    { id: 'D', zone: { x: 11900, y: 8600, w: 1800, h: 1800 } },
    { id: 'E', zone: { x: 4400, y: 8500, w: 1700, h: 1700 } },
    { id: 'G', zone: { x: 2100, y: 1900, w: 5500, h: 1800 } },
  ],

  exits: [
    { to: 'reef', zone: { x: 17910, y: 5200, w: 90, h: 1600 }, back: true, coast: true },
    { to: 'blueEdge', zone: { x: 0, y: 5200, w: 90, h: 1600 }, coast: true },
  ],

  scatter: [
    {
      image: 'pebble',
      zone: { x: 0, y: 300, w: 18000, h: 11400 },
      count: 700,
      seed: 231,
      size: [12, 44],
    },
    {
      image: 'reef.rubble',
      zone: { x: 0, y: 300, w: 18000, h: 11400 },
      count: 260,
      seed: 232,
      size: [20, 46],
    },
    {
      image: 'reef.crust.a',
      zone: { x: 0, y: 300, w: 18000, h: 11400 },
      count: 60,
      seed: 233,
      size: [40, 110],
    },
    {
      image: 'lagoon.litter.a',
      zone: { x: 0, y: 300, w: 18000, h: 11400 },
      count: 260,
      seed: 234,
      size: [16, 40],
    },
  ],
};
