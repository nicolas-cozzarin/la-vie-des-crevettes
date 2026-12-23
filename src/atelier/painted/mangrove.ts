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
 * The landing roots of the mangrove, painted (doc 14, "Painted files").
 * Each picture has the name, the direction and the solid part of the one the
 * game draws, so that either can stand in the other's place.
 */
const MUD: Rgb = [89, 69, 48];
const SILT: Rgb = [121, 100, 73];
const PEAT: Rgb = [58, 44, 31];
const RUST: Rgb = [101, 72, 46];
const SAND: Rgb = [128, 111, 84];
const SAND_PALE: Rgb = [158, 142, 112];
const OLIVE: Rgb = [93, 91, 56];
const BARK: Rgb = [84, 65, 49];
const BARK_GREY: Rgb = [112, 98, 79];
const BARK_RED: Rgb = [94, 64, 46];
const BARK_DARK: Rgb = [44, 33, 26];
const LENTICEL: Rgb = [170, 148, 118];
const ALGAE: Rgb = [101, 104, 54];
const ALGAE_LIGHT: Rgb = [150, 151, 84];
const ALGAE_DARK: Rgb = [58, 60, 33];
const ALGAE_BROWN: Rgb = [104, 86, 46];

const TAU = Math.PI * 2;

const LIGHT: Lighting = {
  steep: 1.05,
  reach: 110,
  light: [1.14, 1.05, 0.9],
  shade: [0.8, 0.9, 1.02],
  relief: 1,
  hollow: 0.85,
};

function blend(out: { r: number; g: number; b: number }, to: Rgb, share: number): void {
  const s = clamp(share);
  out.r += (to[0] / 255 - out.r) * s;
  out.g += (to[1] / 255 - out.g) * s;
  out.b += (to[2] / 255 - out.b) * s;
}

/**
 * The bark of a red mangrove's prop root under water: furrowed along its
 * length, dotted with pale pores, dusted with silt on top, green lower down.
 */
