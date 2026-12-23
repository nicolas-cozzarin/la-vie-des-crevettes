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
  traceLine,
  tracePath,
  traceRibbon,
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';
import { slate } from './channel';

/**
 * The reef (doc 17, "Rocky coast"; doc 11): heads of coral on rock, sea fans,
 * urchins with long spines, the gardener fish and its lawn, the spiny lobster
 * in its hole, and the octopus's arm. The most colour on the coast. Light
 * comes from the upper left.
 */

const TAU = Math.PI * 2;
const SHADE: Rgb = [22, 30, 38];
const SAND = hex('#DDD3BC');
const SAND_PALE = hex('#F4EEDF');
const SAND_DARK = hex('#A3967C');
const ROCK = hex('#776A60');
const GOLD = hex('#B79A4C');
const GOLD_PALE = hex('#E8D591');
const GOLD_DARK = hex('#665121');
const ROSE = hex('#B4707C');
const ROSE_PALE = hex('#F0C6C4');
const ROSE_DARK = hex('#5E2F42');
const JADE = hex('#6E9478');
const JADE_PALE = hex('#BFD8B2');
const JADE_DARK = hex('#2F4E45');
const SPONGE = hex('#D9743A');
const SPONGE_PALE = hex('#F6AE73');
const SPONGE_DARK = hex('#8A3E1C');
const VIOLET = hex('#8C5AA0');
const VIOLET_PALE = hex('#CFA6DC');
const VIOLET_DARK = hex('#472A5C');
const AMBER = hex('#D3A03C');
const AMBER_PALE = hex('#F5DA8C');
const AMBER_DARK = hex('#7E5719');
const TURF = hex('#74893A');
const TURF_PALE = hex('#C2CC7A');
const TURF_DARK = hex('#3B4A22');
const INK: Rgb = [20, 16, 26];

type Tones = readonly [base: Rgb, pale: Rgb, dark: Rgb];

/** The floor between the heads of coral: pale coral sand, with broken branches in it. Repeats. */
const bed: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(2401);
    ctx.fillStyle = rgba(SAND, 1);
    ctx.fillRect(0, 0, size, size);
    for (let index = 0; index < 80; index++) {
      const r = 70 + random() * 160;
      const color = [SAND_PALE, SAND_DARK, SAND_PALE, ROSE, JADE][Math.floor(random() * 5)] as Rgb;
      const alpha = (color === ROSE || color === JADE ? 0.03 : 0.08) + random() * 0.06;
      wrapped(size, random() * size, random() * size, r, (x, y) =>
        glow(ctx, x, y, r, color, alpha),
      );
    }
    const all = { x: 0, y: 0, w: size, h: size };
    speckle(ctx, random, 5200, all, [0.6, 2], SAND_PALE, [0.25, 0.65]);
    speckle(ctx, random, 3400, all, [0.6, 1.8], SAND_DARK, [0.2, 0.5]);
    speckle(ctx, random, 420, all, [0.8, 2.2], ROSE, [0.25, 0.55]);
    for (let index = 0; index < 120; index++) {
      const long = 8 + random() * 18;
      const turn = random() * TAU;
      const seed = Math.floor(random() * 1e6);
      wrapped(size, random() * size, random() * size, long + 6, (x, y) =>
        paintTwig(ctx, seededRandom(seed), x, y, long, turn),
      );
    }
  },
};

