import { rgba, wrapped, type Painter, type Point, type Rgb } from '../../art/paint';
import { bladesOf, CLUMP_ROOT, CLUMPS } from '../../art/painters/lagoon';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import {
  bed,
  BED_LIGHT,
  BED_PASSES,
  blend,
  crumbs,
  dot,
  layDown,
  LIGHT,
  setColour,
  shadeOnBed,
  sheetOf,
  small,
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
  type Relief,
  type Skin,
  type TubePoint,
} from './relief';

/**
 * The lagoon, painted (doc 14, "Painted files"): its sand, the seagrass and
 * what grows on it, the beach, and the small things on the bed. The rocks are
 * in `rocks.ts`.
 */
const SAND: Rgb = [176, 167, 142];
const SAND_PALE: Rgb = [204, 198, 177];
const SAND_DARK: Rgb = [138, 126, 101];
const SILT: Rgb = [128, 122, 94];
const FILM: Rgb = [136, 118, 76];
const CRUMB: Rgb = [70, 62, 44];
const DEAD_BLADE: Rgb = [108, 90, 56];
const SHELL: Rgb = [220, 212, 194];

const GRASS: Rgb = [70, 102, 62];
const GRASS_DARK: Rgb = [32, 62, 42];
const GRASS_LIGHT: Rgb = [126, 146, 88];
const GRASS_OLD: Rgb = [140, 116, 66];
const GRASS_DEAD: Rgb = [96, 76, 46];

/** Dull sand under shallow water: ripples in some places, silt in the hollows, a brown film in others. */
function sand(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const soft = layered(x / 256, y / 256, 11, 3, per(256));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      // Ripples along the shore, forked and broken, in patches.
      const sway =
        noise(x / 256, y / 128, 71, per(256), per(128)) * 1.7 +
        noise(x / 64, y / 32, 73, per(64), per(32)) * 0.34;
      const wave = Math.sin((y / h) * TAU * 30 + sway * 3.4);
      const strong = ease(-0.3, 0.35, layered(x / 256, y / 128, 79, 2, per(256), per(128)));
      const crest = Math.pow((wave + 1) / 2, 1.8) * strong;
      relief.z[i] = 20 + soft * 9 + lumps * 2.4 + crest * 3.1;
      out.r = SAND[0] / 255;
      out.g = SAND[1] / 255;
      out.b = SAND[2] / 255;
      blend(out, SAND_PALE, crest * 0.4 + ease(0, 0.6, soft) * 0.45);
      blend(out, SAND_DARK, ease(0, 0.55, -soft - lumps * 0.4) * 0.5);
      blend(out, SILT, (1 - crest) * strong * 0.34 + ease(0.15, 0.6, -soft) * 0.3);
      blend(out, FILM, ease(0.12, 0.6, layered(x / 128, y / 128, 53, 3, per(128))) * 0.5);
      setColour(relief, i, out);
      const turn = noise(x / 128, y / 128, 61, per(128)) * 0.8;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  // Low mounds with a hole, and the pits of what fed here.
  for (let index = 0; index < 14; index++) {
    const reach = 5 + random() * 7;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] =
        (relief.z[i] as number) + (1 - far * far) * reach * 0.36 - (far < 0.28 ? reach * 0.6 : 0);
    });
  }
  for (let index = 0; index < 80; index++) {
    const reach = 2.5 + random() * 4.5;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) - (1 - far * far) * reach * 0.6;
    });
  }
}

