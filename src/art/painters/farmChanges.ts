import { TAU } from '../../core/movement/angles';
import { seededRandom } from '../../core/random';
import { MOOD_EXPRESSIONS } from '../expressions';
import { glow, hex, mix, rgba, sampleCurve, speckle, wrapped, type Painter } from '../paint';
import { paintImage } from '../paintImage';
import { drawStillShrimp } from '../stillShrimp';
import { BUBBLE, FILM, LINER, POND_GREEN, SEAM } from './farm';

/**
 * "Another pond" (doc 11; D51, T211): what can change in the farm's pond, and
 * the four pictures of the page where one is chosen. Seen from above, under
 * the same green water as the rest of the pond.
 */

/** Sand under the pond's green water, its lit grains and the shade in its ripples. */
const SAND = mix(hex('#A0905F'), POND_GREEN, 0.42);
const SAND_LIGHT = mix(hex('#D8C894'), POND_GREEN, 0.35);
const SAND_SHADE = mix(hex('#5E5236'), POND_GREEN, 0.4);

/** A floor of sand laid on the liner, a tile: low ripples, grains, and a little film. */
const pondSand: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(2111);
    ctx.fillStyle = rgba(SAND, 1);
    ctx.fillRect(0, 0, size, size);
    for (let index = 0; index < 24; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 90 + random() * 190;
      const color = random() < 0.5 ? SAND_LIGHT : SAND_SHADE;
      const alpha = 0.1 + random() * 0.14;
      wrapped(size, x, y, radius, (px, py) => glow(ctx, px, py, radius, color, alpha, 0.2));
    }
    // Low ripples the wheels' water leaves, broken, all much the same way.
    ctx.lineCap = 'round';
    for (let index = 0; index < 90; index++) {
      const x = random() * size;
      const y = random() * size;
      const length = 50 + random() * 120;
      const bend = (random() - 0.5) * 26;
      const lean = (random() - 0.5) * 34;
      const alpha = 0.12 + random() * 0.16;
      wrapped(size, x, y, length, (px, py) => {
        for (const [down, color] of [
          [0, SAND_SHADE],
          [-5, SAND_LIGHT],
        ] as const) {
          ctx.strokeStyle = rgba(color, alpha);
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(px - length / 2, py - lean / 2 + down);
          ctx.quadraticCurveTo(px, py + bend + down, px + length / 2, py + lean / 2 + down);
          ctx.stroke();
        }
      });
    }
    const whole = { x: 0, y: 0, w: size, h: size };
    speckle(ctx, random, 2600, whole, [0.7, 1.7], SAND_LIGHT, [0.2, 0.55]);
    speckle(ctx, random, 2200, whole, [0.7, 1.8], SAND_SHADE, [0.2, 0.5]);
    for (let index = 0; index < 9; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 50 + random() * 90;
      wrapped(size, x, y, radius, (px, py) => glow(ctx, px, py, radius, FILM, 0.18, 0.2));
    }
  },
};

/**
 * The sand over a stranger dug in, from its tail to just behind its eyes: a
 * low mound, a little darker where it was turned over, soft at its rim. Its
 * head points right; the body's own point is at 0.7 of the width.
 */
const pondDug: Painter = {
  width: 256,
  height: 146,
  paint(ctx, width, height) {
    const random = seededRandom(2112);
    const rim = width * 0.12;
    ctx.save();
    ctx.filter = 'blur(7px)';
    ctx.fillStyle = rgba(mix(SAND, SAND_SHADE, 0.12), 1);
    ctx.beginPath();
    ctx.roundRect(rim, rim, width - rim * 2, height - rim * 2, (height - rim * 2) / 2);
    ctx.fill();
    ctx.restore();
    // Only on the mound itself, so its rim stays soft.
    ctx.globalCompositeOperation = 'source-atop';
    glow(ctx, width * 0.42, height * 0.36, height * 0.42, SAND_LIGHT, 0.35);
    glow(ctx, width * 0.55, height * 0.78, height * 0.4, SAND_SHADE, 0.4);
    const inside = { x: 0, y: 0, w: width, h: height };
    speckle(ctx, random, 150, inside, [0.8, 1.9], SAND_LIGHT, [0.25, 0.6]);
    speckle(ctx, random, 170, inside, [0.8, 2], SAND_SHADE, [0.25, 0.6]);
    ctx.globalCompositeOperation = 'source-over';
  },
};

