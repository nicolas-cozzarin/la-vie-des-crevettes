import { seededRandom } from '../../core/random';
import { mix, rgba, tracePath, type Painter, type Point, type Rgb } from '../paint';
import { boulderPainters } from './boulders';
import { channelPainters } from './channel';
import { covePainters } from './cove';
import { effectPainters } from './effects';
import { lagoonPainters } from './lagoon';
import { lagoonAnimalPainters } from './lagoonAnimals';
import { mangrovePainters } from './mangrove';
import { poolPainters } from './pools';
import { reefPainters } from './reef';
import { seaPainters } from './sea';
import { shadowPainters } from './shadow';

/**
 * The carnet's map of the coast (doc 12, "The coast"; T235): one small
 * watercolour for each place, seen from above, made of the place's own
 * pictures drawn small. The coast is the same way round as in play: the land
 * to the right, the deep to the left.
 */
export const MAP_SIZE = { width: 360, height: 540 };

const { width: W, height: H } = MAP_SIZE;
const PAPER: Rgb = [246, 241, 228];

/** One of the place's pictures: its middle, how wide it is drawn, and its turn. */
type Stamp = readonly [name: string, x: number, y: number, width: number, turn?: number];

interface Vignette {
  seed: number;
  /** The tile the bed is made of, and how wide one is here. */
  ground: string;
  tile?: number;
  /** Laid on the ground before the stamps: another bed, or deeper water. */
  under?: (ctx: CanvasRenderingContext2D, from: Pictures) => void;
  stamps: readonly Stamp[];
  /** Laid over the stamps: the water. */
  over?: (ctx: CanvasRenderingContext2D) => void;
  /** The colour the pigment gathers to at the edge of the wash. */
  rim: Rgb;
}

const SOURCES: Pictures = {
  ...mangrovePainters,
  ...lagoonPainters,
  ...lagoonAnimalPainters,
  ...channelPainters,
  ...shadowPainters,
  ...seaPainters,
  ...poolPainters,
  ...covePainters,
  ...reefPainters,
  ...boulderPainters,
  ...effectPainters,
};

type Pictures = Readonly<Record<string, Painter>>;

/** A picture on a sheet of its own, so that its soft edges shrink with it. */
function sheetOf(from: Pictures, name: string): HTMLCanvasElement {
  const painter = from[name];
  if (!painter) throw new Error(`The map has no picture "${name}"`);
  const canvas = document.createElement('canvas');
  canvas.width = painter.width;
  canvas.height = painter.height;
  const sheet = canvas.getContext('2d');
  if (sheet) painter.paint(sheet, painter.width, painter.height);
  return canvas;
}

function tiled(ctx: CanvasRenderingContext2D, tile: HTMLCanvasElement, size: number): void {
  for (let y = 0; y < H; y += size) {
    for (let x = 0; x < W; x += size) ctx.drawImage(tile, x, y, size, size);
  }
}

/** A wash that thickens from one side to the other. */
function across(
  ctx: CanvasRenderingContext2D,
  from: Point,
  to: Point,
  color: Rgb,
  alpha: readonly [number, number],
): void {
  const wash = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
  wash.addColorStop(0, rgba(color, alpha[0]));
  wash.addColorStop(1, rgba(color, alpha[1]));
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, W, H);
}

/** Another bed inside an outline, its edge softened. */
function bedInside(
  ctx: CanvasRenderingContext2D,
  from: Pictures,
  name: string,
  size: number,
  outline: readonly Point[],
): void {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const sheet = canvas.getContext('2d');
  if (!sheet) return;
  sheet.shadowColor = '#000';
  sheet.shadowBlur = 14;
  tracePath(sheet, outline);
  sheet.fill();
  sheet.shadowBlur = 0;
  sheet.globalCompositeOperation = 'source-in';
  const tile = sheetOf(from, name);
  const one = document.createElement('canvas');
  one.width = W;
  one.height = H;
  const bed = one.getContext('2d');
  if (bed) tiled(bed, tile, size);
  sheet.drawImage(one, 0, 0);
  ctx.drawImage(canvas, 0, 0);
}

/** The uneven edge a wash leaves on the paper. */
function washEdge(random: () => number): Point[] {
  const points: Point[] = [];
  const inset = () => 7 + random() * 6;
  const steps = { x: 7, y: 10 };
  for (let i = 0; i < steps.x; i++) points.push({ x: 14 + ((W - 28) * i) / steps.x, y: inset() });
  for (let i = 0; i < steps.y; i++)
    points.push({ x: W - inset(), y: 14 + ((H - 28) * i) / steps.y });
  for (let i = 0; i < steps.x; i++)
    points.push({ x: W - 14 - ((W - 28) * i) / steps.x, y: H - inset() });
  for (let i = 0; i < steps.y; i++)
    points.push({ x: inset(), y: H - 14 - ((H - 28) * i) / steps.y });
  return points;
}

