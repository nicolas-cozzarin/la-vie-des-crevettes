import type { Painter, Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import {
  addTubeAt,
  algae,
  bark,
  BARK_DARK,
  blend,
  crumbsIn,
  dim,
  fineRoots,
  gnarl,
  layDown,
  LIGHT,
  lineOf,
  MUD,
  OLIVE,
  PEAT,
  ROOT_PASSES,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  SILT,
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
  type TubePoint,
} from './relief';

/**
 * The edges of the mangrove, painted (doc 14, "Painted files"): the mass of
 * roots that closes it, the bank where the crabs live, the clumps at the mouth
 * of the creek and the hollow. Each keeps the solid part of the picture the
 * game draws.
 */
const WIDTH = 1024;

/** Peat under the trees: dark, lumpy, higher away from the open mud. */
function peat(
  relief: Relief,
  high: (x: number, y: number) => number,
  seed: number,
  period: number,
): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => (period > 0 ? period / cell : 0);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const level = high(x, y);
      if (level <= 0) continue;
      const i = y * w + x;
      const lumps = layered(x / 32, y / 32, seed + 1, 3, per(32), 0);
      const broad = layered(x / 128, y / 128, seed + 2, 2, per(128), 0);
      relief.z[i] = level * (1 + broad * 0.3) + lumps * 6 * Math.min(1, level / 10);
      out.r = PEAT[0] / 255;
      out.g = PEAT[1] / 255;
      out.b = PEAT[2] / 255;
      blend(out, MUD, ease(-0.3, 0.5, lumps + broad * 0.5) * 0.7);
      blend(out, SILT, ease(0.15, 0.6, lumps) * 0.35);
      blend(out, OLIVE, ease(0.1, 0.55, broad - lumps * 0.3) * 0.3);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = lumps * 2;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
}

/** Where the mass of roots ends and the open mud begins, in pixels from the outside. */
const wallEdge = (x: number, side: number): number =>
  230 + layered((x - side) / 128, 0.5, 151, 2, WIDTH / 128, 0) * 34;

/**
 * The edge of the mangrove: prop roots standing close, one behind another,
 * lost in the shade of the trees. The mass is at the top of the picture and
 * the open mud is below.
 */
