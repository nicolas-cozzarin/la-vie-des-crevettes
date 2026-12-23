import {
  mix,
  rgba,
  sampleCurve,
  tracePath,
  type Painter,
  type Point,
  type Rgb,
} from '../../art/paint';
import { addShape, animal, corners, limb, seam, setTo, spindle, type Colour } from './animals';
import { blend, lineOf, TAU } from './kit';
import { addTube, clamp, ease, layered, noise, type Skin } from './relief';

/**
 * The animals of the lagoon, painted (doc 14, "Painted files"): the green
 * turtle, the hunting fish, the goby, the pistol shrimp and the sea star.
 * Sizes and joints are those of `src/art/painters/lagoonAnimals.ts`. None has
 * a face, and the pistol shrimp keeps its living colours.
 */

// ---------------------------------------------------------------- the turtle

const SHELL: Rgb = [90, 90, 66];
const SHELL_DARK: Rgb = [42, 42, 31];
const SHELL_LIGHT: Rgb = [140, 138, 104];
const SHELL_STREAK: Rgb = [164, 146, 98];
const SHELL_RED: Rgb = [112, 76, 48];
const FILM: Rgb = [84, 104, 52];
const FILM_BROWN: Rgb = [118, 98, 60];
const SKIN: Rgb = [78, 80, 60];
const SKIN_DARK: Rgb = [38, 40, 31];
const SKIN_PALE: Rgb = [204, 192, 148];

const CX = 430;
const CY = 360;
const HALF_LONG = 392;
const HALF_WIDE = 300;
const MARGIN = 46;

/** A point of the shell's rim, the same as in the picture the game draws. */
function rimPoint(angle: number, inset = 0): Point {
  let x = Math.cos(angle) * HALF_LONG;
  let y = Math.sin(angle) * HALF_WIDE;
  if (x < 0) {
    const back = -x / HALF_LONG;
    y *= 1 - 0.34 * Math.pow(back, 4) - 0.06 * back;
    x *= 1 + 0.03 * Math.pow(back, 3);
  } else {
    const front = x / HALF_LONG;
    x *= 1 - 0.05 * Math.pow(front, 4);
    y *= 1 - 0.04 * front;
  }
  const r = Math.hypot(x, y);
  const k = r === 0 ? 0 : Math.max(0, (r - inset) / r);
  return { x: CX + x * k, y: CY + y * k };
}

interface Plate {
  /** Where it began to grow: its rays and rings run out from here. */
  grew: Point;
  /** What decides which pixels are its own. */
  corners: readonly Point[];
  reach: number;
  low: boolean;
}

const inside = (points: readonly Point[], x: number, y: number): boolean => {
  let odd = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[i] as Point;
    const b = points[j] as Point;
    if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) odd = !odd;
  }
  return odd;
};

/** How far a point is from a plate's nearest edge. */
const edgeOf = (points: readonly Point[], x: number, y: number): number => {
  let near = 1e9;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const a = points[j] as Point;
    const b = points[i] as Point;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1));
    near = Math.min(near, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
  }
  return near;
};

/** The plates of a green turtle: five down the middle, four on each side, small ones round the rim. */
function platesOf(): { inner: Plate[]; rim: Plate[] } {
  const seamX = [326, 200, 62, -78, -216, -352].map((x) => CX + x);
  const seamHalf = [36, 66, 72, 68, 52, 20];
  const midHalf = [92, 112, 118, 108, 80];
  const midX = seamX.slice(0, 5).map((x, index) => (x + (seamX[index + 1] as number)) / 2);
  const edge = (side: number): Point[] => {
    const points: Point[] = [];
    for (let index = 0; index < 5; index++) {
      points.push({ x: seamX[index] as number, y: CY + side * (seamHalf[index] as number) });
      points.push({ x: midX[index] as number, y: CY + side * (midHalf[index] as number) });
    }
    points.push({ x: seamX[5] as number, y: CY + side * (seamHalf[5] as number) });
    return points;
  };
  const inner: Plate[] = [];
  const left = edge(-1);
  const right = edge(1);
  for (let index = 0; index < 5; index++) {
    inner.push({
      corners: [
        left[index * 2] as Point,
        left[index * 2 + 1] as Point,
        left[index * 2 + 2] as Point,
        right[index * 2 + 2] as Point,
        right[index * 2 + 1] as Point,
        right[index * 2] as Point,
      ],
      grew: { x: (midX[index] as number) - 26, y: CY + (index % 2 === 0 ? 5 : -4) },
      reach: 120,
      low: false,
    });
  }
  for (const side of [-1, 1]) {
    const line = edge(side);
    const splits = [0, 3, 5, 7, 10];
    for (let index = 0; index < 4; index++) {
      const part = line.slice(splits[index] as number, (splits[index + 1] as number) + 1);
      const out = (point: Point, back: number): Point => {
        const angle = Math.atan2(point.y - CY, point.x - CX) + side * back;
        return { x: point.x + Math.cos(angle) * 420, y: point.y + Math.sin(angle) * 420 };
      };
      const middle = part[Math.floor(part.length / 2)] as Point;
      inner.push({
        corners: [
          ...part,
          out(part[part.length - 1] as Point, index === 3 ? 0.5 : 0.2),
          out(part[0] as Point, index === 0 ? -0.6 : 0.2),
        ],
        grew: { x: middle.x - 22, y: middle.y + side * 44 },
        reach: 150,
        low: false,
      });
    }
  }
  // The rim: one plate over the neck, eleven down each side, two over the tail.
  const steps = 720;
  const lengths = [0];
  for (let index = 1; index <= steps; index++) {
    const a = rimPoint((Math.PI * (index - 1)) / steps);
    const b = rimPoint((Math.PI * index) / steps);
    lengths.push((lengths[index - 1] as number) + Math.hypot(b.x - a.x, b.y - a.y));
  }
  const total = lengths[steps] as number;
  const seams = Array.from({ length: 12 }, (_, index) => {
    const share = 0.045 + (0.905 * index) / 11;
    return (
      (Math.PI *
        Math.max(
          0,
          lengths.findIndex((long) => long >= share * total),
        )) /
      steps
    );
  });
  const spans: [number, number][] = [[-(seams[0] as number), seams[0] as number]];
  for (const side of [-1, 1]) {
    for (let index = 0; index < 11; index++) {
      spans.push([side * (seams[index] as number), side * (seams[index + 1] as number)]);
    }
    spans.push([side * (seams[11] as number), side * Math.PI]);
  }
  const rim = spans.map(([a, b]): Plate => {
    const points: Point[] = [];
    for (let step = 0; step <= 6; step++) points.push(rimPoint(a + ((b - a) * step) / 6, -8));
    for (let step = 6; step >= 0; step--) points.push(rimPoint(a + ((b - a) * step) / 6, MARGIN));
    const rear = Math.abs(b) > Math.abs(a) ? b : a;
    return {
      corners: points,
      grew: rimPoint(rear * 0.97 + (a + b) * 0.015, 8),
      reach: 74,
      low: true,
    };
  });
  return { inner, rim };
}

