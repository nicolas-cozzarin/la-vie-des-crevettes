import type { Painter, Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import { MOON, NIGHT_TURF, SLATE } from './channel';
import { algae, dim, layDown, shadeOnBed, sheetOf } from './kit';
import { clamp, ease, layered, lightUp, makeRelief } from './relief';
import { addStone, ROCK_PASSES } from './rocks';

/**
 * The open sea, painted (doc 14, "Painted files"): the last rock at the
 * shelf's edge. The water, the snow that sinks through it and the eggs are
 * soft, and stay drawn by code.
 */
const STONE: Rgb = [84, 95, 116];
const STONE_GREY: Rgb = [92, 99, 112];

/**
 * A long slab with a thinner one on it, standing clear of the sand along its
 * lower side. A shrimp fits in the dark under it.
 */
const ledge: Painter = {
  width: 760,
  height: 420,
  paint(ctx, width, height) {
    const random = seededRandom(2101);
    const cx = width / 2 - 8;
    const cy = height / 2 - 20;
    const relief = makeRelief(width, height);
    const slab = (
      x: number,
      y: number,
      r: number,
      squash: number,
      turn: number,
      lift: number,
      tone: Rgb,
      seed: number,
    ): void =>
      addStone(relief, {
        x,
        y,
        r,
        squash,
        turn,
        high: 46,
        lift,
        tone,
        seed,
        skin: { ...SLATE, sheets: { turn: turn + 0.12, wide: 30, high: 7 } },
      });
    slab(cx - 30, cy + 26, 268, 0.5, 0.06, 26, STONE, 2102);
    slab(cx + 158, cy + 16, 172, 0.72, -0.2, 34, STONE_GREY, 2111);
    slab(cx - 178, cy - 40, 158, 0.6, -0.28, 48, STONE_GREY, 2114);
    slab(cx + 24, cy - 62, 176, 0.46, 0.12, 66, STONE, 2117);
    // The gap below it: its own outline, pushed down and to the right, and dark.
    const [canvas, sheet] = sheetOf(width, height);
    const image = sheet.createImageData(width, height);
    for (let i = 0; i < relief.cover.length; i++) {
      image.data[i * 4] = 6;
      image.data[i * 4 + 1] = 10;
      image.data[i * 4 + 2] = 20;
      image.data[i * 4 + 3] = (relief.cover[i] as number) * 235;
    }
    sheet.putImageData(image, 0, 0);
    // Stones that broke off it, on the sand.
    for (let index = 0; index < 9; index++) {
      const angle = random() * Math.PI * 2;
      const r = 9 + random() * 18;
      addStone(relief, {
        x: cx + Math.cos(angle) * 328,
        y: cy + 14 + Math.sin(angle) * 156,
        r,
        squash: 0.6 + random() * 0.35,
        turn: random() * 3,
        high: r * 0.6,
        lift: 0,
        tone: random() < 0.5 ? STONE : STONE_GREY,
        seed: 2120 + index,
        skin: SLATE,
      });
    }
    const lit = lightUp(relief, MOON);
    dim(lit, width, (x, y) => 1 - ease(60, 190, (y - cy) * 1.05 + (x - cx) * 0.12) * 0.45);
    shadeOnBed(ctx, relief, lit, 0.6, 2101, (x, y) =>
      ease(2, 46, Math.min(x, width - x, y, height - y)),
    );
    ctx.save();
    ctx.filter = 'blur(9px)';
    ctx.drawImage(canvas, 14, 34, width, height);
    ctx.restore();
    layDown(ctx, random, relief, lit, ROCK_PASSES, 2101, undefined, false);
    algae(
      ctx,
      random,
      { w: width, h: height },
      (x, y) => {
        const on = relief.cover[Math.floor(y) * width + Math.floor(x)] as number;
        const patchy = layered(x / 60, y / 50, 2131, 3);
        return on * clamp(((x - cx) / 340 + (y - cy) / 170) * 0.5 + patchy * 1.4 - 0.2);
      },
      2133,
      1.4,
      0.7,
      NIGHT_TURF,
    );
  },
};

export const SEA: Readonly<Record<string, Painter>> = {
  'sea.ledge': ledge,
};
