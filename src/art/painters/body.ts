import { seededRandom } from '../../core/random';
import { hex, rgba, sampleCurve, traceLine, type Painter, type Point } from '../paint';

/**
 * "Your body" (doc 18; T131): a shrimp seen from above, head up, in the
 * journal's pencil-ink hand, drawn as fifteen layers, one for each part. The
 * journal shows every layer, faint where the part has not been used yet and
 * inked where it has. All layers share one frame, `BODY_FRAME`; each layer's
 * picture holds only its own part, placed at `BODY_LAYERS[id]`. Straight,
 * never curled (rule 8).
 */
export const BODY_FRAME = { width: 520, height: 720 } as const;

const INK = hex('#2A2A2A');
/** The pigment of the colour cells: a warm brown. */
const PIGMENT = hex('#7A5636');
const CX = BODY_FRAME.width / 2;
const MARGIN = 6;
const TAU = Math.PI * 2;

interface Stroke {
  points: readonly Point[];
  /** Line width in pixels. */
  weight: number;
  closed?: boolean;
  /** A filled dot instead of a line: the radius. */
  dot?: number;
  color?: readonly [number, number, number];
}

const p = (x: number, y: number): Point => ({ x, y });
const mirror = (points: readonly Point[]): Point[] => points.map((one) => p(2 * CX - one.x, one.y));
const line = (points: readonly Point[], weight = 2, closed = false): Stroke => ({
  points,
  weight,
  closed,
});
/** A part and its mirror on the other side. */
const both = (stroke: Stroke): Stroke[] => [stroke, { ...stroke, points: mirror(stroke.points) }];

function ring(x: number, y: number, rx: number, ry: number, steps = 16): Point[] {
  const points: Point[] = [];
  for (let index = 0; index < steps; index++) {
    const angle = (index / steps) * TAU;
    points.push(p(x + Math.cos(angle) * rx, y + Math.sin(angle) * ry));
  }
  return points;
}

/** The abdomen's half width at a height: 48 px under the shell to 26 at the tail fan. */
const ABDOMEN = { top: 344, bottom: 590, wide: 48, narrow: 26 };
function halfWidth(y: number): number {
  const along = (y - ABDOMEN.top) / (ABDOMEN.bottom - ABDOMEN.top);
  return ABDOMEN.wide + (ABDOMEN.narrow - ABDOMEN.wide) * along;
}
const SEGMENT = (ABDOMEN.bottom - ABDOMEN.top) / 6;

/** The legs' roots on the side of the shell, front to back. */
const LEG_ROOTS = [205, 232, 259, 286, 313];
/** Short, and splayed: the front legs reach forward, the back ones back. */
const legTip = (index: number): Point => p(CX + 82, (LEG_ROOTS[index] ?? 0) - 18 + index * 9);

function walkingLegs(): Stroke[] {
  return LEG_ROOTS.flatMap((y, index) =>
    both(line([p(CX + 48, y), p(CX + 70, y - 8 + index * 4), legTip(index)], 1.8)),
  );
}

function pincers(): Stroke[] {
  return [0, 1, 2].flatMap((index) => {
    const tip = legTip(index);
    return [
      ...both(line([tip, p(tip.x + 1, tip.y - 10)], 1.6)),
      ...both(line([tip, p(tip.x + 8, tip.y - 7)], 1.6)),
    ];
  });
}

function swimmingLegs(): Stroke[] {
  return [0, 1, 2, 3, 4].flatMap((index) => {
    const y = ABDOMEN.top + SEGMENT * index + SEGMENT * 0.55;
    const x = CX + halfWidth(y) - 2;
    return [
      ...both(line([p(x, y), p(x + 12, y + 8), p(x + 18, y + 18)], 1.5)),
      ...both(line([p(x + 8, y + 5), p(x + 12, y + 1)], 1)),
      ...both(line([p(x + 13, y + 11), p(x + 18, y + 8)], 1)),
    ];
  });
}

function tailMuscle(): Stroke[] {
  const side: Point[] = [];
  for (let y = ABDOMEN.top; y <= ABDOMEN.bottom; y += SEGMENT / 2)
    side.push(p(CX - halfWidth(y), y));
  const strokes: Stroke[] = both(line(side, 2.2));
  for (let index = 1; index < 6; index++) {
    const y = ABDOMEN.top + SEGMENT * index;
    const w = halfWidth(y);
    strokes.push(
      line(
        [p(CX - w, y), p(CX - w / 2, y + 5), p(CX, y + 7), p(CX + w / 2, y + 5), p(CX + w, y)],
        1.4,
      ),
    );
  }
  return strokes;
}