const turtleShell: Painter = animal({
  width: 860,
  height: 720,
  seed: 811,
  steep: 1.6,
  relief: 0.8,
  brush: 1.2,
  stroke: 0.75,
  rim: 0.3,
  crisp: 0.55,
  build(relief) {
    const { inner, rim } = platesOf();
    const outline = Array.from({ length: 200 }, (_, index) => rimPoint((index / 200) * TAU));
    const within = Array.from({ length: 200 }, (_, index) => rimPoint((index / 200) * TAU, MARGIN));
    let turn = 0;
    addShape(
      relief,
      corners(outline),
      { base: 10, high: 46, round: 210 },
      (px, py, _deep, out) => {
        // Seams are never ruled.
        const x = px + noise(px / 26, py / 26, 821) * 3.4;
        const y = py + noise(px / 26, py / 26, 823) * 3.4;
        const plates = inside(within, x, y) ? inner : rim;
        const plate = plates.find((one) => inside(one.corners, x, y)) ?? (plates[0] as Plate);
        const number = plates.indexOf(plate) + (plate.low ? 40 : 0);
        const nearest = (atX: number, atY: number): number =>
          Math.min(edgeOf(plate.corners, atX, atY), plate.low ? 1e9 : edgeOf(within, atX, atY));
        const away = nearest(x, y);
        const dx = x - plate.grew.x;
        const dy = y - plate.grew.y;
        const far = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx);
        turn = angle;
        // Rays run out from where the plate began, pale and dark, frayed at their edges.
        const fray = noise(x / 34, y / 34, 827) * 0.07;
        const ray = noise(
          Math.cos(angle + fray) * 3.6 + number * 7.3,
          Math.sin(angle + fray) * 3.6,
          829,
        );
        const thin = noise(
          Math.cos(angle + fray) * 10 + number * 3.1,
          Math.sin(angle + fray) * 10,
          831,
        );
        const out1 = ease(0.08, 0.5, far / plate.reach);
        const mottled = layered(x / 60, y / 60, 833, 3);
        const fine = layered(x / 9, y / 9, 837, 2);
        setTo(out, SHELL);
        blend(out, SHELL_DARK, 0.18 + 0.2 * Math.abs(noise(number * 2.7, 0.5, 839)));
        blend(out, SHELL_RED, ease(-0.1, 0.5, mottled) * 0.35);
        blend(out, SHELL_DARK, (1 - ease(0.04, 0.42, far / plate.reach)) * 0.45);
        blend(out, SHELL_STREAK, ease(0.02, 0.34, ray) * out1 * 0.55);
        blend(out, SHELL_LIGHT, ease(0.12, 0.42, thin) * out1 * 0.4);
        blend(out, SHELL_DARK, ease(0.08, 0.4, -ray) * 0.5 + ease(0.15, 0.45, -thin) * 0.25);
        blend(out, SHELL_DARK, ease(0.1, 0.5, fine) * 0.2);
        // Rings of growth, faint, near the seams.
        const ring = Math.sin(away / 3.4 + noise(x / 30, y / 30, 841) * 2);
        const rings = 1 - ease(6, 40, away);
        blend(out, SHELL_DARK, ease(0.2, 1, ring) * rings * 0.28);
        // Beside a seam the brush runs along it, and does not cross it.
        if (away < 9) {
          turn = Math.atan2(nearest(x, y + 2) - away, nearest(x + 2, y) - away) + Math.PI / 2;
        }
        const groove = 1 - ease(1, 4.6, away);
        blend(out, [30, 29, 21], groove * 0.62);
        // An old shell (D41): a film grows on it, thicker to the rear and the rim.
        const back = clamp((CX - x) / HALF_LONG, 0, 1);
        const edge = Math.hypot((x - CX) / HALF_LONG, (y - CY) / HALF_WIDE);
        const film =
          ease(
            -0.05,
            0.45,
            layered(x / 74, y / 74, 843, 3) + back * 0.24 + ease(0.6, 1, edge) * 0.2 - 0.08,
          ) * 0.62;
        blend(out, noise(x / 50, y / 50, 847) > 0 ? FILM : FILM_BROWN, film * (0.75 + fine * 0.5));
        const swell = ease(0, 26, away) * 4;
        return swell - groove * 3.6 + ring * rings * 0.5 + fine * 0.8 + film * 1.4;
      },
      (x, y) => turn + noise(x / 20, y / 20, 849) * 0.5,
    );
  },
  after(ctx, random) {
    // Scuffs where the plates are worn, short and pale, most across the back.
    ctx.lineCap = 'round';
    for (let index = 0; index < 34; index++) {
      const x = CX + (random() - 0.5) * HALF_LONG * 1.5;
      const y = CY + (random() - 0.5) * HALF_WIDE * 1.4;
      const angle = random() * Math.PI;
      const long = 7 + random() * 24;
      ctx.strokeStyle = rgba([196, 186, 148], 0.1 + random() * 0.2);
      ctx.lineWidth = 0.8 + random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(angle) * long * 0.5 + 2,
        y + Math.sin(angle) * long * 0.5 - 2,
        x + Math.cos(angle) * long,
        y + Math.sin(angle) * long,
      );
      ctx.stroke();
    }
    // Crumbs of silt that lie on it.
    for (let index = 0; index < 700; index++) {
      const x = random() * 860;
      const y = random() * 720;
      if (noise(x / 60, y / 60, 851) < random() * 0.5) continue;
      ctx.fillStyle = rgba(random() < 0.6 ? [54, 52, 36] : [176, 164, 124], 0.2 + random() * 0.3);
      ctx.beginPath();
      ctx.arc(x, y, 0.7 + random() * 1.4, 0, TAU);
      ctx.fill();
    }
  },
});

