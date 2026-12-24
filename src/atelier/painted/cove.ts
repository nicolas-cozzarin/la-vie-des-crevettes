import type { Painter, Rgb } from '../../art/paint';
import { turtleAsleepOf } from '../../art/painters/cove';
import { DAY } from './coast';
import { addShape, figure, limb, setTo } from './figures';
import { blend, crumbsIn, layDown, lineOf, setColour, shrunk, TAU } from './kit';
import { LAGOON_ANIMALS } from './lagoonAnimals';
import { addTube, clamp, ease, layered, lightUp, makeRelief, noise } from './relief';
import { seededRandom } from '../../core/random';

/**
 * The cove, painted (doc 14, "Painted files"): the sand crabs in the wash of
 * its surf, and the hollow where a turtle sleeps. Its floor is the lagoon's.
 */
const CRAB: Rgb = [150, 149, 138];
const CRAB_PALE: Rgb = [204, 202, 190];
const CRAB_DARK: Rgb = [84, 82, 74];
const SAND: Rgb = [176, 167, 142];
const SAND_PALE: Rgb = [208, 201, 180];
const SAND_DARK: Rgb = [124, 113, 90];

/** A sand crab from above, its head to the right: a smooth grey barrel, blunt at both ends. */
const sandCrab: Painter = shrunk(
  figure({
    width: 450,
    height: 300,
    seed: 2301,
    steep: 1.7,
    brush: 0.9,
    stroke: 0.3,
    crisp: 0.6,
    rim: 0.3,
    shade: 0.4,
    build(relief) {
      const [cx, cy] = [225, 150];
      // Short flat legs, folded close along each side.
      for (const side of [-1, 1]) {
        for (let leg = 0; leg < 4; leg++) {
          const x = cx + 78 - leg * 50;
          addTube(
            relief,
            lineOf(
              limb(
                [x + 18, cy + side * 60, 8, 12],
                [x + 6, cy + side * 84, 8, 13],
                [x - 16, cy + side * 88, 5, 11],
                [x - 34, cy + side * 80, 3, 8],
              ),
              20,
            ),
            (along, _round, radius, _height, out) => {
              setTo(out, CRAB);
              blend(out, CRAB_DARK, 0.25 + ease(0, 0.6, noise(along / 9, leg, 2303)) * 0.4);
              return radius * noise(along / 7, 0.5, 2305) * 0.1;
            },
          );
        }
      }
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          for (let step = 0; step <= 72; step++) {
            const turn = (step / 72) * TAU;
            const nose = Math.cos(turn) > 0 ? 1 : 0.94;
            ctx.lineTo(cx + Math.cos(turn) * 162 * nose, cy + Math.sin(turn) * 81);
          }
          ctx.fill();
        },
        { base: 6, high: 50, round: 70 },
        (x, y, deep, out) => {
          const v = (y - cy) / 81;
          const mottled = layered(x / 26, y / 26, 2307, 3);
          setTo(out, CRAB);
          blend(out, CRAB_PALE, ease(-0.1, 0.5, mottled) * 0.5 + ease(0.55, 1, deep) * 0.2);
          blend(out, CRAB_DARK, ease(0.05, 0.6, -mottled) * 0.45 + (1 - ease(0, 0.2, deep)) * 0.4);
          blend(out, CRAB_DARK, ease(0.35, 0.7, noise(x / 4, y / 4, 2309)) * 0.3);
          // The joins of its shell, bowed across the back, and fine wrinkles between them.
          let lift = noise(x / 5, y / 18, 2311) * 0.9;
          for (const [at, bow] of [
            [54, 27],
            [-66, -24],
            [-99, -24],
            [-126, -21],
          ] as const) {
            const off = x - (cx + at + bow * (1 - v * v));
            const line = 1 - ease(0.6, 3.6, Math.abs(off));
            blend(out, CRAB_DARK, line * 0.75);
            blend(out, CRAB_PALE, (1 - ease(1.5, 9, Math.abs(off + 7))) * 0.3);
            lift -= line * 5;
          }
          return lift;
        },
        (_x, y) => Math.PI / 2 + ((y - cy) / 81) * 0.4,
      );
    },
    over(ctx) {
      // Two eyes on thin stalks.
      const [cx, cy] = [225, 150];
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        ctx.strokeStyle = 'rgba(92,86,70,0.9)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx + 152, cy + side * 18);
        ctx.quadraticCurveTo(cx + 174, cy + side * 22, cx + 187, cy + side * 30);
        ctx.stroke();
        ctx.fillStyle = 'rgba(32,30,28,0.95)';
        ctx.beginPath();
        ctx.arc(cx + 189, cy + side * 31, 7, 0, TAU);
        ctx.fill();
      }
    },
  }),
  150,
);