/** Bits of dead seagrass in small drifts, as the water left them, a few alone. */
function deadBlades(ctx: CanvasRenderingContext2D, random: () => number, size: number): void {
  const drifts = Array.from({ length: 13 }, () => ({
    x: random() * size,
    y: random() * size,
    turn: (random() - 0.5) * 1.6,
  }));
  for (let index = 0; index < 84; index++) {
    const drift = drifts[index % drifts.length] as (typeof drifts)[number];
    const alone = index >= 64;
    const x = alone ? random() * size : drift.x + (random() - 0.5) * 170;
    const y = alone ? random() * size : drift.y + (random() - 0.5) * 64;
    const angle = alone ? random() * TAU : drift.turn + (random() - 0.5) * 0.5;
    const long = 8 + random() * random() * 40;
    const wide = 1.4 + random() * 2.4;
    const bend = (random() - 0.5) * 14;
    const tone = random();
    wrapped(size, x, y, long, (px, py) => {
      const end = { x: Math.cos(angle) * long * 0.5, y: Math.sin(angle) * long * 0.5 };
      const side = { x: -Math.sin(angle) * bend, y: Math.cos(angle) * bend };
      for (const [shift, colour, alpha, width] of [
        [1.2, [44, 36, 24] as Rgb, 0.22, wide],
        [0, tone < 0.6 ? DEAD_BLADE : SILT, 0.28 + tone * 0.2, wide],
        [-0.4, GRASS_OLD, 0.3, wide * 0.35],
      ] as const) {
        ctx.strokeStyle = rgba(colour, alpha);
        ctx.lineWidth = width;
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(px - end.x + shift, py - end.y + shift);
        ctx.quadraticCurveTo(
          px + side.x + shift,
          py + side.y + shift,
          px + end.x + shift,
          py + end.y + shift,
        );
        ctx.stroke();
      }
    });
  }
}

const lagoonBed: Painter = bed(
  389,
  1024,
  sand,
  { ...BED_LIGHT, light: [1.06, 1.05, 1.01], relief: 0.62 },
  BED_PASSES,
  (ctx, random) => {
    deadBlades(ctx, random, 1024);
    crumbs(ctx, random, 1024, 240, [SHELL, [204, 190, 164], [186, 176, 158]], [1, 4]);
    crumbs(ctx, random, 1024, 260, [CRUMB, DEAD_BLADE, [96, 84, 60]], [0.8, 3.4]);
  },
);

export const BLADE_PASSES: readonly Pass[] = [
  { size: 6, length: 5, gap: 0.55, alpha: 0.5, stray: 0.12 },
  { size: 3, length: 9, gap: 0.7, alpha: 0.5, stray: 0.13 },
  { size: 1.5, length: 10, gap: 1.1, alpha: 0.6, stray: 0.12, where: 14 },
];

/** A blade is flat: hardly thicker than its rib, with fine lines along it. */
export function bladeSkin(seed: number, long: number, old: boolean, light: number): Skin {
  return (along, round, radius, _height, out) => {
    const t = along / long;
    const lines = noise(round * 3.2, along / 90, seed);
    out.r = GRASS[0] / 255;
    out.g = GRASS[1] / 255;
    out.b = GRASS[2] / 255;
    blend(out, GRASS_DARK, (1 - ease(0, 0.4, t)) * 0.62);
    blend(out, GRASS_LIGHT, light * 0.5 + ease(0, 0.5, lines) * 0.25 + ease(0.6, 1, t) * 0.2);
    if (old) {
      const worn = noise(along / 26, round * 1.6, seed + 3) * 0.16;
      blend(out, GRASS_OLD, ease(0.48, 0.74, t + worn) * 0.85);
      blend(out, GRASS_DEAD, ease(0.78, 1, t + worn) * 0.7);
      // Dark spots: what grows on an old blade.
      const spots = ease(0.3, 0.5, noise(along / 5, round * 2.4, seed + 5));
      blend(out, CRUMB, spots * ease(0.35, 0.6, t) * 0.5);
    }
    // The middle rib, and the edges turned down.
    const rib = 1 - ease(0.04, 0.2, Math.abs(round));
    blend(out, GRASS_LIGHT, rib * 0.3);
    const bulge = radius * Math.cos((round * Math.PI) / 2);
    return -bulge * 0.72 + rib * 0.7;
  };
}