/** The fabric, clean at first and then stained by the water, and the pole it hangs from. */
const CLOTH = mix(hex('#C9CCB8'), POND_GREEN, 0.34);
const CLOTH_SHADE = mix(hex('#6F7561'), POND_GREEN, 0.4);
const POLE = mix(hex('#E4E6DC'), POND_GREEN, 0.2);

/**
 * A sheet of fabric hung in the water from a floating pole, seen from above:
 * the pole along the top, and the sheet below it, pushed aside by the slow
 * water so that it shows its folds. Its hem is uneven, and film grows on it.
 * Drawn above the shrimp.
 */
const pondSheet: Painter = {
  width: 640,
  height: 360,
  paint(ctx, width, height) {
    const random = seededRandom(2113);
    const left = width * 0.06;
    const right = width * 0.94;
    const top = height * 0.17;
    // The hem, nearly straight, lifted here and there by the water, further out at one end.
    const hem = sampleCurve(
      Array.from({ length: 7 }, (_, index) => ({
        x: left + 6 + ((right - left - 26) * index) / 6,
        y: height * (0.78 + index * 0.016 + (random() - 0.5) * 0.075),
      })),
      64,
    );
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(left, top);
      ctx.lineTo(right, top);
      for (const point of [...hem].reverse()) ctx.lineTo(point.x, point.y);
      ctx.closePath();
    };
    ctx.save();
    ctx.shadowColor = rgba(SEAM, 0.6);
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    outline();
    const fill = ctx.createLinearGradient(0, top, 0, height * 0.86);
    fill.addColorStop(0, rgba(CLOTH, 0.98));
    fill.addColorStop(0.6, rgba(mix(CLOTH, CLOTH_SHADE, 0.3), 0.94));
    fill.addColorStop(1, rgba(mix(CLOTH, CLOTH_SHADE, 0.55), 0.86));
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.restore();

    ctx.save();
    outline();
    ctx.clip();
    // Folds run from the pole to the hem: a shade and a light beside it.
    ctx.filter = 'blur(5px)';
    for (let index = 0; index < 7; index++) {
      const x = left + ((index + random() * 0.9) / 7) * (right - left);
      const sway = 20 + (random() - 0.5) * 90;
      const wide = 14 + random() * 26;
      const alpha = 0.1 + random() * 0.18;
      for (const [aside, color] of [
        [0, CLOTH_SHADE],
        [wide, hex('#DDE0CC')],
      ] as const) {
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.moveTo(x + aside, top);
        ctx.quadraticCurveTo(x + aside + sway * 0.2, height * 0.5, x + aside + sway, height * 0.92);
        ctx.stroke();
      }
    }
    ctx.filter = 'none';
    // The weave.
    ctx.lineWidth = 1;
    ctx.strokeStyle = rgba(CLOTH_SHADE, 0.14);
    for (let x = left; x < right; x += 6) {
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = top; y < height; y += 6) {
      ctx.beginPath();
      ctx.moveTo(left, y);
      ctx.lineTo(right, y);
      ctx.stroke();
    }
    for (let index = 0; index < 16; index++) {
      const x = left + random() * (right - left);
      const y = height * (0.35 + random() * 0.5);
      glow(ctx, x, y, 18 + random() * 44, FILM, 0.16 + random() * 0.2, 0.2);
    }
    speckle(
      ctx,
      random,
      240,
      { x: left, y: top, w: right - left, h: height * 0.7 },
      [0.8, 2],
      FILM,
      [0.2, 0.5],
    );
    ctx.restore();

    // The pole, round, lit from above, tied to the sheet.
    const thick = height * 0.055;
    const pole = ctx.createLinearGradient(0, top - thick, 0, top + thick * 0.6);
    pole.addColorStop(0, rgba(POLE, 1));
    pole.addColorStop(1, rgba(mix(POLE, CLOTH_SHADE, 0.7), 1));
    ctx.fillStyle = pole;
    ctx.beginPath();
    ctx.roundRect(left - 16, top - thick, right - left + 32, thick * 1.6, thick * 0.8);
    ctx.fill();
    ctx.strokeStyle = rgba(CLOTH_SHADE, 0.8);
    ctx.lineWidth = 3;
    for (let index = 0; index < 7; index++) {
      const x = left + 20 + ((right - left - 40) * index) / 6;
      ctx.beginPath();
      ctx.moveTo(x - 3, top - thick - 1);
      ctx.lineTo(x + 3, top + thick * 0.7);
      ctx.stroke();
    }
  },
};

