import type { Painter, Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import { seaFanOf, stoneIn } from './channel';
import {
  CRUST,
  CRUST_DARK,
  CRUST_PALE,
  DAY,
  encrust,
  LAVA_DARK,
  LAVA_WARM,
  pieceIn,
} from './coast';
import { addShape, figure, setTo } from './figures';
import {
  bed,
  BED_LIGHT,
  blend,
  crumbs,
  layDown,
  lineOf,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  small,
  TAU,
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
  type Skin,
  type TubePoint,
} from './relief';

/**
 * The reef, painted (doc 14, "Painted files"): heads of coral, what is broken
 * off them, sea fans, sponges and turf. Its animals are in `reefAnimals.ts`.
 */
const SAND: Rgb = [198, 188, 164];
const SAND_PALE: Rgb = [230, 223, 204];
const SAND_DARK: Rgb = [146, 133, 108];

interface Tones {
  mid: Rgb;
  pale: Rgb;
  dark: Rgb;
}
const GOLD: Tones = { mid: [160, 134, 66], pale: [220, 200, 132], dark: [76, 60, 28] };
const ROSE: Tones = { mid: [172, 106, 120], pale: [236, 198, 196], dark: [92, 50, 68] };
const JADE: Tones = { mid: [102, 134, 104], pale: [178, 200, 160], dark: [40, 66, 56] };
const SPONGE: Tones = { mid: [196, 106, 56], pale: [236, 164, 110], dark: [112, 50, 26] };
const VIOLET: Tones = { mid: [130, 94, 146], pale: [196, 166, 208], dark: [70, 46, 86] };
const AMBER: Tones = { mid: [196, 152, 70], pale: [238, 212, 142], dark: [122, 86, 34] };

/** A bit of dead coral: worn, pitted, bleached, pink with crust here and there. */
const twigSkin =
  (seed: number, pink: boolean): Skin =>
  (along, round, radius, _height, out) => {
    const rough = noise(along / 5, round * 2.4, seed);
    setTo(out, SAND_PALE);
    blend(out, pink ? CRUST_PALE : SAND, 0.35 + rough * 0.3);
    blend(out, SAND_DARK, ease(0.15, 0.6, rough) * 0.5 + ease(0.55, 1, Math.abs(round)) * 0.25);
    return radius * rough * 0.18;
  };

/** Lay a broken branch on the bed: one stem, and a stub or two where it forked. */
function addTwig(
  relief: Relief,
  random: () => number,
  twig: {
    x: number;
    y: number;
    long: number;
    turn: number;
    level: number;
    seed: number;
    /** How thick it is, as a share of its length. */
    thick?: number;
  },
  wrap = false,
): void {
  const { long, turn, level, seed } = twig;
  const wide = long * (twig.thick ?? 0.13) * (1 + random() * 0.45);
  const bend = (random() - 0.5) * 0.5;
  const on = (t: number, r: number): TubePoint => ({
    x: Math.cos(turn + bend * t) * long * (t - 0.5),
    y: Math.sin(turn + bend * t) * long * (t - 0.5),
    z: level,
    r,
  });
  const parts = [[on(0, wide * 0.9), on(0.4, wide), on(0.8, wide * 0.85), on(1, wide * 0.7)]];
  const forks = long > 14 ? 1 + Math.floor(random() * 2) : 0;
  for (let index = 0; index < forks; index++) {
    const from = on(0.35 + random() * 0.4, wide * 0.8);
    const angle = turn + (random() < 0.5 ? -1 : 1) * (0.7 + random() * 0.5);
    const out = long * (0.2 + random() * 0.24);
    const to = { x: from.x + Math.cos(angle) * out, y: from.y + Math.sin(angle) * out };
    parts.push([from, { ...to, z: level + wide * 0.2, r: wide * 0.62 }]);
  }
  const skin = twigSkin(seed, random() < 0.3);
  const shifts = wrap ? [-1, 0, 1] : [0];
  for (const sx of shifts) {
    for (const sy of shifts) {
      const x = twig.x + sx * relief.w;
      const y = twig.y + sy * relief.h;
      if (x < -long || y < -long || x > relief.w + long || y > relief.h + long) continue;
      for (const part of parts) {
        addTube(
          relief,
          part.map((point) => ({ ...point, x: point.x + x, y: point.y + y })),
          skin,
        );
      }
    }
  }
}

/** The floor between the heads of coral: pale coral sand, with broken branches in it. */
const floor: Painter = bed(
  2401,
  1024,
  (relief, random) => {
    const { w, h } = relief;
    const out = { r: 0, g: 0, b: 0 };
    const per = (cell: number): number => w / cell;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const soft = layered(x / 256, y / 256, 2403, 3, per(256));
        const lumps = layered(x / 64, y / 64, 2405, 4, per(64));
        const grain = noise(x / 4, y / 4, 2407, per(4));
        relief.z[i] = 20 + soft * 11 + lumps * 5 + grain * 0.7;
        setTo(out, SAND);
        blend(out, SAND_PALE, ease(0, 0.6, soft * 0.6 + lumps * 0.6) * 0.5);
        blend(out, SAND_DARK, ease(0, 0.55, -soft * 0.5 - lumps * 0.6) * 0.5);
        const patch = layered(x / 256, y / 256, 2409, 2, per(256));
        blend(out, [150, 156, 130], ease(0.05, 0.5, patch) * 0.34);
        blend(out, CRUST, ease(0.05, 0.5, -patch) * 0.12);
        blend(out, SAND_DARK, ease(0.25, 0.7, -grain) * 0.3);
        blend(out, SAND_PALE, ease(0.3, 0.7, grain) * 0.4);
        setColour(relief, i, out);
        const turn = noise(x / 32, y / 32, 2411, per(32)) * 4;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    const at = (x: number, y: number): number =>
      relief.z[(Math.floor(y) % h) * w + (Math.floor(x) % w)] as number;
    const stones: readonly Rgb[] = [SAND_PALE, SAND_DARK, CRUST_PALE, CRUST, LAVA_WARM];
    for (let index = 0; index < 700; index++) {
      const cx = random() * w;
      const cy = random() * h;
      if (layered(cx / 128, cy / 128, 2413, 2, per(128)) < -0.2 + random() * 0.4) continue;
      const tone = stones[Math.floor(random() * stones.length)] as Rgb;
      const reach = 1.6 + Math.pow(random(), 2.6) * 7;
      stoneIn(relief, cx, cy, reach, 0.6 + random() * 0.4, random() * TAU, at(cx, cy), tone);
    }
    // The branches lie where they broke, more in some places than in others.
    for (let laid = 0, tries = 0; laid < 210 && tries < 3000; tries++) {
      const x = random() * w;
      const y = random() * h;
      if (layered(x / 256, y / 256, 2415, 2, per(256)) < -0.3 + random() * 0.5) continue;
      const long = 9 + Math.pow(random(), 2) * 34;
      const turn = random() * TAU;
      addTwig(relief, random, { x, y, long, turn, level: at(x, y), seed: 2420 + laid }, true);
      laid++;
    }
  },
  { ...BED_LIGHT, light: [1.06, 1.05, 1.02], relief: 0.78 },
  [
    { size: 13, length: 1.2, gap: 0.6, alpha: 0.42, stray: 0.08 },
    { size: 5, length: 1.2, gap: 0.75, alpha: 0.4, stray: 0.1 },
    { size: 2.4, length: 1.1, gap: 1, alpha: 0.55, stray: 0.12, where: 7 },
  ],
  (ctx, random) => {
    crumbs(ctx, random, 1024, 1100, [SAND_PALE, [240, 234, 220], CRUST_PALE], [0.7, 2.8]);
    crumbs(ctx, random, 1024, 520, [SAND_DARK, LAVA_DARK, CRUST_DARK], [0.7, 2.4]);
  },
);

/** A loose piece of it, lying on the bed. */
const rubble: Painter = shrunk(
  small(
    320,
    320,
    2417,
    (relief, random) => {
      addTwig(relief, random, {
        x: 160,
        y: 152,
        long: 190,
        turn: 0.5,
        level: 14,
        seed: 2431,
        thick: 0.115,
      });
      addTwig(relief, random, {
        x: 134,
        y: 212,
        long: 104,
        turn: -1.1,
        level: 9,
        seed: 2433,
        thick: 0.13,
      });
      addTwig(relief, random, {
        x: 226,
        y: 108,
        long: 70,
        turn: 2.2,
        level: 6,
        seed: 2434,
        thick: 0.12,
      });
    },
    0.45,
  ),
  80,
);

const CORAL_PASSES: readonly Pass[] = [
  { size: 12, length: 1.5, gap: 0.55, alpha: 0.42, stray: 0.07 },
  { size: 5.5, length: 1.4, gap: 0.65, alpha: 0.42, stray: 0.08 },
  { size: 2.6, length: 1.3, gap: 0.9, alpha: 0.5, stray: 0.09, where: 8 },
  { size: 1.5, length: 1.2, gap: 1.3, alpha: 0.6, stray: 0.1, where: 14 },
];

const CORAL = 800;
const HEART = CORAL / 2;

/** Paints a head of coral, and the crust and shade at its foot. */
function coralHead(seed: number, build: (relief: Relief, random: () => number) => void): Painter {
  return shrunk(
    {
      width: CORAL,
      height: CORAL,
      paint(ctx) {
        const random = seededRandom(seed);
        const relief = makeRelief(CORAL, CORAL);
        build(relief, random);
        const lit = lightUp(relief, { ...DAY, relief: 0.8, hollow: 0.85 });
        shadeOnBed(ctx, relief, lit, 0.62, seed);
        layDown(ctx, random, relief, lit, CORAL_PASSES, seed, undefined, false);
      },
    },
    600,
  );
}

/** The dead foot under a head of coral: dark rock, crusted, that shows between its parts. */
function foot(relief: Relief, seed: number, reach: number): void {
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < CORAL; y++) {
    for (let x = 0; x < CORAL; x++) {
      const angle = Math.atan2(y - HEART, x - HEART);
      const uneven = layered(Math.cos(angle) * 2 + 5, Math.sin(angle) * 2 + 5, seed, 3) * 0.1;
      const far = Math.hypot(x - HEART, y - HEART) / reach + uneven;
      if (far >= 1) continue;
      const i = y * CORAL + x;
      const rough = layered(x / 20, y / 20, seed + 1, 3);
      setTo(out, [84, 72, 64]);
      blend(out, LAVA_DARK, ease(-0.2, 0.5, -rough) * 0.7);
      relief.z[i] = 4 + 24 * Math.pow(1 - far, 0.5) + rough * 5;
      setColour(relief, i, out);
      relief.cover[i] = 1;
      relief.fx[i] = -Math.sin(angle);
      relief.fy[i] = Math.cos(angle);
    }
  }
}