function bark(seed: number, tone = 0): Skin {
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

function lineOf(points: readonly TubePoint[], samples: number): TubePoint[] {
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
function gnarl(points: TubePoint[], seed: number, far: number, wave = 9): TubePoint[] {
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
function fineRoots(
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

const ROOT_PASSES: readonly Pass[] = [
  { size: 10, length: 6, gap: 0.6, alpha: 0.5, stray: 0.1 },
  { size: 5, length: 8, gap: 0.62, alpha: 0.5, stray: 0.1 },
  { size: 2.6, length: 9, gap: 0.8, alpha: 0.55, stray: 0.1, where: 12 },
  { size: 1.4, length: 8, gap: 1.2, alpha: 0.6, stray: 0.1, where: 18 },
];

/** Shade thrown on the bed by what stands over it, as one thin dark wash. */
function shadeOnBed(
  ctx: CanvasRenderingContext2D,
  relief: Relief,
  lit: Lit,
  strength: number,
  seed: number,
  /** How far from the middle the shade is gone, as a share of half the picture. */
  gone = 0.99,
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
        (1 - ease(gone * 0.7, gone, rim));
      image.data[i * 4] = 30;
      image.data[i * 4 + 1] = 23;
      image.data[i * 4 + 2] = 20;
      image.data[i * 4 + 3] = clamp(dark) * 255;
    }
  }
  ctx.putImageData(image, 0, 0);
}

function sheetOf(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return [
    canvas,
    canvas.getContext('2d', { willReadFrequently: true }) as CanvasRenderingContext2D,
  ];
}

/** Paint a relief on its own sheet and lay it over the picture. */
function layDown(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  relief: Relief,
  lit: Lit,
  passes: readonly Pass[],
  seed: number,
  keep?: (x: number, y: number) => number,
): void {
  const [canvas, sheet] = sheetOf(relief.w, relief.h);
  const look = lookOf(relief, lit);
  underpaint(sheet, look, 5);
  for (const pass of passes) paintPass(sheet, random, look, pass);
  pores(sheet, random, look, lit, LENTICEL);
  finish(sheet, look, { grain: 0.13, rim: 0.3, wander: 1, seed, keep });
  ctx.drawImage(canvas, 0, 0);
}

/** A film of algae: short soft threads laid in tufts, thick here and missing there. */
export function algae(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  /** How thick the film is at a point, 0 to 1. */
  thick: (x: number, y: number) => number,
  seed: number,
  scale: number,
  strength: number,
): void {
  const step = 3.1 * scale;
  const spots: [number, number, number][] = [];
  for (let y = 4; y < size - 4; y += step) {
    for (let x = 4; x < size - 4; x += step) {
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
    const tone = age > 0.12 ? ALGAE_BROWN : random() < 0.45 ? ALGAE_DARK : ALGAE;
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
      const base = layer === 0 ? ALGAE_DARK : layer === 1 ? ALGAE : ALGAE_LIGHT;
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

/** Arching prop roots over each other, each coming down to the mud at both ends. */
export function tangle(seed: number, thick: number, thin: number): Painter {
  return {
    width: 900,
    height: 900,
    paint(ctx, size) {
      const random = seededRandom(seed);
      const centre = size / 2;
      const reach = centre * 0.9;
      const relief = makeRelief(size, size);
      const polar = (angle: number, r: number): Point => ({
        x: centre + Math.cos(angle) * r,
        y: centre + Math.sin(angle) * r,
      });
      const arch = (
        from: Point,
        to: Point,
        bow: number,
        r: number,
        height: number,
        id: number,
        feet: number,
      ): TubePoint[] => {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const nx = -dy * bow;
        const ny = dx * bow;
        const lean = 0.5 + (random() - 0.5) * 0.22;
        const key: TubePoint[] = [];
        for (const [t, side, up, wide] of [
          [0, 0, null, 0.7],
          [0.13, 0.45, 0.5, 0.88],
          [lean * 0.72, 0.92, 0.94, 1.04],
          [lean + 0.14, 1, 1, 1.1],
          [0.87, 0.46, 0.5, 0.86],
          [1, 0, null, 0.62],
        ] as const) {
          key.push({
            x: from.x + dx * t + nx * side,
            y: from.y + dy * t + ny * side,
            // Both ends go down into the mud until nothing of them shows.
            z: up === null ? -r * 0.8 : height * up,
            r: r * wide,
          });
        }
        const long = Math.hypot(dx, dy);
        const line = gnarl(
          lineOf(key, Math.max(24, Math.round(long / 5))),
          seed + id * 31,
          14 + r * 1.3,
          6 + r * 0.75,
        );
        if (feet > 0) {
          for (const end of [0, line.length - 1]) {
            const near = Math.round(line.length * 0.07);
            const at = line[end === 0 ? near : end - near] as TubePoint;
            const tip = line[end] as TubePoint;
            const heading = Math.atan2(tip.y - at.y, tip.x - at.x);
            fineRoots(
              relief,
              random,
              at,
              heading,
              feet,
              2.6,
              r * 3.4,
              r * 0.2,
              seed + id * 101 + end,
            );
          }
        }
        addTube(relief, line, bark(seed + id * 7, (random() - 0.5) * 0.5));
        return line;
      };

      for (let index = 0; index < thin; index++) {
        const a = (index / thin) * TAU + random() * 0.8;
        const b = a + Math.PI * (0.32 + random() * 0.5);
        const near = reach * (0.62 + random() * 0.32);
        arch(
          polar(a, near),
          polar(b, reach * (0.62 + random() * 0.32)),
          (random() < 0.5 ? -1 : 1) * (0.1 + random() * 0.22),
          5.5 + random() * 4,
          26 + random() * 30,
          index + 40,
          0,
        );
      }
      for (let index = 0; index < thick; index++) {
        const a = (index / thick) * TAU + random() * 0.6;
        const b = a + Math.PI * (0.74 + random() * 0.36);
        const r = 16 + random() * 12;
        const line = arch(
          polar(a, reach * (0.76 + random() * 0.14)),
          polar(b, reach * (0.76 + random() * 0.14)),
          (random() < 0.5 ? -1 : 1) * (0.04 + random() * 0.17),
          r,
          52 + index * 15 + random() * 10,
          index,
          3,
        );
        if (random() < 0.75) {
          // A second root leaves the first near its top and comes down by itself.
          const start = line[Math.round(line.length * (0.35 + random() * 0.3))] as TubePoint;
          const away = Math.atan2(start.y - centre, start.x - centre) + (random() - 0.5) * 1.5;
          const end = polar(away, reach * (0.8 + random() * 0.1));
          const mid = {
            x: (start.x + end.x) / 2 + (random() - 0.5) * 80,
            y: (start.y + end.y) / 2 + (random() - 0.5) * 80,
          };
          const fr = r * (0.5 + random() * 0.18);
          const fork = gnarl(
            lineOf(
              [
                { ...start, z: start.z, r: fr * 1.25 },
                { ...mid, z: start.z * 0.86, r: fr },
                { ...end, z: -fr, r: fr * 0.75 },
              ],
              40,
            ),
            seed + index * 57,
            fr,
          );
          const at = fork[fork.length - 4] as TubePoint;
          const tip = fork[fork.length - 1] as TubePoint;
          fineRoots(
            relief,
            random,
            at,
            Math.atan2(tip.y - at.y, tip.x - at.x),
            3,
            2.2,
            fr * 4,
            fr * 0.24,
            seed + index * 211,
          );
          addTube(relief, fork, bark(seed + index * 19, (random() - 0.5) * 0.5));
        }
      }
      const lit = lightUp(relief, LIGHT);
      shadeOnBed(ctx, relief, lit, 0.54, seed);
      layDown(ctx, random, relief, lit, ROOT_PASSES, seed);
    },
  };
}

const ROOT_FILL = 0.46;

/**
 * A low heap of mud round the middle of a picture, uneven. Returns how much of
 * it is kept at each pixel, so that it thins into the bed.
 */
function heap(relief: Relief, centre: number, solid: number, seed: number): Float32Array {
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

/**
 * A prop root where it goes into the mud, seen from above. The limb comes
 * down from the tree, out of sight over the water, and forks into short thick
 * roots that spread and sink. The ring they fill is solid.
 */
export function root(seed: number, limbs: readonly number[], spread: number): Painter {
  return {
    width: 640,
    height: 640,
    paint(ctx, size) {
      const random = seededRandom(seed);
      const centre = size / 2;
      const solid = centre * ROOT_FILL;
      const main = limbs[0] ?? 0;
      const relief = makeRelief(size, size);

      // The mud it stands in, heaped by the water and held by the roots.
      const heaped = heap(relief, centre, solid, seed);
      const ground = relief.z.slice();
      // A few strong roots, no two alike, each forking and thinning until it is gone in the mud.
      for (let index = 0; index < spread; index++) {
        const angle = main + Math.PI + ((index + 0.5) / spread - 0.5) * TAU * 0.8;
        const turn = angle + (random() - 0.5) * 0.55;
        const long = solid * (1.05 + random() * 0.6);
        const r = solid * (0.1 + random() * 0.13);
        const bend = (random() < 0.5 ? -1 : 1) * (0.2 + random() * 0.6);
        const on = (share: number, off: number, z: number, wide: number): TubePoint => ({
          x: centre + Math.cos(turn + bend * off) * long * share,
          y: centre + Math.sin(turn + bend * off) * long * share,
          z,
          r: Math.max(2, r * wide),
        });
        const line = gnarl(
          lineOf(
            [
              on(0, 0, 60, 1.9),
              on(0.3, 0.05, 48, 1.35),
              on(0.58, 0.35, 24, 0.95),
              on(0.84, 0.75, 3, 0.62),
              on(1.05, 1.1, -r * 0.2, 0.36),
              on(1.2, 1.4, -r * 0.5, 0.18),
            ],
            50,
          ),
          seed + index * 17,
          16,
        );
        for (const share of [0.42, 0.62]) {
          const from = line[Math.round(line.length * share)] as TubePoint;
          const ahead = line[Math.round(line.length * share) + 2] as TubePoint;
          const heading = Math.atan2(ahead.y - from.y, ahead.x - from.x);
          fineRoots(
            relief,
            random,
            from,
            heading,
            2,
            2.4,
            long * 0.55,
            r * 0.34,
            seed + index * 71,
          );
        }
        addTube(relief, line, bark(seed + index * 5, (random() - 0.5) * 0.4));
      }
      // The limb itself, higher and higher toward the tree.
      limbs.forEach((angle, index) => {
        const r = solid * (index === 0 ? 0.46 : 0.32);
        const side = (random() - 0.5) * 0.36;
        const on = (far: number, off: number, z: number, wide: number): TubePoint => ({
          x: centre + Math.cos(angle + off) * far,
          y: centre + Math.sin(angle + off) * far,
          z,
          r: r * wide,
        });
        const line = gnarl(
          lineOf(
            [
              on(-solid * 0.42, 0, 2, 0.6),
              on(0, 0, 40, 0.94),
              on(solid * 0.8, side * 0.4, 96, 0.96),
              on(solid * 1.6, side, 150, 0.98),
              on(solid * 2.4, side * 1.3, 200, 1.06),
            ],
            60,
          ),
          seed + index * 401,
          10,
        );
        addTube(relief, line, bark(seed + index * 91 + 3, 0));
      });
      const lit = lightUp(relief, { ...LIGHT, reach: 70 });

      // On the mud first: the shade, and a skirt of algae.
      shadeOnBed(ctx, relief, lit, 0.55, seed, 0.92);
      algae(
        ctx,
        random,
        size,
        (x, y) => {
          const far = Math.hypot(x - centre, y - centre) / solid;
          const patchy = layered(x / 74, y / 74, seed + 77, 3);
          return clamp((1.72 - far) * 1.1 + patchy * 1.5 - 0.35) * (1 - ease(1.62, 2.02, far));
        },
        seed,
        1.7,
        0.8,
      );
      // The limb runs dry as it rises out of the water.
      const keep = (x: number, y: number): number => {
        const far = Math.hypot(x - centre, y - centre) / solid;
        const ragged = layered(x / 40, y / 40, seed + 91, 3) * 0.22;
        const i = y * size + x;
        const mud = relief.z[i] === ground[i] ? (heaped[i] as number) : 1;
        return mud * (1 - ease(1.12, 2.0, far + ragged));
      };
      layDown(ctx, random, relief, lit, ROOT_PASSES, seed, keep);
    },
  };
}

/** A bed that repeats in both directions. */
function bed(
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

const BED_LIGHT: Lighting = {
  steep: 0.9,
  reach: 26,
  light: [1.16, 1.09, 0.95],
  shade: [0.86, 0.92, 0.98],
  relief: 0.75,
  hollow: 0.9,
  wrap: true,
};

const BED_PASSES: readonly Pass[] = [
  { size: 15, length: 2.4, gap: 0.6, alpha: 0.45, stray: 0.1 },
  { size: 7, length: 2.4, gap: 0.7, alpha: 0.42, stray: 0.1 },
  { size: 3.2, length: 2.2, gap: 1, alpha: 0.5, stray: 0.12, where: 12 },
  { size: 1.6, length: 1.8, gap: 1.5, alpha: 0.6, stray: 0.12, where: 18 },
];

function setColour(relief: Relief, i: number, out: { r: number; g: number; b: number }): void {
  relief.r[i] = out.r;
  relief.g[i] = out.g;
  relief.b[i] = out.b;
}

/** Raise or dig a small round thing in a bed that repeats. */
function dot(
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

function mudBed(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const sway = noise(x / 256, y / 128, 3, per(256), per(128)) * 34;
      const soft = layered(x / 128, y / 64, 11, 3, per(128), per(64));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      const silt = layered(x / 128, (y + sway) / 64, 31, 3, per(128), per(64));
      relief.z[i] = 20 + soft * 8 + lumps * 3.4 + silt * 2.4;
      out.r = MUD[0] / 255;
      out.g = MUD[1] / 255;
      out.b = MUD[2] / 255;
      blend(out, SILT, ease(-0.05, 0.6, soft * 0.6 + silt * 0.8) * 0.62);
      blend(out, PEAT, ease(0.05, 0.6, -soft * 0.7 - lumps * 0.5) * 0.45);
      blend(out, RUST, ease(0.12, 0.6, layered(x / 128, y / 128, 47, 2, per(128))) * 0.35);
      blend(out, OLIVE, ease(0.2, 0.62, layered(x / 64, y / 64, 53, 3, per(64))) * 0.42);
      setColour(relief, i, out);
      const turn = layered(x / 128, y / 128, 61, 2, per(128)) * 1.7;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  // Worm casts: a low heap with a hole in it.
  for (let index = 0; index < 34; index++) {
    const reach = 7 + random() * 9;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) + (1 - far * far) * reach * 0.42;
      if (far < 0.26) {
        relief.z[i] = (relief.z[i] as number) - reach * 0.75;
        for (const field of [relief.r, relief.g, relief.b]) field[i] = (field[i] as number) * 0.55;
      }
    });
  }
  // Pits left by what fed here.
  for (let index = 0; index < 90; index++) {
    const reach = 2.5 + random() * 4;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) - (1 - far * far) * reach * 0.8;
    });
  }
}

/** Crumbs of leaf and shell on a bed that repeats, each with its own small shade. */
function crumbs(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  count: number,
  tones: readonly Rgb[],
  length: readonly [number, number],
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
    wrapped(size, random() * size, random() * size, long * 2, (x, y) => {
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

function sandBed(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const soft = layered(x / 128, y / 128, 11, 3, per(128));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      // Ripples across the current, broken and uneven.
      const sway =
        noise(x / 128, y / 128, 71, per(128)) * 1.9 +
        noise(x / 32, y / 64, 73, per(32), per(64)) * 0.4;
      const wave = Math.sin((x / 1024) * TAU * 22 + sway * 3.2);
      const strong = ease(-0.25, 0.4, layered(x / 128, y / 256, 79, 2, per(128), per(256)));
      const crest = Math.pow((wave + 1) / 2, 1.7) * strong;
      relief.z[i] = 20 + soft * 9 + lumps * 2.4 + crest * 4.6;
      out.r = SAND[0] / 255;
      out.g = SAND[1] / 255;
      out.b = SAND[2] / 255;
      blend(out, SAND_PALE, crest * 0.34 + ease(0, 0.6, soft) * 0.4);
      blend(out, MUD, ease(0, 0.6, -soft - lumps * 0.3) * 0.5 + (1 - crest) * strong * 0.2);
      blend(out, OLIVE, ease(0.25, 0.7, layered(x / 64, y / 64, 53, 3, per(64))) * 0.25);
      setColour(relief, i, out);
      const turn = Math.PI / 2 + noise(x / 128, y / 128, 61, per(128)) * 0.7;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  for (let index = 0; index < 16; index++) {
    const reach = 5 + random() * 6;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] =
        (relief.z[i] as number) + (1 - far * far) * reach * 0.35 - (far < 0.28 ? reach * 0.6 : 0);
    });
  }
}

/** The film a shrimp grazes: thick in the middle, ragged at its edge, with small bubbles in it. */
const algaeFilm: Painter = {
  width: 320,
  height: 320,
  paint(ctx, size) {
    const random = seededRandom(307);
    const centre = size / 2;
    const film = (x: number, y: number): number => {
      const far = Math.hypot(x - centre, y - centre) / centre;
      const patchy = layered(x / 58, y / 58, 311, 3);
      return clamp((0.84 - far) * 1.9 + patchy * 1.35) * (1 - ease(0.72, 0.95, far));
    };
    algae(ctx, random, size, film, 307, 1, 1);
    algae(ctx, random, size, (x, y) => clamp(film(x, y) * 1.25 - 0.3), 313, 0.8, 1);
    for (let index = 0; index < 60; index++) {
      const x = random() * size;
      const y = random() * size;
      if (film(x, y) < 0.55 || random() < 0.45) continue;
      const r = 1.1 + random() * random() * 3;
      ctx.fillStyle = 'rgba(34,40,22,0.28)';
      ctx.beginPath();
      ctx.arc(x + r * 0.5, y + r * 0.6, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(178,186,132,0.3)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222,226,192,0.5)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 2.4, 5.4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(246,247,228,0.8)';
      ctx.fillRect(x - r * 0.5, y - r * 0.55, 1, 1);
    }
  },
};

const SMALL_PASSES: readonly Pass[] = [
  { size: 5, length: 4, gap: 0.6, alpha: 0.5, stray: 0.12 },
  { size: 2.4, length: 6, gap: 0.8, alpha: 0.55, stray: 0.12, where: 10 },
  { size: 1.2, length: 6, gap: 1.2, alpha: 0.6, stray: 0.1, where: 16 },
];

/** A small thing on its own relief, painted with small brushes, with no shade on the bed but a thin one. */
function small(
  width: number,
  height: number,
  seed: number,
  build: (relief: Relief, random: () => number) => void,
  shade = 0.4,
  after?: (ctx: CanvasRenderingContext2D, random: () => number) => void,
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
      finish(sheet, look, { grain: 0.12, rim: 0.22, wander: 0.8, seed });
      ctx.drawImage(canvas, 0, 0);
    },
  };
}