/** A broken bit of branching coral, bleached and worn round. */
function paintTwig(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  x: number,
  y: number,
  long: number,
  turn: number,
): void {
  const tone = mix(SAND_PALE, random() < 0.25 ? ROSE_PALE : SAND, random() * 0.8);
  const stub = (from: Point, angle: number, size: number, wide: number) => {
    const to = { x: from.x + Math.cos(angle) * size, y: from.y + Math.sin(angle) * size };
    for (const [dx, dy, color, alpha] of [
      [1.8, 2.6, SAND_DARK, 0.5],
      [0, 0, tone, 1],
      [-0.8, -1, SAND_PALE, 0.5],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(from.x + dx, from.y + dy);
      ctx.lineTo(to.x + dx, to.y + dy);
      ctx.strokeStyle = rgba(color, alpha);
      ctx.lineWidth = dx < 0 ? wide * 0.3 : wide;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    return to;
  };
  const start = { x: x - (Math.cos(turn) * long) / 2, y: y - (Math.sin(turn) * long) / 2 };
  const wide = 3.4 + random() * 3;
  stub(start, turn, long, wide);
  const joint = {
    x: start.x + Math.cos(turn) * long * 0.45,
    y: start.y + Math.sin(turn) * long * 0.45,
  };
  if (long > 14) stub(joint, turn + (random() < 0.5 ? -0.9 : 0.9), long * 0.45, wide * 0.8);
}

/** A loose piece of it, lying on the bed. */
const rubble: Painter = {
  width: 80,
  height: 80,
  paint(ctx, width, height) {
    const random = seededRandom(2407);
    glow(ctx, width / 2 + 3, height / 2 + 4, 32, SHADE, 0.28, 0.1);
    paintTwig(ctx, random, width / 2, height / 2, 48, 0.5);
    paintTwig(ctx, random, width / 2 - 6, height / 2 + 12, 24, -1.1);
  },
};

/** A stretch of the reef's own rock, bare of sand: knobbly, crusted pink, with turf in its dips. */
const pavement: Painter = {
  width: 900,
  height: 820,
  paint(ctx, width, height) {
    const random = seededRandom(2405);
    const [cx, cy] = [width / 2, height / 2];
    onLayer(ctx, (sheet) => {
      // Its edge runs out under the sand: many soft lobes, not one outline.
      sheet.save();
      sheet.filter = 'blur(16px)';
      for (let index = 0; index < 15; index++) {
        const angle = (index / 15) * TAU + random() * 0.3;
        const away = index % 3 === 0 ? 90 : 170 + random() * 60;
        const at = { x: cx + Math.cos(angle) * away * 1.1, y: cy + Math.sin(angle) * away };
        tracePath(sheet, blob(random, at.x, at.y, 110 + random() * 50, 0.2, 13));
        sheet.fillStyle = rgba(mix(mix(ROCK, SAND_DARK, 0.3), ROSE, 0.12 + random() * 0.14), 0.88);
        sheet.fill();
      }
      sheet.restore();
      sheet.globalCompositeOperation = 'source-atop';
      const box = { x: 40, y: 40, w: width - 80, h: height - 80 };
      patches(sheet, random, 70, box, [30, 110], [ROSE, ROCK, SAND_DARK, ROSE_PALE], [0.1, 0.24]);
      // Knobs and dips, each lit from the upper left.
      for (let index = 0; index < 330; index++) {
        const x = box.x + random() * box.w;
        const y = box.y + random() * box.h;
        const r = 7 + random() * 24;
        glow(sheet, x + r * 0.35, y + r * 0.45, r * 1.2, SHADE, 0.3, 0.3);
        tracePath(sheet, blob(random, x, y, r, 0.16, 10));
        const tone = mix(ROCK, random() < 0.55 ? ROSE : SAND_DARK, random() * 0.55);
        sheet.fillStyle = litWash(
          sheet,
          x,
          y,
          r,
          mix(tone, ROSE_PALE, 0.4),
          tone,
          mix(tone, SHADE, 0.4),
          0.6,
        );
        sheet.fill();
      }
      for (let index = 0; index < 46; index++) {
        glow(
          sheet,
          box.x + random() * box.w,
          box.y + random() * box.h,
          16 + random() * 34,
          random() < 0.6 ? TURF_DARK : TURF,
          0.32,
        );
      }
      speckle(sheet, random, 1500, box, [0.8, 2.4], ROSE_PALE, [0.12, 0.4]);
      speckle(sheet, random, 1100, box, [0.8, 2.2], SHADE, [0.12, 0.35]);
    });
  },
};

/** A massive head: round lobes crowded together, each with its own light and its fine cups. */
function lobedCoral(seed: number, [base, pale, dark]: Tones, lobes: number): Painter {
  return {
    width: 560,
    height: 560,
    paint(ctx, width, height) {
      const random = seededRandom(seed);
      const [cx, cy] = [width / 2, height / 2];
      glow(ctx, cx + 26, cy + 32, 264, SHADE, 0.5, 0.55);
      tracePath(ctx, blob(random, cx, cy, 186, 0.06, 19));
      softFill(ctx, rgba(mix(dark, SHADE, 0.35), 1), SHADE, 12, 0.7);
      // From the rim in, so that the middle ones lie on top.
      const spots: { x: number; y: number; r: number; away: number }[] = [];
      for (let tries = 0; tries < 900 && spots.length < lobes; tries++) {
        const angle = random() * TAU;
        const away = Math.sqrt(random()) * 176;
        const r = 30 + (1 - away / 176) * 26 + random() * 16;
        const spot = { x: cx + Math.cos(angle) * away, y: cy + Math.sin(angle) * away, r, away };
        if (spots.every((one) => Math.hypot(one.x - spot.x, one.y - spot.y) > (one.r + r) * 0.52))
          spots.push(spot);
      }
      spots.sort((a, b) => b.away - a.away);
      for (const { x, y, r, away } of spots) {
        glow(ctx, x + r * 0.22, y + r * 0.3, r * 1.25, SHADE, 0.5, 0.55);
        const lift = 1 - away / 210;
        const tone = mix(base, random() < 0.5 ? pale : dark, random() * 0.22);
        tracePath(ctx, blob(random, x, y, r, 0.07, 13));
        ctx.save();
        ctx.fillStyle = litWash(
          ctx,
          x,
          y,
          r * 1.06,
          mix(tone, pale, 0.5 + 0.3 * lift),
          tone,
          mix(tone, dark, 0.75),
        );
        ctx.fill();
        ctx.clip();
        speckle(
          ctx,
          random,
          Math.round(r * 5),
          { x: x - r, y: y - r, w: 2 * r, h: 2 * r },
          [0.8, 1.9],
          dark,
          [0.12, 0.36],
        );
        speckle(
          ctx,
          random,
          Math.round(r * 2),
          { x: x - r, y: y - r, w: 1.4 * r, h: 1.4 * r },
          [0.7, 1.5],
          pale,
          [0.25, 0.6],
        );
        ctx.restore();
      }
    },
  };
}

/** A bush of short thick branches, seen from above: knobs that end in pale tips. */
const bushCoral: Painter = {
  width: 560,
  height: 560,
  paint(ctx, width, height) {
    const random = seededRandom(2421);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 26, cy + 32, 262, SHADE, 0.5, 0.55);
    tracePath(ctx, blob(random, cx, cy, 206, 0.08, 21));
    softFill(ctx, rgba(mix(ROSE_DARK, SHADE, 0.5), 1), SHADE, 12, 0.7);
    // The branches lean out from the middle: long at the rim, end on in the middle.
    const branches: { angle: number; away: number }[] = [];
    for (let ring = 0; ring < 7; ring++) {
      const away = 202 - ring * 31;
      const count = Math.max(1, Math.round((away * TAU) / 40));
      for (let index = 0; index < count; index++) {
        branches.push({
          angle: ((index + (ring % 2) / 2) / count) * TAU + (random() - 0.5) * 0.12,
          away: away + (random() - 0.5) * 16,
        });
      }
    }
    for (const { angle, away } of branches) {
      const tip = { x: cx + Math.cos(angle) * away, y: cy + Math.sin(angle) * away };
      const lean = 18 + (away / 202) * 44;
      const root = { x: tip.x - Math.cos(angle) * lean, y: tip.y - Math.sin(angle) * lean };
      const tone = mix(ROSE, random() < 0.5 ? ROSE_PALE : ROSE_DARK, random() * 0.25);
      ctx.lineCap = 'round';
      for (const [dx, dy, wide, color, alpha] of [
        [5, 7, 25, SHADE, 0.35],
        [0, 0, 23, mix(tone, ROSE_DARK, 0.55), 1],
        [-1.5, -2, 17, tone, 0.9],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(root.x + dx, root.y + dy);
        ctx.lineTo(tip.x + dx, tip.y + dy);
        ctx.strokeStyle = rgba(color, alpha);
        ctx.lineWidth = wide;
        ctx.stroke();
      }
      // Two or three knobs at the end of each, pale where it grows.
      for (let knob = 0; knob < 3; knob++) {
        const turn = angle + (knob - 1) * 0.95;
        const [x, y] = [tip.x + Math.cos(turn) * 8, tip.y + Math.sin(turn) * 8];
        const r = 8 + random() * 3.5;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = litWash(ctx, x, y, r, ROSE_PALE, mix(tone, ROSE_PALE, 0.35), tone);
        ctx.fill();
      }
    }
  },
};

/** An encrusting sponge: a flat, lumpy sheet with a few dark mouths. */
function crust(seed: number, [base, pale, dark]: Tones): Painter {
  return {
    width: 200,
    height: 180,
    paint(ctx, width, height) {
      const random = seededRandom(seed);
      const [cx, cy] = [width / 2, height / 2];
      const shape = blob(random, cx, cy, 72, 0.24, 15, 0.86);
      glow(ctx, cx + 4, cy + 6, 84, SHADE, 0.28, 0.5);
      tracePath(ctx, shape);
      softFill(ctx, litWash(ctx, cx, cy, 82, mix(base, pale, 0.6), base, dark), dark, 5, 0.6);
      ctx.save();
      tracePath(ctx, shape);
      ctx.clip();
      const box = { x: cx - 80, y: cy - 70, w: 160, h: 140 };
      patches(ctx, random, 22, box, [8, 24], [pale, dark], [0.1, 0.26]);
      speckle(ctx, random, 220, box, [0.7, 1.8], dark, [0.15, 0.4]);
      for (let index = 0; index < 6; index++) {
        const x = cx + (random() - 0.5) * 94;
        const y = cy + (random() - 0.5) * 78;
        const r = 3.2 + random() * 3;
        glow(ctx, x - 1, y - 1, r * 2.4, pale, 0.75, 0.3);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fillStyle = rgba(mix(dark, INK, 0.5), 0.9);
        ctx.fill();
      }
      ctx.restore();
    },
  };
}

/** A sea fan bent over by the swell: a flat net of fine branches, spread from its foot at the left. */
function seaFan(seed: number, [base, pale, dark]: Tones): Painter {
  return {
    width: 640,
    height: 560,
    paint(ctx, _width, height) {
      const random = seededRandom(seed);
      const foot = { x: 60, y: height / 2 };
      glow(ctx, 350, height / 2 + 22, 262, SHADE, 0.3, 0.25);
      const twigs: { line: Point[]; wide: number }[] = [];
      const grow = (from: Point, angle: number, long: number, wide: number, depth: number) => {
        const bend = (random() - 0.5) * 0.3;
        const line = sampleCurve(
          [
            from,
            {
              x: from.x + Math.cos(angle) * long * 0.5,
              y: from.y + Math.sin(angle) * long * 0.5,
            },
            {
              x: from.x + Math.cos(angle + bend) * long,
              y: from.y + Math.sin(angle + bend) * long,
            },
          ],
          8,
        );
        twigs.push({ line, wide });
        if (depth === 0) return;
        const end = line[line.length - 1] as Point;
        const open = 0.2 + random() * 0.13;
        grow(end, angle + bend + open, long * (0.76 + random() * 0.14), wide * 0.72, depth - 1);
        grow(end, angle + bend - open, long * (0.76 + random() * 0.14), wide * 0.72, depth - 1);
      };
      for (const angle of [-0.5, -0.17, 0.19, 0.52]) grow(foot, angle, 118, 10, 6);
      // It is one flat blade: whatever would grow out of it is not there.
      const within = (point: Point): boolean =>
        Math.hypot((point.x - 330) / 282, (point.y - foot.y) / 244) < 0.97;
      onLayer(ctx, (sheet) => {
        sheet.lineCap = 'round';
        // The net between the branches: fine cross threads.
        sheet.strokeStyle = rgba(base, 0.5);
        sheet.lineWidth = 1.5;
        for (const { line } of twigs) {
          for (const point of [line[2], line[5], line[7]]) {
            if (!point || !within(point)) continue;
            const angle = Math.atan2(point.y - foot.y, point.x - foot.x) + Math.PI / 2;
            const long = 10 + random() * 12;
            sheet.beginPath();
            sheet.moveTo(point.x - Math.cos(angle) * long, point.y - Math.sin(angle) * long);
            sheet.quadraticCurveTo(
              point.x + (random() - 0.5) * 9,
              point.y + (random() - 0.5) * 9,
              point.x + Math.cos(angle) * long,
              point.y + Math.sin(angle) * long,
            );
            sheet.stroke();
          }
        }
        for (const { line, wide } of twigs) {
          if (!within(line[line.length - 1] as Point)) continue;
          traceLine(sheet, line);
          sheet.strokeStyle = rgba(mix(base, dark, Math.min(0.75, wide / 11)), 0.95);
          sheet.lineWidth = Math.max(1.8, wide);
          sheet.stroke();
          sheet.save();
          sheet.translate(-wide * 0.16 - 0.4, -wide * 0.2 - 0.5);
          traceLine(sheet, line);
          sheet.strokeStyle = rgba(pale, 0.5);
          sheet.lineWidth = Math.max(0.8, wide * 0.3);
          sheet.stroke();
          sheet.restore();
        }
      });
      tracePath(ctx, blob(random, foot.x, foot.y, 17, 0.15, 11));
      softFill(ctx, litWash(ctx, foot.x, foot.y, 18, base, dark, SHADE), SHADE, 6, 0.6);
    },
  };
}

/** An urchin whose spines are longer than a shrimp is wide: a dark ball in a burst of needles. */
const longSpines: Painter = {
  width: 600,
  height: 600,
  paint(ctx, width, height) {
    const random = seededRandom(2461);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 16, cy + 22, 250, SHADE, 0.36, 0.15);
    ctx.lineCap = 'round';
    for (let index = 0; index < 190; index++) {
      const angle = random() * TAU;
      // Those that stand up toward us look short, and lie on top.
      const flat = 0.35 + 0.65 * Math.sqrt(1 - index / 190);
      const long = (232 + random() * 52) * flat;
      const from = { x: cx + Math.cos(angle) * 42, y: cy + Math.sin(angle) * 42 };
      const to = { x: cx + Math.cos(angle) * long, y: cy + Math.sin(angle) * long };
      const tone = mix(INK, VIOLET_DARK, random() * 0.75);
      const pen = ctx.createLinearGradient(from.x, from.y, to.x, to.y);
      pen.addColorStop(0, rgba(tone, 1));
      pen.addColorStop(0.75, rgba(tone, 0.92));
      pen.addColorStop(1, rgba(mix(tone, VIOLET_PALE, 0.45), 0.55));
      ctx.beginPath();
      ctx.moveTo(from.x - Math.sin(angle) * 2.8, from.y + Math.cos(angle) * 2.8);
      ctx.lineTo(from.x + Math.sin(angle) * 2.8, from.y - Math.cos(angle) * 2.8);
      ctx.lineTo(to.x, to.y);
      ctx.closePath();
      ctx.fillStyle = pen;
      ctx.fill();
      if (index % 3 === 0) {
        ctx.beginPath();
        ctx.moveTo(from.x - 0.8, from.y - 0.8);
        ctx.lineTo(from.x + (to.x - from.x) * 0.8 - 0.6, from.y + (to.y - from.y) * 0.8 - 0.6);
        ctx.strokeStyle = rgba(VIOLET_PALE, 0.3);
        ctx.lineWidth = 0.9;
        ctx.stroke();
      }
    }
    // The ball itself, five pale marks round its top.
    ctx.beginPath();
    ctx.arc(cx, cy, 58, 0, TAU);
    softFill(ctx, litWash(ctx, cx, cy, 58, mix(VIOLET_DARK, VIOLET, 0.3), INK, INK), INK, 10, 0.9);
    for (let index = 0; index < 5; index++) {
      const angle = (index / 5) * TAU - 0.4;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(angle) * 27, cy + Math.sin(angle) * 27, 8, 2.6, angle, 0, TAU);
      ctx.fillStyle = rgba([196, 208, 236], 0.6);
      ctx.fill();
    }
    for (let index = 0; index < 60; index++) {
      const angle = random() * TAU;
      const away = Math.sqrt(random()) * 50;
      const [x, y] = [cx + Math.cos(angle) * away, cy + Math.sin(angle) * away];
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * (10 + away * 0.6), y + Math.sin(angle) * (10 + away * 0.6));
      ctx.strokeStyle = rgba(index % 4 ? INK : VIOLET_PALE, index % 4 ? 0.95 : 0.4);
      ctx.lineWidth = index % 4 ? 2.4 : 1;
      ctx.stroke();
    }
  },
};

