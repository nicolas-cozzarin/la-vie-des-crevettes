import { rgba, type Painter, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { finish, lookOf, paintPass, underpaint, type Pass } from './brush';
import {
  algae,
  ALGAE,
  ALGAE_BROWN,
  blend,
  gnarl,
  layDown,
  LIGHT,
  lineOf,
  MUD,
  ROOT_PASSES,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  SILT,
  small,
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
 * What lies in the mangrove, painted (doc 14, "Painted files"): green leaves
 * on the surface, brown ones on the mud, the seedlings, the sunken branch and
 * the golden film. Each keeps the outline and the origin of the picture the
 * game draws.
 */
interface Blade {
  w: number;
  h: number;
  x0: number;
  length: number;
  half: number;
  bend: number;
  seed: number;
}

/** How far a point is into a leaf: along it, 0 to 1, and across it, -1 to 1 from edge to edge. */
function onBlade(blade: Blade, x: number, y: number): { t: number; v: number } | null {
  const t = (x - blade.x0) / blade.length;
  if (t <= 0 || t >= 1) return null;
  const wide = blade.half * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85);
  const v = (y - blade.h / 2 - blade.bend * Math.sin(Math.PI * t)) / Math.max(1, wide);
  return Math.abs(v) <= 1 ? { t, v } : null;
}

/**
 * How strongly a side vein runs through a point: 1 on it. The veins of a
 * mangrove leaf leave the midrib at a slant and bend toward the tip.
 */
function sideVein(t: number, v: number, count: number, thin: number): number {
  const across = Math.abs(v);
  const at = t * count - across * 1.15 - across * across * 0.55 + (v < 0 ? 0.5 : 0);
  const off = Math.abs(at - Math.round(at));
  return 1 - ease(thin * 0.4, thin, off);
}

const LEAF_PASSES: readonly Pass[] = [
  { size: 11, length: 5, gap: 0.6, alpha: 0.45, stray: 0.08 },
  { size: 5.5, length: 7, gap: 0.66, alpha: 0.45, stray: 0.09 },
  { size: 2.6, length: 7, gap: 0.9, alpha: 0.5, stray: 0.1, where: 11 },
  { size: 1.3, length: 6, gap: 1.3, alpha: 0.6, stray: 0.1, where: 16 },
];

/** Strokes on a leaf go out from the midrib along its veins. */
function alongVeins(relief: Relief, i: number, v: number, rib: boolean): void {
  const turn = rib ? 0 : (v < 0 ? -1 : 1) * (1.05 - Math.abs(v) * 0.5);
  relief.fx[i] = Math.cos(turn);
  relief.fy[i] = Math.sin(turn);
}

/**
 * A green leaf that has just come down and lies on the surface: thick, waxy,
 * going yellow from its edge, with the small dark spots of a mangrove leaf.
 */
function floatingLeaf(
  seed: number,
  green: Rgb,
  yellowing: number,
  bend: number,
  nick: boolean,
): Painter {
  const blade: Blade = { w: 560, h: 320, x0: 34, length: 500, half: 118, bend, seed };
  const { w, h } = blade;
  return {
    width: w,
    height: h,
    paint(ctx) {
      const random = seededRandom(seed);
      const relief = makeRelief(w, h);
      const out = { r: 0, g: 0, b: 0 };
      const spots = Array.from({ length: 34 }, () => ({
        t: 0.08 + random() * 0.84,
        v: (random() - 0.5) * 1.7,
        r: 1.4 + random() * random() * 5,
      }));
      const bite = { x: blade.x0 + blade.length * 0.62, y: h / 2 + 118 * 0.86 };
      // The stalk, short and thick, a little red.
      const mid = h / 2;
      const stalk: Skin = (_along, round, _radius, _height, to) => {
        to.r = 0.5 - Math.abs(round) * 0.08;
        to.g = 0.36 - Math.abs(round) * 0.05;
        to.b = 0.2;
        return 0;
      };
      addTube(
        relief,
        [
          { x: 10, y: mid + 6, z: 5, r: 4.6 },
          { x: 24, y: mid + 3, z: 6, r: 4 },
          { x: 60, y: mid + bend * 0.15, z: 6, r: 4 },
        ],
        stalk,
      );
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const on = onBlade(blade, x, y);
          if (!on) continue;
          if (nick) {
            const far = Math.hypot(x - bite.x, y - bite.y) + noise(x / 9, y / 9, seed + 3) * 7;
            if (far < 27) continue;
          }
          const { t, v } = on;
          const i = y * w + x;
          const rib = Math.abs(v) < 0.022 + 0.035 * (1 - t);
          const vein = sideVein(t, v, 9, 0.09) * (1 - Math.abs(v) * 0.4);
          const sag = layered(x / 120, y / 90, seed + 5, 2);
          const mottled = layered(x / 34, y / 34, seed + 7, 3);
          // Folded a little along the midrib, its edge rolled down.
          relief.z[i] =
            16 +
            Math.abs(v) * 13 -
            Math.pow(Math.abs(v), 6) * 6 +
            sag * 12 +
            mottled * 1.2 -
            vein * 1.1 +
            (rib ? 3.4 : 0);
          out.r = green[0] / 255;
          out.g = green[1] / 255;
          out.b = green[2] / 255;
          blend(out, [70, 88, 42], ease(-0.1, 0.5, mottled) * 0.4);
          const old =
            Math.pow(Math.abs(v), 2.4) * 0.7 +
            ease(0.72, 1, t) * 0.6 +
            layered(x / 80, y / 80, seed + 9, 3) * 1.1;
          blend(out, [146, 138, 76], ease(0.3, 1.1, old + yellowing) * 0.72);
          blend(out, [122, 90, 54], ease(0.95, 1.5, old + yellowing) * 0.75);
          blend(out, [176, 180, 118], vein * 0.3);
          if (rib) blend(out, [188, 184, 122], 0.7);
          for (const spot of spots) {
            const far = Math.hypot((t - spot.t) * blade.length, (v - spot.v) * 90) / spot.r;
            if (far < 1.6) blend(out, [52, 40, 26], (1 - ease(0.7, 1.6, far)) * 0.7);
          }
          setColour(relief, i, out);
          relief.cover[i] = 1;
          alongVeins(relief, i, v, rib);
        }
      }
      const lit = lightUp(relief, { ...LIGHT, steep: 1.2, reach: 30, hollow: 0.5 });
      const [canvas, sheet] = sheetOf(w, h);
      const look = lookOf(relief, lit);
      underpaint(sheet, look, 4);
      for (const pass of LEAF_PASSES) paintPass(sheet, random, look, pass);
      gloss(sheet, random, blade);
      finish(sheet, look, { grain: 0.09, rim: 0.24, wander: 0.5, seed });
      ctx.drawImage(canvas, 0, 0);
    },
  };
}

