import type { Painter, Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { DAY, LAVA, LAVA_GREY, LAVA_WARM, encrust } from './coast';
import { addShape, figure, limb, setTo, spindle, type Colour } from './figures';
import { blend, dim, layDown, lineOf, setColour, shadeOnBed, sheetOf, shrunk, TAU } from './kit';
import {
  addTube,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Skin,
  type TubePoint,
} from './relief';
import { addStone, ROCK_PASSES } from './rocks';

/**
 * The reef's animals, painted (doc 14, "Painted files"). Same outlines and
 * joints as the ones the game draws, in `art/painters/reef.ts`.
 */

// ------------------------------------------------------------ the long spines

const INK: Rgb = [34, 28, 42];
const INK_PALE: Rgb = [132, 116, 156];
const INK_DARK: Rgb = [12, 10, 18];

/** An urchin whose spines are longer than a shrimp is wide: a dark ball in a burst of needles. */
const longSpines: Painter = shrunk(
  figure({
    width: 900,
    height: 900,
    seed: 2461,
    steep: 1.3,
    brush: 0.8,
    stroke: 1.4,
    crisp: 0.5,
    rim: 0.06,
    wander: 0.1,
    shade: 0.3,
    build(relief, random) {
      const centre = 450;
      const spine = (angle: number, long: number, rise: number, own: number): void => {
        const sag = (random() - 0.5) * 0.05;
        const line: TubePoint[] = Array.from({ length: 9 }, (_, step) => {
          const t = step / 8;
          const far = 54 + (long - 54) * t;
          const turn = angle + sag * t * t;
          return {
            x: centre + Math.cos(turn) * far,
            y: centre + Math.sin(turn) * far,
            z: 16 + rise * (0.3 + t),
            r: 4.6 * Math.pow(1 - t, 0.75) + 0.9,
          };
        });
        const tone = noise(own * 0.7, 0.5, 2463);
        addTube(relief, line, (along, round, radius, _height, out) => {
          const t = along / (long - 54);
          setTo(out, INK);
          blend(out, [58, 42, 74], ease(-0.2, 0.6, tone) * 0.6);
          blend(out, INK_PALE, ease(0.55, 1, t) * 0.5 + (1 - ease(-0.7, 0.1, round)) * 0.16);
          // Rings of tiny teeth all along it.
          blend(out, INK_DARK, ease(0.2, 0.9, Math.sin(along * 0.7)) * 0.2);
          return radius * 0.02;
        });
      };
      // Those that stand up toward us look short, and lie on top.
      const count = 210;
      for (let index = 0; index < count; index++) {
        const flat = 0.34 + 0.66 * Math.sqrt(1 - index / count);
        spine(random() * TAU, (344 + random() * 82) * flat, (1 - flat) * 190, index);
      }
      // The ball itself, five pale marks round its top.
      const marks = Array.from({ length: 5 }, (_, index) => (index / 5) * TAU - 0.4);
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          ctx.arc(centre, centre, 80, 0, TAU);
          ctx.fill();
        },
        { base: 20, high: 58, round: 74 },
        (x, y, _deep, out) => {
          const angle = Math.atan2(y - centre, x - centre);
          const far = Math.hypot(x - centre, y - centre);
          const rough = noise(x / 6, y / 6, 2465);
          setTo(out, [40, 32, 50]);
          blend(out, INK_DARK, ease(0, 0.6, rough) * 0.6);
          for (const mark of marks) {
            const off = Math.abs(Math.atan2(Math.sin(angle - mark), Math.cos(angle - mark))) * far;
            const line = (1 - ease(2, 5, off)) * ease(20, 27, far) * (1 - ease(48, 56, far));
            blend(out, [186, 196, 216], line * 0.75);
          }
          return rough * 5;
        },
        (x, y) => Math.atan2(y - centre, x - centre),
      );
      for (let index = 0; index < 60; index++) {
        const angle = random() * TAU;
        const far = Math.sqrt(random()) * 72;
        const long = 18 + far * 0.8;
        const [x, y] = [centre + Math.cos(angle) * far, centre + Math.sin(angle) * far];
        const line = limb(
          [x, y, 80 - far * 0.4, 3.4],
          [x + Math.cos(angle) * long, y + Math.sin(angle) * long, 104 - far * 0.4, 1.1],
        );
        addTube(relief, line, (along, _round, radius, _height, out) => {
          setTo(out, INK);
          blend(out, INK_PALE, ease(0.3, 1, along / long) * 0.55);
          return radius * 0.02;
        });
      }
    },
  }),
  450,
);