/** Turf: a dense short lawn of algae, combed all ways, paler at its tips. */
const turf: Painter = {
  width: 340,
  height: 300,
  paint(ctx, width, height) {
    const random = seededRandom(2471);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 3, cy + 5, 152, TURF_DARK, 0.5, 0.45);
    const shape = blob(random, cx, cy, 118, 0.1, 17, 0.88);
    ctx.save();
    ctx.filter = 'blur(5px)';
    tracePath(ctx, shape);
    ctx.fillStyle = rgba(mix(TURF, TURF_DARK, 0.45), 0.92);
    ctx.fill();
    ctx.restore();
    ctx.lineCap = 'round';
    // From the back forward, so that each blade lies over the ones behind it.
    for (let index = 0; index < 1900; index++) {
      const angle = random() * TAU;
      const away = Math.sqrt(random()) * 124;
      const x = cx + Math.cos(angle) * away;
      const y = cy - 104 + (index / 1900) * 208;
      if (Math.hypot(x - cx, (y - cy) / 0.88) > 122 + random() * 10) continue;
      const lean = Math.sin(x * 0.045) * 0.7 + Math.cos(y * 0.05) * 0.5 - 0.5;
      const long = 7 + random() * 8;
      const tone = mix(TURF, random() < 0.45 ? TURF_PALE : TURF_DARK, random() * 0.85);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + Math.cos(lean) * long * 0.4,
        y - long * 0.5,
        x + Math.cos(lean - 0.5) * long,
        y + Math.sin(lean - 0.5) * long * 0.8,
      );
      ctx.strokeStyle = rgba(tone, 0.85);
      ctx.lineWidth = 1.3 + random() * 0.9;
      ctx.stroke();
    }
    patches(
      ctx,
      random,
      9,
      { x: cx - 90, y: cy - 80, w: 150, h: 120 },
      [16, 36],
      [TURF_PALE],
      [0.08, 0.18],
    );
  },
};

