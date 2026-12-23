import {
  mix,
  rgba,
  sampleCurve,
  tracePath,
  type Painter,
  type Point,
  type Rgb,
} from '../../art/paint';
import { gleams } from './farmRooms';
import { addShape, corners, figure, limb, seam, setTo, spindle, type Colour } from './figures';
import { blend, lineOf, TAU } from './kit';
import { addTube, cells, clamp, ease, layered, noise } from './relief';

/**
 * Litter left by people on the wild coast (D43), painted (doc 14, "Painted
 * files"). Sizes and shapes are those of `src/art/painters/waste.ts`. Each
 * piece is worn, faded and silted, never new, and carries no print, word or
 * mark. It does not move, so its light comes from the upper left, as on the
 * bed, and it throws a thin shade.
 */
const SILT: Rgb = [136, 124, 98];
const SILT_DARK: Rgb = [84, 75, 58];
const FILM: Rgb = [88, 102, 56];
const FILM_BROWN: Rgb = [112, 95, 60];

/** Silt settles on what faces up, and a film grows on anything left in the water. */
function weather(x: number, y: number, seed: number, amount: number, out: Colour): number {
  const broad = layered(x / 70, y / 70, seed, 3);
  const fine = layered(x / 11, y / 11, seed + 7, 2);
  const silt = ease(0, 0.5, broad + fine * 0.35) * amount;
  const film = ease(0.05, 0.5, -broad + fine * 0.4) * amount;
  blend(out, SILT, silt * 0.62);
  blend(out, noise(x / 60, y / 60, seed + 13) > 0 ? FILM : FILM_BROWN, film * 0.55);
  blend(out, SILT_DARK, ease(0.25, 0.6, fine) * amount * 0.35);
  return silt * 1.6 + film * 0.8;
}

// ------------------------------------------------------------------ the bottle

const BOTTLE = { mid: 110, r: 86, left: 52, shoulder: 448, neck: 540, mouth: 596, neckR: 30 };

const bottleHalf = (x: number): number => {
  const { r, left, shoulder, neck, neckR } = BOTTLE;
  if (x < left + 30) return r * Math.sqrt(1 - ((left + 30 - x) / 30) ** 2 * 0.55);
  if (x < shoulder) return r;
  if (x > neck) return neckR;
  return (
    neckR + (r - neckR) * (0.5 + 0.5 * Math.cos(((x - shoulder) / (neck - shoulder)) * Math.PI))
  );
};

