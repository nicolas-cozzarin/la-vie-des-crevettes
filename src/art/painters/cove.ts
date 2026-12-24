import { seededRandom } from '../../core/random';
import {
  blob,
  glow,
  hex,
  litWash,
  mix,
  patches,
  rgba,
  sampleCurve,
  softFill,
  speckle,
  traceLine,
  tracePath,
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';
import { lagoonAnimalPainters, TURTLE_JOINTS, TURTLE_PART_JOINTS } from './lagoonAnimals';

/**
 * The cove (doc 17, "Rocky coast"; doc 11): the sand crabs in the wash of its
 * surf, the foam that runs up its beach, the hollow where a turtle sleeps, and
 * the pelican's shadow. Light comes from the upper left.
 */

const TAU = Math.PI * 2;
const SHADE: Rgb = [40, 36, 28];
const SAND = hex('#D8C79F');
const SAND_PALE = hex('#EFE3C4');
const SAND_DARK = hex('#9C8860');
const CRAB = hex('#A9A28E');
const CRAB_PALE = hex('#DCD6C4');
const CRAB_DARK = hex('#615B4C');
const FOAM: Rgb = [250, 252, 249];

/** Lays another painter's picture on this one, turned about a point of its own. */
function lay(
  ctx: CanvasRenderingContext2D,
  painter: Painter,
  at: Point,
  own: Point,
  rotation: number,
  scale: number,
  flip = false,
): void {
  const canvas = document.createElement('canvas');
  canvas.width = painter.width;
  canvas.height = painter.height;
  const sheet = canvas.getContext('2d');
  if (!sheet) return;
  painter.paint(sheet, painter.width, painter.height);
  ctx.save();
  ctx.translate(at.x, at.y);
  if (flip) ctx.scale(1, -1);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.drawImage(canvas, -own.x, -own.y);
  ctx.restore();
}

/** A sand crab from above, its head to the right: a smooth grey barrel, blunt at both ends. */
const sandCrab: Painter = {
  width: 150,
  height: 100,
  paint(ctx, width, height) {
    const random = seededRandom(2301);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 5, cy + 7, 58, SHADE, 0.35, 0.3);
    // Short flat legs, folded close along each side.
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 4; leg++) {
        const x = cx + 26 - leg * 17;
        ctx.beginPath();
        ctx.ellipse(x, cy + side * 27, 12, 5.5, side * 0.6, 0, TAU);
        softFill(ctx, rgba(mix(CRAB, CRAB_DARK, 0.3), 1), CRAB_DARK, 3, 0.5);
      }
    }
    const back: Point[] = [];
    for (let index = 0; index < 36; index++) {
      const angle = (index / 36) * TAU;
      const nose = Math.cos(angle) > 0 ? 1 : 0.94;
      back.push({ x: cx + Math.cos(angle) * 54 * nose, y: cy + Math.sin(angle) * 27 });
    }
    tracePath(ctx, back);
    softFill(ctx, litWash(ctx, cx, cy, 54, CRAB_PALE, CRAB, CRAB_DARK), CRAB_DARK, 4, 0.6);
    ctx.save();
    tracePath(ctx, back);
    ctx.clip();
    // The joins of its shell, bowed across the back.
    for (const [at, bow] of [
      [18, 9],
      [-22, -8],
      [-33, -8],
      [-42, -7],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(cx + at, cy - 30);
      ctx.quadraticCurveTo(cx + at + bow, cy, cx + at, cy + 30);
      ctx.strokeStyle = rgba(CRAB_DARK, 0.45);
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }
    speckle(
      ctx,
      random,
      90,
      { x: cx - 52, y: cy - 26, w: 104, h: 52 },
      [0.6, 1.8],
      CRAB_DARK,
      [0.12, 0.35],
    );
    ctx.restore();
    // Two eyes on thin stalks.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + 50, cy + side * 6);
      ctx.lineTo(cx + 62, cy + side * 10);
      ctx.strokeStyle = rgba(CRAB_DARK, 0.8);
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + 63, cy + side * 10.5, 2.4, 0, TAU);
      ctx.fillStyle = rgba([34, 32, 30], 0.95);
      ctx.fill();
    }
  },
};