/** The gardener fish from above, its head to the right: short, thick, dark, with a blue line at its fins. */
const gardener: Painter = {
  width: 230,
  height: 120,
  paint(ctx, _width, height) {
    const random = seededRandom(2481);
    const mid = height / 2;
    const dark: Rgb = [46, 42, 40];
    const base: Rgb = [98, 84, 66];
    const pale: Rgb = [176, 150, 104];
    const blue: Rgb = [92, 150, 208];
    // The tail fin, edge on, spread a little.
    for (const side of [-1, 0, 1]) {
      ctx.beginPath();
      ctx.moveTo(54, mid);
      ctx.quadraticCurveTo(32, mid + side * 4, 12, mid + side * 9);
      ctx.strokeStyle = rgba(side === 0 ? pale : dark, 0.75);
      ctx.lineWidth = side === 0 ? 2.4 : 3.4;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    // Side fins, held out to steer.
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(150, mid + side * 19);
      ctx.quadraticCurveTo(140, mid + side * 47, 112, mid + side * 50);
      ctx.quadraticCurveTo(116, mid + side * 30, 128, mid + side * 19);
      ctx.closePath();
      const fin = ctx.createLinearGradient(140, mid + side * 18, 118, mid + side * 50);
      fin.addColorStop(0, rgba(base, 0.9));
      fin.addColorStop(1, rgba(AMBER_PALE, 0.55));
      ctx.fillStyle = fin;
      ctx.fill();
      ctx.strokeStyle = rgba(dark, 0.4);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    const spine: Point[] = [];
    for (let index = 0; index <= 30; index++) spine.push({ x: 48 + (index / 30) * 158, y: mid });
    const body = (t: number): number =>
      7 + 46 * Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, t * 0.97 + 0.015), 1.35)), 0.75);
    ctx.save();
    traceRibbon(ctx, spine, body);
    const fill = ctx.createLinearGradient(0, mid - 27, 0, mid + 27);
    fill.addColorStop(0, rgba(mix(base, pale, 0.35), 1));
    fill.addColorStop(0.45, rgba(base, 1));
    fill.addColorStop(1, rgba(dark, 1));
    softFill(ctx, fill, dark, 6, 0.65);
    ctx.clip();
    // Rows of scales, each with a darker edge.
    for (let row = -4; row <= 4; row++) {
      for (let index = 0; index < 13; index++) {
        const x = 64 + index * 9 + (row % 2 ? 4.5 : 0);
        ctx.beginPath();
        ctx.arc(x, mid + row * 6.2, 5, Math.PI * 0.6, Math.PI * 1.4);
        ctx.strokeStyle = rgba(row < 0 ? pale : dark, 0.35);
        ctx.lineWidth = 1.1;
        ctx.stroke();
      }
    }
    glow(ctx, 176, mid - 9, 30, pale, 0.35);
    speckle(ctx, random, 60, { x: 160, y: mid - 20, w: 44, h: 40 }, [0.8, 1.6], blue, [0.4, 0.8]);
    ctx.restore();
    // The fin along its back, folded, edged in blue.
    ctx.beginPath();
    ctx.moveTo(70, mid + 1);
    ctx.quadraticCurveTo(112, mid - 5, 160, mid);
    ctx.strokeStyle = rgba(dark, 0.9);
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.strokeStyle = rgba(blue, 0.85);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(182, mid + side * 14.5, 5.4, 0, TAU);
      ctx.fillStyle = rgba(AMBER_PALE, 0.95);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(183, mid + side * 15.4, 3.2, 0, TAU);
      ctx.fillStyle = 'rgba(16,16,20,1)';
      ctx.fill();
    }
  },
};