/**
 * A massive head: round lobes crowded together, each in its own light, covered
 * in the small cups its polyps sit in, and paler where it grows.
 */
function lobedCoral(seed: number, tones: Tones, lobes: number, size: number): Painter {
  return coralHead(seed, (relief, random) => {
    const reach = HEART * 0.76;
    foot(relief, seed + 1, reach * 0.95);
    const spots: { x: number; y: number; r: number; away: number }[] = [];
    for (let tries = 0; tries < 6000 && spots.length < lobes; tries++) {
      const angle = random() * TAU;
      const away = Math.sqrt(random()) * (reach - size * 0.55);
      const r = size * (0.56 + (1 - away / reach) * 0.4 + random() * 0.5);
      const spot = {
        x: HEART + Math.cos(angle) * away,
        y: HEART + Math.sin(angle) * away,
        r,
        away,
      };
      if (spots.every((one) => Math.hypot(one.x - spot.x, one.y - spot.y) > (one.r + r) * 0.52)) {
        spots.push(spot);
      }
    }
    const out = { r: 0, g: 0, b: 0 };
    spots.forEach(({ x: cx, y: cy, r, away }, index) => {
      const lift = 34 * (1 - Math.pow(away / reach, 2)) + 10;
      const own = random();
      const lean = { x: (cx - HEART) / reach, y: (cy - HEART) / reach };
      pieceIn(relief, cx, cy, r * 1.25, 0, false, (u, v, i) => {
        const angle = Math.atan2(v, u);
        const edge =
          r *
          (1 + layered(Math.cos(angle) * 1.3 + index, Math.sin(angle) * 1.3, seed + 3, 2) * 0.24);
        const far = Math.hypot(u, v) / edge;
        if (far >= 1) return;
        const lumps = layered(u / 26 + index * 3, v / 26, seed + 5, 2);
        // Its dome leans outward with the head.
        const dome = Math.pow(1 - Math.pow(far, 2.4), 0.55);
        const [x, y] = [cx + u, cy + v];
        const swirl = noise(x / 30, y / 30, seed + 8) * 1.4;
        const [wall] = cells(x / 8.6 + swirl, y / 8.6 - swirl, seed + 7);
        const cup = ease(0.12, 0.5, wall);
        const z = lift + r * 0.58 * dome - (u * lean.x + v * lean.y) * 0.22 + lumps * 5 - cup * 1.7;
        if (z <= (relief.z[i] as number)) return;
        setTo(out, tones.mid);
        blend(out, own < 0.5 ? tones.pale : tones.dark, own < 0.5 ? own * 0.3 : (own - 0.5) * 0.4);
        blend(out, tones.pale, ease(0.72, 1, dome) * 0.4 + ease(0, 0.5, lumps) * 0.2);
        blend(out, tones.dark, (1 - ease(0.1, 0.62, dome)) * 0.72 + cup * 0.34);
        blend(out, tones.pale, (1 - cup) * 0.22 * dome);
        relief.z[i] = z;
        setColour(relief, i, out);
        relief.cover[i] = 1;
        // Dabs every way: strokes that go round a lobe make a rose of it.
        const way = noise(x / 9, y / 9, seed + 9) * 5;
        relief.fx[i] = Math.cos(way);
        relief.fy[i] = Math.sin(way);
      });
    });
    encrust(relief, seed + 11, 1, (_x, _y, i) => ((relief.z[i] as number) < 30 ? 0 : -1));
  });
}