/** Scales over a turtle's skin: dark plates with pale skin between them, larger at the leading edge. */
const scaled = (x: number, y: number, seed: number, size: number, out: Colour): number => {
  // The nearest and the second nearest of a jittered set of points: scales with even gaps.
  let one = 1e9;
  let two = 1e9;
  let which = 0;
  const gx = Math.floor(x / size);
  const gy = Math.floor(y / size);
  for (let iy = gy - 1; iy <= gy + 1; iy++) {
    for (let ix = gx - 1; ix <= gx + 1; ix++) {
      const jx =
        (ix + 0.5 + noise(ix * 1.7 + 0.3, iy * 2.3 + 0.7, seed) * 0.62 + (iy % 2) * 0.4) * size;
      const jy = (iy + 0.5 + noise(ix * 2.9 + 0.1, iy * 1.3 + 0.9, seed + 1) * 0.62) * size;
      const far = Math.hypot(x - jx, y - jy);
      if (far < one) {
        two = one;
        one = far;
        which = ix * 31 + iy * 17;
      } else if (far < two) two = far;
    }
  }
  const gap = 1 - ease(0.05, 0.2, (two - one) / size);
  const tone = noise(which * 0.37, which * 0.11, seed + 2);
  setTo(out, SKIN);
  blend(out, SKIN_DARK, 0.45 + tone * 0.7);
  blend(out, [118, 104, 70], ease(0.1, 0.5, tone) * 0.4);
  blend(out, SKIN_PALE, gap * 0.62);
  return (1 - gap) * 1.6;
};

const flipper = (
  how: { width: number; height: number; seed: number; size: number },
  points: readonly Point[],
  wide: (t: number) => number,
  after?: (ctx: CanvasRenderingContext2D) => void,
): Painter =>
  animal({
    ...how,
    steep: 2,
    brush: 0.8,
    stroke: 0.4,
    rim: 0.3,
    crisp: 0.72,
    after,
    build(relief) {
      const line = sampleCurve(points, 90);
      const near = (x: number, y: number): [number, number] => {
        let best = 1e9;
        let at = 0;
        for (let index = 0; index < line.length; index += 2) {
          const point = line[index] as Point;
          const far = Math.hypot(point.x - x, point.y - y);
          if (far < best) {
            best = far;
            at = index;
          }
        }
        const point = line[at] as Point;
        const next = line[Math.min(line.length - 1, at + 1)] as Point;
        const before = line[Math.max(0, at - 1)] as Point;
        const turn = Math.atan2(next.y - before.y, next.x - before.x);
        const side = (x - point.x) * -Math.sin(turn) + (y - point.y) * Math.cos(turn);
        return [side / Math.max(2, wide(at / (line.length - 1)) / 2), turn];
      };
      const left: Point[] = [];
      const right: Point[] = [];
      line.forEach((point, index) => {
        const t = index / (line.length - 1);
        const next = line[Math.min(line.length - 1, index + 1)] as Point;
        const before = line[Math.max(0, index - 1)] as Point;
        const turn = Math.atan2(next.y - before.y, next.x - before.x);
        const half = wide(t) / 2;
        left.push({ x: point.x + Math.sin(turn) * half, y: point.y - Math.cos(turn) * half });
        right.unshift({ x: point.x - Math.sin(turn) * half, y: point.y + Math.cos(turn) * half });
      });
      let lie = 0;
      addShape(
        relief,
        corners([...left, ...right]),
        { base: 4, high: 16, round: 34 },
        (x, y, deep, out) => {
          const [side, turn] = near(x, y);
          lie = turn;
          const lift = scaled(x, y, how.seed + 5, how.size, out);
          blend(out, SKIN_PALE, (1 - ease(0.02, 0.22, deep)) * 0.55);
          blend(out, SKIN_DARK, ease(0.3, 1, side) * 0.25);
          blend(out, FILM, ease(0.1, 0.5, layered(x / 40, y / 40, how.seed + 9, 2)) * 0.2);
          return lift;
        },
        () => lie,
      );
    },
  });

