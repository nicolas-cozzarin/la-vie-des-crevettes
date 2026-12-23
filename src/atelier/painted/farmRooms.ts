import { rgba, wrapped, type Painter, type Rgb } from '../../art/paint';
import { BAG_WATER, TANK_WALL_FOOT } from '../../art/painters/farm';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import { alongFolds } from './farmPond';
import {
  bed,
  blend,
  crumbs,
  layDown,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  SMALL_PASSES,
  strip,
  TAU,
} from './kit';
import {
  blurField,
  cells,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Lighting,
  type Lit,
  type Relief,
} from './relief';

/**
 * The hatchery's tank and the bag, painted (doc 14, "Painted files"; doc 11,
 * "The other life"): white walls worn by brushes, then clear plastic round a
 * little cold water. The white past the tank's wall is one flat colour and
 * stays drawn by code.
 */
const FLOOR: Rgb = [233, 236, 230];
const WHITE: Rgb = [244, 246, 243];
const SCUFF: Rgb = [176, 184, 172];
const SCALE: Rgb = [206, 208, 188];
const GREY: Rgb = [150, 158, 150];

/** Lamps over a white room: hardly any shade. */
const LAMP: Lighting = {
  steep: 1.4,
  reach: 24,
  light: [0.95, 0.95, 0.95],
  shade: [0.86, 0.89, 0.9],
  relief: 0.7,
  hollow: 0.5,
};

const SMOOTH_PASSES: readonly Pass[] = [
  { size: 18, length: 3.6, gap: 0.55, alpha: 0.35, stray: 0.02 },
  { size: 8, length: 4, gap: 0.65, alpha: 0.35, stray: 0.02 },
  { size: 3, length: 4, gap: 0.9, alpha: 0.4, stray: 0.03, where: 7 },
  { size: 1.5, length: 5, gap: 1.2, alpha: 0.5, stray: 0.03, where: 11 },
];

const TILE = 1024;

/** The tank's floor: smooth, scuffed by brushes, ringed with dried scale where the water once stood. */
const floor: Painter = bed(
  1801,
  TILE,
  (relief) => {
    const { w, h } = relief;
    const per = (cell: number): number => w / cell;
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const broad = layered(x / 256, y / 256, 1803, 3, per(256));
        // The skin of the resin is not quite flat.
        const peel = noise(x / 16, y / 16, 1805, per(16)) + noise(x / 32, y / 32, 1807, per(32));
        relief.z[i] = 10 + broad * 5 + peel * 0.34;
        out.r = FLOOR[0] / 255;
        out.g = FLOOR[1] / 255;
        out.b = FLOOR[2] / 255;
        blend(out, SCALE, ease(0.05, 0.6, broad) * 0.32);
        blend(out, SCUFF, ease(0.1, 0.65, -broad) * 0.24);
        setColour(relief, i, out);
        const turn = 0.35 + noise(x / 256, y / 256, 1809, per(256)) * 0.7;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
  },
  { ...LAMP, wrap: true },
  SMOOTH_PASSES,
  (ctx, random) => {
    ctx.lineCap = 'round';
    // Scale left by water that stood at other heights: thin arcs, broken and powdery.
    for (let index = 0; index < 6; index++) {
      const cx = random() * TILE;
      const cy = random() * TILE;
      const radius = 90 + random() * 270;
      const from = random() * TAU;
      const sweep = 0.9 + random() * 2.2;
      const steps = Math.round((radius * sweep) / 3);
      for (let step = 0; step < steps; step++) {
        const angle = from + (step / steps) * sweep;
        const here = noise(step / 9, index * 3.7, 1811) * 0.6 + noise(step / 34, index, 1813);
        if (here < -0.15) continue;
        const reach = radius + noise(step / 22, index * 1.9, 1815) * 7 + (random() - 0.5) * 3;
        const x = cx + Math.cos(angle) * reach;
        const y = cy + Math.sin(angle) * reach;
        const r = 0.8 + random() * 2;
        const strength = (0.2 + clamp(here) * 0.5) * (0.5 + random() * 0.5);
        const tone = random() < 0.7 ? SCALE : GREY;
        wrapped(TILE, x, y, r + 1, (px, py) => {
          ctx.fillStyle = rgba(tone, strength);
          ctx.beginPath();
          ctx.ellipse(px, py, r * 1.6, r * 0.8, angle + Math.PI / 2, 0, TAU);
          ctx.fill();
        });
      }
    }
    // Where brushes went over it: bunches of fine scratches, all one way in each.
    for (let bunch = 0; bunch < 46; bunch++) {
      const x = random() * TILE;
      const y = random() * TILE;
      const angle = 0.35 + (random() - 0.5) * 0.7;
      const bend = (random() - 0.5) * 0.5;
      const wide = 14 + random() * 26;
      const long = 40 + random() * 100;
      const hairs = 7 + Math.floor(random() * 14);
      for (let hair = 0; hair < hairs; hair++) {
        const off = (random() - 0.5) * wide * 2;
        const start = (random() - 0.5) * 22;
        const reach = long * (0.4 + random() * 0.6);
        const alpha = 0.08 + random() * 0.2;
        const tone = random() < 0.65 ? SCUFF : random() < 0.5 ? GREY : WHITE;
        const thin = 0.5 + random() * 0.9;
        wrapped(TILE, x, y, long + wide + 24, (px, py) => {
          const x0 = px - Math.sin(angle) * off + Math.cos(angle) * start;
          const y0 = py + Math.cos(angle) * off + Math.sin(angle) * start;
          ctx.strokeStyle = rgba(tone, alpha);
          ctx.lineWidth = thin;
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          ctx.quadraticCurveTo(
            x0 + Math.cos(angle) * reach * 0.5,
            y0 + Math.sin(angle) * reach * 0.5,
            x0 + Math.cos(angle + bend) * reach,
            y0 + Math.sin(angle + bend) * reach,
          );
          ctx.stroke();
        });
      }
    }
    crumbs(ctx, random, TILE, 70, [SCALE, SCUFF, [148, 152, 128]], [0.7, 2]);
  },
);