/** The sky on the wax of a leaf: soft pale strokes between the veins of the half that faces the light. */
function gloss(ctx: CanvasRenderingContext2D, random: () => number, blade: Blade): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.lineCap = 'round';
  for (let index = 0; index < 420; index++) {
    const t = 0.1 + random() * 0.78;
    const v = -0.12 - random() * 0.7;
    const strong =
      Math.exp(-Math.pow((v + 0.45) / 0.2, 2)) *
      Math.exp(-Math.pow((t - 0.42) / 0.24, 2)) *
      ease(-0.25, 0.4, noise(t * 7, v * 4, blade.seed + 21));
    if (strong < 0.06) continue;
    const wide = blade.half * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85);
    const x = blade.x0 + t * blade.length;
    const y = blade.h / 2 + blade.bend * Math.sin(Math.PI * t) + v * wide;
    const long = 8 + random() * 20;
    ctx.strokeStyle = rgba([232, 236, 206], 0.13 * strong);
    ctx.lineWidth = 3 + random() * 6;
    ctx.beginPath();
    ctx.moveTo(x - long * 0.5, y + long * 0.32);
    ctx.lineTo(x + long * 0.5, y - long * 0.32);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * A fallen leaf on the bed, what the shrimp comes to graze: soft and brown,
 * thinned until its veins stand out, holed, with a green film on it.
 */
