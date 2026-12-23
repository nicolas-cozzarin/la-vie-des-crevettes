import { sampleProfile, type Painter, type Point, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { finish, lookOf, paintPass, underpaint, type Pass } from './brush';
import { LIGHT, maskOf, setColour, shadeOnBed, sheetOf } from './kit';
import {
  blurField,
  clamp,
  lightUp,
  makeRelief,
  type Lit,
  type Relief,
  type TubePoint,
} from './relief';

/**
 * What the painted animals and the litter share. The game turns the animals
 * every way, so the light on them comes from nearly straight above, and the
 * shade they throw is a picture of its own (`shadow.soft`). Same outlines and
 * joints as the ones the game draws, so that their parts still meet.
 */
export type Colour = { r: number; g: number; b: number };

export const setTo = (out: Colour, tone: Rgb): void => {
  out.r = tone[0] / 255;
  out.g = tone[1] / 255;
  out.b = tone[2] / 255;
};

/** How far each pixel of a shape is from its edge, in pixels. */
export function depthOf(mask: Float32Array, w: number, h: number): Float32Array {
  const far = new Float32Array(w * h);
  const step = Math.SQRT2;
  for (let i = 0; i < far.length; i++) far[i] = (mask[i] as number) > 0.5 ? 1e6 : 0;
  const at = (x: number, y: number): number =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : (far[y * w + x] as number);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (far[i] === 0) continue;
      far[i] = Math.min(
        at(x - 1, y) + 1,
        at(x, y - 1) + 1,
        at(x - 1, y - 1) + step,
        at(x + 1, y - 1) + step,
      );
    }
  }
  for (let y = h - 1; y >= 0; y--) {
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (far[i] === 0) continue;
      far[i] = Math.min(
        far[i] as number,
        at(x + 1, y) + 1,
        at(x, y + 1) + 1,
        at(x + 1, y + 1) + step,
        at(x - 1, y + 1) + step,
      );
    }
  }
  return far;
}

export interface Swell {
  /** How high it lies over what is under it, and how much higher its middle is. */
  base: number;
  high: number;
  /** How far in from the edge it is still rounded, in pixels. */
  round: number;
}

/** What a shape is like at one pixel. `deep` is 0 at its edge and 1 where it is full. */
export type Hide = (x: number, y: number, deep: number, out: Colour) => number;

/** Lay a rounded shape over the relief: a body, a shell, a fin. */
export function addShape(
  relief: Relief,
  draw: (ctx: CanvasRenderingContext2D) => void,
  swell: Swell,
  hide: Hide,
  /** Which way the brush goes at a pixel. */
  lie: (x: number, y: number) => number,
): void {
  const { w, h } = relief;
  const mask = maskOf(w, h, draw);
  const far = blurField(depthOf(mask, w, h), w, h, Math.max(1, swell.round * 0.12));
  const out: Colour = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((mask[i] as number) < 0.5) continue;
      const deep = clamp((far[i] as number) / swell.round);
      const dome = Math.sqrt(1 - (1 - deep) * (1 - deep));
      const z = swell.base + swell.high * dome + hide(x, y, deep, out);
      if (z <= (relief.z[i] as number) && (relief.cover[i] as number) > 0) continue;
      relief.z[i] = z;
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = lie(x, y);
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
}

/** A path through straight corners, for a shape. */
export const corners =
  (points: readonly Point[]) =>
  (ctx: CanvasRenderingContext2D): void => {
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.closePath();
    ctx.fill();
  };

/** A line of points for a limb: each is x, y, how high, how thick (half its width). */
export const limb = (...points: (readonly [number, number, number, number])[]): TubePoint[] =>
  points.map(([x, y, z, r]) => ({ x, y, z, r }));

/** A long body seen from above, as wide as its profile says on either side of `mid`. */
export function spindle(
  relief: Relief,
  profile: readonly (readonly [number, number])[],
  mid: number,
  high: number,
  hide: (u: number, v: number, x: number, y: number, out: Colour) => number,
): void {
  const steps = sampleProfile(profile, 200);
  const first = steps[0] as readonly [number, number];
  const last = steps[steps.length - 1] as readonly [number, number];
  const out: Colour = { r: 0, g: 0, b: 0 };
  const most = Math.max(...steps.map(([, half]) => half));
  for (let x = Math.ceil(first[0]); x < last[0]; x++) {
    let index = 0;
    while (index < steps.length - 2 && (steps[index + 1] as readonly [number, number])[0] < x)
      index++;
    const a = steps[index] as readonly [number, number];
    const b = steps[index + 1] as readonly [number, number];
    const half = a[1] + (b[1] - a[1]) * clamp((x - a[0]) / Math.max(1e-6, b[0] - a[0]));
    for (let y = Math.floor(mid - half); y <= mid + half; y++) {
      const v = (y + 0.5 - mid) / Math.max(1, half);
      if (Math.abs(v) >= 1 || y < 0 || y >= relief.h) continue;
      const i = y * relief.w + x;
      const u = (x - first[0]) / (last[0] - first[0]);
      const z =
        6 + high * Math.sqrt(1 - v * v) * Math.pow(half / most, 0.6) + hide(u, v, x, y, out);
      if ((relief.cover[i] as number) > 0 && z <= (relief.z[i] as number)) continue;
      relief.z[i] = z;
      relief.r[i] = out.r;
      relief.g[i] = out.g;
      relief.b[i] = out.b;
      relief.cover[i] = 1;
      relief.fx[i] = 1;
      relief.fy[i] = ((b[1] - a[1]) / Math.max(1e-6, b[0] - a[0])) * v;
    }
  }
}

