import type { Painter, Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { creviceOf, stoneIn } from './channel';
import {
  addShell,
  barnaclesRound,
  CRUST,
  CRUST_DARK,
  CRUST_PALE,
  DAY,
  encrust,
  LAVA,
  LAVA_DARK,
  LAVA_GREY,
  LAVA_PALE,
  LAVA_WARM,
  SHELL,
  SHELL_DARK,
  SHELL_PALE,
} from './coast';
import { addShape, figure, setTo } from './figures';
import {
  algae,
  bed,
  BED_LIGHT,
  BED_PASSES,
  blend,
  crumbs,
  dim,
  dot,
  layDown,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  small,
  TAU,
  type AlgaeTones,
} from './kit';
import {
  addTube,
  cells,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Relief,
} from './relief';
import { addStone, ROCK_PASSES } from './rocks';

/**
 * The coast's tide pools, painted (doc 14, "Painted files"): bare lava, the
 * pools worn in it, and what holds fast there.
 */
const GREEN: AlgaeTones = {
  dark: [44, 62, 30],
  mid: [86, 108, 46],
  light: [150, 166, 84],
  brown: [96, 84, 46],
};

/** The pools' floor: coarse sand and broken shell, with gravel, some of it crusted pink. */
function shellSand(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const soft = layered(x / 256, y / 256, 2201, 3, per(256));
      const lumps = layered(x / 32, y / 32, 2203, 3, per(32));
      const grain = noise(x / 4, y / 4, 2205, per(4));
      relief.z[i] = 20 + soft * 8 + lumps * 3 + grain * 0.9;
      setTo(out, [180, 170, 146]);
      blend(out, SHELL_PALE, ease(0, 0.6, soft + lumps * 0.4) * 0.4);
      blend(out, SHELL_DARK, ease(0, 0.55, -soft - lumps * 0.5) * 0.5);
      const patch = layered(x / 256, y / 256, 2207, 2, per(256));
      blend(out, [134, 134, 112], ease(0.05, 0.5, patch) * 0.45);
      blend(out, CRUST, ease(0.05, 0.5, -patch) * 0.2);
      blend(out, SHELL_DARK, ease(0.25, 0.7, -grain) * 0.4);
      blend(out, SHELL_PALE, ease(0.3, 0.7, grain) * 0.45);
      setColour(relief, i, out);
      const turn = noise(x / 32, y / 32, 2209, per(32)) * 4;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  const tones: readonly Rgb[] = [LAVA_GREY, LAVA_WARM, LAVA_PALE, CRUST, SHELL, CRUST_PALE];
  const at = (x: number, y: number): number =>
    relief.z[(Math.floor(y) % h) * w + (Math.floor(x) % w)] as number;
  for (let index = 0; index < 1100; index++) {
    const cx = random() * w;
    const cy = random() * h;
    const gather = layered(cx / 128, cy / 128, 2211, 2, per(128));
    if (gather < -0.2 + random() * 0.4) continue;
    const reach = 1.8 + Math.pow(random(), 2.6) * 10;
    const tone = tones[Math.floor(random() * tones.length)] as Rgb;
    const shade = 0.8 + random() * 0.3;
    const stone: Rgb = [tone[0] * shade, tone[1] * shade, tone[2] * shade];
    stoneIn(relief, cx, cy, reach, 0.6 + random() * 0.4, random() * TAU, at(cx, cy), stone);
  }
  for (let index = 0; index < 330; index++) {
    const x = random() * w;
    const y = random() * h;
    addShell(
      relief,
      {
        x,
        y,
        r: 4 + Math.pow(random(), 1.7) * 11,
        turn: random() * TAU,
        inside: random() < 0.5,
        tone: random() < 0.2 ? CRUST_PALE : random() < 0.5 ? SHELL : SHELL_PALE,
        seed: 2300 + index,
        level: at(x, y),
        broken: 0.25 + random() * 0.7,
      },
      true,
    );
  }
}

const floor: Painter = bed(
  2201,
  1024,
  shellSand,
  { ...BED_LIGHT, light: [1.07, 1.06, 1.02], relief: 0.8 },
  // Dabs, no longer than they are wide: strokes read as fur.
  [
    { size: 13, length: 1.2, gap: 0.6, alpha: 0.42, stray: 0.1 },
    { size: 5, length: 1.1, gap: 0.75, alpha: 0.4, stray: 0.13 },
    { size: 2.4, length: 1.1, gap: 1, alpha: 0.55, stray: 0.14, where: 7 },
  ],
  (ctx, random) => {
    crumbs(ctx, random, 1024, 1500, [SHELL_PALE, SHELL, CRUST_PALE, [214, 206, 186]], [0.8, 3]);
    crumbs(ctx, random, 1024, 900, [SHELL_DARK, LAVA_DARK, CRUST_DARK, LAVA_WARM], [0.7, 2.4]);
  },
);

/**
 * The bare rock between the pools: old lava, lumpy, full of the small holes
 * its gas left, and cracked. The game wets it, shades it and dries it, so its
 * own light is low.
 */
const rock: Painter = bed(
  2203,
  1024,
  (relief, random) => {
    const { w, h } = relief;
    const out = { r: 0, g: 0, b: 0 };
    const per = (cell: number): number => w / cell;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const broad = layered(x / 256, y / 256, 2221, 3, per(256));
        const rough = layered(x / 64, y / 64, 2223, 4, per(64));
        const fine = layered(x / 16, y / 16, 2225, 2, per(16));
        // Lumps that lean on one another, as the lava set, and the dark between them.
        const lump = Math.abs(layered(x / 128, y / 128, 2227, 2, per(128)));
        const knob = Math.abs(noise(x / 32 + rough * 0.8, y / 32 + broad * 0.8, 2237, per(32)));
        // Knobbly in some places and worn smooth in others, so that it does not look all alike.
        const worn = ease(-0.15, 0.3, layered(x / 256, y / 256, 2241, 2, per(256)));
        const low = 1 - ease(0, 0.26, lump);
        const dip = (1 - ease(0, 0.34, knob)) * (1 - worn * 0.85);
        const grain = noise(x / 4, y / 4, 2239, per(4));
        const crack =
          (1 - ease(0, 0.022, Math.abs(noise(x / 256, y / 256, 2229, per(256)) + rough * 0.09))) *
          ease(-0.1, 0.25, noise(x / 128, y / 128, 2231, per(128)));
        relief.z[i] =
          30 +
          broad * 10 +
          rough * 9 +
          fine * 4 +
          grain * 1.1 +
          ease(0, 0.42, lump) * (14 - worn * 5) +
          ease(0, 0.5, knob) * 6 * (1 - worn * 0.85) -
          crack * 8;
        setTo(out, [122, 114, 103]);
        blend(out, LAVA_PALE, ease(-0.05, 0.5, rough * 0.6 + broad * 0.4 + knob * 0.3) * 0.5);
        blend(out, [98, 97, 94], ease(0, 0.6, -broad) * 0.5);
        const rust = layered(x / 128, y / 128, 2233, 2, per(128));
        blend(out, [130, 108, 86], ease(0.05, 0.5, rust) * 0.35);
        blend(
          out,
          LAVA_DARK,
          low * (0.34 - worn * 0.14) + dip * 0.2 + ease(0.05, 0.6, -rough - fine * 0.4) * 0.35,
        );
        blend(out, LAVA_PALE, ease(0.15, 0.6, grain) * 0.22);
        blend(out, LAVA_DARK, ease(0.15, 0.6, -grain) * 0.25 + crack * 0.72);
        setColour(relief, i, out);
        const turn = lump * 6 + knob * 3 + broad * 3;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    for (let index = 0; index < 1500; index++) {
      const cx = random() * w;
      const cy = random() * h;
      if (layered(cx / 128, cy / 128, 2235, 2, per(128)) < -0.25 + random() * 0.4) continue;
      const reach = 1.6 + Math.pow(random(), 2.4) * 7;
      dot(relief, cx, cy, reach, (far, i) => {
        relief.z[i] = (relief.z[i] as number) - (1 - far * far) * reach * 0.75;
        const dark = (1 - ease(0.35, 0.95, far)) * 0.6;
        for (const [field, to] of [
          [relief.r, LAVA_DARK[0]],
          [relief.g, LAVA_DARK[1]],
          [relief.b, LAVA_DARK[2]],
        ] as const) {
          field[i] = (field[i] as number) + (to / 255 - (field[i] as number)) * dark;
        }
      });
    }
  },
  {
    ...BED_LIGHT,
    steep: 1.3,
    light: [1.05, 1.03, 1],
    shade: [0.86, 0.9, 0.96],
    relief: 0.75,
    hollow: 0.75,
  },
  [
    { size: 14, length: 1.8, gap: 0.6, alpha: 0.42, stray: 0.07 },
    { size: 6, length: 1.6, gap: 0.7, alpha: 0.42, stray: 0.07 },
    { size: 2.8, length: 1.4, gap: 0.9, alpha: 0.5, stray: 0.08, where: 10 },
    { size: 1.5, length: 1.3, gap: 1.4, alpha: 0.6, stray: 0.08, where: 16 },
  ],
);

/** A boulder in a pool: pink crust low on its sides, green turf on its top, a few barnacles. */
export function poolBoulder(seed: number, squash: number, turn: number, tone: Rgb): Painter {
  const size = 600;
  return shrunk(
    {
      width: size,
      height: size,
      paint(ctx) {
        const random = seededRandom(seed);
        const relief = makeRelief(size, size);
        const centre = size / 2;
        const r = centre * 0.8;
        addStone(relief, {
          x: centre,
          y: centre,
          r,
          squash,
          turn,
          high: r * 0.42,
          lift: 0,
          tone,
          seed,
          skin: LAVA,
        });
        const low = (x: number, y: number): number =>
          Math.hypot(x - centre + 14, (y - centre + 16) / (0.5 + squash / 2)) / r;
        encrust(relief, seed + 5, 1.1, (x, y) => ease(0.4, 1, low(x, y)) * 0.5 - 0.36, 0.72);
        for (let index = 0; index < 3; index++) {
          const angle = -2.9 + index * 0.75 + random() * 0.5;
          barnaclesRound(
            relief,
            random,
            {
              x: centre + Math.cos(angle) * r * 0.7,
              y: centre + Math.sin(angle) * r * 0.7 * squash,
              rx: 30,
              ry: 20,
            },
            5 + Math.floor(random() * 7),
            [4, 10],
          );
        }
        const lit = lightUp(relief, DAY);
        shadeOnBed(ctx, relief, lit, 0.62, seed);
        layDown(ctx, random, relief, lit, ROCK_PASSES, seed, undefined, false);
        algae(
          ctx,
          random,
          size,
          (x, y) => {
            const patchy = layered(x / 60, y / 60, seed + 77, 3);
            const on = (relief.cover[Math.floor(y) * size + Math.floor(x)] as number) > 0 ? 1 : 0;
            return on * clamp(0.62 - low(x, y) * 0.95 + patchy * 1.5);
          },
          seed,
          1.5,
          0.85,
          GREEN,
        );
      },
    },
    448,
  );
}

const crevice: Painter = creviceOf({
  seed: 2269,
  tones: [LAVA_WARM, LAVA_GREY],
  skin: LAVA,
  light: DAY,
  // Pink along both lips, where little light comes.
  dress: (relief) =>
    encrust(
      relief,
      2271,
      1,
      (_x, y) => 0.12 - ease(0.2, 0.55, Math.abs(y - 150) / 150) * 0.6,
      0.75,
    ),
});

const URCHIN: Rgb = [112, 66, 128];
const URCHIN_PALE: Rgb = [178, 140, 190];
const URCHIN_DARK: Rgb = [44, 26, 56];

/** One spine of an urchin: tapered, with fine grooves along it, paler at its tip. */
export const spineSkin =
  (long: number, tone: Rgb, pale: Rgb, dark: Rgb, seed: number) =>
  (
    along: number,
    round: number,
    radius: number,
    _height: number,
    out: { r: number; g: number; b: number },
  ): number => {
    const groove = Math.sin(round * 7 + seed);
    setTo(out, tone);
    blend(out, dark, (1 - ease(0.05, 0.5, along / long)) * 0.7 + ease(0.2, 1, -groove) * 0.25);
    blend(out, pale, ease(0.5, 1, along / long) * 0.45 + ease(0.3, 1, groove) * 0.16);
    return radius * groove * 0.05;
  };

/** An urchin sunk in the round hole it has worn in the rock: short thick violet spines all round. */
const urchin: Painter = shrunk(
  figure({
    width: 440,
    height: 440,
    seed: 2207,
    steep: 1.4,
    brush: 0.9,
    stroke: 0.5,
    crisp: 0.5,
    rim: 0.2,
    wander: 0.6,
    build(relief, random) {
      const centre = 220;
      const out = { r: 0, g: 0, b: 0 };
      // The hole: worn pale at its lip, dark and pink inside.
      for (let y = 0; y < 440; y++) {
        for (let x = 0; x < 440; x++) {
          const angle = Math.atan2(y - centre, x - centre);
          const uneven = noise(Math.cos(angle) * 2.2, Math.sin(angle) * 2.2, 2215) * 0.07;
          const far = Math.hypot(x - centre, y - centre) / 180 + uneven;
          if (far > 1.12) continue;
          const i = y * 440 + x;
          const grain = layered(x / 12, y / 12, 2217, 3);
          setTo(out, LAVA_WARM);
          blend(out, LAVA_PALE, ease(-0.1, 0.5, grain) * 0.6);
          blend(out, CRUST, ease(-0.05, 0.3, layered(x / 40, y / 40, 2219, 2)) * 0.6);
          blend(out, LAVA_DARK, (1 - ease(0.78, 1, far)) * 0.8);
          relief.z[i] = 4 + ease(0.8, 1.02, far) * 20 - ease(1.02, 1.12, far) * 16 + grain * 2;
          setColour(relief, i, out);
          relief.cover[i] = 1;
          relief.fx[i] = -Math.sin(angle);
          relief.fy[i] = Math.cos(angle);
        }
      }
      let own = 0;
      for (const [count, reach, thick, rise] of [
        [46, 160, 6.6, 10],
        [40, 134, 6.8, 26],
        [32, 100, 6.8, 44],
        [20, 62, 6.4, 58],
      ] as const) {
        for (let index = 0; index < count; index++) {
          const angle = ((index + random() * 0.5) / count) * TAU + rise;
          const long = reach * (0.84 + random() * 0.24);
          const lean = angle + (random() - 0.5) * 0.16;
          const line = Array.from({ length: 7 }, (_, step) => {
            const t = step / 6;
            const far = 26 + (long - 26) * t;
            return {
              x: centre + Math.cos(angle) * 26 + Math.cos(lean) * (far - 26),
              y: centre + Math.sin(angle) * 26 + Math.sin(lean) * (far - 26),
              z: rise + t * rise * 0.6,
              r: thick * (1 - 0.62 * t * t),
            };
          });
          own++;
          const tone = [URCHIN, [96, 58, 118], [130, 78, 134]][own % 3] as Rgb;
          addTube(relief, line, spineSkin(long - 26, tone, URCHIN_PALE, URCHIN_DARK, own));
        }
      }
      // Its top, small spines on end.
      for (let index = 0; index < 34; index++) {
        const angle = random() * TAU;
        const far = Math.sqrt(random()) * 30;
        const x = centre + Math.cos(angle) * far;
        const y = centre + Math.sin(angle) * far;
        addTube(
          relief,
          [
            { x, y, z: 70, r: 5.4 },
            { x: x + Math.cos(angle) * 14, y: y + Math.sin(angle) * 14, z: 92 - far * 0.4, r: 2.6 },
          ],
          spineSkin(15, URCHIN, URCHIN_PALE, URCHIN_DARK, index),
        );
      }
    },
    keep: (x, y) => {
      const far = Math.hypot(x - 220, y - 220) / 180;
      return 1 - ease(0.96, 1.1, far + noise(x / 18, y / 18, 2223) * 0.06);
    },
  }),
  264,
);

const PLATE: Rgb = [110, 108, 80];
const PLATE_PALE: Rgb = [184, 178, 140];
const PLATE_DARK: Rgb = [50, 48, 34];

/** A chiton: an oval animal flat on the rock, eight plates down its back in a leathery band. Its head is at the left. */
const chiton: Painter = shrunk(
  figure({
    width: 480,
    height: 340,
    seed: 2213,
    steep: 1.5,
    brush: 0.9,
    stroke: 0.6,
    crisp: 0.6,
    rim: 0.3,
    shade: 0.5,
    build(relief) {
      const [cx, cy] = [240, 170];
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          for (let step = 0; step <= 90; step++) {
            const turn = (step / 90) * TAU;
            const wave = 1 + noise(Math.cos(turn) * 3, Math.sin(turn) * 3, 2241) * 0.05;
            ctx.lineTo(cx + Math.cos(turn) * 200 * wave, cy + Math.sin(turn) * 120 * wave);
          }
          ctx.fill();
        },
        { base: 2, high: 34, round: 66 },
        (x, y, deep, out) => {
          const u = (x - cx) / 200;
          const v = (y - cy) / 120;
          const angle = Math.atan2(v, u);
          const rough = noise(x / 5, y / 5, 2243);
          // The band: leathery, scaled, light and dark in turn all the way round.
          setTo(out, [92, 88, 62]);
          const stripe = Math.sin(angle * 17 + noise(x / 40, y / 40, 2245) * 2);
          blend(out, PLATE_PALE, ease(0.1, 0.7, stripe) * 0.55);
          blend(out, PLATE_DARK, ease(0.1, 0.8, -stripe) * 0.6 + ease(0.1, 0.6, rough) * 0.3);
          let lift = rough * 1.8;
          const half = 86 * Math.sqrt(Math.max(0, 1 - Math.pow((x - cx) / 164, 2)));
          const across = Math.abs(y - cy) / Math.max(1, half);
          if (across < 1) {
            // Each plate's rear edge is drawn to a point, and lies over the front of the next.
            const place = (x - (cx - 160) + (1 - across) * -16 + across * across * 26) / 41;
            const index = clamp(Math.floor(place), 0, 7);
            const part = clamp(place - index);
            const line = noise(part * 9 + index * 3, across * 2, 2247);
            setTo(out, PLATE);
            blend(out, PLATE_PALE, ease(-0.1, 0.6, line) * 0.4 + (1 - ease(0, 0.12, across)) * 0.4);
            blend(out, [84, 98, 72], ease(0, 0.6, layered(x / 30, y / 30, 2249, 2)) * 0.55);
            blend(out, PLATE_DARK, ease(0.86, 0.98, part) * 0.85 + ease(0.9, 1, across) * 0.7);
            const ray = Math.sin(across * 26);
            lift = 7 + part * 9 - ease(0.9, 1, part) * 6 - ease(0.88, 1, across) * 7 + ray * 0.4;
            lift += (1 - across) * 8;
          }
          blend(out, PLATE_DARK, (1 - ease(0, 0.12, deep)) * 0.4);
          return lift;
        },
        (x, y) => Math.atan2((y - cy) / 0.6, x - cx) + Math.PI / 2,
      );
    },
  }),
  240,
);

