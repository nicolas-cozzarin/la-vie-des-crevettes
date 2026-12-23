import {
  glow,
  hex,
  mix,
  rgba,
  sampleCurve,
  wrapped,
  type Painter,
  type Rgb,
} from '../../art/paint';
import { GATE, POND_BANK_FOOT, POND_GREEN } from '../../art/painters/farm';
import { seededRandom } from '../../core/random';
import type { Pass } from './brush';
import {
  algae,
  bed,
  BED_PASSES,
  blend,
  crumbs,
  gnarl,
  greyWood,
  layDown,
  lineOf,
  setColour,
  shadeOnBed,
  sheetOf,
  SMALL_PASSES,
  strip,
  TAU,
  type AlgaeTones,
} from './kit';
import {
  addTube,
  blurField,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Lighting,
  type Relief,
  type Skin,
  type TubePoint,
} from './relief';

/**
 * The farm's pond from inside, painted (doc 14, "Painted files"; doc 11, "The
 * other life"): black plastic under green water, and what stands on it. The
 * water itself, and the net's shadow, are soft and stay drawn by code.
 */
const PLASTIC: Rgb = [40, 47, 34];
const SHEEN: Rgb = [96, 108, 84];
const FOLD: Rgb = [14, 18, 11];
const FILM: Rgb = [86, 100, 50];
const DUST: Rgb = [92, 92, 62];

const POND_FILM: AlgaeTones = {
  dark: [44, 54, 26],
  mid: [84, 98, 46],
  light: [128, 140, 74],
  brown: [82, 78, 42],
};

/** Daylight through green water, from the upper left as everywhere. */
const GREEN_LIGHT: Lighting = {
  steep: 0.95,
  reach: 40,
  light: [1.08, 1.1, 0.92],
  shade: [0.8, 0.92, 0.86],
  relief: 0.85,
  hollow: 0.85,
};

/** Plastic is smooth: long soft strokes, and few fine ones. */
const PLASTIC_PASSES: readonly Pass[] = [
  { size: 16, length: 3.4, gap: 0.55, alpha: 0.42, stray: 0.05 },
  { size: 7, length: 4, gap: 0.65, alpha: 0.4, stray: 0.05 },
  { size: 3, length: 4, gap: 0.9, alpha: 0.45, stray: 0.06, where: 9 },
  { size: 1.5, length: 5, gap: 1.2, alpha: 0.55, stray: 0.06, where: 14 },
];

/** How far a line of noise is from its middle, as a narrow fold: 1 on it, 0 beside it. */
const foldOf = (value: number, wide: number): number => 1 - ease(0, wide, Math.abs(value));

/**
 * Turn the brush along the folds: strokes laid across a fold cut it into
 * pieces, like stitches. `strong` is how much of a fold there is at a pixel.
 */
export function alongFolds(
  relief: Relief,
  strong: Float32Array,
  wrap: boolean,
  /** How high the folds alone are, where they lie on a slope. */
  height: Float32Array = relief.z,
): void {
  const { w, h } = relief;
  const z = blurField(height, w, h, 2, wrap);
  const at = (x: number, y: number): number =>
    (wrap
      ? z[((y + h) % h) * w + ((x + w) % w)]
      : z[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)]) as number;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((strong[i] as number) < 0.04) continue;
      const gx = at(x + 2, y) - at(x - 2, y);
      const gy = at(x, y + 2) - at(x, y - 2);
      const steep = Math.hypot(gx, gy);
      if (steep < 0.12) continue;
      // Of the two ways along it, the one nearer the way the brush went already.
      const same = -gy * (relief.fx[i] as number) + gx * (relief.fy[i] as number) < 0 ? -1 : 1;
      relief.fx[i] = (-gy / steep) * same;
      relief.fy[i] = (gx / steep) * same;
    }
  }
}

/** Threads and tufts of film over a tile, so that they cross its edges. */
function filmOver(
  ctx: CanvasRenderingContext2D,
  random: () => number,
  size: number,
  thick: (x: number, y: number) => number,
  count: number,
): void {
  ctx.lineCap = 'round';
  const per = (cell: number): number => size / cell;
  for (const [share, tone, wide, alpha, long] of [
    [0.3, POND_FILM.dark, 3.4, 0.16, 9],
    [0.4, POND_FILM.mid, 2.2, 0.2, 8],
    [0.18, POND_FILM.brown, 2, 0.18, 7],
    [0.12, POND_FILM.light, 1.1, 0.26, 7],
  ] as const) {
    for (let index = 0; index < count * share; index++) {
      const x = random() * size;
      const y = random() * size;
      const film = thick(x, y);
      if (film < 0.05 || random() > 0.2 + film) continue;
      const lie = noise(x / 128, y / 128, 1611, per(128)) * 2.4 + (random() - 0.5) * 0.8;
      const reach = long * (0.5 + random());
      const curl = (random() - 0.5) * 0.9;
      const strength = alpha * (0.4 + film) * (0.7 + random() * 0.6);
      wrapped(size, x, y, reach + 4, (px, py) => {
        ctx.strokeStyle = rgba(tone, strength);
        ctx.lineWidth = wide;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.quadraticCurveTo(
          px + Math.cos(lie) * reach * 0.6,
          py + Math.sin(lie) * reach * 0.6,
          px + Math.cos(lie + curl) * reach,
          py + Math.sin(lie + curl) * reach,
        );
        ctx.stroke();
      });
    }
  }
}

const LINER = 1024;
/** How far down the tile the two sheets are welded, as `pondLiner` in `painters/farm.ts`. */
const WELD = LINER * 0.62;

/** Where the film has grown on the liner, 0 to 1. */
const grown = (x: number, y: number): number =>
  ease(
    -0.02,
    0.42,
    layered(x / 256, y / 256, 1601, 4, 4) + layered(x / 64, y / 64, 1603, 2, 16) * 0.22,
  );

