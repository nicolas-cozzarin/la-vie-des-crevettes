import type { Rgb } from '../../art/paint';

/**
 * A thing modelled before it is painted: how high it stands above the bed at
 * each pixel, what colour it is, and which way its surface runs. The light is
 * worked out from the height, so that every root throws its own shadow on the
 * one below. `brush.ts` then paints what this describes, stroke by stroke.
 */
export interface Relief {
  w: number;
  h: number;
  /** Height above the bed, in pixels. 0 on the bed itself. */
  z: Float32Array;
  /** Colour before light, 0 to 1. */
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  /** 1 where there is something, 0 on the bare bed. */
  cover: Float32Array;
  /** Which way the surface runs: the direction a brush would follow. */
  fx: Float32Array;
  fy: Float32Array;
}

export function makeRelief(w: number, h: number): Relief {
  const field = (): Float32Array => new Float32Array(w * h);
  const relief = {
    w,
    h,
    z: field(),
    r: field(),
    g: field(),
    b: field(),
    cover: field(),
    fx: field(),
    fy: field(),
  };
  relief.fx.fill(1);
  return relief;
}

/** A whole number spread over 0 to 1, the same every time. */
function hash(x: number, y: number, seed: number): number {
  let n = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed, 2147483647);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  n ^= n >>> 16;
  return (n >>> 0) / 4294967296;
}

function wrapTo(value: number, period: number): number {
  return period > 0 ? ((value % period) + period) % period : value;
}

/** Slopes to choose from, all round. */
const SLOPES = 256;
const slopeX = Float32Array.from({ length: SLOPES }, (_, i) =>
  Math.cos((i / SLOPES) * Math.PI * 2),
);
const slopeY = Float32Array.from({ length: SLOPES }, (_, i) =>
  Math.sin((i / SLOPES) * Math.PI * 2),
);

function corner(cx: number, cy: number, seed: number, dx: number, dy: number): number {
  const which = (hash(cx, cy, seed) * SLOPES) | 0;
  return (slopeX[which] as number) * dx + (slopeY[which] as number) * dy;
}

/** Smooth noise, about -1 to 1. With periods, it repeats after that many cells. */
export function noise(x: number, y: number, seed: number, periodX = 0, periodY = periodX): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const tx = x - x0;
  const ty = y - y0;
  const left = wrapTo(x0, periodX);
  const right = wrapTo(x0 + 1, periodX);
  const above = wrapTo(y0, periodY);
  const below = wrapTo(y0 + 1, periodY);
  const sx = tx * tx * tx * (tx * (tx * 6 - 15) + 10);
  const sy = ty * ty * ty * (ty * (ty * 6 - 15) + 10);
  const a = corner(left, above, seed, tx, ty);
  const b = corner(right, above, seed, tx - 1, ty);
  const c = corner(left, below, seed, tx, ty - 1);
  const d = corner(right, below, seed, tx - 1, ty - 1);
  const top = a + (b - a) * sx;
  const low = c + (d - c) * sx;
  return (top + (low - top) * sy) * 1.5;
}

/** Noise with finer noise on it. */
export function layered(
  x: number,
  y: number,
  seed: number,
  octaves: number,
  periodX = 0,
  periodY = periodX,
): number {
  let sum = 0;
  let size = 1;
  let total = 0;
  let scale = 1;
  for (let octave = 0; octave < octaves; octave++) {
    sum += noise(x * scale, y * scale, seed + octave * 17, periodX * scale, periodY * scale) * size;
    total += size;
    size *= 0.5;
    scale *= 2;
  }
  return sum / total;
}

/**
 * Cells like dried mud: how far a point is from the nearest crack, 0 on it, and
 * which cell it lies in, 0 to 1.
 */
export function cells(x: number, y: number, seed: number, periodX = 0): [number, number] {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let first = 9;
  let second = 9;
  let which = 0;
  for (let j = -1; j <= 1; j++) {
    for (let i = -1; i <= 1; i++) {
      const kx = wrapTo(cx + i, periodX);
      const far = Math.hypot(
        cx + i + 0.15 + hash(kx, cy + j, seed) * 0.7 - x,
        cy + j + 0.15 + hash(kx, cy + j, seed + 1) * 0.7 - y,
      );
      if (far < first) {
        second = first;
        first = far;
        which = hash(kx, cy + j, seed + 2);
      } else if (far < second) {
        second = far;
      }
    }
  }
  return [second - first, which];
}

export const clamp = (value: number, low = 0, high = 1): number =>
  value < low ? low : value > high ? high : value;

export const ease = (from: number, to: number, value: number): number => {
  const t = clamp((value - from) / (to - from));
  return t * t * (3 - 2 * t);
};

