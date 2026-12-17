import { seededRandom, seedOf } from '../../core/random';
import type { AreaDef, CurrentDef, FoodDef } from './types';

/**
 * The other life's pond (doc 18, level 4; doc 11, "The other life"; T50): an
 * intensive pond, square, lined with black plastic, about 0.5 ha. At 124 px a
 * BL it is far larger than any screen; the banks are reached only by
 * swimming far. The water is opaque green and the eye crosses 3 BL of it.
 * No rock, root, leaf or seagrass: nothing here is a hiding place.
 *
 * Part 4 of release 1.1 (T155): the banks under the same plastic, a paddle
 * wheel in the middle of each side driving the water slowly round, the
 * sludge where it is slowest, in the middle, and the film on the liner
 * everywhere else. The strangers are not data: `PondCrowd` makes them round
 * the view. The nights (T156) are the pond's `dayCycle`; the gate (T157)
 * is in the bottom bank.
 */

const BL = 124;
const SIZE = 12000;
/** How far the banks reach in: straight, under the plastic, solid to the shrimp. */
const BANK = 560;
/** The band of water the wheels drive round, from each edge. Inside it the water is still. */
const BAND = 3400;
/** Pixels a second: the slow current round the pond, and the push near a wheel. */
const ROUND = 16;
const PUSH = 30;
const MIDDLE = SIZE / 2;
const SLUDGE = { x: MIDDLE, y: MIDDLE, r: 1300 };

/**
 * The gate (T157): in the bottom bank, toward the channel, which runs past
 * outside, as the pond seen from the channel has it. Away from the wheel on
 * that side. Its mouth is at the bank's foot.
 */
const GATE = { x: 4000, y: SIZE - BANK };

/** One wheel in the middle of each side, each driving the water on, clockwise. */
const WHEELS = [
  { x: 4000, y: BAND / 2, heading: 0 },
  { x: SIZE - BAND / 2, y: 4000, heading: Math.PI / 2 },
  { x: SIZE - 4000, y: SIZE - BAND / 2, heading: Math.PI },
  { x: BAND / 2, y: SIZE - 4000, heading: -Math.PI / 2 },
];

/** The water going round: four bands laid like a pinwheel, none over another, and a push past each wheel. */
function currents(): CurrentDef[] {
  const round: CurrentDef[] = [
    { zone: { x: 0, y: 0, w: SIZE - BAND, h: BAND }, vx: ROUND, vy: 0 },
    { zone: { x: SIZE - BAND, y: 0, w: BAND, h: SIZE - BAND }, vx: 0, vy: ROUND },
    { zone: { x: BAND, y: SIZE - BAND, w: SIZE - BAND, h: BAND }, vx: -ROUND, vy: 0 },
    { zone: { x: 0, y: BAND, w: BAND, h: SIZE - BAND }, vx: 0, vy: -ROUND },
  ];
  // Just past each wheel, where its paddles push, the water runs faster.
  const along = 20 * BL;
  const across = 16 * BL;
  const pushes = WHEELS.map((wheel): CurrentDef => {
    const vx = Math.round(Math.cos(wheel.heading) * PUSH);
    const vy = Math.round(Math.sin(wheel.heading) * PUSH);
    const flat = vy === 0;
    const w = flat ? along : across;
    const h = flat ? across : along;
    const x = vx > 0 ? wheel.x - 3 * BL : vx < 0 ? wheel.x + 3 * BL - w : wheel.x - w / 2;
    const y = vy > 0 ? wheel.y - 3 * BL : vy < 0 ? wheel.y + 3 * BL - h : wheel.y - h / 2;
    return { zone: { x, y, w, h }, vx, vy };
  });
  return [...round, ...pushes];
}

/**
 * The film on the liner (T151: periphyton grows on plastic left in ponds),
 * a patch about every 5 BL, none on the sludge and none against the banks.
 * Seeded, so the pond is the same every time.
 */
function film(): FoodDef[] {
  const random = seededRandom(seedOf('pond:film'));
  const step = 5 * BL;
  const margin = BANK + 1.5 * BL;
  const foods: FoodDef[] = [];
  for (let y = margin; y <= SIZE - margin; y += step) {
    for (let x = margin; x <= SIZE - margin; x += step) {
      const fx = x + (random() - 0.5) * step * 0.7;
      const fy = y + (random() - 0.5) * step * 0.7;
      const size = 180 + random() * 90;
      const rotation = (random() - 0.5) * 1;
      if (Math.hypot(fx - SLUDGE.x, fy - SLUDGE.y) < SLUDGE.r + size) continue;
      if (Math.min(fx, fy, SIZE - fx, SIZE - fy) < margin) continue;
      foods.push({
        id: `film.pond.${foods.length + 1}`,
        kind: 'algaeFilm',
        x: Math.round(fx),
        y: Math.round(fy),
        size: Math.round(size),
        rotation: Math.round(rotation * 100) / 100,
      });
    }
  }
  return foods;
}

export const pond: AreaDef = {
  id: 'pond',
  size: { w: SIZE, h: SIZE },
  bodyLengthPx: BL,
  ground: 'farm.pond.liner',
  // Near the bank where the bag was floated and let go.
  spawn: { x: 2000, y: 6200, heading: 0 },
  light: { murk: 'farm.pond.murk' },
  // Four days and nights of its own length (doc 18, level 4; T156).
  dayCycle: true,
  obstacles: [],
  walls: [
    { image: 'farm.pond.bank', side: 'top', from: 0, to: SIZE, depth: BANK },
    { image: 'farm.pond.bank', side: 'right', from: 0, to: SIZE, depth: BANK },
    { image: 'farm.pond.bank', side: 'bottom', from: 0, to: SIZE, depth: BANK },
    { image: 'farm.pond.bank', side: 'left', from: 0, to: SIZE, depth: BANK },
  ],
  // The sludge: a few soft black patches laid over one another, so it has no round edge.
  washes: [
    { image: 'farm.pond.sludge', x: MIDDLE, y: MIDDLE, width: 2700 },
    { image: 'farm.pond.sludge', x: MIDDLE - 520, y: MIDDLE + 300, width: 1700 },
    { image: 'farm.pond.sludge', x: MIDDLE + 600, y: MIDDLE - 380, width: 1500 },
    { image: 'farm.pond.sludge', x: MIDDLE + 200, y: MIDDLE + 700, width: 1300 },
  ],
  currents: currents(),
  food: film(),
  farmPond: { wheels: WHEELS, sludge: SLUDGE, gate: GATE },
  scatter: [],
};
