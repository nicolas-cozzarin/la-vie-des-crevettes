import { rgba, type Painter, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import {
  algae,
  type AlgaeTones,
  bed,
  BED_PASSES,
  blend,
  crumbs,
  dim,
  dot,
  layDown,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  strip,
  TAU,
} from './kit';
import {
  addTube,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Lighting,
  type Relief,
  type Skin,
  type TubePoint,
} from './relief';
import { addStone, ROCK_PASSES, type RockSkin, type Stone } from './rocks';

/**
 * The channel, painted (doc 14, "Painted files"): deep water at night between
 * walls of slate. Moonlight is cold, and shade is blue. The farm pond's bank
 * and gate are in `pondBank.ts`.
 */
const SAND: Rgb = [68, 78, 95];
const SAND_PALE: Rgb = [108, 117, 130];
const SAND_DARK: Rgb = [40, 48, 66];
const SILT: Rgb = [58, 64, 72];
const GRIT: Rgb = [24, 30, 42];

const SLATE_BLUE: Rgb = [82, 91, 108];
const SLATE_GREY: Rgb = [94, 98, 106];
const SLATE_DEEP: Rgb = [66, 74, 92];
const NIGHT: Rgb = [20, 25, 36];

export const SLATE: RockSkin = {
  pale: [146, 156, 172],
  dark: [32, 38, 50],
  dust: [112, 118, 124],
  turf: [58, 68, 50],
  turfBrown: [70, 64, 50],
};

/** Turf at night: hardly green. */
export const NIGHT_TURF: AlgaeTones = {
  dark: [30, 38, 34],
  mid: [58, 68, 50],
  light: [98, 106, 80],
  brown: [58, 56, 46],
};

/** The moon: cold where it falls, blue where it does not. */
export const MOON: Lighting = {
  steep: 0.95,
  reach: 90,
  light: [1.03, 1.05, 1.08],
  shade: [0.78, 0.86, 1.02],
  relief: 0.95,
  hollow: 0.85,
};

/** The tide runs from right to left, so the ripples lie across it, steep on their left side. */
function rippled(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  const low = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const soft = layered(x / 256, y / 256, 11, 3, per(256));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      // Long crests that bow downstream, fork, and die out.
      const sway =
        noise(x / 256, y / 256, 71, per(256)) * 1.2 +
        noise(x / 128, y / 128, 73, per(128)) * 0.62 +
        noise(x / 32, y / 64, 75, per(32), per(64)) * 0.13;
      const across = (x / w) * 17 + sway;
      const part = across - Math.floor(across);
      // A quick rise on the lee side, a long slope behind it.
      const crest = part < 0.24 ? ease(0, 0.24, part) : 1 - ease(0.24, 1.05, part);
      const strong =
        0.35 + 0.65 * ease(-0.35, 0.3, layered(x / 256, y / 128, 79, 2, per(256), per(128)));
      low[i] = (1 - crest) * strong;
      relief.z[i] = 20 + soft * 8 + lumps * 2 + crest * strong * 6.4;
      out.r = SAND[0] / 255;
      out.g = SAND[1] / 255;
      out.b = SAND[2] / 255;
      blend(out, SAND_PALE, crest * strong * 0.42 + ease(0, 0.6, soft) * 0.32);
      blend(out, SAND_DARK, ease(0, 0.55, -soft - lumps * 0.4) * 0.45);
      blend(out, SILT, (1 - crest) * strong * 0.4);
      setColour(relief, i, out);
      const turn = Math.PI / 2 + sway * 0.12 + noise(x / 128, y / 128, 61, per(128)) * 0.35;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  // Gravel gathers where the water let it lie: in the troughs.
  const tones: readonly Rgb[] = [
    [126, 132, 142],
    [98, 104, 118],
    [84, 86, 92],
    [142, 142, 140],
    [104, 96, 90],
  ];
  let laid = 0;
  for (let tries = 0; laid < 620 && tries < 9000; tries++) {
    const cx = random() * w;
    const cy = random() * h;
    const at = Math.floor(cy) * w + Math.floor(cx);
    const gather = layered(cx / 128, cy / 128, 83, 2, per(128));
    if ((low[at] as number) < 0.45 || gather < -0.25 + random() * 0.55) continue;
    laid++;
    const reach = 1.8 + random() * random() * 6.4;
    const tone = tones[Math.floor(random() * tones.length)] as Rgb;
    const shade = 0.75 + random() * 0.4;
    const turn = random() * TAU;
    const squash = 0.6 + random() * 0.4;
    const level = relief.z[at] as number;
    const stone: Rgb = [tone[0] * shade, tone[1] * shade, tone[2] * shade];
    stoneIn(relief, cx, cy, reach, squash, turn, level, stone);
  }
  // Small pits, where something fed.
  for (let index = 0; index < 60; index++) {
    const reach = 2.5 + random() * 4;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) - (1 - far * far) * reach * 0.5;
    });
  }
}

