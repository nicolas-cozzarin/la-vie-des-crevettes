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
  wrapped,
  type Painter,
  type Point,
  type Rgb,
} from '../paint';
import { slate } from './channel';
import { paintBarnacle } from './creatures';

/**
 * The coast's tide pools (doc 17, "Rocky coast"; doc 11): bare dark rock the
 * sun and the sea take turns on, and the pools worn in it, floored with
 * broken shell and crusted with pink. Light comes from the upper left.
 */

const TAU = Math.PI * 2;
const ROCK = hex('#6F675E');
const ROCK_PALE = hex('#A79C8B');
const ROCK_DARK = hex('#3B3734');
const SHADE: Rgb = [24, 26, 30];
const SHELL = hex('#D9CBB0');
const SHELL_PALE = hex('#F3EAD8');
const SHELL_DARK = hex('#8F7C62');
const CRUST = hex('#C98C98');
const CRUST_PALE = hex('#E8BEC2');
const CRUST_DARK = hex('#8A5464');
const LETTUCE = hex('#7DAA4C');
const LETTUCE_PALE = hex('#C3D890');
const LETTUCE_DARK = hex('#456F33');
const URCHIN = hex('#6A3F78');
const URCHIN_PALE = hex('#A97DB8');
const URCHIN_DARK = hex('#2E1B38');
const CHITON = hex('#6C6A4E');
const CHITON_PALE = hex('#B9B48C');
const CHITON_DARK = hex('#33321F');

/** A crack that wanders from a point, thinning as it goes. */
function crack(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  x: number,
  y: number,
  length: number,
  color: Rgb,
  alpha: number,
  width: number,
): void {
  let angle = random() * TAU;
  let px = x;
  let py = y;
  const steps = 7;
  ctx.lineCap = 'round';
  for (let step = 0; step < steps; step++) {
    angle += (random() - 0.5) * 0.9;
    const nx = px + (Math.cos(angle) * length) / steps;
    const ny = py + (Math.sin(angle) * length) / steps;
    ctx.strokeStyle = rgba(color, alpha);
    ctx.lineWidth = width * (1 - (step / steps) * 0.7);
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(nx, ny);
    ctx.stroke();
    px = nx;
    py = ny;
  }
}

/** The pools' floor: broken shell and coarse sand, small stones crusted with pink. */
const bed: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(2201);
    ctx.fillStyle = rgba(mix(SHELL, [150, 160, 140], 0.35), 1);
    ctx.fillRect(0, 0, size, size);
    for (let index = 0; index < 70; index++) {
      const r = 70 + random() * 170;
      const color = [SHELL_PALE, SHELL_DARK, ROCK, CRUST][Math.floor(random() * 4)] as Rgb;
      const alpha = 0.08 + random() * 0.12;
      wrapped(size, random() * size, random() * size, r, (x, y) =>
        glow(ctx, x, y, r, color, alpha),
      );
    }
    const all = { x: 0, y: 0, w: size, h: size };
    speckle(ctx, random, 5200, all, [0.6, 2.1], SHELL_PALE, [0.2, 0.6]);
    speckle(ctx, random, 3600, all, [0.6, 1.9], SHELL_DARK, [0.2, 0.55]);
    speckle(ctx, random, 700, all, [0.8, 2.4], CRUST, [0.25, 0.6]);
    // Flakes of shell, curved, each with its own little shade.
    for (let index = 0; index < 170; index++) {
      const r = 4 + random() * 7;
      const turn = random() * TAU;
      const pale = mix(SHELL_PALE, random() < 0.3 ? CRUST_PALE : SHELL, random() * 0.7);
      const open = 0.5 + random() * 0.4;
      wrapped(size, random() * size, random() * size, r + 4, (x, y) => {
        ctx.fillStyle = rgba(SHELL_DARK, 0.45);
        ctx.beginPath();
        ctx.ellipse(x + 1.6, y + 2.2, r, r * open, turn, 0, Math.PI * 1.2);
        ctx.fill();
        ctx.fillStyle = rgba(pale, 0.95);
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * open, turn, 0, Math.PI * 1.2);
        ctx.fill();
      });
    }
    // Gravel, some of it pink with crust. Larger stones are laid by the area, or the tile would show.
    for (let index = 0; index < 90; index++) {
      const r = 3 + random() * 6;
      const seed = Math.floor(random() * 1e6);
      const pink = random() < 0.4;
      const base = pink ? mix(CRUST, ROCK, 0.35) : mix(ROCK, ROCK_PALE, random() * 0.6);
      wrapped(size, random() * size, random() * size, r * 1.5, (x, y) => {
        const own = seededRandom(seed);
        glow(ctx, x + r * 0.3, y + r * 0.4, r * 1.3, SHADE, 0.35, 0.4);
        tracePath(ctx, blob(own, x, y, r, 0.12, 9, 0.8));
        ctx.fillStyle = litWash(
          ctx,
          x,
          y,
          r,
          mix(base, SHELL_PALE, 0.45),
          base,
          mix(base, SHADE, 0.45),
        );
        ctx.fill();
      });
    }
  },
};