/** The line of a drawn blade, with a height: up from the sand, over the ones behind, and down at its tip. */
export function bladeTube(line: readonly Point[], width: number, depth: number): TubePoint[] {
  return line.map((point, index) => {
    const t = index / (line.length - 1);
    const wide =
      t < 0.08 ? 0.5 + t / 0.16 : t > 0.86 ? Math.sqrt(Math.max(0.03, (1 - t) / 0.14)) : 1;
    return {
      x: point.x,
      y: point.y,
      z: 6 + clamp(depth) * 52 + Math.sin(Math.PI * Math.min(1, t * 0.9)) * 26,
      r: Math.max(1.2, (width / 2) * wide),
    };
  });
}

/** A clump of seagrass, on the same blades as the drawn one, so that the fuzz lies on them. */
function seagrass(seed: number, count: number): Painter {
  return {
    width: 600,
    height: 600,
    paint(ctx, size) {
      const random = seededRandom(seed + 1);
      const relief = makeRelief(size, size);
      const rootX = size * CLUMP_ROOT.x;
      const rootY = size * CLUMP_ROOT.y;
      const blades = bladesOf(seed, count, size);
      // Dead ones first, lying low in the mat.
      for (let index = 0; index < 26; index++) {
        const around = random() * TAU;
        const far = Math.sqrt(random()) * size * 0.2;
        const angle = (random() - 0.5) * 1.6;
        const long = size * (0.06 + random() * 0.12);
        const x = rootX + Math.cos(around) * far;
        const y = rootY + Math.sin(around) * far * 1.25;
        const line = Array.from({ length: 8 }, (_, at) => ({
          x: x + Math.cos(angle) * long * (at / 7),
          y: y + Math.sin(angle) * long * (at / 7) + Math.sin(at) * 2,
          z: 2 + random() * 1.5,
          r: 3 + random(),
        }));
        addTube(relief, line, (along, round, radius, _z, out) => {
          out.r = GRASS_DEAD[0] / 255;
          out.g = GRASS_DEAD[1] / 255;
          out.b = GRASS_DEAD[2] / 255;
          blend(out, GRASS_OLD, ease(0, 0.5, noise(along / 14, round * 2, seed + index)) * 0.7);
          return -radius * 0.6;
        });
      }
      // Finer blades of its own among the ones the fuzz knows.
      const more = bladesOf(seed + 1000, Math.round(count * 1.5), size).map((blade) => ({
        ...blade,
        width: blade.width * 0.72,
        depth: blade.depth - 0.18,
      }));
      [...blades, ...more].forEach((blade, index) => {
        const long = blade.line.reduce((sum, point, at) => {
          const before = blade.line[at - 1];
          return before ? sum + Math.hypot(point.x - before.x, point.y - before.y) : 0;
        }, 0);
        // As in the drawn clump, about half are old.
        const old = index % 3 === 1 || random() < 0.32;
        addTube(
          relief,
          bladeTube(blade.line, blade.width * 0.82, blade.depth),
          bladeSkin(seed + index * 7, long, old, clamp(blade.depth) * 0.8 + (random() - 0.5) * 0.5),
        );
      });
      const lit = lightUp(relief, { ...LIGHT, steep: 1.2, reach: 60, hollow: 0.9 });
      // The mat: sand darkened where the clump stands.
      const mat = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.25);
      mat.addColorStop(0, 'rgba(62,58,38,0.62)');
      mat.addColorStop(0.5, 'rgba(70,66,44,0.4)');
      mat.addColorStop(1, 'rgba(80,76,50,0)');
      const [matSheet, matCtx] = sheetOf(size, size);
      matCtx.translate(rootX, rootY);
      matCtx.scale(1, 1.28);
      matCtx.fillStyle = mat;
      matCtx.fillRect(-size, -size, size * 2, size * 2);
      shadeOnBed(ctx, relief, lit, 0.62, seed);
      ctx.drawImage(matSheet, 0, 0);
      layDown(ctx, random, relief, lit, BLADE_PASSES, seed, undefined, false);
      // Sand caught at the foot.
      for (let index = 0; index < 90; index++) {
        const around = random() * TAU;
        const far = Math.sqrt(random()) * size * 0.2;
        ctx.fillStyle = rgba(SAND_PALE, 0.2 + random() * 0.4);
        ctx.fillRect(
          rootX + Math.cos(around) * far,
          rootY + Math.sin(around) * far * 1.2,
          1.4,
          1.4,
        );
      }
    },
  };
}