/** A bush of short thick branches, seen from above: knobs that end in pale tips. */
const bushCoral: Painter = coralHead(2421, (relief, random) => {
  const reach = HEART * 0.76;
  foot(relief, 2423, reach * 0.86);
  const skin =
    (seed: number, long: number, tone: number): Skin =>
    (along, round, radius, _height, out) => {
      // Warts all over it, each a small round rise.
      const [wall] = cells(along / 9 + seed, round * 2.3, seed);
      const wart = ease(0.05, 0.6, wall);
      const tip = ease(0.45, 1, along / long);
      setTo(out, ROSE.mid);
      blend(out, tone < 0.5 ? ROSE.pale : ROSE.dark, Math.abs(tone - 0.5) * 0.5);
      blend(out, ROSE.dark, (1 - ease(0, 0.6, along / long)) * 0.7 + (1 - wart) * 0.36);
      blend(out, ROSE.pale, tip * 0.6 + wart * 0.2);
      return radius * (wart * 0.26 - 0.1);
    };
  let own = 0;
  for (let ring = 0; ring < 9; ring++) {
    const away = reach * 0.92 - ring * 35;
    const count = Math.max(1, Math.round((away * TAU) / 46));
    for (let index = 0; index < count; index++) {
      const angle = ((index + (ring % 2) / 2) / count) * TAU + (random() - 0.5) * 0.14;
      const far = Math.max(0, away + (random() - 0.5) * 22);
      const lean = 20 + (far / reach) * 58;
      const rise = 30 + 52 * (1 - Math.pow(far / reach, 2));
      const tip = { x: HEART + Math.cos(angle) * far, y: HEART + Math.sin(angle) * far };
      const r = 15 + random() * 4;
      own++;
      const at = (back: number, z: number, wide: number, turn = 0): TubePoint => ({
        x: tip.x - Math.cos(angle + turn) * back,
        y: tip.y - Math.sin(angle + turn) * back,
        z,
        r: wide,
      });
      const tone = random();
      addTube(
        relief,
        lineOf(
          [at(lean, rise * 0.45, r * 0.8), at(lean * 0.45, rise * 0.8, r), at(0, rise, r)],
          12,
        ),
        skin(2430 + own, lean, tone),
      );
      // Two or three short knobs at the end of each.
      const knobs = 4 + Math.floor(random() * 2);
      for (let knob = 0; knob < knobs; knob++) {
        const turn = (knob / knobs) * TAU + random() * 0.6;
        const out = 8 + random() * 8;
        const end = {
          x: tip.x + Math.cos(angle + turn) * out,
          y: tip.y + Math.sin(angle + turn) * out,
          z: rise + 3 + random() * 7,
          r: r * (0.52 + random() * 0.14),
        };
        addTube(relief, [at(0, rise, r * 0.75), end], skin(2430 + own + knob * 300, 20, tone));
      }
    }
  }
});