/** Its two feathery antennae, held up out of the sand: plumes that open to the right. */
const feathers: Painter = shrunk(
  {
    width: 390,
    height: 390,
    paint(ctx) {
      const random = seededRandom(2313);
      const cy = 195;
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const stem = lineOf(
          limb(
            [36, cy + side * 12, 0, 5],
            [138, cy + side * 48, 0, 4],
            [246, cy + side * 96, 0, 3],
            [324, cy + side * 150, 0, 1.6],
          ),
          90,
        );
        // Barbs on both sides, each with a soft bend, thinner and paler toward its tip.
        stem.forEach((point, index) => {
          if (index < 14 || index > 87) return;
          const next = stem[Math.min(stem.length - 1, index + 1)] ?? point;
          const before = stem[index - 1] ?? point;
          const along = Math.atan2(next.y - before.y, next.x - before.x);
          const full = 54 * Math.sin((index / stem.length) * Math.PI * 0.86 + 0.22);
          for (const barb of [-1, 1]) {
            const angle = along + barb * (0.86 + random() * 0.2);
            const long = full * (0.82 + random() * 0.3);
            const bend = angle - barb * (0.28 + random() * 0.2);
            const mid = {
              x: point.x + Math.cos(angle) * long * 0.55,
              y: point.y + Math.sin(angle) * long * 0.55,
            };
            const tip = {
              x: point.x + Math.cos(bend) * long,
              y: point.y + Math.sin(bend) * long,
            };
            for (const [wide, alpha, tone, from, to] of [
              [2.6, 0.5, '78,64,54', point, mid],
              [1.5, 0.42, '122,104,86', mid, tip],
            ] as const) {
              ctx.strokeStyle = `rgba(${tone},${alpha})`;
              ctx.lineWidth = wide;
              ctx.beginPath();
              ctx.moveTo(from.x, from.y);
              ctx.lineTo(to.x, to.y);
              ctx.stroke();
            }
          }
        });
        for (const [shift, tone, share] of [
          [1.2, 'rgba(52,42,36,0.7)', 1.25],
          [0, 'rgba(108,90,74,0.95)', 1],
          [-0.8, 'rgba(170,152,126,0.7)', 0.4],
        ] as const) {
          ctx.strokeStyle = tone;
          for (let index = 1; index < stem.length; index++) {
            const a = stem[index - 1] ?? { x: 0, y: 0, r: 1 };
            const b = stem[index] ?? a;
            ctx.lineWidth = b.r * 2 * share;
            ctx.beginPath();
            ctx.moveTo(a.x + shift, a.y + shift);
            ctx.lineTo(b.x + shift, b.y + shift);
            ctx.stroke();
          }
        }
      }
    },
  },
  130,
);