const fallenLeaf: Painter = {
  width: 520,
  height: 300,
  paint(ctx) {
    const seed = 271;
    const blade: Blade = { w: 520, h: 300, x0: 26, length: 468, half: 110, bend: -10, seed };
    const { w, h } = blade;
    const random = seededRandom(seed);
    const relief = makeRelief(w, h);
    const out = { r: 0, g: 0, b: 0 };
    // Where it has rotted right through, and where its edge is gone.
    const holes = Array.from({ length: 30 }, (_, index) => {
      const t = 0.1 + random() * 0.84;
      const edge = index < 21;
      const wide = blade.half * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85);
      const v = (random() < 0.5 ? -1 : 1) * (edge ? 0.92 + random() * 0.16 : 0.2 + random() * 0.5);
      return {
        x: blade.x0 + t * blade.length,
        y: h / 2 + blade.bend * Math.sin(Math.PI * t) + v * wide,
        r: edge ? 4 + random() * 12 : 3 + random() * 7,
      };
    });
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const on = onBlade(blade, x, y);
        if (!on) continue;
        const { t, v } = on;
        const rib = Math.abs(v) < 0.025 + 0.035 * (1 - t);
        const vein = sideVein(t, v, 9, 0.085);
        let near = 9;
        for (const hole of holes) {
          near = Math.min(near, Math.hypot(x - hole.x, y - hole.y) / hole.r);
        }
        near += noise(x / 7, y / 7, seed + 3) * 0.35;
        // The veins last longer than what lies between them.
        if (!rib && near < 1 - vein * 0.35) continue;
        const i = y * w + x;
        const sag = layered(x / 110, y / 80, seed + 5, 2);
        const mottled = layered(x / 30, y / 30, seed + 7, 4);
        const crease = layered(x / 60, y / 22, seed + 8, 3);
        relief.z[i] =
          10 + Math.abs(v) * 5 + v * v * v * 5 + sag * 10 + crease * 3 + vein * 1.7 + (rib ? 4 : 0);
        out.r = 100 / 255;
        out.g = 80 / 255;
        out.b = 56 / 255;
        blend(out, [140, 112, 72], ease(-0.05, 0.5, mottled + sag * 0.4) * 0.7);
        blend(out, [62, 46, 32], ease(0.02, 0.5, -mottled) * 0.7);
        blend(out, [132, 84, 52], ease(0.15, 0.6, layered(x / 70, y / 70, seed + 9, 2)) * 0.25);
        blend(out, [168, 146, 104], (1 - ease(1, 1.7, near)) * 0.4);
        blend(out, [176, 152, 110], rib ? 0.65 : vein * 0.42);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        alongVeins(relief, i, v, rib);
      }
    }
    const lit = lightUp(relief, { ...LIGHT, reach: 30 });
    shadeOnBed(ctx, relief, lit, 0.42, seed);
    const [canvas, sheet] = sheetOf(w, h);
    const look = lookOf(relief, lit);
    underpaint(sheet, look, 3);
    for (const pass of LEAF_PASSES) paintPass(sheet, random, look, pass);
    // The green film, on the leaf alone.
    sheet.save();
    sheet.globalCompositeOperation = 'source-atop';
    algae(
      sheet,
      random,
      { w, h },
      (x, y) => {
        const on = onBlade(blade, x, y);
        if (!on) return 0;
        return clamp(layered(x / 66, y / 66, seed + 13, 3) * 1.9 + 0.22) * (1 - on.v * on.v * 0.5);
      },
      seed,
      1.1,
      0.75,
    );
    sheet.restore();
    finish(sheet, look, { grain: 0.12, rim: 0.26, wander: 0.7, seed });
    ctx.drawImage(canvas, 0, 0);
  },
};

