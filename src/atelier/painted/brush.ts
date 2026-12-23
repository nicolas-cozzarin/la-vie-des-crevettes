import { rgba, type Rgb } from '../../art/paint';
import { blurField, clamp, noise, type Lit, type Relief } from './relief';

/**
 * Paints what a relief describes with thousands of brush strokes, broad ones
 * first and fine ones last. Each stroke has one colour, follows the way the
 * surface runs, and shows the bristles of its brush.
 */
export interface Pass {
  /** How wide the brush is, in pixels. */
  size: number;
  /** How long a stroke is, in widths. */
  length: number;
  /** The gap between strokes, in widths. */
  gap: number;
  alpha: number;
  /** How far a stroke's colour strays, 0 to 1. */
  stray: number;
  /** Only where the picture still differs by this much from what it should be. 0 for everywhere. */
  where?: number;
}

export interface Look {
  /** Colours to paint, 0 to 1. */
  colour: Pick<Lit, 'r' | 'g' | 'b'>;
  cover: Float32Array;
  fx: Float32Array;
  fy: Float32Array;
  w: number;
  h: number;
  wrap?: boolean;
}

export function lookOf(relief: Relief, lit: Lit, wrap = false): Look {
  const { w, h, cover, fx, fy } = relief;
  return { colour: lit, cover, fx, fy, w, h, wrap };
}

/** Colour averaged over a brush's width, from the thing alone and not the bed beside it. */
function softened(look: Look, radius: number): [Float32Array, Float32Array, Float32Array] {
  const { w, h, cover } = look;
  const weight = blurField(cover, w, h, radius, look.wrap);
  const one = (source: Float32Array): Float32Array => {
    const part = new Float32Array(w * h);
    for (let i = 0; i < part.length; i++) part[i] = (source[i] as number) * (cover[i] as number);
    const soft = blurField(part, w, h, radius, look.wrap);
    for (let i = 0; i < soft.length; i++) {
      const share = weight[i] as number;
      soft[i] = share > 0.02 ? (soft[i] as number) / share : (source[i] as number);
    }
    return soft;
  };
  return [one(look.colour.r), one(look.colour.g), one(look.colour.b)];
}