/** Barnacles crowded on the rock, big and small. */
const barnacles: Painter = shrunk(
  small(
    600,
    480,
    2221,
    (relief, random) => {
      barnaclesRound(relief, random, { x: 300, y: 240, rx: 236, ry: 176 }, 84, [9, 38], 1);
    },
    0.55,
  ),
  300,
);

/** The blowhole: a crack in the rock that opens on a dark shaft, its lips worn smooth. */
const blowhole: Painter = figure({
  width: 380,
  height: 320,
  seed: 2239,
  steep: 1.2,
  brush: 1.1,
  stroke: 0.4,
  crisp: 0.5,
  rim: 0,
  build(relief) {
    const [cx, cy] = [190, 160];
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < 320; y++) {
      for (let x = 0; x < 380; x++) {
        const i = y * 380 + x;
        const angle = Math.atan2((y - cy) / 58, (x - cx) / 90);
        const uneven = layered(Math.cos(angle) * 1.4, Math.sin(angle) * 1.4, 2251, 3) * 0.24;
        const far = Math.hypot((x - cx) / 90, (y - cy) / 56) + uneven;
        const grain = layered(x / 30, y / 30, 2253, 3);
        setTo(out, [150, 140, 122]);
        blend(out, [200, 190, 168], ease(1.05, 1.3, far) * (1 - ease(1.35, 1.9, far)) * 0.55);
        blend(out, [104, 96, 88], ease(0, 0.5, -grain) * 0.6);
        // The shaft, stepping down into the dark.
        const down = 1 - ease(0.45, 1.05, far + grain * 0.08);
        blend(out, [8, 12, 16], Math.pow(down, 0.55));
        // Two cracks run out of it, one at each end.
        const run =
          Math.abs(y - cy - 8 - noise(x / 34, 1.5, 2255) * 22) / (7 - 5 * ease(0.9, 2, far));
        const split = (1 - ease(0.4, 1, run)) * ease(0.8, 1, far);
        blend(out, [26, 26, 28], split * 0.9);
        relief.z[i] = 60 - down * 56 + grain * 5 - split * 10;
        setColour(relief, i, out);
        relief.cover[i] = 1;
        relief.fx[i] = -Math.sin(angle);
        relief.fy[i] = Math.cos(angle);
      }
    }
  },
  keep: (x, y) => {
    const far =
      Math.hypot((x - 190) / 184, (y - 160) / 152) + layered(x / 44, y / 44, 2257, 2) * 0.3;
    const split = Math.abs(y - 168 - noise(x / 34, 1.5, 2255) * 22) < 6 ? 0.18 : 0;
    return 1 - ease(0.6, 0.92, far - split);
  },
});