/** Average over a square, three times: close to a round blur. */
export function blurField(
  source: Float32Array,
  w: number,
  h: number,
  radius: number,
  wrap = false,
): Float32Array {
  const reach = Math.max(1, Math.round(radius / 1.7));
  const span = reach * 2 + 1;
  // Where to read for a place that may lie past the edge.
  const places = (size: number): Int32Array =>
    Int32Array.from({ length: size + span + 1 }, (_, index) => {
      const at = index - reach;
      return wrap ? ((at % size) + size) % size : clamp(at, 0, size - 1);
    });
  const acrossAt = places(w);
  const downAt = places(h);
  let from = source;
  for (let pass = 0; pass < 3; pass++) {
    const across = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let k = 0; k < span; k++) sum += from[row + (acrossAt[k] as number)] as number;
      for (let x = 0; x < w; x++) {
        across[row + x] = sum / span;
        sum +=
          (from[row + (acrossAt[x + span] as number)] as number) -
          (from[row + (acrossAt[x] as number)] as number);
      }
    }
    // Down the picture a whole row at a time, which is far quicker than column by column.
    const down = new Float32Array(w * h);
    const sums = new Float64Array(w);
    for (let k = 0; k < span; k++) {
      const row = (downAt[k] as number) * w;
      for (let x = 0; x < w; x++) sums[x] = (sums[x] as number) + (across[row + x] as number);
    }
    for (let y = 0; y < h; y++) {
      const next = (downAt[y + span] as number) * w;
      const gone = (downAt[y] as number) * w;
      for (let x = 0; x < w; x++) {
        down[y * w + x] = (sums[x] as number) / span;
        sums[x] = (sums[x] as number) + (across[next + x] as number) - (across[gone + x] as number);
      }
    }
    from = down;
  }
  return from;
}

/** One point of a root's middle line: where it is, how high, how thick. */
export interface TubePoint {
  x: number;
  y: number;
  z: number;
  r: number;
}

/** What a tube's skin is like at one spot. Fills in a colour, returns how far it stands out. */
export type Skin = (
  /** Pixels along the tube. */
  along: number,
  /** -1 to 1 round the tube, evenly. */
  round: number,
  radius: number,
  height: number,
  out: { r: number; g: number; b: number },
) => number;

/** Lay a tube over the relief. Whatever is higher hides what is lower. */
export function addTube(relief: Relief, points: readonly TubePoint[], skin: Skin): void {
  const { w, h } = relief;
  const reach = Math.max(...points.map((point) => point.r)) + 2;
  const x0 = Math.max(0, Math.floor(Math.min(...points.map((p) => p.x)) - reach));
  const y0 = Math.max(0, Math.floor(Math.min(...points.map((p) => p.y)) - reach));
  const x1 = Math.min(w - 1, Math.ceil(Math.max(...points.map((p) => p.x)) + reach));
  const y1 = Math.min(h - 1, Math.ceil(Math.max(...points.map((p) => p.y)) + reach));
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  if (bw <= 0 || bh <= 0) return;
  const top = new Float32Array(bw * bh).fill(-1e9);
  const along = new Float32Array(bw * bh);
  const side = new Float32Array(bw * bh);
  const thick = new Float32Array(bw * bh);
  const dirX = new Float32Array(bw * bh);
  const dirY = new Float32Array(bw * bh);
  let walked = 0;
  for (let index = 0; index < points.length - 1; index++) {
    const p = points[index] as TubePoint;
    const q = points[index + 1] as TubePoint;
    const dx = q.x - p.x;
    const dy = q.y - p.y;
    const length = Math.hypot(dx, dy) || 1e-6;
    const ux = dx / length;
    const uy = dy / length;
    const r = Math.max(p.r, q.r);
    const left = Math.max(x0, Math.floor(Math.min(p.x, q.x) - r));
    const right = Math.min(x1, Math.ceil(Math.max(p.x, q.x) + r));
    const up = Math.max(y0, Math.floor(Math.min(p.y, q.y) - r));
    const down = Math.min(y1, Math.ceil(Math.max(p.y, q.y) + r));
    for (let y = up; y <= down; y++) {
      for (let x = left; x <= right; x++) {
        const t = clamp(((x - p.x) * ux + (y - p.y) * uy) / length);
        const cx = p.x + dx * t;
        const cy = p.y + dy * t;
        const radius = p.r + (q.r - p.r) * t;
        const away = Math.hypot(x - cx, y - cy);
        if (away >= radius) continue;
        const z = p.z + (q.z - p.z) * t + Math.sqrt(radius * radius - away * away);
        const at = (y - y0) * bw + (x - x0);
        if (z <= (top[at] as number)) continue;
        top[at] = z;
        along[at] = walked + t * length;
        side[at] = (away / radius) * ((x - cx) * -uy + (y - cy) * ux >= 0 ? 1 : -1);
        thick[at] = radius;
        dirX[at] = ux;
        dirY[at] = uy;
      }
    }
    walked += length;
  }
  const out = { r: 0, g: 0, b: 0 };
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const at = (y - y0) * bw + (x - x0);
      if ((top[at] as number) < -1e8) continue;
      const round = Math.asin(side[at] as number) / (Math.PI / 2);
      const lift = skin(along[at] as number, round, thick[at] as number, top[at] as number, out);
      const z = (top[at] as number) + lift;
      const here = y * w + x;
      if (z <= 0 || z <= (relief.z[here] as number)) continue;
      relief.z[here] = z;
      relief.r[here] = out.r;
      relief.g[here] = out.g;
      relief.b[here] = out.b;
      relief.cover[here] = 1;
      relief.fx[here] = dirX[at] as number;
      relief.fy[here] = dirY[at] as number;
    }
  }
}

