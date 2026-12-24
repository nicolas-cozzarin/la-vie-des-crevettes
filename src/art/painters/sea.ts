import { seededRandom } from '../../core/random';
import { slate } from './channel';
import { glow, hex, mix, rgba, softFill, speckle, wrapped, type Painter, type Rgb } from '../paint';

/**
 * The open sea (doc 11, "Chapter 5"; doc 04: ultramarine `#0A2E6E` at the
 * shelf to `#061A40` in the deep, specks `#DCE9FF`). Deep and quiet. Light
 * comes from above and the upper left, cool and pale.
 */

const BLUE = hex('#0A2E6E');
const DEEP = hex('#061A40');
const SNOW = hex('#DCE9FF');
/** The light from above, through a lot of water. */
const LIGHT = hex('#8FB0DC');
const STONE = hex('#3E4A60');
const SHADE: Rgb = [4, 10, 26];

/**
 * A tile of open water: one colour, with very large, very faint patches a
 * little lighter and a little darker, so the eye has something to slide
 * over without seeing a pattern.
 */
function water(base: Rgb, seed: number): Painter {
  return {
    width: 1024,
    height: 1024,
    paint(ctx, size) {
      const random = seededRandom(seed);
      ctx.fillStyle = rgba(base, 1);
      ctx.fillRect(0, 0, size, size);
      const light = mix(base, LIGHT, 0.12);
      const dark = mix(base, SHADE, 0.35);
      for (let index = 0; index < 26; index++) {
        const x = random() * size;
        const y = random() * size;
        const r = 160 + random() * 260;
        const color = random() < 0.5 ? light : dark;
        const alpha = 0.05 + random() * 0.07;
        wrapped(size, x, y, r, (px, py) => glow(ctx, px, py, r, color, alpha));
      }
    },
  };
}

/**
 * The last rock at the shelf's edge, seen from above: a long slab lit on its
 * upper left, its far edge overhanging a dark underside where a shrimp fits.
 * Its shadow falls on the sand below and to the right. Drawn as cover, over
 * the shrimp.
 */
const ledge: Painter = {
  width: 760,
  height: 420,
  paint(ctx, width, height) {
    const random = seededRandom(2101);
    const cx = width / 2;
    const cy = height / 2 - 14;
    // The shadow on the sand, kept inside the picture, and the dark hollow under the overhang.
    ctx.save();
    ctx.translate(cx + 30, cy + 70);
    ctx.scale(1, 0.48);
    glow(ctx, 0, 0, 330, SHADE, 0.6, 0.45);
    ctx.restore();
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(cx + 12, cy + 66, width * 0.39, 62, 0.02, 0, Math.PI * 2);
    softFill(ctx, rgba(SHADE, 0.92), SHADE, 22, 0.9);
    ctx.restore();
    // The slab: the channel's slate, long and flat, the last of the coast's rock.
    slate(ctx, random, cx, cy - 6, 318, mix(STONE, BLUE, 0.2), 0.5, 0.02);
    // Its lip darkens toward the overhang, and a little growth catches the light.
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    const lip = ctx.createLinearGradient(0, cy + 30, 0, cy + 160);
    lip.addColorStop(0, rgba(SHADE, 0));
    lip.addColorStop(1, rgba(SHADE, 0.6));
    ctx.fillStyle = lip;
    ctx.fillRect(0, cy + 30, width, 140);
    speckle(
      ctx,
      random,
      70,
      { x: cx - 260, y: cy - 90, w: 420, h: 110 },
      [1, 2.6],
      LIGHT,
      [0.1, 0.28],
    );
    ctx.restore();
  },
};

/**
 * The deep: one round wash of the deep's colour, full in the middle and
 * fading to nothing at its rim. Shown very large over the blue, so that the
 * water darkens toward the deepest point.
 */
const deep: Painter = {
  width: 256,
  height: 256,
  paint(ctx, size) {
    const mid = size / 2;
    const fill = ctx.createRadialGradient(mid, mid, 0, mid, mid, mid);
    fill.addColorStop(0, rgba(DEEP, 1));
    fill.addColorStop(0.3, rgba(DEEP, 0.95));
    fill.addColorStop(0.65, rgba(DEEP, 0.55));
    fill.addColorStop(1, rgba(DEEP, 0));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  },
};