/** One small stone lying in a bed that repeats. */
export function stoneIn(
  relief: Relief,
  cx: number,
  cy: number,
  r: number,
  squash: number,
  turn: number,
  level: number,
  tone: Rgb,
): void {
  const { w, h } = relief;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const reach = Math.ceil(r + 1);
  for (let dy = -reach; dy <= reach; dy++) {
    for (let dx = -reach; dx <= reach; dx++) {
      const u = (dx * cos + dy * sin) / r;
      const v = (-dx * sin + dy * cos) / (r * squash);
      const d = u * u + v * v;
      if (d >= 1) continue;
      const x = (((Math.round(cx) + dx) % w) + w) % w;
      const y = (((Math.round(cy) + dy) % h) + h) % h;
      const i = y * w + x;
      relief.z[i] = level + Math.pow(1 - d, 0.6) * r * 0.75;
      relief.r[i] = tone[0] / 255;
      relief.g[i] = tone[1] / 255;
      relief.b[i] = tone[2] / 255;
      relief.fx[i] = cos;
      relief.fy[i] = sin;
    }
  }
}

const channelBed: Painter = bed(
  1301,
  1024,
  rippled,
  {
    steep: 0.85,
    reach: 26,
    light: [1.03, 1.06, 1.09],
    shade: [0.78, 0.86, 1.02],
    relief: 0.72,
    hollow: 0.9,
    wrap: true,
  },
  BED_PASSES,
  (ctx, random) => {
    crumbs(ctx, random, 1024, 150, [SAND_PALE, [150, 156, 164], [128, 124, 118]], [0.8, 3]);
    crumbs(ctx, random, 1024, 420, [GRIT, SAND_DARK], [0.8, 2.6]);
  },
);

const WIDTH = 1024;
/** The wall is painted larger than the game draws it: at the narrows it is shown more than twice that size. */
const BIG = 1.5;

/**
 * The channel's wall, seen from above: slabs of slate that lie one on another
 * and step down toward the water, lost in the dark at the back. The mass is at
 * the top.
 */