/** The liner: it sags and wrinkles over the ground, and two sheets of it are welded along a seam. */
const liner: Painter = bed(
  1601,
  LINER,
  (relief) => {
    const { w, h } = relief;
    const out = { r: 0, g: 0, b: 0 };
    const folds = new Float32Array(w * h);
    const per = (cell: number): number => w / cell;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const sag = layered(x / 256, y / 256, 1605, 2, per(256));
        const dents = layered(x / 64, y / 64, 1607, 2, per(64));
        // Creases: long, few, none of them straight, and gone where the sheet is taut.
        const slack = ease(0.02, 0.4, layered(x / 256, y / 256, 1609, 2, per(256)));
        const bent = noise(x / 256, y / 256, 1613, per(256)) * 0.22;
        const one = foldOf(noise(x / 512 + bent, y / 128 + bent, 1615, per(512), per(128)), 0.05);
        const two = foldOf(noise(x / 256 + bent, y / 512 - bent, 1617, per(256), per(512)), 0.026);
        const crease = Math.max(one * slack, two * ease(0.1, 0.5, slack - 0.2) * 0.8);
        folds[i] = crease;
        const film = grown(x, y);
        // The upper sheet lies over the lower one, and the weld runs along it in two tracks.
        const off = y - WELD - noise(x / 256, 3.3, 1619, per(256)) * 3;
        const lap = 1 - ease(-1, 1.5, off);
        const under = off > -70 && off < 40 ? lap * 3.4 * ease(-70, -14, off) : 0;
        const track = off > -30 && off < 0 ? foldOf(off + 9, 3) + foldOf(off + 20, 3) : 0;
        relief.z[i] = 20 + sag * 15 + dents * 3.2 + crease * 5.4 + film * 0.8 + under + track * 1.5;
        out.r = PLASTIC[0] / 255;
        out.g = PLASTIC[1] / 255;
        out.b = PLASTIC[2] / 255;
        blend(out, SHEEN, ease(0.1, 0.8, sag + dents * 0.5) * 0.22 + crease * 0.3 + track * 0.2);
        blend(out, FOLD, ease(0.1, 0.7, -sag - dents * 0.4) * 0.45);
        blend(out, FILM, film * 0.62 * (1 - crease * 0.5));
        blend(out, DUST, ease(0.1, 0.55, -dents) * (1 - film) * 0.12);
        blend(out, FOLD, foldOf(off - 2.5, 3.5) * 0.75);
        setColour(relief, i, out);
        const turn = bent * 2.4 + noise(x / 128, y / 128, 1621, per(128)) * 0.5;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    alongFolds(relief, folds, true);
  },
  { ...GREEN_LIGHT, reach: 26, relief: 0.95, wrap: true },
  PLASTIC_PASSES,
  (ctx, random) => {
    filmOver(ctx, random, LINER, grown, 15000);
    // Grit that sank through the water.
    crumbs(ctx, random, LINER, 260, [DUST, POND_FILM.brown, POND_FILM.dark], [0.7, 2.2]);
  },
);

const BANK_H = 400;
const BANK_FOOT = BANK_H * POND_BANK_FOOT;
const ANCHORS = 6;

/**
 * The bank from inside: the liner drawn up a slope to its anchors at the crest
 * (the top). It hangs between them, and its folds run down from each.
 */
