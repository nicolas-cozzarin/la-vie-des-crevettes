import { blob, tracePath, type Painter, type Rgb } from '../../art/paint';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import {
  algae,
  blend,
  dim,
  layDown,
  LIGHT,
  maskOf,
  setColour,
  shadeOnBed,
  shrunk,
  small,
  strip,
  TAU,
} from './kit';
import {
  blurField,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Lighting,
  type Relief,
} from './relief';

/**
 * The rocks, painted (doc 14, "Painted files"): worn boulders, the flat one
 * with a gap under it, the lagoon's rocky edge, and pebbles. Each keeps the
 * solid part of the picture the game draws.
 */
const WARM: Rgb = [146, 135, 114];
const GREY: Rgb = [134, 131, 120];
const COOL: Rgb = [118, 122, 120];
const DARK: Rgb = [58, 58, 56];
const PALE: Rgb = [186, 181, 164];
const DUST: Rgb = [158, 150, 126];
const TURF: Rgb = [78, 84, 48];
const TURF_BROWN: Rgb = [92, 78, 46];

/** The share of the picture's half-width a rock fills, as `ROCK_FILL` in `painters/world.ts`. */
const FILL = 0.84 * 0.97;

/** What grows and settles on a rock, and what it is made of. */
export interface RockSkin {
  pale: Rgb;
  dark: Rgb;
  dust: Rgb;
  turf: Rgb;
  turfBrown: Rgb;
  /** Thin steps across the rock, where it splits in sheets: which way they run, how wide, how high. */
  sheets?: { turn: number; wide: number; high: number };
}

const WORN: RockSkin = {
  pale: PALE,
  dark: DARK,
  dust: DUST,
  turf: TURF,
  turfBrown: TURF_BROWN,
};

const ROCK_LIGHT: Lighting = { ...LIGHT, steep: 0.95, reach: 90, relief: 0.95, hollow: 0.8 };

export const ROCK_PASSES: readonly Pass[] = [
  // Short dabs: long strokes round a rock read as fur.
  { size: 17, length: 1.7, gap: 0.5, alpha: 0.42, stray: 0.07 },
  { size: 8, length: 1.6, gap: 0.6, alpha: 0.4, stray: 0.07 },
  { size: 3.4, length: 1.3, gap: 0.8, alpha: 0.42, stray: 0.07, where: 14 },
  { size: 1.7, length: 1.2, gap: 1.1, alpha: 0.5, stray: 0.07, where: 20 },
];

export interface Stone {
  x: number;
  y: number;
  r: number;
  /** Its short side, as a share of the long one. */
  squash: number;
  turn: number;
  /** How far its top stands above where it sits. */
  high: number;
  /** What it sits on. */
  lift: number;
  tone: Rgb;
  seed: number;
  /** Worn, pale and sandy when not given. */
  skin?: RockSkin;
}

/** What rock is like at one spot: its colour, and how far the grain stands out. */
export function rockSkin(
  x: number,
  y: number,
  scale: number,
  seed: number,
  tone: Rgb,
  /** 0 on the flat top, 1 at the foot. */
  low: number,
  out: { r: number; g: number; b: number },
  skin: RockSkin = WORN,
): number {
  const broad = layered(x / (62 * scale), y / (62 * scale), seed + 1, 3);
  const rough = layered(x / (17 * scale), y / (17 * scale), seed + 2, 3);
  const pits = ease(0.28, 0.6, noise(x / (7 * scale), y / (7 * scale), seed + 3));
  // A few long cracks, each dying out.
  const wx = (x + y * 0.7) / (120 * scale) + rough * 0.06;
  const wy = (y - x * 0.7) / (330 * scale) + broad * 0.12;
  const line = Math.abs(noise(wx, wy, seed + 4));
  const crack =
    (1 - ease(0, 0.03, line)) *
    ease(0.02, 0.4, noise(x / (90 * scale), y / (90 * scale), seed + 5));
  out.r = tone[0] / 255;
  out.g = tone[1] / 255;
  out.b = tone[2] / 255;
  blend(out, skin.pale, ease(-0.05, 0.6, broad * 0.8 + rough * 0.25) * 0.42);
  blend(out, skin.dark, ease(0.05, 0.6, -broad * 0.7 - rough * 0.4) * 0.4);
  // Dust lies on what faces up. Turf grows lower down, in patches.
  blend(out, skin.dust, (1 - ease(0.25, 0.75, low)) * ease(-0.2, 0.4, broad) * 0.42);
  const patchy = layered(x / (40 * scale), y / (40 * scale), seed + 6, 3);
  const grown = ease(-0.05, 0.4, patchy + low * 0.5 - 0.22);
  blend(out, patchy > 0.25 ? skin.turfBrown : skin.turf, grown * 0.52);
  blend(out, skin.dark, pits * 0.26 + crack * 0.7);
  let rise = rough * 2.1 * scale + broad * 6 * scale - pits * 1.1 * scale - crack * 4.5 * scale;
  if (skin.sheets) {
    const { turn, wide, high } = skin.sheets;
    const across = (x * Math.sin(turn) - y * Math.cos(turn)) / wide + broad * 1.5 + rough * 0.2;
    const part = across - Math.floor(across);
    // Each sheet rises slowly, then breaks off. Some breaks are deep, others hardly show.
    const deep = clamp(0.55 + noise(Math.floor(across) * 3.7, x / 160 + y / 160, seed + 9) * 1.2);
    rise += (part - 0.5) * high * deep;
    blend(out, skin.dark, ease(0.86, 0.99, part) * 0.5 * deep);
    blend(out, skin.pale, ease(0.6, 0.86, part) * (1 - ease(0.86, 0.93, part)) * 0.2 * deep);
  }
  return rise;
}