const POD: Rgb = [98, 102, 56];

/** The skin of a seedling: smooth green going brown, with small warts. */
const podSkin =
  (seed: number, brown: (along: number) => number): Skin =>
  (along, round, radius, _height, out) => {
    const mottled = layered(along / 26, round * 2, seed, 3);
    const wart = ease(0.42, 0.6, noise(along / 5, round * 5, seed + 5));
    out.r = POD[0] / 255;
    out.g = POD[1] / 255;
    out.b = POD[2] / 255;
    blend(out, [132, 132, 78], ease(-0.1, 0.5, mottled) * 0.5);
    blend(out, [106, 74, 46], clamp(brown(along) + mottled * 0.5));
    blend(out, [70, 56, 36], ease(0.1, 0.5, -mottled) * 0.4);
    blend(out, [160, 142, 100], wart * 0.45);
    return radius * (mottled * 0.05 + wart * 0.03);
  };

/** A mangrove seedling lying on the mud: thin at its cap, thicker toward its root end, then a point. */
function podLying(relief: Relief): void {
  const { h } = relief;
  const mid = h / 2;
  const half = (t: number): number =>
    (t < 0.86 ? 14 + 16 * Math.pow(t / 0.86, 0.9) : 30 * Math.pow((1 - t) / 0.14, 0.6) + 1) / 2;
  const key = [
    { x: 18, y: mid + 4 },
    { x: 140, y: mid - 5 },
    { x: 280, y: mid + 3 },
    { x: 402, y: mid - 2 },
  ].map((point) => ({ ...point, z: 4, r: 4 }));
  const line = lineOf(key, 80).map((point, index) => ({
    ...point,
    z: 5,
    r: Math.max(1.5, half(index / 80)),
  }));
  addTube(
    relief,
    line,
    podSkin(367, (along) => ease(150, 380, along) * 0.9),
  );
  // What is left of the cap it hung from.
  addTube(
    relief,
    [
      { x: 12, y: mid + 5, z: 5, r: 8 },
      { x: 24, y: mid + 4, z: 5, r: 9.5 },
      { x: 31, y: mid + 3, z: 4, r: 8 },
    ],
    (along, round, radius, _height, out) => {
      const grain = layered(along / 8, round * 4, 369, 2);
      out.r = 0.36 + grain * 0.1;
      out.g = 0.27 + grain * 0.08;
      out.b = 0.18 + grain * 0.05;
      return radius * grain * 0.12;
    },
  );
}

/** A mangrove seedling standing where it dropped, seen from its end, the mud pushed up round it. */
function podStanding(relief: Relief): void {
  const { w, h } = relief;
  const centre = w / 2;
  const out = { r: 0, g: 0, b: 0 };
  const solid = centre * 0.5;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const far = Math.hypot(x - centre, y - centre) / solid;
      const turn = Math.atan2(y - centre, x - centre);
      if (far > 1.02) continue;
      const i = y * w + x;
      const mottled = layered(x / 12, y / 12, 359, 3);
      // A dome, with the bud a little off its middle.
      const scar = Math.hypot(x - centre + 2, y - centre + 3) / (solid * 0.26);
      relief.z[i] =
        26 * Math.sqrt(Math.max(0, 1.04 - far * far)) + mottled - (1 - ease(0.6, 1, scar)) * 3;
      out.r = POD[0] / 255;
      out.g = POD[1] / 255;
      out.b = POD[2] / 255;
      blend(out, [134, 134, 80], ease(-0.1, 0.5, mottled) * 0.5);
      blend(out, [78, 62, 38], ease(0.1, 0.5, -mottled) * 0.4);
      blend(out, [122, 104, 66], (1 - ease(0.1, 0.4, Math.abs(scar - 1.1))) * 0.35);
      blend(out, [104, 82, 50], (1 - ease(0.5, 1, scar)) * 0.55);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      relief.fx[i] = Math.cos(turn + Math.PI / 2);
      relief.fy[i] = Math.sin(turn + Math.PI / 2);
    }
  }
}