const turtleFlipperFront = flipper(
  { width: 480, height: 210, seed: 813, size: 21 },
  [
    { x: 22, y: 92 },
    { x: 150, y: 86 },
    { x: 300, y: 98 },
    { x: 410, y: 124 },
    { x: 464, y: 146 },
  ],
  (t) =>
    t < 0.36
      ? 72 + 44 * Math.sin(((t / 0.36) * Math.PI) / 2)
      : 116 * Math.pow(Math.cos((((t - 0.36) / 0.64) * Math.PI) / 2), 0.7) + 2,
  (ctx) => {
    // One claw on the edge that leads.
    ctx.fillStyle = rgba(mix(SKIN_PALE, SKIN, 0.2), 0.9);
    ctx.beginPath();
    ctx.ellipse(172, 144, 7, 3.6, 0.1, 0, TAU);
    ctx.fill();
  },
);

const turtleFlipperRear = flipper(
  { width: 250, height: 170, seed: 814, size: 20 },
  [
    { x: 18, y: 82 },
    { x: 100, y: 84 },
    { x: 170, y: 94 },
    { x: 232, y: 104 },
  ],
  (t) =>
    t < 0.58
      ? 64 + 60 * Math.sin(((t / 0.58) * Math.PI) / 2)
      : 124 * Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.58) / 0.42, 2))),
);

/** The plates on top of a green turtle's head, one half of them: the other is its mirror. */
const HEAD_PLATES: readonly (readonly Point[])[] = [
  // The long pair in front of the eyes.
  [
    { x: 206, y: 0 },
    { x: 160, y: 0 },
    { x: 160, y: 19 },
    { x: 188, y: 33 },
    { x: 206, y: 20 },
  ],
  // The large one behind them, whole across the middle.
  [
    { x: 160, y: 0 },
    { x: 160, y: 19 },
    { x: 134, y: 26 },
    { x: 116, y: 0 },
  ],
  // Over the eye.
  [
    { x: 160, y: 19 },
    { x: 186, y: 33 },
    { x: 178, y: 46 },
    { x: 142, y: 54 },
    { x: 134, y: 26 },
  ],
  // Behind it.
  [
    { x: 134, y: 26 },
    { x: 142, y: 56 },
    { x: 110, y: 60 },
    { x: 102, y: 32 },
    { x: 118, y: 6 },
  ],
  [
    { x: 116, y: 0 },
    { x: 102, y: 32 },
    { x: 78, y: 26 },
    { x: 78, y: 0 },
  ],
  [
    { x: 102, y: 32 },
    { x: 110, y: 60 },
    { x: 76, y: 56 },
    { x: 78, y: 26 },
  ],
];

const turtleHead: Painter = animal({
  width: 220,
  height: 180,
  seed: 812,
  steep: 1.9,
  brush: 0.8,
  stroke: 0.4,
  crisp: 0.65,
  build(relief) {
    const mid = 90;
    const profile: [number, number][] = [
      [6, 38],
      [44, 42],
      [76, 50],
      [112, 57],
      [148, 54],
      [178, 44],
      [200, 30],
      [212, 4],
    ];
    spindle(relief, profile, mid, 26, (_u, v, x, y, out) => {
      const wx = x + noise(x / 12, y / 12, 861) * 2;
      const wy = Math.abs(y - mid + noise(x / 12, y / 12, 863) * 1.6);
      const plate = HEAD_PLATES.findIndex((one) => inside(one, wx, wy));
      const mottled = layered(x / 11, y / 11, 865, 2);
      let lift = mottled * 0.8;
      if (plate >= 0) {
        const points = HEAD_PLATES[plate] as readonly Point[];
        // A plate that lies across the middle has no seam there.
        const whole = plate === 1 || plate === 4;
        const away = whole && wy < edgeOf(points, wx, wy) + 1 ? 12 : edgeOf(points, wx, wy);
        const gap = 1 - ease(0.6, 3.4, away);
        setTo(out, SKIN_DARK);
        blend(
          out,
          [104, 82, 54],
          0.3 + noise(plate * 2.1, 0.4, 867) * 0.4 + ease(0, 0.5, mottled) * 0.3,
        );
        blend(out, SKIN_PALE, gap * 0.62);
        lift += (1 - gap) * 2.4;
      } else if (x > 186) {
        // The beak, horn, a little paler.
        setTo(out, SKIN);
        blend(out, SKIN_PALE, 0.42 + mottled * 0.4);
      } else {
        lift += scaled(x, y, 869, x < 70 ? 9 : 13, out);
        // The neck lies in loose folds.
        const fold = Math.sin((x + Math.abs(v) * 9 + noise(x / 20, y / 20, 871) * 7) / 4.4);
        const neck = 1 - ease(58, 78, x);
        blend(out, SKIN_DARK, ease(0.1, 1, fold) * neck * 0.55);
        blend(out, SKIN_PALE, ease(0.3, 1, -fold) * neck * 0.25);
        lift += fold * neck * 1.4;
      }
      return lift;
    });
  },
  over(ctx) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(24,23,18,0.92)';
      ctx.beginPath();
      ctx.ellipse(152, 90 + side * 51.5, 9, 5, side * -0.25, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba(SKIN_PALE, 0.5);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(
        152,
        90 + side * 50.5,
        11,
        6,
        side * -0.25,
        side > 0 ? Math.PI : 0,
        side > 0 ? TAU : Math.PI,
      );
      ctx.stroke();
      ctx.fillStyle = 'rgba(210,214,196,0.5)';
      ctx.beginPath();
      ctx.arc(149, 90 + side * 51, 1.6, 0, TAU);
      ctx.fill();
    }
  },
});