const bottle: Painter = figure({
  width: 640,
  height: 220,
  seed: 1301,
  steep: 0.48,
  brush: 0.9,
  stroke: 0.8,
  crisp: 0.65,
  rim: 0.26,
  shade: 0.4,
  // Clouded, but the bed still shows through the side that lies away from the silt.
  keep: (x, y) => {
    const v = Math.abs(y - BOTTLE.mid) / bottleHalf(x);
    const low = ease(0.1, 0.6, (y - BOTTLE.mid) / BOTTLE.r);
    return clamp(
      0.4 + ease(0.7, 1, v) * 0.45 + low * 0.42 + layered(x / 46, y / 46, 1303, 2) * 0.24,
      0,
      0.95,
    );
  },
  build(relief) {
    const { mid, left, mouth } = BOTTLE;
    const profile: [number, number][] = [];
    for (let x = left; x <= mouth; x += 4) profile.push([x, bottleHalf(x)]);
    spindle(relief, profile, mid, 46, (_u, v, x, y, out) => {
      const body = ease(80, 100, x) * (1 - ease(410, 440, x));
      // Narrow rings pressed into it, so that thin plastic holds its shape.
      const phase = (x - 96 + v * v * 8) / 40;
      const near = Math.abs(phase - Math.round(phase)) * 40;
      const ring = (1 - ease(1.5, 5.5, near)) * body;
      const beside = (1 - ease(4, 9, near)) * body - ring;
      // Where it was trodden the side has buckled into a few flat faces.
      const wx = x + noise(x / 40, y / 40, 1304) * 18;
      const [edge, face] = cells(wx / 58, y / 44, 1305);
      const buckled = 1 - ease(0.55, 1.05, Math.hypot((x - 175) / 105, (y - mid - 40) / 62));
      const crease = (1 - ease(0, 0.07, edge)) * buckled;
      setTo(out, [128, 160, 162]);
      const lamp =
        (1 - ease(0.04, 0.2, Math.abs(v + 0.5))) * ease(70, 110, x) * (1 - ease(380, 450, x));
      blend(
        out,
        [206, 224, 222],
        ring * 0.5 + lamp * ease(-0.4, 0.3, noise(x / 50, y / 9, 1306)) * 0.6,
      );
      blend(out, [78, 102, 104], beside * 0.35 + ease(0.75, 1, Math.abs(v)) * 0.2);
      blend(out, face < 0.5 ? [104, 122, 118] : [184, 200, 194], buckled * 0.4);
      blend(out, [226, 234, 228], crease * 0.6);
      // Silt has run in and lies along the lower side.
      const level = v - 0.42 - noise(x / 80, 0.5, 1307) * 0.2;
      blend(out, SILT, ease(-0.03, 0.12, level) * 0.75);
      blend(out, SILT_DARK, ease(0.25, 0.6, level) * 0.2);
      const thread = x > 552 ? Math.sin(((x - 552) / 12) * TAU + v) : 0;
      blend(out, [84, 100, 96], ease(0.2, 1, -thread) * 0.5);
      const grown = weather(x, y, 1309, 0.42, out);
      return ring * 2 - beside * 1.2 + buckled * (face * 7 - 9) + thread * 2.2 + grown * 0.6;
    });
  },
  shine: (relief, lit) => gleams(relief, lit, 0.7, [230, 240, 236]),
  after(ctx, random) {
    // Fine scratches, most of them along it.
    ctx.lineCap = 'round';
    for (let index = 0; index < 90; index++) {
      const x = 60 + random() * 470;
      const y = 28 + random() * 160;
      const long = 5 + random() * 26;
      ctx.strokeStyle = rgba(
        random() < 0.6 ? [226, 232, 224] : [86, 94, 88],
        0.12 + random() * 0.2,
      );
      ctx.lineWidth = 0.7 + random() * 0.9;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + long, y + (random() - 0.5) * 8);
      ctx.stroke();
    }
  },
  over(ctx) {
    const { mid, mouth, neckR } = BOTTLE;
    // The mouth: a thick lip, and the dark inside.
    ctx.beginPath();
    ctx.ellipse(mouth, mid, 9, neckR + 2, 0, 0, TAU);
    ctx.fillStyle = rgba([150, 160, 150], 0.95);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mouth + 1.5, mid, 5.6, neckR - 5, 0, 0, TAU);
    ctx.fillStyle = rgba([42, 46, 40], 0.92);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(mouth + 2, mid + 12, 3.8, 11, 0, 0, TAU);
    ctx.fillStyle = rgba(SILT, 0.6);
    ctx.fill();
    ctx.strokeStyle = rgba([222, 228, 218], 0.6);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(mouth, mid, 8.6, neckR + 1, 0, Math.PI * 0.95, Math.PI * 1.5);
    ctx.stroke();
  },
});

// --------------------------------------------------------------------- the bag

const bagRim = (): Point[] =>
  Array.from({ length: 220 }, (_, index) => {
    const angle = (index / 220) * TAU;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    // Nearly square, its sides drawn in and out where it is crumpled, one corner torn away.
    const square = (Math.abs(cos) ** 3.4 + Math.abs(sin) ** 3.4) ** (-1 / 3.4);
    const drawn =
      0.94 + noise(cos * 2.2, sin * 2.2, 1311) * 0.2 + noise(cos * 9, sin * 9, 1313) * 0.05;
    const torn = 1 - 0.2 * (1 - ease(0.1, 0.42, Math.abs(angle - 0.72)));
    return {
      x: 318 + cos * 212 * square * drawn * torn,
      y: 260 + sin * 176 * square * drawn * torn,
    };
  });