/**
 * The bare rock between the pools: old lava, grey brown, pitted and cracked.
 * The game wets it, shades it and dries it as the tide comes and goes, so its
 * own light is even.
 */
const rock: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(2203);
    ctx.fillStyle = rgba(ROCK, 1);
    ctx.fillRect(0, 0, size, size);
    for (let index = 0; index < 90; index++) {
      const r = 50 + random() * 170;
      const color = [ROCK_PALE, ROCK_DARK, hex('#7D6A55'), hex('#5E6660')][
        Math.floor(random() * 4)
      ] as Rgb;
      const alpha = 0.1 + random() * 0.16;
      wrapped(size, random() * size, random() * size, r, (x, y) =>
        glow(ctx, x, y, r, color, alpha),
      );
    }
    // Low knobs: a lit shoulder and a shaded foot, so that the rock reads as rough.
    for (let index = 0; index < 260; index++) {
      const r = 12 + random() * 42;
      const seed = Math.floor(random() * 1e6);
      const tone = mix(ROCK, random() < 0.5 ? ROCK_PALE : ROCK_DARK, random() * 0.35);
      wrapped(size, random() * size, random() * size, r * 1.6, (x, y) => {
        const own = seededRandom(seed);
        glow(ctx, x + r * 0.35, y + r * 0.42, r * 1.25, ROCK_DARK, 0.42, 0.3);
        tracePath(ctx, blob(own, x, y, r, 0.2, 10, 0.78));
        const fill = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r * 1.1);
        fill.addColorStop(0, rgba(mix(tone, ROCK_PALE, 0.6), 0.85));
        fill.addColorStop(0.7, rgba(tone, 0.6));
        fill.addColorStop(1, rgba(ROCK_DARK, 0.15));
        ctx.fillStyle = fill;
        ctx.fill();
      });
    }
    // Pits worn by grit, each with a lit far lip.
    for (let index = 0; index < 520; index++) {
      const r = 1.6 + random() * 5.5;
      wrapped(size, random() * size, random() * size, r + 3, (x, y) => {
        ctx.fillStyle = rgba(SHADE, 0.5);
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.8, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = rgba(ROCK_PALE, 0.4);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(x + 0.6, y + 0.8, r, 0.1, 1.7);
        ctx.stroke();
      });
    }
    for (let index = 0; index < 26; index++) {
      const seed = Math.floor(random() * 1e6);
      const length = 80 + random() * 210;
      wrapped(size, random() * size, random() * size, length, (x, y) => {
        crack(ctx, seededRandom(seed), x + 1.4, y + 1.6, length, ROCK_PALE, 0.3, 2.2);
        crack(ctx, seededRandom(seed), x, y, length, SHADE, 0.55, 2.6);
      });
    }
    const all = { x: 0, y: 0, w: size, h: size };
    speckle(ctx, random, 3000, all, [0.5, 1.6], ROCK_DARK, [0.15, 0.45]);
    speckle(ctx, random, 2200, all, [0.5, 1.5], ROCK_PALE, [0.15, 0.4]);
  },
};