/** Where each antenna leaves the lobster's head, in the picture of its hole. */
export const LOBSTER_JOINTS = { left: { x: 330, y: 158 }, right: { x: 330, y: 222 } } as const;

/** A hole under a slab, and in it the front of a spiny lobster, facing right. */
const lobster: Painter = {
  width: 480,
  height: 380,
  paint(ctx, _width, height) {
    const random = seededRandom(2491);
    const mid = height / 2;
    const base: Rgb = [140, 62, 44];
    const pale: Rgb = [226, 150, 104];
    const dark: Rgb = [58, 24, 30];
    glow(ctx, 190, mid + 26, 186, SHADE, 0.45, 0.3);
    slate(ctx, random, 164, mid, 132, mix(ROCK, ROSE, 0.12), 1.05);
    // The mouth, open to the right.
    const mouth = blob(random, 0, 0, 1, 0.07, 15).map((point) => ({
      x: 232 + point.x * 96,
      y: mid + point.y * 104,
    }));
    tracePath(ctx, mouth);
    softFill(ctx, rgba([8, 10, 14], 1), SHADE, 16, 0.95);
    // Its legs reach over the sill, two a side.
    for (const side of [-1, 1]) {
      for (const [from, out, wide] of [
        [28, 74, 8],
        [40, 52, 7],
      ] as const) {
        const leg = sampleCurve(
          [
            { x: 236, y: mid + side * from },
            { x: 282, y: mid + side * (from + 30) },
            { x: 306 + out * 0.6, y: mid + side * (from + 34) },
            { x: 336 + out * 0.6, y: mid + side * (from + 16) },
          ],
          18,
        );
        traceRibbon(ctx, leg, (t) => wide * (1 - 0.7 * t) + 1.4);
        softFill(ctx, rgba(mix(base, pale, 0.12), 1), dark, 4, 0.7);
        for (const at of [5, 11]) {
          const point = leg[at] as Point;
          glow(ctx, point.x, point.y, 6, pale, 0.8, 0.2);
        }
      }
    }
    // The front of its shell, the back of it lost in the dark.
    const shell = sampleCurve(
      [
        { x: 178, y: mid - 40 },
        { x: 250, y: mid - 50 },
        { x: 312, y: mid - 34 },
        { x: 332, y: mid },
        { x: 312, y: mid + 34 },
        { x: 250, y: mid + 50 },
        { x: 178, y: mid + 40 },
      ],
      40,
    );
    tracePath(ctx, shell);
    const wash = ctx.createLinearGradient(178, 0, 332, 0);
    wash.addColorStop(0, rgba([12, 10, 14], 1));
    wash.addColorStop(0.45, rgba(mix(base, dark, 0.45), 1));
    wash.addColorStop(1, rgba(base, 1));
    softFill(ctx, wash, dark, 6, 0.8);
    ctx.save();
    tracePath(ctx, shell);
    ctx.clip();
    for (let index = 0; index < 44; index++) {
      const x = 214 + random() * 112;
      const y = mid + (random() - 0.5) * 84;
      const show = (x - 200) / 130;
      ctx.beginPath();
      ctx.moveTo(x - 3, y + 2.4);
      ctx.lineTo(x + 7, y);
      ctx.lineTo(x - 3, y - 2.4);
      ctx.closePath();
      ctx.fillStyle = rgba(pale, 0.75 * show);
      ctx.fill();
    }
    ctx.restore();
    for (const side of [-1, 1]) {
      // The thick base of each antenna, with its spines: what it rasps with.
      const root = sampleCurve(
        [
          { x: 296, y: mid + side * 22 },
          { x: 314, y: mid + side * 27 },
          { x: 334, y: mid + side * 32 },
        ],
        10,
      );
      traceRibbon(ctx, root, (t) => 23 - 7 * t);
      softFill(ctx, rgba(mix(base, pale, 0.18), 1), dark, 4, 0.7);
      for (let spine = 0; spine < 4; spine++) {
        const at = root[2 + spine * 2] as Point;
        ctx.beginPath();
        ctx.arc(at.x, at.y - 3, 2, 0, TAU);
        ctx.fillStyle = rgba(pale, 0.9);
        ctx.fill();
      }
      // The horn over each eye, and the eye.
      ctx.beginPath();
      ctx.moveTo(314, mid + side * 7);
      ctx.quadraticCurveTo(334, mid + side * 15, 354, mid + side * 9);
      ctx.quadraticCurveTo(334, mid + side * 7, 316, mid + side * 2);
      ctx.closePath();
      softFill(ctx, rgba(mix(base, pale, 0.4), 1), dark, 3, 0.6);
      ctx.beginPath();
      ctx.arc(328, mid + side * 17, 5, 0, TAU);
      ctx.fillStyle = 'rgba(14,12,18,1)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(326.5, mid + side * 17 - 1.6, 1.4, 0, TAU);
      ctx.fillStyle = 'rgba(240,240,235,0.9)';
      ctx.fill();
    }
    // Pebbles at the sill.
    for (const [x, y, r] of [
      [300, mid - 124, 20],
      [326, mid + 126, 24],
      [276, mid + 146, 15],
    ] as const) {
      glow(ctx, x + 3, y + 5, r * 1.3, SHADE, 0.4, 0.4);
      slate(ctx, random, x, y, r, mix(ROCK, ROSE, random() * 0.5), 0.85);
    }
  },
};