const wall: Painter = strip(WIDTH * BIG, 420 * BIG, (sheet, w, again) => {
  const width = WIDTH * BIG;
  const h = 420 * BIG;
  const side = (w - width) / 2;
  const random = seededRandom(1307);
  const relief = makeRelief(w, h);
  const out = { r: NIGHT[0] / 255, g: NIGHT[1] / 255, b: NIGHT[2] / 255 };
  const per = (cell: number): number => width / cell;
  /** Where the rock ends. */
  const foot = (own: number): number =>
    444 + noise(own / 256, 5.3, 91, per(256), 0) * 26 + noise(own / 64, 3.1, 93, per(64), 0) * 13;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y > foot(x - side) - 46) continue;
      const i = y * w + x;
      relief.z[i] = 4;
      setColour(relief, i, out);
      relief.cover[i] = 1;
    }
  }
  const put = (stone: Stone): void => again((shift) => addStone(relief, stone, shift));
  let seed = 1400;
  const rows = 6;
  for (let row = 0; row < rows; row++) {
    const front = row === rows - 1;
    for (let x = random() * 90; x < width;) {
      const r = 62 + Math.pow(random(), 1.7) * 210;
      const squash = clamp(0.62 - r / 620 + (random() - 0.5) * 0.24, 0.24, 0.7);
      const turn = (random() - 0.5) * 0.6;
      const tone = random();
      put({
        x,
        y: front
          ? foot(x) - r * squash * 0.86 + random() * 12
          : foot(x) - 56 - (rows - 1 - row) * 72 + (random() - 0.5) * 56,
        r,
        squash,
        turn,
        high: 26 + random() * 24,
        lift: (rows - 1 - row) * 17,
        tone: tone < 0.45 ? SLATE_BLUE : tone < 0.8 ? SLATE_GREY : SLATE_DEEP,
        seed: seed++,
        skin: { ...SLATE, sheets: { turn: turn + 0.08, wide: 20, high: 5 } },
      });
      x += r * (0.95 + random() * 0.5);
    }
  }
  // Blocks fallen from the wall, out on the bed.
  for (let index = 0; index < 26; index++) {
    const x = random() * width;
    const r = 9 + random() * random() * 42;
    put({
      x,
      y: foot(x) + 6 + random() * (r < 24 ? 74 : 26),
      r,
      squash: 0.6 + random() * 0.35,
      turn: random() * Math.PI,
      high: r * 0.6,
      lift: 0,
      tone: random() < 0.5 ? SLATE_BLUE : SLATE_GREY,
      seed: seed++,
      skin: SLATE,
    });
  }

  const lit = lightUp(relief, MOON);
  dim(lit, w, (_x, y) => 0.22 + 0.78 * ease(0, 320, y));
  shadeOnBed(sheet, relief, lit, 0.66, 1307, (_x, y) => 1 - ease(500, 600, y));
  layDown(sheet, random, relief, lit, ROCK_PASSES, 1307, undefined, false);
  algae(
    sheet,
    random,
    { w, h },
    (x, y) => {
      const lip = foot(x - side);
      const patchy = layered((x - side) / 64, y / 64, 1361, 3, per(64), 0);
      const low = ease(lip - 120, lip - 10, y) * (1 - ease(lip + 10, lip + 70, y));
      return clamp(patchy * 1.6 + 0.2) * low;
    },
    1363,
    1.5,
    0.7,
    NIGHT_TURF,
  );
  // Weed along the foot, combed downstream by the tide.
  for (const [count, colour, alpha, wide] of [
    [420, [22, 28, 22], 0.6, 3.4],
    [420, [48, 58, 38], 0.6, 2.4],
    [240, [92, 96, 62], 0.5, 1.3],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const x = random() * width;
      const grown =
        noise(x / 128, 4.4, 1367, per(128), 0) + noise(x / 32, 8.1, 1369, per(32), 0) * 0.5;
      if (grown < -0.15 + random() * 0.5) continue;
      const y = foot(x) - 8 + random() * 16;
      const long = 14 + random() * 44;
      const drop = 0.1 + random() * 0.4;
      const curl = (random() - 0.5) * 0.4;
      const strength = alpha * (0.6 + random() * 0.4);
      again((shift) => {
        sheet.strokeStyle = rgba(colour as unknown as Rgb, strength);
        sheet.lineCap = 'round';
        sheet.lineWidth = wide * (0.7 + (index % 5) * 0.13);
        sheet.beginPath();
        sheet.moveTo(x + shift, y);
        sheet.bezierCurveTo(
          x + shift - long * 0.3,
          y + long * drop,
          x + shift - long * 0.7,
          y + long * (drop + curl) * 0.8,
          x + shift - long,
          y + long * (drop + curl * 0.4) * 0.8,
        );
        sheet.stroke();
      });
    }
  }
});