/** An encrusting sponge: a lumpy sheet with a few open mouths, each on its own small rise. */
function crust(seed: number, tones: Tones): Painter {
  const mouths: { x: number; y: number; r: number }[] = [];
  const pick = seededRandom(seed);
  for (let tries = 0; tries < 300 && mouths.length < 9; tries++) {
    const angle = pick() * TAU;
    const away = Math.sqrt(pick()) * 108;
    const one = {
      x: 200 + Math.cos(angle) * away,
      y: 180 + Math.sin(angle) * away * 0.84,
      r: 5.5 + pick() * 6,
    };
    if (mouths.every((other) => Math.hypot(other.x - one.x, other.y - one.y) > 40))
      mouths.push(one);
  }
  return shrunk(
    figure({
      width: 400,
      height: 360,
      seed,
      steep: 1.4,
      brush: 1,
      stroke: 0.4,
      crisp: 0.5,
      rim: 0.24,
      shade: 0.4,
      wander: 0.6,
      build(relief) {
        addShape(
          relief,
          (ctx) => {
            ctx.beginPath();
            for (let step = 0; step <= 120; step++) {
              const turn = (step / 120) * TAU;
              const far =
                1 + layered(Math.cos(turn) * 1.7 + 4, Math.sin(turn) * 1.7 + 4, seed + 1, 3) * 0.44;
              ctx.lineTo(200 + Math.cos(turn) * 146 * far, 180 + Math.sin(turn) * 126 * far);
            }
            ctx.fill();
          },
          { base: 1, high: 17, round: 30 },
          (x, y, deep, out) => {
            const lumps = layered(x / 34, y / 34, seed + 3, 3);
            const pores = noise(x / 3.4, y / 3.4, seed + 5);
            setTo(out, tones.mid);
            blend(out, tones.pale, ease(-0.05, 0.5, lumps) * 0.45);
            blend(out, tones.dark, ease(0.05, 0.6, -lumps) * 0.4 + (1 - ease(0, 0.3, deep)) * 0.35);
            blend(out, tones.dark, ease(0.2, 0.6, pores) * 0.42);
            let lift = lumps * 9 - ease(0.2, 0.6, pores) * 1;
            for (const mouth of mouths) {
              const far =
                Math.hypot(x - mouth.x, y - mouth.y) / mouth.r +
                noise(x / 9, y / 9, seed + 7) * 0.2;
              if (far > 3.2) continue;
              lift += (1 - ease(1, 3.2, far)) * 9;
              blend(out, tones.pale, (1 - ease(1.1, 2, far)) * 0.55);
              if (far < 1.05) {
                blend(out, [24, 14, 18], 1 - ease(0.62, 1.05, far));
                lift -= (1 - ease(0.5, 1.05, far)) * 13;
              }
            }
            return lift;
          },
          (x, y) => noise(x / 26, y / 26, seed + 9) * 4,
        );
      },
    }),
    200,
  );
}

