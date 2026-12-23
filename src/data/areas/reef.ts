import type { Obstacle } from '../../core/movement/collision';
import { fieldPoints } from '../../core/world/fields';
import { gapToSegment } from '../../core/world/zones';
import {
  boulder,
  clearOf,
  clearOfRocks,
  crevice,
  film,
  goldenFilm,
  ledge,
  lobsterHole,
  longSpines,
  seaFan,
  turf,
  turned,
} from '../coastParts';
import { LOBSTER } from '../tuning';
import type { AreaDef, CoverDef, FoodDef, LandmarkDef, ObstacleDef } from './types';

/**
 * The coast after the story. The reef: heads of coral on rock, close together,
 * with someone in every hole (doc 17, "Rocky coast"; T226 to T228). The map
 * and what is in each zone are in docs/11-world-catalogue.md.
 *
 * The cove is to the right, the boulders to the left. One body length here is
 * 124 pixels.
 */
const BL = 124;

const SIZE = { w: 18000, h: 10000 };

const SPAWN = { x: 17300, y: 5000 };

/** Zone B, and one here and there: a gardener fish's lawn, the best grazing on the reef. */
const LAWNS = [
  { x: 14500, y: 2100, r: 270 },
  { x: 12500, y: 3300, r: 300 },
  { x: 9500, y: 1700, r: 270 },
  { x: 5300, y: 3500, r: 290 },
  { x: 2100, y: 3000, r: 260 },
  { x: 8700, y: 8300, r: 280 },
];

/** A crack beside each lawn, close enough to wait in for the fish to go. */
const WAITING: CoverDef[] = LAWNS.map(({ x, y, r }, index) => {
  const side = index % 2 === 0 ? 1 : -1;
  return crevice(`crevice.lawn.${index + 1}`, x + side * (r + 200), y + 90, side);
});

/** Zone F: the octopus's den, and the open floor round it. */
const DEN = { x: 4900, y: 6300 };

/** Zone C: open sand, where the hunting fish passes and the urchins stand. */
const FLAT = { x: 11600, y: 6300, w: 3700, h: 3000 };

/** A lane of bare coral sand that winds from one way out to the other, so that nobody is lost. */
const LANE = [
  { x: 18000, y: 5000 },
  { x: 15900, y: 4960 },
  { x: 14200, y: 5400 },
  { x: 12500, y: 5100 },
  { x: 11200, y: 5350 },
  { x: 9600, y: 5080 },
  { x: 8700, y: 5560 },
  { x: 7000, y: 5700 },
  { x: 5800, y: 5150 },
  { x: 3600, y: 5250 },
  { x: 1900, y: 4850 },
  { x: 0, y: 5000 },
];
const offLane = (x: number, y: number): number =>
  Math.min(...LANE.slice(1).map((to, index) => gapToSegment(x, y, LANE[index] ?? to, to)));

/** Where the reef's rock shows through the sand: above the lane, and below it on either side of the flat. */
const ROCKY = [
  { x: 200, y: 400, w: 17600, h: 4000 },
  { x: 200, y: 6000, w: 11000, h: 3600 },
  { x: 15700, y: 6000, w: 2000, h: 3600 },
];

/** Zone E: the holes along the reef's top edge. The last is in the heart of the reef. */
const LOBSTERS = [
  { x: 7050, y: 1050, heading: 1.75 },
  { x: 5000, y: 900, heading: 1.4 },
  { x: 3150, y: 1250, heading: 1.1 },
  { x: 9900, y: 5450, heading: 0.35 },
];
const HOLES = LOBSTERS.map((one, index) =>
  lobsterHole(`lobster.${index + 1}`, one, Math.round(LOBSTER.width * BL)),
);

const CORALS = ['a', 'b', 'c'] as const;

function coral(x: number, y: number, r: number, which: (typeof CORALS)[number]): ObstacleDef {
  return { shape: 'circle', x, y, r, image: `reef.coral.${which}` };
}