function vignette(def: Vignette, from: Pictures): Painter {
  return {
    ...MAP_SIZE,
    paint: (ctx) => {
      const random = seededRandom(def.seed);
      const edge = washEdge(random);
      ctx.save();
      tracePath(ctx, edge);
      ctx.clip();
      ctx.imageSmoothingQuality = 'high';
      tiled(ctx, sheetOf(from, def.ground), def.tile ?? 420);
      def.under?.(ctx, from);
      const sheets = new Map<string, HTMLCanvasElement>();
      for (const [name, x, y, width, turn = 0] of def.stamps) {
        const sheet = sheets.get(name) ?? sheetOf(from, name);
        sheets.set(name, sheet);
        const height = (width * sheet.height) / sheet.width;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(turn);
        ctx.drawImage(sheet, -width / 2, -height / 2, width, height);
        ctx.restore();
      }
      def.over?.(ctx);
      // A little of the paper shows through, more at the edge, where the pigment gathers in a line.
      ctx.fillStyle = rgba(PAPER, 0.1);
      ctx.fillRect(0, 0, W, H);
      tracePath(ctx, edge);
      ctx.strokeStyle = rgba(PAPER, 0.35);
      ctx.lineWidth = 16;
      ctx.stroke();
      ctx.strokeStyle = rgba(def.rim, 0.6);
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    },
  };
}

const DEEP: Rgb = [10, 46, 110];
const TEAL: Rgb = [30, 92, 96];