/** A big slate boulder, 3 to 6 body lengths across, that splits in sheets. */
function boulder(seed: number, tone: Rgb, squash: number, turn: number, sheets: number): Painter {
  const size = 720;
  return shrunk(
    {
      width: size,
      height: size,
      paint(ctx) {
        const random = seededRandom(seed);
        const relief = makeRelief(size, size);
        const centre = size / 2;
        const r = centre * 0.8;
        addStone(relief, {
          x: centre,
          y: centre,
          r,
          squash,
          turn,
          high: r * 0.42,
          lift: 0,
          tone,
          seed,
          skin: { ...SLATE, sheets: { turn: sheets, wide: 34, high: 7 } },
        });
        // What broke off it lies at its foot.
        for (let index = 0; index < 9; index++) {
          const angle = random() * TAU;
          const small = 9 + random() * 24;
          addStone(relief, {
            x: centre + Math.cos(angle) * (r * 0.98),
            y: centre + Math.sin(angle) * (r * 0.98 * squash),
            r: small,
            squash: 0.55 + random() * 0.35,
            turn: random() * 3,
            high: small * 0.6,
            lift: 0,
            tone: random() < 0.5 ? SLATE_BLUE : SLATE_GREY,
            seed: seed + 60 + index,
            skin: SLATE,
          });
        }
        const lit = lightUp(relief, MOON);
        shadeOnBed(ctx, relief, lit, 0.7, seed);
        layDown(ctx, random, relief, lit, ROCK_PASSES, seed, undefined, false);
        // Dark turf low on the side away from the moon.
        algae(
          ctx,
          random,
          size,
          (x, y) => {
            const off = Math.hypot(x - centre - r * 0.52, y - centre - r * 0.5) / (r * 0.66);
            const patchy = layered(x / 70, y / 70, seed + 77, 3);
            const rim = Math.hypot(x - centre, y - centre) / centre;
            return clamp(0.8 - off + patchy * 1.3) * (1 - ease(0.84, 0.95, rim));
          },
          seed,
          1.7,
          0.75,
          NIGHT_TURF,
        );
      },
    },
    560,
  );
}

/**
 * A crevice: a dark slot between two long slabs, just wider than a shrimp.
 * Shown over the shrimp, so the dark is painted and not left clear.
 */
export function creviceOf(how: {
  seed: number;
  tones: readonly [Rgb, Rgb];
  skin: RockSkin;
  light: Lighting;
  /** How high the steps are where the rock splits in sheets. None for a rock that does not. */
  sheets?: number;
  /** What grows on the slabs. */
  dress?: (relief: Relief) => void;
}): Painter {
  const { seed, tones, skin } = how;
  return shrunk(
    {
      width: 680,
      height: 300,
      paint(ctx) {
        const w = 680;
        const h = 300;
        const random = seededRandom(seed);
        const middle = h / 2;
        const relief = makeRelief(w, h);
        const slab = (x: number, y: number, r: number, squash: number, turn: number, own: number) =>
          addStone(relief, {
            x,
            y,
            r,
            squash,
            turn,
            high: 54,
            lift: 0,
            tone: own % 2 === 0 ? tones[0] : tones[1],
            seed: seed + own,
            skin: how.sheets ? { ...skin, sheets: { turn, wide: 26, high: how.sheets } } : skin,
          });
        slab(w / 2 - 172, middle - 84, 122, 0.42, 0.1, 1);
        slab(w / 2 + 176, middle - 82, 118, 0.44, -0.12, 4);
        slab(w / 2 + 8, middle - 88, 134, 0.36, -0.04, 7);
        slab(w / 2 + 158, middle + 86, 130, 0.4, 0.08, 10);
        slab(w / 2 - 180, middle + 84, 116, 0.45, -0.1, 13);
        slab(w / 2 - 16, middle + 90, 128, 0.36, 0.05, 16);
        for (let index = 0; index < 8; index++) {
          const end = random() < 0.5 ? -1 : 1;
          const r = 8 + random() * 15;
          addStone(relief, {
            x: w / 2 + end * (232 + random() * 62),
            y: middle + (random() - 0.5) * 130,
            r,
            squash: 0.7,
            turn: random() * 3,
            high: r * 0.7,
            lift: 0,
            tone: tones[0],
            seed: seed + 21 + index,
            skin,
          });
        }
        how.dress?.(relief);
        // The slot itself: no light gets in.
        const image = ctx.createImageData(w, h);
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const i = (y * w + x) * 4;
            const u = (x - w / 2) / 306;
            const v = (y - middle) / (72 + noise(x / 40, 2, seed + 32) * 14);
            const far = Math.hypot(u, v);
            image.data[i] = 8;
            image.data[i + 1] = 11;
            image.data[i + 2] = 18;
            image.data[i + 3] = 245 * (1 - ease(0.62, 1.02, far));
          }
        }
        const lit = lightUp(relief, how.light);
        shadeOnBed(ctx, relief, lit, 0.7, seed, (x, y) => {
          const rim = Math.min(x, w - x, y, h - y);
          return ease(2, 34, rim);
        });
        const [slot, slotCtx] = sheetOf(w, h);
        slotCtx.putImageData(image, 0, 0);
        ctx.drawImage(slot, 0, 0);
        layDown(ctx, random, relief, lit, ROCK_PASSES, seed, undefined, false);
      },
    },
    476,
  );
}

