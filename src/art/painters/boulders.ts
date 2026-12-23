import { seededRandom } from '../../core/random';
import {
  blob,
  glow,
  hex,
  litWash,
  mix,
  onLayer,
  patches,
  rgba,
  sampleCurve,
  softFill,
  speckle,
  tracePath,
  traceRibbon,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';

/**
 * The boulders (doc 17, "Rocky coast"; doc 11): rocks as large as houses seen
 * from above, the dark ways in under them, the sea cucumber and the string of
 * sand it leaves, and the parrotfish asleep in its bubble. Light comes from
 * the upper left.
 */

const TAU = Math.PI * 2;
const SHADE: Rgb = [18, 24, 32];
const ROCK = hex('#6C675F');
const ROCK_PALE = hex('#A8A292');
const ROCK_DARK = hex('#35363A');
const CRUST = hex('#B98A8C');
const TURF = hex('#77824A');
const TURF_PALE = hex('#A9B072');
const TURF_DARK = hex('#434C2E');
const SAND_PALE = hex('#F1E8D2');
const SAND = hex('#D9CBA9');
const SAND_DARK = hex('#998A68');
const SKIN = hex('#5D4636');
const SKIN_PALE = hex('#A98C6C');
const SKIN_DARK = hex('#2C1F1A');
const SCALE = hex('#3F8F93');
const SCALE_PALE = hex('#9BD6C4');
const SCALE_DARK = hex('#1E4A5C');
const ROSE = hex('#D9848A');

/** The top of a rock as large as a house: broad worn faces, cracks, turf and crust on it. */
function giant(seed: number, squash: number): Painter {
  return {
    width: 1100,
    height: 1100,
    paint(ctx, width, height) {
      const random = seededRandom(seed);
      const [cx, cy] = [width / 2, height / 2];
      const r = 462;
      glow(ctx, cx + 34, cy + 40, 506, SHADE, 0.75, 0.8);
      onLayer(ctx, (sheet) => {
        // Its foot, in shade, and three faces stepping up toward the light.
        const faces = [
          { x: cx, y: cy, r, tone: mix(ROCK, ROCK_DARK, 0.5) },
          { x: cx - 26, y: cy - 30, r: r * 0.86, tone: mix(ROCK, ROCK_DARK, 0.12) },
          { x: cx - 66, y: cy - 76, r: r * 0.6, tone: mix(ROCK, ROCK_PALE, 0.22) },
          { x: cx - 96, y: cy - 112, r: r * 0.33, tone: mix(ROCK, ROCK_PALE, 0.42) },
        ];
        const edge = blob(random, 0, 0, 1, 0.045, 19, squash);
        for (const [index, face] of faces.entries()) {
          const shape =
            index === 0
              ? edge.map((p) => ({ x: face.x + p.x * face.r, y: face.y + p.y * face.r }))
              : blob(random, face.x, face.y, face.r, 0.09, 15, squash);
          tracePath(sheet, shape);
          sheet.save();
          sheet.filter = index === 0 ? 'none' : `blur(${12 - index * 2}px)`;
          sheet.fillStyle = litWash(
            sheet,
            face.x,
            face.y,
            face.r,
            mix(face.tone, ROCK_PALE, 0.4),
            face.tone,
            mix(face.tone, SHADE, 0.45),
          );
          sheet.fill();
          sheet.restore();
        }
        sheet.globalCompositeOperation = 'source-atop';
        const box = { x: cx - r, y: cy - r, w: 2 * r, h: 2 * r };
        patches(sheet, random, 80, box, [40, 150], [ROCK_PALE, ROCK_DARK, CRUST], [0.05, 0.14]);
        // Turf in broad soft mats where the light falls, crust down the sides. The mats
        // are softened all at once: a blur for each took over a second (T235).
        sheet.save();
        sheet.filter = 'blur(7px)';
        onLayer(sheet, (mats) => {
          for (let index = 0; index < 60; index++) {
            const angle = random() * TAU;
            const away = Math.sqrt(random()) * r * 0.72;
            const x = cx - 50 + Math.cos(angle) * away;
            const y = cy - 58 + Math.sin(angle) * away;
            const tone = random() < 0.35 ? TURF_PALE : random() < 0.6 ? TURF : TURF_DARK;
            tracePath(mats, blob(random, x, y, 22 + random() * 60, 0.35, 11));
            mats.fillStyle = rgba(tone, 0.2 + random() * 0.22);
            mats.fill();
          }
        });
        sheet.restore();
        for (let index = 0; index < 240; index++) {
          const angle = random() * TAU;
          const away = r * (0.68 + random() * 0.32);
          const x = cx + Math.cos(angle) * away;
          const y = cy + Math.sin(angle) * away * squash;
          tracePath(sheet, blob(random, x, y, 7 + random() * 24, 0.3, 9));
          sheet.fillStyle = rgba(mix(CRUST, ROCK_DARK, random() * 0.6), 0.14 + random() * 0.24);
          sheet.fill();
        }
        // Long cracks, each with a lit lip.
        for (let index = 0; index < 5; index++) {
          const angle = random() * TAU;
          const from = {
            x: cx + Math.cos(angle) * r * 0.98,
            y: cy + Math.sin(angle) * r * 0.98 * squash,
          };
          const turn = angle + Math.PI + (random() - 0.5) * 0.9;
          const long = r * (0.7 + random() * 0.6);
          const line: Point[] = [from];
          for (let step = 1; step <= 5; step++) {
            line.push({
              x: from.x + Math.cos(turn) * long * (step / 5) + (random() - 0.5) * 60,
              y: from.y + Math.sin(turn) * long * (step / 5) + (random() - 0.5) * 60,
            });
          }
          const path = sampleCurve(line, 60);
          sheet.save();
          sheet.translate(3, 4);
          traceRibbon(sheet, path, (t) => 9 * (1 - t) + 1);
          sheet.fillStyle = rgba(ROCK_PALE, 0.3);
          sheet.fill();
          sheet.restore();
          traceRibbon(sheet, path, (t) => 11 * (1 - t) + 1.2);
          sheet.fillStyle = rgba(SHADE, 0.75);
          sheet.fill();
        }
        speckle(sheet, random, 2600, box, [0.8, 2.8], ROCK_DARK, [0.12, 0.4]);
        speckle(sheet, random, 1500, box, [0.8, 2.4], ROCK_PALE, [0.12, 0.4]);
        speckle(sheet, random, 420, box, [1.4, 3.6], SAND_PALE, [0.2, 0.55]);
      });
    },
  };
}

/** A way in under a great rock, seen from above: a dark arch at its rim, opening to the right. */
const mouth: Painter = {
  width: 460,
  height: 560,
  paint(ctx, width, height) {
    const random = seededRandom(2621);
    const mid = height / 2;
    // The dark comes out from under the rock and thins on the sand.
    onLayer(ctx, (sheet) => {
      const arch = blob(random, 190, mid, 176, 0.05, 17, 1.2);
      sheet.save();
      sheet.filter = 'blur(9px)';
      tracePath(sheet, arch);
      sheet.fillStyle = rgba([6, 9, 14], 0.97);
      sheet.fill();
      sheet.restore();
      sheet.globalCompositeOperation = 'destination-out';
      const thin = sheet.createLinearGradient(230, 0, width - 60, 0);
      thin.addColorStop(0, 'rgba(0,0,0,0)');
      thin.addColorStop(1, 'rgba(0,0,0,1)');
      sheet.fillStyle = thin;
      sheet.fillRect(230, 0, width - 230, height);
    });
    // The rock's lip over it, lit along its edge.
    const lip = sampleCurve(
      [
        { x: 196, y: mid - 226 },
        { x: 96, y: mid - 150 },
        { x: 58, y: mid },
        { x: 96, y: mid + 150 },
        { x: 196, y: mid + 226 },
      ],
      40,
    );
    traceRibbon(
      ctx,
      lip,
      (t) => 3 + 34 * Math.pow(Math.sin(Math.PI * t), 0.8) + 5 * Math.sin(t * 23),
    );
    softFill(ctx, rgba(mix(ROCK, ROCK_DARK, 0.35), 1), SHADE, 10, 0.8);
    ctx.save();
    ctx.translate(-4, -5);
    traceRibbon(ctx, lip, (t) => 1 + 10 * Math.sin(Math.PI * t) + 2 * Math.sin(t * 31));
    ctx.fillStyle = rgba(ROCK_PALE, 0.4);
    ctx.fill();
    ctx.restore();
  },
};

/** The dark of a cave round a shrimp: nothing in the middle, nearly black further off. */
const dark: Painter = {
  width: 640,
  height: 640,
  paint(ctx, width, height) {
    const [cx, cy] = [width / 2, height / 2];
    const wash = ctx.createRadialGradient(cx, cy, 40, cx, cy, width / 2);
    wash.addColorStop(0, 'rgba(4,7,14,0)');
    wash.addColorStop(0.3, 'rgba(4,7,14,0.35)');
    wash.addColorStop(0.62, 'rgba(4,7,14,0.86)');
    wash.addColorStop(1, 'rgba(4,7,14,0.97)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, width, height);
  },
};

/** A sea cucumber from above, its mouth to the right: a thick soft roll, knobbly, dusted with sand. */
const cucumber: Painter = {
  width: 320,
  height: 130,
  paint(ctx, _width, height) {
    const random = seededRandom(2631);
    const mid = height / 2;
    ctx.save();
    ctx.translate(166, mid + 12);
    ctx.scale(1, 0.34);
    glow(ctx, 0, 0, 148, SHADE, 0.6, 0.5);
    ctx.restore();
    // The mouth's short branched feelers, spread on the sand.
    for (let index = 0; index < 11; index++) {
      const angle = (index / 10 - 0.5) * 2.3;
      const from = { x: 276, y: mid + Math.sin(angle) * 17 };
      const to = { x: from.x + Math.cos(angle) * 23, y: from.y + Math.sin(angle) * 23 };
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = rgba(SKIN_DARK, 0.9);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      for (const side of [-1, 0, 1]) {
        glow(ctx, to.x + side * 3, to.y + (side === 0 ? 3 : 0), 5, SKIN_PALE, 0.85, 0.3);
      }
    }
    const spine = sampleCurve(
      [
        { x: 34, y: mid + 5 },
        { x: 110, y: mid - 5 },
        { x: 200, y: mid + 4 },
        { x: 286, y: mid },
      ],
      50,
    );
    const wide = (t: number): number =>
      58 * Math.pow(Math.sin(Math.PI * Math.min(0.985, Math.max(0.015, t))), 0.34);
    traceRibbon(ctx, spine, wide);
    const fill = ctx.createLinearGradient(0, mid - 32, 0, mid + 32);
    fill.addColorStop(0, rgba(mix(SKIN, SKIN_PALE, 0.45), 1));
    fill.addColorStop(0.4, rgba(SKIN, 1));
    fill.addColorStop(1, rgba(SKIN_DARK, 1));
    softFill(ctx, fill, SKIN_DARK, 7, 0.7);
    ctx.save();
    traceRibbon(ctx, spine, wide);
    ctx.clip();
    for (let index = 0; index < 130; index++) {
      const t = random();
      const at = spine[Math.floor(t * 49)] as Point;
      const y = at.y + (random() - 0.5) * 52;
      const r = 2 + random() * 3.4;
      glow(ctx, at.x + 1, y + 2, r * 1.7, SKIN_DARK, 0.6, 0.2);
      ctx.beginPath();
      ctx.arc(at.x, y, r, 0, TAU);
      ctx.fillStyle = litWash(ctx, at.x, y, r, SKIN_PALE, mix(SKIN, SKIN_PALE, 0.3), SKIN);
      ctx.fill();
    }
    speckle(
      ctx,
      random,
      420,
      { x: 34, y: mid - 32, w: 252, h: 60 },
      [0.7, 1.9],
      SAND_PALE,
      [0.2, 0.65],
    );
    ctx.restore();
  },
};

/** One heap of the string of sand it leaves: a short fat coil of clean pale grains. */
const heap: Painter = {
  width: 90,
  height: 60,
  paint(ctx, width, height) {
    const random = seededRandom(2637);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 1, cy + 3, 27, SHADE, 0.22, 0.2);
    for (let index = 0; index < 5; index++) {
      const x = cx - 24 + index * 12;
      const y = cy + Math.sin(index * 1.9) * 4;
      tracePath(ctx, blob(random, x, y, 10 + random() * 2.5, 0.08, 9, 0.88));
      ctx.fillStyle = litWash(ctx, x, y, 12, SAND_PALE, mix(SAND, SAND_PALE, 0.4), SAND_DARK);
      ctx.fill();
    }
    speckle(
      ctx,
      random,
      90,
      { x: cx - 32, y: cy - 11, w: 64, h: 24 },
      [0.5, 1.3],
      SAND_DARK,
      [0.2, 0.5],
    );
  },
};

/** A parrotfish from above, asleep, its head to the right, and the bubble of mucus it has made round it. */
const parrotfish: Painter = {
  width: 760,
  height: 380,
  paint(ctx, width, height) {
    const random = seededRandom(2641);
    const mid = height / 2;
    ctx.save();
    ctx.translate(width / 2 + 8, mid + 26);
    ctx.scale(1, 0.5);
    glow(ctx, 0, 0, 290, SHADE, 0.5, 0.4);
    ctx.restore();
    // Tail, folded; side fins laid back along the body.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(168, mid);
      ctx.quadraticCurveTo(128, mid + side * 10, 84, mid + side * 26);
      ctx.quadraticCurveTo(108, mid + side * 5, 150, mid);
      ctx.closePath();
      softFill(ctx, rgba(mix(SCALE, ROSE, 0.35), 0.95), SCALE_DARK, 4, 0.6);
      ctx.beginPath();
      ctx.moveTo(478, mid + side * 52);
      ctx.quadraticCurveTo(420, mid + side * 100, 356, mid + side * 92);
      ctx.quadraticCurveTo(404, mid + side * 72, 430, mid + side * 50);
      ctx.closePath();
      const fin = ctx.createLinearGradient(478, 0, 356, 0);
      fin.addColorStop(0, rgba(SCALE, 0.95));
      fin.addColorStop(1, rgba(ROSE, 0.7));
      softFill(ctx, fin, SCALE_DARK, 4, 0.5);
    }
    const spine: Point[] = [];
    for (let index = 0; index <= 40; index++) spine.push({ x: 150 + (index / 40) * 450, y: mid });
    const wide = (t: number): number =>
      14 + 116 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.955 + 0.02), 1.3)), 0.72);
    traceRibbon(ctx, spine, wide);
    const fill = ctx.createLinearGradient(0, mid - 66, 0, mid + 66);
    fill.addColorStop(0, rgba(mix(SCALE, SCALE_PALE, 0.5), 1));
    fill.addColorStop(0.42, rgba(SCALE, 1));
    fill.addColorStop(1, rgba(SCALE_DARK, 1));
    softFill(ctx, fill, SCALE_DARK, 9, 0.7);
    ctx.save();
    traceRibbon(ctx, spine, wide);
    ctx.clip();
    // Large scales, each edged in rose, laid like tiles.
    for (let column = 0; column < 17; column++) {
      for (let row = -5; row <= 5; row++) {
        const x = 176 + column * 21;
        const y = mid + row * 15 + (column % 2 ? 7.5 : 0);
        ctx.beginPath();
        ctx.arc(x, y, 12, Math.PI * 0.62, Math.PI * 1.38);
        ctx.strokeStyle = rgba(row < 0 ? ROSE : mix(ROSE, SCALE_DARK, 0.5), 0.5);
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    }
    glow(ctx, 522, mid - 20, 76, SCALE_PALE, 0.4);
    // Bands of rose about the eye and the beak.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(600, mid + side * 14);
      ctx.quadraticCurveTo(552, mid + side * 34, 498, mid + side * 44);
      ctx.strokeStyle = rgba(ROSE, 0.75);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    speckle(
      ctx,
      random,
      260,
      { x: 160, y: mid - 62, w: 430, h: 124 },
      [0.8, 2],
      SCALE_PALE,
      [0.15, 0.45],
    );
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(600, mid, 12, 17, 0, -Math.PI / 2, Math.PI / 2);
    softFill(ctx, rgba([222, 214, 188], 1), SCALE_DARK, 4, 0.6);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(540, mid + side * 45, 9, 0, TAU);
      ctx.fillStyle = rgba([206, 176, 96], 1);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(541, mid + side * 47, 5, 0, TAU);
      ctx.fillStyle = 'rgba(14,16,22,1)';
      ctx.fill();
    }
    // The bubble: clear, a little milky, specks of sand caught on it, a sheen at the upper left.
    const skin = blob(random, width / 2 - 10, mid, 330, 0.03, 23, 0.52);
    tracePath(ctx, skin);
    const milk = ctx.createRadialGradient(width / 2, mid, 60, width / 2, mid, 335);
    milk.addColorStop(0, 'rgba(214,232,236,0.1)');
    milk.addColorStop(0.75, 'rgba(214,232,236,0.2)');
    milk.addColorStop(1, 'rgba(226,240,242,0.42)');
    ctx.fillStyle = milk;
    ctx.fill();
    ctx.strokeStyle = 'rgba(236,246,248,0.5)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.save();
    tracePath(ctx, skin);
    ctx.clip();
    speckle(
      ctx,
      random,
      240,
      { x: 40, y: 20, w: width - 80, h: height - 40 },
      [0.8, 2.2],
      SAND_PALE,
      [0.25, 0.7],
    );
    const sheen = sampleCurve(
      [
        { x: 120, y: mid - 74 },
        { x: 250, y: mid - 138 },
        { x: 430, y: mid - 146 },
      ],
      30,
    );
    traceRibbon(ctx, sheen, (t) => 15 * Math.sin(Math.PI * t));
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.fill();
    ctx.restore();
  },
};

export const boulderPainters: Readonly<Record<string, Painter>> = {
  'boulders.giant.a': giant(2601, 0.96),
  'boulders.giant.b': giant(2611, 0.9),
  'boulders.giant.c': giant(2617, 0.93),
  'boulders.mouth': mouth,
  'boulders.dark': dark,
  'boulders.seaCucumber': cucumber,
  'boulders.sandString': heap,
  'boulders.parrotfish': parrotfish,
};
