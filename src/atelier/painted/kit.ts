import {
  rgba,
  sampleCurve,
  tracePath,
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../../art/paint';
import { seededRandom } from '../../core/random';
import { finish, lookOf, paintPass, pores, underpaint, type Pass } from './brush';
import {
  addTube,
  blurField,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Lighting,
  type Lit,
  type Relief,
  type Skin,
  type TubePoint,
} from './relief';

/**
 * What the painted places share: the colours of mud, bark and algae, the way
 * roots are bent and sunk, beds that repeat, and small things on their own.
 */
export const MUD: Rgb = [89, 69, 48];
export const SILT: Rgb = [121, 100, 73];
export const PEAT: Rgb = [58, 44, 31];
export const RUST: Rgb = [101, 72, 46];
export const SAND: Rgb = [128, 111, 84];
export const SAND_PALE: Rgb = [158, 142, 112];
export const OLIVE: Rgb = [93, 91, 56];
export const BARK: Rgb = [84, 65, 49];
export const BARK_GREY: Rgb = [112, 98, 79];
export const BARK_RED: Rgb = [94, 64, 46];
export const BARK_DARK: Rgb = [44, 33, 26];
export const LENTICEL: Rgb = [170, 148, 118];
export const ALGAE: Rgb = [101, 104, 54];
export const ALGAE_LIGHT: Rgb = [150, 151, 84];
export const ALGAE_DARK: Rgb = [58, 60, 33];
export const ALGAE_BROWN: Rgb = [104, 86, 46];

export const TAU = Math.PI * 2;

export const LIGHT: Lighting = {
  steep: 1.05,
  reach: 110,
  light: [1.14, 1.05, 0.9],
  shade: [0.8, 0.9, 1.02],
  relief: 1,
  hollow: 0.85,
};

export function blend(out: { r: number; g: number; b: number }, to: Rgb, share: number): void {
  const s = clamp(share);
  out.r += (to[0] / 255 - out.r) * s;
  out.g += (to[1] / 255 - out.g) * s;
  out.b += (to[2] / 255 - out.b) * s;
}

/**
 * The bark of a red mangrove's prop root under water: furrowed along its
 * length, dotted with pale pores, dusted with silt on top, green lower down.
 */
export function bark(seed: number, tone = 0): Skin {
  return (along, round, radius, height, out) => {
    const turn = round * 2.2;
    const furrow = noise(along / 46, turn * 2.6 + noise(along / 30, turn, seed + 5) * 0.7, seed);
    const deep = Math.pow(1 - Math.abs(furrow), 5);
    const rough = layered(along / 13, turn * 3.2, seed + 11, 3);
    const broad = layered(along / 90, turn * 0.8, seed + 23, 2);
    out.r = BARK[0] / 255;
    out.g = BARK[1] / 255;
    out.b = BARK[2] / 255;
    blend(out, BARK_RED, 0.35 + broad * 0.8 + tone);
    blend(out, BARK_GREY, ease(0.05, 0.6, rough + broad * 0.5) * 0.7);
    blend(out, BARK_DARK, deep * 0.75);
    // Silt settles on what faces up; a green film grows near the mud.
    const top = 1 - Math.abs(round);
    blend(out, SILT, ease(0.4, 1, top) * ease(-0.35, 0.6, rough * 0.6 + broad) * 0.5);
    const low = 1 - ease(6, 46, height);
    blend(out, ALGAE, low * ease(-0.2, 0.45, broad + rough * 0.6) * 0.5);
    blend(out, MUD, (1 - ease(1, 20, height)) * 0.9);
    return radius * (rough * 0.09 - deep * 0.1 + broad * 0.07);
  };
}

export function lineOf(points: readonly TubePoint[], samples: number): TubePoint[] {
  const flat = sampleCurve(points as readonly Point[], samples);
  const rest = sampleCurve(
    points.map((point) => ({ x: point.z, y: point.r })),
    samples,
  );
  return flat.map((point, index) => ({
    x: point.x,
    y: point.y,
    z: (rest[index] as Point).x,
    r: Math.max(1.5, (rest[index] as Point).y),
  }));
}

/** Bends a line a little, so that nothing is drawn with a compass. `wave` is how many points a bend takes. */
export function gnarl(points: TubePoint[], seed: number, far: number, wave = 9): TubePoint[] {
  return points.map((point, index) => {
    const hold = Math.sin(Math.PI * clamp((index / points.length) * 1.02));
    return {
      x: point.x + layered(index / wave, 0.5, seed, 2) * far * hold,
      y: point.y + layered(index / wave, 7.5, seed + 3, 2) * far * hold,
      z: point.z,
      r: point.r * (1 + layered(index / (wave * 0.55), 3.5, seed + 9, 2) * 0.16),
    };
  });
}

/** Fine roots that leave a root near its end, wander over the mud and sink into it. */
export function fineRoots(
  relief: Relief,
  random: () => number,
  at: TubePoint,
  heading: number,
  count: number,
  spread: number,
  reach: number,
  thick: number,
  seed: number,
): void {
  for (let index = 0; index < count; index++) {
    const share = count === 1 ? 0.5 : (index + 0.5) / count;
    const angle = heading + (share - 0.5) * spread + (random() - 0.5) * 0.7;
    const long = reach * (0.45 + random() * 0.8);
    const bend = (random() < 0.5 ? -1 : 1) * (0.25 + random() * 0.7);
    const r = thick * (0.65 + random() * 0.6);
    const on = (far: number, turn: number, z: number, wide: number): TubePoint => ({
      x: at.x + Math.cos(angle + bend * turn) * long * far,
      y: at.y + Math.sin(angle + bend * turn) * long * far,
      z,
      r: Math.max(1.6, r * wide),
    });
    const points = [
      { x: at.x, y: at.y, z: at.z, r: r * 1.3 },
      on(0.3, 0.1, at.z * 0.45 + 3, 1),
      on(0.62, 0.5, r * 0.35, 0.72),
      on(0.86, 0.85, 0, 0.5),
      on(1.05, 1.15, -r * 0.45, 0.3),
    ];
    addTube(relief, gnarl(lineOf(points, 30), seed + index * 13, 9), bark(seed + index));
  }
}

export const ROOT_PASSES: readonly Pass[] = [
  { size: 10, length: 6, gap: 0.6, alpha: 0.5, stray: 0.1 },
  { size: 5, length: 8, gap: 0.62, alpha: 0.5, stray: 0.1 },
  { size: 2.6, length: 9, gap: 0.8, alpha: 0.55, stray: 0.1, where: 12 },
  { size: 1.4, length: 8, gap: 1.2, alpha: 0.6, stray: 0.1, where: 18 },
];

/** Shade thrown on the bed by what stands over it, as one thin dark wash. */
export function shadeOnBed(
  ctx: CanvasRenderingContext2D,
  relief: Relief,
  lit: Lit,
  strength: number,
  seed: number,
  /** How far from the middle the shade is gone, as a share of half the picture, or how much is left at a pixel. */
  gone: number | ((x: number, y: number) => number) = 0.99,
): void {
  const { w, h } = relief;
  const image = ctx.createImageData(w, h);
  const cast = blurField(lit.shadow, w, h, 9);
  const close = blurField(relief.cover, w, h, 9);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const uneven = 1 + noise(x / 16, y / 16, seed) * 0.28 + noise(x / 5, y / 5, seed + 1) * 0.12;
      const rim = Math.hypot(x / w - 0.5, y / h - 0.5) * 2;
      const dark =
        clamp((cast[i] as number) * 0.8 + (close[i] as number) * 0.55) *
        strength *
        uneven *
        (typeof gone === 'number' ? 1 - ease(gone * 0.7, gone, rim) : gone(x, y));
      image.data[i * 4] = 30;
      image.data[i * 4 + 1] = 23;
      image.data[i * 4 + 2] = 20;
      image.data[i * 4 + 3] = clamp(dark) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function sheetOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [
    canvas,
    canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D,
  ];
}

/** Paint a relief on its own sheet and lay it over the picture. */
export function layDown(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  relief: Relief,
  lit: Lit,
  passes: readonly Pass[],
  seed: number,
  keep?: (x: number, y: number) => number,
  /** Bark has pores. Mud and leaves have none. */
  porous = true,
): void {
  const [canvas, sheet] = sheetOf(relief.w, relief.h);
  const look = lookOf(relief, lit);
  underpaint(sheet, look, 5);
  for (const pass of passes) paintPass(sheet, random, look, pass);
  if (porous) pores(sheet, random, look, lit, LENTICEL);
  finish(sheet, look, { grain: 0.13, rim: 0.3, wander: 1, seed, keep });
  ctx.drawImage(canvas, 0, 0);
}

export interface AlgaeTones {
  dark: Rgb;
  mid: Rgb;
  light: Rgb;
  brown: Rgb;
}

const ALGAE_TONES: AlgaeTones = {
  dark: ALGAE_DARK,
  mid: ALGAE,
  light: ALGAE_LIGHT,
  brown: ALGAE_BROWN,
};

/** A film of algae: short soft threads laid in tufts, thick here and missing there. */
export function algae(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  /** The sheet's size: one number for a square. */
  size: number | { w: number; h: number },
  /** How thick the film is at a point, 0 to 1. */
  thick: (x: number, y: number) => number,
  seed: number,
  scale: number,
  strength: number,
  tones: AlgaeTones = ALGAE_TONES,
): void {
  const { w, h } = typeof size === 'number' ? { w: size, h: size } : size;
  const step = 3.1 * scale;
  const spots: [number, number, number][] = [];
  for (let y = 4; y < h - 4; y += step) {
    for (let x = 4; x < w - 4; x += step) {
      const px = x + (random() - 0.5) * step * 1.6;
      const py = y + (random() - 0.5) * step * 1.6;
      const film = thick(px, py);
      if (film > 0.04 && random() < 0.25 + film) spots.push([px, py, film]);
    }
  }
  ctx.save();
  ctx.lineCap = 'round';
  // The film itself: thin overlapping washes, green here and brown there.
  for (const [x, y, film] of spots) {
    const age = noise(x / (30 * scale), y / (30 * scale), seed + 6);
    const tone = age > 0.12 ? tones.brown : random() < 0.45 ? tones.dark : tones.mid;
    ctx.fillStyle = rgba(tone, 0.11 * film * strength);
    ctx.beginPath();
    ctx.ellipse(x, y, (4 + random() * 8) * scale, (3 + random() * 5) * scale, random() * 3, 0, TAU);
    ctx.fill();
  }
  // Then its threads, fine and short, that all lie the way the water last ran.
  for (const layer of [0, 1, 2]) {
    for (const [x, y, film] of spots) {
      if (random() < 0.35) continue;
      const tuft = noise(x / (20 * scale), y / (20 * scale), seed + 2);
      const lie = noise(x / (60 * scale), y / (60 * scale), seed + 4) * 2.2 + tuft * 0.8;
      if (layer === 2 && tuft < 0.08) continue;
      const long = (2.5 + random() * 5) * scale * (0.6 + film * 0.6);
      const base = layer === 0 ? tones.dark : layer === 1 ? tones.mid : tones.light;
      const shade = 0.85 + random() * 0.3;
      ctx.strokeStyle = rgba(
        [Math.round(base[0] * shade), Math.round(base[1] * shade), Math.round(base[2] * shade)],
        (layer === 2 ? 0.34 : 0.26) * clamp(0.2 + film) * strength,
      );
      ctx.lineWidth = (layer === 0 ? 2.2 : layer === 1 ? 1.5 : 0.9) * scale;
      const off = layer === 0 ? 1.2 * scale : 0;
      const curl = (random() - 0.5) * 0.9;
      ctx.beginPath();
      ctx.moveTo(x + off, y + off);
      ctx.quadraticCurveTo(
        x + Math.cos(lie) * long * 0.6 + off,
        y + Math.sin(lie) * long * 0.6 + off,
        x + Math.cos(lie + curl) * long + off,
        y + Math.sin(lie + curl) * long + off,
      );
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * A low heap of mud round the middle of a picture, uneven. Returns how much of
 * it is kept at each pixel, so that it thins into the bed.
 */
export function heap(relief: Relief, centre: number, solid: number, seed: number): Float32Array {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const kept = new Float32Array(w * h).fill(1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const uneven = layered(x / 70, y / 70, seed + 301, 3);
      const far = Math.hypot(x - centre, y - centre) / solid + uneven * 0.3;
      if (far > 1.2) continue;
      const i = y * w + x;
      const lumps = layered(x / 22, y / 22, seed + 307, 3);
      const z = 30 * (1 - ease(0.1, 1.2, far)) + lumps * 5 * (1 - ease(0.8, 1.2, far));
      if (z <= 0.4) continue;
      relief.z[i] = z;
      out.r = MUD[0] / 255;
      out.g = MUD[1] / 255;
      out.b = MUD[2] / 255;
      blend(out, PEAT, ease(-0.1, 0.5, -lumps) * 0.6);
      blend(out, SILT, ease(0.05, 0.55, lumps + uneven * 0.4) * 0.5);
      blend(out, ALGAE, ease(0, 0.45, uneven - lumps * 0.3) * 0.4);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      kept[i] = 1 - ease(0.62, 1.1, far);
      const turn = Math.atan2(y - centre, x - centre) + Math.PI / 2 + lumps;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  return kept;
}

/** A bed that repeats in both directions. */
export function bed(
  seed: number,
  size: number,
  build: (relief: Relief, random: () => number) => void,
  light: Lighting,
  passes: readonly Pass[],
  after?: (ctx: CanvasRenderingContext2D, random: () => number) => void,
): Painter {
  return {
    width: size,
    height: size,
    paint(ctx) {
      const random = seededRandom(seed);
      const relief = makeRelief(size, size);
      relief.cover.fill(1);
      build(relief, random);
      const lit = lightUp(relief, light);
      const look = lookOf(relief, lit, true);
      const [canvas, sheet] = sheetOf(size, size);
      underpaint(sheet, look, 8);
      for (const pass of passes) paintPass(sheet, random, look, pass);
      after?.(sheet, random);
      finish(sheet, look, { grain: 0.1, rim: 0, wander: 0, seed, wrap: true });
      ctx.drawImage(canvas, 0, 0);
    },
  };
}

export const BED_LIGHT: Lighting = {
  steep: 0.9,
  reach: 26,
  light: [1.16, 1.09, 0.95],
  shade: [0.86, 0.92, 0.98],
  relief: 0.75,
  hollow: 0.9,
  wrap: true,
};

export const BED_PASSES: readonly Pass[] = [
  { size: 15, length: 2.4, gap: 0.6, alpha: 0.45, stray: 0.1 },
  { size: 7, length: 2.4, gap: 0.7, alpha: 0.42, stray: 0.1 },
  { size: 3.2, length: 2.2, gap: 1, alpha: 0.5, stray: 0.12, where: 12 },
  { size: 1.6, length: 1.8, gap: 1.5, alpha: 0.6, stray: 0.12, where: 18 },
];

export function setColour(
  relief: Relief,
  i: number,
  out: { r: number; g: number; b: number },
): void {
  relief.r[i] = out.r;
  relief.g[i] = out.g;
  relief.b[i] = out.b;
}

/** Raise or dig a small round thing in a bed that repeats. */
export function dot(
  relief: Relief,
  cx: number,
  cy: number,
  reach: number,
  shape: (far: number, i: number) => void,
): void {
  const { w, h } = relief;
  for (let dy = -Math.ceil(reach); dy <= reach; dy++) {
    for (let dx = -Math.ceil(reach); dx <= reach; dx++) {
      const far = Math.hypot(dx, dy) / reach;
      if (far > 1) continue;
      const x = (((Math.round(cx) + dx) % w) + w) % w;
      const y = (((Math.round(cy) + dy) % h) + h) % h;
      shape(far, y * w + x);
    }
  }
}

/** Crumbs of leaf and shell on a bed that repeats, each with its own small shade. */
export function crumbs(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  count: number,
  tones: readonly Rgb[],
  length: readonly [number, number],
): void {
  scatter(ctx, random, count, tones, length, (reach, draw) =>
    wrapped(size, random() * size, random() * size, reach, draw),
  );
}

/** The same in one part of a picture that does not repeat. */
export function crumbsIn(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  zone: { x: number; y: number; w: number; h: number },
  count: number,
  tones: readonly Rgb[],
  length: readonly [number, number],
): void {
  scatter(ctx, random, count, tones, length, (_reach, draw) =>
    draw(zone.x + random() * zone.w, zone.y + random() * zone.h),
  );
}

function scatter(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  count: number,
  tones: readonly Rgb[],
  length: readonly [number, number],
  place: (reach: number, draw: (x: number, y: number) => void) => void,
): void {
  for (let index = 0; index < count; index++) {
    const tone = tones[Math.floor(random() * tones.length)] as Rgb;
    const long = length[0] + random() * random() * (length[1] - length[0]);
    const wide = long * (0.35 + random() * 0.35);
    const angle = random() * TAU;
    const shape = Array.from({ length: 7 }, (_, at) => {
      const turn = (at / 7) * TAU;
      const far = 0.7 + random() * 0.5;
      return { x: Math.cos(turn) * long * far, y: Math.sin(turn) * wide * far };
    });
    const alpha = 0.45 + random() * 0.4;
    place(long * 2, (x, y) => {
      for (const [ox, oy, colour, strength] of [
        [long * 0.18 + 0.6, long * 0.24 + 0.8, [30, 22, 16] as Rgb, 0.4],
        [0, 0, tone, alpha],
        [
          -long * 0.12,
          -wide * 0.2,
          tone.map((c) => Math.min(255, c * 1.25)) as unknown as Rgb,
          alpha * 0.4,
        ],
      ] as const) {
        ctx.save();
        ctx.translate(x + ox, y + oy);
        ctx.rotate(angle);
        const part = strength === alpha * 0.4 ? 0.6 : 1;
        ctx.scale(part, part);
        tracePath(ctx, shape);
        ctx.fillStyle = rgba(colour.map(Math.round) as unknown as Rgb, strength);
        ctx.fill();
        ctx.restore();
      }
    });
  }
}

export const SMALL_PASSES: readonly Pass[] = [
  { size: 5, length: 4, gap: 0.6, alpha: 0.5, stray: 0.12 },
  { size: 2.4, length: 6, gap: 0.8, alpha: 0.55, stray: 0.12, where: 10 },
  { size: 1.2, length: 6, gap: 1.2, alpha: 0.6, stray: 0.1, where: 16 },
];

/** A small thing on its own relief, painted with small brushes, with no shade on the bed but a thin one. */
export function small(
  width: number,
  height: number,
  seed: number,
  build: (relief: Relief, random: () => number) => void,
  shade = 0.4,
  after?: (ctx: CanvasRenderingContext2D, random: () => number) => void,
  /** How much of it is kept at a pixel, for what thins out into the bed. */
  keep?: (x: number, y: number) => number,
): Painter {
  return {
    width,
    height,
    paint(ctx) {
      const random = seededRandom(seed);
      const relief = makeRelief(width, height);
      build(relief, random);
      const lit = lightUp(relief, { ...LIGHT, reach: 24 });
      shadeOnBed(ctx, relief, lit, shade, seed);
      const [canvas, sheet] = sheetOf(width, height);
      const look = lookOf(relief, lit);
      underpaint(sheet, look, 2);
      for (const pass of SMALL_PASSES) paintPass(sheet, random, look, pass);
      after?.(sheet, random);
      finish(sheet, look, { grain: 0.12, rim: keep ? 0 : 0.22, wander: 0.8, seed, keep });
      ctx.drawImage(canvas, 0, 0);
    },
  };
}

export const greyWood =
  (seed: number): Skin =>
  (along, round, radius, _height, out) => {
    const grain = layered(along / 26, round * 3, seed, 3);
    out.r = 112 / 255;
    out.g = 98 / 255;
    out.b = 82 / 255;
    blend(out, [150, 136, 116], ease(-0.1, 0.5, grain) * 0.6);
    blend(out, [58, 48, 40], ease(0.05, 0.5, -grain) * 0.7);
    return radius * grain * 0.16;
  };

/** Which pixels a drawn shape fills, 0 to 1. */
export function maskOf(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): Float32Array {
  const [, ctx] = sheetOf(w, h);
  draw(ctx);
  const data = ctx.getImageData(0, 0, w, h).data;
  return Float32Array.from({ length: w * h }, (_, i) => (data[i * 4 + 3] as number) / 255);
}

/** A picture painted at its own size and kept smaller, `width` pixels wide. */
export function shrunk(painter: Painter, width: number): Painter {
  const height = Math.round((painter.height * width) / painter.width);
  return {
    width,
    height,
    paint(ctx) {
      const [canvas, sheet] = sheetOf(painter.width, painter.height);
      painter.paint(sheet, painter.width, painter.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, width, height);
    },
  };
}

/** Take the light away from what is lit, as deep under a tree. `left` is how much stays at a pixel. */
export function dim(lit: Lit, w: number, left: (x: number, y: number) => number): void {
  for (let i = 0; i < lit.r.length; i++) {
    const share = left(i % w, Math.floor(i / w));
    // The red goes first under water.
    lit.r[i] = (lit.r[i] as number) * share;
    lit.g[i] = (lit.g[i] as number) * (share + (1 - share) * 0.04);
    lit.b[i] = (lit.b[i] as number) * (share + (1 - share) * 0.07);
  }
}

/** How much of itself a strip is painted with on either side, so that its ends meet. */
const SIDE = 128;
/** Over how many pixels the two ends are mixed. */
const MIX = 72;

/**
 * A strip that repeats sideways. `draw` paints it on a wider sheet, where
 * whatever crosses one end must be there at the other: `again` calls back for
 * each place a thing stands in. The strokes of the two ends differ, so they are
 * mixed over a few pixels.
 */
export function strip(
  width: number,
  height: number,
  draw: (
    sheet: CanvasRenderingContext2D,
    w: number,
    again: (put: (shift: number) => void) => void,
  ) => void,
): Painter {
  return {
    width,
    height,
    paint(ctx) {
      const wide = width + SIDE * 2;
      const [, sheet] = sheetOf(wide, height);
      draw(sheet, wide, (put) => {
        for (const shift of [-width, 0, width]) put(SIDE + shift);
      });
      const from = sheet.getImageData(0, 0, wide, height).data;
      const image = ctx.createImageData(width, height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const here = (y * wide + x + SIDE) * 4;
          const there = here + width * 4;
          const other = x < MIX ? 1 - ease(0, MIX, x) : 0;
          const a = from[here + 3] as number;
          const b = other > 0 ? (from[there + 3] as number) : 0;
          const alpha = a * (1 - other) + b * other;
          const o = (y * width + x) * 4;
          for (let c = 0; c < 3; c++) {
            const one = (from[here + c] as number) * a * (1 - other);
            const two = other > 0 ? (from[there + c] as number) * b * other : 0;
            image.data[o + c] = alpha > 0 ? (one + two) / alpha : 0;
          }
          image.data[o + 3] = alpha;
        }
      }
      ctx.putImageData(image, 0, 0);
    },
  };
}

/** Lay a tube at a distance from where its points say. */
export function addTubeAt(
  relief: Relief,
  points: readonly TubePoint[],
  dx: number,
  skin: Skin,
): void {
  addTube(
    relief,
    points.map((point) => ({ ...point, x: point.x + dx })),
    skin,
  );
}