// ------------------------------------------------------------- the gardener

const FISH: Rgb = [104, 88, 68];
const FISH_PALE: Rgb = [178, 152, 108];
const FISH_DARK: Rgb = [44, 38, 36];
const FISH_BLUE: Rgb = [84, 142, 198];

/** The gardener fish from above, its head to the right: short, thick, dark, with a blue line at its fins. */
const gardener: Painter = shrunk(
  figure({
    width: 690,
    height: 360,
    seed: 2481,
    steep: 1.9,
    brush: 1,
    stroke: 0.6,
    crisp: 0.6,
    rim: 0.26,
    keep: (x, y) => (Math.abs(y - 180) > 84 ? 0.78 : x < 140 ? 0.86 : 1),
    build(relief) {
      const mid = 180;
      const fin =
        (cx: number, cy: number, rays: number) =>
        (x: number, y: number, deep: number, out: Colour): number => {
          const angle = Math.atan2(y - cy, x - cx);
          const ray = Math.sin(angle * rays);
          setTo(out, [138, 118, 82]);
          blend(out, FISH_DARK, ease(0, 1, ray) * 0.55);
          blend(out, FISH_PALE, ease(0.2, 1, -ray) * 0.3);
          blend(out, FISH_BLUE, (1 - ease(0.1, 0.34, deep)) * 0.5);
          return ray * 0.8;
        };
      // Side fins, held out to steer, and the tail, edge on and spread a little.
      for (const side of [-1, 1]) {
        addShape(
          relief,
          (ctx) => {
            ctx.beginPath();
            ctx.moveTo(462, mid + side * 52);
            ctx.quadraticCurveTo(424, mid + side * 146, 336, mid + side * 152);
            ctx.quadraticCurveTo(346, mid + side * 92, 384, mid + side * 52);
            ctx.closePath();
            ctx.fill();
          },
          { base: 1, high: 5, round: 12 },
          fin(450, mid + side * 50, 34),
          (x, y) => Math.atan2(y - mid - side * 50, x - 450),
        );
      }
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          ctx.moveTo(176, mid - 11);
          ctx.quadraticCurveTo(96, mid - 16, 34, mid - 36);
          ctx.quadraticCurveTo(56, mid, 34, mid + 36);
          ctx.quadraticCurveTo(96, mid + 16, 176, mid + 11);
          ctx.closePath();
          ctx.fill();
        },
        { base: 1, high: 8, round: 14 },
        fin(200, mid, 90),
        (x, y) => Math.atan2(y - mid, x - 200),
      );
      spindle(
        relief,
        [
          [140, 11],
          [190, 26],
          [270, 55],
          [370, 77],
          [450, 80],
          [525, 68],
          [578, 47],
          [606, 25],
          [619, 0],
        ],
        mid,
        62,
        (u, v, x, y, out) => {
          const mottled = layered(x / 40, y / 30, 2483, 3);
          setTo(out, FISH);
          blend(
            out,
            FISH_PALE,
            ease(0.35, 0.95, Math.abs(v)) * 0.42 + ease(0, 0.5, mottled) * 0.22,
          );
          blend(out, FISH_DARK, (1 - ease(0.1, 0.62, Math.abs(v))) * 0.5);
          blend(out, FISH_DARK, ease(0, 0.5, -mottled) * 0.35);
          let lift = mottled * 2;
          // Scales in rows, each with a dark rear edge. None on the snout.
          const row = (y - mid) / 15;
          const line = Math.floor(row);
          const place = (x + (line % 2 === 0 ? 0 : 11)) / 22;
          const across = row - line - 0.5;
          const part = place - Math.floor(place) + across * across * 1.3;
          const scaled = 1 - ease(0.78, 0.86, u);
          const edge = (1 - ease(0.03, 0.26, part)) * scaled;
          blend(out, FISH_DARK, edge * 0.62);
          blend(out, FISH_PALE, ease(0.3, 0.8, part) * (1 - ease(0.8, 1, part)) * scaled * 0.26);
          lift -= edge * 2.4;
          // Small blue marks about the head.
          const spot = noise(x / 11, y / 11, 2485);
          blend(out, FISH_BLUE, ease(0.36, 0.56, spot) * ease(0.76, 0.86, u) * 0.75);
          // The fin along its back, folded, edged in blue.
          const back =
            Math.abs(y - mid) / (9.5 * Math.sin(Math.PI * clamp((u - 0.12) / 0.6)) + 0.5);
          if (u > 0.12 && u < 0.72 && back < 1) {
            setTo(out, FISH_DARK);
            blend(out, FISH_BLUE, (1 - ease(0.1, 0.45, back)) * 0.8);
            lift += (1 - back * back) * 9 + Math.sin(x / 5) * 0.9;
          }
          return lift;
        },
      );
    },
    over(ctx) {
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(206,176,104,0.95)';
        ctx.beginPath();
        ctx.arc(546, 180 + side * 44, 16, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(16,16,20,1)';
        ctx.beginPath();
        ctx.arc(549, 180 + side * 47, 9.5, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,240,232,0.75)';
        ctx.beginPath();
        ctx.arc(545, 180 + side * 47 - 4, 2.6, 0, TAU);
        ctx.fill();
      }
    },
  }),
  230,
);

