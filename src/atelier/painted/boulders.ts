import { sampleCurve, type Painter, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { DAY, encrust, LAVA, LAVA_DARK, LAVA_GREY, LAVA_PALE, LAVA_WARM } from './coast';
import { addShape, figure, limb, setTo, spindle, type Colour } from './figures';
import {
  algae,
  blend,
  crumbsIn,
  layDown,
  setColour,
  shadeOnBed,
  sheetOf,
  shrunk,
  TAU,
  type AlgaeTones,
} from './kit';
import { addTube, clamp, ease, layered, lightUp, makeRelief, noise } from './relief';
import { addStone, ROCK_PASSES } from './rocks';

/**
 * The boulders, painted (doc 14, "Painted files"): rocks as large as houses
 * seen from above, the ways in under them, the sea cucumber and the sand it
 * leaves, and the parrotfish asleep in its bubble.
 */
const MAT: AlgaeTones = {
  dark: [50, 58, 32],
  mid: [98, 106, 54],
  light: [158, 160, 98],
  brown: [104, 88, 54],
};

/** The top of a rock as large as a house: broad worn faces, cracks, mats of turf, sand in its hollows. */
function giant(seed: number, squash: number, turn: number, tone: Rgb): Painter {
  const size = 1430;
  return {
    width: size,
    height: size,
    paint(ctx) {
      const random = seededRandom(seed);
      const relief = makeRelief(size, size);
      const centre = size / 2;
      const r = centre * 0.84;
      addStone(relief, {
        x: centre,
        y: centre,
        r,
        squash,
        turn,
        high: r * 0.34,
        lift: 0,
        tone,
        seed,
        skin: LAVA,
      });
      const out = { r: 0, g: 0, b: 0 };
      const far = (x: number, y: number): number => Math.hypot(x - centre, y - centre) / r;
      // Knobs, holes and long cracks, larger than those of a common boulder.
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const i = y * size + x;
          if ((relief.cover[i] as number) === 0) continue;
          const inner = 1 - ease(0.8, 1, far(x, y));
          const broad = layered(x / 260, y / 260, seed + 21, 3);
          const rough = layered(x / 74, y / 74, seed + 23, 4);
          const lump = Math.abs(layered(x / 130, y / 130, seed + 25, 2));
          const dip = 1 - ease(0, 0.2, lump);
          const long = Math.abs(noise(x / 420 + rough * 0.1, y / 420 + broad * 0.2, seed + 27));
          const crack =
            (1 - ease(0, 0.016, long)) * ease(-0.2, 0.2, noise(x / 220, y / 220, seed + 29));
          const pit = ease(0.36, 0.66, noise(x / 15, y / 15, seed + 31));
          relief.z[i] =
            (relief.z[i] as number) +
            (rough * 13 + broad * 20 + ease(0, 0.45, lump) * 18 - pit * 4 - crack * 26) * inner;
          out.r = relief.r[i] as number;
          out.g = relief.g[i] as number;
          out.b = relief.b[i] as number;
          blend(out, LAVA_PALE, ease(0, 0.5, rough * 0.7 + broad * 0.5) * 0.4);
          blend(out, LAVA_DARK, dip * 0.28 + pit * 0.36 + ease(0.05, 0.6, -rough) * 0.25);
          blend(out, [24, 24, 26], crack * 0.85);
          // Sand lies where the top is hollow.
          const sand =
            ease(0.12, 0.42, -broad - rough * 0.3 + dip * 0.1) * (1 - ease(0.5, 0.8, far(x, y)));
          blend(out, [186, 174, 146], sand * (0.62 + noise(x / 5, y / 5, seed + 33) * 0.3));
          setColour(relief, i, out);
        }
      }
      encrust(relief, seed + 5, 2, (x, y) => ease(0.5, 1, far(x, y)) * 0.42 - 0.34, 0.6);
      const lit = lightUp(relief, { ...DAY, reach: 120 });
      shadeOnBed(ctx, relief, lit, 0.8, seed);
      layDown(
        ctx,
        random,
        relief,
        lit,
        [{ size: 30, length: 1.6, gap: 0.5, alpha: 0.4, stray: 0.06 }, ...ROCK_PASSES],
        seed,
        undefined,
        false,
      );
      // Turf in broad mats where the light falls.
      algae(
        ctx,
        random,
        size,
        (x, y) => {
          if ((relief.cover[Math.floor(y) * size + Math.floor(x)] as number) === 0) return 0;
          const patchy = layered(x / 120, y / 120, seed + 77, 3);
          const off = Math.hypot(x - centre + r * 0.12, y - centre + r * 0.14) / r;
          return clamp(0.42 - off * 0.62 + patchy * 1.7);
        },
        seed,
        2.1,
        0.8,
        MAT,
      );
    },
  };
}