const bank: Painter = strip(1024, BANK_H, (sheet, w) => {
  const width = 1024;
  const h = BANK_H;
  const side = (w - width) / 2;
  const random = seededRandom(1631);
  const relief = makeRelief(w, h);
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => width / cell;
  const span = width / ANCHORS;
  const folds = new Float32Array(w * h);
  const filmAt = (own: number, y: number): number =>
    ease(-0.05, 0.45, layered(own / 128, y / 90, 1633, 3, per(128), 0)) *
    ease(10, 150, y) *
    (1 - ease(BANK_FOOT - 6, BANK_FOOT, y));
  for (let y = 0; y < h; y++) {
    if (y > BANK_FOOT + 10) break;
    for (let x = 0; x < w; x++) {
      const own = x - side;
      const lip = BANK_FOOT + noise(own / 128, 2.7, 1635, per(128), 0) * 6;
      if (y > lip) continue;
      const i = y * w + x;
      const down = clamp(y / BANK_FOOT);
      // Where it is between two anchors, -1 to 1, a little uneven.
      const drift = noise(own / 128, 5.1, 1637, per(128), 0) * 0.22;
      const place = (((own / span + drift) % 1) + 1) % 1;
      const across = (place - 0.5) * 2;
      const hang = 1 - across * across;
      const sway = noise(own / 64, y / 110, 1639, per(64), 0) * 0.26;
      // Folds fan out from the anchors and die on the way down.
      const fan = (across + sway) / (0.45 + down * 0.75);
      const pleat = Math.pow((Math.cos(fan * Math.PI * 3.4) + 1) / 2, 2.2);
      const strong = (1 - ease(0.2, 0.95, down)) * (0.5 + 0.5 * (1 - hang));
      folds[i] = strong;
      const dents = layered(own / 64, y / 50, 1641, 3, per(64), 0);
      const film = filmAt(own, y);
      relief.z[i] =
        8 + 70 * (1 - down) - hang * 9 * (1 - down) + pleat * strong * 9 + dents * 4 + film * 0.8;
      out.r = PLASTIC[0] / 255;
      out.g = PLASTIC[1] / 255;
      out.b = PLASTIC[2] / 255;
      // Nearer the surface, so there is more light on it.
      blend(out, [88, 104, 66], (1 - ease(0, 0.75, down)) * 0.6);
      blend(out, SHEEN, pleat * strong * 0.35 + ease(0.1, 0.6, dents) * 0.18);
      blend(out, FOLD, (1 - pleat) * strong * 0.4 + ease(0.7, 1, down) * 0.35);
      blend(out, FILM, film * 0.5);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = Math.PI / 2 + across * (0.55 - down * 0.4) + sway;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  alongFolds(relief, folds, false);
  const lit = lightUp(relief, { ...GREEN_LIGHT, reach: 46 });
  // The foot's shade on the floor, gone before the picture ends.
  const shade = sheet.createLinearGradient(0, BANK_FOOT - 8, 0, h);
  shade.addColorStop(0, rgba(FOLD, 0.82));
  shade.addColorStop(0.35, rgba(FOLD, 0.34));
  shade.addColorStop(1, rgba(FOLD, 0));
  sheet.fillStyle = shade;
  sheet.fillRect(0, BANK_FOOT - 8, w, h - BANK_FOOT + 8);
  layDown(sheet, random, relief, lit, PLASTIC_PASSES, 1631, undefined, false);
  algae(sheet, random, { w, h }, (x, y) => filmAt(x - side, y) * 0.9, 1643, 1.3, 0.7, POND_FILM);
  // The trench at the crest, where the sheet is buried.
  const crest = sheet.createLinearGradient(0, 0, 0, 30);
  crest.addColorStop(0, rgba(FOLD, 0.85));
  crest.addColorStop(0.3, rgba(FOLD, 0.5));
  crest.addColorStop(1, rgba(FOLD, 0));
  sheet.fillStyle = crest;
  sheet.fillRect(0, 0, w, 30);
});

const SLUDGE: Rgb = [20, 20, 14];
const SLUDGE_WET: Rgb = [60, 62, 44];

/** The sludge: soft black lumps that thin out into grains. Laid several times over itself by the pond. */
const sludge: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(1651);
    const relief = makeRelief(size, size);
    const out = { r: 0, g: 0, b: 0 };
    const kept = new Float32Array(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        const uneven = layered(x / 90, y / 90, 1653, 4);
        const lumps = layered(x / 26, y / 26, 1655, 3);
        const far =
          Math.hypot(x / size - 0.5, y / size - 0.5) * 2 +
          layered(x / 150, y / 150, 1657, 4) * 0.46;
        relief.z[i] = 16 + uneven * 12 + lumps * 5;
        out.r = SLUDGE[0] / 255;
        out.g = SLUDGE[1] / 255;
        out.b = SLUDGE[2] / 255;
        blend(out, SLUDGE_WET, ease(0.05, 0.6, lumps + uneven * 0.5) * 0.55);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        const turn = uneven * 3 + lumps;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
        const rim = 1 - ease(0.86, 0.98, Math.hypot(x / size - 0.5, y / size - 0.5) * 2);
        kept[i] = (1 - ease(0.42, 0.95, far + lumps * 0.12)) * 0.95 * rim;
      }
    }
    const lit = lightUp(relief, GREEN_LIGHT);
    layDown(
      ctx,
      random,
      relief,
      lit,
      SMALL_PASSES,
      1651,
      (x, y) => kept[y * size + x] as number,
      false,
    );
    for (let index = 0; index < 420; index++) {
      const angle = random() * TAU;
      const reach = size * (0.2 + random() * 0.27);
      const r = 0.7 + random() * random() * 2.6;
      ctx.fillStyle = rgba(random() < 0.8 ? SLUDGE : SLUDGE_WET, 0.3 + random() * 0.45);
      ctx.beginPath();
      ctx.ellipse(
        size / 2 + Math.cos(angle) * reach,
        size / 2 + Math.sin(angle) * reach,
        r,
        r * (0.6 + random() * 0.4),
        angle,
        0,
        TAU,
      );
      ctx.fill();
    }
  },
};

const BUBBLE: Rgb = [206, 220, 200];

/** A float's black plastic, seen from below, film on it. */
const floatSkin: Skin = (along, round, radius, _height, out) => {
  const worn = layered(along / 40, round * 2, 1661, 3);
  out.r = 26 / 255;
  out.g = 34 / 255;
  out.b = 24 / 255;
  blend(out, FILM, ease(0, 0.5, worn) * 0.5);
  blend(out, [84, 98, 74], ease(0.5, 1, 1 - Math.abs(round)) * 0.3);
  // Ribs moulded round it.
  const rib = foldOf(((along / 34) % 1) - 0.5, 0.12);
  return radius * (worn * 0.05 + rib * 0.06);
};

/**
 * A paddle wheel from below: two floats, the paddles where they dip between
 * them, and the white water they leave, driven to the right.
 */