// --------------------------------------------------------------- the lobster

const LOBSTER: Rgb = [138, 66, 46];
const LOBSTER_PALE: Rgb = [220, 154, 108];
const LOBSTER_DARK: Rgb = [58, 26, 28];

/** Its shell: hard, speckled pale, darker in its hollows. */
const shellTone = (x: number, y: number, seed: number, out: Colour): number => {
  const mottled = layered(x / 24, y / 24, seed, 3);
  const speck = noise(x / 4.2, y / 4.2, seed + 3);
  setTo(out, LOBSTER);
  blend(out, LOBSTER_DARK, ease(0, 0.55, -mottled) * 0.5);
  blend(out, [176, 92, 58], ease(0, 0.5, mottled) * 0.45);
  blend(out, LOBSTER_PALE, ease(0.3, 0.6, speck) * 0.55);
  return mottled * 1.6 + speck * 0.5;
};

const legSkin =
  (seed: number, joints: readonly number[]): Skin =>
  (along, round, radius, _height, out) => {
    const lift = shellTone(along, round * 30, seed, out);
    let pinch = 0;
    for (const joint of joints) {
      const near = 1 - ease(2, 11, Math.abs(along - joint));
      blend(out, LOBSTER_PALE, near * 0.75);
      pinch = Math.max(pinch, near);
    }
    blend(out, LOBSTER_DARK, ease(0.6, 1, Math.abs(round)) * 0.4);
    return lift * 0.4 + radius * pinch * 0.18;
  };

/**
 * A hole under a slab, and in it the front of a spiny lobster, facing right.
 * Its antennae are pictures of their own.
 */