/** A way in under a great rock, seen from above: a dark arch at its rim, opening to the right. */
const mouth: Painter = {
  width: 460,
  height: 560,
  paint(ctx) {
    const [w, h] = [460, 560];
    const mid = h / 2;
    const random = seededRandom(2621);
    // The dark comes out from under the rock and thins on the sand.
    const [hole, holeCtx] = sheetOf(w, h);
    const image = holeCtx.createImageData(w, h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const angle = Math.atan2(y - mid, x - 190);
        const uneven = layered(Math.cos(angle) * 1.6, Math.sin(angle) * 1.6, 2623, 3) * 0.12;
        const far = Math.hypot((x - 190) / 184, (y - mid) / 218) + uneven;
        const i = (y * w + x) * 4;
        image.data[i] = 6;
        image.data[i + 1] = 9;
        image.data[i + 2] = 14;
        image.data[i + 3] =
          250 * (1 - ease(0.82, 1.06, far)) * (1 - ease(215, 392, x + uneven * 90));
      }
    }
    holeCtx.putImageData(image, 0, 0);
    ctx.drawImage(hole, 0, 0);
    // The rock's lip over it, broken here and there.
    const relief = makeRelief(w, h);
    const lip = sampleCurve(
      [
        { x: 204, y: mid - 228 },
        { x: 100, y: mid - 156 },
        { x: 60, y: mid },
        { x: 100, y: mid + 156 },
        { x: 204, y: mid + 228 },
      ],
      60,
    );
    // Blocks that lean on one another along the arch, smaller toward its ends.
    for (let index = 0; index < 13; index++) {
      const t = index / 12;
      const at = lip[Math.round(t * 59)] ?? { x: 0, y: 0 };
      const next = lip[Math.min(59, Math.round(t * 59) + 2)] ?? at;
      const before = lip[Math.max(0, Math.round(t * 59) - 2)] ?? at;
      const r = 24 + 27 * Math.sin(Math.PI * t) + random() * 9;
      addStone(relief, {
        x: at.x + (random() - 0.5) * 12,
        y: at.y + (random() - 0.5) * 8,
        r,
        squash: 0.56 + random() * 0.16,
        turn: Math.atan2(next.y - before.y, next.x - before.x) + (random() - 0.5) * 0.5,
        high: r * 0.55,
        lift: 6 + (index % 3) * 5,
        tone: random() < 0.5 ? LAVA_WARM : LAVA_GREY,
        seed: 2660 + index,
        skin: LAVA,
      });
    }
    encrust(relief, 2631, 1.1, () => -0.16, 0.6);
    const lit = lightUp(relief, { ...DAY, reach: 40 });
    layDown(ctx, random, relief, lit, ROCK_PASSES.slice(1), 2633, undefined, false);
  },
};

const HIDE: Rgb = [94, 72, 56];
const HIDE_PALE: Rgb = [164, 138, 106];
const HIDE_DARK: Rgb = [44, 32, 28];
const GRAIN: Rgb = [226, 214, 186];