const PLACED: ObstacleDef[] = [
  // The ends of the edge strips, where the way in is.
  boulder(17880, 4180, 190, 'a', 0.2),
  boulder(17880, 5820, 190, 'b', -0.2),
  // Zone A: the first heads, one of each.
  coral(16420, 4380, 200, 'b'),
  coral(16060, 5480, 230, 'a'),
  coral(16700, 6180, 170, 'c'),
  // Zone D: the great heads at the heart of the reef.
  coral(9080, 4180, 330, 'a'),
  coral(8120, 5000, 300, 'c'),
  coral(9060, 6240, 310, 'b'),
  coral(10180, 3900, 260, 'b'),
  coral(7900, 6560, 270, 'a'),
  coral(10620, 6420, 280, 'c'),
];

const inFlat = (x: number, y: number): boolean =>
  x > FLAT.x && x < FLAT.x + FLAT.w && y > FLAT.y && y < FLAT.y + FLAT.h;

const offLawns = (x: number, y: number, by: number): boolean =>
  LAWNS.every((lawn) => clearOf(x, y, [lawn], lawn.r + by));

/** Off the edges, the ways in and out, and what has its own place. */
function open(x: number, y: number, clear: number): boolean {
  return (
    x > 480 &&
    x < SIZE.w - 480 &&
    y > 500 &&
    y < SIZE.h - 500 &&
    clearOf(x, y, [SPAWN], 620 + clear) &&
    offLane(x, y) > 200 + clear &&
    clearOf(x, y, [DEN], 680 + clear) &&
    offLawns(x, y, 90 + clear) &&
    clearOf(x, y, WAITING, 220 + clear) &&
    clearOf(x, y, LOBSTERS, 470 + clear) &&
    clearOfRocks(x, y, PLACED, 150 + clear)
  );
}

/** Heads of coral wherever nothing has its own place: large ones first, then small ones between. */
const large = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2260,
  gap: 7.6 * BL,
  fits: (x, y) => open(x, y, 200) && !inFlat(x, y),
}).map(({ x, y }, index) =>
  coral(x, y, 185 + ((index * 7) % 5) * 17, CORALS[(index * 5) % 3] ?? 'a'),
);
const small = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2261,
  gap: 4.4 * BL,
  fits: (x, y) => open(x, y, 100) && !inFlat(x, y) && clearOfRocks(x, y, large, 245),
}).map(({ x, y }, index) =>
  index % 4 === 3
    ? boulder(x, y, 92 + ((index * 3) % 4) * 9, index % 8 === 3 ? 'a' : 'b', turned(index) * 2)
    : coral(x, y, 86 + ((index * 5) % 4) * 11, CORALS[(index * 7) % 3] ?? 'b'),
);

const ROCKS: ObstacleDef[] = [...PLACED, ...large, ...small];
const BLOCKS: Obstacle[] = HOLES.map((hole) => hole.block);

/** Room for a shrimp here: clear of every rock and of the lobsters' slabs. */
const free = (x: number, y: number, by: number): boolean =>
  clearOfRocks(x, y, ROCKS, by) && clearOf(x, y, LOBSTERS, 300);

const SHELTERS: CoverDef[] = [
  crevice('crevice.a', 16360, 4720, 0.3),
  ...WAITING,
  // Zone F: four good holes close to the den, and none of them good.
  crevice('crevice.f1', DEN.x + 400, DEN.y + 250, 0.5),
  crevice('crevice.f2', DEN.x - 450, DEN.y + 120, -0.3),
  ledge('ledge.f', DEN.x + 60, DEN.y + 520, 0.1),
  crevice('crevice.f3', DEN.x + 330, DEN.y - 330, -0.6),
];

/** Zone C: urchins in twos and threes, never far from one another. */
const urchins: CoverDef[] = fieldPoints({
  zone: FLAT,
  seed: 2262,
  gap: 4.6 * BL,
  fits: (x, y) => free(x, y, 110),
}).map(({ x, y }, index) =>
  longSpines(`spines.${index + 1}`, x, y, turned(index) * 6, 175 + (index % 4) * 14),
);