/** Wood that has lain in the water for years: grey-brown, split along its grain, silt and film on top. */
function oldWood(seed: number, green: number): Skin {
  return (along, round, radius, height, out) => {
    const sway = noise(along / 150, round * 1.5, seed + 3) * 0.5;
    const grain = noise(along / 90, (round + sway) * 7, seed);
    const split = Math.pow(1 - Math.abs(noise(along / 190, (round + sway) * 4.2, seed + 7)), 11);
    const rough = layered(along / 16, round * 5, seed + 11, 3);
    const broad = layered(along / 150, round * 1.2, seed + 17, 3);
    out.r = 98 / 255;
    out.g = 86 / 255;
    out.b = 72 / 255;
    blend(out, [140, 126, 106], ease(-0.1, 0.6, grain * 0.7 + rough * 0.6) * 0.55);
    blend(out, [68, 54, 42], ease(0, 0.6, -grain * 0.8 - broad * 0.5) * 0.6);
    blend(out, [92, 66, 46], ease(0.1, 0.6, layered(along / 100, round * 1.5, seed + 19, 2)) * 0.4);
    blend(out, [36, 29, 23], split * 0.62);
    const top = 1 - Math.abs(round);
    blend(out, SILT, ease(0.35, 1, top) * ease(-0.2, 0.5, broad) * 0.45);
    blend(out, ALGAE, ease(0.2, 0.9, top) * ease(0.05, 0.5, broad + rough * 0.4) * green);
    blend(out, MUD, (1 - ease(2, 18, height)) * 0.85);
    return radius * (grain * 0.03 + rough * 0.05 - split * 0.13 + broad * 0.06);
  };
}

/** Wood that stops short, torn and not cut. `points` is the line it is laid on. */
function broken(points: readonly TubePoint[], skin: Skin, seed: number): Skin {
  let long = 0;
  for (let index = 1; index < points.length; index++) {
    const from = points[index - 1] as TubePoint;
    const to = points[index] as TubePoint;
    long += Math.hypot(to.x - from.x, to.y - from.y);
  }
  return (along, round, radius, height, out) => {
    const lift = skin(along, round, radius, height, out);
    const torn = radius * (0.12 + (layered(round * 3.4, 0.5, seed, 3) + 0.5) * 0.62);
    // Far under the bed: nothing of it shows.
    return along > long - torn ? -1e6 : lift;
  };
}

/** The pale splinters where wood has broken off. `heading` is the way it points. */
function splinters(
  relief: Relief,
  random: () => number,
  at: TubePoint,
  heading: number,
  reach: number,
  seed: number,
): void {
  const count = 13;
  for (let index = 0; index < count; index++) {
    const side = ((index + 0.5) / count - 0.5) * 1.7;
    const long = reach * (0.35 + random() * 0.85) * (1 - Math.abs(side) * 0.35);
    const r = at.r * (0.12 + random() * 0.12);
    const from = {
      x: at.x - Math.sin(heading) * side * at.r - Math.cos(heading) * at.r * 0.9,
      y: at.y + Math.cos(heading) * side * at.r - Math.sin(heading) * at.r * 0.9,
    };
    const high = at.z + Math.sqrt(Math.max(0, 1 - side * side * 0.9)) * at.r * 0.62;
    const turn = heading + (random() - 0.5) * 0.24;
    const on = (share: number, wide: number): TubePoint => ({
      x: from.x + Math.cos(turn) * (long + at.r * 0.9) * share,
      y: from.y + Math.sin(turn) * (long + at.r * 0.9) * share,
      z: high - share * at.r * 0.2,
      r: Math.max(1, r * wide),
    });
    addTube(
      relief,
      lineOf([on(0, 1.2), on(0.4, 1), on(0.75, 0.6), on(1, 0.1)], 16),
      (along, round, radius, _height, out) => {
        const grain = layered(along / 14, round * 3, seed + index, 2);
        out.r = 0.55 + grain * 0.16;
        out.g = 0.46 + grain * 0.15;
        out.b = 0.34 + grain * 0.12;
        return radius * grain * 0.2;
      },
    );
  }
}

