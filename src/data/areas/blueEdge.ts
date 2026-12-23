import { overBed } from '../../core/movement/openWater';
import { fieldPoints } from '../../core/world/fields';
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
  seaFan,
  turf,
  turned,
  waitingCrack,
} from '../coastParts';
import type { AreaDef, CoverDef, FoodDef, LandmarkDef, ObstacleDef, SeaBedDef } from './types';

/**
 * The coast after the story. The blue edge: the shelf ends at a canyon, and
 * cold green water wells up from it (doc 17, "Rocky coast"; T233, T234). The
 * map and what is in each zone are in docs/11-world-catalogue.md.
 *
 * The boulders are to the right. Across the deep, at the top, lies the open
 * sea. One body length here is 124 pixels.
 */
const BL = 124;

const SIZE = { w: 14000, h: 12000 };

const SPAWN = { x: 13300, y: 6000 };

/** The shelf on the right, its rim running in and out, and three tops of rock that stand alone in the deep. */
const BED: SeaBedDef = {
  zone: { x: 10000, y: 0, w: 4000, h: 12000 },
  lobes: [
    { x: 9500, y: 900, r: 1150 },
    { x: 9100, y: 3900, r: 950 },
    { x: 9700, y: 5900, r: 800 },
    { x: 8700, y: 7900, r: 1000 },
    { x: 7500, y: 8500, r: 760 },
    { x: 9500, y: 11000, r: 1250 },
    // Zone D: the high top, where everything grows.
    { x: 3500, y: 4300, r: 900 },
    { x: 4300, y: 3700, r: 620 },
    // Zone E: the small one, and a stone's top on the way to it.
    { x: 4300, y: 9700, r: 620 },
    { x: 6000, y: 6300, r: 360 },
  ],
  fade: 420,
  image: 'pools.bed',
  water: '#0A2E6E',
  cliff: '#1C3038',
};
const onBed = (x: number, y: number, by = 0): boolean =>
  // As far inside as `by`: look that far each way.
  [
    [0, 0],
    [by, 0],
    [-by, 0],
    [0, by],
    [0, -by],
  ].every(([dx = 0, dy = 0]) => overBed(BED, x + dx, y + dy) === 1);

/** Where the cold water comes up: in the bays of the rim, and beside the high top. */
const WELLS = [
  { x: 7700, y: 2400, r: 1150 },
  { x: 7700, y: 6100, r: 1100 },
  { x: 6700, y: 10300, r: 1150 },
  { x: 2100, y: 3300, r: 1000 },
];

const LAWNS = [
  { x: 11900, y: 3000, r: 280 },
  { x: 11500, y: 9300, r: 270 },
  { x: 3350, y: 4500, r: 260 },
];
const WAITING: CoverDef[] = LAWNS.map(waitingCrack);

const giant = (
  x: number,
  y: number,
  r: number,
  which: 'a' | 'b' | 'c',
  rotation = 0,
): ObstacleDef => ({ shape: 'circle', x, y, r, image: `boulders.giant.${which}`, rotation });

const PLACED: ObstacleDef[] = [
  // The ends of the edge strips.
  boulder(13880, 5180, 190, 'a', 0.2),
  boulder(13880, 6820, 190, 'b', -0.2),
  boulder(9820, 130, 200, 'a', 0.3),
  boulder(9820, 11870, 200, 'b', -0.3),
  // The last of the great rocks, some of them at the very rim.
  giant(12300, 1500, 560, 'a', 0.2),
  giant(9960, 2340, 430, 'b', -0.3),
  giant(10900, 4500, 480, 'c', 0.1),
  giant(12700, 8400, 540, 'b', 0.3),
  giant(10300, 7300, 460, 'a', -0.2),
  giant(9800, 9400, 420, 'c', 0.2),
  giant(12200, 10800, 520, 'a', -0.1),
];