/** One antenna: stiff, ringed, longer than the body it belongs to. Its base is at the left. */
const antenna: Painter = {
  width: 620,
  height: 30,
  paint(ctx, width, height) {
    const mid = height / 2;
    const line: Point[] = [];
    for (let index = 0; index <= 40; index++) {
      const t = index / 40;
      line.push({ x: 8 + t * (width - 16), y: mid + 5 * Math.sin(t * Math.PI) - 2 });
    }
    traceRibbon(ctx, line, (t) => 12 * Math.pow(1 - t, 0.8) + 1.6);
    softFill(ctx, 'rgba(126,56,42,1)', [58, 24, 30], 3, 0.7);
    ctx.save();
    traceRibbon(ctx, line, (t) => 12 * Math.pow(1 - t, 0.8) + 1.6);
    ctx.clip();
    for (let x = 16; x < width; x += 13) {
      ctx.fillStyle = x % 39 < 13 ? 'rgba(236,190,140,0.8)' : 'rgba(58,24,30,0.4)';
      ctx.fillRect(x, 0, 4, height);
    }
    ctx.restore();
  },
};

/** An octopus's arm laid out straight, its base at the left: skin above, a row of suckers along each edge. */
const arm: Painter = {
  width: 1000,
  height: 150,
  paint(ctx, width, height) {
    const random = seededRandom(2501);
    const mid = height / 2;
    const base: Rgb = [150, 92, 76];
    const pale: Rgb = [232, 196, 172];
    const dark: Rgb = [74, 38, 40];
    const wide = (t: number): number => 96 * Math.pow(1 - t, 0.85) + 7;
    const line: Point[] = [];
    for (let index = 0; index <= 60; index++) {
      line.push({ x: 4 + (index / 60) * (width - 16), y: mid });
    }
    // The suckers show past each edge, smaller and closer toward the tip.
    let x = 14;
    while (x < width - 24) {
      const t = x / width;
      const r = Math.max(2, wide(t) * 0.13);
      for (const side of [-1, 1]) {
        const y = mid + side * (wide(t) / 2 - r * 0.15);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        softFill(ctx, rgba(pale, 1), dark, 3, 0.7);
        ctx.beginPath();
        ctx.arc(x, y + side * r * 0.2, r * 0.45, 0, TAU);
        ctx.fillStyle = rgba(mix(base, dark, 0.4), 0.75);
        ctx.fill();
      }
      x += r * 2.3;
    }
    traceRibbon(ctx, line, (t) => wide(t) * 0.86);
    const fill = ctx.createLinearGradient(0, mid - 42, 0, mid + 42);
    fill.addColorStop(0, rgba(mix(base, dark, 0.35), 1));
    fill.addColorStop(0.32, rgba(mix(base, pale, 0.35), 1));
    fill.addColorStop(0.65, rgba(base, 1));
    fill.addColorStop(1, rgba(mix(base, dark, 0.7), 1));
    softFill(ctx, fill, dark, 5, 0.6);
    ctx.save();
    traceRibbon(ctx, line, (t) => wide(t) * 0.86);
    ctx.clip();
    const box = { x: 0, y: mid - 46, w: width, h: 92 };
    patches(ctx, random, 60, box, [10, 34], [pale, dark, SPONGE], [0.1, 0.24]);
    speckle(ctx, random, 700, box, [0.8, 2.4], dark, [0.15, 0.45]);
    speckle(ctx, random, 260, box, [0.8, 2], pale, [0.2, 0.5]);
    ctx.restore();
  },
};