/** What grows on the older blades of clump `a`: short soft tufts, tan-green, laid over it. */
const seagrassFuzz: Painter = {
  width: 600,
  height: 600,
  paint(ctx, size) {
    const random = seededRandom(331);
    ctx.lineCap = 'round';
    bladesOf(CLUMPS.a[0], CLUMPS.a[1], size).forEach((blade, index) => {
      if (index % 3 !== 1) return;
      const from = 0.3 + random() * 0.15;
      const spot = (): { x: number; y: number; along: number; thick: number } => {
        const t = from + random() * (0.97 - from);
        const at = Math.min(blade.line.length - 2, Math.floor(t * (blade.line.length - 1)));
        const p = blade.line[at] as Point;
        const q = blade.line[at + 1] as Point;
        const part = t * (blade.line.length - 1) - at;
        return {
          x: p.x + (q.x - p.x) * part,
          y: p.y + (q.y - p.y) * part,
          along: Math.atan2(q.y - p.y, q.x - p.x),
          thick: clamp(noise(t * 9, index * 3.7, 333) * 1.4 + 0.62),
        };
      };
      // A thin wash that hides the green, then the tufts, dark ones below and pale ones above.
      for (const [count, tone, alpha, wide, reach] of [
        [70, [128, 122, 70], 0.16, 6, 3],
        [150, [116, 112, 62], 0.5, 1.7, 7],
        [190, [172, 164, 100], 0.55, 1.3, 7],
        [90, [220, 212, 156], 0.6, 0.9, 6],
      ] as const) {
        for (let step = 0; step < count; step++) {
          const at = spot();
          if (random() > at.thick) continue;
          const off = (random() - 0.5) * blade.width * 1.05;
          const x = at.x - Math.sin(at.along) * off;
          const y = at.y + Math.cos(at.along) * off;
          // They stand out sideways and lean with the water.
          const turn = at.along + (off < 0 ? -1 : 1) * (0.5 + random() * 0.8);
          const long = reach * (0.4 + random() * 0.8);
          ctx.strokeStyle = rgba(tone as unknown as Rgb, alpha * (0.6 + random() * 0.4));
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(
            x + Math.cos(turn) * long * 0.6,
            y + Math.sin(turn) * long * 0.6,
            x + Math.cos(at.along + (turn - at.along) * 0.4) * long,
            y + Math.sin(at.along + (turn - at.along) * 0.4) * long,
          );
          ctx.stroke();
        }
      }
    });
  },
};

const WIDTH = 1024;

/**
 * The beach: dry sand, the line of dried weed the last high water left, wet
 * sand, and the edge of the water with its foam. Seen through nothing: it is
 * the one dry thing in the lagoon.
 */