/** Where it is worn through. */
const BAG_HOLES: readonly (readonly [number, number, number])[] = [
  [372, 186, 22],
  [418, 316, 13],
  [232, 338, 17],
  [330, 372, 10],
];

const bagHole = (x: number, y: number): number =>
  Math.max(
    ...BAG_HOLES.map(
      ([hx, hy, r]) =>
        1 -
        ease(0.86, 1.06, Math.hypot(x - hx, (y - hy) * 1.25) / r + noise(x / 7, y / 7, 1315) * 0.4),
    ),
  );

const bag: Painter = figure({
  width: 600,
  height: 520,
  seed: 1317,
  steep: 0.75,
  brush: 0.9,
  stroke: 0.8,
  crisp: 0.65,
  rim: 0.3,
  shade: 0.3,
  // Thin film: the bed shows through it, less where it is doubled over.
  keep: (x, y) => {
    const doubled = ease(0, 0.12, noise(x / 130, y / 100, 1319));
    return (
      clamp(0.5 + doubled * 0.2 + layered(x / 50, y / 50, 1320, 2) * 0.24, 0.3, 0.86) *
      (1 - bagHole(x, y))
    );
  },
  build(relief) {
    const film = (out: Colour): void => setTo(out, [156, 170, 170]);
    // Its two handles, flat loops at one end. One is torn open.
    for (const [dy, until] of [
      [-70, 1],
      [60, 0.7],
    ] as const) {
      const points = Array.from({ length: 26 }, (_, index) => {
        const angle = Math.PI * (0.5 + (index / 25) * until);
        const wide = 10 + noise(index / 5, dy, 1321) * 5;
        return [146 + Math.cos(angle) * 76, 260 + dy + Math.sin(angle) * 42, -6, wide] as const;
      });
      addTube(relief, limb(...points), (along, round, _radius, _height, out) => {
        const pleat = Math.sin(round * 5 + noise(along / 24, 0.3, 1322) * 4);
        film(out);
        blend(out, [116, 124, 118], ease(0, 1, -pleat) * 0.45);
        blend(out, [214, 220, 214], ease(0.6, 1, pleat) * 0.5);
        return pleat * 0.6;
      });
    }
    let turn = 0;
    addShape(
      relief,
      corners(bagRim()),
      { base: 2, high: 3, round: 10 },
      (x, y, deep, out) => {
        // Long creases gather toward the handles and die out across the film.
        const lean = noise(x / 150, y / 150, 1323) * 0.34;
        const away = Math.hypot(x + 60, y - 260);
        const angle = Math.atan2(y - 260, x + 60) + lean * 0.4;
        const a = noise(angle * 13, away / 260 + lean, 1327);
        const b = noise(angle * 31 + lean * 3, away / 150, 1329);
        // A few cross them, where it was once folded.
        const c = noise(x / 210 + lean, y / 420 - lean, 1330);
        const line = (value: number, wide: number): number => 1 - ease(0, wide, Math.abs(value));
        const long = line(a, 0.075) * ease(-0.3, 0.15, noise(x / 90, y / 90, 1331));
        const thin = line(b, 0.09) * ease(-0.05, 0.3, noise(x / 70, y / 70, 1332));
        const across = line(c, 0.02);
        turn = angle;
        film(out);
        blend(out, [106, 118, 116], ease(0, 0.35, -a) * 0.38 + ease(0, 0.35, -b) * 0.14);
        blend(out, [198, 208, 204], ease(0, 0.4, a) * 0.3);
        blend(out, [232, 238, 234], long * 0.55 + thin * 0.35 + across * 0.3);
        // Silt has run into the hollows.
        blend(
          out,
          SILT,
          ease(0.1, 0.35, -a) * ease(0, 0.4, layered(x / 60, y / 60, 1333, 2)) * 0.7,
        );
        blend(out, [214, 221, 216], (1 - ease(0, 0.35, deep)) * 0.3);
        const grown = weather(x, y, 1335, 0.36, out);
        return a * 9 + b * 3 + long * 1.2 + across * 1.4 + grown * 0.4;
      },
      () => turn,
    );
  },
  shine: (relief, lit) => gleams(relief, lit, 0.5, [232, 240, 238]),
});