const VIGNETTES: Readonly<Record<string, Vignette>> = {
  'map.mangrove': {
    seed: 501,
    ground: 'mangrove.mud',
    rim: [58, 42, 26],
    stamps: [
      ['mangrove.wall', 286, 100, 420, Math.PI / 2],
      ['mangrove.wall', 286, 520, 420, Math.PI / 2],
      ['mangrove.litter.a', 70, 100, 60],
      ['mangrove.litter.b', 190, 400, 60, 1],
      ['mangrove.root.a', 82, 214, 74],
      ['mangrove.root.c', 210, 74, 66],
      ['mangrove.root.b', 64, 450, 80],
      ['mangrove.root.e', 232, 470, 60],
      ['mangrove.root.d', 150, 505, 46],
      ['mangrove.tangle.a', 176, 288, 230],
      ['food.mangroveLeaf', 96, 356, 58, 0.7],
      ['mangrove.leaf.floating.a', 96, 62, 96, -0.4],
    ],
  },
  'map.lagoon': {
    seed: 502,
    ground: 'lagoon.bed',
    rim: [120, 104, 60],
    stamps: [
      ['lagoon.seagrass.a', 96, 96, 190],
      ['lagoon.seagrass.b', 214, 66, 180, 0.6],
      ['lagoon.seagrass.c', 300, 150, 170, 1.4],
      ['lagoon.seagrass.b', 172, 186, 170, 2],
      ['lagoon.litter.a', 70, 300, 44],
      ['thing.sandVolcano', 268, 316, 34],
      ['thing.sandVolcano', 302, 352, 26],
      ['food.sandFilm', 88, 420, 96],
      ['lagoon.reef', 180, 470, 380, Math.PI],
      ['cove.turtleAsleep', 196, 344, 128, 0.5],
    ],
    over: (ctx) => across(ctx, { x: W, y: 0 }, { x: 0, y: 0 }, TEAL, [0, 0.2]),
  },
  'map.channel': {
    seed: 503,
    ground: 'channel.bed',
    rim: [30, 44, 50],
    stamps: [
      ['channel.wall', 180, 50, 400],
      ['channel.wall', 180, 490, 400, Math.PI],
      ['channel.boulder.a', 112, 214, 150],
      ['channel.boulder.b', 262, 330, 130],
      ['channel.seaFan', 268, 158, 90, 0.3],
      ['channel.seaFan', 84, 370, 84, -0.5],
      ['food.seaweed', 226, 238, 66, 0.4],
    ],
    over: (ctx) => across(ctx, { x: 0, y: 0 }, { x: W, y: 0 }, DEEP, [0.22, 0.05]),
  },
  'map.shadow': {
    seed: 504,
    ground: 'channel.bed',
    rim: [22, 30, 36],
    stamps: [
      ['channel.boulder.b', 78, 446, 120],
      ['channel.boulder.a', 286, 402, 96],
      ['shadow.hull', 180, 190, 620, -0.28],
    ],
    over: (ctx) => across(ctx, { x: 0, y: 0 }, { x: 0, y: H }, [24, 32, 38], [0.45, 0.1]),
  },
  'map.openSea': {
    seed: 505,
    ground: 'sea.blue',
    rim: [8, 32, 74],
    under: (ctx, from) => {
      bedInside(ctx, from, 'channel.bed', 420, [
        { x: 400, y: 330 },
        { x: 290, y: 380 },
        { x: 226, y: 430 },
        { x: 170, y: 580 },
        { x: 420, y: 600 },
      ]);
    },
    stamps: [
      ['sea.ledge', 268, 448, 190, -0.7],
      ['food.seaweed', 236, 150, 60, 0.8],
      ['food.seaweed', 92, 282, 44, 2],
    ],
    over: (ctx) => across(ctx, { x: W, y: H * 0.7 }, { x: 0, y: 0 }, DEEP, [0, 0.55]),
  },
  'map.tidePools': {
    seed: 506,
    ground: 'pools.rock',
    rim: [70, 60, 50],
    under: (ctx, from) => {
      bedInside(ctx, from, 'pools.bed', 420, [
        { x: 40, y: 40 },
        { x: 170, y: 20 },
        { x: 246, y: 96 },
        { x: 200, y: 200 },
        { x: 84, y: 214 },
        { x: 20, y: 130 },
      ]);
      bedInside(ctx, from, 'pools.bed', 420, [
        { x: 150, y: 300 },
        { x: 280, y: 270 },
        { x: 336, y: 370 },
        { x: 276, y: 496 },
        { x: 130, y: 510 },
        { x: 84, y: 400 },
      ]);
    },
    stamps: [
      ['pools.boulder.a', 96, 84, 78],
      ['pools.urchin', 176, 132, 38],
      ['pools.urchin', 204, 98, 30, 1],
      ['food.seaLettuce', 92, 172, 58],
      ['pools.boulder.b', 260, 424, 104],
      ['food.seaLettuce', 160, 432, 66, 1.2],
      ['pools.urchin', 184, 344, 40, 2],
      ['pools.chiton', 44, 320, 40, 0.7],
      ['pools.barnacles', 296, 196, 62],
      ['pools.barnacles', 58, 470, 54, 1],
    ],
  },
  'map.cove': {
    seed: 507,
    ground: 'lagoon.bed',
    rim: [150, 128, 80],
    stamps: [
      ['lagoon.shore', 180, 78, 380],
      ['cove.sandCrab.feathers', 92, 172, 34],
      ['cove.sandCrab.feathers', 150, 188, 30],
      ['cove.sandCrab', 222, 178, 34, 0.4],
      ['lagoon.litter.b', 296, 226, 40],
      ['cove.hollow', 174, 384, 230],
      ['cove.turtleAsleep', 174, 384, 150, -0.6],
      ['lagoon.seagrass.a', 306, 480, 130],
    ],
    over: (ctx) => across(ctx, { x: 0, y: 0 }, { x: 0, y: H }, [70, 160, 168], [0.02, 0.26]),
  },
  'map.reef': {
    seed: 508,
    ground: 'reef.bed',
    rim: [110, 88, 60],
    stamps: [
      ['reef.pavement', 240, 300, 200],
      ['food.turf', 226, 282, 70],
      ['food.turf', 268, 324, 62, 1],
      ['reef.coral.a', 86, 92, 150],
      ['reef.coral.b', 252, 104, 160],
      ['reef.coral.c', 72, 402, 140],
      ['reef.seaFan.a', 92, 244, 104, -0.3],
      ['reef.seaFan.b', 270, 466, 120, 0.4],
      ['reef.longSpines', 168, 478, 84],
      ['reef.gardener', 188, 214, 38, 0.6],
    ],
    over: (ctx) => across(ctx, { x: W, y: 0 }, { x: 0, y: 0 }, [40, 110, 130], [0.02, 0.2]),
  },
  'map.boulders': {
    seed: 509,
    ground: 'pools.bed',
    rim: [48, 46, 48],
    stamps: [
      ['boulders.giant.a', 104, 126, 236],
      ['boulders.giant.b', 286, 252, 216],
      ['boulders.giant.c', 96, 424, 230],
      ['boulders.seaCucumber', 268, 446, 78, 0.3],
      ['reef.crust.a', 238, 84, 44],
      ['reef.crust.b', 196, 344, 36, 1],
    ],
    over: (ctx) => across(ctx, { x: W, y: 0 }, { x: 0, y: H }, [24, 50, 66], [0.08, 0.34]),
  },
  'map.blueEdge': {
    seed: 510,
    ground: 'sea.blue',
    rim: [8, 40, 84],
    under: (ctx, from) => {
      bedInside(ctx, from, 'pools.bed', 420, [
        { x: 420, y: -40 },
        { x: 236, y: -30 },
        { x: 206, y: 90 },
        { x: 262, y: 190 },
        { x: 190, y: 300 },
        { x: 170, y: 420 },
        { x: 210, y: 580 },
        { x: 430, y: 590 },
      ]);
    },
    stamps: [
      ['reef.coral.b', 290, 108, 108],
      ['reef.seaFan.a', 252, 300, 80, -0.6],
      ['reef.coral.a', 300, 420, 118],
      ['reef.crust.b', 236, 466, 34],
    ],
    over: (ctx) =>
      across(ctx, { x: W * 0.7, y: 0 }, { x: 0, y: H }, mix(DEEP, [0, 20, 60], 0.4), [0, 0.5]),
  },
};

/** The ten small pictures, made of these pictures, or of the drawn ones where there is none. */
export function mapOf(pictures: Pictures = {}): Pictures {
  const from = { ...SOURCES, ...pictures };
  return Object.fromEntries(
    Object.entries(VIGNETTES).map(([name, def]) => [name, vignette(def, from)]),
  );
}

export const mapPainters = mapOf();