const lobster: Painter = shrunk(
  {
    width: 960,
    height: 760,
    paint(ctx) {
      const [w, h] = [960, 760];
      const mid = h / 2;
      const random = seededRandom(2491);
      const slab = makeRelief(w, h);
      addStone(slab, {
        x: 328,
        y: mid,
        r: 278,
        squash: 1,
        turn: 0.3,
        high: 96,
        lift: 0,
        tone: LAVA_WARM,
        seed: 2493,
        skin: LAVA,
      });
      encrust(slab, 2495, 1.6, (x) => ease(200, 480, x) * 0.3 - 0.24, 0.7);
      const mouth = (x: number, y: number): number => {
        const angle = Math.atan2(y - mid, x - 464);
        const uneven = layered(Math.cos(angle) * 1.5, Math.sin(angle) * 1.5, 2497, 2) * 0.16;
        return 1 - ease(0.78, 1.04, Math.hypot((x - 464) / 196, (y - mid) / 212) + uneven);
      };
      const slabLit = lightUp(slab, DAY);
      shadeOnBed(ctx, slab, slabLit, 0.65, 2491);
      const [hole, holeCtx] = sheetOf(w, h);
      const image = holeCtx.createImageData(w, h);
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          image.data[i] = 9;
          image.data[i + 1] = 10;
          image.data[i + 2] = 15;
          image.data[i + 3] = 250 * mouth(x, y);
        }
      }
      holeCtx.putImageData(image, 0, 0);
      ctx.drawImage(hole, 0, 0);
      dim(slabLit, w, (x, y) => 1 - mouth(x, y) * 0.97);
      layDown(ctx, random, slab, slabLit, ROCK_PASSES, 2491, undefined, false);

      const body = makeRelief(w, h);
      for (const [x, y, r] of [
        [600, mid - 250, 40],
        [650, mid + 254, 46],
        [552, mid + 294, 30],
        [690, mid - 222, 22],
        [716, mid + 214, 20],
      ] as const) {
        addStone(body, {
          x,
          y,
          r,
          squash: 0.8,
          turn: random() * 3,
          high: r * 0.7,
          lift: 0,
          tone: random() < 0.5 ? LAVA_GREY : LAVA_WARM,
          seed: 2500 + r,
          skin: LAVA,
        });
      }
      encrust(body, 2503, 1, () => -0.02, 0.7);
      // Its legs reach over the sill, two a side.
      for (const side of [-1, 1]) {
        for (const [from, out, wide] of [
          [58, 74, 10],
          [82, 52, 9],
        ] as const) {
          const line = lineOf(
            limb(
              [472, mid + side * from, 20, wide],
              [562, mid + side * (from + 62), 30, wide * 0.92],
              [612 + out * 1.2, mid + side * (from + 72), 20, wide * 0.66],
              [676 + out * 1.2, mid + side * (from + 34), 4, wide * 0.3],
            ),
            40,
          );
          addTube(body, line, legSkin(2510 + from + side, [70, 158]));
        }
      }
      // The front of its shell, covered in spines that point forward.
      const spines: { x: number; y: number; r: number }[] = [];
      for (let tries = 0; tries < 700 && spines.length < 58; tries++) {
        const one = {
          x: 396 + random() * 246,
          y: mid + (random() - 0.5) * 168,
          r: 5 + random() * 5,
        };
        if (spines.every((other) => Math.hypot(other.x - one.x, other.y - one.y) > 21)) {
          spines.push(one);
        }
      }
      addShape(
        body,
        (sheet) => {
          sheet.beginPath();
          sheet.moveTo(350, mid - 82);
          sheet.bezierCurveTo(440, mid - 104, 560, mid - 104, 620, mid - 70);
          sheet.quadraticCurveTo(664, mid - 40, 664, mid);
          sheet.quadraticCurveTo(664, mid + 40, 620, mid + 70);
          sheet.bezierCurveTo(560, mid + 104, 440, mid + 104, 350, mid + 82);
          sheet.closePath();
          sheet.fill();
        },
        { base: 16, high: 52, round: 78 },
        (x, y, deep, out) => {
          let lift = shellTone(x, y, 2520, out);
          blend(out, LOBSTER_DARK, (1 - ease(0, 0.25, deep)) * 0.45);
          // The groove across its neck, bowed.
          const groove = 1 - ease(2, 9, Math.abs(x - 452 + Math.pow((y - mid) / 80, 2) * 34));
          blend(out, LOBSTER_DARK, groove * 0.6);
          lift -= groove * 6;
          for (const spine of spines) {
            const along = (x - spine.x) / (spine.r * 2.6);
            const across = Math.abs(y - spine.y) / spine.r;
            if (along < -0.6 || along > 1 || across > 1) continue;
            const wide = along < 0 ? 1 - along * along * 2.4 : 1 - along;
            const part = clamp(wide - across);
            if (part <= 0) continue;
            blend(out, LOBSTER_PALE, ease(0, 0.5, part) * (0.45 + 0.4 * ease(0, 1, along)));
            lift += ease(0, 0.7, part) * spine.r * (1 + clamp(along));
          }
          return lift;
        },
        () => 0,
      );
      for (const side of [-1, 1]) {
        // The thick base of each antenna, with its spines: what it rasps with.
        addTube(
          body,
          lineOf(
            limb(
              [592, mid + side * 44, 44, 23],
              [628, mid + side * 54, 44, 22],
              [670, mid + side * 64, 38, 16],
            ),
            16,
          ),
          (along, round, radius, _height, out) => {
            const lift = shellTone(along * 1.3, round * 40 + side * 50, 2530, out);
            const ring = 1 - ease(1, 6, Math.abs(along - 40));
            const knob = ease(0.3, 0.6, noise(along / 9, round * 3, 2533));
            blend(out, LOBSTER_DARK, ring * 0.65);
            blend(out, LOBSTER_PALE, knob * 0.7);
            return lift * 0.4 - ring * 3 + knob * radius * 0.2;
          },
        );
        // The horn over each eye.
        addTube(
          body,
          lineOf(
            limb(
              [622, mid + side * 10, 62, 10],
              [664, mid + side * 22, 70, 8],
              [708, mid + side * 18, 74, 2],
            ),
            16,
          ),
          (along, _round, _radius, _height, out) => {
            setTo(out, LOBSTER);
            blend(out, LOBSTER_PALE, 0.25 + ease(0, 90, along) * 0.6);
            return 0;
          },
        );
      }
      const lit = lightUp(body, { ...DAY, reach: 40, steep: 1.2 });
      const [under, underCtx] = sheetOf(w, h);
      shadeOnBed(underCtx, body, lit, 0.5, 2535, (x) => ease(560, 640, x));
      ctx.drawImage(under, 0, 0);
      // The back of it is lost in the dark.
      dim(lit, w, (x) => 0.06 + 0.94 * ease(390, 610, x));
      layDown(
        ctx,
        random,
        body,
        lit,
        [
          { size: 8, length: 1.6, gap: 0.55, alpha: 0.45, stray: 0.08 },
          { size: 3.6, length: 1.6, gap: 0.7, alpha: 0.5, stray: 0.08, where: 8 },
          { size: 1.8, length: 1.7, gap: 0.9, alpha: 0.65, stray: 0.09, where: 11 },
        ],
        2535,
        undefined,
        false,
      );
      for (const side of [-1, 1]) {
        ctx.fillStyle = 'rgba(16,13,18,1)';
        ctx.beginPath();
        ctx.arc(658, mid + side * 34, 10, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(240,240,235,0.85)';
        ctx.beginPath();
        ctx.arc(655, mid + side * 34 - 3.4, 2.8, 0, TAU);
        ctx.fill();
      }
    },
  },
  480,
);