/** Fans, cracks and an urchin now and then, in the lee of the coral. Fans crowd the far end (zone G). */
const lee: CoverDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2263,
  gap: 6 * BL,
  among: SHELTERS,
  fits: (x, y) => open(x, y, -60) && !inFlat(x, y) && free(x, y, 70) && offLawns(x, y, 230),
}).map(({ x, y }, index): CoverDef => {
  const fans = x < 3400 && y > 5200;
  const id = `${index + 1}`;
  if (fans || index % 3 === 0) {
    return seaFan(`fan.${id}`, x, y, index % 2 === 0 ? 'a' : 'b', turned(index) * 0.7, 190);
  }
  if (index % 5 === 1) return longSpines(`spines.lee.${id}`, x, y, turned(index) * 6, 175);
  return crevice(`crevice.${id}`, x, y, turned(index));
});

const COVER: CoverDef[] = [...SHELTERS, ...urchins, ...lee];

/** A lawn: turf edge to edge, seven patches of it laid over one another so that no edge shows inside. */
const lawns: FoodDef[] = LAWNS.flatMap((lawn, index) =>
  Array.from({ length: 7 }, (_, patch) => {
    const angle = (patch / 6) * Math.PI * 2 + index * 1.3 + ((patch * 5) % 3) * 0.16;
    const away = patch === 6 ? 0 : lawn.r * (0.46 + ((patch * 3) % 4) * 0.07);
    return turf(
      `turf.lawn.${index + 1}.${patch + 1}`,
      Math.round(lawn.x + Math.cos(angle) * away),
      Math.round(lawn.y + Math.sin(angle) * away),
      Math.round(lawn.r * (1.02 + ((patch * 7 + index) % 5) * 0.06)),
      angle * 2.7,
    );
  }),
);