const wall: Painter = strip(WIDTH, 420, (sheet, w, again) => {
  const h = 420;
  const random = seededRandom(151);
  const relief = makeRelief(w, h);
  const side = (w - WIDTH) / 2;
  const edge = (x: number): number => wallEdge(x, side);
  peat(relief, (x, y) => 24 * (1 - ease(edge(x) - 70, edge(x) + 62, y)), 151, WIDTH);
  const ground = relief.z.slice();

  // Behind: roots that cross every way, half seen.
  for (let index = 0; index < 34; index++) {
    const x = random() * WIDTH;
    const y = -20 + random() * 190;
    const angle = (random() - 0.5) * 2.4 + (random() < 0.5 ? 0 : Math.PI);
    const long = 150 + random() * 230;
    const r = 8 + random() * 11;
    const high = 24 + random() * 46;
    const dx = Math.cos(angle) * long;
    const dy = Math.sin(angle) * long * 0.7;
    const bow = (random() - 0.5) * 0.5;
    const line = gnarl(
      lineOf(
        [
          { x: x - dx / 2, y: y - dy / 2, z: high * 0.4, r: r * 0.8 },
          { x: x - dx * 0.2 - dy * bow, y: y - dy * 0.2 + dx * bow * 0.6, z: high, r },
          { x: x + dx * 0.2 - dy * bow, y: y + dy * 0.2 + dx * bow * 0.6, z: high, r },
          { x: x + dx / 2, y: y + dy / 2, z: high * 0.4, r: r * 0.7 },
        ],
        40,
      ),
      700 + index * 11,
      12,
      8,
    );
    const skin = bark(700 + index * 11, (random() - 0.5) * 0.4);
    again((shift) => addTubeAt(relief, line, shift, skin));
  }

  // In front: the ones that come down out of the shade and go into the mud.
  const stand = (x: number, r: number, deep: number, index: number): void => {
    const lean = (random() - 0.5) * 240;
    const foot = edge(x + side) + deep;
    const high = 105 + random() * 60;
    const line = gnarl(
      lineOf(
        [
          { x: x + lean, y: -70, z: high * 1.15, r: r * 1.12 },
          { x: x + lean * 0.62, y: foot * 0.28, z: high, r: r * 1.05 },
          { x: x + lean * 0.24, y: foot * 0.62, z: high * 0.6, r: r * 0.94 },
          { x: x + lean * 0.05, y: foot * 0.88, z: high * 0.2, r: r * 0.78 },
          { x, y: foot, z: -r * 0.1, r: r * 0.6 },
          { x: x - lean * 0.06, y: foot + r * 1.3, z: -r * 0.6, r: r * 0.4 },
        ],
        60,
      ),
      900 + index * 17,
      9 + r * 0.5,
      9,
    );
    const at = line[49] as TubePoint;
    const tip = line[56] as TubePoint;
    const heading = Math.atan2(tip.y - at.y, tip.x - at.x);
    const from = Math.floor(random() * 100000);
    const skin = bark(900 + index * 17, (random() - 0.5) * 0.4);
    again((shift) => {
      fineRoots(
        relief,
        seededRandom(from),
        { ...at, x: at.x + shift },
        heading,
        4,
        2.7,
        r * 3.6,
        r * 0.22,
        from % 9973,
      );
      addTubeAt(relief, line, shift, skin);
    });
  };
  let index = 0;
  for (let x = 14; x < WIDTH - 20; x += 40 + random() * 46) {
    const slim = random() < 0.4;
    stand(x, slim ? 7 + random() * 5 : 14 + random() * 11, -14 + random() * 44, index++);
  }

  const lit = lightUp(relief, { ...LIGHT, reach: 90 });
  dim(lit, w, (x, y) => {
    const uneven = noise(x / 128, y / 128, 163, WIDTH / 128, 0) * 34;
    return 0.2 + 0.8 * ease(-20, 235, y + uneven);
  });
  shadeOnBed(sheet, relief, lit, 0.6, 151, (_x, y) => 1 - ease(300, 400, y));
  const from = Math.floor(random() * 100000);
  algae(
    sheet,
    seededRandom(from),
    { w, h },
    (x, y) => {
      const past = y - edge(x);
      const patchy = layered(x / 64, y / 64, 167, 3, WIDTH / 64, 0);
      return clamp(1.1 - past / 62 + patchy * 1.6 - 0.45) * (1 - ease(64, 116, past));
    },
    151,
    1.5,
    0.8,
  );
  layDown(sheet, random, relief, lit, ROOT_PASSES, 151, (x, y) => {
    const i = y * w + x;
    const past = y - edge(x) + layered(x / 32, y / 32, 169, 2, WIDTH / 32, 0) * 26;
    // The mud thins into the bed; a root standing on it does not.
    return relief.z[i] === ground[i] ? 1 - ease(2, 44, past) : 1;
  });
});

const BANK_PASSES: readonly Pass[] = [
  { size: 13, length: 2.6, gap: 0.6, alpha: 0.45, stray: 0.09 },
  { size: 6, length: 2.6, gap: 0.7, alpha: 0.42, stray: 0.1 },
  { size: 2.8, length: 2.6, gap: 0.9, alpha: 0.5, stray: 0.11, where: 12 },
  { size: 1.4, length: 2.6, gap: 1.3, alpha: 0.6, stray: 0.1, where: 18 },
];

/** How far a point is from the nearest crack in drying mud: 0 on the crack. */
function toCrack(x: number, y: number, seed: number, period: number): number {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  let first = 9;
  let second = 9;
  for (let gy = cy - 1; gy <= cy + 1; gy++) {
    for (let gx = cx - 1; gx <= cx + 1; gx++) {
      const column = ((gx % period) + period) % period;
      const local = seededRandom(seed + column * 131 + (gy + 50) * 7919);
      const far = Math.hypot(gx + 0.02 + local() * 0.96 - x, gy + 0.02 + local() * 0.96 - y);
      if (far < first) {
        second = first;
        first = far;
      } else if (far < second) second = far;
    }
  }
  return second - first;
}

/** The waterline along the foot of the bank. */
const bankEdge = (x: number, side: number): number =>
  254 + layered((x - side) / 256, 0.5, 157, 3, WIDTH / 256, 0) * 26;

const DRY: Rgb = [134, 118, 93];
const DAMP: Rgb = [92, 75, 56];

/**
 * The bank at the top of the mangrove, out of the water: mud that has dried
 * pale and cracked, darker where the water wets it. The waterline runs along
 * its foot.
 */