/** A boulder in a pool, pink crust low on its sides and green turf on its top. */
function boulder(seed: number, squash: number): Painter {
  return {
    width: 560,
    height: 560,
    paint(ctx, width, height) {
      const random = seededRandom(seed);
      const [cx, cy] = [width / 2, height / 2];
      glow(ctx, cx + 28, cy + 34, 266, SHADE, 0.55, 0.55);
      // The crust and the turf keep to the rock, which is painted alone on its own sheet.
      onLayer(ctx, (sheet) => {
        slate(sheet, random, cx, cy, 232, mix(ROCK, hex('#7D6A55'), 0.4), squash);
        sheet.globalCompositeOperation = 'source-atop';
        for (let index = 0; index < 150; index++) {
          const angle = random() * TAU;
          const away = 120 + random() * 120;
          const x = cx + Math.cos(angle) * away;
          const y = cy + Math.sin(angle) * away * squash;
          const color = mix(CRUST, random() < 0.5 ? CRUST_PALE : CRUST_DARK, random() * 0.6);
          tracePath(sheet, blob(random, x, y, 5 + random() * 17, 0.3, 9));
          sheet.fillStyle = rgba(color, 0.22 + random() * 0.3);
          sheet.fill();
        }
        for (let index = 0; index < 46; index++) {
          const angle = random() * TAU;
          const away = Math.sqrt(random()) * 130;
          const x = cx - 16 + Math.cos(angle) * away;
          const y = cy - 18 + Math.sin(angle) * away * squash;
          glow(sheet, x, y, 10 + random() * 22, random() < 0.75 ? LETTUCE_DARK : LETTUCE, 0.16);
        }
        const box = { x: cx - 130, y: cy - 110, w: 240, h: 200 };
        speckle(sheet, random, 260, box, [0.8, 2.2], LETTUCE_DARK, [0.2, 0.5]);
      });
      for (let index = 0; index < 9; index++) {
        const angle = -2.6 + random() * 1.9;
        const away = 150 + random() * 40;
        paintBarnacle(
          ctx,
          random,
          cx + Math.cos(angle) * away,
          cy + Math.sin(angle) * away * squash,
          6 + random() * 6,
        );
      }
    },
  };
}

/** A crevice: a dark slot between two long slabs of the same rock, just wider than a shrimp. */
const crevice: Painter = {
  width: 340,
  height: 150,
  paint(ctx, width, height) {
    const random = seededRandom(2269);
    const middle = height / 2;
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(width / 2, middle, width * 0.47, 30, 0, 0, TAU);
    softFill(ctx, rgba(SHADE, 0.96), SHADE, 16, 0.9);
    ctx.restore();
    glow(ctx, width / 2, middle, width * 0.38, [4, 6, 10], 0.7);
    const warm = mix(ROCK, hex('#7D6A55'), 0.4);
    slate(ctx, random, width / 2 - 6, middle - 44, 168, warm, 0.24, 0.03);
    slate(ctx, random, width / 2 + 8, middle + 46, 160, mix(warm, ROCK_DARK, 0.3), 0.22, -0.04);
    glow(ctx, width / 2, middle, width * 0.3, SHADE, 0.35);
    // Pink crust along both lips, where the light does not reach.
    for (let index = 0; index < 70; index++) {
      const side = random() < 0.5 ? -1 : 1;
      const x = 40 + random() * (width - 80);
      const y = middle + side * (20 + random() * 16);
      tracePath(ctx, blob(random, x, y, 2.5 + random() * 6, 0.3, 8));
      ctx.fillStyle = rgba(mix(CRUST, CRUST_PALE, random() * 0.6), 0.2 + random() * 0.3);
      ctx.fill();
    }
  },
};

