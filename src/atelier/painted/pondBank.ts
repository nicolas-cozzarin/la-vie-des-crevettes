import { glow, hex, mix, rgba, type Painter, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import { MOON } from './channel';
import {
  algae,
  BED_PASSES,
  blend,
  dim,
  layDown,
  setColour,
  shadeOnBed,
  sheetOf,
  strip,
  type AlgaeTones,
} from './kit';
import {
  addTube,
  cells,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Skin,
} from './relief';
import { addStone, type RockSkin, type Stone } from './rocks';

/**
 * The farm pond seen from the channel at night, painted (doc 14, "Painted
 * files"; D39): its bank of packed earth, and its gate. The water that comes
 * out of it and the shapes behind it are soft, and stay drawn by code.
 */
const EARTH: Rgb = [100, 90, 74];
const EARTH_PALE: Rgb = [142, 131, 110];
const EARTH_DARK: Rgb = [54, 48, 42];
const EARTH_RED: Rgb = [104, 80, 62];
const MUD: Rgb = [62, 58, 52];
const DEEP: Rgb = [20, 22, 26];

const CLOD: RockSkin = {
  pale: EARTH_PALE,
  dark: EARTH_DARK,
  dust: [126, 116, 96],
  turf: EARTH_RED,
  turfBrown: EARTH,
};

/** The bank is painted a little larger than the game shows it. */
const BIG = 1.25;
const WIDTH = 1024 * BIG;
const HEIGHT = 360 * BIG;
/** Where the grass ends, and where the earth ends in a dead straight line. */
const CREST = 74 * BIG;
const FOOT = 252 * BIG;

const wall: Painter = strip(WIDTH, HEIGHT, (sheet, w, again) => {
  const h = HEIGHT;
  const side = (w - WIDTH) / 2;
  const random = seededRandom(1401);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => WIDTH / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const own = x - side;
      const i = y * w + x;
      const broad = layered(own / 128, y / 80, 1403, 3, per(128), 0);
      const lumps = layered(own / 32, y / 26, 1405, 3, per(32), 0);
      if (y <= FOOT) {
        const down = clamp((y - CREST * 0.6) / (FOOT - CREST * 0.6));
        // Laid flat by a machine: long grooves along it, and its tracks' marks in places.
        const groove = noise(own / 320, y / 15 + broad * 1.6, 1407, per(320), 0);
        const track =
          ease(0.1, 0.4, noise(own / 256, 3.7, 1409, per(256), 0)) *
          ease(0.1, 0, Math.abs(down - 0.52) - 0.09) *
          Math.pow((Math.sin((own / WIDTH) * Math.PI * 2 * 78) + 1) / 2, 2);
        // Rain has run down it since.
        const rill = ease(
          0.32,
          0.62,
          noise(
            own / 32 + noise(own / 64, y / 60, 1411, per(64), 0) * 0.5,
            y / 420,
            1413,
            per(32),
            0,
          ),
        );
        const edge = ease(FOOT, FOOT - 9, y);
        relief.z[i] =
          5 +
          88 * (1 - down) +
          broad * 7 +
          lumps * 4.6 +
          groove * 0.9 +
          track * 3.4 -
          rill * 3.4 * ease(0.1, 0.5, down) +
          edge * 9;
        out.r = EARTH[0] / 255;
        out.g = EARTH[1] / 255;
        out.b = EARTH[2] / 255;
        blend(out, EARTH_PALE, ease(-0.05, 0.6, broad + lumps * 0.3) * 0.55 * (1 - down * 0.6));
        blend(out, EARTH_RED, ease(0.05, 0.5, -broad) * 0.5);
        blend(
          out,
          EARTH_DARK,
          ease(0.1, 0.6, -lumps) * 0.35 + rill * 0.2 + ease(0.62, 1, down) * 0.5,
        );
      } else {
        // The mud at its foot has dried and cracked, and the water covers it again.
        const [crack, which] = cells(
          own / 40 + noise(own / 20, y / 20, 1415, per(20), 0) * 0.16,
          y / 34,
          1417,
          per(40),
        );
        const split = 1 - ease(0.01, 0.09, crack);
        relief.z[i] = 6 + ease(0, 0.3, crack) * 4.5 + lumps * 1.3 + (which - 0.5) * 2 - split * 2;
        out.r = MUD[0] / 255;
        out.g = MUD[1] / 255;
        out.b = MUD[2] / 255;
        blend(out, EARTH, which * 0.4 + ease(0, 0.5, lumps) * 0.2);
        blend(out, DEEP, split * 0.55);
      }
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const way = noise(own / 128, y / 64, 1419, per(128), 0) * 0.3;
      relief.fx[i] = Math.cos(way);
      relief.fy[i] = Math.sin(way);
    }
  }
  // Clods and pebbles pressed into it.
  const put = (stone: Stone): void => again((shift) => addStone(relief, stone, shift));
  for (let index = 0; index < 240; index++) {
    const r = 3 + random() * random() * 11;
    const y = CREST + 10 + random() * (FOOT - CREST - 18);
    const down = clamp((y - CREST * 0.6) / (FOOT - CREST * 0.6));
    put({
      x: random() * WIDTH,
      y,
      r,
      squash: 0.6 + random() * 0.4,
      turn: random() * 3,
      high: r * 0.7,
      lift: 9 + 88 * (1 - down),
      tone: random() < 0.6 ? EARTH : [104, 106, 108],
      seed: 1500 + index,
      skin: CLOD,
    });
  }
  const lit = lightUp(relief, { ...MOON, reach: 34, relief: 0.8 });
  dim(lit, w, (_x, y) => 0.55 + 0.45 * ease(0, CREST * 1.5, y));
  layDown(
    sheet,
    random,
    relief,
    lit,
    BED_PASSES,
    1401,
    (x, y) =>
      1 -
      ease(FOOT + 22, FOOT + 112, y + layered((x - side) / 64, y / 40, 1421, 3, per(64), 0) * 40),
    false,
  );
  // The dark line where the bank meets the bed.
  const line = sheet.createLinearGradient(0, FOOT - 2, 0, FOOT + 16);
  line.addColorStop(0, 'rgba(12,14,20,0)');
  line.addColorStop(0.2, 'rgba(12,14,20,0.62)');
  line.addColorStop(1, 'rgba(12,14,20,0)');
  sheet.fillStyle = line;
  sheet.fillRect(0, FOOT - 2, w, 18);

  // Grass along the crest, thick at the back and hanging over the slope in tufts.
  sheet.lineCap = 'round';
  const back = sheet.createLinearGradient(0, 0, 0, CREST);
  back.addColorStop(0, 'rgba(20,26,22,1)');
  back.addColorStop(0.7, 'rgba(26,33,26,0.9)');
  back.addColorStop(1, 'rgba(26,33,26,0)');
  sheet.fillStyle = back;
  sheet.fillRect(0, 0, w, CREST);
  for (const [count, tone, alpha, wide, reach, deep] of [
    [1500, [18, 24, 20], 0.7, 2.6, 34, 0],
    [2400, [38, 48, 36], 0.7, 2, 32, -4],
    [2000, [62, 72, 50], 0.7, 1.5, 30, -10],
    [900, [104, 110, 86], 0.6, 1.1, 26, -16],
    [260, [132, 122, 92], 0.6, 1.1, 34, -8],
  ] as const) {
    for (let index = 0; index < count; index++) {
      const x = random() * WIDTH;
      const tuft = noise(x / 32, 2.5, 1423, per(32), 0) + noise(x / 128, 6.5, 1425, per(128), 0);
      const y = random() * (CREST - 24 + tuft * 20) + deep;
      const long = reach * (0.5 + random() * 0.8) * (1 + tuft * 0.4);
      const lean = noise(x / 32, y / 30, 1427, per(32), 0) * 1.1 + (random() - 0.5) * 0.9;
      const strength = alpha * (0.6 + random() * 0.4);
      again((shift) => {
        sheet.strokeStyle = rgba(tone as unknown as Rgb, strength);
        sheet.lineWidth = wide * (0.7 + (index % 4) * 0.2);
        sheet.beginPath();
        sheet.moveTo(x + shift, y);
        sheet.quadraticCurveTo(
          x + shift + lean * long * 0.25,
          y + long * 0.6,
          x + shift + lean * long,
          y + long * (1 - Math.abs(lean) * 0.3),
        );
        sheet.stroke();
      });
    }
  }
  const dark = sheet.createLinearGradient(0, 0, 0, 90);
  dark.addColorStop(0, 'rgba(10,13,20,0.75)');
  dark.addColorStop(1, 'rgba(10,13,20,0)');
  sheet.fillStyle = dark;
  sheet.fillRect(0, 0, w, 90);
});