// -------------------------------------------------------------------- the rope

const ROPE_BLUE: Rgb = [104, 128, 142];

const ropeLine = (): Point[] =>
  sampleCurve(
    [
      { x: 70, y: 150 },
      { x: 210, y: 90 },
      { x: 360, y: 150 },
      { x: 520, y: 190 },
      { x: 650, y: 110 },
    ],
    110,
  );

const rope: Painter = figure({
  width: 720,
  height: 260,
  seed: 1337,
  steep: 1.15,
  brush: 0.7,
  crisp: 0.55,
  rim: 0.24,
  shade: 0.5,
  // Sunk in the bed along its middle: the sand closes over it, unevenly.
  keep: (x, y) => {
    const deep = (1 - ease(46, 96, Math.abs(x - 384))) * 1.15;
    return 1 - clamp(deep - 0.12 + layered(x / 15, y / 15, 1339, 2) * 0.7 * deep);
  },
  build(relief, random) {
    const line = ropeLine();
    // Loose fibres at both ends.
    for (const [end, back] of [
      [0, 3],
      [line.length - 1, line.length - 4],
    ] as const) {
      const tip = line[end] as Point;
      const from = line[back] as Point;
      const angle = Math.atan2(tip.y - from.y, tip.x - from.x);
      for (let index = 0; index < 30; index++) {
        const spread = angle + (random() - 0.5) * 0.9;
        const long = 20 + random() * 38;
        const off = (random() - 0.5) * 15;
        const sx = tip.x - Math.sin(angle) * off - Math.cos(angle) * 5;
        const sy = tip.y + Math.cos(angle) * off - Math.sin(angle) * 5;
        const bend = (random() - 0.5) * 16;
        const tone = mix(ROPE_BLUE, [186, 200, 204], random());
        addTube(
          relief,
          lineOf(
            limb(
              [sx, sy, 5, 2],
              [
                sx + Math.cos(angle) * long * 0.5 + bend * 0.3,
                sy + Math.sin(angle) * long * 0.5 + bend * 0.3,
                4,
                1.7,
              ],
              [sx + Math.cos(spread) * long, sy + Math.sin(spread) * long + bend * 0.4, 1, 1.5],
            ),
            14,
          ),
          (_along, _round, _radius, _height, out) => {
            setTo(out, tone);
            return 0;
          },
        );
      }
    }
    addTube(
      relief,
      line.map((point) => ({ ...point, z: 2, r: 11 })),
      (along, round, radius, _height, out) => {
        // Three strands wound round each other, each of many threads.
        const wound = along / 17 + round * 1.05;
        const strand = wound - Math.floor(wound);
        const bulge = Math.sin(strand * Math.PI);
        const thread = Math.sin((strand * 5 + round * 0.6) * TAU);
        const faded = layered(along / 60, round, 1341, 2);
        setTo(out, ROPE_BLUE);
        blend(out, [184, 199, 204], ease(0.4, 1, bulge) * 0.4 + ease(-0.1, 0.5, faded) * 0.35);
        blend(out, [40, 54, 64], (1 - ease(0.05, 0.42, bulge)) * 0.75);
        blend(out, [58, 74, 86], ease(0.2, 1, -thread) * 0.3);
        weather(along, round * 14, 1343, 0.65, out);
        return radius * ((bulge - 0.6) * 0.42 + thread * 0.04);
      },
    );
  },
});

// ------------------------------------------------------------------ the sandal

const RUBBER: Rgb = [64, 72, 90];
const RUBBER_WORN: Rgb = [140, 146, 150];
const RUBBER_EDGE: Rgb = [156, 154, 142];