const shore: Painter = strip(WIDTH, 420, (sheet, w, again) => {
  const h = 420;
  const side = (w - WIDTH) / 2;
  const phases = seededRandom(359);
  const phaseA = phases() * TAU;
  const phaseB = phases() * TAU;
  /** The water's edge, as in the drawn one. */
  const edge = (x: number): number =>
    246 +
    13 * Math.sin((x / WIDTH) * TAU * 2 + phaseA) +
    6 * Math.sin((x / WIDTH) * TAU * 5 + phaseB);
  const random = seededRandom(361);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => WIDTH / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const own = x - side;
      const last = edge(own) + 4;
      if (y > last) continue;
      const i = y * w + x;
      const broad = layered(own / 128, y / 64, 363, 3, per(128), 0);
      const lumps = layered(own / 32, y / 32, 365, 3, per(32), 0);
      // Footless, wind-blown ripples on the dry part.
      const dry = 1 - ease(110, 170, y + broad * 26);
      const wave = Math.sin(y / 5.2 + noise(own / 64, y / 64, 367, per(64), 0) * 5);
      const wet = ease(last - 86, last - 34, y + broad * 22);
      relief.z[i] = 34 * (1 - ease(40, last, y)) + 4 + broad * 6 + lumps * 2.4 + wave * dry * 1.1;
      out.r = 204 / 255;
      out.g = 195 / 255;
      out.b = 173 / 255;
      blend(out, [222, 215, 197], ease(-0.1, 0.5, broad + lumps * 0.3) * 0.5 * (1 - wet));
      blend(out, SAND_DARK, ease(0, 0.6, -broad - lumps * 0.4) * 0.34);
      blend(out, [142, 126, 96], wet * 0.72);
      blend(out, [116, 104, 80], ease(last - 22, last, y) * 0.5);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = noise(own / 128, y / 64, 369, per(128), 0) * 0.5;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  const lit = lightUp(relief, {
    ...BED_LIGHT,
    light: [1.06, 1.04, 0.99],
    relief: 0.55,
    wrap: false,
  });
  layDown(sheet, random, relief, lit, BED_PASSES, 359, undefined, false);

  // The line of dried weed: thick and broken, and an older one above it.
  sheet.lineCap = 'round';
  for (const [row, count, spread, strength] of [
    [60, 420, 11, 0.55],
    [100, 1500, 15, 1],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const x = random() * WIDTH;
      const patch =
        noise(x / 128, row, 371, per(128), 0) + noise(x / 32, row, 373, per(32), 0) * 0.5;
      if (patch < -0.7 + random() * 0.9) continue;
      const y =
        row +
        10 * Math.sin((x / WIDTH) * TAU * 3 + phaseB) +
        (random() + random() - 1) * spread * (0.8 + patch);
      const long = 3 + random() * 13;
      const turn = (random() - 0.5) * 1.5;
      const bend = (random() - 0.5) * 6;
      const tone = random();
      const colour = tone < 0.4 ? GRASS_DEAD : tone < 0.75 ? [74, 62, 42] : GRASS_OLD;
      const wide = 1 + random() * 2.2;
      again((shift) => {
        for (const [dx, dy, paint, alpha] of [
          [1.2, 1.8, [66, 54, 38], 0.32],
          [0, 0, colour, 0.75],
        ] as const) {
          sheet.strokeStyle = rgba(paint as unknown as Rgb, alpha * strength);
          sheet.lineWidth = wide;
          sheet.beginPath();
          sheet.moveTo(x + shift + dx, y + dy);
          sheet.quadraticCurveTo(
            x + shift + dx + Math.cos(turn) * long * 0.5,
            y + dy + Math.sin(turn) * long * 0.5 + bend,
            x + shift + dx + Math.cos(turn) * long,
            y + dy + Math.sin(turn) * long,
          );
          sheet.stroke();
        }
      });
    }
  }

  // The last wash of the water: a thin glassy sheet, scum, and foam in broken lace.
  for (let x = 0; x < w; x += 2) {
    const last = edge(x - side);
    const fill = sheet.createLinearGradient(0, last - 26, 0, last + 46);
    fill.addColorStop(0, 'rgba(150,146,118,0)');
    fill.addColorStop(0.36, 'rgba(150,146,118,0.3)');
    fill.addColorStop(0.5, 'rgba(176,170,136,0.34)');
    fill.addColorStop(1, 'rgba(176,170,136,0)');
    sheet.fillStyle = fill;
    sheet.fillRect(x, last - 26, 2, 72);
  }
  for (const [shift, count, spread, size] of [
    [1, 2600, 5, 2.4],
    [13, 900, 9, 2],
    [-13, 320, 5, 1.5],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const x = random() * WIDTH;
      const lace =
        noise(x / 64, shift, 375, per(64), 0) + noise(x / 16, shift, 377, per(16), 0) * 0.6;
      if (lace < -0.22 + random() * 0.2) continue;
      const y = edge(x) + shift + (random() + random() - 1) * spread * (0.7 + lace);
      const r = 0.6 + random() * random() * size;
      const alpha = 0.4 + random() * 0.5;
      again((move) => {
        sheet.fillStyle = rgba([238, 236, 220], alpha);
        sheet.beginPath();
        sheet.arc(x + move, y, r, 0, TAU);
        sheet.fill();
      });
    }
  }
});