/** Its two feathery antennae, held up out of the sand: plumes that open to the right. */
const feathers: Painter = {
  width: 130,
  height: 130,
  paint(ctx, _width, height) {
    const cy = height / 2;
    for (const side of [-1, 1]) {
      const stem = sampleCurve(
        [
          { x: 12, y: cy + side * 4 },
          { x: 46, y: cy + side * 16 },
          { x: 82, y: cy + side * 32 },
          { x: 108, y: cy + side * 50 },
        ],
        30,
      );
      stem.forEach((point, index) => {
        if (index < 5) return;
        const next = stem[Math.min(stem.length - 1, index + 1)] as Point;
        const before = stem[index - 1] as Point;
        const along = Math.atan2(next.y - before.y, next.x - before.x);
        const long = 17 * Math.sin((index / stem.length) * Math.PI * 0.85 + 0.25);
        for (const barb of [-1, 1]) {
          const angle = along + barb * 0.95;
          ctx.beginPath();
          ctx.moveTo(point.x, point.y);
          ctx.quadraticCurveTo(
            point.x + Math.cos(angle) * long * 0.6,
            point.y + Math.sin(angle) * long * 0.6,
            point.x + Math.cos(angle - barb * 0.35) * long,
            point.y + Math.sin(angle - barb * 0.35) * long,
          );
          ctx.strokeStyle = rgba([92, 78, 66], 0.55);
          ctx.lineWidth = 1.1;
          ctx.stroke();
        }
      });
      traceLine(ctx, stem);
      ctx.strokeStyle = rgba([84, 70, 60], 0.85);
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  },
};

/** The front of a wave as it runs up the sand, seen from under it: lace, thick at its leading edge. */
const surf: Painter = {
  width: 1024,
  height: 240,
  paint(ctx, width, height) {
    const random = seededRandom(2311);
    // The leading edge is at the top, bowed in long lobes that join at the tile's sides.
    const edge = (x: number) =>
      46 +
      20 * Math.sin((x / width) * TAU * 2 + 0.6) +
      9 * Math.sin((x / width) * TAU * 5 + 2) +
      4 * Math.sin((x / width) * TAU * 11);
    for (let x = 0; x < width; x += 2) {
      const top = edge(x);
      const fall = ctx.createLinearGradient(0, top, 0, top + 150);
      fall.addColorStop(0, rgba(FOAM, 0.6));
      fall.addColorStop(0.12, rgba(FOAM, 0.34));
      fall.addColorStop(1, rgba(FOAM, 0));
      ctx.fillStyle = fall;
      ctx.fillRect(x, top, 2, 150);
    }
    for (let index = 0; index < 900; index++) {
      const x = random() * width;
      const behind = Math.pow(random(), 2.2) * 150;
      const r = 1.2 + random() * 5 * (1 - behind / 190);
      const y = edge(x) + behind;
      wrapped(
        width,
        x,
        y,
        r + 2,
        (px, py) => {
          ctx.beginPath();
          ctx.arc(px, py, r, 0, TAU);
          ctx.fillStyle = rgba(FOAM, (0.25 + random() * 0.5) * (1 - behind / 170));
          ctx.fill();
        },
        true,
      );
    }
    // Nothing of it past the picture's foot.
    ctx.clearRect(0, height - 2, width, 2);
  },
};

/** The hollow: a wide dish in the sand, pressed by a heavy body night after night. */
const hollow: Painter = {
  width: 900,
  height: 760,
  paint(ctx, width, height) {
    const random = seededRandom(2321);
    const [cx, cy] = [width / 2, height / 2];
    const rim = blob(random, cx, cy, 380, 0.05, 26, 0.82);
    ctx.save();
    ctx.filter = 'blur(14px)';
    tracePath(ctx, rim);
    ctx.fillStyle = rgba(SAND_PALE, 0.75);
    ctx.fill();
    ctx.translate(0, 0);
    tracePath(ctx, blob(random, cx + 6, cy + 6, 330, 0.05, 26, 0.8));
    const dish = ctx.createLinearGradient(cx - 240, cy - 230, cx + 240, cy + 230);
    dish.addColorStop(0, rgba(SAND_DARK, 0.95));
    dish.addColorStop(0.5, rgba(mix(SAND, SAND_DARK, 0.45), 0.95));
    dish.addColorStop(1, rgba(SAND, 0.95));
    ctx.fillStyle = dish;
    ctx.fill();
    ctx.restore();
    patches(
      ctx,
      random,
      18,
      { x: cx - 220, y: cy - 180, w: 440, h: 360 },
      [30, 90],
      [SAND_PALE, SAND_DARK],
      [0.05, 0.14],
    );
    // The scrapes of its flippers, going out over the rim.
    for (const [angle, long] of [
      [-0.75, 150],
      [-0.62, 130],
      [0.72, 150],
      [0.6, 120],
      [2.5, 90],
      [-2.45, 90],
    ] as const) {
      const from = { x: cx + Math.cos(angle) * 235, y: cy + Math.sin(angle) * 200 };
      const line = sampleCurve(
        [
          from,
          {
            x: from.x + Math.cos(angle * 1.2) * long * 0.5,
            y: from.y + Math.sin(angle * 1.2) * long * 0.5,
          },
          { x: from.x + Math.cos(angle) * long, y: from.y + Math.sin(angle) * long },
        ],
        12,
      );
      traceLine(ctx, line);
      ctx.lineCap = 'round';
      ctx.strokeStyle = rgba(SAND_DARK, 0.3);
      ctx.lineWidth = 15;
      ctx.stroke();
      ctx.strokeStyle = rgba(SAND_PALE, 0.3);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    speckle(
      ctx,
      random,
      260,
      { x: cx - 260, y: cy - 220, w: 520, h: 440 },
      [0.8, 2.4],
      SAND_DARK,
      [0.1, 0.3],
    );
  },
};

/**
 * The turtle asleep in it: the lagoon's own turtle, flippers folded back along
 * its shell, head low. Made of the parts it is given, so that the painted one
 * lies in the same way.
 */
export const turtleAsleepOf = (parts: Readonly<Record<string, Painter>>): Painter => ({
  width: 1000,
  height: 720,
  paint(ctx, _width, height) {
    const part = (name: string) => parts[name] as Painter;
    const shell = part('turtle.shell');
    const scale = 0.94;
    const left = 40;
    const top = (height - shell.height * scale) / 2;
    const at = (joint: Point, lower = false): Point => ({
      x: left + joint.x * scale,
      y: top + (lower ? shell.height - joint.y : joint.y) * scale,
    });
    glow(ctx, 450, height / 2 + 26, 345, [38, 34, 26], 0.6, 0.55);
    for (const lower of [false, true]) {
      lay(
        ctx,
        part('turtle.flipper.rear'),
        at(TURTLE_JOINTS.rearFlipper, lower),
        TURTLE_PART_JOINTS.rearFlipper,
        -2.75,
        scale * 0.92,
        lower,
      );
      lay(
        ctx,
        part('turtle.flipper.front'),
        at(TURTLE_JOINTS.frontFlipper, lower),
        TURTLE_PART_JOINTS.frontFlipper,
        -2.86,
        scale * 0.95,
        lower,
      );
    }
    lay(
      ctx,
      part('turtle.head'),
      { x: at(TURTLE_JOINTS.head).x - 26, y: at(TURTLE_JOINTS.head).y },
      TURTLE_PART_JOINTS.head,
      0.1,
      scale,
    );
    lay(ctx, shell, { x: left, y: top }, { x: 0, y: 0 }, 0, scale);
    // A night's worth of silt, settled on its back.
    const random = seededRandom(2331);
    speckle(
      ctx,
      random,
      320,
      { x: left + 130, y: height / 2 - 170, w: 520, h: 340 },
      [0.8, 2.6],
      SAND_PALE,
      [0.12, 0.4],
    );
  },
});

/** The pelican from below, on the bed as a shadow: long bent wings, a long bill. It faces right. */
const pelican: Painter = {
  width: 900,
  height: 760,
  paint(ctx, width, height) {
    const [cx, cy] = [width / 2 - 40, height / 2];
    ctx.save();
    ctx.filter = 'blur(9px)';
    ctx.fillStyle = 'rgba(16, 24, 32, 0.9)';
    for (const side of [-1, 1]) {
      tracePath(ctx, [
        { x: cx + 74, y: cy + side * 14 },
        { x: cx + 96, y: cy + side * 120 },
        { x: cx + 44, y: cy + side * 214 },
        { x: cx - 84, y: cy + side * 336 },
        { x: cx - 128, y: cy + side * 338 },
        { x: cx - 92, y: cy + side * 236 },
        { x: cx - 64, y: cy + side * 130 },
        { x: cx - 76, y: cy + side * 20 },
      ]);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.ellipse(cx - 6, cy, 128, 42, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 142, cy, 44, 24, 0, 0, TAU);
    ctx.fill();
    tracePath(ctx, [
      { x: cx + 160, y: cy - 14 },
      { x: cx + 330, y: cy - 4 },
      { x: cx + 330, y: cy + 4 },
      { x: cx + 160, y: cy + 14 },
    ]);
    ctx.fill();
    ctx.restore();
  },
};

export const covePainters: Readonly<Record<string, Painter>> = {
  'cove.sandCrab': sandCrab,
  'cove.sandCrab.feathers': feathers,
  'cove.hollow': hollow,
  'cove.turtleAsleep': turtleAsleepOf(lagoonAnimalPainters),
  'fx.surf': surf,
  'pelican.shadow': pelican,
};