const fan = (seed: number, tones: Tones): Painter =>
  seaFanOf({
    seed,
    height: 630,
    footX: 66,
    spread: { x: 680, y: 320 },
    tones,
    light: { ...DAY, light: [1.1, 1.06, 0.98], shade: [0.84, 0.88, 1] },
    kept: 512,
    within: (x, y) =>
      Math.hypot((x - 371) / 318, (y - 315) / 274) < 0.97 + noise(x / 50, y / 50, seed) * 0.08,
    twig: 2.5,
    close: 9.5,
    net: true,
  });

/** A stretch of the reef's own rock, bare of sand: knobbly, crusted pink, with turf in its dips. */
const pavement: Painter = {
  width: 900,
  height: 820,
  paint(ctx) {
    const [w, h] = [900, 820];
    const random = seededRandom(2505);
    const relief = makeRelief(w, h);
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const broad = layered(x / 190, y / 190, 2507, 3);
        const rough = layered(x / 46, y / 46, 2509, 4);
        const knob = Math.abs(noise(x / 58 + rough * 0.5, y / 58 + broad, 2511));
        const dip = 1 - ease(0, 0.3, knob);
        const pit = ease(0.3, 0.62, noise(x / 8, y / 8, 2513));
        relief.z[i] = 40 + broad * 12 + rough * 8 + ease(0, 0.6, knob) * 9 - pit * 2;
        setTo(out, [126, 112, 98]);
        blend(out, [176, 162, 138], ease(-0.05, 0.5, rough + broad * 0.4) * 0.5);
        blend(out, LAVA_DARK, dip * 0.4 + pit * 0.4 + ease(0.05, 0.6, -rough) * 0.3);
        // Turf holds in the dips, and sand settles in the deepest of them.
        const turf = ease(-0.1, 0.3, layered(x / 70, y / 70, 2515, 3) + dip * 0.35 - 0.2);
        blend(out, [94, 102, 54], turf * 0.62);
        blend(out, SAND, ease(0.1, 0.5, -broad - rough * 0.4) * 0.55);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        const turn = knob * 6 + broad * 3;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    encrust(relief, 2517, 1.5, () => -0.02, 0.55);
    const lit = lightUp(relief, {
      ...DAY,
      reach: 30,
      steep: 1.2,
      light: [1.07, 1.04, 0.98],
      shade: [0.84, 0.9, 0.99],
      relief: 0.7,
      hollow: 0.7,
    });
    layDown(
      ctx,
      random,
      relief,
      lit,
      CORAL_PASSES,
      2505,
      (x, y) => {
        const far = Math.hypot((x - 450) / 440, (y - 410) / 400);
        const edge =
          layered(x / 150, y / 150, 2519, 3) * 0.34 + layered(x / 22, y / 22, 2521, 2) * 0.1;
        return 1 - ease(0.62, 0.86, far + edge);
      },
      false,
    );
  },
};