function tailFan(): Stroke[] {
  return [
    line([p(CX - 8, ABDOMEN.bottom), p(CX, 676), p(CX + 8, ABDOMEN.bottom)], 1.8),
    ...both(
      line(
        [p(CX + 8, 594), p(CX + 40, 640), p(CX + 36, 682), p(CX + 16, 668), p(CX + 6, 610)],
        1.6,
        true,
      ),
    ),
    ...both(line([p(CX + 4, 598), p(CX + 22, 676), p(CX + 10, 684), p(CX + 2, 640)], 1.4, true)),
  ];
}

function rostrum(): Stroke[] {
  const strokes: Stroke[] = [
    line([p(CX - 4, 178), p(CX - 3, 140), p(CX, 100), p(CX + 3, 140), p(CX + 4, 178)], 1.8, true),
  ];
  // The teeth: eight along the top, three underneath (FAO: 7 to 10 above, 2 to 4 below).
  for (let index = 0; index < 8; index++) {
    const y = 114 + index * 8;
    strokes.push(line([p(CX + 3, y), p(CX + 9, y - 4)], 1.2));
  }
  for (let index = 0; index < 3; index++) {
    const y = 118 + index * 10;
    strokes.push(line([p(CX - 3, y), p(CX - 9, y + 3)], 1.2));
  }
  return strokes;
}

function gills(): Stroke[] {
  return [0, 1, 2, 3, 4].flatMap((index) => {
    const y = 220 + index * 22;
    return [
      ...both(line([p(CX - 40, y), p(CX - 28, y + 12)], 1.2)),
      ...both(line([p(CX - 36, y + 4), p(CX - 40, y + 9)], 1)),
      ...both(line([p(CX - 32, y + 8), p(CX - 36, y + 13)], 1)),
    ];
  });
}

function colourCells(): Stroke[] {
  const spots: Point[] = [
    p(CX - 26, 232),
    p(CX + 24, 252),
    p(CX - 18, 298),
    p(CX + 20, 290),
    p(CX - 18, 384),
    p(CX + 16, 424),
    p(CX - 12, 470),
    p(CX + 12, 516),
    p(CX - 4, 556),
  ];
  return spots.flatMap((at) => {
    const rays: Stroke[] = [{ points: [at], weight: 0, dot: 2.6, color: PIGMENT }];
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * TAU + 0.3;
      rays.push({
        points: [at, p(at.x + Math.cos(angle) * 6, at.y + Math.sin(angle) * 6)],
        weight: 1,
        color: PIGMENT,
      });
    }
    return rays;
  });
}

/** Each part's strokes, in the frame's own pixels. */
const PARTS: Record<string, Stroke[]> = {
  antennae: [
    ...both(
      line(
        [
          p(CX - 24, 190),
          p(CX - 32, 150),
          p(CX - 46, 110),
          p(CX - 70, 84),
          p(CX - 104, 82),
          p(CX - 136, 108),
          p(CX - 156, 170),
          p(CX - 166, 260),
          p(CX - 168, 360),
          p(CX - 162, 460),
          p(CX - 150, 560),
          p(CX - 134, 650),
        ],
        1.3,
      ),
    ),
    // The flat scale at the base of each.
    ...both(
      line(
        [p(CX - 22, 188), p(CX - 34, 170), p(CX - 38, 148), p(CX - 30, 140), p(CX - 22, 160)],
        1.5,
        true,
      ),
    ),
  ],
  antennules: [
    ...both(line([p(CX - 10, 180), p(CX - 14, 140)], 2)),
    ...both(line([p(CX - 14, 140), p(CX - 22, 104)], 1.2)),
    ...both(line([p(CX - 14, 140), p(CX - 8, 102)], 1.2)),
  ],
  balance: [
    ...both(line(ring(CX - 11, 168, 5, 5, 10), 1.4, true)),
    ...both({ points: [p(CX - 11, 168)], weight: 0, dot: 1.6 }),
  ],
  eyes: [
    ...both(line([p(CX - 14, 182), p(CX - 34, 160)], 2.2)),
    ...both(line(ring(CX - 40, 154, 12, 11), 2, true)),
    ...both({ points: [p(CX - 41, 153)], weight: 0, dot: 5 }),
  ],
  rostrum: rostrum(),
  shell: [
    line(
      [
        p(CX - 46, 190),
        p(CX - 52, 240),
        p(CX - 54, 290),
        p(CX - 48, 332),
        p(CX, 344),
        p(CX + 48, 332),
        p(CX + 54, 290),
        p(CX + 52, 240),
        p(CX + 46, 190),
        p(CX + 22, 176),
        p(CX, 173),
        p(CX - 22, 176),
      ],
      2.4,
      true,
    ),
  ],
  heart: [line(ring(CX, 316, 15, 9), 2, true)],
  gills: gills(),
  gut: [line([p(CX, 196), p(CX, 280), p(CX + 1, 360), p(CX, 440), p(CX - 1, 520), p(CX, 600)], 2)],
  pincers: pincers(),
  walkingLegs: walkingLegs(),
  swimmingLegs: swimmingLegs(),
  tailMuscle: tailMuscle(),
  tailFan: tailFan(),
  colourCells: colourCells(),
};