/** Lay a worn boulder in a relief: a flat top, a few faces, a rounded foot. */
export function addStone(relief: Relief, stone: Stone, shift = 0): void {
  const { w, h } = relief;
  const { r, seed, turn, squash } = stone;
  const cx = stone.x + shift;
  const cos = Math.cos(turn);
  const sin = Math.sin(turn);
  const scale = clamp(r / 150, 0.28, 1.2);
  const pick = seededRandom(seed);
  const faces = Array.from({ length: 6 }, (_, index) => {
    const angle = (index / 6) * TAU + pick() * 0.9;
    return {
      x: Math.cos(angle),
      y: Math.sin(angle),
      from: 0.18 + pick() * 0.4,
      steep: 0.75 + pick() * 0.85,
    };
  });
  const lean = { x: pick() - 0.5, y: pick() - 0.5 };
  const out = { r: 0, g: 0, b: 0 };
  const reach = Math.ceil(r * 1.25);
  const y0 = Math.max(0, Math.floor(stone.y - reach));
  const y1 = Math.min(h - 1, Math.ceil(stone.y + reach));
  const x0 = Math.max(0, Math.floor(cx - reach));
  const x1 = Math.min(w - 1, Math.ceil(cx + reach));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - stone.y;
      const u = (dx * cos + dy * sin) / r;
      const v = (-dx * sin + dy * cos) / (r * squash);
      const angle = Math.atan2(v, u);
      const bumpy = layered(Math.cos(angle) * 1.4 + 9, Math.sin(angle) * 1.4 + 9, seed + 41, 3);
      const far = Math.hypot(u, v) / (1 + bumpy * 0.13);
      if (far >= 1) continue;
      let dome = Math.pow(1 - Math.pow(far, 3.2), 0.6);
      // The top tilts a little. Each face has its own slope, and its own way for the brush.
      dome -= (u * lean.x + v * lean.y) * 0.16 * (1 - far);
      let way = turn + lean.x;
      for (const face of faces) {
        const over =
          u * face.x +
          v * face.y -
          face.from +
          noise(x / (r * 0.3), y / (r * 0.3), seed + 7) * 0.05;
        if (over <= 0 || 1 - over * face.steep >= dome) continue;
        dome = 1 - over * face.steep;
        way = Math.atan2(face.y, face.x) + turn + Math.PI / 2;
      }
      const i = y * w + x;
      const own = x - shift;
      const rise = rockSkin(own, y, scale, seed, stone.tone, 1 - dome, out, stone.skin);
      // The foot is in shade, and damp.
      blend(out, (stone.skin ?? WORN).dark, (1 - ease(0, 0.24, dome)) * 0.62);
      const z = stone.lift + Math.max(0.5, stone.high * dome + rise * ease(0, 0.3, dome));
      if (z <= (relief.z[i] as number)) continue;
      relief.z[i] = z;
      setColour(relief, i, out);
      relief.cover[i] = 1;
      way += noise(own / 46, y / 46, seed + 8) * 0.9;
      relief.fx[i] = Math.cos(way);
      relief.fy[i] = Math.sin(way);
    }
  }
}