/** Turf: a dense short lawn of algae, combed all ways, paler at its tips. */
const turf: Painter = shrunk(
  {
    width: 510,
    height: 450,
    paint(ctx) {
      const [w, h] = [510, 450];
      const [cx, cy] = [w / 2, h / 2];
      const random = seededRandom(2471);
      const [canvas, sheet] = sheetOf(w, h);
      const thick = (x: number, y: number): number => {
        const angle = Math.atan2((y - cy) / 0.88, x - cx);
        const uneven = layered(Math.cos(angle) * 2 + 3, Math.sin(angle) * 2 + 3, 2473, 3) * 0.3;
        const far = Math.hypot(x - cx, (y - cy) / 0.88) / 196 + uneven;
        return (1 - ease(0.74, 1, far)) * clamp(1.1 + layered(x / 34, y / 34, 2475, 3) * 0.9);
      };
      sheet.lineCap = 'round';
      const dark: Rgb = [44, 52, 26];
      for (let index = 0; index < 5200; index++) {
        const x = random() * w;
        const y = random() * h;
        const grown = thick(x, y);
        if (random() > grown) continue;
        sheet.fillStyle = `rgba(52,60,30,${0.12 * grown})`;
        sheet.beginPath();
        sheet.ellipse(x, y, 7 + random() * 11, 5 + random() * 8, random() * 3, 0, TAU);
        sheet.fill();
      }
      // From the back forward, so that each blade lies over the ones behind it.
      const blades = 9500;
      for (let index = 0; index < blades; index++) {
        const x = random() * w;
        const y = 20 + (index / blades) * (h - 40);
        const grown = thick(x, y);
        if (random() > grown * 1.1) continue;
        const lie = layered(x / 60, y / 60, 2477, 2) * 3.4 - 1.2;
        const long = (7 + random() * 11) * (0.5 + grown * 0.5);
        const [ux, uy] = [Math.cos(lie), Math.sin(lie) * 0.8];
        // The tufts that lean into the light are paler.
        const lit = clamp(0.45 - ux * 0.3 - uy * 0.35 + layered(x / 24, y / 24, 2479, 2) * 0.9);
        const age = layered(x / 80, y / 80, 2481, 2);
        const tone = { r: 0, g: 0, b: 0 };
        setTo(tone, [112, 130, 58]);
        blend(tone, dark, (1 - lit) * 0.55 * random());
        blend(tone, [178, 184, 104], lit * 0.9 * random());
        blend(tone, [118, 98, 52], ease(0.1, 0.5, age) * 0.4);
        const rgb = [tone.r, tone.g, tone.b].map((c) => Math.round(c * 255)).join(',');
        const tip = { x: x + ux * long + (random() - 0.5) * 5, y: y + uy * long - long * 0.25 };
        sheet.strokeStyle = `rgba(28,34,18,0.22)`;
        sheet.lineWidth = 2.4;
        sheet.beginPath();
        sheet.moveTo(x + 1.4, y + 1.8);
        sheet.lineTo(tip.x + 1.4, tip.y + 1.8);
        sheet.stroke();
        sheet.strokeStyle = `rgba(${rgb},0.9)`;
        sheet.lineWidth = 1.2 + random() * 1.1;
        sheet.beginPath();
        sheet.moveTo(x, y);
        sheet.quadraticCurveTo(x + ux * long * 0.4, y - long * 0.3, tip.x, tip.y);
        sheet.stroke();
      }
      ctx.save();
      ctx.shadowColor = 'rgba(30,30,20,0.4)';
      ctx.shadowBlur = 9;
      ctx.shadowOffsetX = 3;
      ctx.shadowOffsetY = 5;
      ctx.drawImage(canvas, 0, 0);
      ctx.restore();
    },
  },
  340,
);

export const REEF: Readonly<Record<string, Painter>> = {
  'reef.bed': floor,
  'reef.rubble': rubble,
  'reef.pavement': pavement,
  'reef.coral.a': lobedCoral(2411, GOLD, 46, 74),
  'reef.coral.b': bushCoral,
  'reef.coral.c': lobedCoral(2517, JADE, 110, 44),
  'reef.crust.a': crust(2531, SPONGE),
  'reef.crust.b': crust(2537, VIOLET),
  'reef.seaFan.a': fan(2541, VIOLET),
  'reef.seaFan.b': fan(2547, AMBER),
  'food.turf': turf,
};