/** Where each part is pointed at, for the chosen part's wash and the pointer. */
const ANCHORS: Record<string, Point> = {
  antennae: p(CX - 150, 150),
  antennules: p(CX - 18, 116),
  balance: p(CX - 11, 168),
  eyes: p(CX - 40, 154),
  rostrum: p(CX, 128),
  shell: p(CX - 30, 210),
  heart: p(CX, 316),
  gills: p(CX - 34, 266),
  gut: p(CX, 540),
  pincers: p(CX + 86, 214),
  walkingLegs: p(CX + 80, 300),
  swimmingLegs: p(CX + 62, 450),
  tailMuscle: p(CX - 30, 420),
  tailFan: p(CX + 26, 646),
  colourCells: p(CX + 20, 290),
};

function boxOf(strokes: readonly Stroke[]): {
  x: number;
  y: number;
  width: number;
  height: number;
} {
  let left = Infinity;
  let top = Infinity;
  let right = -Infinity;
  let bottom = -Infinity;
  for (const stroke of strokes) {
    const pad = (stroke.dot ?? 0) + stroke.weight + MARGIN;
    for (const point of stroke.points) {
      left = Math.min(left, point.x - pad);
      top = Math.min(top, point.y - pad);
      right = Math.max(right, point.x + pad);
      bottom = Math.max(bottom, point.y + pad);
    }
  }
  const x = Math.floor(left);
  const y = Math.floor(top);
  return { x, y, width: Math.ceil(right) - x, height: Math.ceil(bottom) - y };
}

function paintStrokes(
  ctx: CanvasRenderingContext2D,
  strokes: readonly Stroke[],
  seed: number,
  dx: number,
  dy: number,
): void {
  const random = seededRandom(seed);
  for (const stroke of strokes) {
    const color = stroke.color ?? INK;
    if (stroke.dot !== undefined) {
      const at = stroke.points[0] as Point;
      ctx.fillStyle = rgba(color, 0.9);
      ctx.beginPath();
      ctx.arc(at.x + dx, at.y + dy, stroke.dot, 0, TAU);
      ctx.fill();
      continue;
    }
    const ring =
      stroke.closed && stroke.points[0] ? [...stroke.points, stroke.points[0]] : stroke.points;
    // A little wobble, the same each time, as a hand draws.
    const wobbly = ring.map((point) =>
      p(point.x + (random() - 0.5) * 1.2, point.y + (random() - 0.5) * 1.2),
    );
    const smooth = sampleCurve(wobbly, Math.max(8, ring.length * 8));
    ctx.strokeStyle = rgba(color, 0.92);
    ctx.lineWidth = stroke.weight;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    traceLine(
      ctx,
      smooth.map((point) => p(point.x + dx, point.y + dy)),
    );
    ctx.stroke();
  }
}

/** Where each layer's picture sits in the frame (its top left), and where the part is pointed at. */
export const BODY_LAYERS: Readonly<Record<string, { x: number; y: number; anchor: Point }>> =
  Object.fromEntries(
    Object.entries(PARTS).map(([id, strokes]) => {
      const box = boxOf(strokes);
      return [id, { x: box.x, y: box.y, anchor: ANCHORS[id] ?? p(CX, BODY_FRAME.height / 2) }];
    }),
  );

export const bodyPainters: Record<string, Painter> = Object.fromEntries(
  Object.entries(PARTS).map(([id, strokes], index) => {
    const box = boxOf(strokes);
    const painter: Painter = {
      width: box.width,
      height: box.height,
      paint(ctx) {
        paintStrokes(ctx, strokes, 301 + index, -box.x, -box.y);
      },
    };
    return [`body.${id}`, painter];
  }),
);