/** A scrap of dead leaf, curled at one side and bitten at the other. */
function leafScrap(relief: Relief): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const x0 = w * 0.1;
  const long = w * 0.8;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = (x - x0) / long;
      if (t <= 0 || t >= 1) continue;
      const spine = h / 2 + Math.sin(t * Math.PI) * h * 0.05;
      const half = h * 0.245 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85);
      const v = (y - spine) / Math.max(1, half);
      const edge = 1 + noise(x / 9, y / 9, 331) * 0.08;
      if (Math.abs(v) > edge) continue;
      // Torn away near the tip, and a hole where it has rotted through.
      if (Math.hypot(x - w * 0.83, y - h * 0.36) < w * 0.13 + noise(x / 6, y / 6, 333) * 5)
        continue;
      if (Math.hypot(x - w * 0.42, (y - h * 0.62) * 1.4) < w * 0.045 + noise(x / 4, y / 4, 335) * 3)
        continue;
      const i = y * w + x;
      const mid = Math.abs(v) < 0.05 + 0.05 * (1 - t);
      const branch = Math.abs(((((t * 9 - Math.abs(v) * 1.5) % 1) + 1) % 1) - 0.5);
      const vein = 1 - ease(0.05, 0.14, branch);
      relief.z[i] = 5 + v * v * 7 + Math.sin(t * 3) * 2 + (mid ? 1.6 : 0) + vein * 0.7;
      const stain = layered(x / 24, y / 24, 337, 3);
      out.r = 110 / 255;
      out.g = 85 / 255;
      out.b = 55 / 255;
      blend(out, [140, 114, 76], ease(-0.1, 0.5, stain) * 0.7);
      blend(out, [66, 48, 32], ease(0.05, 0.5, -stain) * 0.7);
      blend(out, [104, 104, 58], ease(0.2, 0.6, layered(x / 40, y / 40, 339, 2)) * 0.5);
      blend(out, [172, 146, 104], mid ? 0.6 : vein * 0.22);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = mid ? 0 : Math.sign(v) * 0.9;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
}