/** An urchin sunk in the round hole it has worn in the rock: short thick violet spines all round. */
const urchin: Painter = {
  width: 220,
  height: 220,
  paint(ctx, width, height) {
    const random = seededRandom(2207);
    const [cx, cy] = [width / 2, height / 2];
    // The hole, its near lip in shade and its far lip lit.
    tracePath(ctx, blob(random, cx, cy, 90, 0.05, 15));
    softFill(ctx, rgba(mix(ROCK_DARK, SHADE, 0.4), 0.95), ROCK_DARK, 14, 0.8);
    ctx.strokeStyle = rgba(ROCK_PALE, 0.5);
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy, 88, 0.25, 1.75);
    ctx.stroke();
    glow(ctx, cx + 6, cy + 8, 70, SHADE, 0.8, 0.5);
    // Three rounds of spines, the long outer ones first.
    for (const [count, reach, thick, tone] of [
      [40, 80, 5, 0],
      [32, 62, 5, 0.25],
      [22, 40, 4.6, 0.5],
    ] as const) {
      for (let index = 0; index < count; index++) {
        const angle = (index / count) * TAU + (random() - 0.5) * 0.12;
        const length = reach * (0.86 + random() * 0.2);
        const foot = { x: cx + Math.cos(angle) * 14, y: cy + Math.sin(angle) * 14 };
        const tip = { x: cx + Math.cos(angle) * length, y: cy + Math.sin(angle) * length };
        // Those that lean toward the light are paler.
        const lit = Math.max(0, -Math.cos(angle - Math.PI / 4));
        const color = mix(mix(URCHIN, URCHIN_DARK, 0.45 - tone * 0.6), URCHIN_PALE, lit * 0.5);
        for (const [shade, alpha, w, shift] of [
          [URCHIN_DARK, 0.9, thick + 1.8, 0.8],
          [color, 1, thick, 0],
        ] as const) {
          ctx.strokeStyle = rgba(shade, alpha);
          ctx.lineWidth = w;
          ctx.beginPath();
          ctx.moveTo(foot.x + shift, foot.y + shift);
          ctx.lineTo(tip.x + shift, tip.y + shift);
          ctx.stroke();
        }
        ctx.fillStyle = rgba(URCHIN_PALE, 0.35 + lit * 0.4);
        ctx.beginPath();
        ctx.arc(tip.x, tip.y, thick * 0.36, 0, TAU);
        ctx.fill();
      }
    }
    glow(ctx, cx, cy, 26, URCHIN_DARK, 0.85, 0.2);
    glow(ctx, cx - 5, cy - 6, 12, URCHIN_PALE, 0.4);
  },
};

/** A chiton: an oval animal flat on the rock, eight plates down its back in a leathery band. */
const chiton: Painter = {
  width: 240,
  height: 170,
  paint(ctx, width, height) {
    const random = seededRandom(2213);
    const [cx, cy] = [width / 2, height / 2];
    glow(ctx, cx + 8, cy + 10, 104, SHADE, 0.5, 0.4);
    const outline: Point[] = [];
    for (let index = 0; index < 40; index++) {
      const angle = (index / 40) * TAU;
      outline.push({
        x: cx + Math.cos(angle) * 100 * (1 + (random() - 0.5) * 0.02),
        y: cy + Math.sin(angle) * 60 * (1 + (random() - 0.5) * 0.03),
      });
    }
    tracePath(ctx, outline);
    softFill(ctx, litWash(ctx, cx, cy, 100, CHITON_PALE, CHITON, CHITON_DARK), CHITON_DARK, 5, 0.7);
    // The band's banding, light and dark, all the way round.
    ctx.save();
    tracePath(ctx, outline);
    ctx.clip();
    for (let index = 0; index < 72; index++) {
      const angle = (index / 72) * TAU;
      ctx.strokeStyle = rgba(index % 4 < 2 ? CHITON_DARK : CHITON_PALE, 0.4);
      ctx.lineWidth = 4.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * 74, cy + Math.sin(angle) * 40);
      ctx.lineTo(cx + Math.cos(angle) * 104, cy + Math.sin(angle) * 64);
      ctx.stroke();
    }
    ctx.restore();
    // Eight plates, each lying over the next, from the tail to the head.
    for (let plate = 0; plate < 8; plate++) {
      const t = plate / 7;
      const x = cx + 66 - t * 132;
      const half = 43 * Math.sqrt(Math.max(0.12, 1 - Math.pow((x - cx) / 86, 2)));
      ctx.beginPath();
      ctx.moveTo(x + 13, cy - half);
      ctx.quadraticCurveTo(x - 2, cy - half * 0.4, x - 13, cy);
      ctx.quadraticCurveTo(x - 2, cy + half * 0.4, x + 13, cy + half);
      ctx.quadraticCurveTo(x + 23, cy, x + 13, cy - half);
      ctx.closePath();
      const fill = ctx.createLinearGradient(x, cy - half, x, cy + half);
      fill.addColorStop(0, rgba(mix(CHITON, CHITON_PALE, 0.7), 1));
      fill.addColorStop(0.45, rgba(mix(CHITON, CHITON_PALE, 0.25), 1));
      fill.addColorStop(1, rgba(mix(CHITON, CHITON_DARK, 0.65), 1));
      softFill(ctx, fill, CHITON_DARK, 4, 0.8);
      ctx.strokeStyle = rgba(CHITON_DARK, 0.5);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    speckle(
      ctx,
      random,
      90,
      { x: cx - 70, y: cy - 34, w: 140, h: 68 },
      [0.6, 1.8],
      CHITON_PALE,
      [0.2, 0.5],
    );
  },
};