/** One antenna: stiff, ringed, longer than the body it belongs to. Its base is at the left. */
const antenna: Painter = shrunk(
  figure({
    width: 1240,
    height: 60,
    seed: 2541,
    steep: 1.8,
    brush: 0.6,
    stroke: 0.5,
    crisp: 0.75,
    rim: 0.2,
    wander: 0.08,
    build(relief) {
      const line: TubePoint[] = Array.from({ length: 60 }, (_, index) => {
        const t = index / 59;
        return {
          x: 16 + t * 1206,
          y: 26 + 10 * Math.sin(t * Math.PI),
          z: 4,
          r: 12 * Math.pow(1 - t, 0.8) + 1.7,
        };
      });
      addTube(relief, line, (along, round, radius, _height, out) => {
        const ring = Math.sin((along / 26) * TAU);
        const band = Math.sin((along / 118) * TAU + noise(along / 90, 0.5, 2543) * 2);
        setTo(out, [128, 60, 44]);
        blend(out, LOBSTER_PALE, ease(0.1, 0.7, band) * 0.6);
        blend(out, LOBSTER_DARK, ease(0.35, 1, ring) * 0.6 + ease(0.55, 1, Math.abs(round)) * 0.3);
        return radius * ring * -0.07;
      });
    },
  }),
  620,
);