const greyWood =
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

function twig(relief: Relief): void {
  const s = relief.w / 128;
  const at = (x: number, y: number, z: number, r: number): TubePoint => ({
    x: x * s,
    y: y * s,
    z: z * s,
    r: r * s,
  });
  const fork = [at(56, 60, 3, 3), at(74, 78, 4, 2.6), at(96, 86, 2, 1.4)];
  const side = [at(84, 58, 3, 2), at(92, 70, 3, 1.4), at(108, 72, 1, 1)];
  const stem = [at(14, 76, 1, 4.4), at(52, 60, 4, 4), at(86, 58, 5, 3.2), at(114, 44, 2, 1.7)];
  addTube(relief, gnarl(lineOf(fork, 24), 341, 5), greyWood(341));
  addTube(relief, gnarl(lineOf(side, 20), 343, 4), greyWood(343));
  addTube(relief, gnarl(lineOf(stem, 40), 337, 7), greyWood(337));
}

/** Which pixels a drawn shape fills, 0 to 1. */
function maskOf(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void): Float32Array {
  const [, ctx] = sheetOf(w, h);
  draw(ctx);
  const data = ctx.getImageData(0, 0, w, h).data;
  return Float32Array.from({ length: w * h }, (_, i) => (data[i * 4 + 3] as number) / 255);
}