/** Barnacles crowded on the rock, big and small, some grown on others. */
const barnacles: Painter = {
  width: 300,
  height: 240,
  paint(ctx, width, height) {
    const random = seededRandom(2221);
    const placed: { x: number; y: number; r: number }[] = [];
    for (let attempt = 0; attempt < 900 && placed.length < 64; attempt++) {
      const angle = random() * TAU;
      const away = Math.sqrt(random());
      const x = width / 2 + Math.cos(angle) * away * 118;
      const y = height / 2 + Math.sin(angle) * away * 88;
      const r = 6 + random() * 11 * (1.15 - away);
      if (placed.some((one) => Math.hypot(one.x - x, one.y - y) < (one.r + r) * 0.94)) continue;
      placed.push({ x, y, r });
    }
    for (const one of placed) glow(ctx, one.x + 2, one.y + 3, one.r * 1.5, SHADE, 0.4, 0.4);
    for (const one of placed) paintBarnacle(ctx, random, one.x, one.y, one.r);
  },
};

/** Sea lettuce: thin green sheets held at one point, ruffled at the edge, lying over one another. */
const seaLettuce: Painter = {
  width: 340,
  height: 290,
  paint(ctx, width, height) {
    const random = seededRandom(2237);
    const [cx, cy] = [width / 2 - 8, height / 2 + 6];
    glow(ctx, cx + 8, cy + 10, 140, SHADE, 0.28, 0.2);
    // Each sheet runs out from the holdfast, wider as it goes, and torn about its end.
    const angles = [2.5, -2.3, 0.4, -0.7, 1.5, -1.5, 3.4, 0.9, -0.1];
    angles.forEach((angle, index) => {
      const long = (index < 7 ? 112 : 78) + random() * 26;
      const wide = 34 + random() * 16;
      const bend = (random() - 0.5) * 50;
      const phase = random() * TAU;
      const edge = (side: 1 | -1): Point[] => {
        const points: Point[] = [];
        for (let step = 0; step <= 26; step++) {
          const t = step / 26;
          const full = Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + t * 0.94)), 0.6);
          const ruffle =
            1 + 0.16 * Math.sin(t * 30 + phase * side) + 0.12 * Math.sin(t * 13 + phase);
          const across = side * wide * full * ruffle * (0.35 + 0.75 * t);
          const along = t * long;
          const sway = bend * t * t;
          points.push({
            x: cx + Math.cos(angle) * along - Math.sin(angle) * (across + sway),
            y: cy + (Math.sin(angle) * along + Math.cos(angle) * (across + sway)) * 0.86,
          });
        }
        return points;
      };
      const rim = [...edge(1), ...edge(-1).reverse()];
      const tone = mix(LETTUCE, random() < 0.5 ? LETTUCE_PALE : LETTUCE_DARK, 0.1 + random() * 0.3);
      onLayer(ctx, (sheet) => {
        tracePath(sheet, rim);
        const fill = sheet.createRadialGradient(cx, cy, 6, cx, cy, long);
        fill.addColorStop(0, rgba(mix(tone, LETTUCE_DARK, 0.55), 0.85));
        fill.addColorStop(0.45, rgba(tone, 0.62));
        fill.addColorStop(1, rgba(mix(tone, LETTUCE_PALE, 0.4), 0.6));
        softFill(sheet, fill, LETTUCE_DARK, 4, 0.5);
        sheet.save();
        sheet.clip();
        // Where the sheet is folded it lies double, and darker.
        for (let fold = 0; fold < 5; fold++) {
          const t = 0.35 + random() * 0.6;
          const side = (random() - 0.5) * wide * 1.4;
          const x = cx + Math.cos(angle) * long * t - Math.sin(angle) * side;
          const y = cy + (Math.sin(angle) * long * t + Math.cos(angle) * side) * 0.86;
          tracePath(sheet, blob(random, x, y, 9 + random() * 14, 0.35, 8, 0.6));
          sheet.fillStyle = rgba(fold % 2 ? LETTUCE_DARK : LETTUCE_PALE, 0.16);
          sheet.fill();
        }
        sheet.restore();
        tracePath(sheet, rim);
        sheet.strokeStyle = rgba(mix(LETTUCE_PALE, tone, 0.35), 0.6);
        sheet.lineWidth = 1.5;
        sheet.stroke();
      });
    });
    glow(ctx, cx, cy, 24, LETTUCE_DARK, 0.6, 0.1);
  },
};