/** Painted twice as large as the picture it stands in for: the wall is seen close. */
const WALL_SIZE = { w: 1024, h: 256 };
const FOOT = WALL_SIZE.h * TANK_WALL_FOOT;
const LIP = WALL_SIZE.h * 0.16;

/** The tank's wall from above, the lip at the top. Laid end to end round the floor. */
const wall: Painter = strip(WALL_SIZE.w, WALL_SIZE.h, (sheet, w, again) => {
  const width = WALL_SIZE.w;
  const h = WALL_SIZE.h;
  const side = (w - width) / 2;
  const random = seededRandom(1821);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => width / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const own = x - side;
      const i = y * w + x;
      const down = clamp((y - LIP) / (FOOT - LIP));
      const broad = layered(own / 128, y / 60, 1823, 3, per(128), 0);
      // Water has run down it and dried in streaks.
      const streak = noise(own / 16, y / 300, 1825, per(16), 0) + broad * 0.5;
      relief.z[i] = 10 + (y < LIP ? 3 : 0) + broad * 1.4 + streak * 0.3;
      out.r = WHITE[0] / 255;
      out.g = WHITE[1] / 255;
      out.b = WHITE[2] / 255;
      if (y > LIP) {
        blend(out, SCUFF, ease(0.1, 1, down) * 0.72 + broad * 0.1);
        blend(out, SCALE, ease(0.1, 0.7, streak) * 0.5 * ease(0, 0.3, down));
        blend(out, GREY, ease(0.2, 0.8, -streak) * 0.2 * down + ease(0.9, 1, down) * 0.5);
      }
      if (y > FOOT) {
        const away = clamp((y - FOOT) / (h - FOOT));
        out.r = FLOOR[0] / 255;
        out.g = FLOOR[1] / 255;
        out.b = FLOOR[2] / 255;
        blend(out, GREY, (1 - ease(0, 0.75, away)) * 0.62 + broad * 0.05 * (1 - away));
      }
      setColour(relief, i, out);
      relief.cover[i] = 1;
      relief.fx[i] = 0.04 + broad * 0.1;
      relief.fy[i] = 1;
    }
  }
  layDown(sheet, random, relief, lightUp(relief, LAMP), SMOOTH_PASSES, 1821, undefined, false);
  sheet.lineCap = 'round';
  for (let index = 0; index < 150; index++) {
    const x = random() * width;
    const from = LIP + 6 + random() * (FOOT - LIP) * 0.6;
    const long = 14 + random() * 60;
    const tone = random() < 0.5 ? SCALE : random() < 0.6 ? GREY : WHITE;
    const alpha = 0.1 + random() * 0.22;
    const thin = 0.7 + random() * 2;
    again((shift) => {
      sheet.strokeStyle = rgba(tone, alpha);
      sheet.lineWidth = thin;
      sheet.beginPath();
      sheet.moveTo(x + shift, from);
      sheet.lineTo(x + shift, Math.min(from + long, FOOT - 3));
      sheet.stroke();
    });
  }
  // The lip: flat white, the same as past it, then its rounded edge.
  sheet.fillStyle = rgba(WHITE, 1);
  sheet.fillRect(0, 0, w, LIP - 3);
  const edge = sheet.createLinearGradient(0, LIP - 4, 0, LIP + 12);
  edge.addColorStop(0, rgba(WHITE, 1));
  edge.addColorStop(0.36, rgba([252, 253, 251], 1));
  edge.addColorStop(0.5, rgba([142, 150, 142], 0.85));
  edge.addColorStop(0.7, rgba([176, 184, 176], 0.5));
  edge.addColorStop(1, rgba([200, 206, 200], 0));
  sheet.fillStyle = edge;
  sheet.fillRect(0, LIP - 4, w, 16);
  // The seam at the foot, where scale and film gather.
  for (let x = 0; x < width; x += 2) {
    const thick = 2.4 + noise(x / 32, 1.3, 1827, per(32), 0) * 2.2;
    const alpha = 0.42 + noise(x / 16, 7.7, 1829, per(16), 0) * 0.3;
    again((shift) => {
      sheet.fillStyle = rgba([112, 122, 108], clamp(alpha, 0.1, 0.8));
      sheet.fillRect(x + shift, FOOT - thick / 2, 2, thick);
    });
  }
  // Its shade goes into the floor, whose own marks show from there on.
  sheet.globalCompositeOperation = 'destination-out';
  const gone = sheet.createLinearGradient(0, FOOT + (h - FOOT) * 0.62, 0, h);
  gone.addColorStop(0, 'rgba(0,0,0,0)');
  gone.addColorStop(1, 'rgba(0,0,0,1)');
  sheet.fillStyle = gone;
  sheet.fillRect(0, FOOT, w, h - FOOT);
  sheet.globalCompositeOperation = 'source-over';
});