const wheel: Painter = {
  width: 640,
  height: 360,
  paint(ctx, width, height) {
    const random = seededRandom(1663);
    const churn = width * 0.42;
    ctx.save();
    ctx.filter = 'blur(6px)';
    for (let index = 0; index < 34; index++) {
      const spread = random() * random();
      const x = churn - 34 + spread * width * 0.5;
      const y = 84 + random() * (height - 168);
      glow(ctx, x, y, 26 + random() * 46, BUBBLE, 0.2 * (1 - spread * 0.8), 0.2);
    }
    ctx.restore();
    // The water it throws back, in streams that curl as they slow.
    ctx.lineCap = 'round';
    for (let index = 0; index < 420; index++) {
      const spread = random() * random();
      const x = churn - 46 + spread * width * 0.46;
      const y = 78 + random() * (height - 156);
      const long = 16 + random() * 58;
      const bend = noise(x / 60, y / 40, 1665) * 34;
      const pale = random();
      ctx.strokeStyle = rgba(
        mix(POND_GREEN, BUBBLE, 0.35 + pale * 0.6),
        (0.06 + random() * 0.16) * (1 - spread * 0.75),
      );
      ctx.lineWidth = 0.8 + random() * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + long * 0.5, y + bend * 0.2, x + long, y + bend);
      ctx.stroke();
    }

    // The floats and the paddles, darker than the light above them.
    const [canvas, sheet] = sheetOf(width, height);
    const relief = makeRelief(width, height);
    for (const [shift, y] of [
      [0, 46],
      [40, height - 46],
    ] as const) {
      const points: TubePoint[] = [0.13, 0.17, 0.24, 0.5, 0.76, 0.83, 0.87].map((share, at) => ({
        x: width * share,
        y: y + (at % 2) * 0.6,
        z: 20,
        r: [9, 17, 22, 23, 22, 17, 9][at] as number,
      }));
      addTube(relief, lineOf(points, 60), (along, ...rest) => floatSkin(along + shift, ...rest));
    }
    layDown(
      sheet,
      random,
      relief,
      lightUp(relief, GREEN_LIGHT),
      SMALL_PASSES,
      1663,
      undefined,
      false,
    );
    // Under the surface and through green water, so their edges are soft.
    ctx.save();
    ctx.filter = 'blur(2.4px)';
    ctx.globalAlpha = 0.62;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();
    for (const [x, alpha, lean] of [
      [churn - 34, 0.5, -3],
      [churn + 10, 0.62, 1],
      [churn + 46, 0.36, 4],
    ] as const) {
      // Each paddle is a blade with holes in it, so its edge is broken by foam.
      for (let y = 74; y < height - 74; y += 3) {
        const near = noise(y / 16, x, 1667);
        if (near > 0.3) continue;
        ctx.strokeStyle = rgba([18, 26, 18], alpha * (0.75 + near * 0.6));
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(x - 6 + lean * (y / height) + near * 2, y);
        ctx.lineTo(x + 6 + lean * (y / height) + near * 3, y + 1);
        ctx.stroke();
      }
    }
    // Bubbles, thick in the churn, and round: a lit edge, clear inside.
    for (let index = 0; index < 520; index++) {
      const spread = random() ** 2;
      const x = churn - 52 + spread * width * 0.54 + random() * 34;
      const y = 74 + random() * (height - 148);
      const r = 0.7 + random() * random() * 4.6;
      const alpha = (0.28 + random() * 0.45) * (1 - spread * 0.45);
      if (r < 1.7) {
        ctx.fillStyle = rgba(BUBBLE, alpha);
        ctx.beginPath();
        ctx.arc(x, y, r, 0, TAU);
        ctx.fill();
        continue;
      }
      ctx.fillStyle = rgba(BUBBLE, alpha * 0.25);
      ctx.strokeStyle = rgba(BUBBLE, alpha * 0.9);
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = rgba([238, 244, 232], alpha);
      ctx.beginPath();
      ctx.arc(x - r * 0.35, y - r * 0.4, r * 0.24, 0, TAU);
      ctx.fill();
    }
  },
};

const CONCRETE: Rgb = [112, 118, 102];
const CONCRETE_PALE: Rgb = [146, 152, 130];
const CONCRETE_DARK: Rgb = [58, 64, 50];
const CLAY: Rgb = [92, 86, 60];
const CLAY_PALE: Rgb = [124, 116, 84];
const CLAY_DARK: Rgb = [54, 52, 36];
const CHANNEL_WATER = hex('#5F7768');
const FOAM: Rgb = [206, 219, 208];

const CONCRETE_PASSES: readonly Pass[] = [
  { size: 13, length: 2.6, gap: 0.55, alpha: 0.45, stray: 0.06 },
  { size: 6, length: 2.6, gap: 0.65, alpha: 0.42, stray: 0.06 },
  { size: 2.8, length: 2, gap: 0.9, alpha: 0.5, stray: 0.07, where: 12 },
  { size: 1.4, length: 1.6, gap: 1.2, alpha: 0.55, stray: 0.07, where: 18 },
];

