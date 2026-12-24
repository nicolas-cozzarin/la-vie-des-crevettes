import { waste } from '../waste';
import type { AreaDef, CoverDef, ObstacleDef, TuftDef } from './types';

/**
 * Chapter 4. The shadow: the open bed just outside the bar, where the
 * channel's water spreads out. The channel's colours, drained. Five rock
 * outcrops, each with one crevice, are the only shelter. The map and what
 * happens here are in docs/11-world-catalogue.md; the net in doc 10.
 *
 * The player comes in over the bar on the right and goes on to the open sea
 * on the left. One body length here is 140 pixels, as in the channel.
 */

const BL = 140;
/** The shrimp is 12 cm long here (doc 11, "Scale"). */
const PX_PER_CM = BL / 12;

/**
 * A rock outcrop about 4 BL across (doc 11, `shadow.outcrop`): two rocks with
 * a crevice between them, and a smaller rock closing one end of it. `turn`
 * turns the crevice, a little, since its light is painted in.
 */
function outcrop(
  id: string,
  x: number,
  y: number,
  turn: number,
): { obstacles: ObstacleDef[]; cover: CoverDef } {
  const along = { x: Math.cos(turn), y: Math.sin(turn) };
  const across = { x: -along.y, y: along.x };
  const at = (a: number, b: number) => ({
    x: Math.round(x + along.x * a + across.x * b),
    y: Math.round(y + along.y * a + across.y * b),
  });
  const rock = (a: number, b: number, r: number, which: 'a' | 'b', rotation: number) => ({
    shape: 'circle' as const,
    ...at(a, b),
    r,
    image: `channel.boulder.${which}`,
    rotation,
  });
  return {
    obstacles: [
      rock(10, -190, 125, 'a', turn),
      rock(-20, 185, 120, 'b', -turn),
      rock(-250, 20, 80, 'b', turn * 0.5),
    ],
    cover: {
      id,
      kind: 'crevice',
      x,
      y,
      r: 95,
      image: 'channel.crevice',
      width: 300,
      rotation: turn,
    },
  };
}

/**
 * The outcrops, in two rows either side of the way through, none more than
 * 7 BL of open bed from the next.
 */
const OUTCROPS = [
  outcrop('crevice.1', 1550, 2100, 0.3),
  outcrop('crevice.2', 2625, 1100, -0.4),
  outcrop('crevice.3', 3700, 2100, 0.2),
  outcrop('crevice.4', 4775, 1100, 0.5),
  outcrop('crevice.5', 5850, 2100, -0.3),
];

/**
 * A few tufts of seagrass, too small to hide in, on the open bed between the
 * rows of rock. They stream as the channel's water runs, toward the sea. The
 * net tears those in its way (T333).
 */
const tuft = (x: number, y: number, width: number, which: 'a' | 'b', turn: number): TuftDef => ({
  x,
  y,
  width,
  turn: Math.PI + turn,
  image: `shadow.tuft.${which}`,
});

const TUFTS = [
  tuft(6420, 1220, 230, 'a', 0.1),
  tuft(6290, 1960, 210, 'b', -0.2),
  tuft(6080, 1390, 250, 'b', 0.2),
  tuft(5930, 1080, 220, 'a', -0.1),
  tuft(5790, 1690, 260, 'a', 0.05),
  tuft(5660, 1310, 230, 'b', -0.25),
  tuft(5480, 1810, 240, 'b', 0.3),
  tuft(5390, 1450, 270, 'a', -0.05),
  tuft(5210, 1140, 220, 'b', 0.15),
  tuft(5130, 1920, 230, 'a', -0.2),
  tuft(4960, 1560, 250, 'b', 0.1),
  tuft(4700, 1840, 260, 'a', 0.25),
  tuft(4610, 1480, 220, 'a', -0.15),
  tuft(4360, 1250, 250, 'b', 0.2),
  tuft(4180, 1690, 240, 'a', 0),
  tuft(3930, 1370, 260, 'b', -0.2),
  tuft(3690, 1650, 230, 'a', 0.15),
  tuft(3400, 1290, 250, 'a', -0.1),
  tuft(3310, 1880, 220, 'b', 0.2),
  tuft(3010, 1700, 260, 'b', -0.05),
  tuft(2780, 1470, 230, 'a', 0.25),
  tuft(2450, 1790, 250, 'b', 0.1),
  tuft(2140, 1430, 240, 'a', -0.2),
  tuft(1790, 1540, 220, 'b', 0.05),
  // Out of the net's usual way: these stay standing beside what it leaves.
  tuft(6050, 2790, 240, 'a', 0.1),
  tuft(5320, 2700, 250, 'b', -0.1),
  tuft(5480, 380, 230, 'a', 0.2),
  tuft(4500, 2760, 220, 'b', 0.15),
  tuft(4250, 430, 260, 'b', -0.2),
  tuft(3350, 2740, 240, 'a', 0),
  tuft(3080, 360, 230, 'a', 0.1),
  tuft(1900, 2780, 250, 'b', -0.15),
];