// ------------------------------------------------------------ the hunting fish

const HUNTER: Rgb = [112, 122, 108];
const HUNTER_BACK: Rgb = [58, 68, 62];
const HUNTER_SIDE: Rgb = [194, 201, 184];
const HUNTER_LINE: Rgb = [28, 32, 30];

const hunterBody: Painter = animal({
  width: 600,
  height: 170,
  seed: 821,
  steep: 2.2,
  rim: 0.32,
  crisp: 0.5,
  // The side fins let the water through.
  keep: (x, y) => {
    const out = Math.abs(y - 85);
    return x > 380 && x < 470 && out > 49 ? 0.62 : 1;
  },
  build(relief) {
    const mid = 85;
    for (const side of [-1, 1]) {
      const fin = sampleCurve(
        [
          { x: 462, y: mid + side * 28 },
          { x: 446, y: mid + side * 52 },
          { x: 418, y: mid + side * 70 },
          { x: 398, y: mid + side * 76 },
          { x: 402, y: mid + side * 64 },
          { x: 426, y: mid + side * 40 },
          { x: 462, y: mid + side * 28 },
        ],
        60,
      );
      addShape(
        relief,
        corners(fin),
        { base: 1, high: 3, round: 8 },
        (x, y, _deep, out) => {
          const turn = Math.atan2(y - mid - side * 26, x - 470);
          const ray = Math.sin(turn * 34);
          setTo(out, [140, 144, 122]);
          blend(out, HUNTER_BACK, ease(0, 1, ray) * 0.45 + ease(430, 462, x) * 0.4);
          return ray * 0.4;
        },
        (x, y) => Math.atan2(y - mid - side * 26, x - 470),
      );
    }
    const profile: [number, number][] = [
      [16, 12],
      [80, 21],
      [200, 41],
      [330, 50],
      [420, 47],
      [500, 36],
      [556, 21],
      [590, 6],
      [594, 0],
    ];
    spindle(relief, profile, mid, 34, (u, v, x, y, out) => {
      const side = Math.abs(v);
      // Rows of scales, each lying over the one behind it.
      const row = Math.round((y - mid) / 5.4);
      const sx = (x + (row % 2) * 4.4) / 8.8;
      const cell = sx - Math.floor(sx);
      const drop = ((y - mid) / 5.4 - row) * 2;
      const scale = 1 - ease(0, 0.34, Math.abs(cell - 0.2 - drop * drop * 0.32));
      const scales = ease(0.06, 0.14, u) * (1 - ease(0.78, 0.84, u));
      const broad = layered(x / 60, y / 26, 823, 3);
      setTo(out, HUNTER);
      blend(out, HUNTER_BACK, (1 - ease(0.12, 0.6, side)) * 0.8);
      blend(out, HUNTER_SIDE, ease(0.5, 0.9, side) * 0.75);
      blend(out, [116, 112, 80], ease(0, 0.45, broad) * 0.3);
      blend(out, HUNTER_BACK, ease(0.05, 0.5, -broad) * 0.35);
      blend(out, HUNTER_LINE, scale * scales * 0.34);
      blend(out, HUNTER_SIDE, (1 - ease(0, 0.3, Math.abs(cell - 0.62))) * scales * 0.2);
      // The thin dark line down each side.
      const line =
        1 - ease(0.8, 2.4, Math.abs(Math.abs(y - mid) - Math.abs((y - mid) / (v || 1)) * 0.7));
      blend(out, HUNTER_LINE, line * ease(40, 70, x) * (1 - ease(500, 520, x)) * 0.62);
      // The head is bare: smooth, darker on top.
      blend(out, HUNTER_BACK, ease(0.84, 0.94, u) * 0.35);
      return scale * scales * -0.9 + broad * 0.7;
    });
  },
  after(ctx) {
    const mid = 85;
    for (const side of [-1, 1]) {
      // The edges of the gill cover, and of the plate in front of it.
      seam(
        ctx,
        sampleCurve(
          [
            { x: 503, y: mid + side * 36 },
            { x: 487, y: mid + side * 24 },
            { x: 494, y: mid + side * 7 },
          ],
          20,
        ),
        rgba(HUNTER_LINE, 0.6),
        rgba(HUNTER_SIDE, 0.4),
        2,
        [1, 0],
      );
      seam(
        ctx,
        sampleCurve(
          [
            { x: 530, y: mid + side * 28 },
            { x: 519, y: mid + side * 19 },
            { x: 523, y: mid + side * 9 },
          ],
          16,
        ),
        rgba(HUNTER_LINE, 0.34),
        rgba(HUNTER_SIDE, 0.24),
        1.4,
        [1, 0],
      );
    }
    // Two fins folded along its back, seen from above as raised lines.
    for (const [from, to] of [
      [300, 432],
      [168, 286],
    ] as const) {
      const spine = Array.from({ length: 24 }, (_, index) => ({
        x: from + ((to - from) * index) / 23,
        y: mid + Math.sin(index * 0.9) * 0.7,
      }));
      seam(ctx, spine, rgba(HUNTER_LINE, 0.75), rgba(HUNTER_SIDE, 0.5), 2.8, [0, -0.9]);
      ctx.strokeStyle = rgba(HUNTER_LINE, 0.45);
      ctx.lineWidth = 1.1;
      for (let x = from + 8; x < to; x += 11) {
        ctx.beginPath();
        ctx.moveTo(x, mid);
        ctx.lineTo(x - 9, mid - 3.4);
        ctx.moveTo(x, mid);
        ctx.lineTo(x - 9, mid + 3.4);
        ctx.stroke();
      }
    }
  },
  over(ctx) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(20,22,20,0.95)';
      ctx.beginPath();
      ctx.ellipse(546, 85 + side * 18, 6, 4, side * 0.2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = rgba([176, 170, 128], 0.6);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
  },
});