const bank: Painter = strip(WIDTH, 420, (sheet, w) => {
  const h = 420;
  const random = seededRandom(157);
  const side = (w - WIDTH) / 2;
  const edge = (x: number): number => bankEdge(x, side);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => WIDTH / cell;
  // The cracks do not run straight.
  const crack = (x: number, y: number): number =>
    toCrack(
      (x - side + layered(x / 32, y / 32, 171, 2, per(32), 0) * 14) / 64,
      (y + layered(x / 32, y / 32, 173, 2, per(32), 0) * 14) / 50,
      175,
      16,
    );
  /** How dry the mud is: 0 at the water, 1 where the sun has cracked it. */
  const dryAt = (x: number, y: number): number =>
    ease(46, 175, edge(x) - y + layered(x / 128, y / 128, 177, 3, per(128), 0) * 120);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const past = y - edge(x);
      if (past > 60) continue;
      const i = y * w + x;
      const broad = layered(x / 128, y / 128, 177, 3, per(128), 0);
      const lumps = layered(x / 32, y / 32, 179, 3, per(32), 0);
      const fine = layered(x / 16, y / 16, 181, 2, per(16), 0);
      const dry = dryAt(x, y);
      relief.z[i] = 26 * (1 - ease(-70, 30, past)) + 12 + broad * 12 + lumps * 5 + fine * 1.4;
      out.r = DAMP[0] / 255;
      out.g = DAMP[1] / 255;
      out.b = DAMP[2] / 255;
      blend(out, DRY, dry * 0.75 + broad * 0.3);
      blend(out, [176, 158, 126], dry * ease(0, 0.5, lumps + fine * 0.4) * 0.5);
      blend(out, MUD, ease(0.05, 0.6, -broad - lumps * 0.5) * 0.4);
      blend(out, OLIVE, ease(0.12, 0.55, layered(x / 64, y / 64, 183, 3, per(64), 0)) * 0.35);

      // Wet at the water's edge.
      blend(out, [66, 51, 36], ease(-52, -8, past) * 0.6);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = layered(x / 64, y / 64, 185, 2, per(64), 0) * 1.6;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  const lit = lightUp(relief, { ...LIGHT, steep: 0.8, reach: 40, relief: 0.95 });
  // Shallow water at the foot: the mud shows brighter through it.
  const image = sheet.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const past = y - edge(x);
      const o = (y * w + x) * 4;
      const uneven = 1 + layered(x / 64, y / 64, 187, 3, per(64), 0) * 0.9;
      image.data[o] = 158;
      image.data[o + 1] = 134;
      image.data[o + 2] = 98;
      image.data[o + 3] = 255 * clamp(0.34 * (1 - ease(-10, 120, past)) * uneven);
    }
  }
  sheet.putImageData(image, 0, 0);
  layDown(
    sheet,
    random,
    relief,
    lit,
    BANK_PASSES,
    157,
    (x, y) => {
      const past = y - edge(x) + layered(x / 16, y / 16, 189, 2, per(16), 0) * 5;
      return 1 - ease(-3, 12, past) * 0.55 - ease(8, 46, past) * 0.45;
    },
    false,
  );
  // Fine cracks where it has dried, open in some places and closed in others.
  const over = sheet.getImageData(0, 0, w, h);
  for (let y = 0; y < 240; y++) {
    for (let x = 0; x < w; x++) {
      const some = ease(-0.05, 0.3, layered(x / 64, y / 64, 197, 2, per(64), 0) + 0.06);
      const strong = ease(0.35, 0.95, dryAt(x, y)) * some;
      if (strong <= 0.02) continue;
      const wide = 0.022 + 0.03 * some;
      const split = 1 - ease(wide * 0.4, wide * 1.5, crack(x, y));
      // The lip on the side away from the light catches it.
      const lip = 1 - ease(wide * 0.4, wide * 1.8, crack(x - 1.6, y - 2.1));
      const o = (y * w + x) * 4;
      const scale = 1 - split * 0.58 * strong + lip * (1 - split) * 0.16 * strong;
      for (let c = 0; c < 3; c++) over.data[o + c] = (over.data[o + c] as number) * scale;
    }
  }
  sheet.putImageData(over, 0, 0);
  crumbsIn(sheet, random, { x: 0, y: 0, w, h: 236 }, 210, [PEAT, BARK_DARK, [120, 92, 60]], [1, 5]);
  crumbsIn(sheet, random, { x: 0, y: 0, w, h: 236 }, 120, [[186, 170, 140]], [0.8, 2.4]);

  // The waterline: broken glints where the water meets the mud, and a fainter one behind.
  sheet.lineCap = 'round';
  for (const [off, alpha, wide, gap] of [
    [0, 0.62, 1.7, 0.42],
    [9, 0.26, 1.2, 0.6],
    [20, 0.14, 1, 0.66],
  ] as const) {
    for (let x = 0; x < w; x += 3) {
      const run = noise(x / 32, off, 191, per(32), 0) + noise(x / 8, off, 193, per(8), 0) * 0.35;
      const strong = ease(gap - 0.55, gap, run + 0.12);
      if (strong <= 0) continue;
      const y = (at: number): number =>
        edge(at) + off + noise(at / 32, off, 195, per(32), 0) * 5 + 2;
      sheet.strokeStyle = `rgba(226,216,186,${alpha * strong})`;
      sheet.lineWidth = wide * (0.6 + strong * 0.7);
      sheet.beginPath();
      sheet.moveTo(x, y(x));
      sheet.lineTo(x + 3.4, y(x + 3.4));
      sheet.stroke();
    }
  }
});