/** A sea cucumber from above, its mouth to the right: a thick soft roll, knobbly, dusted with sand. */
const cucumber: Painter = shrunk(
  figure({
    width: 960,
    height: 390,
    seed: 2631,
    steep: 1.6,
    brush: 1.4,
    stroke: 0.6,
    crisp: 0.5,
    rim: 0.24,
    shade: 0.5,
    wander: 0.8,
    build(relief, random) {
      const mid = 195;
      // The mouth's short branched feelers, spread on the sand.
      for (let index = 0; index < 13; index++) {
        const angle = (index / 12 - 0.5) * 2.5;
        const from = { x: 822, y: mid + Math.sin(angle) * 48 };
        const long = 62 + random() * 22;
        const tip = { x: from.x + Math.cos(angle) * long, y: from.y + Math.sin(angle) * long };
        const skin = (along: number, _r: number, radius: number, _h: number, out: Colour) => {
          setTo(out, [70, 54, 46]);
          blend(out, HIDE_PALE, ease(long * 0.4, long, along) * 0.6);
          return radius * noise(along / 6, index, 2633) * 0.3;
        };
        addTube(relief, limb([from.x, from.y, 10, 8], [tip.x, tip.y, 6, 5]), skin);
        for (let bud = 0; bud < 9; bud++) {
          const turn = angle + (bud / 8 - 0.5) * 3.4;
          const far = 9 + random() * 13;
          addTube(
            relief,
            limb(
              [tip.x, tip.y, 7, 4],
              [tip.x + Math.cos(turn) * far, tip.y + Math.sin(turn) * far, 8, 4.6],
            ),
            (_a, _r, radius, _h, out) => {
              setTo(out, HIDE);
              blend(out, HIDE_PALE, random() * 0.5);
              return radius * 0.1;
            },
          );
        }
      }
      // Its warts, in loose rows, larger along its sides.
      const warts: { x: number; y: number; r: number }[] = [];
      for (let tries = 0; tries < 9000 && warts.length < 190; tries++) {
        const y = mid + (random() - 0.5) * 164;
        const side = Math.abs(y - mid) / 82;
        const one = { x: 112 + random() * 730, y, r: 5 + random() * random() * 12 + side * 6 };
        const free = warts.every(
          (other) => Math.hypot(other.x - one.x, other.y - one.y) > (other.r + one.r) * 1.12,
        );
        if (free) warts.push(one);
      }
      spindle(
        relief,
        [
          [92, 0],
          [104, 38],
          [140, 62],
          [220, 76],
          [330, 88],
          [470, 80],
          [640, 87],
          [780, 72],
          [836, 52],
          [858, 24],
          [862, 0],
        ],
        mid,
        72,
        (_u, v, x, y, out) => {
          const mottled = layered(x / 70, y / 50, 2635, 3);
          const fine = noise(x / 5, y / 5, 2637);
          setTo(out, HIDE);
          blend(out, HIDE_DARK, ease(-0.05, 0.5, -mottled) * 0.6);
          blend(out, HIDE_PALE, ease(0, 0.5, mottled) * 0.35);
          // It folds across where it bends.
          const fold = Math.sin(x / 19 + noise(x / 70, y / 40, 2639) * 3);
          blend(out, HIDE_DARK, ease(0.6, 1, fold) * 0.3);
          let lift = mottled * 5 - ease(0.6, 1, fold) * 3 + fine;
          for (const wart of warts) {
            const far = Math.hypot(x - wart.x, y - wart.y) / wart.r;
            if (far >= 1.3) continue;
            if (far < 1) {
              const round = Math.sqrt(1 - far * far);
              blend(out, HIDE_PALE, 0.25 + round * 0.45);
              lift += round * wart.r * 0.85;
            } else blend(out, HIDE_DARK, (1.3 - far) * 1.6);
          }
          // Sand sticks to it, most of all on top.
          const grain = noise(x / 3.2, y / 3.2, 2641);
          const lies = 1 - Math.abs(v) + layered(x / 50, y / 50, 2643, 2);
          blend(out, GRAIN, ease(0.22, 0.5, grain) * ease(0.1, 0.9, lies) * 0.8);
          return lift;
        },
      );
    },
  }),
  320,
);