const hunterTail: Painter = animal({
  width: 170,
  height: 170,
  seed: 823,
  steep: 2.2,
  keep: (x) => 0.55 + 0.45 * ease(40, 130, x),
  build(relief) {
    const mid = 85;
    const shape: Point[] = [
      { x: 166, y: mid - 11 },
      { x: 120, y: mid - 15 },
      { x: 60, y: mid - 41 },
      { x: 12, y: mid - 64 },
      { x: 34, y: mid - 34 },
      { x: 60, y: mid - 9 },
      { x: 65, y: mid },
      { x: 60, y: mid + 9 },
      { x: 34, y: mid + 34 },
      { x: 12, y: mid + 64 },
      { x: 60, y: mid + 41 },
      { x: 120, y: mid + 15 },
      { x: 166, y: mid + 11 },
    ];
    addShape(
      relief,
      (ctx) => {
        tracePath(ctx, shape);
        ctx.fill();
      },
      { base: 2, high: 9, round: 14 },
      (x, y, deep, out) => {
        const turn = Math.atan2(y - mid, 176 - x);
        const ray = Math.sin(turn * 46 + noise(x / 20, y / 20, 825));
        const near = ease(60, 150, x);
        setTo(out, [128, 132, 110]);
        blend(out, HUNTER_BACK, near * 0.75 + (1 - ease(0, 0.4, deep)) * 0.4);
        blend(out, HUNTER_LINE, ease(0.1, 1, ray) * 0.4 * (1 - near * 0.7));
        blend(out, HUNTER_SIDE, ease(0.3, 1, -ray) * 0.3 * (1 - near));
        return ray * 0.8 * (1 - near);
      },
      (x, y) => Math.atan2(y - mid, x - 176),
    );
  },
});

// ------------------------------------------------- the goby and the pistol shrimp

const GOBY: Rgb = [198, 187, 156];
const GOBY_PALE: Rgb = [234, 225, 197];
const GOBY_DASH: Rgb = [92, 78, 57];

const goby: Painter = animal({
  width: 130,
  height: 60,
  seed: 831,
  crisp: 0.55,
  steep: 2.2,
  brush: 0.62,
  stroke: 0.7,
  wander: 0.1,
  keep: (x, y) => (Math.abs(y - 30) > 15 ? 0.6 : x < 14 ? 0.7 : 1),
  build(relief) {
    const mid = 30;
    // Breast fins spread on the sand, in rays, and the round tail.
    const fan = (cx: number, cy: number, turn: number, long: number, wide: number): void => {
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.cos(turn) * long * 0.5,
            cy + Math.sin(turn) * long * 0.5,
            long * 0.62,
            wide,
            turn,
            0,
            TAU,
          );
          ctx.fill();
        },
        { base: 1, high: 2, round: 4 },
        (x, y, _deep, out) => {
          const ray = Math.sin(Math.atan2(y - cy, x - cx) * 16);
          setTo(out, GOBY_PALE);
          blend(out, GOBY_DASH, ease(0.1, 1, ray) * 0.35);
          return 0;
        },
        (x, y) => Math.atan2(y - cy, x - cx),
      );
    };
    for (const side of [-1, 1]) fan(93, mid + side * 11, side * 2.15, 20, 6);
    fan(20, mid, Math.PI, 16, 4.6);
    spindle(
      relief,
      [
        [14, 3],
        [32, 6],
        [62, 9.5],
        [94, 13.5],
        [110, 14.5],
        [120, 12],
        [125.5, 7],
        [127.8, 0],
      ],
      mid,
      11,
      (u, v, x, y, out) => {
        const mottled = layered(x / 6, y / 5, 833, 2);
        const saddle = Math.sin(u * 27 + noise(x / 12, y / 12, 835) * 1.6);
        setTo(out, GOBY);
        blend(out, GOBY_PALE, ease(-0.1, 0.5, mottled) * 0.5 + ease(0.7, 1, Math.abs(v)) * 0.3);
        blend(out, GOBY_DASH, ease(0.35, 0.95, saddle) * (1 - ease(0.3, 0.8, Math.abs(v))) * 0.4);
        // Dashes along each side.
        const dash =
          Math.sin(u * 44 + (v > 0 ? 2 : 0)) * (1 - ease(0.06, 0.2, Math.abs(Math.abs(v) - 0.62)));
        blend(out, GOBY_DASH, ease(0.2, 0.6, dash) * 0.75 * (1 - ease(0.76, 0.84, u)));
        blend(out, GOBY_DASH, ease(0.15, 0.5, -mottled) * 0.3);
        return mottled * 0.5;
      },
    );
  },
  over(ctx) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = rgba([176, 160, 122], 0.95);
      ctx.beginPath();
      ctx.arc(112, 30 + side * 4.8, 4, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(GOBY_PALE, 0.7);
      ctx.beginPath();
      ctx.arc(111.6, 30 + side * 4.4, 3.2, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(28,26,22,0.95)';
      ctx.beginPath();
      ctx.arc(112.5, 30 + side * 5, 2.2, 0, TAU);
      ctx.fill();
    }
  },
});