/**
 * The sunken branch, a tree's limb that came down long ago. Its left end is
 * under the mud. Its right end is held up, and the shrimp can go beneath it.
 */
const sunkenBranch: Painter = {
  width: 1800,
  height: 520,
  paint(ctx, w, h) {
    const seed = 389;
    const random = seededRandom(seed);
    const mid = h / 2;
    const relief = makeRelief(w, h);
    const spine = gnarl(
      lineOf(
        (
          [
            [40, mid + 40, -34, 30],
            [240, mid + 24, -8, 36],
            [420, mid + 10, 10, 40],
            [900, mid - 26, 34, 48],
            [1360, mid - 6, 74, 55],
            [1640, mid - 36, 104, 58],
            [1742, mid - 48, 112, 55],
          ] as const
        ).map(([x, y, z, r]) => ({ x, y, z, r })),
        150,
      ),
      seed,
      13,
      22,
    );
    // Stubs of its own branches, each broken off.
    for (const [index, [share, side, long]] of (
      [
        [0.2, -1, 120],
        [0.36, 1, 190],
        [0.52, -1, 186],
        [0.67, 1, 150],
        [0.8, -1, 150],
        [0.87, 1, 112],
      ] as const
    ).entries()) {
      const from = spine[Math.round(share * 149)] as TubePoint;
      const r = from.r * (0.3 + random() * 0.16);
      // The last one must not leave the picture.
      const lean = (0.45 + random() * 0.6) * (share > 0.85 ? 0.3 : 1);
      const on = (far: number, z: number, wide: number): TubePoint => ({
        x: from.x + long * lean * far,
        y: from.y + side * long * far,
        z: from.z * z,
        r: r * wide,
      });
      const line = gnarl(
        lineOf([on(0, 1, 1.7), on(0.24, 1, 1.15), on(0.6, 1.02, 0.95), on(1, 1.05, 0.72)], 40),
        seed + index * 23,
        15,
        8,
      );
      const end = line[line.length - 1] as TubePoint;
      const before = line[line.length - 5] as TubePoint;
      splinters(
        relief,
        random,
        end,
        Math.atan2(end.y - before.y, end.x - before.x),
        r * 1.7,
        seed + index * 7,
      );
      addTube(relief, line, broken(line, oldWood(seed + index * 31, 0.35), seed + index));
    }
    addTube(relief, spine, broken(spine, oldWood(seed, 0.6), seed));
    splinters(relief, random, spine[spine.length - 1] as TubePoint, -0.12, 46, 401);
    const lit = lightUp(relief, { ...LIGHT, reach: 120 });
    // Little shade of its own, close to the wood: the game lays the rest on the
    // bed, and the pale rim of what the shrimp notices shows through a wide one.
    shadeOnBed(ctx, relief, lit, 0.4, seed, (x, y) => {
      const at = spine[Math.round(clamp(x / w) * (spine.length - 1))] as TubePoint;
      return (1 - ease(at.r + 4, at.r + 40, Math.abs(y - at.y))) * ease(200, 700, x);
    });
    layDown(
      ctx,
      random,
      relief,
      lit,
      ROOT_PASSES,
      seed,
      // It goes under the mud, unevenly.
      (x, y) => ease(90, 330, x + layered(x / 60, y / 40, 393, 3) * 120),
      false,
    );
  },
};

const GOLD: Rgb = [186, 142, 48];
const GOLD_PALE: Rgb = [196, 164, 88];
const GOLD_DEEP: Rgb = [146, 104, 36];

