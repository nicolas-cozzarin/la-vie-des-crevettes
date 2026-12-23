import { seededRandom } from '../../core/random';
import {
  glow,
  hex,
  mix,
  rgba,
  speckle,
  traceLine,
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';

/**
 * The net (doc 10, "The net"; doc 11, "Chapter 4"). It is never drawn as an
 * object: a long hull's shadow, then a band of grid shadow sweeping the bed,
 * the silt it stirs, and the marks it leaves on the bed. The shadows have no
 * light painted in, so they may be turned any way.
 */

const TAU = Math.PI * 2;
/** Grid shadow `#0E1420` (doc 04). */
const SHADE = hex('#0E1420');
/** Stirred silt: pale grey-brown, a little cooler than the lagoon's sand. */
const SILT = mix(hex('#B4A88E'), hex('#9AA3AE'), 0.3);
const SILT_DARK = mix(SILT, SHADE, 0.25);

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

/** A pale soft puff of stirred silt, lumpy, thinning to nothing at its rim. */
const silt: Painter = {
  width: 256,
  height: 256,
  paint(ctx, size) {
    const random = seededRandom(1802);
    const mid = size / 2;
    for (let index = 0; index < 14; index++) {
      const angle = random() * TAU;
      const out = random() * size * 0.18;
      const r = size * (0.16 + random() * 0.16);
      glow(
        ctx,
        mid + Math.cos(angle) * out,
        mid + Math.sin(angle) * out,
        r,
        random() < 0.3 ? SILT_DARK : SILT,
        0.16 + random() * 0.1,
      );
    }
    glow(ctx, mid, mid, size * 0.42, SILT, 0.22, 0.1);
  },
};

/** The bed the net runs over: the channel's, its colours a little evened out. */
const BED = mix(hex('#2B3A55'), hex('#454C59'), 0.5);
const BED_DARK: Rgb = [26, 31, 43];
const BED_LIT = mix(hex('#454C59'), hex('#C9D6E8'), 0.38);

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
  'fx.silt': silt,
  'shadow.furrow': furrow,
  'shadow.swept': swept,
};