const PASSES: readonly Pass[] = [
  { size: 5, length: 3.4, gap: 0.55, alpha: 0.5, stray: 0.09 },
  { size: 2.6, length: 4.4, gap: 0.7, alpha: 0.55, stray: 0.1, where: 7 },
  { size: 1.3, length: 5, gap: 1, alpha: 0.6, stray: 0.1, where: 11 },
];

export interface Figure {
  width: number;
  height: number;
  seed: number;
  build: (relief: Relief, random: () => number) => void;
  /**
   * How much of what is under the strokes shows through them, 0 to 1. Small
   * marks, such as scales and bands, are lost under a brush wider than they are.
   */
  crisp?: number;
  /** Drawn first, under it: thin legs. */
  under?: (ctx: CanvasRenderingContext2D) => void;
  /** Drawn over the strokes, on the thing alone. */
  after?: (ctx: CanvasRenderingContext2D, random: () => number) => void;
  /** Drawn last, wherever it is: eyes, feelers. */
  over?: (ctx: CanvasRenderingContext2D, random: () => number) => void;
  /** How much of it is kept at a pixel: a fin lets the water through. */
  keep?: (x: number, y: number) => number;
  /** How steeply the light falls. Higher is flatter. */
  steep?: number;
  relief?: number;
  /** The brushes, for a picture larger or smaller than most. */
  brush?: number;
  /** How long the strokes are. Short on a hard shell, where long ones read as fur or wood. */
  stroke?: number;
  rim?: number;
  /** The thin shade it throws on the bed, 0 to 1: for what lies there and never turns. */
  shade?: number;
  /** Changes the light on it, once worked out: a gleam on wet plastic. */
  shine?: (relief: Relief, lit: Lit) => void;
  /** How far its edge wanders. */
  wander?: number;
}

function showThrough(ctx: CanvasRenderingContext2D, lit: Lit, share: number): void {
  const image = ctx.getImageData(0, 0, ctx.canvas.width, ctx.canvas.height);
  const { data } = image;
  for (let i = 0; i < lit.r.length; i++) {
    const o = i * 4;
    if (data[o + 3] === 0) continue;
    for (const [c, from] of [lit.r, lit.g, lit.b].entries()) {
      const painted = data[o + c] as number;
      data[o + c] = painted + (clamp(from[i] as number) * 255 - painted) * share;
    }
  }
  ctx.putImageData(image, 0, 0);
}

export function figure(how: Figure): Painter {
  const { width, height, seed } = how;
  return {
    width,
    height,
    paint(ctx) {
      const random = seededRandom(seed);
      const relief = makeRelief(width, height);
      how.build(relief, random);
      const lit = lightUp(relief, {
        ...LIGHT,
        reach: 24,
        steep: how.steep ?? 2,
        relief: how.relief ?? 0.9,
        light: [1.12, 1.07, 0.97],
        shade: [0.86, 0.92, 1],
      });
      if (how.shade) shadeOnBed(ctx, relief, lit, how.shade, seed);
      how.shine?.(relief, lit);
      const look = lookOf(relief, lit);
      const [canvas, sheet] = sheetOf(width, height);
      underpaint(sheet, look, 2);
      const brush = how.brush ?? 1;
      for (const pass of PASSES) {
        paintPass(sheet, random, look, {
          ...pass,
          size: pass.size * brush,
          length: pass.length * (how.stroke ?? 1),
        });
      }
      showThrough(sheet, lit, how.crisp ?? 0.3);
      if (how.after) {
        sheet.save();
        sheet.globalCompositeOperation = 'source-atop';
        how.after(sheet, random);
        sheet.restore();
      }
      finish(sheet, look, {
        grain: 0.1,
        rim: how.rim ?? 0.34,
        wander: how.wander ?? 0.25,
        seed,
        keep: how.keep,
      });
      how.under?.(ctx);
      ctx.drawImage(canvas, 0, 0);
      how.over?.(ctx, random);
    },
  };
}

/** A dark line with a pale one beside it, drawn over the strokes: where two plates meet. */
export function seam(
  ctx: CanvasRenderingContext2D,
  points: readonly Point[],
  dark: string,
  pale: string,
  wide: number,
  shift: readonly [number, number] = [0.8, 1],
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [dx, dy, tone, width] of [
    [shift[0] * wide * 0.7, shift[1] * wide * 0.7, pale, wide * 0.8],
    [0, 0, dark, wide],
  ] as const) {
    ctx.strokeStyle = tone;
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x + dx, point.y + dy);
      else ctx.lineTo(point.x + dx, point.y + dy);
    });
    ctx.stroke();
  }
}