/** One heap of the string of sand it leaves: a short fat coil of clean pale grains. */
const sandString: Painter = shrunk(
  figure({
    width: 360,
    height: 240,
    seed: 2645,
    steep: 1.5,
    brush: 1.2,
    stroke: 0.3,
    crisp: 0.6,
    rim: 0.16,
    shade: 0.4,
    wander: 1.2,
    build(relief) {
      const line = Array.from({ length: 110 }, (_, index) => {
        const t = index / 109;
        const turn = t * TAU * 3.7;
        return {
          x: 78 + t * 204 + Math.cos(turn) * 24,
          y: 120 + Math.sin(turn) * 26 + Math.sin(t * 5) * 8,
          z: 10 + t * 26,
          r: 18 * (0.72 + 0.28 * Math.sin(Math.PI * t)) * (1 + noise(t * 13, 0.5, 2647) * 0.16),
        };
      });
      addTube(relief, line, (along, round, radius, _height, out) => {
        const grain = noise(along / 4, round * 9, 2649);
        // It breaks across, every so often.
        const joint = 1 - ease(0.03, 0.14, Math.abs(noise(along / 30, 0.7, 2651)));
        setTo(out, [212, 200, 170]);
        blend(out, [240, 232, 212], ease(0.1, 0.6, grain) * 0.7);
        blend(out, [142, 126, 98], ease(0.15, 0.6, -grain) * 0.55 + joint * 0.55);
        return radius * (grain * 0.1 - joint * 0.14);
      });
    },
  }),
  90,
);

const SCALE: Rgb = [66, 138, 138];
const SCALE_PALE: Rgb = [150, 204, 186];
const SCALE_DARK: Rgb = [30, 72, 86];
const ROSE: Rgb = [200, 124, 122];