const sandalHalf = (x: number): number => {
  const t = (x - 40) / 470;
  const heel = 62 * Math.sqrt(Math.max(0, 1 - ((t - 0.13) / 0.16) ** 2));
  const ball = 84 * Math.sqrt(Math.max(0, 1 - ((t - 0.72) / 0.29) ** 2));
  return Math.max(heel, ball, t > 0.08 && t < 0.92 ? 52 : 0);
};

const sandal: Painter = figure({
  width: 560,
  height: 240,
  seed: 1345,
  steep: 1.1,
  brush: 1,
  stroke: 0.7,
  crisp: 0.5,
  rim: 0.24,
  shade: 0.5,
  build(relief) {
    const mid = 120;
    const above: Point[] = [];
    const below: Point[] = [];
    for (let x = 40; x <= 510; x += 10) {
      above.push({ x, y: mid - sandalHalf(x) - (x - 275) * 0.02 });
      below.unshift({ x, y: mid + sandalHalf(x) - (x - 275) * 0.02 });
    }
    const outline = sampleCurve([...above, ...below, above[0] as Point], 260);
    addShape(
      relief,
      corners(outline),
      { base: 6, high: 10, round: 10 },
      (x, y, deep, out) => {
        // The heel and the ball of a foot have worn it pale and hollow.
        const heel = 1 - ease(0.35, 1.1, Math.hypot((x - 112) / 74, (y - mid) / 52));
        const ball = 1 - ease(0.35, 1.1, Math.hypot((x - 384) / 92, (y - mid + 6) / 66));
        const worn = Math.max(heel, ball * 0.85);
        // A pattern of small raised bars, gone where it was trodden most.
        const bar = Math.sin((x + y * 0.55) / 3.4) * Math.sin((x - y * 0.55) / 3.4);
        const tread = ease(0.1, 0.5, bar) * (1 - ease(0.15, 0.6, worn));
        setTo(out, RUBBER);
        blend(
          out,
          RUBBER_WORN,
          worn * 0.62 + ease(0, 0.5, layered(x / 40, y / 40, 1347, 3)) * 0.25,
        );
        blend(out, [92, 100, 116], tread * 0.4);
        // Where the top layer is chipped, the paler one under it shows.
        const chip = ease(
          0.36,
          0.44,
          layered(x / 34, y / 26, 1349, 3) + (1 - ease(0, 0.6, deep)) * 0.1,
        );
        blend(out, RUBBER_EDGE, chip * 0.85);
        // And all round the edge.
        const edge = 1 - ease(0.34, 0.6, deep + noise(x / 14, y / 14, 1351) * 0.12);
        blend(out, RUBBER_EDGE, edge * 0.85);
        blend(out, [96, 96, 88], (1 - ease(0, 0.2, deep)) * 0.6);
        const grown = weather(x, y, 1353, 0.62, out);
        return tread * 1 - worn * 3 - chip * 2.4 - edge * 2 + grown;
      },
      (x, y) => noise(x / 50, y / 50, 1355) * 1.6,
    );
    // One strap from the toe post back to the side, and the torn stub of the other.
    const strap = (along: number, round: number, _r: number, _z: number, out: Colour): number => {
      setTo(out, [62, 76, 104]);
      blend(
        out,
        [116, 130, 154],
        ease(0, 0.6, -round) * 0.3 + ease(0, 0.5, layered(along / 20, round, 1357, 2)) * 0.3,
      );
      blend(out, [32, 38, 52], ease(0.5, 1, Math.abs(round)) * 0.5);
      weather(along, round * 9, 1359, 0.6, out);
      return 0;
    };
    addTube(
      relief,
      lineOf(limb([420, mid - 4, 14, 9], [340, mid - 50, 16, 8.5], [250, mid - 59, 5, 6.5]), 50),
      strap,
    );
    addTube(
      relief,
      lineOf(limb([420, mid - 4, 14, 8], [392, mid + 26, 13, 8], [377, mid + 38, 7, 5.5]), 20),
      strap,
    );
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        ctx.ellipse(421, mid - 4, 11, 10, 0, 0, TAU);
        ctx.fill();
      },
      { base: 20, high: 9, round: 8 },
      (_x, _y, _deep, out) => {
        setTo(out, [40, 47, 62]);
        return 0;
      },
      () => 0,
    );
  },
});

