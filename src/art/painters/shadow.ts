import { seededRandom } from '../../core/random';
import {
  glow,
  hex,
  mix,
  rgba,
  sampleCurve,
  softFill,
  speckle,
  traceLine,
  traceRibbon,
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';

/**
 * The net (doc 10, "The net"; doc 11, "Chapter 4"). It is never drawn as an
 * object: a long hull's shadow, then a band of grid shadow sweeping the bed
 * behind the shadow of its weighted rope, the wall of dust it raises (D63),
 * the plants it tears, and the marks it leaves on the bed. The shadows have
 * no light painted in, so they may be turned any way.
 */

const TAU = Math.PI * 2;
/** Grid shadow `#0E1420` (doc 04). */
const SHADE = hex('#0E1420');
/** Stirred silt: pale grey-brown, a little cooler than the lagoon's sand. */
const SILT = mix(hex('#B4A88E'), hex('#9AA3AE'), 0.3);
const SILT_DARK = mix(SILT, SHADE, 0.42);
const SILT_LIT = mix(SILT, hex('#F2ECDC'), 0.85);

/** Half the hull's width, along its length from the stern (0) to the bow (1). */
function hullHalf(t: number): number {
  if (t < 0.08) return 0.78 + (t / 0.08) * 0.17;
  if (t < 0.55) return 0.95 + 0.05 * Math.sin(((t - 0.08) / 0.47) * Math.PI);
  // The bow: a long curve to a point.
  const bow = (t - 0.55) / 0.45;
  return 0.95 * Math.pow(Math.max(0, 1 - Math.pow(bow, 1.8)), 0.85);
}

/**
 * One long dark shape, pointed at the bow, which is on the right, and wide
 * and blunt at the stern. Its edges are soft: it is far above. Shown four
 * times larger than painted, 30 by 8 BL.
 */
const hull: Painter = {
  width: 1024,
  height: 280,
  paint(ctx, width, height) {
    const mid = height / 2;
    const left = 40;
    const right = width - 30;
    const half = height / 2 - 34;
    const outline: Point[] = [];
    const steps = 80;
    for (let index = 0; index <= steps; index++) {
      const t = index / steps;
      outline.push({ x: left + t * (right - left), y: mid - hullHalf(t) * half });
    }
    for (let index = steps; index >= 0; index--) {
      const t = index / steps;
      outline.push({ x: left + t * (right - left), y: mid + hullHalf(t) * half });
    }

    ctx.save();
    ctx.filter = 'blur(14px)';
    ctx.beginPath();
    outline.forEach((point, index) =>
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y),
    );
    ctx.closePath();
    // Darkest along the keel, a little lighter toward the sides.
    const fill = ctx.createLinearGradient(0, mid - half, 0, mid + half);
    fill.addColorStop(0, rgba(SHADE, 0.62));
    fill.addColorStop(0.5, rgba(SHADE, 0.8));
    fill.addColorStop(1, rgba(SHADE, 0.62));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();

    // A softer halo round it: the light scattered in the water above.
    ctx.save();
    ctx.globalCompositeOperation = 'destination-over';
    for (let index = 0; index <= 10; index++) {
      const t = index / 10;
      const r = hullHalf(Math.min(0.97, t)) * half * 1.35 + 8;
      glow(ctx, left + t * (right - left), mid, r, SHADE, 0.12);
    }
    ctx.restore();
  },
};

/** Knot spacing of the mesh in the picture: a diamond is this wide and this tall. */
const MESH = { long: 44, short: 30 };

/**
 * The band of grid shadow, 14 BL across and 6 deep, moving toward the
 * picture's right. The mesh is drawn out a little along the way it is
 * pulled, its lines dark and blurred, at half strength. Its edges are a
 * little ragged. Shown at 1960 by 840, so a cell is about half a BL.
 */
