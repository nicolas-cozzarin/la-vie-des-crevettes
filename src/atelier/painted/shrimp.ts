import { rgba, sampleProfile, type Painter, type Rgb } from '../../art/paint';
import {
  EMPTY_HEAD,
  EYE,
  PARTS,
  PART_MARGIN_PX,
  PART_PX_PER_BL,
  partSize,
  type PartDef,
} from '../../art/shrimpParts';
import { seededRandom } from '../../core/random';
import { finish, lookOf, paintPass, underpaint, type Pass } from './brush';
import { blend, setColour, sheetOf, TAU } from './kit';
import { clamp, ease, layered, makeRelief, noise, type Lit, type Relief } from './relief';

/**
 * The parts of the shrimp's body, painted (doc 14, "Painted files"). Same
 * outlines and joints as the ones the game draws, from `shrimpParts.ts`. The
 * rig turns them every way and tints them, so the light on them comes from
 * straight above and is the same on both sides, and their colours stay pale.
 *
 * A living whiteleg shrimp is translucent grey to blue-grey, freckled with
 * dark pigment. It is never pink or orange: that is a cooked one.
 */
const PEARL: Rgb = [227, 232, 228];
const FLESH: Rgb = [188, 202, 203];
const SHELL: Rgb = [140, 160, 169];
const DEEP: Rgb = [88, 110, 126];
const PIGMENT: Rgb = [52, 70, 86];
const ORGAN: Rgb = [112, 106, 86];

const PX = PART_PX_PER_BL;
const M = PART_MARGIN_PX;

/** The colour of a spot, `u` BL from the part's rear end and `v` from its middle line (-1 to 1). */
type Shade = (
  u: number,
  v: number,
  out: { r: number; g: number; b: number },
  x: number,
  y: number,
) => void;

/** Which way the brush goes there. */
type Lie = (u: number, v: number) => number;

const PASSES: readonly Pass[] = [
  { size: 7, length: 3.2, gap: 0.55, alpha: 0.5, stray: 0.07 },
  { size: 3.6, length: 4, gap: 0.65, alpha: 0.5, stray: 0.09 },
  { size: 1.9, length: 4.5, gap: 0.9, alpha: 0.55, stray: 0.1, where: 9 },
];

function painted(
  part: PartDef,
  seed: number,
  shade: Shade,
  lie: Lie,
  /** How solid it is: at its middle line, and at its edge. */
  solid: readonly [number, number],
  after?: (
    ctx: CanvasRenderingContext2D,
    random: () => number,
    half: (u: number) => number,
  ) => void,
): Painter {
  const { width, height } = partSize(part);
  return {
    width,
    height,
    paint(ctx) {
      const random = seededRandom(seed);
      const mid = height / 2;
      const steps = sampleProfile(part.profile, 200);
      /** Half as wide as the part is there, in pixels. */
      const half = (u: number): number => {
        const at = clamp(u / part.length) * (steps.length - 1);
        const low = steps[Math.floor(at)] as readonly [number, number];
        const high = steps[Math.min(steps.length - 1, Math.floor(at) + 1)] as readonly [
          number,
          number,
        ];
        return (low[1] + (high[1] - low[1]) * (at % 1)) * PX;
      };
      const relief: Relief = makeRelief(width, height);
      const out = { r: 0, g: 0, b: 0 };
      const across = new Float32Array(width * height);
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const u = (x + 0.5 - M) / PX;
          if (u < 0 || u > part.length) continue;
          const wide = half(u);
          const off = y + 0.5 - mid;
          if (Math.abs(off) > wide + 0.4) continue;
          const v = clamp(off / Math.max(1, wide), -1, 1);
          const i = y * width + x;
          // Lit from above: the back is bright, the sides turn away.
          const round = Math.sqrt(Math.max(0, 1 - v * v));
          out.r = SHELL[0] / 255;
          out.g = SHELL[1] / 255;
          out.b = SHELL[2] / 255;
          blend(out, FLESH, ease(0.1, 0.62, round));
          blend(out, PEARL, ease(0.6, 1, round) * 0.72);
          shade(u, v, out, x, y);
          // Light comes through the thin edge of a clear body.
          blend(out, PEARL, ease(0.86, 1, Math.abs(v)) * 0.22);
          setColour(relief, i, out);
          relief.cover[i] = 1;
          across[i] = Math.abs(v);
          const turn = lie(u, v);
          relief.fx[i] = Math.cos(turn);
          relief.fy[i] = Math.sin(turn);
        }
      }
      const lit: Lit = {
        r: relief.r,
        g: relief.g,
        b: relief.b,
        shadow: new Float32Array(width * height),
        open: new Float32Array(width * height).fill(1),
      };
      const look = lookOf(relief, lit);
      const [canvas, sheet] = sheetOf(width, height);
      underpaint(sheet, look, 2);
      for (const pass of PASSES) paintPass(sheet, random, look, pass);
      sheet.save();
      sheet.globalCompositeOperation = 'source-atop';
      after?.(sheet, random, half);
      sheet.restore();
      finish(sheet, look, {
        grain: 0.07,
        rim: 0.34,
        wander: 0.1,
        seed,
        keep: (x, y) =>
          solid[0] + (solid[1] - solid[0]) * ease(0.3, 1, across[y * width + x] as number),
      });
      ctx.drawImage(canvas, 0, 0);
    },
  };
}