/** A parrotfish from above, asleep, its head to the right, and the bubble of mucus it has made round it. */
const parrotfish: Painter = figure({
  width: 760,
  height: 380,
  seed: 2641,
  steep: 1.9,
  brush: 1,
  stroke: 0.6,
  crisp: 0.6,
  rim: 0.24,
  shade: 0.4,
  build(relief) {
    const mid = 190;
    const fin =
      (cx: number, cy: number, rays: number) =>
      (x: number, y: number, deep: number, out: Colour): number => {
        const ray = Math.sin(Math.atan2(y - cy, x - cx) * rays);
        setTo(out, SCALE);
        blend(out, ROSE, ease(0, 1, ray) * 0.5 + (1 - ease(0.05, 0.3, deep)) * 0.4);
        blend(out, SCALE_DARK, ease(0.1, 1, -ray) * 0.45);
        return ray * 0.6;
      };
    // Tail, folded; side fins laid back along the body.
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        ctx.moveTo(172, mid - 9);
        ctx.quadraticCurveTo(128, mid - 14, 82, mid - 28);
        ctx.quadraticCurveTo(104, mid, 82, mid + 28);
        ctx.quadraticCurveTo(128, mid + 14, 172, mid + 9);
        ctx.closePath();
        ctx.fill();
      },
      { base: 1, high: 8, round: 14 },
      fin(200, mid, 100),
      (x, y) => Math.atan2(y - mid, x - 200),
    );
    for (const side of [-1, 1]) {
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          ctx.moveTo(482, mid + side * 46);
          ctx.quadraticCurveTo(424, mid + side * 98, 354, mid + side * 93);
          ctx.quadraticCurveTo(392, mid + side * 72, 424, mid + side * 44);
          ctx.closePath();
          ctx.fill();
        },
        { base: 1, high: 7, round: 14 },
        fin(500, mid + side * 34, 40),
        (x, y) => Math.atan2(y - mid - side * 34, x - 500),
      );
    }
    spindle(
      relief,
      [
        [150, 8],
        [210, 24],
        [290, 47],
        [380, 63],
        [450, 65],
        [520, 57],
        [570, 40],
        [600, 24],
        [614, 13],
        [617, 0],
      ],
      mid,
      52,
      (u, v, x, y, out) => {
        const mottled = layered(x / 46, y / 34, 2653, 3);
        setTo(out, SCALE);
        blend(
          out,
          SCALE_DARK,
          (1 - ease(0.05, 0.6, Math.abs(v))) * 0.4 + ease(0, 0.5, -mottled) * 0.3,
        );
        blend(out, SCALE_PALE, ease(0.45, 1, Math.abs(v)) * 0.35 + ease(0, 0.5, mottled) * 0.3);
        // Large scales laid like tiles, each edged in rose.
        const row = (y - mid) / 14;
        const line = Math.floor(row);
        const place = (x + (line % 2 === 0 ? 0 : 10)) / 20;
        const across = row - line - 0.5;
        const part = place - Math.floor(place) + across * across * 1.4;
        const scaled = 1 - ease(0.72, 0.8, u);
        const edge = (1 - ease(0.05, 0.28, part)) * scaled;
        blend(out, ROSE, edge * 0.62);
        blend(out, SCALE_DARK, (1 - ease(0, 0.1, part)) * scaled * 0.5);
        blend(out, SCALE_PALE, ease(0.4, 0.75, part) * (1 - ease(0.75, 1, part)) * scaled * 0.4);
        // Bands of rose about the eye and the beak.
        const head = ease(0.72, 0.8, u);
        const band = Math.sin(Math.abs(y - mid) * 0.24 + (x - 600) * 0.05 + mottled * 1.4);
        blend(out, ROSE, ease(0.45, 0.8, band) * head * 0.75);
        // The beak: pale and hard.
        const beak = ease(603, 606, x);
        if (beak > 0) setTo(out, [224, 214, 188]);
        // The fin along its back, folded flat.
        const back = Math.abs(y - mid) / 4.6;
        let lift = mottled * 1.6 - edge * 2.2;
        if (u > 0.14 && u < 0.7 && back < 1) {
          blend(out, SCALE_DARK, 0.7);
          blend(out, ROSE, (1 - ease(0.1, 0.5, back)) * 0.5);
          lift += (1 - back * back) * 5;
        }
        return lift;
      },
    );
  },
  over(ctx, random) {
    const mid = 190;
    // Its eyes stay open, as a fish has no lids.
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(204,176,104,1)';
      ctx.beginPath();
      ctx.ellipse(542, mid + side * 42, 10, 8, side * 0.3, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(14,16,22,1)';
      ctx.beginPath();
      ctx.arc(543, mid + side * 44, 5, 0, TAU);
      ctx.fill();
    }
    // The bubble: clear, a little milky, thicker toward its rim, with folds and specks of sand.
    const image = ctx.getImageData(0, 0, 760, 380);
    const { data } = image;
    for (let y = 0; y < 380; y++) {
      for (let x = 0; x < 760; x++) {
        const angle = Math.atan2((y - mid) / 0.52, x - 370);
        const uneven = layered(Math.cos(angle) * 1.6, Math.sin(angle) * 1.6, 2655, 3) * 0.07;
        const far = Math.hypot(x - 370, (y - mid) / 0.52) / 334 + uneven;
        if (far >= 1) continue;
        const fold = Math.abs(layered(x / 150, y / 60, 2657, 3));
        const crease = 1 - ease(0, 0.05, fold);
        const rim =
          ease(0.72, 0.97, far) * 0.8 + ease(0.955, 0.975, far) * (1 - ease(0.985, 1, far)) * 0.7;
        // Where the light strikes it from the upper left, and thinner across from there.
        const shine =
          Math.pow(clamp(-(Math.cos(angle) * 0.6 + Math.sin(angle) * 0.8)), 3) *
          ease(0.6, 0.86, far) *
          (1 - ease(0.88, 0.97, far));
        const veil = clamp(0.1 + rim * 0.34 + crease * 0.13 + shine * 0.5);
        const o = (y * 760 + x) * 4;
        const under = (data[o + 3] as number) / 255;
        const alpha = veil + under * (1 - veil);
        for (const [c, tone] of [222, 236, 238].entries()) {
          data[o + c] = (tone * veil + (data[o + c] as number) * under * (1 - veil)) / alpha;
        }
        data[o + 3] = alpha * 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    for (let index = 0; index < 230; index++) {
      const angle = random() * TAU;
      const far = Math.pow(random(), 0.4) * 0.93;
      const x = 370 + Math.cos(angle) * 334 * far;
      const y = mid + Math.sin(angle) * 174 * far;
      crumbsIn(ctx, random, { x, y, w: 1, h: 1 }, 1, [GRAIN, [190, 174, 142]], [0.7, 2.2]);
    }
  },
});

export const BOULDERS: Readonly<Record<string, Painter>> = {
  'boulders.giant.a': giant(2601, 0.96, 0.6, LAVA_GREY),
  'boulders.giant.b': giant(2611, 0.92, 2.1, LAVA_WARM),
  'boulders.giant.c': giant(2617, 0.94, 1.2, [114, 104, 94]),
  'boulders.mouth': mouth,
  'boulders.seaCucumber': cucumber,
  'boulders.sandString': sandString,
  'boulders.parrotfish': parrotfish,
};