export const shadow: AreaDef = {
  id: 'shadow',
  size: { w: 7000, h: 3200 },
  bodyLengthPx: BL,
  ground: 'channel.bed',
  groundPatches: [
    // On the right, the foot of the bar the player comes over: paler sand.
    { image: 'lagoon.bed', zone: { x: 5900, y: 500, w: 1100, h: 2200 }, feather: 500 },
  ],
  spawn: { x: 6750, y: 1600, heading: Math.PI },
  // The channel's moonlight and murk, with the colour drained out of the water (doc 04).
  light: {
    dapple: 'light.moon',
    dappleStrength: 0.55,
    murk: 'channel.murk',
    thickens: 0x0c1222,
    drain: 0.6,
  },

  obstacles: OUTCROPS.flatMap((one) => one.obstacles),
  cover: OUTCROPS.map((one) => one.cover),

  food: [
    // A little film on the rocks' lee, nothing more: the bed is bare.
    { id: 'film.1', kind: 'algaeFilm', x: 2330, y: 1330, size: 200, rotation: 0.6 },
    { id: 'film.2', kind: 'algaeFilm', x: 3980, y: 1880, size: 220, rotation: -0.4 },
    { id: 'film.3', kind: 'algaeFilm', x: 5080, y: 1330, size: 200, rotation: 1.2 },
  ],

  tufts: TUFTS,

  // Litter caught along the bottom where the net passes (doc 11, "Litter").
  landmarks: [
    waste('waste.1', 'rope', 3150, 1520, PX_PER_CM, 0.3),
    waste('waste.2', 'bottle', 4350, 1560, PX_PER_CM, -0.4),
    waste('waste.3', 'bag', 1950, 1650, PX_PER_CM, 0.2),
    waste('waste.4', 'foam', 5250, 1650, PX_PER_CM),
  ],

  shrimp: [
    // The shoal comes over the bar with the player.
    { id: 'nacre', who: 'nacre', x: 6450, y: 1450, heading: Math.PI },
    { id: 'brise', who: 'brise', x: 6350, y: 1700, heading: Math.PI },
    { id: 'ecume', who: 'ecume', x: 6550, y: 1850, heading: 3.0 },
    { id: 'young.1', who: 'young', x: 6250, y: 1350, heading: 3.3 },
    { id: 'young.2', who: 'young', x: 6150, y: 1650, heading: 2.9 },
    { id: 'young.3', who: 'young', x: 6600, y: 1250, heading: 3.1 },
  ],

  // The shoal's way on, between the rows of rock, toward the open sea (T113).
  journey: [
    { x: 6750, y: 1600 },
    { x: 600, y: 1600 },
  ],

  // The net comes once, a little way in from the bar (doc 10, "The net"; T120).
  threats: ['net'],
  triggers: [{ id: 'net', zone: { x: 4600, y: 0, w: 1300, h: 3200 }, once: true }],

  zones: [
    // Where the shoal is found again, after the net.
    { id: 'after', zone: { x: 0, y: 0, w: 1500, h: 3200 } },
  ],
  // Once the net has passed, the shoal makes for it and waits there (T121).
  regroup: 'after',

  // To the open sea, once the shoal is found again.
  exits: [
    { to: 'openSea', zone: { x: 0, y: 0, w: 90, h: 3200 }, needsStep: 's4.shoal' },
    // Back over the bar, in the free life.
    { to: 'channel', zone: { x: 6910, y: 0, w: 90, h: 3200 }, back: true },
  ],

  scatter: [],
};