/** The blowhole: a crack in the rock that opens on a dark shaft, its lips worn smooth. */
const blowhole: Painter = {
  width: 380,
  height: 320,
  paint(ctx, width, height) {
    const random = seededRandom(2239);
    const [cx, cy] = [width / 2, height / 2];
    // Rock worn pale and smooth where the water comes up.
    glow(ctx, cx, cy, 158, ROCK_PALE, 0.6, 0.25);
    for (const [rx, ry, color, alpha] of [
      [112, 74, ROCK_DARK, 0.55],
      [92, 58, SHADE, 0.9],
      [70, 42, [6, 10, 14] as Rgb, 1],
    ] as const) {
      const shape = blob(random, 0, 0, 1, 0.09, 13).map((point) => ({
        x: cx + point.x * rx,
        y: cy + point.y * ry,
      }));
      tracePath(ctx, shape);
      softFill(ctx, rgba(color, alpha), color, 10, 0.7);
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = rgba(SHELL_PALE, 0.5);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 104, 66, 0, 0.3, 1.9);
    ctx.stroke();
    for (const [x, y, length] of [
      [cx - 84, cy - 8, 110],
      [cx + 86, cy + 6, 100],
    ] as const) {
      crack(ctx, random, x, y, length, SHADE, 0.75, 6);
    }
  },
};