/** The drain: a woven screen over the dark of the pipe, held by a grey ring. */
const drain: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(1831);
    const relief = makeRelief(size, size);
    const out = { r: 0, g: 0, b: 0 };
    const middle = size / 2;
    const ring = size * 0.44;
    const hole = size * 0.36;
    const pitch = 11;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const far = Math.hypot(x - middle, y - middle);
        if (far > ring) continue;
        const i = y * size + x;
        const turn = Math.atan2(y - middle, x - middle);
        const worn = layered(x / 40, y / 40, 1833, 3);
        relief.cover[i] = 1;
        if (far > hole) {
          const across = (far - hole) / (ring - hole);
          relief.z[i] = 6 + Math.sqrt(clamp(across * (1 - across) * 4)) * 15 + worn;
          out.r = 172 / 255;
          out.g = 180 / 255;
          out.b = 174 / 255;
          blend(out, WHITE, ease(0, 0.6, worn) * 0.35);
          blend(
            out,
            [116, 124, 108],
            ease(0, 0.55, -worn) * 0.5 + (1 - ease(0, 0.2, across)) * 0.4,
          );
          relief.fx[i] = -Math.sin(turn);
          relief.fy[i] = Math.cos(turn);
        } else {
          // Wires over and under one another, sagging a little to the middle.
          const u = (x + noise(x / 90, y / 90, 1835) * 5) / pitch;
          const v = (y + noise(x / 90, y / 90, 1837) * 5) / pitch;
          const iu = Math.floor(u);
          const iv = Math.floor(v);
          const du = Math.abs(u - iu - 0.5) * 2;
          const dv = Math.abs(v - iv - 0.5) * 2;
          const over = (iu + iv) % 2 === 0;
          const down = du < 0.4 ? Math.sqrt(1 - (du / 0.4) ** 2) * 3 + (over ? 2 : 0) : -1;
          const along = dv < 0.4 ? Math.sqrt(1 - (dv / 0.4) ** 2) * 3 + (over ? 0 : 2) : -1;
          const wire = Math.max(down, along);
          if (wire >= 0) {
            relief.z[i] = 8 + wire;
            out.r = 158 / 255;
            out.g = 168 / 255;
            out.b = 160 / 255;
            blend(out, [92, 100, 78], ease(-0.1, 0.5, worn) * 0.55);
            relief.fx[i] = down > along ? 0 : 1;
            relief.fy[i] = down > along ? 1 : 0;
          } else {
            relief.z[i] = 1;
            const deep = 1 - far / hole;
            out.r = 92 / 255;
            out.g = 104 / 255;
            out.b = 96 / 255;
            blend(out, [30, 38, 34], ease(0, 0.6, deep) * 0.9);
          }
        }
        setColour(relief, i, out);
      }
    }
    const lit = lightUp(relief, { ...LAMP, light: [1.05, 1.05, 1.03], relief: 0.9, reach: 30 });
    shadeOnBed(ctx, relief, lit, 0.42, 1831);
    layDown(ctx, random, relief, lit, SMALL_PASSES, 1831, undefined, false);
  },
};