const crevice: Painter = creviceOf({
  seed: 1319,
  // The slabs' numbers are odd and even in turn.
  tones: [SLATE_GREY, SLATE_BLUE],
  skin: SLATE,
  light: MOON,
  sheets: 6,
});

const TWIG_PASSES: readonly Pass[] = [
  { size: 5, length: 5, gap: 0.55, alpha: 0.5, stray: 0.14 },
  { size: 2.4, length: 6, gap: 0.8, alpha: 0.55, stray: 0.14, where: 10 },
  { size: 1.2, length: 5, gap: 1.2, alpha: 0.6, stray: 0.12, where: 16 },
];

const FAN: Rgb = [156, 76, 54];
const FAN_DARK: Rgb = [84, 34, 26];
const FAN_PALE: Rgb = [212, 150, 118];

interface FanTones {
  mid: Rgb;
  dark: Rgb;
  pale: Rgb;
}

/** The rind of a sea fan: knobbly, with the small pale mouths of what lives in it. */
const fanSkin =
  (seed: number, tones: FanTones): Skin =>
  (along, round, radius, _height, out) => {
    const rough = noise(along / 9, round * 2, seed);
    const cups = ease(0.18, 0.45, noise(along / 5.5, round * 2.6 + 9, seed + 3));
    out.r = tones.mid[0] / 255;
    out.g = tones.mid[1] / 255;
    out.b = tones.mid[2] / 255;
    blend(out, tones.dark, ease(0, 0.5, -rough) * 0.6);
    blend(out, tones.pale, cups * 0.62);
    return radius * (rough * 0.14 + cups * 0.16);
  };

/**
 * A sea fan growing out from the rock: a flat net of branches, all in one
 * plane, that hardly ever cross. Its foot is at the left middle.
 */