/** A drifted blade of seagrass, browned at one end. */
const looseBlade: Painter = small(
  128,
  128,
  373,
  (relief) => {
    const line = Array.from({ length: 24 }, (_, index) => {
      const t = index / 23;
      return {
        x: 14 + t * 100,
        y: 62 + 16 * (1 - t) - Math.sin(t * Math.PI) * 15 + Math.sin(t * 5.4) * 4,
      };
    });
    addTube(
      relief,
      line.map((point, index) => {
        const t = index / 23;
        const wide = t < 0.06 ? 0.6 : t > 0.86 ? Math.sqrt(Math.max(0.05, (1 - t) / 0.14)) : 1;
        return { ...point, z: 2 + Math.sin(t * Math.PI) * 3, r: Math.max(1, 3.5 * wide) };
      }),
      bladeSkin(373, 106, true, 0.2),
    );
  },
  0.4,
);

/** A scrap of an empty shell, worn smooth, its ribs still there. */
const shellScrap: Painter = small(
  128,
  128,
  379,
  (relief) => {
    const out = { r: 0, g: 0, b: 0 };
    const hinge = { x: 60, y: 92 };
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const dx = x - hinge.x;
        const dy = hinge.y - y;
        const far = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        if (far < 12 || angle < 0.42 || angle > 2.5) continue;
        const rim = 53 + noise(angle * 5, 1, 381) * 5 - (angle < 0.8 ? 13 : 0);
        if (far > rim) continue;
        const i = y * 128 + x;
        const ribs = Math.cos(angle * 26);
        const rings = noise(far / 6, angle, 383);
        const t = far / rim;
        relief.z[i] = 4 + Math.sin(t * Math.PI * 0.9) * 13 + ribs * 0.9 * t;
        out.r = SHELL[0] / 255;
        out.g = SHELL[1] / 255;
        out.b = SHELL[2] / 255;
        blend(out, [176, 158, 130], ease(0.05, 0.6, rings) * 0.6 + ease(0.3, 1, -ribs) * 0.2);
        blend(out, [150, 140, 116], (1 - ease(0.2, 0.5, t)) * 0.4);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        relief.fx[i] = Math.cos(angle);
        relief.fy[i] = -Math.sin(angle);
      }
    }
  },
  0.4,
);

/** Sand heaped round a hole: `rim` is how far the heap goes, `hole` how wide the hole is. */
function heapOfSand(
  relief: Relief,
  cx: number,
  cy: number,
  rim: number,
  hole: number,
  high: number,
  stretch: number,
  seed: number,
): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const angle = Math.atan2(dy, dx);
      const lumps = layered(x / 13, y / 13, seed, 3);
      const uneven = layered(Math.cos(angle) + 5, Math.sin(angle) + 5, seed + 3, 2);
      const far = Math.hypot(dx, dy);
      const reach = rim * (1 + uneven * 0.24) * (1 + Math.max(0, Math.cos(angle)) * stretch);
      if (far > reach) continue;
      const i = y * w + x;
      const t = far / reach;
      const mouth = far / hole;
      relief.z[i] =
        1 +
        high * Math.pow(1 - t, 1.25) * ease(0.6, 1.5, mouth) +
        lumps * 1.5 -
        (1 - ease(0.5, 1.15, mouth)) * high * 0.2 +
        0.4;
      // Runnels where the sand slid down.
      const run = noise(angle * 5, 2, seed + 5);
      out.r = SAND[0] / 255;
      out.g = SAND[1] / 255;
      out.b = SAND[2] / 255;
      blend(out, SAND_PALE, ease(-0.2, 0.5, lumps + run * 0.5) * 0.65);
      blend(out, SAND_DARK, ease(0.1, 0.6, -run) * 0.2);
      blend(out, [30, 27, 22], 1 - ease(0.45, 1.05, mouth));
      setColour(relief, i, out);
      relief.cover[i] = 1;
      // Round the hole, then down the sides.
      const way = angle + (Math.PI / 2) * (1 - ease(1, 1.7, mouth));
      relief.fx[i] = Math.cos(way);
      relief.fy[i] = Math.sin(way);
    }
  }
}

