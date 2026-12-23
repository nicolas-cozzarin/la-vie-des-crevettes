import { glow, hex, rgba, sampleCurve, type Painter, type Point, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { figure, limb, setTo, type Colour } from './figures';
import { blend, lineOf, setColour, TAU } from './kit';
import { addTube, clamp, ease, layered, noise, type Relief } from './relief';

/**
 * What lives in the Drift, painted (doc 14, "Painted files"): the larva in its
 * three shapes, the glass hopper, the bell, and the floating algae. Sizes and
 * outlines are those of `src/art/painters/drift.ts`.
 *
 * All but the algae are glass. The water shows through the middle of a clear
 * body and less through its edge, so each picture says how solid it is at
 * every pixel, and what is inside shows. The larva is never pink.
 */
const GLASS: Rgb = [198, 222, 238];
const GLASS_LIGHT: Rgb = [236, 247, 255];
const GLASS_DEEP: Rgb = [120, 156, 182];
const EYE: Rgb = [26, 30, 38];
const GUT: Rgb = [74, 78, 58];
const YOLK: Rgb = [236, 226, 176];
const PIGMENT: Rgb = [84, 78, 66];

/** The colours a clear body is painted in, and how solid it is: in the water, or over a white floor. */
interface Coat {
  glass: Rgb;
  light: Rgb;
  deep: Rgb;
  /** How much more solid than glass it is, and how firm the line of its edge. */
  solid: number;
  edge: number;
}
const CLEAR: Coat = { glass: GLASS, light: GLASS_LIGHT, deep: GLASS_DEEP, solid: 0, edge: 0.25 };
/** Over the tank's white floor a clear body shows as a grey one (T191). */
const ON_WHITE: Coat = {
  glass: [152, 180, 198],
  light: [200, 219, 230],
  deep: [70, 96, 112],
  solid: 0.1,
  edge: 0.95,
};

/** A fine curved line. */
function hair(
  ctx: CanvasRenderingContext2D,
  from: Point,
  angle: number,
  long: number,
  curl: number,
): void {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(
    from.x + Math.cos(angle) * long * 0.55,
    from.y + Math.sin(angle) * long * 0.55,
    from.x + Math.cos(angle + curl) * long,
    from.y + Math.sin(angle + curl) * long,
  );
  ctx.stroke();
}

interface Oar {
  x: number;
  y: number;
  angle: number;
  length: number;
  /** How far its middle bends aside, in radians. */
  bend: number;
  /** The bristles at its end. */
  hairs: number;
  thick?: number;
}

const endOf = (oar: Oar): Point => ({
  x: oar.x + Math.cos(oar.angle) * oar.length,
  y: oar.y + Math.sin(oar.angle) * oar.length,
});

/** The bristles of swimming limbs: long and fine, along both sides of the outer half, like a feather. */
function bristles(ctx: CanvasRenderingContext2D, oars: readonly Oar[], coat: Coat): void {
  ctx.save();
  ctx.lineCap = 'round';
  for (const oar of oars) {
    const end = endOf(oar);
    const each = (index: number, side: number): void => {
      const back = index / oar.hairs;
      const from = {
        x: end.x - Math.cos(oar.angle) * oar.length * 0.5 * back,
        y: end.y - Math.sin(oar.angle) * oar.length * 0.5 * back,
      };
      const long = oar.length * (0.5 - back * 0.16);
      const angle = oar.angle + side * (0.1 + back * 0.5);
      ctx.strokeStyle = rgba(coat.light, 0.5);
      ctx.lineWidth = 0.7;
      hair(ctx, from, angle, long, side * 0.12);
      // Each bristle is a feather itself: finer hairs blur its edges.
      ctx.strokeStyle = rgba(coat.light, 0.1);
      ctx.lineWidth = 2.8;
      hair(ctx, from, angle, long * 0.9, side * 0.12);
    };
    for (let index = 0; index < oar.hairs; index++) for (const side of [-1, 1]) each(index, side);
  }
  ctx.restore();
}

/** The limbs themselves: thin clear stalks, with a joint partway. */
function stalks(relief: Relief, oars: readonly Oar[], coat: Coat): void {
  for (const oar of oars) {
    const end = endOf(oar);
    const mid = {
      x: oar.x + Math.cos(oar.angle + oar.bend) * oar.length * 0.55,
      y: oar.y + Math.sin(oar.angle + oar.bend) * oar.length * 0.55,
    };
    const thick = oar.thick ?? 1.9;
    addTube(
      relief,
      lineOf(
        limb(
          [oar.x, oar.y, 0, thick],
          [mid.x, mid.y, 1, thick * 0.8],
          [end.x, end.y, 0, thick * 0.45],
        ),
        24,
      ),
      (along, round, _radius, _height, out) => {
        setTo(out, coat.glass);
        blend(out, coat.light, 0.35 + (1 - ease(0, 0.8, Math.abs(round))) * 0.5);
        const joint = 1 - ease(0.8, 2.2, Math.abs((along % 11) - 5.5));
        blend(out, coat.deep, joint * 0.3);
        return 0;
      },
    );
  }
}

/**
 * A long clear body along a curve. `inside` colours a spot: `t` from its front
 * (0) to its end (1), `v` across it (-1 to 1). It returns how solid it is there.
 */
function clearBody(
  relief: Relief,
  solid: Float32Array,
  spine: readonly Point[],
  widthAt: (t: number) => number,
  coat: Coat,
  inside: (t: number, v: number, x: number, y: number, out: Colour) => number,
): void {
  const { w, h } = relief;
  const out: Colour = { r: 0, g: 0, b: 0 };
  const last = spine.length - 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let near = Infinity;
      let t = 0;
      let off = 0;
      let turn = 0;
      for (let index = 0; index < last; index++) {
        const a = spine[index] as Point;
        const b = spine[index + 1] as Point;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const long = Math.hypot(dx, dy) || 1;
        const share = clamp(((x + 0.5 - a.x) * dx + (y + 0.5 - a.y) * dy) / (long * long));
        const px = x + 0.5 - a.x - dx * share;
        const py = y + 0.5 - a.y - dy * share;
        const far = Math.hypot(px, py);
        if (far >= near) continue;
        near = far;
        t = (index + share) / last;
        off = Math.sign(dx * py - dy * px) * far;
        turn = Math.atan2(dy, dx);
      }
      const half = widthAt(t) / 2;
      if (near > half + 0.4) continue;
      const v = clamp(off / Math.max(1, half), -1, 1);
      const i = y * w + x;
      const round = Math.sqrt(Math.max(0, 1 - v * v));
      setTo(out, coat.glass);
      // Light gathers in the thin edge of a clear body, just inside a darker line.
      blend(out, coat.light, ease(0.5, 0.86, Math.abs(v)) * 0.6);
      blend(out, coat.deep, ease(0.84, 1, Math.abs(v)) * coat.edge);
      const inner = inside(t, v, x, y, out);
      solid[i] = clamp(Math.max(0.56 + ease(0.45, 0.95, Math.abs(v)) * 0.34, inner) + coat.solid);
      relief.z[i] = 8 + round * half * 0.7;
      setColour(relief, i, out);
      relief.cover[i] = 1;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
}

/** A dark eye, with the light that catches it. */
function eye(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  const fill = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  fill.addColorStop(0, rgba([72, 80, 92], 0.98));
  fill.addColorStop(0.5, rgba(EYE, 0.98));
  fill.addColorStop(1, rgba(EYE, 0.9));
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
  ctx.fillStyle = rgba([235, 242, 244], 0.8);
  ctx.beginPath();
  ctx.arc(x - r * 0.32, y - r * 0.35, r * 0.2, 0, TAU);
  ctx.fill();
}

/** Small brown stars of pigment, the only colour a larva's skin has. */
function stars(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  places: readonly Point[],
): void {
  for (const place of places) {
    const x = place.x + (random() - 0.5) * 3;
    const y = place.y + (random() - 0.5) * 3;
    ctx.strokeStyle = rgba(PIGMENT, 0.5);
    ctx.lineWidth = 0.8;
    ctx.lineCap = 'round';
    for (let arm = 0; arm < 5; arm++) {
      const angle = (arm / 5) * TAU + random();
      hair(ctx, { x, y }, angle, 1.4 + random() * 1.8, 0.4);
    }
  }
}

const LIT = { steep: 3, relief: 0.35, brush: 0.55, stroke: 0.8, crisp: 0.62, rim: 0.02 } as const;

/** How solid a picture is: as its body says, and the limbs nearly whole. */
const kept =
  (solid: Float32Array, width: number, limbs: number) =>
  (x: number, y: number): number => {
    const at = solid[y * width + x] as number;
    return at > 0 ? at : limbs;
  };

// ------------------------------------------------------------------- the larva

/** The first shape: an egg with yolk in it, three pairs of limbs and one eye. */
function early(): Painter {
  const w = 200;
  const h = 120;
  const cx = w / 2;
  const cy = h / 2;
  const solid = new Float32Array(w * h);
  const oars = [-1, 1].flatMap((side): Oar[] => [
    // Front pair, single. Middle pair, long and forked. Rear pair, short and forked.
    { x: cx + 30, y: cy + side * 12, angle: side * 0.55, length: 40, bend: side * -0.2, hairs: 4 },
    { x: cx + 15, y: cy + side * 20, angle: side * 0.98, length: 31, bend: side * -0.25, hairs: 5 },
    { x: cx + 13, y: cy + side * 20, angle: side * 1.5, length: 28, bend: side * 0.2, hairs: 5 },
    { x: cx - 6, y: cy + side * 22, angle: side * 1.95, length: 25, bend: side * 0.2, hairs: 4 },
    { x: cx - 9, y: cy + side * 21, angle: side * 2.4, length: 25, bend: side * 0.15, hairs: 4 },
  ]);
  const spine = Array.from({ length: 40 }, (_, index) => ({
    x: cx + 48 - index * (96 / 39),
    y: cy,
  }));
  const widthAt = (t: number): number => {
    const u = 1 - 2 * t;
    return 54 * Math.sqrt(Math.max(0, 1 - u * u)) * (1 + 0.22 * u);
  };
  return figure({
    width: w,
    height: h,
    seed: 1401,
    ...LIT,
    keep: kept(solid, w, 0.82),
    under(ctx) {
      glow(ctx, cx, cy, 58, GLASS_LIGHT, 0.12);
      bristles(ctx, oars, CLEAR);
      ctx.strokeStyle = rgba(GLASS_LIGHT, 0.7);
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.5;
      for (const side of [-1, 1]) {
        hair(ctx, { x: cx - 43, y: cy + side * 5 }, Math.PI - side * 0.2, 20, side * 0.16);
        hair(ctx, { x: cx - 41, y: cy + side * 9 }, Math.PI - side * 0.42, 11, side * 0.2);
      }
    },
    build(relief) {
      stalks(relief, oars, CLEAR);
      clearBody(relief, solid, spine, widthAt, CLEAR, (t, v, x, y, out) => {
        // Yolk, in drops: the larva lives on it for its first hours.
        const far = Math.hypot((x - cx + 8) / 33, (y - cy) / 17);
        const drops = layered(x / 8, y / 8, 1403, 2);
        const yolk = 1 - ease(0.55, 1.05, far + drops * 0.35);
        blend(out, YOLK, yolk * 0.8);
        blend(out, [252, 247, 220], yolk * ease(0.1, 0.45, drops) * 0.6);
        blend(out, [170, 158, 112], yolk * ease(0.05, 0.4, -drops) * 0.35);
        // Muscles run from the middle to the root of each limb.
        const muscle = ease(0.2, 0.6, Math.abs(v)) * (1 - ease(0.55, 0.75, t)) * ease(0.1, 0.25, t);
        blend(out, GLASS_LIGHT, muscle * ease(0.1, 0.5, Math.sin(t * 46)) * 0.35);
        return yolk * 0.88;
      });
    },
    over(ctx, random) {
      eye(ctx, cx + 32, cy, 4.6);
      stars(ctx, random, [
        { x: cx + 18, y: cy - 15 },
        { x: cx + 18, y: cy + 15 },
        { x: cx - 32, y: cy },
      ]);
    },
  });
}

/** What shows inside a clear tail: blocks of muscle, one to a ring, and the gut along the middle. */
function tailInside(
  t: number,
  v: number,
  from: number,
  rings: number,
  coat: Coat,
  out: Colour,
): number {
  if (t < from) return 0;
  const at = ((t - from) / (1 - from)) * rings + Math.abs(v) * 0.22;
  const into = at - Math.floor(at);
  const seamed = 1 - ease(0.05, 0.16, Math.min(into, 1 - into));
  const block = Math.sin(into * Math.PI) * (1 - ease(0.6, 0.95, Math.abs(v)));
  blend(out, coat.light, block * 0.4);
  blend(out, coat.deep, seamed * 0.62);
  return 0.5 + block * 0.16 + seamed * 0.2;
}

/** The gut, seen through the body: fullest at the front, in short dark lengths behind. */
function gutInside(t: number, v: number, from: number, to: number, out: Colour): number {
  if (t < from || t > to) return 0;
  const wide = 0.3 - (t - from) * 0.12;
  const full =
    (1 - ease(wide * 0.5, wide, Math.abs(v))) * ease(-0.3, 0.1, noise(t * 13, 0.5, 1409));
  blend(out, GUT, full * 0.72);
  return full * 0.82;
}

/** The second shape: a comma. A small shield in front, a thin tail that bends, two eyes, a forked end. */
function middle(): Painter {
  const w = 200;
  const h = 120;
  const cy = h / 2 - 6;
  const solid = new Float32Array(w * h);
  const spine = sampleCurve(
    [
      { x: 168, y: cy },
      { x: 138, y: cy - 1 },
      { x: 104, y: cy + 3 },
      { x: 70, y: cy + 14 },
      { x: 42, y: cy + 30 },
    ],
    40,
  );
  const widthAt = (t: number): number => {
    if (t < 0.06) return 6 + Math.sqrt(t / 0.06) * 22;
    if (t < 0.3) return 28 - ((t - 0.06) / 0.24) * 3;
    if (t < 0.4) return 25 - ease(0.3, 0.4, t) * 13.5;
    return 11.5 - ((t - 0.4) / 0.6) * 5.5;
  };
  const end = spine[spine.length - 1] as Point;
  const before = spine[spine.length - 3] as Point;
  const away = Math.atan2(end.y - before.y, end.x - before.x);
  const oars = [-1, 1].flatMap((side): Oar[] => [
    ...Array.from({ length: 4 }, (_, index): Oar => {
      const at = spine[5 + index * 3] as Point;
      return {
        x: at.x,
        y: at.y + side * 9,
        angle: side * (1.25 + index * 0.24),
        length: 31 - index * 2.5,
        bend: side * 0.2,
        hairs: 4,
        thick: 1.8,
      };
    }),
    // Short feelers in front, and the fork of the tail.
    {
      x: 162,
      y: cy + side * 6,
      angle: side * 0.45,
      length: 26,
      bend: side * -0.2,
      hairs: 3,
      thick: 1.7,
    },
    {
      x: end.x,
      y: end.y,
      angle: away + side * 0.42,
      length: 19,
      bend: side * 0.2,
      hairs: 4,
      thick: 1.7,
    },
  ]);
  return figure({
    width: w,
    height: h,
    seed: 1411,
    ...LIT,
    keep: kept(solid, w, 0.8),
    under(ctx) {
      glow(ctx, w / 2, h / 2, 58, GLASS_LIGHT, 0.1);
      bristles(ctx, oars, CLEAR);
      ctx.strokeStyle = rgba(GLASS_LIGHT, 0.85);
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.7;
      hair(ctx, { x: 166, y: cy }, -0.05, 19, 0);
    },
    build(relief) {
      stalks(relief, oars, CLEAR);
      clearBody(relief, solid, spine, widthAt, CLEAR, (t, v, x, y, out) => {
        const tail = tailInside(t, v, 0.37, 9, CLEAR, out);
        // The shield ends in a clear rim over the first rings.
        const rim = 1 - ease(0.004, 0.018, Math.abs(t - 0.335 + v * v * 0.03));
        blend(out, GLASS_LIGHT, rim * 0.75);
        // Two pale glands beside the gut.
        const gland =
          (1 - ease(0.5, 1, Math.hypot((t - 0.19) / 0.1, (Math.abs(v) - 0.42) / 0.3))) *
          (0.7 + layered(x / 5, y / 5, 1413, 2));
        blend(out, [178, 172, 122], clamp(gland) * 0.6);
        const gut = gutInside(t, v, 0.12, 0.95, out);
        return Math.max(tail, rim * 0.85, gland * 0.75, gut);
      });
    },
    over(ctx, random) {
      eye(ctx, 158, cy - 11, 4.2);
      eye(ctx, 158, cy + 11, 4.2);
      stars(
        ctx,
        random,
        [spine[13], spine[20], spine[29]].map((point) => point as Point),
      );
    },
  });
}

/** The third shape: a shrimp in small, clear as glass. Its limbs swing with `beat`; null: it holds still. */
function late(beat: number | null, coat: Coat): Painter {
  const w = 200;
  const h = 120;
  const cy = h / 2;
  const solid = new Float32Array(w * h);
  const wave = (lag: number): number => (beat === null ? 0 : Math.sin(beat * TAU + lag));
  const sway = wave(-1) * 5;
  const spine = sampleCurve(
    [
      { x: 160, y: cy },
      { x: 126, y: cy },
      { x: 92, y: cy + 1 },
      { x: 62, y: cy + 4 + sway * 0.5 },
      { x: 44, y: cy + 8 + sway },
    ],
    40,
  );
  const widthAt = (t: number): number => {
    if (t < 0.05) return 5 + Math.sqrt(t / 0.05) * 19;
    if (t < 0.36) return 24 - ((t - 0.05) / 0.31) * 1.5;
    return 22 - ((t - 0.36) / 0.64) * 12.5;
  };
  const end = spine[spine.length - 1] as Point;
  const blade = (relief: Relief, angle: number, long: number, wide: number, from: number): void => {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const line = Array.from({ length: 14 }, (_, index) => ({
      x: end.x + dx * (from + (index / 13) * long),
      y: end.y + dy * (from + (index / 13) * long),
    }));
    clearBody(
      relief,
      solid,
      line,
      (t) => wide * 2 * Math.sqrt(Math.max(0, Math.sin((0.12 + t * 0.8) * Math.PI))),
      coat,
      (t, v, _x, _y, out) => {
        // A stiff rib along the blade, and fine ones out to its fringe.
        const rib = 1 - ease(0.05, 0.3, Math.abs(v));
        blend(out, coat.light, rib * 0.5);
        blend(out, coat.deep, ease(0.75, 1, t) * 0.3);
        return 0.52 + rib * 0.3;
      },
    );
  };
  return figure({
    width: w,
    height: h,
    seed: 1421,
    ...LIT,
    keep: kept(solid, w, 0.84),
    under(ctx) {
      glow(ctx, w / 2, cy, 58, coat.light, 0.1);
      ctx.lineCap = 'round';
      const line = coat.solid > 0 ? coat.deep : coat.light;
      for (const side of [-1, 1]) {
        // Walking legs, short, each a little after the one behind it, with a joint.
        for (let index = 0; index < 5; index++) {
          const at = spine[5 + index * 2] as Point;
          const tip = { x: at.x + 8 - index * 3 + wave(index * 0.9) * 6, y: at.y + side * 24 };
          ctx.strokeStyle = rgba(line, 0.8);
          ctx.lineWidth = 1.9;
          ctx.beginPath();
          ctx.moveTo(at.x, at.y + side * 8);
          ctx.quadraticCurveTo(at.x + 3, at.y + side * 13, at.x + 3, at.y + side * 17);
          ctx.stroke();
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(at.x + 3, at.y + side * 17);
          ctx.quadraticCurveTo(at.x + 3, at.y + side * 21, tip.x, tip.y);
          ctx.stroke();
        }
        // Swimming limbs under the tail: short soft paddles.
        for (let index = 0; index < 4; index++) {
          const at = spine[20 + index * 4] as Point;
          ctx.strokeStyle = rgba(line, 0.42);
          ctx.lineWidth = 2.4;
          const back = -5 + wave(index * 0.8 + 2) * 4;
          ctx.beginPath();
          ctx.moveTo(at.x, at.y + side * 5);
          ctx.quadraticCurveTo(at.x - 1, at.y + side * 11, at.x + back, at.y + side * (15 - index));
          ctx.stroke();
        }
        // Feelers: half the body long, swept out, a shorter pair inside.
        ctx.strokeStyle = rgba(line, 0.78);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(158, cy + side * 5);
        ctx.quadraticCurveTo(184, cy + side * 14, 176 + wave(0) * 2, cy + side * 44);
        ctx.stroke();
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(160, cy + side * 3);
        ctx.quadraticCurveTo(176, cy + side * 6, 190, cy + side * 13);
        ctx.stroke();
        // The stalks of the eyes.
        ctx.strokeStyle = rgba(line, 0.9);
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(154, cy + side * 7);
        ctx.lineTo(158, cy + side * 14);
        ctx.stroke();
        // The fringe of the tail fan.
        ctx.strokeStyle = rgba(line, 0.4);
        ctx.lineWidth = 0.7;
        for (let index = 0; index < 9; index++) {
          const angle = Math.PI - 0.22 + side * (0.1 + index * 0.075);
          const from = { x: end.x + Math.cos(angle) * 20, y: end.y + Math.sin(angle) * 20 };
          hair(ctx, from, angle, 6, 0);
        }
      }
      ctx.strokeStyle = rgba(line, 0.88);
      ctx.lineWidth = 1.9;
      hair(ctx, { x: 158, y: cy }, 0, 20, 0);
    },
    build(relief) {
      for (const side of [-1, 1]) blade(relief, Math.PI - 0.22 + side * 0.48, 22, 4.8, 1);
      blade(relief, Math.PI - 0.22, 18, 3.8, 0);
      clearBody(relief, solid, spine, widthAt, coat, (t, v, x, y, out) => {
        const tail = tailInside(t, v, 0.38, 6, coat, out);
        const rim = 1 - ease(0.005, 0.02, Math.abs(t - 0.365 + v * v * 0.04));
        blend(out, coat.light, rim * 0.7);
        const gland =
          (1 - ease(0.45, 1, Math.hypot((t - 0.21) / 0.11, v / 0.62))) *
          (0.75 + layered(x / 5, y / 5, 1423, 2));
        blend(out, [140, 136, 92], clamp(gland) * 0.55);
        const gut = gutInside(t, v, 0.16, 0.94, out);
        return Math.max(tail, rim * 0.8, gland * 0.78, gut);
      });
    },
    over(ctx, random) {
      for (const side of [-1, 1]) eye(ctx, 159, cy + side * 15, 3.8);
      const at = [12, 18, 24, 30, 36].map((index) => spine[index] as Point);
      stars(
        ctx,
        random,
        at.flatMap((point) => [
          { x: point.x, y: point.y - 5 },
          { x: point.x, y: point.y + 5 },
        ]),
      );
    },
  });
}

// ------------------------------------------------------------- the glass hopper

/** The copepod: a clear teardrop facing right, long feelers held out, one red-brown eye. */
function copepod(): Painter {
  const w = 96;
  const h = 96;
  const mid = h / 2;
  const solid = new Float32Array(w * h);
  const feeler = (side: number): Point[] =>
    sampleCurve(
      [
        { x: 60, y: mid + side * 4 },
        { x: 58, y: mid + side * 22 },
        { x: 52, y: mid + side * 38 },
        { x: 44, y: mid + side * 45 },
      ],
      24,
    );
  return figure({
    width: w,
    height: h,
    seed: 1431,
    ...LIT,
    brush: 0.4,
    keep: kept(solid, w, 0.85),
    under(ctx) {
      ctx.lineCap = 'round';
      for (const side of [-1, 1]) {
        const line = feeler(side);
        // Fine hairs all along, longest at the tips.
        ctx.strokeStyle = rgba(GLASS_LIGHT, 0.45);
        ctx.lineWidth = 0.7;
        line.forEach((point, index) => {
          if (index < 5 || index % 2 === 1) return;
          hair(ctx, point, Math.PI - side * 0.3, 3 + index * 0.22, side * 0.3);
        });
        ctx.strokeStyle = rgba(GLASS_LIGHT, 0.8);
        line.slice(1).forEach((point, index) => {
          const from = line[index] as Point;
          ctx.lineWidth = 2.2 - (index / 24) * 1.3;
          ctx.beginPath();
          ctx.moveTo(from.x, from.y);
          ctx.lineTo(point.x, point.y);
          ctx.stroke();
        });
        // Swimming legs, folded under the body.
        ctx.strokeStyle = rgba(GLASS_LIGHT, 0.4);
        ctx.lineWidth = 1.2;
        for (let index = 0; index < 3; index++) {
          hair(ctx, { x: 56 - index * 5, y: mid + side * 7 }, Math.PI - side * 0.75, 9, side * 0.3);
        }
        // The two forks of the tail, and their bristles.
        ctx.strokeStyle = rgba(GLASS_LIGHT, 0.7);
        ctx.lineWidth = 1.4;
        hair(ctx, { x: 25, y: mid }, Math.PI - side * 0.35, 8, 0);
        ctx.lineWidth = 0.7;
        for (let index = 0; index < 3; index++) {
          hair(ctx, { x: 18, y: mid + side * 2.6 }, Math.PI - side * (0.1 + index * 0.24), 11, 0);
        }
      }
    },
    build(relief) {
      const tail = [
        { x: 42, y: mid },
        { x: 24, y: mid },
      ];
      clearBody(
        relief,
        solid,
        sampleCurve(tail, 12),
        () => 4.4,
        CLEAR,
        (t, _v, _x, _y, out) => {
          const ring = 1 - ease(0.04, 0.12, Math.abs(((t * 4) % 1) - 0.5));
          blend(out, GLASS_DEEP, ring * 0.5);
          return 0.7;
        },
      );
      const line = Array.from({ length: 24 }, (_, index) => ({
        x: 67 - index * (30 / 23),
        y: mid,
      }));
      clearBody(
        relief,
        solid,
        line,
        (t) => 20 * Math.sqrt(Math.max(0, 1 - (1 - 2 * t) ** 2)) * (1 - ease(0.5, 1, t) * 0.3),
        CLEAR,
        (t, v, _x, _y, out) => {
          const ring = t > 0.4 ? 1 - ease(0.05, 0.14, Math.abs(((t * 7) % 1) - 0.5)) : 0;
          blend(out, GLASS_DEEP, ring * 0.45);
          // A drop of clear oil, and the green it has grazed.
          const oil = 1 - ease(0.6, 1, Math.hypot((t - 0.6) / 0.24, (v + 0.2) / 0.36));
          blend(out, GLASS_LIGHT, oil * 0.8);
          const gut = 1 - ease(0.5, 1, Math.hypot((t - 0.42) / 0.26, (v - 0.25) / 0.3));
          blend(out, [104, 122, 62], gut * 0.7);
          return Math.max(0.56, oil * 0.85, gut * 0.8);
        },
      );
    },
    over(ctx) {
      ctx.fillStyle = rgba([146, 62, 42], 0.95);
      ctx.beginPath();
      ctx.arc(63, mid, 2.2, 0, TAU);
      ctx.fill();
    },
  });
}

// -------------------------------------------------------------------- the bell

/** A small jelly from above: a clear dome, four canals crossing, a fringe of threads. */
const bell: Painter = {
  width: 256,
  height: 256,
  paint(ctx, w, h) {
    const random = seededRandom(1441);
    const c = w / 2;
    const radius = 92;
    ctx.lineCap = 'round';
    // The threads, each from a small bulb on the rim, fine and curled.
    const threads = Array.from({ length: 40 }, (_, index) => ({
      angle: (index / 40) * TAU + (random() - 0.5) * 0.06,
      long: 12 + random() * 22,
      curl: (random() - 0.5) * 1.5,
    }));
    for (const { angle, long, curl } of threads) {
      const from = { x: c + Math.cos(angle) * radius, y: c + Math.sin(angle) * radius };
      ctx.strokeStyle = rgba(GLASS_LIGHT, 0.12);
      ctx.lineWidth = 2.6;
      hair(ctx, from, angle, long, curl);
      ctx.strokeStyle = rgba(GLASS_LIGHT, 0.42);
      ctx.lineWidth = 0.9;
      hair(ctx, from, angle, long, curl);
    }
    const image = ctx.getImageData(0, 0, w, h);
    const { data } = image;
    const out: Colour = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const dx = x + 0.5 - c;
        const dy = y + 0.5 - c;
        const angle = Math.atan2(dy, dx);
        const ax = Math.cos(angle);
        const ay = Math.sin(angle);
        const edge = radius * (1 + noise(ax * 1.6, ay * 1.6, 1443) * 0.018);
        const far = Math.hypot(dx, dy) / edge;
        if (far > 1.012) continue;
        const cloud = layered(x / 42, y / 42, 1445, 3);
        // Muscle in fine rings near the rim, and faint ones running in.
        const rings = Math.sin(far * 150 + noise(ax * 3, ay * 3, 1447) * 3) * ease(0.55, 0.8, far);
        const rays = noise(ax * 26, ay * 26, 1449) * ease(0.25, 0.7, far);
        // The four canals, a little crooked, the ring that joins them, and the swelling on each.
        const wander = noise(far * 3, Math.round(((angle - 0.3) / TAU) * 4), 1451) * 0.045;
        const turn = ((((((angle - 0.3 - wander) / TAU) * 4) % 1) + 1.5) % 1) - 0.5;
        const aside = Math.abs(turn) * (TAU / 4) * far * radius;
        const canal =
          (1 - ease(0.8, 2.6, aside)) * ease(0.08, 0.16, far) * (1 - ease(0.93, 0.95, far));
        const ring = 1 - ease(0.008, 0.024, Math.abs(far - 0.935));
        const folds = 0.8 + noise(x / 4, y / 4, 1453) * 0.5;
        const swell = (1 - ease(0.55, 1, Math.hypot(aside / 8.5, (far - 0.52) / 0.17))) * folds;
        // The mouth, four soft lobes.
        const lobes = 0.13 + 0.05 * Math.cos((angle - 0.3) * 4);
        const mouth = (1 - ease(lobes * 0.6, lobes, far)) * (0.8 + cloud * 0.6);
        const rim = ease(0.84, 0.985, far) * (1 - ease(0.99, 1.012, far));
        // Light from above falls on the upper left of the dome, and through it to the lower right.
        const side = (-dx - dy) / (Math.SQRT2 * radius);
        const lamp =
          ease(0.45, 0.8, side) * (1 - ease(0.72, 0.93, far)) * ease(-0.25, 0.35, cloud + 0.1);
        const through = ease(0.35, 0.85, -side) * ease(0.6, 0.95, far);
        setTo(out, [176, 204, 208]);
        blend(
          out,
          GLASS_LIGHT,
          clamp(rim * 0.5 + lamp * 0.7 + canal * 0.5 + through * 0.3 + mouth * 0.5),
        );
        blend(out, [214, 226, 196], clamp(swell) * 0.6);
        blend(out, GLASS_DEEP, ease(0.955, 1, far) * 0.4);
        const alpha =
          (0.1 +
            ease(0.2, 0.9, far) * 0.13 +
            cloud * 0.07 +
            rings * 0.035 +
            rays * 0.07 +
            rim * 0.4 +
            lamp * 0.2 +
            through * 0.14 +
            canal * 0.36 +
            ring * 0.3 +
            clamp(swell) * 0.36 +
            clamp(mouth) * 0.5) *
          (1 - ease(0.995, 1.012, far));
        const o = (y * w + x) * 4;
        const a = clamp(alpha, 0, 0.9);
        const under = ((data[o + 3] as number) / 255) * (1 - a);
        const all = a + under;
        if (all <= 0) continue;
        data[o] = (out.r * 255 * a + (data[o] as number) * under) / all;
        data[o + 1] = (out.g * 255 * a + (data[o + 1] as number) * under) / all;
        data[o + 2] = (out.b * 255 * a + (data[o + 2] as number) * under) / all;
        data[o + 3] = all * 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    for (const { angle } of threads) {
      ctx.fillStyle = rgba([226, 234, 214], 0.6);
      ctx.beginPath();
      ctx.arc(c + Math.cos(angle) * 91, c + Math.sin(angle) * 91, 1.7, 0, TAU);
      ctx.fill();
    }
  },
};

// ------------------------------------------------------------------- the algae

const MOTE = hex('#9BE564');
const MOTE_LIGHT: Rgb = [226, 250, 188];
const MOTE_DARK: Rgb = [70, 138, 44];

/** One living cell: a clear wall, green bodies packed inside, light through its edge. */
function cell(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  x: number,
  y: number,
  rx: number,
  ry: number,
  turn: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, TAU);
  const fill = ctx.createRadialGradient(-rx * 0.3, -ry * 0.35, rx * 0.1, 0, 0, Math.max(rx, ry));
  fill.addColorStop(0, rgba([188, 238, 132], 0.95));
  fill.addColorStop(0.65, rgba(MOTE, 0.9));
  fill.addColorStop(1, rgba([112, 186, 72], 0.9));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let index = 0; index < 11; index++) {
    const angle = random() * TAU;
    const far = Math.sqrt(random()) * 0.8;
    ctx.fillStyle = rgba(index % 3 === 0 ? MOTE_LIGHT : MOTE_DARK, index % 3 === 0 ? 0.4 : 0.42);
    ctx.beginPath();
    ctx.ellipse(
      Math.cos(angle) * rx * far,
      Math.sin(angle) * ry * far,
      rx * (0.16 + random() * 0.14),
      ry * (0.12 + random() * 0.1),
      random() * TAU,
      0,
      TAU,
    );
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = rgba(MOTE_LIGHT, 0.8);
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx - 0.3, ry - 0.3, 0, 0, TAU);
  ctx.stroke();
  ctx.fillStyle = rgba([246, 255, 232], 0.75);
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.4, rx * 0.2, ry * 0.13, -0.6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