/** A flake of bark, split along its grain at both ends. */
function barkFlake(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const shape = maskOf(w, h, (ctx) => {
    // Long splinters side by side, none as long as the next.
    for (let index = 0; index < 9; index++) {
      const y = h * (0.34 + (index / 8) * 0.31);
      const near = index === 0 || index === 8 ? 0.6 : 1;
      const from = w * (0.42 - index * 0.012 - (0.08 + random() * 0.2) * near);
      const to = w * (0.66 - index * 0.012 + (0.04 + random() * 0.2) * near);
      ctx.beginPath();
      ctx.moveTo(from, y + (random() - 0.5) * 4);
      ctx.lineTo(from + 9, y - 5);
      ctx.lineTo(to - 12, y - 5 + (random() - 0.5) * 3);
      ctx.lineTo(to, y + (random() - 0.5) * 5);
      ctx.lineTo(to - 8, y + 5);
      ctx.lineTo(from + 12, y + 5);
      ctx.fill();
    }
  });
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((shape[i] as number) < 0.5) continue;
      const v = (y / h - 0.5) / 0.2;
      const grain = noise(x / 60, y / 6.5, 349);
      const deep = Math.pow(1 - Math.abs(grain), 4);
      const rough = layered(x / 26, y / 9, 351, 3);
      relief.z[i] = 9 - v * v * 5 + rough * 2 - deep * 1.8;
      out.r = BARK[0] / 255;
      out.g = BARK[1] / 255;
      out.b = BARK[2] / 255;
      blend(out, BARK_GREY, ease(-0.2, 0.5, rough) * 0.6);
      blend(out, BARK_DARK, deep * 0.45);
      setColour(relief, i, out);
      relief.cover[i] = 1;
    }
  }
}