const POND = hex('#4C5A2C');
const POND_DARK = hex('#252C16');
const STAIN: Rgb = [74, 84, 44];
const CONCRETE: Rgb = [116, 120, 122];
const CONCRETE_PALE: Rgb = [152, 157, 160];
const CONCRETE_DARK: Rgb = [64, 68, 72];
const POND_ALGAE: AlgaeTones = {
  dark: [40, 48, 26],
  mid: [78, 88, 42],
  light: [124, 132, 72],
  brown: [70, 66, 38],
};

const CONCRETE_PASSES: readonly Pass[] = [
  { size: 13, length: 2.6, gap: 0.55, alpha: 0.45, stray: 0.07 },
  { size: 6, length: 2.6, gap: 0.65, alpha: 0.42, stray: 0.07 },
  { size: 2.8, length: 2, gap: 0.9, alpha: 0.5, stray: 0.07, where: 12 },
  { size: 1.4, length: 1.6, gap: 1.2, alpha: 0.55, stray: 0.07, where: 18 },
];

/** Galvanised pipe, dull, rusted where it is knocked. */
const pipe: Skin = (along, round, radius, _height, out) => {
  const worn = layered(along / 24, round * 2, 1431, 3);
  out.r = 104 / 255;
  out.g = 112 / 255;
  out.b = 118 / 255;
  blend(out, [92, 66, 48], ease(0.12, 0.5, worn) * 0.75);
  blend(out, POND_DARK, ease(0, 0.6, -worn) * 0.5);
  return radius * worn * 0.12;
};