/** The hollow: a wide dish in the sand, pressed by a heavy body night after night. */
const hollow: Painter = {
  width: 900,
  height: 760,
  paint(ctx) {
    const [w, h] = [900, 760];
    const [cx, cy] = [w / 2, h / 2];
    const random = seededRandom(2321);
    const relief = makeRelief(w, h);
    const out = { r: 0, g: 0, b: 0 };
    const farOf = (x: number, y: number): number => {
      const angle = Math.atan2((y - cy) / 0.82, x - cx);
      const uneven = layered(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 2323, 3) * 0.13;
      return Math.hypot(x - cx, (y - cy) / 0.82) / 380 + uneven;
    };
    // The scrapes of its flippers, going out over the rim: where each starts, and how long it is.
    const scrapes = [
      [-0.78, 170],
      [-0.6, 150],
      [0.74, 170],
      [0.56, 140],
      [2.5, 110],
      [-2.45, 110],
    ].map(([angle, long]) => ({
      x: cx + Math.cos(angle as number) * 220,
      y: cy + Math.sin(angle as number) * 185,
      angle: angle as number,
      long: long as number,
    }));
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const far = farOf(x, y);
        const lumps = layered(x / 34, y / 34, 2325, 3);
        const grain = noise(x / 4, y / 4, 2327);
        const rim = ease(0.62, 0.84, far) * (1 - ease(0.84, 1.06, far));
        const dish = 1 - ease(0.2, 0.84, far);
        let z = 40 + rim * 9 - dish * 17 + lumps * 3 + grain * 0.6;
        setTo(out, SAND);
        blend(out, SAND_DARK, dish * 0.58 + ease(0.05, 0.6, -lumps) * 0.35);
        blend(out, SAND_PALE, rim * 0.3 + ease(0.05, 0.6, lumps) * 0.25);
        let way = Math.atan2(y - cy, x - cx) + Math.PI / 2;
        for (const { x: sx, y: sy, angle, long } of scrapes) {
          const dx = x - sx;
          const dy = y - sy;
          const along = (dx * Math.cos(angle) + dy * Math.sin(angle)) / long;
          if (along < -0.1 || along > 1.1) continue;
          const across =
            -dx * Math.sin(angle) + dy * Math.cos(angle) + Math.sin(along * 2.4) * 16 * angle;
          const strong = ease(-0.1, 0.25, along) * (1 - ease(0.6, 1.1, along));
          const cut = (1 - ease(3, 15, Math.abs(across))) * strong;
          const lip =
            ease(10, 17, Math.abs(across)) * (1 - ease(17, 27, Math.abs(across))) * strong;
          // The claw and the hard edge leave fine lines along it.
          const lines = Math.sin(across * 0.9) * cut;
          z += -cut * 5 + lip * 2.5 + lines * 0.5;
          blend(out, SAND_DARK, cut * 0.24);
          blend(out, SAND_PALE, lip * 0.3);
          if (cut > 0.3) way = angle;
        }
        relief.z[i] = z;
        setColour(relief, i, out);
        relief.cover[i] = 1;
        way += lumps * 2.6;
        relief.fx[i] = Math.cos(way);
        relief.fy[i] = Math.sin(way);
      }
    }
    const lit = lightUp(relief, {
      ...DAY,
      reach: 40,
      light: [1.04, 1.04, 1.02],
      shade: [0.84, 0.9, 0.98],
      relief: 0.62,
    });
    layDown(
      ctx,
      random,
      relief,
      lit,
      [
        { size: 13, length: 1.3, gap: 0.6, alpha: 0.42, stray: 0.12 },
        { size: 5, length: 1.2, gap: 0.75, alpha: 0.4, stray: 0.12 },
        { size: 2.4, length: 1.2, gap: 1.1, alpha: 0.5, stray: 0.13, where: 9 },
      ],
      2321,
      (x, y) => 1 - ease(0.84, 1.08, farOf(x, y) + layered(x / 40, y / 40, 2329, 2) * 0.12),
      false,
    );
    const zone = { x: cx - 250, y: cy - 205, w: 500, h: 410 };
    crumbsIn(ctx, random, zone, 130, [SAND_PALE, [220, 212, 194], [70, 62, 44]], [0.8, 3]);
  },
};

/** The turtle asleep in it: the lagoon's own turtle, with a night's worth of silt on its back. */
const turtleAsleep: Painter = shrunk(
  {
    width: 1000,
    height: 720,
    paint(ctx, width, height) {
      turtleAsleepOf(LAGOON_ANIMALS).paint(ctx, width, height);
      const random = seededRandom(2331);
      ctx.save();
      ctx.globalCompositeOperation = 'source-atop';
      for (let index = 0; index < 5200; index++) {
        const x = random() * width;
        const y = random() * height;
        // It lies thick along the middle of its back, and hardly at all where its sides slope.
        const top = 1 - Math.hypot((x - 440) / 330, (y - 360) / 200);
        const lies = clamp(top + layered(x / 70, y / 70, 2333, 3) * 1.1);
        if (random() > lies) continue;
        const r = 1.2 + random() * 4.6;
        ctx.fillStyle = `rgba(${random() < 0.7 ? '196,186,158' : '158,146,118'},${0.14 + lies * 0.24})`;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.5, r, random() * 3, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  850,
);

export const COVE: Readonly<Record<string, Painter>> = {
  'cove.sandCrab': sandCrab,
  'cove.sandCrab.feathers': feathers,
  'cove.hollow': hollow,
  'cove.turtleAsleep': turtleAsleep,
};