/** One speck of marine snow: a pale soft point, a little brighter in the middle. */
const snow: Painter = {
  width: 32,
  height: 32,
  paint(ctx, size) {
    const mid = size / 2;
    glow(ctx, mid, mid, mid, SNOW, 0.55, 0.15);
    glow(ctx, mid, mid, mid * 0.4, SNOW, 0.9);
  },
};

/** Shrimp too far off to have legs or eyes: the snow's colour, dimmed by the water between. */
const AFAR = mix(SNOW, LIGHT, 0.45);

/**
 * One of the others seen from far off (T322): a long soft body held out
 * straight, narrower toward the tail, its fan open and two faint antennae
 * ahead. It faces right, as the rig does.
 */
const farShrimp: Painter = {
  width: 160,
  height: 56,
  paint(ctx, width, height) {
    const mid = height / 2;
    // The body, as a row of soft rounds from the head to the tail, with a slight bend.
    const from = width * 0.7;
    const to = width * 0.2;
    for (let index = 0; index <= 22; index++) {
      const through = index / 22;
      const x = from + (to - from) * through;
      const y = mid + Math.sin(through * Math.PI) * 2.5;
      const r = 11 * (1 - 0.6 * through) * (index < 3 ? 0.7 + index * 0.1 : 1);
      glow(ctx, x, y, r, AFAR, 0.3, 0.35);
    }
    // The tail fan.
    for (const turn of [-0.55, 0, 0.55]) {
      ctx.save();
      ctx.translate(to, mid);
      ctx.rotate(Math.PI + turn);
      ctx.scale(1, 0.4);
      glow(ctx, 9, 0, 11, AFAR, 0.4, 0.2);
      ctx.restore();
    }
    // The antennae, long and barely there.
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      const line = ctx.createLinearGradient(from, 0, width - 4, 0);
      line.addColorStop(0, rgba(AFAR, 0.4));
      line.addColorStop(1, rgba(AFAR, 0));
      ctx.strokeStyle = line;
      ctx.beginPath();
      ctx.moveTo(from + 6, mid + side * 3);
      ctx.quadraticCurveTo(from + 26, mid + side * 8, width - 4, mid + side * 18);
      ctx.stroke();
    }
  },
};

/** The eggs: pale, a little warmer than the snow, so the eye tells them apart. */
const EGG = hex('#EEF2E0');

/**
 * One egg seen from above: a pale clear sphere, its rim catching the light
 * and its middle a little dimmer, where the embryo lies (doc 11, `thing.eggs`).
 */
const egg: Painter = {
  width: 16,
  height: 16,
  paint(ctx, size) {
    const mid = size / 2;
    glow(ctx, mid, mid, mid, EGG, 0.35, 0.2);
    ctx.beginPath();
    ctx.arc(mid, mid, mid * 0.55, 0, Math.PI * 2);
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = rgba(EGG, 0.95);
    ctx.stroke();
    glow(ctx, mid, mid, mid * 0.45, EGG, 0.5);
    glow(ctx, mid - 1.5, mid - 1.5, 1.6, [255, 255, 255], 0.9);
  },
};

/**
 * A cloud of eggs: many pale points, denser toward the middle, with a faint
 * haze among them. Shown several times over, turned and spread, behind the
 * loose eggs, so the cloud holds thousands.
 */
const eggs: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(2113);
    const mid = size / 2;
    glow(ctx, mid, mid, mid * 0.9, EGG, 0.08);
    for (let index = 0; index < 1600; index++) {
      // Nearer the middle more often: the square root spreads them less.
      const reach = mid * 0.92 * Math.sqrt(random()) * (0.55 + 0.45 * random());
      const turn = random() * Math.PI * 2;
      const x = mid + Math.cos(turn) * reach;
      const y = mid + Math.sin(turn) * reach;
      const r = 0.45 + random() * 0.7;
      const fade = 1 - (reach / mid) * 0.6;
      glow(ctx, x, y, r * 1.8, EGG, (0.35 + random() * 0.5) * fade, 0.45);
    }
  },
};

export const seaPainters: Record<string, Painter> = {
  'sea.blue': water(BLUE, 2103),
  'sea.deep': deep,
  'sea.ledge': ledge,
  'fx.snow': snow,
  'fx.egg': egg,
  'fx.farShrimp': farShrimp,
  'thing.eggs': eggs,
};