/** The gate's frame: two cheeks of cast concrete, and between them a floor of clay the water has worn. */
const gate: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width, height) {
    const random = seededRandom(1671);
    const { cheek } = GATE;
    const inner = { from: cheek, to: width - cheek };
    const floor = makeRelief(width, height);
    const cheeks = makeRelief(width, height);
    const out = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        const broad = layered(x / 80, y / 80, 1673, 3);
        const lumps = layered(x / 18, y / 18, 1675, 3);
        if (x >= inner.from - 30 && x < inner.to + 30) {
          // Ripples lie across the way the water runs.
          const bow = noise(x / 90, y / 70, 1677) * 0.8 + noise(x / 34, y / 40, 1679) * 0.24;
          const part = (((y / 34 + bow) % 1) + 1) % 1;
          const crest = (part < 0.7 ? ease(0, 0.7, part) : 1 - ease(0.7, 1, part)) * 0.9;
          const strong = 0.3 + 0.7 * ease(-0.3, 0.35, broad);
          floor.z[i] = 14 + broad * 7 + lumps * 2.4 + crest * strong * 5;
          out.r = CLAY[0] / 255;
          out.g = CLAY[1] / 255;
          out.b = CLAY[2] / 255;
          blend(out, CLAY_PALE, crest * strong * 0.4 + ease(0.05, 0.6, broad) * 0.3);
          blend(out, CLAY_DARK, ease(0, 0.55, -lumps - broad * 0.5) * 0.45);
          setColour(floor, i, out);
          floor.cover[i] = 1;
          const turn = bow * 0.3;
          floor.fx[i] = Math.cos(turn);
          floor.fy[i] = Math.sin(turn);
        }
        if (x >= inner.from && x < inner.to) continue;
        const left = x < inner.from;
        const from = left ? x : x - inner.to;
        const toWater = left ? cheek - from : from;
        const holes = ease(0.5, 0.66, noise(x / 8, y / 8, 1681)) * 0.7;
        out.r = CONCRETE[0] / 255;
        out.g = CONCRETE[1] / 255;
        out.b = CONCRETE[2] / 255;
        blend(out, CONCRETE_PALE, ease(-0.1, 0.5, broad + lumps * 0.3) * 0.5);
        blend(out, CONCRETE_DARK, ease(0.05, 0.55, -broad - lumps * 0.4) * 0.5 + holes * 0.5);
        const board = Math.abs(((y / 74) % 1) - 0.5);
        const seam = 1 - ease(0, 0.03, 0.5 - board);
        const chip = noise(x / 11, y / 11, 1683) * 5 + noise(x / 26, y / 26, 1685) * 6;
        let z = 64 + broad * 2 + lumps * 1.6 - holes * 3 - seam * 1.8;
        z -= (1 - ease(0, 7, Math.min(from, cheek - from) + chip - 2)) * 9;
        blend(out, CONCRETE_DARK, seam * 0.3);
        // The slots on the water's side: one for the screen, one for the boards.
        for (const slot of [GATE.screen, GATE.boards]) {
          const cut =
            (1 - ease(14, 16, toWater)) *
            ease(slot.y - 6, slot.y - 2, y) *
            (1 - ease(slot.y + slot.h + 2, slot.y + slot.h + 6, y));
          z -= cut * 30;
          blend(out, FOLD, cut * 0.8);
        }
        // Green where the water stands, most of all toward the pond.
        const wet = 1 - ease(height * 0.1, height * 0.9, y + broad * 120);
        const run = ease(0.05, 0.5, noise(x / 40, y / 24, 1687));
        blend(out, FILM, clamp(wet * (0.5 + run * 0.5) + run * 0.15) * 0.72);
        cheeks.z[i] = Math.max(1, z);
        setColour(cheeks, i, out);
        cheeks.cover[i] = 1;
        cheeks.fx[i] = 0.15 + noise(x / 60, y / 60, 1689) * 0.4;
        cheeks.fy[i] = 1;
      }
    }
    layDown(
      ctx,
      random,
      floor,
      lightUp(floor, { ...GREEN_LIGHT, reach: 24 }),
      BED_PASSES,
      1671,
      undefined,
      false,
    );
    // The water in the passage: the pond's green at the mouth, the channel's further out.
    const water = ctx.createLinearGradient(0, 0, 0, height);
    water.addColorStop(0, rgba(POND_GREEN, 0.66));
    water.addColorStop(0.45, rgba(mix(POND_GREEN, CHANNEL_WATER, 0.5), 0.48));
    water.addColorStop(1, rgba(CHANNEL_WATER, 0.32));
    ctx.fillStyle = water;
    ctx.fillRect(inner.from - 30, 0, inner.to - inner.from + 60, height);
    // It runs out: long thin streaks, all one way.
    ctx.lineCap = 'round';
    for (let index = 0; index < 150; index++) {
      const x = inner.from + 8 + random() * (inner.to - inner.from - 16);
      const y = random() * height;
      const long = 30 + random() * 90;
      ctx.strokeStyle = rgba(random() < 0.5 ? FOAM : [40, 54, 34], 0.03 + random() * 0.06);
      ctx.lineWidth = 1 + random() * 4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(
        x + (random() - 0.5) * 14,
        y + long * 0.5,
        x + (random() - 0.5) * 16,
        y + long,
      );
      ctx.stroke();
    }
    const lit = lightUp(cheeks, { ...GREEN_LIGHT, reach: 70 });
    const [shade, shadeCtx] = sheetOf(width, height);
    shadeOnBed(shadeCtx, cheeks, lit, 0.62, 1691, () => 1);
    ctx.drawImage(shade, 0, 0);
    layDown(ctx, random, cheeks, lit, CONCRETE_PASSES, 1693, undefined, false);
    algae(
      ctx,
      random,
      { w: width, h: height },
      (x, y) => {
        if (x >= inner.from - 2 && x < inner.to + 2) return 0;
        const patchy = layered(x / 40, y / 40, 1695, 3);
        return clamp(patchy * 1.5 + (1 - ease(0, height * 0.8, y)) * 0.7 - 0.3);
      },
      1697,
      1.1,
      0.8,
      POND_FILM,
    );
    // The liner is folded over the sill at the mouth.
    const sill = makeRelief(width, 34);
    addTube(
      sill,
      gnarl(
        lineOf(
          [0, 0.25, 0.5, 0.75, 1].map((share) => ({
            x: inner.from - 6 + (inner.to - inner.from + 12) * share,
            y: 7,
            z: 0,
            r: 9,
          })),
          40,
        ),
        1699,
        1.6,
      ),
      (along, round, radius, _height, tone) => {
        const pucker = noise(along / 13, round, 1701);
        tone.r = PLASTIC[0] / 255;
        tone.g = PLASTIC[1] / 255;
        tone.b = PLASTIC[2] / 255;
        blend(tone, SHEEN, ease(0.1, 0.6, pucker) * 0.5);
        blend(tone, FOLD, ease(0.1, 0.6, -pucker) * 0.6);
        return radius * pucker * 0.2;
      },
    );
    const sillLit = lightUp(sill, { ...GREEN_LIGHT, reach: 12 });
    layDown(ctx, random, sill, sillLit, SMALL_PASSES, 1703, undefined, false);
  },
};

/** The wire's frame: pipe, dull, green with film. */
const frame: Skin = (along, round, radius, _height, out) => {
  const worn = layered(along / 24, round * 2, 1711, 3);
  out.r = 78 / 255;
  out.g = 88 / 255;
  out.b = 74 / 255;
  blend(out, [92, 70, 46], ease(0.15, 0.5, worn) * 0.55);
  blend(out, FILM, ease(0, 0.5, -worn) * 0.55);
  return radius * worn * 0.12;
};