/** One boulder on its own, painted large and kept at about the size it is shown. */
function rock(seed: number, tone: Rgb, squash: number, turn: number): Painter {
  const size = 600;
  return shrunk(
    {
      width: size,
      height: size,
      paint(ctx) {
        const random = seededRandom(seed);
        const relief = makeRelief(size, size);
        const centre = size / 2;
        const r = centre * FILL;
        addStone(relief, {
          x: centre,
          y: centre,
          r,
          squash,
          turn,
          high: r * 0.36,
          lift: 0,
          tone,
          seed,
        });
        // Small stones lodged at its foot.
        for (let index = 0; index < 7; index++) {
          const angle = random() * TAU;
          const small = 11 + random() * 17;
          addStone(relief, {
            x: centre + Math.cos(angle) * (r * 0.97),
            y: centre + Math.sin(angle) * (r * 0.97 * squash),
            r: small,
            squash: 0.7 + random() * 0.3,
            turn: random() * 3,
            high: small * 0.6,
            lift: 0,
            tone: random() < 0.5 ? WARM : GREY,
            seed: seed + 60 + index,
          });
        }
        const lit = lightUp(relief, ROCK_LIGHT);
        shadeOnBed(ctx, relief, lit, 0.62, seed);
        layDown(ctx, random, relief, lit, ROCK_PASSES, seed, undefined, false);
        // Green film on the side away from the light, creeping onto the sand.
        algae(
          ctx,
          random,
          size,
          (x, y) => {
            const side = Math.hypot(x - centre - r * 0.5, y - centre - r * 0.48) / (r * 0.62);
            const patchy = layered(x / 60, y / 60, seed + 77, 3);
            const rim = Math.hypot(x - centre, y - centre) / centre;
            return clamp(0.95 - side + patchy * 1.3) * (1 - ease(0.86, 0.97, rim));
          },
          seed,
          1.5,
          0.8,
        );
      },
    },
    448,
  );
}

/**
 * The flat rock that stands clear of the sand along one side: layers of
 * stone, and the dark gap beneath it at its lower right.
 */
const overhang: Painter = {
  width: 560,
  height: 400,
  paint(ctx, width, height) {
    const random = seededRandom(347);
    const cx = width / 2 - 14;
    const cy = height / 2 - 14;
    const shape = blob(random, cx, cy, 150, 0.07, 22, 1).map((point) => ({
      x: cx + (point.x - cx) * 1.52,
      y: cy + (point.y - cy) * 0.98,
    }));
    // The gap: the same outline, pushed down and right, and dark.
    ctx.save();
    ctx.translate(23, 25);
    tracePath(ctx, shape);
    ctx.shadowColor = 'rgba(20,24,28,0.6)';
    ctx.shadowBlur = 20;
    ctx.fillStyle = 'rgba(26,29,32,0.8)';
    ctx.fill();
    ctx.restore();

    const relief = makeRelief(width, height);
    const mask = maskOf(width, height, (sheet) => {
      tracePath(sheet, shape);
      sheet.fill();
    });
    const deep = blurField(mask, width, height, 26);
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        if ((mask[i] as number) < 0.5) continue;
        const wave = layered(x / 90, y / 60, 349, 3);
        // How far in from the edge, 0 to 1: the layers show as ledges one above another.
        const inside = clamp(((deep[i] as number) - 0.42) / 0.58) + wave * 0.16;
        let ledges = 0;
        for (const from of [0.05, 0.2, 0.4, 0.7]) ledges += ease(from, from + 0.045, inside);
        const rise = rockSkin(x, y, 0.8, 351, WARM, 1 - clamp(inside * 1.3), out);
        // Thin beds in the stone, seen on its face as fine lines.
        const beds = noise(x / 160, (y + wave * 40) / 7, 353);
        blend(out, DARK, ease(0.25, 0.6, beds) * 0.2);
        blend(out, PALE, ease(0.25, 0.6, -beds) * 0.16);
        relief.z[i] = 40 + ledges * 8 + rise * 0.75 + beds * 1.2;
        setColour(relief, i, out);
        relief.cover[i] = 1;
        const way = wave * 0.9 - 0.05;
        relief.fx[i] = Math.cos(way);
        relief.fy[i] = Math.sin(way);
      }
    }
    const lit = lightUp(relief, { ...ROCK_LIGHT, reach: 40 });
    // The lip over the gap is in shade.
    dim(lit, width, (x, y) => 1 - ease(90, 215, (x - cx) * 0.8 + (y - cy) * 0.95) * 0.5);
    layDown(ctx, random, relief, lit, ROCK_PASSES, 347, undefined, false);
    algae(
      ctx,
      random,
      { w: width, h: height },
      (x, y) => {
        const on = (mask[Math.floor(y) * width + Math.floor(x)] as number) > 0.5 ? 1 : 0;
        const patchy = layered(x / 58, y / 58, 355, 3);
        return on * clamp(((x - cx) / 240 + (y - cy) / 170) * 0.55 + patchy * 1.4 - 0.1);
      },
      357,
      1.2,
      0.75,
    );
  },
};