export function paintPass(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  look: Look,
  pass: Pass,
): void {
  const { w, h, cover, fx, fy } = look;
  const [r, g, b] = pass.size > 3 ? softened(look, pass.size * 0.4) : colours(look);
  const step = pass.size * pass.gap;
  const painted = pass.where ? ctx.getImageData(0, 0, w, h).data : null;
  const spots: [number, number][] = [];
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      spots.push([x + (random() - 0.5) * step * 1.4, y + (random() - 0.5) * step * 1.4]);
    }
  }
  // In no order, so that no row of strokes lies over the next.
  for (let index = spots.length - 1; index > 0; index--) {
    const other = Math.floor(random() * (index + 1));
    const kept = spots[index] as [number, number];
    spots[index] = spots[other] as [number, number];
    spots[other] = kept;
  }
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const inside = (x: number, y: number): number => {
    if (look.wrap) return (((Math.round(y) % h) + h) % h) * w + (((Math.round(x) % w) + w) % w);
    const px = Math.round(x);
    const py = Math.round(y);
    return px < 0 || py < 0 || px >= w || py >= h ? -1 : py * w + px;
  };
  for (const [x, y] of spots) {
    const at = inside(x, y);
    if (at < 0 || (cover[at] as number) < 0.5) continue;
    const red = (r[at] as number) * 255;
    const green = (g[at] as number) * 255;
    const blue = (b[at] as number) * 255;
    if (painted && pass.where) {
      const off =
        Math.abs(red - (painted[at * 4] as number)) +
        Math.abs(green - (painted[at * 4 + 1] as number)) +
        Math.abs(blue - (painted[at * 4 + 2] as number));
      if (off < pass.where) continue;
    }
    // Walk both ways along the surface.
    const reach = pass.size * pass.length * (0.6 + random() * 0.8) * 0.5;
    const hop = Math.max(1.5, pass.size * 0.5);
    const line: [number, number][] = [[x, y]];
    for (const way of [-1, 1]) {
      let px = x;
      let py = y;
      let dx = (fx[at] as number) * way;
      let dy = (fy[at] as number) * way;
      for (let gone = 0; gone < reach; gone += hop) {
        px += dx * hop;
        py += dy * hop;
        const next = inside(px, py);
        if (next < 0 || (cover[next] as number) < 0.5) break;
        const nx = fx[next] as number;
        const ny = fy[next] as number;
        const same = nx * dx + ny * dy >= 0 ? 1 : -1;
        // Stop where the surface turns sharply: that is another thing.
        if (Math.abs(nx * dx + ny * dy) < 0.8) break;
        dx = nx * same;
        dy = ny * same;
        if (way < 0) line.unshift([px, py]);
        else line.push([px, py]);
      }
    }
    if (line.length < 2) line.push([x + (fx[at] as number) * 1.5, y + (fy[at] as number) * 1.5]);
    const light = 1 + (random() - 0.5) * pass.stray;
    const warm = (random() - 0.5) * pass.stray * 14;
    const colour: Rgb = [
      clamp(red * light + warm, 0, 255) | 0,
      clamp(green * light + warm * 0.3, 0, 255) | 0,
      clamp(blue * light - warm, 0, 255) | 0,
    ];
    const offsets: [number, number][] = [[0, 0]];
    if (look.wrap) {
      const edge = reach + pass.size;
      const ox = x < edge ? w : x > w - edge ? -w : 0;
      const oy = y < edge ? h : y > h - edge ? -h : 0;
      if (ox) offsets.push([ox, 0]);
      if (oy) offsets.push([0, oy]);
      if (ox && oy) offsets.push([ox, oy]);
    }
    stroke(ctx, random, line, pass, colour, offsets);
  }
}

function colours(look: Look): [Float32Array, Float32Array, Float32Array] {
  return [look.colour.r, look.colour.g, look.colour.b];
}

/** One stroke: a few bristles side by side, each a little lighter or darker, ragged at both ends. */
function stroke(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  line: readonly [number, number][],
  pass: Pass,
  colour: Rgb,
  offsets: readonly [number, number][],
): void {
  const bristles = Math.max(1, Math.min(7, Math.round(pass.size / 1.8)));
  const first = line[0] as [number, number];
  const last = line[line.length - 1] as [number, number];
  const span = Math.hypot(last[0] - first[0], last[1] - first[1]) || 1;
  const nx = -(last[1] - first[1]) / span;
  const ny = (last[0] - first[0]) / span;
  for (let index = 0; index < bristles; index++) {
    const across = bristles === 1 ? 0 : (index / (bristles - 1) - 0.5) * pass.size * 0.82;
    const shade = 1 + (random() - 0.5) * 0.11;
    const from = bristles === 1 ? 0 : Math.floor(random() * line.length * 0.3);
    const to =
      bristles === 1 ? line.length : line.length - Math.floor(random() * line.length * 0.3);
    if (to - from < 2) continue;
    ctx.strokeStyle = rgba(
      [
        clamp(colour[0] * shade, 0, 255) | 0,
        clamp(colour[1] * shade, 0, 255) | 0,
        clamp(colour[2] * shade, 0, 255) | 0,
      ],
      pass.alpha * (0.65 + random() * 0.35),
    );
    ctx.lineWidth = Math.max(0.7, (pass.size / bristles) * (1 + random() * 0.9));
    for (const [ox, oy] of offsets) {
      ctx.beginPath();
      for (let step = from; step < to; step++) {
        const [px, py] = line[step] as [number, number];
        const qx = px + nx * across + ox;
        const qy = py + ny * across + oy;
        if (step === from) ctx.moveTo(qx, qy);
        else ctx.lineTo(qx, qy);
      }
      ctx.stroke();
    }
  }
}