/** The screen across the mouth, over whatever comes up to it: wires, and what has caught on them. */
const screen: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width, height) {
    const random = seededRandom(1713);
    const { cheek, screen: at } = GATE;
    const from = cheek - 6;
    const to = width - cheek + 6;
    ctx.fillStyle = rgba(CONCRETE_DARK, 0.26);
    ctx.fillRect(from, at.y, to - from, at.h);
    for (const [down, tone, alpha] of [
      [1.4, FOLD, 0.45],
      [0, [152, 162, 140] as Rgb, 0.55],
    ] as const) {
      ctx.strokeStyle = rgba(tone, alpha);
      ctx.lineWidth = 1.2;
      for (let x = from + 5; x < to - 3; x += 6.4) {
        const lean = noise(x / 9, 1, 1715) * 1.2;
        ctx.beginPath();
        ctx.moveTo(x + down, at.y);
        ctx.lineTo(x + lean + down, at.y + at.h);
        ctx.stroke();
      }
      for (let y = at.y + 5; y < at.y + at.h - 2; y += 6) {
        ctx.beginPath();
        ctx.moveTo(from, y + down);
        ctx.quadraticCurveTo((from + to) / 2, y + noise(y, 2, 1717) * 3 + down, to, y + down);
        ctx.stroke();
      }
    }
    const relief = makeRelief(width, height);
    const bars: readonly (readonly [number, number, number, number])[] = [
      [from, at.y, to, at.y],
      [from, at.y + at.h, to, at.y + at.h],
      [from, at.y, from, at.y + at.h],
      [to, at.y, to, at.y + at.h],
      [(from + to) / 2, at.y, (from + to) / 2, at.y + at.h],
    ];
    for (const [x0, y0, x1, y1] of bars) {
      const points = [0, 0.5, 1].map((share) => ({
        x: x0 + (x1 - x0) * share,
        y: y0 + (y1 - y0) * share,
        z: 8,
        r: 3.8,
      }));
      addTube(relief, points, frame);
    }
    const lit = lightUp(relief, { ...GREEN_LIGHT, reach: 10 });
    layDown(ctx, random, relief, lit, SMALL_PASSES, 1713, undefined, false);
    algae(
      ctx,
      random,
      { w: width, h: at.y + at.h + 22 },
      (x, y) => {
        if (x < from || x > to || y < at.y - 3) return 0;
        const low = 1 - ease(at.y + at.h + 2, at.y + at.h + 16, y);
        return clamp(layered(x / 26, y / 20, 1719, 3) * 2 + 0.05) * low;
      },
      1721,
      0.9,
      0.95,
      POND_FILM,
    );
  },
};

/** The boards further out, and the water that spills over the top one. */
const boards: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width, height) {
    const random = seededRandom(1731);
    const { cheek, boards: at } = GATE;
    const from = cheek - 6;
    const to = width - cheek + 6;
    const relief = makeRelief(width, height);
    const out = { r: 0, g: 0, b: 0 };
    const wood = greyWood(1733);
    for (let y = at.y - 2; y < at.y + at.h + 2; y++) {
      for (let x = from; x < to; x++) {
        const off = (y - at.y) / at.h;
        const worn = noise(x / 40, y / 8, 1735) * 2.4;
        if (y < at.y + worn * 0.6 || y > at.y + at.h + worn * 0.6) continue;
        const i = y * width + x;
        const bow = off + noise(x / 170, 1, 1737) * 0.16;
        const lift = wood(x, bow * 2 - 1, 18, 20, out);
        // Two boards, one on the other: the upper is seen as a narrower step.
        const gap = foldOf(off - 0.6, 0.05);
        relief.z[i] = 24 + lift * 1.3 + (off < 0.6 ? 5 : 0) - gap * 6;
        blend(out, [74, 62, 42], 0.55);
        blend(out, FILM, ease(-0.1, 0.5, noise(x / 50, y / 14, 1739)) * 0.5);
        blend(out, FOLD, gap * 0.8);
        setColour(relief, i, out);
        relief.cover[i] = 1;
      }
    }
    const lit = lightUp(relief, { ...GREEN_LIGHT, reach: 20 });
    layDown(ctx, random, relief, lit, SMALL_PASSES, 1731, undefined, false);
    const lip = at.y + at.h;
    ctx.lineCap = 'round';
    // A thin sheet of water over the top board, then white where it falls.
    for (let index = 0; index < 220; index++) {
      const x = from + 8 + random() * (to - from - 16);
      const y = at.y + random() * at.h;
      ctx.strokeStyle = rgba(FOAM, 0.05 + random() * 0.12);
      ctx.lineWidth = 0.8 + random() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (random() - 0.5) * 5, y + 8 + random() * 20);
      ctx.stroke();
    }
    for (let index = 0; index < 60; index++) {
      glow(
        ctx,
        from + 12 + random() * (to - from - 24),
        lip + random() * random() * 52,
        7 + random() * 18,
        FOAM,
        0.08 + random() * 0.12,
      );
    }
    for (let index = 0; index < 300; index++) {
      const x = from + 10 + random() * (to - from - 20);
      const reach = 10 + random() * random() * 62;
      ctx.strokeStyle = rgba(mix(CHANNEL_WATER, FOAM, 0.4 + random() * 0.6), 0.1 + random() * 0.22);
      ctx.lineWidth = 0.7 + random() * 1.8;
      const y = lip - 2 + random() * 22;
      const sway = (random() - 0.5) * 18;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + sway * 0.2, y + reach * 0.6, x + sway, y + reach);
      ctx.stroke();
    }
    for (let index = 0; index < 160; index++) {
      const r = 0.8 + random() * random() * 3;
      ctx.fillStyle = rgba(FOAM, 0.2 + random() * 0.4);
      ctx.beginPath();
      ctx.arc(
        from + 12 + random() * (to - from - 24),
        lip + 2 + random() * random() * 70,
        r,
        0,
        TAU,
      );
      ctx.fill();
    }
  },
};

const SAND: Rgb = [116, 108, 74];
const SAND_PALE: Rgb = [156, 146, 106];
const SAND_DARK: Rgb = [74, 68, 46];

/** The sand's colour at a point, from how it lies there. */
function sandTone(
  out: { r: number; g: number; b: number },
  crest: number,
  soft: number,
  lumps: number,
): void {
  out.r = SAND[0] / 255;
  out.g = SAND[1] / 255;
  out.b = SAND[2] / 255;
  blend(out, SAND_PALE, crest * 0.4 + ease(0, 0.6, soft) * 0.3);
  blend(out, SAND_DARK, ease(0, 0.55, -soft - lumps * 0.4) * 0.4);
}