export const seaFanOf = (how: {
  seed: number;
  height: number;
  /** Where it holds on, from the left edge. */
  footX: number;
  /** How far it spreads: out from its foot, and to each side. */
  spread: { x: number; y: number };
  tones: FanTones;
  light: Lighting;
  kept: number;
  /** Whether a point is on the blade, for one that does not simply spread from its foot. */
  within?: (x: number, y: number) => boolean;
  /** How thick its thinnest branches are, and how close two of them may grow. */
  twig?: number;
  close?: number;
  /** Threads across, from branch to branch, that make it a net. */
  net?: boolean;
}): Painter => {
  const { seed, tones, height: h, twig = 2.1, close = 10.5 } = how;
  const w = 720;
  return shrunk(
    {
      width: w,
      height: h,
      paint(ctx) {
        const random = seededRandom(seed);
        const relief = makeRelief(w, h);
        const foot = { x: how.footX, y: h / 2 };
        const taken: { x: number; y: number; own: number }[] = [];
        let made = 0;
        const free = (x: number, y: number, own: number, from: number): boolean =>
          taken.every(
            (t) => t.own === own || t.own === from || Math.hypot(t.x - x, t.y - y) > close,
          );
        interface Tip {
          x: number;
          y: number;
          heading: number;
          r: number;
          from: number;
          age: number;
        }
        let tips: Tip[] = [
          { ...foot, heading: -0.62, r: 11, from: -1, age: 0 },
          { ...foot, heading: -0.05, r: 13, from: -1, age: 0 },
          { ...foot, heading: 0.55, r: 11, from: -1, age: 0 },
        ];
        const lines: { points: TubePoint[]; id: number }[] = [];
        // Every branch grows a little, forks, and stops when it meets another.
        while (tips.length > 0 && made < 900) {
          const next: Tip[] = [];
          for (const tip of tips) {
            const id = made++;
            const points: TubePoint[] = [{ x: tip.x, y: tip.y, z: tip.r * 0.4 + 3, r: tip.r }];
            let { x, y, heading } = tip;
            const steps = 5 + Math.floor(random() * 4);
            let open = true;
            for (let step = 1; step <= steps; step++) {
              // Out from the foot, each at its own slant.
              const outward = Math.atan2(y - foot.y, x - foot.x + 60);
              heading += (outward - heading) * 0.1 + (random() - 0.5) * 0.3;
              x += Math.cos(heading) * 7;
              y += Math.sin(heading) * 7;
              const far = Math.hypot((x - foot.x) / how.spread.x, (y - foot.y) / how.spread.y);
              const rim = 0.93 + noise(Math.atan2(y - foot.y, x - foot.x) * 4, 1, seed + 2) * 0.14;
              const inside =
                x > 16 && y > 16 && y < h - 16 && (step < 3 || how.within?.(x, y) !== false);
              if (!inside || far > rim || (step > 2 && !free(x, y, id, tip.from))) {
                open = false;
                break;
              }
              points.push({
                x,
                y,
                z: tip.r * 0.4 + 3,
                r: Math.max(twig, tip.r * (1 - step * 0.012)),
              });
            }
            if (points.length < 2) continue;
            for (const p of points) taken.push({ x: p.x, y: p.y, own: id });
            lines.push({ points, id });
            if (!open || tip.age > 14) continue;
            const spread = 0.3 + random() * 0.3;
            const lead = random() < 0.5 ? 1 : -1;
            next.push({
              x,
              y,
              heading: heading + lead * 0.08,
              r: Math.max(twig + 0.2, tip.r * 0.87),
              from: id,
              age: tip.age + 1,
            });
            next.push({
              x,
              y,
              heading: heading - lead * (spread + 0.35),
              r: Math.max(twig, tip.r * 0.56),
              from: id,
              age: tip.age + 1,
            });
            if (random() < 0.45) {
              const mid = points[Math.floor(points.length / 2)] as TubePoint;
              next.push({
                x: mid.x,
                y: mid.y,
                heading: heading + lead * (spread + 0.5),
                r: Math.max(twig, tip.r * 0.45),
                from: id,
                age: tip.age + 1,
              });
            }
          }
          tips = next;
        }
        for (const line of lines) addTube(relief, line.points, fanSkin(seed + line.id, tones));
        if (how.net) {
          // A thread to the nearest branch on either side, about square to this one.
          for (const { points, id } of lines) {
            const mid = points[Math.floor(points.length / 2)] as TubePoint;
            const near = taken
              .filter(
                (t) => t.own !== id && Math.abs(t.x - mid.x) < 24 && Math.abs(t.y - mid.y) < 24,
              )
              .map((t) => ({ t, far: Math.hypot(t.x - mid.x, t.y - mid.y) }))
              .filter(({ far }) => far > 6 && far < 24)
              .sort((a, b) => a.far - b.far);
            const first = near[0]?.t;
            const other = near.find(
              ({ t }) =>
                first !== undefined &&
                (t.x - mid.x) * (first.x - mid.x) + (t.y - mid.y) * (first.y - mid.y) < 0,
            )?.t;
            for (const to of [first, other]) {
              if (!to) continue;
              const thread = [
                { x: mid.x, y: mid.y, z: 1.5, r: twig * 0.72 },
                { x: to.x, y: to.y, z: 1.5, r: twig * 0.72 },
              ];
              addTube(relief, thread, fanSkin(seed + id, tones));
            }
          }
        }
        // The holdfast, spread on the rock.
        addStone(relief, {
          x: foot.x - 2,
          y: foot.y,
          r: 26,
          squash: 0.9,
          turn: 1.4,
          high: 16,
          lift: 0,
          tone: tones.dark,
          seed: seed + 4,
          skin: { ...SLATE, pale: tones.mid, dust: tones.dark },
        });
        const lit = lightUp(relief, { ...how.light, reach: 24 });
        shadeOnBed(ctx, relief, lit, 0.36, seed);
        layDown(ctx, random, relief, lit, TWIG_PASSES, seed, undefined, false);
      },
    },
    how.kept,
  );
};