/** Turf, film and golden film wherever there is a bare place between the heads. */
const grazing: FoodDef[] = fieldPoints({
  zone: { x: 0, y: 0, ...SIZE },
  seed: 2264,
  gap: 5.4 * BL,
  fits: (x, y) => open(x, y, -40) && free(x, y, 75) && clearOf(x, y, COVER, 250),
}).map(({ x, y }, index) => {
  const id = `${index + 1}`;
  if (inFlat(x, y)) return goldenFilm(`gold.${id}`, x, y, 220, turned(index) * 3);
  if (index % 3 === 0) return turf(`turf.${id}`, x, y, 190, turned(index) * 4);
  if (index % 3 === 1) return film(`film.${id}`, x, y, 200, turned(index) * 3);
  return goldenFilm(`gold.${id}`, x, y, 210, turned(index) * 3);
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

export const reef: AreaDef = {
  id: 'reef',
  size: SIZE,
  bodyLengthPx: BL,
  ground: 'reef.bed',
  // The lawns grow on bare rock.
  groundPatches: LAWNS.map(({ x, y, r }) => ({
    image: 'pools.rock',
    zone: { x: x - r - 130, y: y - r - 130, w: 2 * r + 260, h: 2 * r + 260 },
    feather: 170,
  })),
  spawn: { ...SPAWN, heading: Math.PI },
  light: { dapple: 'light.caustics', dappleStrength: 0.38 },
  sky: 1,
  dayCycle: true,
  sand: true,
  threats: ['fish'],
  music: 'music.lagoon',
  ambience: 'amb.sea',

  walls: [
    { image: 'lagoon.reef', side: 'top', from: 0, to: 18000, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 0, to: 4200, depth: 240 },
    { image: 'lagoon.reef', side: 'right', from: 5800, to: 10000, depth: 240 },
    { image: 'lagoon.reef', side: 'bottom', from: 0, to: 18000, depth: 240 },
    { image: 'lagoon.reef', side: 'left', from: 0, to: 10000, depth: 240 },
  ],

  obstacles: ROCKS,
  blocks: BLOCKS,
  cover: COVER,
  food: [...lawns, ...grazing],

  coast: {
    gardeners: LAWNS,
    // The mouth is a little below the middle of its picture.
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
    star('a', 17000, 5600, 170, 0.3),
    star('c', 13500, 6000, 180, -0.4),
    star('f', 5900, 7300, 170, 0.6),
  ],

  creatures: [
    { id: 'hermit.a', kind: 'hermitCrab', x: 16500, y: 5000, heading: 2.7 },
    { id: 'hermit.c', kind: 'hermitCrab', x: 13400, y: 7700, heading: 0.5 },
    { id: 'hermit.f', kind: 'hermitCrab', x: 5350, y: 6950, heading: -2.4 },
    { id: 'snail.f', kind: 'snail', x: 4300, y: 6900, heading: 0.8 },
    { id: 'fish.a', kind: 'smallFish', x: 16300, y: 4880, heading: 2.9, count: 26 },
    { id: 'fish.b', kind: 'smallFish', x: 13500, y: 2600, heading: 0.4, count: 30 },
    { id: 'fish.d', kind: 'smallFish', x: 8700, y: 5450, heading: 1.2, count: 34 },
    { id: 'fish.d2', kind: 'smallFish', x: 9450, y: 4800, heading: -0.6, count: 24 },
    { id: 'fish.e', kind: 'smallFish', x: 6000, y: 1900, heading: 3, count: 28 },
    { id: 'fish.g', kind: 'smallFish', x: 1700, y: 7400, heading: 0.2, count: 30 },
  ],

  shrimp: [
    { id: 'nacre', who: 'nacre', x: 17380, y: 4760, heading: 2.9 },
    { id: 'brise', who: 'brise', x: 17060, y: 5240, heading: 3.4 },
    { id: 'ecume', who: 'ecume', x: 17480, y: 5260, heading: 3.0 },
    { id: 'young.1', who: 'young', x: 16960, y: 4860, heading: 2.7 },
    { id: 'young.2', who: 'young', x: 16820, y: 5100, heading: 3.6 },
    { id: 'young.3', who: 'young', x: 17180, y: 5460, heading: 3.1 },
  ],

  shedShells: [
    { id: 'shell.c', x: 14300, y: 8000, heading: 0.4 },
    { id: 'shell.f', x: 5400, y: 5560, heading: 2.1 },
  ],

  zones: [
    { id: 'A', zone: { x: 15800, y: 4000, w: 2100, h: 2400 } },
    { id: 'B', zone: { x: 11600, y: 900, w: 3700, h: 3400 } },
    { id: 'C', zone: FLAT },
    { id: 'D', zone: { x: 7400, y: 3300, w: 3700, h: 3900 } },
    { id: 'E', zone: { x: 2500, y: 500, w: 5400, h: 1900 } },
    { id: 'F', zone: { x: 4000, y: 5400, w: 1900, h: 1900 } },
    { id: 'G', zone: { x: 300, y: 5200, w: 3100, h: 4400 } },
  ],

  exits: [{ to: 'cove', zone: { x: 17910, y: 4200, w: 90, h: 1600 }, back: true, coast: true }],

  scatter: [
    // The reef's own rock comes through the sand on both sides of the lane, not on the flat.
    ...ROCKY.map((zone, index) => ({
      image: 'reef.pavement',
      zone,
      count: Math.round((zone.w * zone.h) / 480000),
      seed: 951 + index,
      size: [520, 1080] as [number, number],
    })),
    {
      image: 'reef.rubble',
      zone: { x: 0, y: 300, w: 18000, h: 9400 },
      count: 560,
      seed: 95,
      size: [22, 54],
    },
    ...ROCKY.flatMap((zone, index) =>
      (['reef.crust.a', 'reef.crust.b'] as const).map((image, which) => ({
        image,
        zone,
        count: Math.round((zone.w * zone.h) / 620000),
        seed: 961 + index * 2 + which,
        size: [44, 150] as [number, number],
      })),
    ),
    {
      image: 'pebble',
      zone: { x: 0, y: 300, w: 18000, h: 9400 },
      count: 380,
      seed: 98,
      size: [10, 30],
    },
  ],
};