const WIDTH = 1024;
/** Where in the reef's picture its strip along the lagoon's bottom stops. */
const CUT = 402;

/**
 * The rocky edge of the lagoon: boulders packed with no way between, lost in
 * shade at the back. The mass is at the top and the open sand below.
 */
const reef: Painter = strip(WIDTH, 420, (sheet, w, again) => {
  const h = 420;
  const side = (w - WIDTH) / 2;
  const phases = seededRandom(353);
  const phaseA = phases() * TAU;
  const phaseB = phases() * TAU;
  /** Where the rocks end, as in the drawn one. */
  const edge = (x: number): number =>
    226 +
    20 * Math.sin((x / WIDTH) * TAU * 3 + phaseA) +
    11 * Math.sin((x / WIDTH) * TAU * 7 + phaseB);
  const random = seededRandom(359);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  // The dark between the rocks.
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (y > edge(x - side) - 26) continue;
      const i = y * w + x;
      out.r = 52 / 255;
      out.g = 52 / 255;
      out.b = 48 / 255;
      relief.z[i] = 4;
      setColour(relief, i, out);
      relief.cover[i] = 1;
    }
  }
  const put = (stone: Stone): void => again((shift) => addStone(relief, stone, shift));
  let seed = 400;
  for (let row = 0; row < 4; row++) {
    const front = row === 3;
    for (let x = random() * 60; x < WIDTH;) {
      const r = front ? 38 + random() * 40 : 48 + random() * 58;
      const tone = [WARM, GREY, COOL][Math.floor(random() * 3)] as Rgb;
      put({
        x,
        // Set back where the strip ends in the lagoon (x 5200 there): the rock laid over that end hides the cut.
        y: front
          ? edge(x) - r * 0.6 + random() * 12 - 40 * (1 - ease(70, 120, Math.abs(x - CUT)))
          : 4 + row * 58 + random() * 34,
        r,
        squash: 0.68 + random() * 0.3,
        turn: random() * Math.PI,
        high: r * (0.42 + random() * 0.2),
        lift: front ? 0 : (3 - row) * 7,
        tone,
        seed: seed++,
      });
      x += r * (1.15 + random() * 0.45);
    }
  }
  // A few small ones that rolled out onto the sand.
  for (let index = 0; index < 16; index++) {
    const x = random() * WIDTH;
    const r = 7 + random() * random() * 17;
    put({
      x,
      y: edge(x) + 4 + random() * 44,
      r,
      squash: 0.7 + random() * 0.3,
      turn: random() * Math.PI,
      high: r * 0.6,
      lift: 0,
      tone: random() < 0.5 ? WARM : GREY,
      seed: seed++,
    });
  }
  const lit = lightUp(relief, ROCK_LIGHT);
  dim(lit, w, (_x, y) => 0.34 + 0.66 * ease(0, 150, y));
  shadeOnBed(sheet, relief, lit, 0.6, 353, (_x, y) => 1 - ease(300, 380, y));
  layDown(sheet, random, relief, lit, ROCK_PASSES, 353, undefined, false);
  algae(
    sheet,
    random,
    { w, h },
    (x, y) => {
      const patchy = layered((x - side) / 64, y / 64, 361, 3, WIDTH / 64, 0);
      const low = ease(60, 210, y) * (1 - ease(edge(x - side) + 6, edge(x - side) + 40, y));
      return clamp(patchy * 1.7 - 0.12) * low;
    },
    363,
    1.3,
    0.8,
  );
});

/** A pebble, worn round. */
const pebble: Painter = shrunk(
  small(
    144,
    144,
    3,
    (relief) =>
      addStone(relief, {
        x: 72,
        y: 72,
        r: 52,
        squash: 0.82,
        turn: 0.5,
        high: 26,
        lift: 0,
        tone: PALE,
        seed: 5,
      }),
    0.5,
  ),
  64,
);

export const ROCKS: Readonly<Record<string, Painter>> = {
  'rock.a': rock(11, WARM, 0.94, 0.4),
  'rock.b': rock(23, COOL, 0.9, 1.3),
  'rock.c': rock(37, GREY, 0.97, 2.2),
  'rock.overhang': overhang,
  'lagoon.reef': reef,
  pebble,
};