// -------------------------------------------------------------------- the foam

const foam: Painter = figure({
  width: 300,
  height: 260,
  seed: 1361,
  steep: 1.05,
  brush: 0.8,
  stroke: 0.5,
  crisp: 0.55,
  rim: 0.24,
  shade: 0.5,
  build(relief, random) {
    const cx = 140;
    const cy = 124;
    const shape = [1.04, 0.86, 1.12, 0.9, 1.14, 0.84, 1.06, 0.94, 1.1].map(
      (reach, index): Point => {
        const angle = (index / 9) * TAU + 0.12;
        return { x: cx + Math.cos(angle) * 104 * reach, y: cy + Math.sin(angle) * 82 * reach };
      },
    );
    // Edges broken bead by bead: nearly straight, and never smooth.
    const broken: Point[] = [];
    shape.forEach((from, index) => {
      const to = shape[(index + 1) % shape.length] as Point;
      for (let step = 0; step < 16; step++) {
        const t = step / 16;
        const off = noise((index * 16 + step) / 1.7, 0.5, 1363) * 7;
        broken.push({
          x: from.x + (to.x - from.x) * t + off,
          y: from.y + (to.y - from.y) * t - off,
        });
      }
    });
    const beads = (x: number, y: number, out: Colour): number => {
      const [edge, face] = cells(x / 7.6, y / 7.6, 1365);
      const round = ease(0, 0.32, edge);
      setTo(out, [160, 165, 160]);
      blend(out, [194, 199, 194], round * (0.25 + face * 0.4));
      blend(out, [112, 117, 110], (1 - round) * 0.45);
      return round * 1.1 + face * 0.8;
    };
    addShape(
      relief,
      (ctx) => {
        tracePath(ctx, broken);
        ctx.fill();
      },
      { base: 8, high: 22, round: 15 },
      (x, y, deep, out) => {
        // Slabs of it have broken off, lower and rougher than the top.
        const step = ease(
          -0.02,
          0.05,
          (x - cx) * 0.35 + (y - cy) * 0.9 - 26 + noise(x / 22, y / 22, 1367) * 18,
        );
        const lift = beads(x, y, out);
        blend(out, [150, 147, 132], (1 - ease(0, 0.5, deep)) * 0.35 + step * 0.14);
        const grown = weather(x, y, 1369, 0.8, out);
        return lift - step * 9 + grown;
      },
      (x, y) => noise(x / 12, y / 12, 1371) * 2.8,
    );
    for (let index = 0; index < 17; index++) {
      const angle = random() * TAU;
      const far = 1.2 + random() * 0.26;
      const x = cx + Math.cos(angle) * 100 * far;
      const y = cy + Math.sin(angle) * 82 * far;
      const r = 2.4 + random() * 2.6;
      addTube(
        relief,
        limb([x - 0.5, y, 0, r], [x + 0.5, y, 0, r]),
        (_along, _round, _radius, _height, out) => {
          setTo(out, [212, 211, 199]);
          blend(out, SILT, random() * 0.3);
          return 0;
        },
      );
    }
  },
});

// -------------------------------------------------------------------- the sack

const SACK: Rgb = [186, 180, 160];

const sackShape = (): Point[] => {
  const points: Point[] = [
    { x: 90, y: 150 },
    { x: 400, y: 110 },
    { x: 660, y: 140 },
    { x: 690, y: 330 },
    { x: 650, y: 520 },
    { x: 360, y: 545 },
    { x: 110, y: 500 },
    { x: 70, y: 320 },
  ];
  return sampleCurve([...points, points[0] as Point], 200).map((point, index) => ({
    x: point.x + noise(index / 9, 0.5, 1373) * 12,
    y: point.y + noise(index / 9, 7.5, 1375) * 12,
  }));
};