/** The long shell of a mud snail, its tip to the left, wound in ribbed whorls, silt in the seams. */
function snailShell(relief: Relief): void {
  const { w, h } = relief;
  const mid = h / 2;
  const foot: Skin = (_along, round, _radius, _height, out) => {
    out.r = 0.55 - Math.abs(round) * 0.1;
    out.g = 0.52 - Math.abs(round) * 0.1;
    out.b = 0.46 - Math.abs(round) * 0.1;
    return 0;
  };
  addTube(
    relief,
    [
      { x: 112, y: mid + 3, z: -7, r: 15 },
      { x: 134, y: mid + 3, z: -7, r: 13 },
    ],
    foot,
  );
  const points: TubePoint[] = [];
  for (let index = 0; index <= 60; index++) {
    const t = index / 60;
    const half = shellHalf(t);
    // Each whorl bulges a little past the seam before it.
    const whorl = (Math.pow(t, 0.8) * 9) % 1;
    points.push({
      x: 12 + t * 118,
      y: mid - 2 * Math.sin(t * Math.PI),
      z: half * 0.7,
      r: half * (0.9 + 0.12 * Math.sin(whorl * Math.PI)),
    });
  }
  addTube(relief, points, (along, round, radius, _height, out) => {
    const t = along / 118;
    // The seams lean, as a thread winds.
    const turn = Math.pow(clamp(t), 0.8) * 9 + round * 0.34;
    const whorl = turn - Math.floor(turn);
    const seam = 1 - ease(0, 0.16, Math.min(whorl, 1 - whorl));
    const rib = Math.sin(round * 9 + turn * 2.4);
    const stain = layered(along / 20, round * 2, 547, 3);
    out.r = 104 / 255;
    out.g = 90 / 255;
    out.b = 75 / 255;
    blend(out, [158, 142, 118], ease(-0.2, 0.5, stain) * 0.5 + ease(0.3, 1, rib) * 0.25);
    blend(out, [62, 50, 40], ease(0, 0.5, -stain) * 0.5);
    blend(out, [42, 34, 28], seam * 0.75);
    blend(out, OLIVE, ease(0.15, 0.6, layered(along / 34, round * 1.4, 551, 2)) * 0.45);
    return radius * (rib * 0.045 - seam * 0.12 + stain * 0.05);
  });
  // A brush goes round the whorls, not along the cone.
  for (let i = 0; i < relief.fx.length; i++) {
    const fx = relief.fx[i] as number;
    relief.fx[i] = -(relief.fy[i] as number) + 0.3;
    relief.fy[i] = fx;
    const long = Math.hypot(relief.fx[i] as number, relief.fy[i] as number);
    relief.fx[i] = (relief.fx[i] as number) / long;
    relief.fy[i] = (relief.fy[i] as number) / long;
  }
}