/** Film is smooth, so its strokes are, and its edges are sharp, so they are fine. */
const FILM_PASSES: readonly Pass[] = [
  { size: 7, length: 3, gap: 0.55, alpha: 0.5, stray: 0.05 },
  { size: 3, length: 4, gap: 0.6, alpha: 0.6, stray: 0.05 },
  { size: 1.5, length: 4, gap: 0.8, alpha: 0.7, stray: 0.05, where: 6 },
  { size: 1, length: 5, gap: 1, alpha: 0.75, stray: 0.05, where: 10 },
];

/**
 * Wet plastic shines where it faces the lamp: a hard small gleam on each fold
 * that turns that way, and a soft one round it.
 */
export function gleams(relief: Relief, lit: Lit, strength: number, tone: Rgb = GLEAM): void {
  const { w, h } = relief;
  const z = blurField(relief.z, w, h, 2);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = ((z[i + 1] as number) - (z[i - 1] as number)) / 2;
      const gy = ((z[i + w] as number) - (z[i - w] as number)) / 2;
      // The slope that throws the lamp's light straight up is about (0.35, 0.45).
      const off = Math.hypot(gx - 0.35, gy - 0.45);
      const shine = Math.exp(-off * off * 26) * 0.75 + Math.exp(-off * off * 4) * 0.2;
      const share = shine * strength * (1 - (lit.shadow[i] as number) * 0.8);
      lit.r[i] = (lit.r[i] as number) + (tone[0] / 255 - (lit.r[i] as number)) * share;
      lit.g[i] = (lit.g[i] as number) + (tone[1] / 255 - (lit.g[i] as number)) * share;
      lit.b[i] = (lit.b[i] as number) + (tone[2] / 255 - (lit.b[i] as number)) * share;
    }
  }
}

const BAG = { w: 1536, h: 864 };
const PLASTIC: Rgb = [58, 76, 78];
const PLASTIC_DARK: Rgb = [22, 31, 33];
const GLEAM: Rgb = [176, 196, 192];
const COLD: Rgb = [100, 121, 117];
const COLD_PALE: Rgb = [138, 158, 153];