/** Ledges at the rim, over the deep: the last shelter there is. */
const ledges: CoverDef[] = (
  [
    [8420, 3500, 0.2],
    [9120, 5500, -0.2],
    [8000, 7450, 0.1],
    [7000, 8450, -0.1],
    [8560, 10300, 0.3],
    [4550, 3600, 0.1],
    [4380, 9560, -0.2],
  ] as const
).map(([x, y, rotation], index) => ledge(`ledge.${index + 1}`, x, y, rotation));

/** On the bed, off the edges and off what has its own place. */
function open(x: number, y: number, clear: number): boolean {
  return (
    x < SIZE.w - 420 &&
    y > 420 &&
    y < SIZE.h - 420 &&
    onBed(x, y, clear * 0.6) &&
    clearOf(x, y, [SPAWN], 520 + clear) &&
    // The way in stays clear as far as the rim.
    !(x > 9900 && Math.abs(y - 6000) < 260 + clear) &&
    LAWNS.every((lawn) => clearOf(x, y, [lawn], lawn.r + 90 + clear)) &&
    clearOf(x, y, [...WAITING, ...ledges], 280 + clear) &&
    clearOfRocks(x, y, PLACED, 140 + clear)
  );
}

const small: ObstacleDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2330,
  gap: 6.8 * BL,
  fits: (x, y) => open(x, y, 130),
}).map(({ x, y }, index) =>
  boulder(x, y, 100 + ((index * 5) % 6) * 15, index % 2 === 0 ? 'a' : 'b', turned(index)),
);

const ROCKS: ObstacleDef[] = [...PLACED, ...small];

const free = (x: number, y: number, by: number): boolean => clearOfRocks(x, y, ROCKS, by);

/** Near the rim, where the cold water comes over it. */
const byRim = (x: number, y: number): boolean => x < 10300 || !onBed(x, y, 900);

/** Fans along the rim, bent over by the water, and cracks further in. */
const lee: CoverDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2331,
  gap: 5.4 * BL,
  among: [...WAITING, ...ledges],
  fits: (x, y) => open(x, y, 30) && free(x, y, 90),
}).map(({ x, y }, index): CoverDef => {
  const id = `${index + 1}`;
  if (byRim(x, y) && index % 3 !== 0) {
    return seaFan(`fan.${id}`, x, y, index % 2 === 0 ? 'a' : 'b', turned(index) * 0.7, 185);
  }
  return crevice(`crevice.${id}`, x, y, turned(index) * 2);
});

const COVER: CoverDef[] = [...WAITING, ...ledges, ...lee];