/** Floating algae: a single cell, a chain of cells, a round glass box seen from above. */
function mote(kind: 'bead' | 'chain' | 'disc'): Painter {
  return {
    width: 64,
    height: 64,
    paint(ctx) {
      const random = seededRandom(kind === 'bead' ? 1461 : kind === 'chain' ? 1463 : 1465);
      const c = 32;
      glow(ctx, c, c, 30, MOTE, 0.34);
      ctx.lineCap = 'round';
      if (kind === 'bead') {
        cell(ctx, random, c, c, 9.6, 9, 0.3);
      } else if (kind === 'chain') {
        const cellsAt = [0, 1, 2, 3].map((index) => {
          const t = index / 3 - 0.5;
          return { x: c + t * 36, y: c + 7 * Math.sin(t * 2.4) - 1, t };
        });
        // Fine clear threads hold the chain together and slow its fall.
        ctx.strokeStyle = rgba(MOTE_LIGHT, 0.5);
        ctx.lineWidth = 0.8;
        for (const { x, y, t } of cellsAt) {
          for (const side of [-1, 1]) hair(ctx, { x, y }, side * (1.35 - t * 0.7), 15, side * 0.3);
        }
        for (const { x, y, t } of cellsAt)
          cell(ctx, random, x, y, 5.4, 6.6 - Math.abs(t) * 1.6, t * 1.1);
      } else {
        ctx.fillStyle = rgba([128, 200, 84], 0.62);
        ctx.beginPath();
        ctx.arc(c, c, 13.4, 0, TAU);
        ctx.fill();
        // Pores in rows from the middle to the wall.
        for (let row = 0; row < 26; row++) {
          const angle = (row / 26) * TAU;
          for (let at = row % 2 === 0 ? 4.4 : 7; at < 12; at += 1.9) {
            ctx.fillStyle = rgba(MOTE_LIGHT, 0.34 + at * 0.02);
            ctx.beginPath();
            ctx.arc(c + Math.cos(angle) * at, c + Math.sin(angle) * at, 0.55, 0, TAU);
            ctx.fill();
          }
        }
        for (let index = 0; index < 9; index++) {
          const angle = random() * TAU;
          const far = 3 + random() * 7;
          ctx.fillStyle = rgba(MOTE_DARK, 0.4);
          ctx.beginPath();
          ctx.ellipse(c + Math.cos(angle) * far, c + Math.sin(angle) * far, 2, 1.3, angle, 0, TAU);
          ctx.fill();
        }
        ctx.strokeStyle = rgba(MOTE_LIGHT, 0.9);
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(c, c, 13, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = rgba(MOTE_DARK, 0.45);
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.arc(c, c, 11.6, 0, TAU);
        ctx.stroke();
        cell(ctx, random, c, c, 3.4, 3.2, 0);
      }
    },
  };
}

/** The four moments of the postlarva's beat on the farm (T191). */
const beating = (name: string, coat: Coat): Record<string, Painter> =>
  Object.fromEntries([0, 1, 2, 3].map((beat) => [`${name}.${beat}`, late(beat / 4, coat)]));

/** The Drift's pictures, by the name the game asks for. The light in the water stays drawn by code. */
export const DRIFT_LIFE: Record<string, Painter> = {
  'larva.early': early(),
  'larva.mid': middle(),
  'larva.late': late(null, CLEAR),
  'drift.copepod': copepod(),
  'drift.bell': bell,
  'food.microalgae.a': mote('bead'),
  'food.microalgae.b': mote('chain'),
  'food.microalgae.c': mote('disc'),
  ...beating('farm.larva.tank', ON_WHITE),
  ...beating('farm.larva.bag', CLEAR),
};