/** Sand laid over the liner ("Another pond", D51): low ripples from the wheels' slow water. */
const sand: Painter = bed(
  1741,
  1024,
  (relief: Relief) => {
    const { w, h } = relief;
    const out = { r: 0, g: 0, b: 0 };
    const per = (cell: number): number => w / cell;
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        const soft = layered(x / 256, y / 256, 1743, 3, per(256));
        const lumps = layered(x / 32, y / 32, 1745, 3, per(32));
        const sway =
          noise(x / 256, y / 256, 1747, per(256)) * 1.1 +
          noise(x / 128, y / 128, 1749, per(128)) * 0.6 +
          noise(x / 64, y / 32, 1751, per(64), per(32)) * 0.2;
        const across = (y / h) * 34 + sway;
        const part = across - Math.floor(across);
        const crest = part < 0.3 ? ease(0, 0.3, part) : 1 - ease(0.3, 1.05, part);
        const strong =
          0.25 + 0.75 * ease(-0.35, 0.3, layered(x / 256, y / 128, 1753, 2, per(256), per(128)));
        const grains = noise(x / 4, y / 4, 1759, per(4)) + noise(x / 8, y / 8, 1761, per(8));
        relief.z[i] = 20 + soft * 4 + lumps * 1.8 + crest * strong * 2.3 + grains * 0.6;
        sandTone(out, crest * strong, soft, lumps);
        blend(out, FILM, ease(0.18, 0.55, layered(x / 128, y / 128, 1755, 3, per(128))) * 0.4);
        setColour(relief, i, out);
        const turn = sway * 0.14 + noise(x / 128, y / 128, 1757, per(128)) * 0.3;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
  },
  { ...GREEN_LIGHT, reach: 24, relief: 0.75, wrap: true },
  BED_PASSES,
  (ctx, random) => {
    crumbs(ctx, random, 1024, 3600, [SAND_PALE, SAND, [176, 168, 124]], [0.6, 1.5]);
    crumbs(ctx, random, 1024, 2600, [SAND_DARK, [66, 62, 42]], [0.6, 1.5]);
    crumbs(ctx, random, 1024, 160, [[150, 140, 104], [96, 84, 58], SAND_DARK], [1.6, 3.6]);
  },
);

/** The low mound over one dug in. Its head points right, its rim goes into the sand round it. */
const dug: Painter = {
  width: 256,
  height: 146,
  paint(ctx, width, height) {
    const random = seededRandom(1761);
    const relief = makeRelief(width, height);
    const out = { r: 0, g: 0, b: 0 };
    const kept = new Float32Array(width * height);
    const half = height / 2;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        // How far from a line down the body's middle, narrower toward the tail.
        const along = clamp((x - half * 0.95) / (width - half * 1.9));
        const near = Math.hypot(
          x - (half * 0.95 + along * (width - half * 1.9)),
          (y - half) * (1.12 - along * 0.12),
        );
        const uneven = layered(x / 26, y / 26, 1763, 3);
        const far = near / half + uneven * 0.22;
        const lumps = layered(x / 9, y / 9, 1765, 2);
        relief.z[i] = 15 * (1 - ease(0.05, 0.9, far)) + lumps * 1.7 + uneven * 2;
        // Turned over a while ago: a little darker than what lies round it.
        sandTone(out, ease(0.1, 0.6, lumps) * 0.5, uneven * 0.6 - 0.05, lumps);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        const turn = uneven * 1.4 + lumps * 0.8;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
        const rim = Math.min(x, y, width - 1 - x, height - 1 - y);
        kept[i] = (1 - ease(0.5, 0.86, far)) * ease(1, 10, rim);
      }
    }
    const lit = lightUp(relief, { ...GREEN_LIGHT, reach: 20, relief: 0.8 });
    layDown(
      ctx,
      random,
      relief,
      lit,
      SMALL_PASSES,
      1761,
      (x, y) => kept[y * width + x] as number,
      false,
    );
    ctx.globalCompositeOperation = 'source-atop';
    for (let index = 0; index < 220; index++) {
      const r = 0.6 + random() * 1.1;
      ctx.fillStyle = rgba(random() < 0.55 ? SAND_PALE : SAND_DARK, 0.3 + random() * 0.4);
      ctx.fillRect(random() * width, random() * height, r, r);
    }
    ctx.globalCompositeOperation = 'source-over';
  },
};

const CLOTH: Rgb = [146, 154, 136];
const CLOTH_PALE: Rgb = [176, 182, 166];
const CLOTH_DARK: Rgb = [86, 97, 76];

/** The pole the sheet hangs from: white pipe, stained. */
const pole: Skin = (along, round, radius, _height, out) => {
  const worn = layered(along / 50, round * 2, 1771, 3);
  out.r = 172 / 255;
  out.g = 182 / 255;
  out.b = 168 / 255;
  blend(out, FILM, ease(0.02, 0.5, worn) * 0.6);
  blend(out, CLOTH_DARK, ease(0.1, 0.6, -worn) * 0.3);
  return radius * worn * 0.05;
};