/** The den: a dark hole under a slab of rock, stones drawn up to it, and empty shells in a ring about its mouth. */
const den: Painter = {
  width: 620,
  height: 520,
  paint(ctx) {
    const [w, h] = [620, 520];
    const [cx, cy] = [w / 2, h / 2 - 26];
    const random = seededRandom(2243);
    const slab = makeRelief(w, h);
    addStone(slab, {
      x: cx - 6,
      y: cy - 66,
      r: 218,
      squash: 0.52,
      turn: 0.04,
      high: 74,
      lift: 0,
      tone: LAVA_WARM,
      seed: 2245,
      skin: LAVA,
    });
    encrust(slab, 2247, 1.1, (_x, y) => ease(cy - 90, cy + 30, y) * 0.5 - 0.38);
    /** 0 outside the mouth, 1 where no light gets in. */
    const mouth = (x: number, y: number): number => {
      const angle = Math.atan2(y - cy - 34, x - cx);
      const uneven = layered(Math.cos(angle) * 1.6, Math.sin(angle) * 1.6, 2249, 2) * 0.2;
      return 1 - ease(0.62, 1.04, Math.hypot((x - cx) / 100, (y - cy - 36) / 58) + uneven);
    };
    const slabLit = lightUp(slab, DAY);
    shadeOnBed(ctx, slab, slabLit, 0.75, 2243);
    const [hole, holeCtx] = sheetOf(w, h);
    const image = holeCtx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        image.data[i] = 8;
        image.data[i + 1] = 10;
        image.data[i + 2] = 15;
        image.data[i + 3] = 250 * mouth(x, y);
      }
    }
    holeCtx.putImageData(image, 0, 0);
    dim(slabLit, w, (x, y) => 1 - mouth(x, y) * 0.96);
    ctx.drawImage(hole, 0, 0);
    layDown(ctx, random, slab, slabLit, ROCK_PASSES, 2243, undefined, false);

    const front = makeRelief(w, h);
    for (const [x, y, r] of [
      [-124, 36, 38],
      [124, 42, 42],
      [-90, 84, 27],
      [96, 92, 25],
      [-150, 84, 21],
      [150, 92, 17],
      [-58, 104, 14],
    ] as const) {
      addStone(front, {
        x: cx + x,
        y: cy + y,
        r,
        squash: 0.74 + random() * 0.2,
        turn: random() * 3,
        high: r * 0.75,
        lift: 0,
        tone: random() < 0.5 ? LAVA_GREY : LAVA_WARM,
        seed: 2260 + Math.round(r),
        skin: LAVA,
      });
    }
    encrust(front, 2263, 0.8, () => -0.06, 0.7);
    for (let index = 0; index < 34; index++) {
      const angle = 0.02 + ((index % 27) / 26) * (Math.PI - 0.04) + (random() - 0.5) * 0.16;
      const away = 0.98 + random() * 0.4;
      const r = 13 + Math.pow(random(), 1.3) * 14;
      addShell(front, {
        x: cx + Math.cos(angle) * 176 * away,
        y: cy + 40 + Math.sin(angle) * 118 * away,
        r,
        turn: random() * TAU,
        inside: random() < 0.5,
        tone: random() < 0.25 ? CRUST_PALE : random() < 0.6 ? SHELL : SHELL_PALE,
        seed: 2270 + index,
        level: 1 + (index % 5) * 2,
        broken: random() * 0.36,
      });
    }
    const lit = lightUp(front, { ...DAY, reach: 40 });
    const [under, underCtx] = sheetOf(w, h);
    shadeOnBed(underCtx, front, lit, 0.55, 2265);
    ctx.drawImage(under, 0, 0);
    layDown(
      ctx,
      random,
      front,
      lit,
      [
        { size: 7, length: 1.8, gap: 0.55, alpha: 0.45, stray: 0.07 },
        { size: 3, length: 1.8, gap: 0.7, alpha: 0.5, stray: 0.08, where: 8 },
        { size: 1.4, length: 1.8, gap: 1, alpha: 0.6, stray: 0.08, where: 14 },
      ],
      2265,
      undefined,
      false,
    );
  },
};