/**
 * The gate, set in the bank: two cheeks of concrete, the pond's green water
 * between them, and the mesh across its mouth. The mouth is at 340 of 400
 * design pixels down, as `OUTLET` in `systems/Pond.ts` has it.
 */
const outlet: Painter = {
  width: 588,
  height: 560,
  paint(ctx, width, height) {
    const random = seededRandom(1403);
    const s = width / 420;
    const cheek = 60 * s;
    const mouth = 340 * s;
    const apron = 360 * s;
    const inner = { x: cheek, w: width - cheek * 2 };
    const inside = (x: number): boolean => x >= inner.x && x < inner.x + inner.w;

    // The water in the passage, which the pond's own shrimp are seen through.
    const water = ctx.createLinearGradient(0, 0, 0, mouth);
    water.addColorStop(0, rgba(POND_DARK, 0.84));
    water.addColorStop(1, rgba(POND, 0.5));
    ctx.fillStyle = water;
    ctx.fillRect(inner.x, 0, inner.w, mouth);
    for (let index = 0; index < 90; index++) {
      const x = inner.x + random() * inner.w;
      const y = random() * mouth;
      ctx.strokeStyle = rgba(random() < 0.55 ? POND_DARK : [108, 122, 66], 0.05 + random() * 0.09);
      ctx.lineWidth = 3 + random() * 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (random() - 0.5) * 24,
        y + 30,
        x + (random() - 0.5) * 16,
        y + 40 + random() * 50,
      );
      ctx.stroke();
    }
    ctx.clearRect(0, 0, inner.x, height);
    ctx.clearRect(inner.x + inner.w, 0, width, height);

    const relief = makeRelief(width, height);
    const out = { r: 0, g: 0, b: 0 };
    const groove = { from: mouth - 78 * s, to: mouth - 26 * s };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const lip = inside(x);
        if (lip ? y < mouth + 8 * s || y > apron : y > apron) continue;
        const i = y * width + x;
        const broad = layered(x / 70, y / 90, 1433, 3);
        const rough = layered(x / 14, y / 14, 1435, 3);
        const holes = ease(0.5, 0.66, noise(x / 8, y / 8, 1437)) * 0.7;
        out.r = CONCRETE[0] / 255;
        out.g = CONCRETE[1] / 255;
        out.b = CONCRETE[2] / 255;
        blend(out, CONCRETE_PALE, ease(-0.1, 0.5, broad + rough * 0.3) * 0.5);
        blend(out, CONCRETE_DARK, ease(0.05, 0.55, -broad - rough * 0.4) * 0.5 + holes * 0.5);
        let z = (lip ? 16 : 62) + broad * 2 + rough * 1.6 - holes * 3;
        if (!lip) {
          const from = x < inner.x ? x : x - inner.x - inner.w;
          const toWater = x < inner.x ? cheek - from : from;
          // The boards it was cast in left lines across it.
          const board = Math.abs(((y / (46 * s)) % 1) - 0.5);
          const seam = 1 - ease(0.0, 0.035, 0.5 - board);
          z -= seam * 1.8;
          blend(out, CONCRETE_DARK, seam * 0.3);
          // Its edges are chipped.
          const chip = noise(x / 11, y / 11, 1439) * 5 + noise(x / 26, y / 26, 1441) * 6;
          const rim = Math.min(from, cheek - from, apron - y);
          z -= (1 - ease(0, 7, rim + chip - 2)) * 9;
          // The slot for boards, on the water's side.
          const slot =
            ease(9 * s, 11 * s, toWater) *
            (1 - ease(17 * s, 19 * s, toWater)) *
            ease(groove.from, groove.from + 4, y) *
            (1 - ease(groove.to - 4, groove.to, y));
          z -= slot * 26;
          blend(out, DEEP, slot * 0.8);
          // Green where the water rises and runs.
          const wet = ease(apron * 0.34, apron, y + broad * 90) * 0.75;
          const run = ease(0.1, 0.5, noise(x / 9, y / 170, 1443));
          blend(out, STAIN, clamp(wet * (0.45 + run * 0.6)) * 0.85);
          blend(out, [84, 62, 46], ease(0.36, 0.6, noise(x / 13 + 4, y / 220, 1445)) * 0.45);
        } else {
          blend(out, STAIN, 0.62);
        }
        relief.z[i] = Math.max(1, z);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        relief.fx[i] = 0.1 + noise(x / 60, y / 60, 1447) * 0.4;
        relief.fy[i] = 1;
      }
    }
    // The frame that holds the mesh.
    const band = { y: mouth - 14 * s, h: 22 * s };
    for (const y of [band.y, band.y + band.h]) {
      addTube(
        relief,
        [inner.x - 4, inner.x + inner.w * 0.5, inner.x + inner.w + 4].map((x) => ({
          x,
          y,
          z: 60,
          r: 5,
        })),
        pipe,
      );
    }
    const lit = lightUp(relief, { ...MOON, reach: 60 });

    // The wires, seen through, and what the water has left on them.
    for (let x = inner.x + 4; x < inner.x + inner.w; x += 4.6 * s) {
      ctx.strokeStyle = rgba([150, 158, 158], 0.34 + random() * 0.3);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x + (random() - 0.5) * 1.4, band.y);
      ctx.lineTo(x + (random() - 0.5) * 1.4, band.y + band.h);
      ctx.stroke();
    }
    for (let y = band.y + 5; y < band.y + band.h; y += 4.6 * s) {
      ctx.strokeStyle = rgba([150, 158, 158], 0.42);
      ctx.beginPath();
      ctx.moveTo(inner.x, y);
      ctx.lineTo(inner.x + inner.w, y + (random() - 0.5) * 2);
      ctx.stroke();
    }
    // The cheeks' shade on the water.
    const [shade, shadeCtx] = sheetOf(width, height);
    shadeOnBed(shadeCtx, relief, lit, 0.62, 1403, (_x, y) => 1 - ease(apron + 8, apron + 70, y));
    ctx.drawImage(shade, 0, 0);
    layDown(ctx, random, relief, lit, CONCRETE_PASSES, 1403, undefined, false);
    algae(
      ctx,
      random,
      { w: width, h: height },
      (x, y) => {
        const patchy = layered(x / 40, y / 40, 1449, 3);
        if (!inside(x))
          return y > apron - 4
            ? 0
            : clamp(patchy * 1.5 + ease(apron * 0.45, apron, y) * 0.8 - 0.35);
        const onMesh = 1 - ease(0, 16 * s, Math.abs(y - band.y - band.h * 0.6));
        return clamp(patchy * 1.8 + 0.1) * onMesh;
      },
      1451,
      1.1,
      0.8,
      POND_ALGAE,
    );

    // The water pouring out over the lip, pale where it churns.
    for (let index = 0; index < 46; index++) {
      const x = inner.x + random() * inner.w;
      const y = apron + random() * random() * (height - apron - 14);
      glow(ctx, x, y, 6 + random() * 16, mix(POND, [201, 214, 232], 0.3), 0.1 + random() * 0.1);
    }
    ctx.lineCap = 'round';
    for (let index = 0; index < 120; index++) {
      const x = inner.x + 6 + random() * (inner.w - 12);
      const y = apron - 12 + random() * 20;
      const reach = Math.min(12 + random() * 42, height - y - 6);
      ctx.strokeStyle = rgba(
        mix(POND, [201, 214, 232], 0.3 + random() * 0.35),
        0.1 + random() * 0.16,
      );
      ctx.lineWidth = 0.8 + random() * 1.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (random() - 0.5) * 8,
        y + reach * 0.5,
        x + (random() - 0.5) * 16,
        y + reach,
      );
      ctx.stroke();
    }
  },
};

export const POND_BANK: Readonly<Record<string, Painter>> = {
  'pond.wall': wall,
  'pond.outlet': outlet,
};