/**
 * One tree's roots at the mouth of the creek: they arch out from the dark
 * under the trunk and come down in a ring, close together. Solid all through.
 */
const clump: Painter = {
  width: 640,
  height: 640,
  paint(ctx, size) {
    const random = seededRandom(239);
    const centre = size / 2;
    const solid = centre * 0.62;
    const relief = makeRelief(size, size);
    const far = (x: number, y: number): number => Math.hypot(x - centre, y - centre) / solid;
    const ragged = (x: number, y: number): number => layered(x / 60, y / 60, 241, 3) * 0.16;
    peat(relief, (x, y) => 26 * (1 - ease(0.5, 1.2, far(x, y) + ragged(x, y))), 239, 0);
    const ground = relief.z.slice();
    const on = (angle: number, share: number, z: number, r: number): TubePoint => ({
      x: centre + Math.cos(angle) * solid * share,
      y: centre + Math.sin(angle) * solid * share,
      z,
      r,
    });
    // Roots thrown across, one over another, at every height.
    for (let index = 0; index < 24; index++) {
      const a = random() * TAU;
      const b = a + (random() < 0.5 ? -1 : 1) * (0.8 + random() * 1.7);
      const r = 5 + random() * 9;
      const high = 26 + index * 3.2 + random() * 24;
      const near = index % 3 === 0 ? 0.08 + random() * 0.3 : 0.45 + random() * 0.4;
      const line = gnarl(
        lineOf(
          [
            on(a, 1.08 + random() * 0.1, -r * 0.6, r * 0.5),
            on(a + (b - a) * 0.12, 0.92, high * 0.4, r * 0.8),
            on(a + (b - a) * 0.36, near + 0.08, high * 0.9, r),
            on(a + (b - a) * 0.66, near, high, r),
            on(a + (b - a) * 0.9, 0.9, high * 0.36, r * 0.8),
            on(b, 1.08 + random() * 0.1, -r * 0.6, r * 0.45),
          ],
          50,
        ),
        1200 + index * 13,
        16,
        8,
      );
      addTube(relief, line, bark(1200 + index * 13, (random() - 0.5) * 0.4));
    }
    // The ones that carry the tree. They leave its trunk on every side, not from one point.
    const count = 13;
    for (let index = 0; index < count; index++) {
      const angle = (index / count) * TAU + (random() - 0.5) * 0.42;
      const slim = index % 3 === 1;
      const r = slim ? 7 + random() * 4 : 12 + random() * 9;
      const reach = 0.94 + random() * 0.24;
      const high = 105 + random() * 50;
      const skew = (random() < 0.5 ? -1 : 1) * (0.5 + random() * 0.9);
      const line = gnarl(
        lineOf(
          [
            on(angle - skew * 1.5, 0.34, high * 1.12, r * 1.2),
            on(angle - skew * 0.7, 0.46, high, r * 1.1),
            on(angle - skew * 0.24, 0.68, high * 0.68, r * 0.95),
            on(angle, 0.88 * reach, high * 0.24, r * 0.74),
            on(angle + skew * 0.05, 1.04 * reach, -r * 0.1, r * 0.5),
            on(angle + skew * 0.1, 1.18 * reach, -r * 0.7, r * 0.3),
          ],
          56,
        ),
        1400 + index * 19,
        14,
        9,
      );
      const at = line[41] as TubePoint;
      const tip = line[48] as TubePoint;
      fineRoots(
        relief,
        random,
        at,
        Math.atan2(tip.y - at.y, tip.x - at.x),
        4,
        2.2,
        r * 4.2,
        r * 0.24,
        1600 + index * 23,
      );
      addTube(relief, line, bark(1400 + index * 19, (random() - 0.5) * 0.4));
    }
    const lit = lightUp(relief, { ...LIGHT, reach: 90 });
    // Dark under the trunk, which is out of the water and out of the picture.
    dim(lit, size, (x, y) => 0.24 + 0.76 * ease(0.1, 0.95, far(x, y) + ragged(x, y) * 1.3));
    shadeOnBed(ctx, relief, lit, 0.6, 239);
    algae(
      ctx,
      random,
      size,
      (x, y) => {
        const patchy = layered(x / 74, y / 74, 243, 3);
        const out = far(x, y);
        return clamp((1.5 - out) * 1.8 + patchy * 1.5 - 0.35) * (1 - ease(1.28, 1.52, out));
      },
      239,
      1.6,
      0.8,
    );
    layDown(ctx, random, relief, lit, ROOT_PASSES, 239, (x, y) => {
      const i = y * size + x;
      return relief.z[i] === ground[i] ? 1 - ease(0.9, 1.14, far(x, y) + ragged(x, y)) : 1;
    });
  },
};