const seaFan: Painter = seaFanOf({
  seed: 911,
  height: 600,
  footX: 34,
  spread: { x: 650, y: 285 },
  tones: { mid: FAN, dark: FAN_DARK, pale: FAN_PALE },
  light: { ...MOON, light: [1.05, 1.03, 1.04], shade: [0.84, 0.84, 0.98] },
  kept: 450,
});

const WRACK: Rgb = [128, 112, 58];
const WRACK_DARK: Rgb = [62, 50, 24];
const WRACK_PALE: Rgb = [182, 164, 102];

/** Drifting seaweed: branching olive-brown stems, narrow toothed blades, and small round floats. */
const seaweed: Painter = shrunk(
  {
    width: 640,
    height: 640,
    paint(ctx) {
      const size = 640;
      const random = seededRandom(1323);
      const relief = makeRelief(size, size);
      const centre = size / 2;
      const stemSkin: Skin = (along, round, radius, _z, out) => {
        const rough = noise(along / 14, round * 2, 1325);
        out.r = WRACK_DARK[0] / 255;
        out.g = WRACK_DARK[1] / 255;
        out.b = WRACK_DARK[2] / 255;
        blend(out, WRACK, 0.4 + rough * 0.5);
        return radius * rough * 0.12;
      };
      const blade = (
        x: number,
        y: number,
        angle: number,
        long: number,
        wide: number,
        z: number,
      ): void => {
        const seed = Math.floor(random() * 9999);
        const bend = (random() - 0.5) * 0.9;
        const age = random();
        const points: TubePoint[] = [];
        let px = x;
        let py = y;
        for (let step = 0; step <= 12; step++) {
          const t = step / 12;
          const way = angle + bend * t;
          points.push({
            x: px,
            y: py,
            z: z - wide * 0.7 + Math.sin(t * Math.PI) * 5,
            r: Math.max(
              1.4,
              wide * Math.pow(Math.sin(Math.PI * (0.08 + t * 0.9)), 0.8) * (1 + (step % 2) * 0.14),
            ),
          });
          px += (Math.cos(way) * long) / 12;
          py += (Math.sin(way) * long) / 12;
        }
        addTube(relief, points, (along, round, radius, _z, out) => {
          const rib = 1 - ease(0.05, 0.2, Math.abs(round));
          const mottled = layered(along / 16, round * 1.6, seed, 2);
          out.r = WRACK[0] / 255;
          out.g = WRACK[1] / 255;
          out.b = WRACK[2] / 255;
          blend(out, WRACK_PALE, ease(-0.1, 0.6, mottled + age * 0.5 - 0.2) * 0.6);
          blend(out, WRACK_DARK, ease(0, 0.5, -mottled) * 0.5 + rib * 0.34);
          // A blade is flat, and folded a little along its rib.
          return -Math.sqrt(1 - Math.min(1, round * round)) * radius * 0.62 - rib * 1.2;
        });
      };
      const floats: { x: number; y: number; z: number; r: number }[] = [];
      const grow = (
        x0: number,
        y0: number,
        heading: number,
        length: number,
        lift: number,
        depth: number,
      ): void => {
        let x = x0;
        let y = y0;
        let angle = heading;
        const turn = (random() - 0.5) * 0.14;
        const points: TubePoint[] = [{ x, y, z: lift, r: depth === 0 ? 4.4 : 3 }];
        const steps = Math.round(length / 14);
        for (let step = 1; step <= steps; step++) {
          angle += turn + (random() - 0.5) * 0.16;
          x += Math.cos(angle) * 14;
          y += Math.sin(angle) * 14;
          if (Math.hypot(x - centre, y - centre) > 262) break;
          const z = lift + Math.sin(step * 0.7) * 2;
          points.push({
            x,
            y,
            z,
            r: Math.max(1.8, (depth === 0 ? 4.4 : 3) * (1 - (step / steps) * 0.5)),
          });
          const hand = step % 2 === 0 ? 1 : -1;
          if (step > 1) {
            const long = (46 + random() * 32) * (depth === 0 ? 1 : 0.8);
            blade(x, y, angle + hand * (0.55 + random() * 0.45), long, 5 + random() * 3, z);
          }
          if (random() < 0.27) {
            const away = angle - hand * (0.9 + random() * 0.6);
            const reach = 13 + random() * 9;
            floats.push({
              x: x + Math.cos(away) * reach,
              y: y + Math.sin(away) * reach,
              z: z + 4,
              r: 5 + random() * 3.6,
            });
            addTube(
              relief,
              [
                { x, y, z, r: 1.7 },
                { x: x + Math.cos(away) * reach, y: y + Math.sin(away) * reach, z: z + 3, r: 1.7 },
              ],
              stemSkin,
            );
          }
          if (depth === 0 && step > 3 && step % 5 === 0) {
            grow(x, y, angle + hand * 0.7, length * 0.42, lift + 3, 1);
          }
        }
        if (points.length > 1) addTube(relief, points, stemSkin);
      };
      const stems = 8;
      for (let index = 0; index < stems; index++) {
        const heading = (index / stems) * TAU + (random() - 0.5) * 0.55;
        grow(
          centre + (random() - 0.5) * 24,
          centre + (random() - 0.5) * 24,
          heading,
          180 + random() * 80,
          8 + random() * 16,
          0,
        );
      }
      for (const one of floats) {
        addTube(
          relief,
          [
            { x: one.x - 0.6, y: one.y, z: one.z, r: one.r },
            { x: one.x + 0.6, y: one.y, z: one.z, r: one.r },
          ],
          (_along, round, _radius, _z, out) => {
            out.r = WRACK_PALE[0] / 255;
            out.g = WRACK_PALE[1] / 255;
            out.b = WRACK_PALE[2] / 255;
            blend(out, WRACK, 0.2 + Math.abs(round) * 0.45);
            return 0;
          },
        );
      }
      const lit = lightUp(relief, {
        ...MOON,
        reach: 40,
        light: [1.08, 1.06, 1.06],
        shade: [0.82, 0.86, 1],
      });
      shadeOnBed(ctx, relief, lit, 0.3, 1323);
      layDown(ctx, random, relief, lit, TWIG_PASSES, 1323, undefined, false);
      // The moon on each float.
      for (const one of floats) {
        ctx.fillStyle = 'rgba(232,236,224,0.55)';
        ctx.beginPath();
        ctx.ellipse(
          one.x - one.r * 0.34,
          one.y - one.r * 0.4,
          one.r * 0.24,
          one.r * 0.16,
          -0.7,
          0,
          TAU,
        );
        ctx.fill();
      }
    },
  },
  384,
);

export const CHANNEL: Readonly<Record<string, Painter>> = {
  'channel.bed': channelBed,
  'channel.wall': wall,
  'channel.boulder.a': boulder(1309, SLATE_BLUE, 0.9, 0.5, 0.35),
  'channel.boulder.b': boulder(1312, SLATE_GREY, 0.8, -0.35, -0.5),
  'channel.crevice': crevice,
  'channel.seaFan': seaFan,
  'food.seaweed': seaweed,
};