/** How half as wide the shell is at a share of its length, as in the picture the game draws. */
const shellHalf = (t: number): number =>
  3 + 25 * Math.pow(t, 0.85) * (t < 0.88 ? 1 : 1 - Math.pow((t - 0.88) / 0.12, 2) * 0.55);

/** The seams between the whorls, drawn over the strokes: a dark line, and the pale edge beside it. */
function whorls(ctx: CanvasRenderingContext2D, random: () => number): void {
  const mid = 45;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.lineCap = 'round';
  for (let index = 0; index < 10; index++) {
    const t = Math.pow((index + 0.7) / 10.4, 0.92);
    const x = 12 + t * 118;
    const reach = shellHalf(t) + 1;
    const wide = 0.9 + t * 1.6;
    for (const [shift, tone, alpha, width] of [
      [0, [30, 24, 20], 0.7, wide * 1.25],
      [wide * 1.5, [196, 180, 150], 0.4, wide * 0.8],
    ] as const) {
      ctx.strokeStyle = rgba(tone, alpha * (0.85 + random() * 0.15));
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - 4 + shift, mid - reach);
      ctx.quadraticCurveTo(x + 7 + shift, mid - reach * 0.1, x - 1 + shift, mid + reach);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** A square picture painted at its own size and kept smaller. */
function shrunk(painter: Painter, size: number): Painter {
  return {
    width: size,
    height: size,
    paint(ctx) {
      const [canvas, sheet] = sheetOf(painter.width, painter.height);
      painter.paint(sheet, painter.width, painter.height);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(canvas, 0, 0, size, size);
    },
  };
}

/** Every painted picture, by the name the game asks for. */
export const PAINTED: Readonly<Record<string, Painter>> = {
  'mangrove.mud': bed(101, 1024, mudBed, BED_LIGHT, BED_PASSES, (ctx, random) => {
    crumbs(ctx, random, 1024, 420, [PEAT, BARK_DARK, [112, 82, 48], [94, 70, 44]], [1.2, 8]);
    crumbs(ctx, random, 1024, 150, [[158, 144, 118]], [0.8, 2.6]);
  }),
  'mangrove.sandmud': bed(131, 1024, sandBed, BED_LIGHT, BED_PASSES, (ctx, random) => {
    crumbs(ctx, random, 1024, 260, [PEAT, BARK_DARK, [120, 92, 58]], [1, 5]);
    crumbs(
      ctx,
      random,
      1024,
      420,
      [
        [196, 184, 158],
        [176, 160, 130],
      ],
      [0.8, 3],
    );
  }),
  // One for each way a limb can come down, as in the pictures the game draws.
  // Painted larger than they are kept, for the fine roots.
  'mangrove.root.a': shrunk(root(163, [-0.7], 7), 512),
  'mangrove.root.b': shrunk(root(173, [2.7], 8), 512),
  'mangrove.root.c': shrunk(root(181, [-2.3, 0.5], 6), 512),
  'mangrove.root.d': shrunk(root(167, [1.4], 7), 512),
  'mangrove.root.e': shrunk(root(179, [-1.75], 8), 512),
  'mangrove.root.f': shrunk(root(193, [0.25], 7), 512),
  'mangrove.tangle.a': tangle(191, 7, 11),
  'mangrove.tangle.b': tangle(197, 7, 10),
  'mangrove.litter.a': small(160, 160, 331, leafScrap),
  'mangrove.litter.b': small(160, 160, 337, twig),
  'mangrove.litter.c': small(160, 160, 347, barkFlake),
  'food.algaeFilm': algaeFilm,
  'snail.shell': small(160, 90, 541, snailShell, 0, whorls),
};