/** The water that comes up feeds the algae: they grow twice as close along the rim. */
const grazing: FoodDef[] = (['rim', 'shelf'] as const)
  .flatMap((part) =>
    fieldPoints({
      zone: { x: 0, y: 0, ...SIZE },
      seed: part === 'rim' ? 2332 : 2333,
      gap: (part === 'rim' ? 3.4 : 6.6) * BL,
      fits: (x, y) =>
        byRim(x, y) === (part === 'rim') &&
        open(x, y, -40) &&
        free(x, y, 70) &&
        clearOf(x, y, COVER, 240),
    }),
  )
  .map(({ x, y }, index) => {
    const id = `${index + 1}`;
    if (index % 3 === 0) return turf(`turf.${id}`, x, y, 210, turned(index) * 4);
    if (index % 3 === 1) return film(`film.${id}`, x, y, 210, turned(index) * 3);
    return goldenFilm(`gold.${id}`, x, y, 230, turned(index) * 3);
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

export const blueEdge: AreaDef = {
  id: 'blueEdge',
  size: SIZE,
  bodyLengthPx: BL,
  ground: 'sea.blue',
  bed: BED,
  washes: [
    { image: 'sea.deep', x: 1500, y: 7300, width: 9000 },
    { image: 'sea.deep', x: 5800, y: 1500, width: 5200 },
  ],
  groundPatches: LAWNS.map(lawnGround),
  spawn: { ...SPAWN, heading: Math.PI },
  light: { dapple: 'light.caustics', dappleStrength: 0.16, murk: 'channel.murk' },
  sky: 0.6,
  dayCycle: true,
  sand: true,
  snow: 'rises',
  threats: ['fish'],
  music: 'music.lagoon',
  ambience: 'amb.sea',

  walls: [
    { image: 'lagoon.reef', side: 'top', from: 9800, to: 14000, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 0, to: 5200, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 6800, to: 12000, depth: 240 },
    { image: 'lagoon.reef', side: 'bottom', from: 9800, to: 14000, depth: 240 },
  ],

  obstacles: ROCKS,
  cover: COVER,
  food: [...LAWNS.flatMap(lawnTurf), ...grazing],

  coast: {
    wells: WELLS,
    gardeners: LAWNS,
    // Over the deep, far from the shelf.
    farCall: { x: 0, y: 0, w: 6200, h: 12000 },
  },

  landmarks: [star('a', 12700, 5900, 170, 0.3), star('d', 3900, 4050, 180, -0.4)],

  creatures: [
    { id: 'hermit.a', kind: 'hermitCrab', x: 12500, y: 6150, heading: 2.7 },
    { id: 'hermit.b', kind: 'hermitCrab', x: 10500, y: 5880, heading: 0.5 },
    { id: 'fish.a', kind: 'smallFish', x: 11600, y: 6050, heading: 2.9, count: 28 },
    { id: 'fish.b', kind: 'smallFish', x: 8300, y: 2700, heading: 1.4, count: 44 },
    { id: 'fish.c', kind: 'smallFish', x: 8500, y: 6100, heading: -1.2, count: 44 },
    { id: 'fish.d', kind: 'smallFish', x: 7600, y: 9700, heading: 0.4, count: 40 },
    { id: 'fish.e', kind: 'smallFish', x: 2600, y: 3500, heading: 2, count: 40 },
  ],

  shrimp: [
    { id: 'nacre', who: 'nacre', x: 13380, y: 5760, heading: 2.9 },
    { id: 'brise', who: 'brise', x: 13060, y: 6240, heading: 3.4 },
    { id: 'ecume', who: 'ecume', x: 13480, y: 6260, heading: 3.0 },
    { id: 'young.1', who: 'young', x: 12960, y: 5860, heading: 2.7 },
    { id: 'young.2', who: 'young', x: 12820, y: 6100, heading: 3.6 },
    { id: 'young.3', who: 'young', x: 13180, y: 6460, heading: 3.1 },
  ],

  zones: [
    { id: 'A', zone: { x: 11600, y: 5000, w: 2300, h: 2000 } },
    { id: 'B', zone: { x: 7400, y: 1800, w: 2400, h: 9400 } },
    { id: 'C', zone: { x: 0, y: 0, w: 6200, h: 12000 } },
    { id: 'D', zone: { x: 2500, y: 3000, w: 2500, h: 2300 } },
    { id: 'E', zone: { x: 3600, y: 9000, w: 1400, h: 1400 } },
  ],

  exits: [
    { to: 'boulders', zone: { x: 13910, y: 5200, w: 90, h: 1600 }, back: true, coast: true },
    // Across the deep, the water of the open sea.
    { to: 'openSea', zone: { x: 1400, y: 0, w: 3600, h: 90 }, coast: true },
  ],

  scatter: [
    {
      image: 'pebble',
      zone: { x: 10100, y: 300, w: 3800, h: 11400 },
      count: 260,
      seed: 241,
      size: [12, 40],
    },
    {
      image: 'reef.rubble',
      zone: { x: 10100, y: 300, w: 3800, h: 11400 },
      count: 140,
      seed: 242,
      size: [20, 46],
    },
    {
      image: 'reef.crust.b',
      zone: { x: 3000, y: 3800, w: 1100, h: 1000 },
      count: 14,
      seed: 243,
      size: [50, 130],
    },
    {
      image: 'reef.crust.a',
      zone: { x: 8300, y: 7200, w: 900, h: 1300 },
      count: 14,
      seed: 244,
      size: [50, 130],
    },
  ],
};