/** Fill the thing with its own colours, blurred, before the first stroke. */
export function underpaint(ctx: CanvasRenderingContext2D, look: Look, radius: number): void {
  const [r, g, b] = softened(look, radius);
  const image = ctx.createImageData(look.w, look.h);
  for (let i = 0; i < r.length; i++) {
    image.data[i * 4] = clamp(r[i] as number) * 255;
    image.data[i * 4 + 1] = clamp(g[i] as number) * 255;
    image.data[i * 4 + 2] = clamp(b[i] as number) * 255;
    image.data[i * 4 + 3] = (look.cover[i] as number) > 0 ? 255 : 0;
  }
  ctx.putImageData(image, 0, 0);
}

export interface Finish {
  /** How much the pigment gathers in the hollows of the paper. */
  grain: number;
  /** How much darker the rim is, as where a wash dries. */
  rim: number;
  /** How far the edge wanders, in pixels. */
  wander: number;
  /** 0 to 1 at each pixel: kept or faded, as where a brush runs dry. */
  keep?: (x: number, y: number) => number;
  seed: number;
  wrap?: boolean;
}

/** The last pass over the pixels: a hand-cut edge, a darker rim, the grain of the paper. */
export function finish(ctx: CanvasRenderingContext2D, look: Look, how: Finish): void {
  const { w, h } = look;
  const image = ctx.getImageData(0, 0, w, h);
  const data = image.data;
  const edge = blurField(look.cover, w, h, 2.2, how.wrap);
  const inner = blurField(look.cover, w, h, 7, how.wrap);
  const cells = how.wrap ? w / 4 : 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const o = i * 4;
      if (!how.wrap) {
        const cut = 0.5 + noise(x / 9, y / 9, how.seed + 3) * 0.16 * how.wander;
        let alpha = clamp(((edge[i] as number) - cut) / 0.2 + 0.5);
        if (how.keep) alpha *= how.keep(x, y);
        data[o + 3] = Math.round((data[o + 3] as number) * alpha);
        if (data[o + 3] === 0) continue;
      }
      const grain =
        noise(x / 4, y / 4, how.seed, cells) * 0.6 +
        noise(x / 2, y / 2, how.seed + 7, cells * 2) * 0.4;
      const dark = ((data[o] as number) + (data[o + 1] as number) + (data[o + 2] as number)) / 765;
      const rim = how.wrap ? 0 : clamp((0.92 - (inner[i] as number)) / 0.42) * how.rim;
      const scale = 1 + grain * how.grain * (1.2 - dark) - rim;
      for (let c = 0; c < 3; c++) data[o + c] = clamp((data[o + c] as number) * scale, 0, 255);
    }
  }
  ctx.putImageData(image, 0, 0);
}

/** Pale pores across a root's length: short dabs, thick with paint, more in some places than others. */
export function pores(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  look: Look,
  lit: Lit,
  tone: Rgb,
): void {
  const { w, h } = look;
  const count = Math.round((w * h) / 130);
  ctx.lineCap = 'round';
  for (let index = 0; index < count; index++) {
    const x = random() * w;
    const y = random() * h;
    const i = Math.floor(y) * w + Math.floor(x);
    if ((look.cover[i] as number) < 1) continue;
    if (noise(x / 60, y / 60, 401) < random() * 0.7) continue;
    const bright = clamp(((lit.r[i] as number) + (lit.g[i] as number)) * 1.35, 0.12, 1);
    const long = 0.7 + random() * 1.8;
    const ax = -(look.fy[i] as number) * long;
    const ay = (look.fx[i] as number) * long;
    ctx.strokeStyle = rgba(
      [Math.round(tone[0] * bright), Math.round(tone[1] * bright), Math.round(tone[2] * bright)],
      0.2 + random() * 0.32,
    );
    ctx.lineWidth = 0.9 + random() * 1.1;
    ctx.beginPath();
    ctx.moveTo(x - ax, y - ay);
    ctx.lineTo(x + ax, y + ay);
    ctx.stroke();
  }
}