/** Freckles: small stars of pigment, thick in some places and missing in others. */
function freckles(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  count: number,
  place: () => { x: number; y: number },
  size: readonly [number, number],
  alpha: number,
): void {
  for (let index = 0; index < count; index++) {
    const { x, y } = place();
    const r = size[0] + random() * random() * (size[1] - size[0]);
    ctx.fillStyle = rgba(PIGMENT, alpha * (0.45 + random() * 0.55));
    ctx.beginPath();
    const arms = 5 + Math.floor(random() * 3);
    for (let arm = 0; arm < arms * 2; arm++) {
      const turn = (arm / (arms * 2)) * TAU + random() * 0.4;
      const far = arm % 2 === 0 ? r * (0.95 + random() * 0.4) : r * 0.72;
      const px = x + Math.cos(turn) * far;
      const py = y + Math.sin(turn) * far;
      if (arm === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.fill();
  }
}

/** A dark line with a pale one beside it: a groove, or the edge of a plate. */
function groove(
  ctx: CanvasRenderingContext2D,
  points: readonly (readonly [number, number])[],
  wide: number,
  alpha: number,
  shift: readonly [number, number],
): void {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const [dx, dy, tone, strength, width] of [
    [0, 0, PIGMENT, alpha, wide],
    [shift[0], shift[1], [244, 247, 244] as Rgb, alpha * 0.75, wide * 0.8],
  ] as const) {
    ctx.strokeStyle = rgba(tone, strength);
    ctx.lineWidth = width;
    ctx.beginPath();
    points.forEach(([x, y], index) => {
      if (index === 0) ctx.moveTo(x + dx, y + dy);
      else ctx.lineTo(x + dx, y + dy);
    });
    ctx.stroke();
  }
}

/** The brush goes round the body, a little backward at the sides, as the plates do. */
const round: Lie = (_u, v) => Math.PI / 2 + v * 0.55;

/** The shell of the head: over the living body, or `empty`, off it, and clear all through. */
const head = (empty: boolean): Painter =>
  painted(
    PARTS.carapace,
    31,
    (u, v, out, x, y) => {
      const mottled = layered(x / 26, y / 26, 33, 3);
      if (empty) {
        blend(out, PEARL, 0.34);
        blend(out, DEEP, ease(0.1, 0.55, mottled) * 0.16);
        blend(out, DEEP, ease(0.27, 0.35, u) * 0.26);
        return;
      }
      // The liver and the stomach, brown-green under the shell.
      const organ = Math.hypot((u - 0.135) / 0.085, v / 0.66);
      blend(out, ORGAN, (1 - ease(0.3, 1.15, organ + mottled * 0.18)) * 0.74);
      // The gills, a paler patch on each side of the rear half.
      const gill = Math.hypot((u - 0.13) / 0.1, (Math.abs(v) - 0.72) / 0.2);
      blend(out, PEARL, (1 - ease(0.5, 1.1, gill)) * 0.3);
      blend(out, DEEP, ease(0.1, 0.55, mottled) * 0.3);
      // The head, darker toward the eyes, and the rostrum.
      blend(out, DEEP, ease(0.24, 0.33, u) * 0.38);
      blend(out, DEEP, ease(0.33, 0.35, u) * 0.3);
    },
    round,
    empty ? [0.62, 0.86] : [0.92, 0.76],
    (ctx, random, half) => {
      const mid = partSize(PARTS.carapace).height / 2;
      const at = (u: number, v: number): [number, number] => [M + u * PX, mid + v * half(u)];
      for (const side of [-1, 1]) {
        // The groove behind the head, and the one along the gills.
        groove(
          ctx,
          [
            at(0.224, side * 0.2),
            at(0.205, side * 0.42),
            at(0.2, side * 0.62),
            at(0.216, side * 0.86),
          ],
          1.8,
          0.3,
          [2.2, 0],
        );
        groove(
          ctx,
          [
            at(0.2, side * 0.62),
            at(0.15, side * 0.52),
            at(0.08, side * 0.5),
            at(0.03, side * 0.56),
          ],
          1.5,
          0.17,
          [0, side * 2],
        );
      }
      // The ridge of the back, running into the rostrum with its teeth.
      groove(ctx, [at(0.15, -0.03), at(0.24, -0.04), at(0.42, -0.2)], 1.6, 0.3, [0, 1.8]);
      for (let tooth = 0; tooth < 7; tooth++) {
        const [x, y] = at(0.225 + tooth * 0.024, 0);
        ctx.strokeStyle = rgba(PIGMENT, 0.5);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 3, y);
        ctx.lineTo(x + 3, y);
        ctx.stroke();
      }
      // The rear edge, where the abdomen goes under.
      const edge = Array.from({ length: 13 }, (_, index) => {
        const v = (index / 12) * 1.8 - 0.9;
        return at(0.014 + (1 - v * v) * 0.004, v);
      });
      groove(ctx, edge, 2, 0.28, [-2.4, 0]);
      freckles(
        ctx,
        random,
        170,
        () => {
          const u = random() * 0.33;
          const v = (random() < 0.5 ? -1 : 1) * (0.25 + Math.sqrt(random()) * 0.72);
          const [x, y] = at(u, v);
          return { x, y };
        },
        [0.7, 2.1],
        0.34,
      );
    },
  );