/** One half of an empty shell, seen from inside or from outside. */
function emptyShell(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  x: number,
  y: number,
  r: number,
  turn: number,
): void {
  const inside = random() < 0.5;
  const base = mix(SHELL, random() < 0.4 ? CRUST_PALE : SHELL_DARK, random() * 0.5);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(turn);
  glow(ctx, r * 0.15, r * 0.25, r * 1.25, SHADE, 0.4, 0.3);
  ctx.beginPath();
  ctx.moveTo(-r * 0.25, r * 0.7);
  ctx.quadraticCurveTo(-r * 1.15, r * 0.2, -r * 0.75, -r * 0.5);
  ctx.quadraticCurveTo(0, -r * 1.05, r * 0.75, -r * 0.5);
  ctx.quadraticCurveTo(r * 1.15, r * 0.2, r * 0.25, r * 0.7);
  ctx.closePath();
  const fill = ctx.createRadialGradient(0, r * 0.2, r * 0.1, 0, 0, r * 1.1);
  fill.addColorStop(0, rgba(inside ? mix(base, SHELL_DARK, 0.45) : SHELL_PALE, 1));
  fill.addColorStop(1, rgba(inside ? SHELL_PALE : base, 1));
  softFill(ctx, fill, SHELL_DARK, 3, 0.8);
  if (!inside) {
    ctx.strokeStyle = rgba(SHELL_DARK, 0.4);
    ctx.lineWidth = Math.max(0.8, r * 0.06);
    for (let rib = -3; rib <= 3; rib++) {
      ctx.beginPath();
      ctx.moveTo(rib * r * 0.05, r * 0.62);
      ctx.lineTo(rib * r * 0.25, -r * (0.78 - Math.abs(rib) * 0.08));
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The den: a dark hole under a slab of rock, stones drawn up to it, and empty shells in a ring about its mouth. */
const den: Painter = {
  width: 620,
  height: 520,
  paint(ctx, width, height) {
    const random = seededRandom(2243);
    const [cx, cy] = [width / 2, height / 2 - 26];
    glow(ctx, cx, cy + 40, 250, ROCK_DARK, 0.45, 0.2);
    slate(ctx, random, cx - 6, cy - 74, 218, mix(ROCK, hex('#7D6A55'), 0.4), 0.5, 0.04);
    // The mouth.
    const mouth = blob(random, 0, 0, 1, 0.1, 13).map((point) => ({
      x: cx + point.x * 92,
      y: cy + 34 + point.y * 50,
    }));
    tracePath(ctx, mouth);
    softFill(ctx, rgba([8, 10, 14], 1), SHADE, 18, 0.95);
    // Stones pulled up against it.
    for (const [x, y, r] of [
      [-122, 38, 34],
      [122, 44, 38],
      [-92, 86, 24],
      [98, 92, 22],
      [-150, 82, 18],
    ] as const) {
      glow(ctx, cx + x + 6, cy + y + 9, r * 1.3, SHADE, 0.45, 0.4);
      slate(ctx, random, cx + x, cy + y, r, mix(ROCK, CRUST, random() * 0.4), 0.8);
    }
    // The ring of shells.
    for (let index = 0; index < 26; index++) {
      const angle = 0.05 + (index / 25) * (Math.PI - 0.1) + (random() - 0.5) * 0.12;
      const away = 1 + random() * 0.34;
      emptyShell(
        ctx,
        random,
        cx + Math.cos(angle) * 176 * away,
        cy + 40 + Math.sin(angle) * 118 * away,
        11 + random() * 13,
        random() * TAU,
      );
    }
  },
};

/** Froth where moving water breaks: a ring of small bubbles, white and thin. */
const spray: Painter = {
  width: 360,
  height: 360,
  paint(ctx, width, height) {
    const random = seededRandom(2251);
    const [cx, cy] = [width / 2, height / 2];
    const white: Rgb = [250, 253, 252];
    glow(ctx, cx, cy, 150, white, 0.55, 0.1);
    for (let index = 0; index < 420; index++) {
      const angle = random() * TAU;
      const away = Math.pow(random(), 0.6) * 165;
      const r = (1.2 + random() * 5.4) * (1.2 - away / 200);
      ctx.fillStyle = rgba(white, 0.35 + random() * 0.55);
      ctx.beginPath();
      ctx.arc(cx + Math.cos(angle) * away, cy + Math.sin(angle) * away, r, 0, TAU);
      ctx.fill();
    }
    // Drops thrown out in short lines.
    ctx.lineCap = 'round';
    for (let index = 0; index < 36; index++) {
      const angle = (index / 36) * TAU + random() * 0.1;
      const from = 100 + random() * 30;
      const line = sampleCurve(
        [
          { x: cx + Math.cos(angle) * from, y: cy + Math.sin(angle) * from },
          {
            x: cx + Math.cos(angle + 0.03) * (from + 26),
            y: cy + Math.sin(angle + 0.03) * (from + 26),
          },
        ],
        4,
      );
      traceLine(ctx, line);
      ctx.strokeStyle = rgba(white, 0.4 + random() * 0.35);
      ctx.lineWidth = 1.4 + random() * 2;
      ctx.stroke();
    }
    patches(
      ctx,
      random,
      6,
      { x: cx - 60, y: cy - 60, w: 120, h: 120 },
      [20, 50],
      [white],
      [0.1, 0.25],
    );
  },
};

export const poolPainters: Readonly<Record<string, Painter>> = {
  'pools.bed': bed,
  'pools.rock': rock,
  'pools.boulder.a': boulder(2261, 0.86),
  'pools.boulder.b': boulder(2267, 0.72),
  'pools.crevice': crevice,
  'pools.urchin': urchin,
  'pools.chiton': chiton,
  'pools.barnacles': barnacles,
  'pools.blowhole': blowhole,
  'pools.den': den,
  'food.seaLettuce': seaLettuce,
  'fx.spray': spray,
};