const LETTUCE: Rgb = [118, 152, 70];
const LETTUCE_PALE: Rgb = [186, 208, 126];
const LETTUCE_DARK: Rgb = [58, 100, 44];

/** Sea lettuce: thin green sheets held at one point, ruffled at the edge, lying over one another. */
const seaLettuce: Painter = shrunk(
  figure({
    width: 510,
    height: 435,
    seed: 2237,
    steep: 1.7,
    relief: 0.75,
    brush: 0.8,
    stroke: 1.1,
    crisp: 0.5,
    rim: 0.12,
    shade: 0.34,
    build(relief, random) {
      const [w, h] = [510, 435];
      const [cx, cy] = [243, 226];
      const out = { r: 0, g: 0, b: 0 };
      const angles = [2.5, -2.3, 0.4, -0.7, 1.5, -1.5, 3.4, 0.9, -0.1, 2, -2.9];
      angles.forEach((angle, index) => {
        const long = (index < 7 ? 172 : 122) + random() * 34;
        const wide = 56 + random() * 26;
        const bend = (random() - 0.5) * 80;
        const seed = 2260 + index * 11;
        const tone = random();
        const lift = 6 + index * 5;
        const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
        for (let y = 0; y < h; y++) {
          for (let x = 0; x < w; x++) {
            const dx = x - cx;
            const dy = (y - cy) / 0.86;
            const t = (dx * cos + dy * sin) / long;
            if (t < -0.04 || t > 1.12) continue;
            const s = -dx * sin + dy * cos - bend * t * t;
            const side = s < 0 ? -1 : 1;
            const wave =
              noise(t * 7 + side * 9, 0.5, seed) * 0.4 + noise(t * 19, side * 7, seed + 1) * 0.2;
            const tip = 1 + noise(s / 22, 4.5, seed + 2) * 0.13;
            const half =
              wide *
              Math.pow(Math.sin(Math.PI * clamp(0.05 + (t / tip) * 0.94)), 0.55) *
              (0.32 + 0.78 * t) *
              (1 + wave);
            if (t > tip || Math.abs(s) >= half) continue;
            const edge = Math.min(1 - Math.abs(s) / half, (tip - t) * 2.4);
            // Flat in its middle, and gathered into folds toward the rim.
            const loose = 1 - ease(0.05, 0.62, edge);
            const fold =
              Math.sin(t * 21 + side * 1.7 + noise(t * 4, s / 40, seed + 3) * 5) * loose * 6 +
              noise(x / 30, y / 30, seed + 4) * 7;
            const z = lift + t * 9 + fold;
            const i = y * w + x;
            if ((relief.cover[i] as number) > 0 && z <= (relief.z[i] as number)) continue;
            setTo(out, LETTUCE);
            blend(out, tone < 0.5 ? LETTUCE_PALE : LETTUCE_DARK, 0.12 + tone * 0.26);
            blend(out, LETTUCE_DARK, (1 - ease(0, 0.5, t)) * 0.7);
            blend(out, LETTUCE_PALE, ease(0, 9, fold) * 0.5 + (1 - ease(0.02, 0.09, edge)) * 0.55);
            blend(out, LETTUCE_DARK, ease(1, 9, -fold) * 0.55);
            relief.z[i] = z;
            setColour(relief, i, out);
            relief.cover[i] = 1;
            const lie = angle + s * 0.008;
            relief.fx[i] = Math.cos(lie);
            relief.fy[i] = Math.sin(lie);
          }
        }
      });
    },
    keep: () => 0.92,
  }),
  340,
);

export const POOLS: Readonly<Record<string, Painter>> = {
  'pools.bed': floor,
  'pools.rock': rock,
  'pools.boulder.a': poolBoulder(2261, 0.88, 0.5, LAVA_WARM),
  'pools.boulder.b': poolBoulder(2267, 0.74, 0.15, LAVA_GREY),
  'pools.crevice': crevice,
  'pools.urchin': urchin,
  'pools.chiton': chiton,
  'pools.barnacles': barnacles,
  'pools.blowhole': blowhole,
  'pools.den': den,
  'food.seaLettuce': seaLettuce,
};