/** Something lives under it, and is never seen. */
const sandVolcano: Painter = small(
  110,
  110,
  721,
  (relief) => heapOfSand(relief, 55, 55, 52, 6.5, 19, 0, 721),
  0.12,
  undefined,
  (x, y) => 1 - ease(0.55, 0.96, Math.hypot(x - 55, y - 55) / 55),
);

/** The mouth of a burrow, the sand pushed out of it, and a ring of stones and shell. */
const burrowMouth: Painter = small(
  140,
  140,
  383,
  (relief, random) => {
    heapOfSand(relief, 70, 70, 56, 21, 11, 0.2, 383);
    const out = { r: 0, g: 0, b: 0 };
    for (let index = 0; index < 15; index++) {
      const angle = (index / 15) * TAU + random() * 0.3;
      const far = 28 + random() * 9;
      const r = 4 + random() * 4.6;
      const x = 70 + Math.cos(angle) * far;
      const y = 70 + Math.sin(angle) * far * 0.92;
      const stone = random() < 0.55;
      const tone: Rgb = stone
        ? random() < 0.5
          ? [136, 128, 112]
          : [116, 116, 108]
        : ([214, 204, 182] as Rgb);
      const squash = 0.65 + random() * 0.3;
      const turn = random() * 3;
      for (let py = Math.floor(y - r); py <= y + r; py++) {
        for (let px = Math.floor(x - r); px <= x + r; px++) {
          const u = ((px - x) * Math.cos(turn) + (py - y) * Math.sin(turn)) / r;
          const v = (-(px - x) * Math.sin(turn) + (py - y) * Math.cos(turn)) / (r * squash);
          const d = u * u + v * v;
          if (d >= 1) continue;
          const i = py * 140 + px;
          relief.z[i] = Math.max(relief.z[i] as number, 5) + Math.sqrt(1 - d) * r * 0.55;
          out.r = tone[0] / 255;
          out.g = tone[1] / 255;
          out.b = tone[2] / 255;
          blend(out, [88, 82, 68], ease(0, 0.5, noise(px / 4, py / 4, 385 + index)) * 0.4);
          setColour(relief, i, out);
          relief.cover[i] = 1;
          relief.fx[i] = Math.cos(turn);
          relief.fy[i] = Math.sin(turn);
        }
      }
    }
  },
  0.12,
  undefined,
  (x, y) => 1 - ease(0.62, 0.97, Math.hypot(x - 70, y - 70) / 70),
);

export const LAGOON: Readonly<Record<string, Painter>> = {
  'lagoon.bed': lagoonBed,
  'lagoon.seagrass.a': seagrass(CLUMPS.a[0], CLUMPS.a[1]),
  'lagoon.seagrass.b': seagrass(CLUMPS.b[0], CLUMPS.b[1]),
  'lagoon.seagrass.c': seagrass(CLUMPS.c[0], CLUMPS.c[1]),
  'food.seagrassFuzz': seagrassFuzz,
  'lagoon.shore': shore,
  'lagoon.litter.a': looseBlade,
  'lagoon.litter.b': shellScrap,
  'thing.sandVolcano': sandVolcano,
  'burrow.mouth': burrowMouth,
};