/** The golden film on sand: living grains so small that only their colour shows, with bubbles of air. */
const sandFilm: Painter = {
  width: 380,
  height: 380,
  paint(ctx, size) {
    const seed = 719;
    const random = seededRandom(seed);
    const centre = size / 2;
    const film = (x: number, y: number): number => {
      const far = Math.hypot(x - centre, y - centre) / centre;
      const patchy = layered(x / 64, y / 64, seed + 1, 3);
      return clamp((0.86 - far) * 1.7 + patchy * 1.25) * (1 - ease(0.74, 0.96, far));
    };
    // Laid in the hollows between low ripples of the sand.
    const lie = (x: number, y: number): number =>
      0.5 +
      0.5 *
        Math.sin(x / 8.5 + noise(x / 60, y / 60, seed + 3) * 5 + noise(x / 20, y / 40, seed + 5));
    ctx.save();
    ctx.lineCap = 'round';
    for (const [count, wide, long, alpha] of [
      [6500, 9, 9, 0.09],
      [6500, 4.5, 8, 0.15],
      [7200, 2, 6, 0.28],
    ] as const) {
      for (let index = 0; index < count; index++) {
        const x = random() * size;
        const y = random() * size;
        const thick = film(x, y);
        if (thick < 0.05 || random() > thick * 1.2) continue;
        const deep = lie(x, y);
        const tone = deep > 0.62 ? GOLD_DEEP : random() < 0.4 + deep * 0.3 ? GOLD : GOLD_PALE;
        const turn = Math.PI / 2 + noise(x / 50, y / 50, seed + 7) * 0.8;
        const reach = long * (0.5 + random() * 0.8);
        ctx.strokeStyle = rgba(tone, alpha * clamp(0.3 + thick) * (0.7 + random() * 0.6));
        ctx.lineWidth = wide * (0.6 + random() * 0.7);
        ctx.beginPath();
        ctx.moveTo(x - (Math.cos(turn) * reach) / 2, y - (Math.sin(turn) * reach) / 2);
        ctx.lineTo(x + (Math.cos(turn) * reach) / 2, y + (Math.sin(turn) * reach) / 2);
        ctx.stroke();
      }
    }
    // Grains, then the bubbles that gather on it.
    for (let index = 0; index < 1500; index++) {
      const x = random() * size;
      const y = random() * size;
      if (random() > film(x, y)) continue;
      ctx.fillStyle = rgba(random() < 0.55 ? GOLD_PALE : ALGAE_BROWN, 0.25 + random() * 0.35);
      ctx.beginPath();
      ctx.arc(x, y, 0.5 + random() * 0.9, 0, TAU);
      ctx.fill();
    }
    for (let index = 0; index < 90; index++) {
      const x = random() * size;
      const y = random() * size;
      if (film(x, y) < 0.5 || random() < 0.4) continue;
      const r = 0.9 + random() * random() * 2.4;
      ctx.fillStyle = 'rgba(60,44,22,0.3)';
      ctx.beginPath();
      ctx.arc(x + r * 0.5, y + r * 0.6, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(224,204,148,0.45)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(252,246,222,0.85)';
      ctx.fillRect(x - r * 0.5, y - r * 0.55, 1, 1);
    }
    ctx.restore();
  },
};

export const MANGROVE_THINGS: Readonly<Record<string, Painter>> = {
  'mangrove.leaf.floating.a': floatingLeaf(223, [90, 104, 56], 0, -14, false),
  'mangrove.leaf.floating.b': floatingLeaf(227, [98, 108, 58], 0.35, 18, true),
  'food.mangroveLeaf': fallenLeaf,
  'food.sandFilm': sandFilm,
  'thing.seedPod.standing': small(96, 96, 359, podStanding, 0.5),
  'thing.seedPod.lying': small(420, 96, 367, podLying, 0.45),
  // Painted larger than the game shows it.
  'thing.sunkenBranch': shrunk(sunkenBranch, 1440),
};