const segment = painted(
  PARTS.segment,
  47,
  (u, v, out, x, y) => {
    const mottled = layered(x / 20, y / 20, 49, 3);
    // Bands of muscle under the shell, bent toward the tail at the sides.
    const band = Math.sin((u * PX) / 2.6 + v * v * 5 + noise(x / 16, y / 16, 51) * 1.2);
    blend(out, PEARL, ease(0.2, 0.9, band) * 0.3 * (1 - Math.abs(v) * 0.5));
    blend(out, DEEP, ease(0.1, 0.55, mottled) * 0.24);
    // The side plates, bluer.
    blend(out, DEEP, ease(0.62, 0.95, Math.abs(v)) * 0.34);
    // Dark behind, where the plate laps over the next; pale in front.
    blend(out, DEEP, (1 - ease(0.004, 0.03, u)) * 0.26);
    blend(out, PEARL, ease(0.045, 0.07, u) * 0.16);
  },
  round,
  [0.88, 0.7],
  (ctx, random, half) => {
    const mid = partSize(PARTS.segment).height / 2;
    const at = (u: number, v: number): [number, number] => [M + u * PX, mid + v * half(u)];
    const edge = Array.from({ length: 15 }, (_, index) => {
      const v = (index / 14) * 1.9 - 0.95;
      return at(0.012 + v * v * 0.012, v);
    });
    groove(ctx, edge, 1.6, 0.3, [2.6, 0]);
    freckles(
      ctx,
      random,
      64,
      () => {
        // Most of them along the rear edge.
        const u = 0.012 + Math.pow(random(), 1.8) * 0.085;
        const v = (random() - 0.5) * 1.9;
        const [x, y] = at(u, v);
        return { x, y };
      },
      [0.7, 2],
      0.34,
    );
  },
);

/** Along a blade, spreading a little from its base. */
const alongBlade: Lie = (_u, v) => -v * 0.3;

const telson = painted(
  PARTS.telson,
  61,
  (u, v, out, x, y) => {
    blend(out, DEEP, 0.24 + layered(x / 12, y / 12, 63, 2) * 0.3);
    // A groove down the middle, dark at the tip.
    blend(out, DEEP, (1 - ease(0.08, 0.34, Math.abs(v))) * 0.5);
    blend(out, PIGMENT, (1 - ease(0, 0.05, u)) * 0.55);
  },
  () => 0,
  [0.9, 0.8],
);

const uropod = painted(
  PARTS.uropod,
  67,
  (u, v, out, x, y) => {
    const rib = Math.sin(v * 11 + noise(x / 22, y / 6, 69) * 1.6);
    blend(out, SHELL, 0.4);
    blend(out, PEARL, ease(0.3, 1, rib) * 0.26);
    blend(out, DEEP, ease(0.4, 1, -rib) * 0.14);
    // The fan darkens toward its end and its edge.
    blend(out, DEEP, (1 - ease(0.01, 0.1, u)) * 0.42);
    blend(out, PIGMENT, (1 - ease(0, 0.026, u)) * 0.3);
    blend(out, DEEP, ease(0.74, 1, Math.abs(v)) * 0.24);
  },
  alongBlade,
  [0.84, 0.72],
  (ctx, random, half) => {
    const mid = partSize(PARTS.uropod).height / 2;
    // The stiff rib that opens the blade.
    groove(
      ctx,
      [
        [M + 0.014 * PX, mid + 1],
        [M + 0.138 * PX, mid],
      ],
      2.4,
      0.36,
      [0, -2.4],
    );
    freckles(
      ctx,
      random,
      34,
      () => {
        const u = 0.01 + random() * 0.12;
        return { x: M + u * PX, y: mid + (random() - 0.5) * 1.8 * half(u) };
      },
      [0.8, 2.2],
      0.5,
    );
  },
);