/** The size of the page's pictures, and of a shrimp in them. */
const PANEL = { width: 640, height: 500 };
const BODY = 178;

interface InPanel {
  x: number;
  y: number;
  heading: number;
  size?: number;
}

/** One of the page's pictures: the floor, what lies on it, the green water over it all, then what is above. */
function panel(
  floor: 'farm.pond.liner' | 'farm.pond.sand',
  below: (ctx: CanvasRenderingContext2D, shrimp: (one: InPanel) => void) => void,
  above?: (ctx: CanvasRenderingContext2D) => void,
): Painter {
  return {
    ...PANEL,
    paint(ctx, width, height) {
      ctx.drawImage(paintImage(floor), 0, 0, width * 1.4, height * 1.4, 0, 0, width, height);
      below(ctx, (one) =>
        drawStillShrimp(ctx, {
          ...one,
          expression: MOOD_EXPRESSIONS.calm,
          look: { bodyLengthPx: BODY * (one.size ?? 1), antennaLength: 0.75 },
        }),
      );
      ctx.fillStyle = rgba(POND_GREEN, 0.22);
      ctx.fillRect(0, 0, width, height);
      above?.(ctx);
      // The water closes toward the edges.
      const murk = ctx.createRadialGradient(
        width / 2,
        height / 2,
        height * 0.3,
        width / 2,
        height / 2,
        width * 0.66,
      );
      murk.addColorStop(0, rgba(POND_GREEN, 0));
      murk.addColorStop(1, rgba(mix(POND_GREEN, LINER, 0.3), 0.85));
      ctx.fillStyle = murk;
      ctx.fillRect(0, 0, width, height);
    },
  };
}

function picture(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  width: number,
  rotation = 0,
  origin = 0.5,
): void {
  const image = paintImage(name);
  const height = (width * image.height) / image.width;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.drawImage(image, -width * origin, -height / 2, width, height);
  ctx.restore();
}

/** Two of them, and the bare floor between. */
const changeFewer = panel('farm.pond.liner', (_ctx, shrimp) => {
  shrimp({ x: 190, y: 330, heading: -0.5 });
  shrimp({ x: 500, y: 130, heading: 2.7, size: 0.9 });
});

/** One dug in, its eyes and antennae out; one on the sand. */
const changeSand = panel('farm.pond.sand', (ctx, shrimp) => {
  shrimp({ x: 215, y: 175, heading: 0.35, size: 0.9 });
  shrimp({ x: 400, y: 335, heading: -0.3 });
  picture(ctx, 'farm.pond.dug', 400, 335, BODY * 1.34, -0.3, 0.7);
});

/** One comes out from under a sheet. */
const changeSheets = panel(
  'farm.pond.liner',
  (ctx, shrimp) => {
    glow(ctx, 330, 250, 230, SEAM, 0.75, 0.2);
    shrimp({ x: 350, y: 365, heading: 1.1 });
  },
  (ctx) => picture(ctx, 'farm.pond.sheet', 320, 205, 540, -0.08),
);

/** A wheel's bubbles come down through the water. */
const changeAir = panel(
  'farm.pond.liner',
  (_ctx, shrimp) => {
    shrimp({ x: 200, y: 370, heading: -0.7 });
    shrimp({ x: 480, y: 390, heading: -2.3, size: 0.9 });
  },
  (ctx) => {
    ctx.save();
    ctx.globalAlpha = 0.95;
    // Seen whole, it drives the water down the picture, toward them.
    picture(ctx, 'farm.pond.wheel', 330, 175, 430, Math.PI / 2);
    ctx.restore();
    const random = seededRandom(2114);
    for (let index = 0; index < 70; index++) {
      const x = 60 + random() * 520;
      const y = 150 + random() * 300;
      const r = 2 + random() ** 2 * 9;
      ctx.strokeStyle = rgba(BUBBLE, 0.65);
      ctx.fillStyle = rgba(BUBBLE, 0.2);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
  },
);

export const farmChangePainters: Record<string, Painter> = {
  'farm.pond.sand': pondSand,
  'farm.pond.dug': pondDug,
  'farm.pond.sheet': pondSheet,
  'farm.change.fewer': changeFewer,
  'farm.change.sand': changeSand,
  'farm.change.sheets': changeSheets,
  'farm.change.air': changeAir,
};