/** How much of the sack the silt has buried, toward its lower right. */
const buried = (x: number, y: number): number =>
  ease(0.56, 1.06, (x - 70) / 1240 + (y - 110) / 860 + layered(x / 80, y / 80, 1377, 3) * 0.26);

const sack: Painter = figure({
  width: 760,
  height: 640,
  seed: 1379,
  steep: 1.05,
  brush: 1.1,
  stroke: 0.8,
  crisp: 0.55,
  rim: 0.2,
  shade: 0.45,
  keep: (x, y) => {
    const hole =
      1 - ease(0.85, 1.05, Math.hypot(x - 230, y - 430) / 24 + noise(x / 9, y / 9, 1381) * 0.4);
    return (1 - buried(x, y) * 0.92) * (1 - hole * 0.94);
  },
  build(relief, random) {
    // The open end frays into loose strips.
    for (let index = 0; index < 34; index++) {
      const y = 152 + index * 10.4 + random() * 6;
      const x = 78 + Math.abs(y - 330) * 0.1;
      const long = 14 + random() * 38;
      const drop = (random() - 0.5) * 24;
      addTube(
        relief,
        lineOf(
          limb(
            [x + 14, y, 3, 2.4],
            [x - long * 0.5, y + drop * 0.3, 3, 2.2],
            [x - long, y + drop, 0.5, 1.6],
          ),
          14,
        ),
        (_along, round, _radius, _height, out) => {
          setTo(out, SACK);
          blend(out, [226, 222, 206], (1 - ease(0, 0.6, Math.abs(round))) * 0.5);
          return 0;
        },
      );
    }
    const outline = sackShape();
    addShape(
      relief,
      corners(outline),
      { base: 4, high: 14, round: 26 },
      (x, y, deep, out) => {
        // Creases pull at the cloth, and the weave bends with them.
        const pull = layered(x / 130, y / 90, 1383, 2);
        const crease = 1 - ease(0, 0.12, Math.abs(noise(x / 170 + y / 420, y / 60, 1385)));
        const soft = layered(x / 70, y / 44, 1387, 2);
        // The fold: the near half lies over the far one.
        const fold = y - (322 + Math.sin((x - 80) / 130) * 13 + pull * 16);
        const wx = (x + y * 0.06 + pull * 20) / 9.5;
        const wy = (y - x * 0.03 + pull * 20) / 9.5;
        const under = (Math.floor(wx) + Math.floor(wy)) % 2 === 0;
        const along = under ? wx - Math.floor(wx) : wy - Math.floor(wy);
        const across = under ? wy - Math.floor(wy) : wx - Math.floor(wx);
        const strip = Math.sin(across * Math.PI);
        const arch = Math.sin(along * Math.PI);
        setTo(out, SACK);
        blend(out, [222, 217, 200], strip * arch * 0.42 + (under ? 0.12 : 0));
        blend(out, [112, 106, 90], (1 - ease(0.1, 0.5, strip)) * 0.5 + (under ? 0 : 0.1));
        blend(out, [128, 121, 102], ease(0, 0.5, -soft) * 0.4 + crease * 0.08);
        blend(out, [92, 86, 72], (1 - ease(0, 16, Math.abs(fold - 5))) * 0.55);
        blend(out, [120, 114, 98], (1 - ease(0, 0.3, deep)) * 0.3);
        const grown = weather(x, y, 1389, 0.62, out);
        blend(out, SILT, buried(x, y) * 0.9);
        return (
          strip * arch * 1.7 +
          (under ? 0.5 : 0) +
          soft * 11 -
          crease * 1.2 +
          (fold < 0 ? 9 * ease(-150, -4, fold) : -4) +
          grown
        );
      },
      (x, y) => ((Math.floor(x / 9.5) + Math.floor(y / 9.5)) % 2 === 0 ? 0.03 : Math.PI / 2),
    );
  },
});