const PISTOL: Rgb = [134, 121, 88];
const PISTOL_PALE: Rgb = [198, 187, 152];
const PISTOL_BAND: Rgb = [80, 68, 43];

const pistolHide = (x: number, y: number, seed: number, out: Colour): number => {
  const mottled = layered(x / 5, y / 5, seed, 2);
  setTo(out, PISTOL);
  blend(out, PISTOL_PALE, ease(-0.1, 0.5, mottled) * 0.45);
  blend(out, PISTOL_BAND, ease(0.1, 0.5, -mottled) * 0.4);
  return mottled * 0.4;
};

const pistolLimb =
  (seed: number): Skin =>
  (along, round, _radius, _height, out) => {
    pistolHide(along, round * 5, seed, out);
    blend(out, PISTOL_BAND, ease(0.55, 1, Math.abs(round)) * 0.4);
    return 0;
  };

const pistolBody: Painter = animal({
  width: 100,
  height: 60,
  seed: 841,
  crisp: 0.7,
  steep: 2,
  brush: 0.55,
  stroke: 0.7,
  wander: 0.1,
  under(ctx) {
    // Its walking legs, thin, in two parts.
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const side of [-1, 1]) {
      for (let index = 0; index < 3; index++) {
        const x = 60 + index * 8;
        for (const [tone, wide] of [
          [rgba(PISTOL_BAND, 0.75), 1.9],
          [rgba(PISTOL_PALE, 0.6), 0.8],
        ] as const) {
          ctx.strokeStyle = tone;
          ctx.lineWidth = wide;
          ctx.beginPath();
          ctx.moveTo(x, 30 + side * 11);
          ctx.lineTo(x + 0.5, 30 + side * 17);
          ctx.lineTo(x - 3.5, 30 + side * 21);
          ctx.stroke();
        }
      }
    }
  },
  build(relief) {
    const mid = 30;
    addTube(
      relief,
      lineOf(limb([80, mid - 9, 3, 2.4], [88, mid - 15, 3, 2.6], [97, mid - 17, 2, 1.5]), 14),
      pistolLimb(847),
    );
    for (const angle of [-0.55, 0.55, -0.2, 0.2]) {
      const turn = Math.PI + angle;
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          ctx.ellipse(18 + Math.cos(turn) * 8, mid + Math.sin(turn) * 8, 9.4, 3.8, turn, 0, TAU);
          ctx.fill();
        },
        { base: Math.abs(angle) < 0.3 ? 3 : 1.5, high: 2, round: 3 },
        (x, y, deep, out) => {
          const lift = pistolHide(x, y, 849, out);
          blend(out, PISTOL_PALE, 0.25);
          blend(out, PISTOL_BAND, (1 - ease(0, 0.4, deep)) * 0.4);
          return lift;
        },
        () => turn,
      );
    }
    spindle(
      relief,
      [
        [14, 6],
        [24, 10],
        [40, 12],
        [54, 13.5],
        [70, 15],
        [84, 13.5],
        [92, 9],
        [95, 4],
      ],
      mid,
      12,
      (_u, v, x, y, out) => {
        let lift = pistolHide(x, y, 851, out);
        const bow = x + v * v * 3.4;
        if (bow < 56) {
          // The plates of its tail: each has a dark band and a pale edge behind.
          const at = (bow - 15) / 8.2;
          const plate = at - Math.floor(at);
          blend(out, PISTOL_BAND, (1 - ease(0.04, 0.4, plate)) * 0.62);
          blend(out, PISTOL_PALE, ease(0.72, 0.95, plate) * 0.45);
          lift += plate * 1.6;
        } else {
          blend(out, PISTOL_BAND, (1 - ease(2, 4.6, Math.abs(bow - 70))) * 0.45);
          blend(out, PISTOL_BAND, (1 - ease(0, 1.6, bow - 56)) * 0.7);
          lift += 1.4;
          // Its eyes lie under the front of the shell: two dim spots.
          const eye = Math.hypot(x - 89, Math.abs(y - mid) - 4.2);
          blend(out, [40, 30, 20], (1 - ease(1, 3, eye)) * 0.6);
        }
        return lift;
      },
    );
  },
});

const pistolClaw: Painter = animal({
  width: 70,
  height: 44,
  seed: 842,
  crisp: 0.7,
  steep: 1.8,
  brush: 0.55,
  stroke: 0.7,
  wander: 0.1,
  build(relief) {
    const mid = 22;
    addTube(
      relief,
      limb([5, mid, 2, 3.2], [12, mid - 0.5, 2, 3.8], [20, mid - 0.5, 2, 3.6]),
      pistolLimb(853),
    );
    spindle(
      relief,
      [
        [16, 6],
        [22, 11],
        [34, 13.5],
        [48, 13],
        [58, 10],
        [64, 5],
        [66, 0],
      ],
      mid + 1,
      12,
      (_u, _v, x, y, out) => {
        const lift = pistolHide(x, y, 855, out);
        blend(out, PISTOL_BAND, (1 - ease(1.6, 4, Math.abs(x - 25))) * 0.55);
        blend(out, PISTOL_PALE, ease(50, 62, x) * 0.55);
        return lift;
      },
    );
    // The finger that snaps, folded over the tip.
    addTube(
      relief,
      lineOf(limb([51, mid - 8, 9, 3], [60, mid - 8, 8, 2.6], [66, mid - 1.5, 6, 1.5]), 16),
      (_along, round, _radius, _height, out) => {
        setTo(out, PISTOL);
        blend(out, PISTOL_PALE, 0.3 + (1 - ease(0, 0.6, Math.abs(round))) * 0.4);
        blend(out, PISTOL_BAND, ease(0.6, 1, Math.abs(round)) * 0.6);
        return 0;
      },
    );
  },
});