// --------------------------------------------------------------- the octopus

const SKIN: Rgb = [148, 92, 76];
const SKIN_PALE: Rgb = [224, 188, 164];
const SKIN_DARK: Rgb = [78, 42, 42];

/** The skin of an octopus: soft, all small rises and pale spots, darker in its folds. */
const octopusTone = (x: number, y: number, seed: number, out: Colour): number => {
  const broad = layered(x / 70, y / 34, seed, 3);
  const rise = noise(x / 11, y / 11, seed + 3);
  const fine = noise(x / 4, y / 4, seed + 5);
  setTo(out, SKIN);
  blend(out, [168, 104, 80], ease(0, 0.5, broad) * 0.45);
  blend(out, SKIN_DARK, ease(0, 0.5, -broad) * 0.55 + ease(0.1, 0.6, -rise) * 0.35);
  blend(out, SKIN_PALE, ease(0.25, 0.65, rise) * 0.55 + ease(0.35, 0.7, fine) * 0.2);
  return ease(0, 0.7, rise) * 2.2 + fine * 0.5;
};

/** An octopus's arm laid out straight, its base at the left: skin above, a row of suckers along each edge. */
const arm: Painter = figure({
  width: 1000,
  height: 150,
  seed: 2501,
  steep: 1.8,
  brush: 0.9,
  stroke: 0.7,
  crisp: 0.55,
  rim: 0.26,
  wander: 0.2,
  build(relief) {
    const mid = 75;
    const wide = (t: number): number => 96 * Math.pow(1 - t, 0.85) + 7;
    // The suckers show past each edge, smaller and closer toward the tip.
    let x = 14;
    while (x < 976) {
      const t = x / 1000;
      const r = Math.max(2, wide(t) * 0.13);
      for (const side of [-1, 1]) {
        const y = mid + side * (wide(t) / 2 - r * 0.15);
        const cx = x;
        addShape(
          relief,
          (ctx) => {
            ctx.beginPath();
            ctx.arc(cx, y, r, 0, TAU);
            ctx.fill();
          },
          { base: 2, high: r * 0.7, round: Math.max(1, r * 0.5) },
          (px, py, _deep, out) => {
            const far = Math.hypot(px - cx, py - y - side * r * 0.2) / r;
            setTo(out, SKIN_PALE);
            blend(out, SKIN_DARK, (1 - ease(0.3, 0.55, far)) * 0.7);
            return -(1 - ease(0.2, 0.6, far)) * r * 0.7;
          },
          (px, py) => Math.atan2(py - y, px - cx) + Math.PI / 2,
        );
      }
      x += r * 2.3;
    }
    const line: TubePoint[] = Array.from({ length: 80 }, (_, index) => {
      const t = index / 79;
      return { x: 4 + t * 984, y: mid, z: 8, r: wide(t) * 0.43 };
    });
    addTube(relief, line, (along, round, radius, _height, out) => {
      const lift = octopusTone(along, round * radius, 2503, out);
      // Paler toward the suckers, in the web between them.
      blend(out, SKIN_PALE, ease(0.72, 1, Math.abs(round)) * 0.4);
      return lift * clamp(radius / 26);
    });
  },
});