export interface Lighting {
  /** How steeply the light comes down: height lost for each pixel along the bed. */
  steep: number;
  /** How far a shadow is looked for, in pixels. */
  reach: number;
  /** The colour of the light, and of what is out of it. 1 leaves a colour as it is. */
  light: Rgb;
  shade: Rgb;
  /** How strongly slopes catch or lose the light. */
  relief: number;
  /** How dark hollows get, 0 to 1. */
  hollow: number;
  wrap?: boolean;
}

export interface Lit {
  r: Float32Array;
  g: Float32Array;
  b: Float32Array;
  /** 0 in full light, 1 where something stands between the spot and the light. */
  shadow: Float32Array;
  /** 1 in the open, toward 0 deep among things. */
  open: Float32Array;
}

/** Light from the upper left, as in every picture of the game (doc 14, "The hand"). */
const LIGHT_X = -0.6;
const LIGHT_Y = -0.8;

export function lightUp(relief: Relief, how: Lighting): Lit {
  const { w, h, z } = relief;
  const wrap = how.wrap === true;
  const at = (x: number, y: number): number => {
    if (wrap) return z[((y + h) % h) * w + ((x + w) % w)] as number;
    return x < 0 || y < 0 || x >= w || y >= h ? 0 : (z[y * w + x] as number);
  };
  const near = blurField(z, w, h, 5, wrap);
  const wide = blurField(z, w, h, 22, wrap);
  const size = w * h;
  const lit: Lit = {
    r: new Float32Array(size),
    g: new Float32Array(size),
    b: new Float32Array(size),
    shadow: new Float32Array(size),
    open: new Float32Array(size),
  };
  const down = 1 / Math.hypot(1, how.steep);
  const lz = how.steep * down;
  // The smaller step of the two, so that an edge against what lies far below does not turn black.
  const gentle = (a: number, b: number): number =>
    a * b <= 0 ? 0 : Math.abs(a) < Math.abs(b) ? a : b;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const here = y * w + x;
      const level = z[here] as number;
      const gx = gentle(level - at(x - 1, y), at(x + 1, y) - level) * how.relief;
      const gy = gentle(level - at(x, y - 1), at(x, y + 1) - level) * how.relief;
      const n = 1 / Math.hypot(gx, gy, 1);
      const facing = (-gx * LIGHT_X * down - gy * LIGHT_Y * down + lz) * n;
      // Soft shadow: the closer to the edge of what stands in the way, the lighter.
      let shadow = 0;
      for (let step = 2; step < how.reach; step += step < 16 ? 1.5 : 3) {
        const over =
          at(Math.round(x + LIGHT_X * step), Math.round(y + LIGHT_Y * step)) -
          (level + step * how.steep);
        if (over > 0) shadow = Math.max(shadow, over / (2 + step * 0.16));
        if (shadow >= 1) break;
      }
      shadow = clamp(shadow);
      const dug =
        clamp(((near[here] as number) - level) / 9) * 0.55 +
        clamp(((wide[here] as number) - level) / 40) * 0.6;
      const open = 1 - clamp(dug) * how.hollow;
      const wash = clamp(facing / lz, 0, 1.7) * (1 - shadow * 0.78);
      const sky = (0.62 + 0.38 * n) * open;
      const share = clamp(wash);
      const bright = sky * (0.36 + 0.7 * wash);
      lit.shadow[here] = shadow;
      lit.open[here] = open;
      for (const [index, from, to] of [
        [0, relief.r, lit.r],
        [1, relief.g, lit.g],
        [2, relief.b, lit.b],
      ] as const) {
        const tint = how.shade[index] + (how.light[index] - how.shade[index]) * share;
        to[here] = (from[here] as number) * bright * tint;
      }
    }
  }
  return lit;
}