/** The fringe of hairs at the end of a blade of the fan, thin as breath. */
function fringed(blade: Painter, part: PartDef): Painter {
  return {
    ...blade,
    paint(ctx, width, height) {
      const random = seededRandom(71);
      const mid = height / 2;
      ctx.lineCap = 'round';
      const steps = sampleProfile(part.profile, 60);
      for (const [u, half] of steps) {
        if (u > 0.075) continue;
        for (const side of [-1, 1]) {
          const x = M + u * PX;
          const y = mid + side * half * PX * (0.94 + random() * 0.06);
          const out = side * (0.35 + u * 9);
          const long = 3 + random() * 1.2 - u * 18;
          ctx.strokeStyle = rgba(FLESH, 0.1 + random() * 0.08);
          ctx.lineWidth = 0.9;
          ctx.beginPath();
          ctx.moveTo(x + 2, y);
          ctx.lineTo(x - long, y + out * long);
          ctx.stroke();
        }
      }
      blade.paint(ctx, width, height);
    },
  };
}

const scale = painted(
  PARTS.scale,
  73,
  (u, v, out, x, y) => {
    blend(out, SHELL, 0.3 + layered(x / 14, y / 10, 75, 2) * 0.4);
    blend(out, DEEP, ease(0.5, 1, Math.abs(v)) * 0.4);
    blend(out, DEEP, ease(0.07, 0.12, u) * 0.4);
  },
  () => 0,
  [0.86, 0.8],
  (ctx) => {
    const mid = partSize(PARTS.scale).height / 2;
    groove(
      ctx,
      [
        [M + 2, mid],
        [M + 0.1 * PX, mid],
      ],
      1.8,
      0.34,
      [0, 2],
    );
  },
);

/** A stalked eye: dark and matt, with the grain of its thousands of facets. No highlight, no lid. */
const eye: Painter = {
  width: EYE.sizePx,
  height: EYE.sizePx,
  paint(ctx, _width, height) {
    const random = seededRandom(79);
    const mid = height / 2;
    const radius = EYE.radius * PX;
    const eyeX = M + (EYE.stalk + EYE.radius * 0.6) * PX;
    ctx.lineCap = 'round';
    for (const [tone, wide, alpha] of [
      [DEEP, 0.025, 0.95],
      [SHELL, 0.019, 1],
      [FLESH, 0.009, 0.9],
    ] as const) {
      ctx.strokeStyle = rgba(tone, alpha);
      ctx.lineWidth = wide * PX;
      ctx.beginPath();
      ctx.moveTo(M + 2, mid);
      ctx.lineTo(eyeX - radius * 0.5, mid);
      ctx.stroke();
    }
    const fill = ctx.createRadialGradient(eyeX, mid, radius * 0.1, eyeX, mid, radius);
    fill.addColorStop(0, 'rgb(19,21,25)');
    fill.addColorStop(0.72, 'rgb(28,32,38)');
    fill.addColorStop(1, 'rgb(56,64,72)');
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(eyeX, mid, radius, radius * 0.88, 0, 0, TAU);
    ctx.fill();
    for (let index = 0; index < 260; index++) {
      const turn = random() * TAU;
      const far = Math.sqrt(random()) * 0.94;
      ctx.fillStyle = rgba([92, 102, 110], 0.1 + far * 0.24 * random());
      ctx.fillRect(
        eyeX + Math.cos(turn) * radius * far,
        mid + Math.sin(turn) * radius * 0.88 * far,
        1.1,
        1.1,
      );
    }
  },
};

export const SHRIMP_PARTS: Readonly<Record<string, Painter>> = {
  [PARTS.carapace.name]: head(false),
  [EMPTY_HEAD]: head(true),
  [PARTS.segment.name]: segment,
  [PARTS.telson.name]: telson,
  [PARTS.uropod.name]: fringed(uropod, PARTS.uropod),
  [PARTS.scale.name]: scale,
  [EYE.name]: eye,
};