/** What shows of the octopus in its den's mouth: a fold of skin and its two eyes, each a dark bar. */
const eyes: Painter = shrunk(
  figure({
    width: 520,
    height: 300,
    seed: 2511,
    steep: 1.4,
    brush: 0.9,
    stroke: 0.7,
    crisp: 0.5,
    rim: 0,
    wander: 0.2,
    keep: (x, y) => 1 - ease(0.6, 1, Math.hypot((x - 260) / 186, (y - 162) / 100)),
    build(relief) {
      const out: Colour = { r: 0, g: 0, b: 0 };
      for (let y = 0; y < 300; y++) {
        for (let x = 0; x < 520; x++) {
          const far = Math.hypot((x - 260) / 188, (y - 162) / 102);
          if (far >= 1) continue;
          const i = y * 520 + x;
          let z = 10 + 44 * Math.sqrt(1 - far * far) + octopusTone(x, y, 2513, out);
          blend(out, [26, 16, 20], ease(0.4, 1, far) * 0.85);
          for (const side of [-1, 1]) {
            const [dx, dy] = [(x - 260 - side * 72) / 50, (y - 138) / 40];
            const lid = Math.hypot(dx, dy);
            if (lid > 1.5) continue;
            // A round rise with folds about it.
            z += 34 * (1 - ease(0.4, 1.3, lid)) + Math.sin(lid * 17) * 1.6 * ease(0.7, 0.9, lid);
            blend(out, [198, 146, 108], (1 - ease(0.5, 1.2, lid)) * 0.55);
            blend(out, SKIN_DARK, ease(0.9, 1.1, lid) * (1 - ease(1.1, 1.5, lid)) * 0.55);
          }
          relief.z[i] = z;
          setColour(relief, i, out);
          relief.cover[i] = 1;
          const way = noise(x / 40, y / 40, 2515) * 3;
          relief.fx[i] = Math.cos(way);
          relief.fy[i] = Math.sin(way);
        }
      }
    },
    over(ctx) {
      for (const side of [-1, 1]) {
        const [x, y] = [260 + side * 72, 140];
        const iris = ctx.createRadialGradient(x, y - 4, 3, x, y, 28);
        iris.addColorStop(0, 'rgba(232,202,132,1)');
        iris.addColorStop(0.7, 'rgba(202,154,74,1)');
        iris.addColorStop(1, 'rgba(96,60,36,1)');
        ctx.fillStyle = iris;
        ctx.beginPath();
        ctx.ellipse(x, y, 27, 18, 0, 0, TAU);
        ctx.fill();
        // Fine flecks round the bar.
        ctx.strokeStyle = 'rgba(110,70,38,0.45)';
        ctx.lineWidth = 1.2;
        for (let index = 0; index < 22; index++) {
          const angle = (index / 22) * TAU;
          ctx.beginPath();
          ctx.moveTo(x + Math.cos(angle) * 17, y + Math.sin(angle) * 9);
          ctx.lineTo(x + Math.cos(angle) * 25, y + Math.sin(angle) * 16);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(12,10,16,1)';
        ctx.beginPath();
        ctx.ellipse(x, y, 21, 6.4, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,250,240,0.8)';
        ctx.beginPath();
        ctx.ellipse(x - 10, y - 8, 4, 2.6, -0.4, 0, TAU);
        ctx.fill();
      }
    },
  }),
  260,
);

export const REEF_ANIMALS: Readonly<Record<string, Painter>> = {
  'reef.longSpines': longSpines,
  'reef.gardener': gardener,
  'reef.lobster': lobster,
  'reef.lobster.antenna': antenna,
  'octopus.arm': arm,
  'octopus.eyes': eyes,
};