/** A sheet of cloth hung in the water from a floating pole, pushed aside so that its folds show. */
const cover: Painter = {
  width: 640,
  height: 360,
  paint(ctx, width, height) {
    const random = seededRandom(1773);
    const left = width * 0.06;
    const right = width * 0.94;
    const top = height * 0.17;
    const hem = sampleCurve(
      Array.from({ length: 8 }, (_, index) => ({
        x: left + ((right - left) * index) / 7,
        y: height * (0.79 + index * 0.012 + (random() - 0.5) * 0.08),
      })),
      width,
    );
    const hemAt = (x: number): number =>
      hem[Math.round(clamp((x - left) / (right - left)) * (hem.length - 1))]?.y ?? height;
    const relief = makeRelief(width, height);
    const out = { r: 0, g: 0, b: 0 };
    const ties = 7;
    const tieAt = (index: number): number => left + 20 + ((right - left - 40) * index) / (ties - 1);
    for (let y = Math.floor(top); y < height - 8; y++) {
      for (let x = 0; x < width; x++) {
        const down = (y - top) / (hemAt(x) - top);
        if (down > 1) continue;
        // The sides swing a little with the water.
        const swing = Math.sin(down * 2.2) * 9;
        const wave = noise(y / 46, 4.2, 1775) * 5;
        if (x < left + swing + wave || x > right - 4 + swing * 0.6 + wave) continue;
        const i = y * width + x;
        // Folds hang from the ties, and wander and widen on the way down.
        const drift = down * 24 + noise(x / 130, y / 120, 1777) * 26 * down;
        const place = ((x - drift - left - 20) / (right - left - 40)) * (ties - 1);
        const between = Math.abs((((place % 1) + 1) % 1) - 0.5) * 2;
        const tight = Math.pow(between, 2.4);
        const loose = noise((x - drift) / 34, y / 260, 1779);
        const small = noise((x - drift) / 13, y / 150, 1781);
        const fold = tight * (1 - down * 0.55) + loose * (0.35 + down * 0.6) + small * 0.22;
        const edge = ease(0, 5, Math.min(hemAt(x) - y, 5));
        relief.z[i] = 34 + fold * 11 + Math.sin(down * Math.PI) * 8 + (1 - edge) * -5;
        out.r = CLOTH[0] / 255;
        out.g = CLOTH[1] / 255;
        out.b = CLOTH[2] / 255;
        const stain = layered(x / 70, y / 60, 1783, 3);
        blend(out, CLOTH_PALE, ease(0, 0.8, fold) * 0.45 * (1 - down * 0.4));
        blend(out, CLOTH_DARK, ease(0.05, 0.9, -fold) * 0.45 + down * 0.16);
        blend(out, FILM, ease(0.05, 0.5, stain + down * 0.3 - 0.12) * 0.55);
        setColour(relief, i, out);
        relief.cover[i] = 1;
        const turn = Math.PI / 2 - 0.14 - (loose + small) * 0.12;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    const lit = lightUp(relief, { ...GREEN_LIGHT, reach: 26, relief: 1.05 });
    const [canvas, sheet] = sheetOf(width, height);
    layDown(sheet, random, relief, lit, SMALL_PASSES, 1773, undefined, false);
    // The weave, thread by thread, faint.
    sheet.globalCompositeOperation = 'source-atop';
    for (let x = left; x < right + 10; x += 3.2) {
      sheet.strokeStyle = rgba(CLOTH_DARK, 0.06 + random() * 0.09);
      sheet.lineWidth = 0.9;
      sheet.beginPath();
      sheet.moveTo(x, top);
      sheet.quadraticCurveTo(x + 6, height * 0.5, x + 16, height);
      sheet.stroke();
    }
    for (let y = top; y < height; y += 3.2) {
      sheet.strokeStyle = rgba(random() < 0.5 ? CLOTH_DARK : CLOTH_PALE, 0.05 + random() * 0.08);
      sheet.beginPath();
      sheet.moveTo(left - 8, y);
      sheet.lineTo(right + 12, y + (random() - 0.5) * 2);
      sheet.stroke();
    }
    // The hem, turned over and sewn.
    for (const [up, tone, alpha, wide] of [
      [9, CLOTH_DARK, 0.4, 1.3],
      [4, CLOTH_PALE, 0.35, 3],
    ] as const) {
      sheet.strokeStyle = rgba(tone, alpha);
      sheet.lineWidth = wide;
      sheet.beginPath();
      for (const [at, point] of hem.entries())
        sheet[at === 0 ? 'moveTo' : 'lineTo'](point.x, point.y - up);
      sheet.stroke();
    }
    sheet.globalCompositeOperation = 'source-over';
    algae(
      sheet,
      random,
      { w: width, h: height },
      (x, y) => {
        if (((relief.cover[Math.floor(y) * width + Math.floor(x)] ?? 0) as number) < 1) return 0;
        const down = (y - top) / (hemAt(x) - top);
        return clamp(layered(x / 60, y / 44, 1785, 3) * 1.5 + down * 0.5 - 0.3);
      },
      1787,
      0.9,
      0.6,
      POND_FILM,
    );
    // Its soft shade in the water below it.
    ctx.save();
    ctx.shadowColor = rgba(FOLD, 0.6);
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    ctx.drawImage(canvas, 0, 0);
    ctx.restore();

    const bar = makeRelief(width, height);
    const thick = height * 0.042;
    addTube(
      bar,
      [left - 14, left - 8, width / 2, right + 8, right + 14].map((x, at) => ({
        x,
        y: top - thick * 0.3 + (at === 2 ? 1.5 : 0),
        z: 20,
        r: at === 0 || at === 4 ? thick * 0.7 : thick,
      })),
      pole,
    );
    const cord: Skin = (along, _round, radius, _height, tone) => {
      const twist = Math.sin(along * 1.6);
      tone.r = 78 / 255;
      tone.g = 86 / 255;
      tone.b = 66 / 255;
      blend(tone, CLOTH_PALE, ease(0, 1, twist) * 0.4);
      return radius * twist * 0.2;
    };
    for (let index = 0; index < ties; index++) {
      const x = tieAt(index) + (random() - 0.5) * 6;
      for (const lean of [-3, 3]) {
        addTube(
          bar,
          [
            { x: x + lean, y: top - thick * 1.4, z: 22, r: 2 },
            { x: x + lean * 0.4, y: top - thick * 0.3, z: 20 + thick, r: 2.2 },
            { x: x - lean, y: top + thick * 1.1, z: 24, r: 2 },
          ],
          cord,
        );
      }
    }
    const barLit = lightUp(bar, { ...GREEN_LIGHT, reach: 16 });
    layDown(ctx, random, bar, barLit, SMALL_PASSES, 1789, undefined, false);
  },
};

export const FARM_POND: Readonly<Record<string, Painter>> = {
  'farm.pond.liner': liner,
  'farm.pond.bank': bank,
  'farm.pond.sludge': sludge,
  'farm.pond.wheel': wheel,
  'farm.pond.gate': gate,
  'farm.pond.boards': boards,
  'farm.pond.screen': screen,
  'farm.pond.sand': sand,
  'farm.pond.dug': dug,
  'farm.pond.sheet': cover,
};