// -------------------------------------------------------------------- the pipe

const pipe: Painter = figure({
  width: 720,
  height: 200,
  seed: 1391,
  steep: 1.1,
  brush: 0.9,
  stroke: 0.5,
  crisp: 0.6,
  rim: 0.24,
  shade: 0.55,
  // The far end has gone under the silt.
  keep: (x, y) => ease(56, 190, x + layered(x / 26, y / 26, 1393, 3) * 90 - (y - 100) * 0.5),
  build(relief) {
    const mid = 100;
    spindle(
      relief,
      [
        [50, 44],
        [652, 44],
      ],
      mid,
      40,
      (_u, v, x, y, out) => {
        const scuff = ease(0.3, 0.42, layered(x / 30, y / 9, 1395, 3));
        const broad = layered(x / 90, y / 40, 1397, 2);
        setTo(out, [138, 146, 150]);
        blend(out, [168, 176, 178], ease(-0.1, 0.5, broad) * 0.35);
        blend(out, [192, 198, 197], scuff * 0.5);
        // Lines left by the mould, straight along it.
        const mould = 1 - ease(0, 0.035, Math.abs(v + 0.18));
        blend(out, [108, 110, 102], mould * 0.4);
        const grown = weather(x, y, 1399, 0.55, out);
        blend(out, FILM, ease(0.2, 0.9, v) * ease(-0.2, 0.4, broad) * 0.5);
        return -scuff * 0.8 - mould + grown * 0.7;
      },
    );
  },
  over(ctx, random) {
    // The open end: a thick cut wall, and the dark inside with silt along its floor.
    const mid = 100;
    const right = 650;
    const ellipse = (dx: number, rx: number, ry: number, fill: string | CanvasGradient): void => {
      ctx.beginPath();
      ctx.ellipse(right + dx, mid, rx, ry, 0, 0, TAU);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const cut = ctx.createLinearGradient(0, mid - 44, 0, mid + 44);
    cut.addColorStop(0, rgba([204, 205, 196], 1));
    cut.addColorStop(1, rgba([118, 119, 108], 1));
    ellipse(0, 16, 44, cut);
    const inside = ctx.createLinearGradient(0, mid - 38, 0, mid + 38);
    inside.addColorStop(0, 'rgb(22,24,21)');
    inside.addColorStop(0.62, 'rgb(38,38,32)');
    inside.addColorStop(1, 'rgb(94,86,66)');
    ellipse(1.5, 11.5, 37, inside);
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(right, mid, 16, 44, 0, 0, TAU);
    ctx.clip();
    for (let index = 0; index < 60; index++) {
      const angle = random() * TAU;
      const at = 0.86 + random() * 0.16;
      ctx.fillStyle = rgba(random() < 0.6 ? SILT_DARK : FILM, 0.2 + random() * 0.3);
      ctx.beginPath();
      ctx.arc(
        right + Math.cos(angle) * 15 * at,
        mid + Math.sin(angle) * 42 * at,
        0.8 + random() * 2,
        0,
        TAU,
      );
      ctx.fill();
    }
    ctx.restore();
    seam(
      ctx,
      Array.from({ length: 20 }, (_, index) => {
        const angle = Math.PI * (0.62 + (index / 19) * 0.76);
        return { x: right + Math.cos(angle) * 16, y: mid + Math.sin(angle) * 44 };
      }),
      rgba([70, 72, 64], 0.5),
      rgba([224, 225, 216], 0.5),
      1.4,
      [1, 0],
    );
  },
});

/** The litter, by the name the game asks for. */
export const LITTER: Record<string, Painter> = {
  'waste.bottle': bottle,
  'waste.bag': bag,
  'waste.rope': rope,
  'waste.sandal': sandal,
  'waste.foam': foam,
  'waste.sack': sack,
  'waste.pipe': pipe,
};