/** What shows of the octopus in its den's mouth: a fold of skin and its two eyes, each a dark bar. */
const eyes: Painter = {
  width: 260,
  height: 150,
  paint(ctx, width, height) {
    const random = seededRandom(2511);
    const [cx, cy] = [width / 2, height / 2];
    const base: Rgb = [136, 82, 70];
    const dark: Rgb = [50, 26, 32];
    onLayer(ctx, (sheet) => {
      tracePath(sheet, blob(random, cx, cy + 8, 92, 0.07, 15, 0.52));
      const wash = sheet.createRadialGradient(cx, cy - 6, 8, cx, cy + 8, 100);
      wash.addColorStop(0, rgba(base, 1));
      wash.addColorStop(0.6, rgba(mix(base, dark, 0.5), 1));
      wash.addColorStop(1, rgba(dark, 0));
      sheet.fillStyle = wash;
      sheet.fill();
      sheet.globalCompositeOperation = 'source-atop';
      speckle(
        sheet,
        random,
        300,
        { x: cx - 90, y: cy - 40, w: 180, h: 100 },
        [0.8, 2.6],
        [226, 180, 150],
        [0.15, 0.5],
      );
    });
    for (const side of [-1, 1]) {
      const x = cx + side * 36;
      const y = cy - 6;
      ctx.beginPath();
      ctx.ellipse(x, y, 21, 16, side * 0.2, 0, TAU);
      softFill(ctx, litWash(ctx, x, y, 21, [214, 160, 116], base, dark), dark, 6, 0.8);
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 13, 9, 0, 0, TAU);
      ctx.fillStyle = rgba(mix(AMBER_PALE, AMBER, 0.55), 0.95);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y + 1, 10.5, 3.2, 0, 0, TAU);
      ctx.fillStyle = 'rgba(12,10,16,1)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x - 5, y - 3.5, 1.8, 0, TAU);
      ctx.fillStyle = 'rgba(255,250,240,0.9)';
      ctx.fill();
    }
  },
};

export const reefPainters: Readonly<Record<string, Painter>> = {
  'reef.bed': bed,
  'reef.rubble': rubble,
  'reef.pavement': pavement,
  'reef.coral.a': lobedCoral(2411, [GOLD, GOLD_PALE, GOLD_DARK], 30),
  'reef.coral.b': bushCoral,
  'reef.coral.c': lobedCoral(2417, [JADE, JADE_PALE, JADE_DARK], 46),
  'reef.crust.a': crust(2431, [SPONGE, SPONGE_PALE, SPONGE_DARK]),
  'reef.crust.b': crust(2437, [VIOLET, VIOLET_PALE, VIOLET_DARK]),
  'reef.seaFan.a': seaFan(2441, [VIOLET, VIOLET_PALE, VIOLET_DARK]),
  'reef.seaFan.b': seaFan(2447, [AMBER, AMBER_PALE, AMBER_DARK]),
  'reef.longSpines': longSpines,
  'reef.gardener': gardener,
  'reef.lobster': lobster,
  'reef.lobster.antenna': antenna,
  'octopus.arm': arm,
  'octopus.eyes': eyes,
  'food.turf': turf,
};