const grid: Painter = {
  width: 440,
  height: 1024,
  paint(ctx, width, height) {
    const random = seededRandom(1801);
    // The mesh, as two families of slanting lines through the knots.
    ctx.save();
    ctx.filter = 'blur(2.4px)';
    ctx.strokeStyle = rgba(SHADE, 1);
    ctx.lineCap = 'round';
    // Through the knots of diamonds `long` wide and `short` tall.
    const slope = MESH.short / MESH.long;
    for (const side of [1, -1]) {
      for (let start = -width * slope; start < height + width * slope; start += MESH.short) {
        // Each line sags a little, as a towed net does, and the strands are not all alike.
        ctx.lineWidth = 2.6 + random() * 1.4;
        ctx.globalAlpha = 0.85 + random() * 0.15;
        ctx.beginPath();
        for (let x = -10; x <= width + 10; x += 20) {
          const y = start + side * x * slope + Math.sin((x / width) * Math.PI) * 6;
          if (x === -10) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    }
    ctx.restore();

    // The mass of the net itself dims the bed a little.
    ctx.fillStyle = rgba(SHADE, 0.16);
    ctx.fillRect(0, 0, width, height);

    // Ragged soft edges: keep only what lies inside an uneven outline.
    const inset = 26;
    const wobble = (step: number): number => (random() - 0.5) * step;
    const outline: Point[] = [];
    for (let y = inset; y <= height - inset; y += 32) outline.push({ x: inset + wobble(26), y });
    for (let x = inset; x <= width - inset; x += 32)
      outline.push({ x, y: height - inset + wobble(26) });
    for (let y = height - inset; y >= inset; y -= 32)
      outline.push({ x: width - inset + wobble(18), y });
    for (let x = width - inset; x >= inset; x -= 32) outline.push({ x, y: inset + wobble(26) });
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.filter = 'blur(10px)';
    ctx.fillStyle = '#000';
    ctx.beginPath();
    outline.forEach((point, index) =>
      index === 0 ? ctx.moveTo(point.x, point.y) : ctx.lineTo(point.x, point.y),
    );
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // Half strength (doc 04).
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  },
};

/**
 * How high a heap of round lumps stands, 0 to 1: one lump to each square of
 * the plane, somewhere in it, and the highest of those near by.
 */
function lumps(seed: number): (x: number, y: number) => number {
  const chance = (column: number, row: number, salt: number): number => {
    let hash =
      Math.imul(column, 374761393) ^ Math.imul(row, 668265263) ^ Math.imul(seed + salt, 69069);
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  };
  return (x, y) => {
    const column = Math.floor(x);
    const row = Math.floor(y);
    // Added up rather than the highest taken, so that where two meet is a soft fold and no line.
    let sum = 0;
    for (let i = column - 1; i <= column + 1; i++) {
      for (let j = row - 1; j <= row + 1; j++) {
        const dx = x - i - 0.15 - chance(i, j, 1) * 0.7;
        const dy = y - j - 0.15 - chance(i, j, 2) * 0.7;
        sum += Math.exp(-5.5 * (dx * dx + dy * dy) + 1.2 * chance(i, j, 3));
      }
    }
    return Math.min(1, sum / 2.6);
  };
}

/** Half the picture's size: the dust is soft, and is worked out on this and drawn larger. */
const BILLOW = 160;

/**
 * A billow of the dust the net raises: lumps of stirred silt, one rolling out
 * of another, lit on their upper left and shaded away from it,
 * thinning at the rim. It is drawn close to upright, so its light holds.
 * Three of them, so that the wall does not repeat.
 */
function billow(seed: number): Painter {
  return {
    width: BILLOW * 2,
    height: BILLOW * 2,
    paint(ctx, size) {
      const large = lumps(seed);
      const small = lumps(seed + 20);
      const fine = lumps(seed + 40);
      const height = new Float32Array(BILLOW * BILLOW);
      for (let y = 0; y < BILLOW; y++) {
        for (let x = 0; x < BILLOW; x++) {
          const u = (x / BILLOW - 0.5) * 2;
          const v = (y / BILLOW - 0.5) * 2;
          // Lumps on lumps, the smaller ones pushed aside by the larger.
          const big = large(u * 1.7 + 5, v * 1.7 + 5);
          const mid = small((u + big * 0.12) * 3.9 + 9, (v - big * 0.1) * 3.9 + 9);
          const little = fine((u - mid * 0.05) * 8.5 + 20, (v + mid * 0.05) * 8.5 + 20);
          height[y * BILLOW + x] =
            big * 0.62 + mid * 0.27 + little * 0.11 + (1 - Math.hypot(u, v)) * 0.55;
        }
      }
      const picture = ctx.createImageData(BILLOW, BILLOW);
      const of = (x: number, y: number): number =>
        height[
          Math.max(0, Math.min(BILLOW - 1, y)) * BILLOW + Math.max(0, Math.min(BILLOW - 1, x))
        ] ?? 0;
      const fade = (from: number, to: number, value: number): number => {
        const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
        return t * t * (3 - 2 * t);
      };
      for (let y = 0; y < BILLOW; y++) {
        for (let x = 0; x < BILLOW; x++) {
          const here = of(x, y);
          const lit = (of(x + 2, y) - of(x - 2, y)) * 0.6 + (of(x, y + 2) - of(x, y - 2)) * 0.8;
          // Up toward the light is lit, down away from it is shaded, and the creases are darkest.
          const light = Math.max(0, Math.min(1, 0.42 + lit * 1.9 + (here - 0.7) * 0.5));
          const tone =
            light < 0.5
              ? mix(SILT_DARK, SILT, light * 2)
              : mix(SILT, SILT_LIT, (light - 0.5) * 1.7);
          const out = Math.hypot(x / BILLOW - 0.5, y / BILLOW - 0.5) * 2;
          const at = (y * BILLOW + x) * 4;
          picture.data[at] = tone[0];
          picture.data[at + 1] = tone[1];
          picture.data[at + 2] = tone[2];
          picture.data[at + 3] =
            255 * 0.92 * (1 - fade(0.34, 1, out + (0.62 - here) * 0.4)) * fade(0.05, 0.6, here);
        }
      }
      ctx.putImageData(picture, 0, 0);
      // Drawn up to its size, over what it was worked out on.
      ctx.save();
      ctx.globalCompositeOperation = 'copy';
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(ctx.canvas, 0, 0, BILLOW, BILLOW, 0, 0, size, size);
      ctx.restore();
      // Coarser grains, thrown up with it.
      const random = seededRandom(seed);
      const all = { x: size * 0.24, y: size * 0.24, w: size * 0.52, h: size * 0.52 };
      speckle(ctx, random, 60, all, [0.5, 1.4], SILT_LIT, [0.2, 0.5]);
      speckle(ctx, random, 60, all, [0.5, 1.4], SHADE, [0.12, 0.3]);
    },
  };
}

/** A grain of the bed: pale, with its own small shade. */
const grain: Painter = {
  width: 24,
  height: 24,
  paint(ctx) {
    glow(ctx, 13.5, 14, 8, SHADE, 0.5, 0.2);
    ctx.fillStyle = rgba(SILT, 0.95);
    ctx.beginPath();
    ctx.ellipse(11, 11, 6, 4.8, 0.5, 0, TAU);
    ctx.fill();
    glow(ctx, 9.5, 9.5, 3.4, SILT_LIT, 0.9);
  },
};

/**
 * The shadow of the weighted rope at the net's mouth, where it drags along the
 * bed: a thick dark line with a roller every so often, the middle lagging
 * behind the ends. It moves toward the picture's right. Shown 14 BL tall.
 */
const rope: Painter = {
  width: 128,
  height: 1024,
  paint(ctx, width, height) {
    const random = seededRandom(1811);
    const at = (y: number): number => {
      const t = (y / height) * 2 - 1;
      return width * (0.36 + 0.3 * t * t);
    };
    // Its weight pressed into the sand, darkest just ahead of it.
    ctx.save();
    ctx.filter = 'blur(12px)';
    ctx.strokeStyle = rgba(SHADE, 0.5);
    ctx.lineWidth = 34;
    ctx.beginPath();
    for (let y = 24; y <= height - 24; y += 16) ctx.lineTo(at(y) + 10, y);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.filter = 'blur(2.2px)';
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(SHADE, 0.72);
    ctx.lineWidth = 9;
    ctx.beginPath();
    for (let y = 18; y <= height - 18; y += 12) ctx.lineTo(at(y), y);
    ctx.stroke();
    ctx.fillStyle = rgba(SHADE, 0.8);
    for (let y = 30; y < height - 20; y += 40 + random() * 8) {
      ctx.beginPath();
      ctx.ellipse(at(y), y, 11 + random() * 2, 8 + random() * 2, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  },
};

/** The middle of the patch a tuft's blades leave the sand from, as shares of the image. */
export const TUFT_ROOT = { x: 0.27, y: 0.5 };
/** Seeds and counts of the two tufts on the bed where the net passes. */
export const TUFTS = { a: [1821, 13], b: [1823, 10] } as const;

/** One blade of a tuft: its line, how wide it is, and how it lies over the others, 0 to 1. */
export interface TuftBlade {
  line: Point[];
  width: number;
  depth: number;
}

/**
 * The blades of a small tuft: few and thin, streaming toward the right. Torn,
 * each is cut short, no two at the same length, and a few are gone.
 */
export function tuftBlades(seed: number, count: number, size: number, torn: boolean): TuftBlade[] {
  const random = seededRandom(seed);
  const cut = seededRandom(seed + 7);
  const blades: TuftBlade[] = [];
  for (let index = 0; index < count; index++) {
    const around = random() * TAU;
    const out = Math.sqrt(random()) * size * 0.1;
    const x = size * TUFT_ROOT.x + Math.cos(around) * out * 0.8;
    const y = size * TUFT_ROOT.y + Math.sin(around) * out * 1.3;
    const angle = ((y - size * TUFT_ROOT.y) / (size * 0.13)) * 0.42 + (random() - 0.5) * 0.4;
    const long = size * (0.34 + random() * 0.28);
    const sway = (random() - 0.5) * 0.8;
    const width = 6 + random() * 3.4;
    const depth = random();
    const line = sampleCurve(
      [
        { x, y },
        { x: x + Math.cos(angle) * long * 0.5, y: y + Math.sin(angle) * long * 0.5 },
        {
          x: x + Math.cos(angle) * long * 0.5 + Math.cos(angle * 0.4 + sway) * long * 0.5,
          y: y + Math.sin(angle) * long * 0.5 + Math.sin(angle * 0.4 + sway) * long * 0.5,
        },
      ],
      18,
    );
    const left = cut();
    if (torn && left < 0.12) continue;
    blades.push({
      line: torn ? line.slice(0, 3 + Math.floor(left * 4)) : line,
      width,
      depth,
    });
  }
  return blades.sort((one, two) => one.depth - two.depth);
}

/** A tuft as drawn by code, for when its painted file does not come. */
function tuft([seed, count]: readonly [number, number], torn: boolean): Painter {
  return {
    width: 320,
    height: 320,
    paint(ctx, size) {
      const random = seededRandom(seed + 3);
      glow(ctx, size * TUFT_ROOT.x, size * TUFT_ROOT.y, size * 0.17, BED_DARK, 0.5, 0.3);
      for (const { line, width, depth } of tuftBlades(seed, count, size, torn)) {
        const tone = mix(GRASS_DARK, GRASS_LIT, 0.2 + depth * 0.6);
        // A whole blade is rounded at its tip; a torn one ends as it broke, paler inside.
        const wide = (t: number): number =>
          width * (t < 0.1 ? 0.6 + t * 4 : !torn && t > 0.8 ? Math.sqrt((1.01 - t) / 0.21) : 1);
        traceRibbon(ctx, line, wide);
        softFill(ctx, rgba(tone, 0.95), GRASS_DARK, 3, 0.5);
        if (!torn) continue;
        const end = line[line.length - 1] as Point;
        glow(ctx, end.x, end.y, width * 0.8, SILT_LIT, 0.6);
      }
      const foot = { x: size * 0.16, y: size * 0.36, w: size * 0.22, h: size * 0.28 };
      speckle(ctx, random, 40, foot, [0.7, 1.7], BED_LIT, [0.2, 0.5]);
    },
  };
}

/** The bed the net runs over: the channel's, its colours a little evened out. */
const BED = mix(hex('#2B3A55'), hex('#454C59'), 0.5);
const BED_DARK: Rgb = [26, 31, 43];
const BED_LIT = mix(hex('#454C59'), hex('#C9D6E8'), 0.38);
/** The small plants on it, seagrass as the lagoon's. */
const GRASS_DARK: Rgb = [30, 64, 44];
const GRASS_LIT: Rgb = [104, 144, 92];

/**
 * A line across the picture that meets itself at the ends, so that the strip
 * repeats sideways: whole waves only.
 */
function longLine(random: () => number, width: number, base: number, sway: number): Point[] {
  const waves = [1, 2, 5, 11].map((count) => ({ count, phase: random() * TAU }));
  const points: Point[] = [];
  for (let x = -64; x <= width + 64; x += 8) {
    let y = base;
    for (const { count, phase } of waves) {
      y += (Math.sin((x / width) * TAU * count + phase) * sway) / Math.sqrt(count);
    }
    points.push({ x, y });
  }
  return points;
}

const shifted = (points: readonly Point[], dy: number): Point[] =>
  points.map(({ x, y }) => ({ x, y: y + dy }));

/**
 * One furrow, cut along the bed: a groove with its near wall in shade and its
 * far wall lit, and a low bank of thrown sand along each side. The light
 * comes from the upper left, so it may not be flipped. Repeats sideways.
 */
const furrow: Painter = {
  width: 1024,
  height: 160,
  paint(ctx, width, height) {
    const random = seededRandom(1804);
    const middle = longLine(random, width, height / 2, 4);
    const stroke = (dy: number, color: Rgb, alpha: number, lineWidth: number, blur: number) => {
      ctx.save();
      ctx.filter = blur > 0 ? `blur(${blur}px)` : 'none';
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      traceLine(ctx, shifted(middle, dy));
      ctx.stroke();
      ctx.restore();
    };
    // The sand thrown to either side, thinning into the bed.
    stroke(0, BED, 0.75, 96, 12);
    // The banks: lit along the top, shaded where they fall away.
    stroke(-34, BED_LIT, 0.55, 12, 4);
    stroke(-24, BED_DARK, 0.35, 8, 3);
    stroke(32, BED_LIT, 0.45, 12, 4);
    stroke(44, BED_DARK, 0.4, 10, 4);
    // The groove.
    stroke(0, BED_DARK, 0.85, 34, 5);
    stroke(-9, BED_DARK, 0.7, 10, 2);
    stroke(13, BED_LIT, 0.4, 5, 1.6);
    // Clods along the banks, each with its own small shade.
    for (let index = 0; index < 90; index++) {
      const x = random() * width;
      const side = random() < 0.5 ? -1 : 1;
      const at = middle[Math.round((x + 64) / 8)]?.y ?? height / 2;
      const y = at + side * (24 + random() * 26);
      const r = 1.6 + random() * 4.4;
      const color = mix(BED, BED_LIT, random() * 0.9);
      for (const px of [x - width, x, x + width]) {
        ctx.fillStyle = rgba(BED_DARK, 0.45);
        ctx.beginPath();
        ctx.ellipse(px + 1.2, y + 1.6, r, r * 0.7, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = rgba(color, 0.9);
        ctx.beginPath();
        ctx.ellipse(px, y, r, r * 0.7, 0, 0, TAU);
        ctx.fill();
      }
    }
  },
};

/**
 * The bed between the furrows: its ripples dragged flat, with long low
 * scrapes the way the net went. Laid over the bed, a little see-through.
 * Repeats both ways.
 */
const swept: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(1805);
    ctx.fillStyle = rgba(BED, 1);
    ctx.fillRect(0, 0, size, size);
    for (let index = 0; index < 46; index++) {
      const radius = 80 + random() * 170;
      const color = random() < 0.5 ? BED_DARK : mix(BED, BED_LIT, 0.5);
      const alpha = 0.1 + random() * 0.12;
      wrapped(size, random() * size, random() * size, radius, (x, y) =>
        glow(ctx, x, y, radius, color, alpha),
      );
    }
    // Scrapes, each a shaded line with a lit one under it, that thins out at both ends.
    ctx.save();
    ctx.filter = 'blur(1.6px)';
    for (let index = 0; index < 46; index++) {
      const long = size * (0.25 + random() * 0.5);
      const from = random() * size;
      const y = random() * size;
      const sway = 1 + random() * 3;
      const phase = random() * TAU;
      const wide = 2 + random() * 7;
      const strength = 0.14 + random() * 0.2;
      for (const ox of [-size, 0]) {
        for (const oy of [-size, 0, size]) {
          const line: Point[] = [];
          for (let step = 0; step <= 24; step++) {
            const t = step / 24;
            line.push({
              x: from + ox + t * long,
              y: y + oy + Math.sin(phase + t * long * 0.012) * sway,
            });
          }
          for (const [shift, color] of [
            [0, BED_DARK],
            [wide * 0.8, BED_LIT],
          ] as const) {
            const fade = ctx.createLinearGradient(from + ox, 0, from + ox + long, 0);
            fade.addColorStop(0, rgba(color, 0));
            fade.addColorStop(0.2, rgba(color, strength));
            fade.addColorStop(0.75, rgba(color, strength));
            fade.addColorStop(1, rgba(color, 0));
            ctx.strokeStyle = fade;
            ctx.lineWidth = wide;
            traceLine(ctx, shifted(line, shift));
            ctx.stroke();
          }
        }
      }
    }
    ctx.restore();
    const all = { x: 0, y: 0, w: size, h: size };
    speckle(ctx, random, 1500, all, [0.5, 1.4], BED_LIT, [0.12, 0.3]);
    speckle(ctx, random, 1200, all, [0.5, 1.3], BED_DARK, [0.2, 0.4]);
  },
};

export const shadowPainters: Record<string, Painter> = {
  'shadow.hull': hull,
  'shadow.grid': grid,
  'shadow.rope': rope,
  'fx.dust.a': billow(1802),
  'fx.dust.b': billow(1806),
  'fx.dust.c': billow(1808),
  'fx.grain.bed': grain,
  'shadow.tuft.a': tuft(TUFTS.a, false),
  'shadow.tuft.b': tuft(TUFTS.b, false),
  'shadow.tuft.a.torn': tuft(TUFTS.a, true),
  'shadow.tuft.b.torn': tuft(TUFTS.b, true),
  'shadow.furrow': furrow,
  'shadow.swept': swept,
};