// ------------------------------------------------------------------ the sea star

const STAR: Rgb = [184, 156, 118];
const STAR_LIGHT: Rgb = [220, 200, 162];
const STAR_DARK: Rgb = [120, 88, 60];
const KNOB: Rgb = [164, 94, 56];

const seaStar: Painter = animal({
  width: 260,
  height: 260,
  seed: 851,
  steep: 1.5,
  brush: 0.7,
  stroke: 0.4,
  crisp: 0.75,
  rim: 0.3,
  build(relief, random) {
    const centre = 130;
    const outer = 112;
    const inner = 58;
    const first = -Math.PI / 2 + 0.2;
    const radiusAt = (angle: number): number =>
      inner + (outer - inner) * Math.pow(0.5 + 0.5 * Math.cos(5 * (angle - first)), 1.6);
    const knobs: { x: number; y: number; r: number }[] = [{ x: centre, y: centre, r: 5.5 }];
    for (let arm = 0; arm < 5; arm++) {
      const angle = first + (arm / 5) * TAU;
      for (let step = 1; step <= 7; step++) {
        const far = (step / 7.5) * outer;
        const bend = Math.sin(step * 1.7 + arm) * 0.03;
        knobs.push({
          x: centre + Math.cos(angle + bend) * far,
          y: centre + Math.sin(angle + bend) * far,
          r: 6 - step * 0.35 + random(),
        });
      }
    }
    for (let tries = 0; tries < 900 && knobs.length < 92; tries++) {
      const angle = random() * TAU;
      const far = Math.sqrt(random()) * radiusAt(angle) * 0.92;
      const x = centre + Math.cos(angle) * far;
      const y = centre + Math.sin(angle) * far;
      if (knobs.every((one) => Math.hypot(one.x - x, one.y - y) > 13)) {
        knobs.push({ x, y, r: 3 + random() * 2 });
      }
    }
    const links: [Point, Point][] = [];
    for (const knob of knobs) {
      const near = knobs
        .filter((other) => other !== knob)
        .map((other) => ({ other, far: Math.hypot(other.x - knob.x, other.y - knob.y) }))
        .sort((a, b) => a.far - b.far)
        .slice(0, 3);
      for (const { other, far } of near) if (far < 34) links.push([knob, other]);
    }
    const outline = Array.from({ length: 220 }, (_, index): Point => {
      const angle = (index / 220) * TAU;
      const r = radiusAt(angle) * (1 + noise(Math.cos(angle) * 5, Math.sin(angle) * 5, 853) * 0.05);
      return { x: centre + Math.cos(angle) * r, y: centre + Math.sin(angle) * r };
    });
    addShape(
      relief,
      corners(outline),
      { base: 3, high: 24, round: 48 },
      (x, y, deep, out) => {
        const mottled = layered(x / 24, y / 24, 855, 3);
        const grain = noise(x / 3, y / 3, 857);
        setTo(out, STAR);
        blend(out, STAR_LIGHT, ease(-0.1, 0.5, mottled) * 0.45);
        blend(out, STAR_DARK, ease(0, 0.5, -mottled) * 0.4 + (1 - ease(0, 0.22, deep)) * 0.45);
        blend(out, STAR_DARK, ease(0.2, 0.7, grain) * 0.24);
        // A net of ridges, with a knob wherever they meet.
        let net = 1e9;
        for (const [a, b] of links) {
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy));
          net = Math.min(net, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
        }
        const ridge = 1 - ease(1, 4.2, net + noise(x / 6, y / 6, 859) * 1.2);
        blend(out, KNOB, ridge * 0.42);
        let lift = ridge * 1.8 + grain * 0.5;
        for (const knob of knobs) {
          const far = Math.hypot(x - knob.x, y - knob.y) / knob.r;
          if (far >= 1.5) continue;
          if (far < 1) {
            const round = Math.sqrt(1 - far * far);
            setTo(out, KNOB);
            blend(out, [214, 156, 106], ease(0.5, 1, round) * 0.6);
            lift = 1.8 + round * knob.r * 0.75;
          } else {
            blend(out, STAR_DARK, (1.5 - far) * 0.5);
          }
        }
        return lift;
      },
      (x, y) => noise(x / 14, y / 14, 861) * 2.6,
    );
  },
});

/** The animals of the lagoon, by the name the game asks for. */
export const LAGOON_ANIMALS: Record<string, Painter> = {
  'turtle.shell': turtleShell,
  'turtle.head': turtleHead,
  'turtle.flipper.front': turtleFlipperFront,
  'turtle.flipper.rear': turtleFlipperRear,
  'fish.hunter.body': hunterBody,
  'fish.hunter.tail': hunterTail,
  goby,
  'pistol.body': pistolBody,
  'pistol.claw': pistolClaw,
  seaStar,
};