/** A lamp somewhere outside, dim, through plastic. */
const DIM: Lighting = {
  steep: 1.15,
  reach: 40,
  light: [1.06, 1.08, 1.06],
  shade: [0.74, 0.86, 0.92],
  relief: 0.95,
  hollow: 0.55,
};

/**
 * Inside the bag, from above: a round of water, and the plastic that holds it
 * drawn up all round in folds, with the air's bubbles along the top.
 */
const bag: Painter = {
  width: BAG.w,
  height: BAG.h,
  paint(ctx, w, h) {
    const random = seededRandom(1841);
    const cx = w / 2;
    const cy = h / 2;
    const water = (h / 2) * BAG_WATER;
    const relief = makeRelief(w, h);
    const folds = new Float32Array(w * h);
    const high = new Float32Array(w * h);
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const far = Math.hypot(x - cx, y - cy);
        const out1 = (far - water) / water;
        const turn = Math.atan2(y - cy, x - cx);
        const ring = turn / TAU + 0.5;
        relief.cover[i] = 1;
        if (far < water) {
          // The plastic under the water is pressed nearly flat: small creases, that die out.
          const bent = noise(x / 140, y / 140, 1845) * 0.3;
          const thin = (value: number, wide: number): number => 1 - ease(0, wide, Math.abs(value));
          const crease = Math.max(
            thin(noise(x / 210 + bent, y / 80 - bent, 1843), 0.07) *
              ease(0.05, 0.4, noise(x / 110, y / 110, 1861)),
            thin(noise(x / 70 - bent, y / 190 + bent, 1863), 0.07) *
              ease(0.05, 0.4, noise(x / 100, y / 100, 1865)),
          );
          const soft = layered(x / 190, y / 190, 1847, 2);
          const edge = far / water;
          relief.z[i] = 10 + soft * 7 + crease * 2.2 + ease(0.84, 1, edge) * 9;
          folds[i] = crease;
          high[i] = crease * 4;
          out.r = COLD[0] / 255;
          out.g = COLD[1] / 255;
          out.b = COLD[2] / 255;
          const lamp = Math.hypot(x - cx + water * 0.3, y - cy + water * 0.35) / water;
          blend(out, COLD_PALE, (1 - ease(0.1, 1.2, lamp)) * 0.6 + crease * 0.12);
          blend(out, PLASTIC, ease(0.72, 1.02, edge) * 0.85);
          setColour(relief, i, out);
          relief.fx[i] = Math.cos(soft * 3);
          relief.fy[i] = Math.sin(soft * 3);
          continue;
        }
        // Folds run outward from the water, fork, and bend as the plastic bunches.
        const lean = noise(ring * 9, out1 * 1.1, 1849, 9, 0) * 0.5 + out1 * 0.05;
        const a = noise(ring * 22 + lean, out1 * 0.75, 1851, 22, 0);
        const b = noise(ring * 53 + lean * 2.2, out1 * 1.3, 1853, 53, 0);
        const c = noise(x / 120 + lean, y / 120, 1855);
        const sharp = (value: number): number => 1 - Math.sqrt(Math.min(1, Math.abs(value) * 1.7));
        const big = sharp(a);
        const small = sharp(b);
        const cross = sharp(c) * 0.5;
        const up = ease(-0.02, 0.3, out1);
        // Between the folds the film is crumpled into small flat faces, each turned its own way.
        const [edge, face] = cells(ring * 34 + lean * 1.6, out1 * 2.1 + c * 0.3, 1867, 34);
        const line = 1 - ease(0, 0.07, edge);
        high[i] = (big * 15 + small * 7 + cross * 5) * (0.25 + up);
        relief.z[i] = 8 + up * 26 + ease(0.2, 2.2, out1) * 26 + high[i] + line * 1.2;
        folds[i] = Math.max(big, small * 0.7, cross);
        out.r = PLASTIC[0] / 255;
        out.g = PLASTIC[1] / 255;
        out.b = PLASTIC[2] / 255;
        blend(out, PLASTIC_DARK, (1 - big) * 0.4 + (1 - up) * 0.2 + (face < 0.35 ? 0.2 : 0));
        // Clear plastic only shows where it turns: a thin gleam along each fold and each face's edge.
        const patchy = ease(-0.35, 0.35, layered(x / 170, y / 170, 1857, 2));
        const gleam =
          ease(0.8, 0.99, big) * 0.6 +
          ease(0.8, 0.99, small) * 0.32 +
          line * 0.2 * up +
          face ** 4 * 0.22 * up;
        blend(out, GLEAM, gleam * (0.35 + 0.65 * patchy));
        setColour(relief, i, out);
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    alongFolds(relief, folds, false, high);
    const lit = lightUp(relief, DIM);
    gleams(relief, lit, 0.62);
    // The light falls off toward the corners, less at the upper left.
    for (let i = 0; i < lit.r.length; i++) {
      const x = i % w;
      const y = Math.floor(i / w);
      const away = Math.hypot((x - w * 0.42) / w, ((y - h * 0.4) / h) * 0.7);
      const left = 1 - ease(0.16, 0.66, away) * 0.66;
      lit.r[i] = (lit.r[i] as number) * left;
      lit.g[i] = (lit.g[i] as number) * (left + (1 - left) * 0.06);
      lit.b[i] = (lit.b[i] as number) * (left + (1 - left) * 0.09);
    }
    const [canvas, sheet] = sheetOf(w, h);
    layDown(sheet, random, relief, lit, FILM_PASSES, 1841, undefined, false);
    ctx.drawImage(canvas, 0, 0);

    // Where the water meets the plastic: a dark line, and a gleam inside it.
    ctx.lineCap = 'round';
    for (let step = 0; step < 720; step++) {
      const angle = (step / 720) * TAU;
      const bright = Math.cos(angle - Math.PI * 1.28);
      const wave = noise((step / 720) * 40, 2.2, 1859, 40, 0);
      for (const [off, tone, alpha] of [
        [4, PLASTIC_DARK, 0.26],
        [-3 + wave, GLEAM, 0.1 + clamp(bright) * 0.42 * (0.5 + clamp(wave + 0.4))],
      ] as const) {
        ctx.strokeStyle = rgba(tone, alpha);
        ctx.lineWidth = off > 0 ? 7 : 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, water + off, angle, angle + TAU / 680);
        ctx.stroke();
      }
    }

    // Bubbles crowd along the top, where the air is.
    const bubbles = Array.from({ length: 170 }, () => ({
      x: w * (0.04 + random() * 0.92),
      y: 8 + Math.pow(random(), 1.9) * h * 0.17,
      r: 3 + Math.pow(random(), 2.4) * 24,
    })).sort((one, two) => two.y - one.y);
    for (const { x, y, r } of bubbles) {
      const fill = ctx.createRadialGradient(x - r * 0.2, y - r * 0.3, 0, x, y, r);
      fill.addColorStop(0, rgba(GLEAM, 0.02));
      fill.addColorStop(0.72, rgba(GLEAM, 0.06));
      fill.addColorStop(1, rgba(GLEAM, 0.24));
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(GLEAM, 0.3 + random() * 0.2);
      ctx.lineWidth = 1.1;
      ctx.stroke();
      // The lamp on its upper left, and the light it gathers on the far side.
      ctx.strokeStyle = rgba([232, 240, 236], 0.65);
      ctx.lineWidth = Math.max(1, r * 0.12);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.72, Math.PI * 1.08, Math.PI * 1.42);
      ctx.stroke();
      ctx.strokeStyle = rgba(GLEAM, 0.3);
      ctx.lineWidth = Math.max(0.8, r * 0.09);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.8, Math.PI * 0.12, Math.PI * 0.46);
      ctx.stroke();
    }
  },
};

export const FARM_ROOMS: Readonly<Record<string, Painter>> = {
  'farm.tank.floor': floor,
  'farm.tank.wall': wall,
  'farm.tank.drain': shrunk(drain, 384),
  'farm.bag': bag,
};