/**
 * The hollow where the molt happens: old roots laid round a dark place, with
 * more of them thrown over it. The way in is on the right.
 */
const hollow: Painter = {
  width: 1100,
  height: 1100,
  paint(ctx, size) {
    const random = seededRandom(211);
    const centre = size / 2;
    const reach = centre * 0.9;
    const ring = reach * 0.8;
    /** Half of the way in, in radians. */
    const gap = 0.42;
    const relief = makeRelief(size, size);
    const on = (angle: number, share: number, z: number, r: number): TubePoint => ({
      x: centre + Math.cos(angle) * ring * share,
      y: centre + Math.sin(angle) * ring * share,
      z,
      r,
    });
    /** Whether a line stays in the picture and out of the way in. */
    const clear = (line: readonly TubePoint[]): boolean =>
      line.every((point) => {
        const angle = Math.atan2(point.y - centre, point.x - centre);
        const far = Math.hypot(point.x - centre, point.y - centre);
        return far < centre * 0.95 - point.r && !(Math.abs(angle) < gap * 1.1 && far > ring * 0.62);
      });

    // Old roots laid round it, end over end, no two at one distance. Some are double.
    const posts = 13;
    const span = TAU - gap * 2;
    for (let index = 0; index < posts; index++) {
      const middle = gap + (span * (index + 0.5)) / posts + (random() - 0.5) * 0.12;
      const half = (span / posts) * (0.75 + random() * 0.6);
      const from = Math.max(gap, middle - half);
      const to = Math.min(TAU - gap, middle + half);
      const r = 17 + random() * 19;
      const high = 30 + random() * 44;
      const out = 0.92 + random() * 0.2;
      const slant = (random() - 0.5) * 0.34;
      const line = gnarl(
        lineOf(
          [
            on(from, out - slant, -r * 0.5, r * 0.5),
            on(from + (to - from) * 0.2, out - slant * 0.6 + 0.03, high * 0.7, r * 0.92),
            on(from + (to - from) * 0.5, out + 0.05, high, r * 1.05),
            on(from + (to - from) * 0.8, out + slant * 0.6 + 0.03, high * 0.7, r * 0.9),
            on(to, out + slant, -r * 0.5, r * 0.5),
          ],
          64,
        ),
        1800 + index * 29,
        26,
        11,
      );
      for (const [near, tip] of [
        [6, 0],
        [57, 63],
      ] as const) {
        const at = line[near] as TubePoint;
        const end = line[tip] as TubePoint;
        const heading = Math.atan2(end.y - at.y, end.x - at.x);
        fineRoots(relief, random, at, heading, 3, 1.9, r * 4.4, r * 0.22, 2000 + index * 31 + near);
      }
      addTube(relief, line, bark(1800 + index * 29, (random() - 0.5) * 0.5));
    }

    // The roof: roots thrown over it from above to below, thin ones first.
    const across = (
      count: number,
      thick: readonly [number, number],
      high: readonly [number, number],
      seed: number,
      feet: number,
    ): void => {
      let laid = 0;
      for (let index = 0; index < count * 8 && laid < count; index++) {
        // Spread evenly, or they gather on one side.
        const a = gap * 1.25 + ((laid + random()) / count) * (TAU - gap * 2.5);
        const b = a + (random() < 0.5 ? -1 : 1) * Math.PI * (0.35 + random() * 0.6);
        const r = thick[0] + random() * (thick[1] - thick[0]);
        const top = high[0] + random() * (high[1] - high[0]);
        const p = on(a, 1.02 + random() * 0.14, -r * 0.6, r * 0.6);
        const q = on(b, 1.02 + random() * 0.14, -r * 0.6, r * 0.55);
        const bow = (random() < 0.5 ? -1 : 1) * (0.12 + random() * 0.4);
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const mid = (t: number, up: number, wide: number): TubePoint => ({
          x: p.x + dx * t - dy * bow * Math.sin(Math.PI * t),
          y: p.y + dy * t + dx * bow * Math.sin(Math.PI * t),
          z: top * up,
          r: r * wide,
        });
        const line = gnarl(
          lineOf(
            [
              p,
              mid(0.14, 0.55, 0.9),
              mid(0.36, 0.95, 1.05),
              mid(0.64, 1, 1.05),
              mid(0.86, 0.55, 0.86),
              q,
            ],
            90,
          ),
          seed + index * 37,
          22 + r * 1.5,
          7 + r * 0.6,
        );
        if (!clear(line)) continue;
        laid++;
        if (feet > 0) {
          for (const [near, tip] of [
            [7, 0],
            [82, 89],
          ] as const) {
            const at = line[near] as TubePoint;
            const end = line[tip] as TubePoint;
            const heading = Math.atan2(end.y - at.y, end.x - at.x);
            fineRoots(
              relief,
              random,
              at,
              heading,
              feet,
              2.4,
              r * 3.6,
              r * 0.22,
              seed + index * 41 + near,
            );
          }
        }
        addTube(relief, line, bark(seed + index * 37, (random() - 0.5) * 0.5));
      }
    };
    across(20, [5, 10], [46, 84], 2300, 0);
    across(13, [12, 25], [82, 160], 2700, 3);

    const lit = lightUp(relief, LIGHT);
    // Deeper in the trees than the other tangles, so a little less light on it.
    dim(lit, size, () => 0.88);
    shadeOnBed(ctx, relief, lit, 0.5, 211);
    // The dark inside: the light does not reach down here. It ends short of the way in.
    const [shade, dark] = sheetOf(size, size);
    const image = dark.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const far = Math.hypot(x - centre, y - centre) / ring;
        const uneven = layered(x / 110, y / 110, 213, 3) * 0.24;
        const o = (y * size + x) * 4;
        image.data[o] = 20;
        image.data[o + 1] = 16;
        image.data[o + 2] = 14;
        image.data[o + 3] = 255 * 0.84 * (1 - ease(0.45, 1.12, far + uneven));
      }
    }
    dark.putImageData(image, 0, 0);
    ctx.drawImage(shade, 0, 0);
    algae(
      ctx,
      random,
      size,
      (x, y) => {
        const far = Math.hypot(x - centre, y - centre) / ring;
        const angle = Math.abs(Math.atan2(y - centre, x - centre));
        const patchy = layered(x / 90, y / 90, 215, 3);
        const band = 1 - ease(0.05, 0.2, Math.abs(far - 1.08));
        return clamp(band * 0.8 + patchy * 1.3 - 0.45) * band * ease(gap * 0.9, gap * 1.5, angle);
      },
      211,
      1.7,
      0.8,
    );
    layDown(ctx, random, relief, lit, ROOT_PASSES, 211);
  },
};

export const MANGROVE_EDGES: Readonly<Record<string, Painter>> = {
  'mangrove.wall': wall,
  'mangrove.bank': bank,
  'mangrove.clump': clump,
  // Painted larger than the game shows it.
  'mangrove.hollow': shrunk(hollow, 960),
};
