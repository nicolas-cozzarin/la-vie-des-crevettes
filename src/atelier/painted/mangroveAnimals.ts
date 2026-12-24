import { rgba, sampleCurve, type Painter, type Point, type Rgb } from '../../art/paint';
import { addShape, figure, corners, limb, seam, setTo, spindle, type Colour } from './figures';
import { blend, lineOf, sheetOf, TAU } from './kit';
import { addTube, clamp, ease, layered, noise, type Relief, type Skin } from './relief';

/**
 * The other animals of the mangrove, painted (doc 14, "Painted files"). Sizes
 * and joints are those of `src/art/painters/creatures.ts`. None has a face,
 * and crustaceans keep their living colours.
 */
const CRAB: Rgb = [108, 90, 68];
const CRAB_PALE: Rgb = [188, 172, 140];
const CRAB_DARK: Rgb = [50, 39, 30];
const CLAW: Rgb = [228, 215, 184];
const CLAW_PALE: Rgb = [250, 243, 222];
const CLAW_TIP: Rgb = [196, 148, 98];
const CLAW_DARK: Rgb = [140, 114, 80];
const HERMIT: Rgb = [92, 84, 58];
const HERMIT_PALE: Rgb = [200, 188, 146];
const HERMIT_DARK: Rgb = [46, 40, 28];
const FISH: Rgb = [112, 120, 98];
const FISH_PALE: Rgb = [206, 212, 194];
const FISH_DARK: Rgb = [52, 60, 50];

/** A crab's leg: mottled, with a pale knuckle at each joint. */
const legSkin =
  (seed: number, tone: Rgb, pale: Rgb, dark: Rgb, joints: readonly number[]): Skin =>
  (along, round, radius, _height, out) => {
    const mottled = layered(along / 9, round * 1.6, seed, 2);
    setTo(out, tone);
    blend(out, dark, ease(0, 0.5, mottled) * 0.7);
    blend(out, pale, ease(0.05, 0.5, -mottled) * 0.4 + (1 - ease(0, 0.6, Math.abs(round))) * 0.25);
    for (const joint of joints) {
      const near = 1 - ease(1.5, 5, Math.abs(along - joint));
      blend(out, pale, near * 0.6);
      blend(out, dark, (1 - ease(0, 1.4, Math.abs(along - joint - 5))) * 0.6);
    }
    return radius * mottled * 0.08;
  };

function leg(
  relief: Relief,
  seed: number,
  points: readonly Point[],
  thick: number,
  z: number,
  tones: readonly [Rgb, Rgb, Rgb],
): void {
  const line = lineOf(
    limb(
      ...points.map(
        (point, index) =>
          [
            point.x,
            point.y,
            z * (1 - index / points.length),
            Math.max(1.5, thick * (1 - (0.72 * index) / (points.length - 1))),
          ] as const,
      ),
    ),
    28,
  );
  let walked = 0;
  const joints: number[] = [];
  for (let index = 1; index < points.length - 1; index++) {
    const a = points[index - 1] as Point;
    const b = points[index] as Point;
    walked += Math.hypot(b.x - a.x, b.y - a.y) * 1.03;
    joints.push(walked);
  }
  addTube(relief, line, legSkin(seed, ...tones, joints));
}

// -------------------------------------------------------------- the fiddler crab

const CRAB_X = 104;

const crabShape = (cy: number): Point[] => [
  { x: CRAB_X - 37, y: cy - 34 },
  { x: CRAB_X - 24, y: cy - 41 },
  { x: CRAB_X - 4, y: cy - 46 },
  { x: CRAB_X + 16, y: cy - 51 },
  { x: CRAB_X + 34, y: cy - 54 },
  { x: CRAB_X + 38, y: cy - 38 },
  { x: CRAB_X + 38, y: cy - 24 },
  { x: CRAB_X + 41, y: cy - 10 },
  { x: CRAB_X + 44, y: cy },
  { x: CRAB_X + 41, y: cy + 10 },
  { x: CRAB_X + 38, y: cy + 24 },
  { x: CRAB_X + 38, y: cy + 38 },
  { x: CRAB_X + 34, y: cy + 54 },
  { x: CRAB_X + 16, y: cy + 51 },
  { x: CRAB_X - 4, y: cy + 46 },
  { x: CRAB_X - 24, y: cy + 41 },
  { x: CRAB_X - 37, y: cy + 34 },
  { x: CRAB_X - 44, y: cy + 16 },
  { x: CRAB_X - 45, y: cy },
  { x: CRAB_X - 44, y: cy - 16 },
];

const crabBody: Painter = figure({
  width: 220,
  height: 190,
  seed: 503,
  crisp: 0.45,
  stroke: 0.42,
  build(relief) {
    const cy = 95;
    for (const side of [-1, 1]) {
      for (let index = 0; index < 4; index++) {
        const rootX = CRAB_X - 30 + index * 17;
        const rootY = cy + side * 38;
        const sweep = (index - 1.5) * 15;
        leg(
          relief,
          510 + index * 7 + side,
          [
            { x: rootX, y: rootY },
            { x: rootX + sweep * 0.7, y: rootY + side * 22 },
            { x: rootX + sweep * 1.5 - 4, y: rootY + side * 38 },
            { x: rootX + sweep * 2.1 - 10, y: rootY + side * 50 },
          ],
          5.4,
          6,
          [CRAB, CRAB_PALE, CRAB_DARK],
        );
      }
    }
    // The small claw, folded in front on the upper side: a hand and two fingers.
    const claw: Skin = (along, round, _radius, _height, out) => {
      setTo(out, CLAW);
      blend(out, CLAW_DARK, ease(0.5, 1, Math.abs(round)) * 0.4 + (1 - ease(2, 14, along)) * 0.4);
      blend(out, CLAW_PALE, (1 - ease(0, 0.6, Math.abs(round))) * 0.5);
      return 0;
    };
    addTube(
      relief,
      lineOf(
        limb(
          [CRAB_X + 28, cy - 32, 6, 5],
          [CRAB_X + 46, cy - 34, 6, 5.4],
          [CRAB_X + 54, cy - 28, 5, 4.4],
        ),
        16,
      ),
      claw,
    );
    addTube(
      relief,
      lineOf(
        limb(
          [CRAB_X + 52, cy - 30, 5, 3.4],
          [CRAB_X + 60, cy - 26, 5, 2.6],
          [CRAB_X + 62, cy - 18, 4, 1.6],
        ),
        12,
      ),
      claw,
    );
    addTube(
      relief,
      lineOf(
        limb(
          [CRAB_X + 51, cy - 27, 5, 3],
          [CRAB_X + 55, cy - 21, 5, 2.2],
          [CRAB_X + 59, cy - 17, 4, 1.5],
        ),
        12,
      ),
      claw,
    );
    addShape(
      relief,
      corners(sampleCurve([...crabShape(cy), crabShape(cy)[0] as Point], 160)),
      { base: 12, high: 17, round: 26 },
      (x, y, deep, out) => {
        const u = (x - CRAB_X) / 44;
        const v = (y - cy) / 50;
        const mottled = layered(x / 13, y / 13, 531, 3);
        const fine = layered(x / 4.5, y / 4.5, 533, 2);
        const back = 1 - ease(0.2, 0.95, Math.hypot(u * 0.95 - 0.05, v * 0.9));
        setTo(out, CRAB);
        blend(out, CRAB_PALE, back * 0.55 + ease(0, 0.45, mottled) * 0.3);
        blend(out, CRAB_DARK, ease(0.02, 0.45, -mottled) * 0.55 + (1 - ease(0, 0.3, deep)) * 0.3);
        blend(out, CRAB_DARK, ease(0.2, 0.5, fine) * 0.28);
        return mottled * 1.8 + fine * 1.1;
      },
      (x, y) => noise(x / 17, y / 17, 535) * 2.4,
    );
  },
  after(ctx) {
    // The groove shaped like an H on its back.
    const dark = rgba(CRAB_DARK, 0.62);
    const pale = rgba(CRAB_PALE, 0.4);
    for (const side of [-1, 1]) {
      seam(
        ctx,
        sampleCurve(
          [
            { x: CRAB_X - 20, y: 95 + side * 15 },
            { x: CRAB_X - 9, y: 95 + side * 11 },
            { x: CRAB_X + 4, y: 95 + side * 11 },
            { x: CRAB_X + 17, y: 95 + side * 16 },
          ],
          18,
        ),
        dark,
        pale,
        1.7,
      );
    }
    seam(
      ctx,
      [
        { x: CRAB_X - 3, y: 95 - 10 },
        { x: CRAB_X - 2, y: 95 + 10 },
      ],
      dark,
      pale,
      1.6,
    );
    // The rim of the shell at the front, a pale edge over the eyes' sockets.
    seam(
      ctx,
      sampleCurve(
        [
          { x: CRAB_X + 35, y: 95 - 48 },
          { x: CRAB_X + 35, y: 95 - 24 },
          { x: CRAB_X + 40, y: 95 },
          { x: CRAB_X + 35, y: 95 + 24 },
          { x: CRAB_X + 35, y: 95 + 48 },
        ],
        30,
      ),
      rgba(CRAB_DARK, 0.4),
      rgba(CRAB_PALE, 0.55),
      1.3,
      [1.4, 0],
    );
  },
  over(ctx) {
    // Its eyes stand on tall thin stalks.
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      for (const [tone, width, shift] of [
        [rgba(CRAB_DARK, 0.7), 4.4, 0.4],
        [rgba([168, 150, 116], 1), 3, 0],
      ] as const) {
        ctx.strokeStyle = tone;
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.moveTo(CRAB_X + 38, 95 + side * 9 + shift);
        ctx.quadraticCurveTo(
          CRAB_X + 47,
          95 + side * 10 + shift,
          CRAB_X + 54,
          95 + side * 13 + shift,
        );
        ctx.stroke();
      }
      ctx.fillStyle = 'rgb(28,25,22)';
      ctx.beginPath();
      ctx.ellipse(CRAB_X + 56, 95 + side * 13.5, 4.6, 3.6, side * 0.35, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(206,200,180,0.55)';
      ctx.beginPath();
      ctx.arc(CRAB_X + 55, 95 + side * 13.5 - 1.2, 1, 0, TAU);
      ctx.fill();
    }
  },
});

/** The big claw: a swollen hand, granular, and two long fingers with a gap between them. */
const crabClaw: Painter = figure({
  width: 170,
  height: 90,
  seed: 509,
  steep: 1.7,
  stroke: 0.4,
  build(relief) {
    const mid = 45;
    const finger: Skin = (along, round, radius, _height, out) => {
      const t = clamp(along / 68);
      setTo(out, CLAW);
      blend(out, CLAW_PALE, (1 - ease(0.1, 0.7, Math.abs(round))) * 0.6);
      blend(out, CLAW_TIP, ease(0.35, 1, t) * 0.75);
      blend(out, CLAW_DARK, ease(0.6, 1, Math.abs(round)) * 0.4);
      return radius * layered(along / 7, round * 2, 541, 2) * 0.07;
    };
    addTube(
      relief,
      lineOf(
        limb(
          [92, mid - 13, 6, 9],
          [126, mid - 17, 5, 6.4],
          [150, mid - 10, 4, 3.6],
          [161, mid - 2, 3, 1.6],
        ),
        40,
      ),
      finger,
    );
    addTube(
      relief,
      lineOf(
        limb(
          [92, mid + 13, 6, 9],
          [124, mid + 16, 5, 6.2],
          [146, mid + 11, 4, 3.6],
          [157, mid + 3, 3, 1.6],
        ),
        40,
      ),
      finger,
    );
    // The arm it hangs on.
    addTube(
      relief,
      lineOf(limb([14, mid, 3, 5.5], [24, mid, 4, 8], [36, mid + 1, 4, 10]), 14),
      legSkin(543, CRAB, CRAB_PALE, CRAB_DARK, []),
    );
    const hand: Point[] = [
      { x: 24, y: mid - 12 },
      { x: 48, y: mid - 24 },
      { x: 78, y: mid - 27 },
      { x: 102, y: mid - 20 },
      { x: 108, y: mid - 6 },
      { x: 101, y: mid + 3 },
      { x: 107, y: mid + 10 },
      { x: 98, y: mid + 23 },
      { x: 64, y: mid + 26 },
      { x: 34, y: mid + 17 },
      { x: 22, y: mid + 6 },
      { x: 21, y: mid - 5 },
    ];
    addShape(
      relief,
      corners(sampleCurve([...hand, hand[0] as Point], 140)),
      { base: 6, high: 17, round: 24 },
      (x, y, deep, out) => {
        const broad = layered(x / 22, y / 22, 547, 2);
        const bump = noise(x / 3.2, y / 3.2, 551);
        setTo(out, CLAW);
        blend(out, CLAW_PALE, ease(0.3, 1, deep) * 0.6 + ease(0, 0.5, broad) * 0.3);
        blend(out, CLAW_DARK, (1 - ease(0, 0.45, deep)) * 0.4 + ease(0.1, 0.6, -broad) * 0.2);
        blend(out, CRAB, (1 - ease(18, 62, x)) * 0.65);
        blend(out, CLAW_DARK, ease(0.35, 0.7, -bump) * 0.16);
        return Math.max(0, bump) * 0.35 + broad * 0.6;
      },
      (x, y) => Math.atan2((y - mid) * 0.5, 120) + noise(x / 26, y / 26, 553) * 0.5,
    );
  },
  after(ctx, random) {
    // Fine bumps on the hand, each with its lit side.
    for (let index = 0; index < 90; index++) {
      const x = 26 + random() * 78;
      const y = 45 + (random() - 0.5) * 48;
      const r = 0.6 + random() * 0.8;
      ctx.fillStyle = rgba(CLAW_DARK, 0.3);
      ctx.beginPath();
      ctx.arc(x + 0.5, y + 0.6, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = rgba(CLAW_PALE, 0.5);
      ctx.beginPath();
      ctx.arc(x, y, r * 0.7, 0, TAU);
      ctx.fill();
    }
    // Teeth along the gap, blunt.
    ctx.fillStyle = rgba(CLAW_PALE, 0.75);
    for (let index = 0; index < 9; index++) {
      const t = index / 8;
      const x = 106 + t * 44;
      for (const side of [-1, 1]) {
        const y = 45 + side * (6.5 - t * 1.6) + (side < 0 ? -2 : 1);
        ctx.beginPath();
        ctx.arc(x + random() * 2, y, 1.5 - t * 0.6, 0, TAU);
        ctx.fill();
      }
    }
  },
});

// ---------------------------------------------------------------- the hermit crab

const hermitLegs: Painter = figure({
  width: 130,
  height: 110,
  seed: 571,
  crisp: 0.55,
  stroke: 0.55,
  brush: 0.8,
  build(relief) {
    const mid = 55;
    for (const side of [-1, 1]) {
      for (const [index, [out, on]] of (
        [
          [30, 0.55],
          [20, 1],
        ] as const
      ).entries()) {
        const root = { x: 27 + index * 10, y: mid + side * 9 };
        const knee = { x: root.x + 13 * on, y: root.y + side * out * 0.72 };
        const ankle = { x: knee.x + 17 * on, y: knee.y + side * out * 0.42 };
        const tip = { x: ankle.x + 19 * on, y: ankle.y + side * 1 };
        leg(relief, 575 + index * 3 + side, [root, knee, ankle, tip], 3.7, 5 + index * 3, [
          HERMIT,
          HERMIT_PALE,
          HERMIT_DARK,
        ]);
      }
    }
    // The front of its body.
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        ctx.ellipse(30, mid, 13, 11.5, 0, 0, TAU);
        ctx.fill();
      },
      { base: 6, high: 7, round: 9 },
      (x, y, deep, out) => {
        const mottled = layered(x / 6, y / 6, 579, 2);
        setTo(out, HERMIT);
        blend(out, HERMIT_PALE, ease(-0.1, 0.5, mottled) * 0.5 + ease(0.5, 1, deep) * 0.15);
        blend(out, HERMIT_DARK, ease(0, 0.5, -mottled) * 0.5);
        return mottled;
      },
      () => Math.PI / 2,
    );
    // Two claws nearly the same size: a hand, then two fingers that close.
    for (const side of [-1, 1]) {
      const skin: Skin = (along, round, radius, _height, out) => {
        const bump = noise(along / 2.6, round * 4 + side, 583);
        const tip = ease(24, 42, along);
        setTo(out, HERMIT);
        blend(out, HERMIT_PALE, ease(-0.1, 0.6, bump) * 0.6 + tip * 0.45);
        blend(out, HERMIT_DARK, ease(0.1, 0.6, -bump) * 0.4 + ease(0.6, 1, Math.abs(round)) * 0.3);
        return radius * bump * 0.14;
      };
      addTube(
        relief,
        lineOf(
          limb(
            [34, mid + side * 7, 5, 4],
            [47, mid + side * 12, 6, 6.6],
            [60, mid + side * 10, 6, 5.6],
          ),
          20,
        ),
        skin,
      );
      addTube(
        relief,
        lineOf(
          limb(
            [58, mid + side * 12.5, 5, 3.4],
            [68, mid + side * 10, 5, 2.6],
            [75, mid + side * 5, 4, 1.4],
          ),
          14,
        ),
        skin,
      );
      addTube(
        relief,
        lineOf(
          limb(
            [58, mid + side * 7, 5, 3],
            [66, mid + side * 5.6, 5, 2.2],
            [73, mid + side * 3.4, 4, 1.3],
          ),
          14,
        ),
        skin,
      );
    }
  },
  over(ctx) {
    const mid = 55;
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
      ctx.strokeStyle = rgba([176, 112, 70], 0.7);
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(42, mid + side * 1.5);
      ctx.quadraticCurveTo(70, mid + side * 2, 94, mid + side * 15);
      ctx.stroke();
      ctx.strokeStyle = rgba(HERMIT_PALE, 0.95);
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(38, mid + side * 3);
      ctx.lineTo(50, mid + side * 5);
      ctx.stroke();
      ctx.fillStyle = 'rgba(24,22,20,0.95)';
      ctx.beginPath();
      ctx.arc(51.5, mid + side * 5.4, 2.4, 0, TAU);
      ctx.fill();
    }
  },
});

// ------------------------------------------------------------------ the young fish

const smallFish: Painter = figure({
  width: 110,
  height: 44,
  seed: 557,
  steep: 2.4,
  brush: 0.7,
  wander: 0.1,
  build(relief) {
    const mid = 22;
    // The tail fin, seen edge on, and two side fins held out a little.
    addTube(
      relief,
      limb([8, mid, 1, 1.5], [16, mid, 1.4, 1.7], [26, mid, 2, 2.4]),
      (_a, _r, _q, _h, out) => {
        setTo(out, FISH_DARK);
        return 0;
      },
    );
    for (const side of [-1, 1]) {
      addTube(
        relief,
        lineOf(
          limb(
            [75, mid + side * 5, 1, 2.6],
            [68, mid + side * 9, 1, 2.8],
            [61, mid + side * 11.5, 1, 1.5],
          ),
          12,
        ),
        (_a, _r, _q, _h, out) => {
          setTo(out, FISH_PALE);
          blend(out, FISH, 0.4);
          return 0;
        },
      );
    }
    const profile: [number, number][] = [];
    for (let index = 0; index <= 24; index++) {
      const t = index / 24;
      profile.push([
        18 + t * 82,
        (2 + 13 * Math.pow(Math.sin(Math.PI * Math.pow(t, 1.5)), 0.8)) / 2,
      ]);
    }
    spindle(relief, profile, mid, 6, (u, v, x, y, out) => {
      const scale = noise(x / 2.4, y / 2.4, 559);
      setTo(out, FISH);
      blend(out, FISH_DARK, ease(0.25, 0.6, Math.abs(v)) * 0.55);
      // The flanks turn silver where they face the light from the side.
      blend(out, FISH_PALE, ease(0.72, 0.95, Math.abs(v)) * 0.6);
      blend(
        out,
        FISH_PALE,
        (1 - ease(0.1, 0.3, Math.abs(v))) * 0.72 * ease(0.05, 0.2, u) * (1 - ease(0.82, 0.94, u)),
      );
      blend(out, FISH_DARK, ease(0.8, 1, u) * 0.35);
      blend(out, FISH_PALE, ease(0.2, 0.6, scale) * 0.25);
      return scale * 0.3;
    });
  },
  over(ctx) {
    for (const side of [-1, 1]) {
      ctx.fillStyle = 'rgba(24,26,24,0.92)';
      ctx.beginPath();
      ctx.arc(89, 22 + side * 4.6, 1.9, 0, TAU);
      ctx.fill();
    }
  },
  keep: (x, y) => (Math.abs(y - 22) > 8 && x < 80 ? 0.6 : x < 18 ? 0.8 : 1),
});

// ------------------------------------------------------------------- the barnacle

/** One barnacle: a low cone of pale ridged plates, and the shut lid at the top. */
const barnacleOf = (seed: number): Painter =>
  figure({
    width: 48,
    height: 48,
    seed,
    steep: 1.6,
    brush: 0.6,
    stroke: 0.6,
    crisp: 0.75,
    build(relief) {
      const centre = 24;
      addShape(
        relief,
        (ctx) => {
          ctx.beginPath();
          for (let step = 0; step <= 60; step++) {
            const turn = (step / 60) * TAU;
            const far =
              14.6 +
              Math.sin(turn * 9) * 0.7 +
              noise(Math.cos(turn) * 2, Math.sin(turn) * 2, seed + 2) * 1.6;
            ctx.lineTo(centre + Math.cos(turn) * far, centre + Math.sin(turn) * far);
          }
          ctx.fill();
        },
        { base: 1, high: 7, round: 10 },
        (x, y, _deep, out) => {
          const dx = x - centre;
          const dy = y - centre;
          const far = Math.hypot(dx, dy);
          const turn = Math.atan2(dy, dx);
          const rib = Math.sin(turn * 18 + noise(x / 7, y / 7, seed + 4) * 1.5);
          const plate = 1 - ease(0.05, 0.22, Math.abs(Math.sin(turn * 3 + 0.4)));
          setTo(out, [192, 186, 170]);
          blend(out, [232, 228, 214], ease(0.2, 1, rib) * 0.6);
          blend(out, [112, 104, 88], plate * 0.7 + ease(0.3, 1, -rib) * 0.25);
          // The lid: four plates that meet in a line.
          const lid = Math.hypot(dx / 7, dy / 4.6);
          if (lid < 1) {
            setTo(out, [128, 118, 98]);
            const line = Math.min(Math.abs(dy), Math.abs(dx) * 0.8 + 0.8);
            blend(out, [54, 46, 36], (1 - ease(0.3, 1.3, line)) * 0.9 + ease(0.75, 1, lid) * 0.75);
            return -6 + (1 - lid) * 3;
          }
          return rib * 0.4 - plate * 1.1 - (far < 8 ? 1 : 0);
        },
        (x, y) => Math.atan2(y - centre, x - centre),
      );
    },
  });

const barnacle = barnacleOf(561);
/** Three of them, no two alike, for a crowd (`mangrove.root.barnacled`). */
export const BARNACLES: readonly Painter[] = [barnacle, barnacleOf(567), barnacleOf(577)];

// -------------------------------------------------------------------- the anemone

const ANEMONE: Rgb = [146, 130, 102];
const ANEMONE_PALE: Rgb = [234, 225, 200];
const ANEMONE_DARK: Rgb = [88, 74, 56];

/** A tentacle is clear: brown at its root, glassy toward its tip, with pale rings and a pale core. */
const tentacleSkin =
  (seed: number, long: number): Skin =>
  (along, round, _radius, _height, out) => {
    const t = clamp(along / long);
    setTo(out, ANEMONE);
    blend(out, ANEMONE_DARK, (1 - ease(0, 0.4, t)) * 0.65);
    blend(out, ANEMONE_PALE, ease(0.25, 1, t) * 0.6);
    blend(out, ANEMONE_PALE, (1 - ease(0, 0.45, Math.abs(round))) * 0.45);
    // White flecks, in rings that are broken.
    const ring = Math.sin(along / 2.1 + seed) * 0.5 + noise(along / 5, round * 1.5, seed);
    blend(out, [250, 246, 232], ease(0.45, 0.95, ring) * 0.55);
    blend(out, ANEMONE_DARK, ease(0.72, 1, Math.abs(round)) * 0.4);
    return 0;
  };

const crownKeep = (x: number, y: number): number =>
  0.94 - 0.4 * ease(34, 118, Math.hypot(x - 128, y - 128));

const anemoneCrown: Painter = figure({
  width: 256,
  height: 256,
  seed: 4127,
  steep: 1.5,
  brush: 0.8,
  rim: 0.26,
  keep: crownKeep,
  build(relief, random) {
    // Long outer tentacles, then shorter ones over them, none quite straight.
    for (const ring of [
      { count: 24, from: 20, long: [84, 108], base: 4.4, z: 2 },
      { count: 20, from: 18, long: [58, 84], base: 4.2, z: 9 },
      { count: 15, from: 13, long: [36, 56], base: 3.8, z: 17 },
    ] as const) {
      for (let index = 0; index < ring.count; index++) {
        const angle = ((index + random() * 0.7) / ring.count) * TAU;
        const long = ring.long[0] + (ring.long[1] - ring.long[0]) * random();
        const bend = (random() - 0.5) * 0.9;
        const curl = (random() - 0.5) * 1.1;
        const base = ring.base * (0.85 + random() * 0.3);
        const points = [0, 0.25, 0.5, 0.75, 1].map((t) => {
          const turn = angle + bend * t * t + curl * Math.pow(t, 4) * 0.5;
          return [
            128 + Math.cos(angle) * ring.from + Math.cos(turn) * long * t,
            128 + Math.sin(angle) * ring.from + Math.sin(turn) * long * t,
            ring.z + 5 * Math.sin(t * Math.PI),
            base * (1 - 0.7 * t),
          ] as const;
        });
        addTube(relief, lineOf(limb(...points), 36), tentacleSkin(4130 + index * 3, long));
      }
    }
  },
});

const anemoneDisc: Painter = figure({
  width: 96,
  height: 96,
  seed: 4129,
  crisp: 0.5,
  steep: 1.9,
  stroke: 0.6,
  build(relief) {
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        ctx.arc(48, 48, 34, 0, TAU);
        ctx.fill();
      },
      { base: 4, high: 8, round: 12 },
      (x, y, deep, out) => {
        const dx = x - 48;
        const dy = y - 48;
        const far = Math.hypot(dx, dy) / 34;
        const turn = Math.atan2(dy, dx);
        const ray = Math.abs(Math.sin(turn * 12 + noise(x / 16, y / 16, 4131) * 0.8));
        setTo(out, ANEMONE);
        blend(
          out,
          ANEMONE_DARK,
          (1 - ease(0, 0.4, deep)) * 0.4 + ease(0.1, 0.5, layered(x / 9, y / 9, 4133, 2)) * 0.35,
        );
        // Pale lines from its middle to the root of each tentacle.
        blend(out, ANEMONE_PALE, (1 - ease(0.1, 0.45, ray)) * 0.6 * ease(0.2, 0.5, far));
        const lip = Math.hypot(dx / 11, dy / 7);
        blend(out, ANEMONE_PALE, (1 - ease(0.1, 0.5, Math.abs(lip - 1))) * 0.55);
        const mouth = 1 - ease(0.5, 1, Math.hypot(dx / 9, (dy + dx * 0.16) / 2.8));
        blend(out, [48, 34, 26], mouth * 0.95);
        return (1 - ease(0, 0.6, Math.abs(lip - 1))) * 2.4 - mouth * 5 - (ray < 0.3 ? 0 : 0.6);
      },
      (x, y) => Math.atan2(y - 48, x - 48),
    );
  },
});

/** Drawn in: a knob with folds that run into a small pucker at the top. */
const anemoneShut: Painter = figure({
  width: 96,
  height: 96,
  seed: 4128,
  steep: 1.9,
  stroke: 0.6,
  build(relief) {
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        for (let step = 0; step <= 90; step++) {
          const turn = (step / 90) * TAU;
          const far = 30 + noise(Math.cos(turn) * 2, Math.sin(turn) * 2, 4135) * 2.4;
          ctx.lineTo(48 + Math.cos(turn) * far, 48 + Math.sin(turn) * far);
        }
        ctx.fill();
      },
      { base: 2, high: 17, round: 25 },
      (x, y, deep, out) => {
        const dx = x - 47;
        const dy = y - 46;
        const far = Math.hypot(dx, dy);
        const turn = Math.atan2(dy, dx) + far * 0.012;
        const fold =
          Math.sin(turn * 17 + noise(x / 11, y / 11, 4137) * 3.4) * (1 - ease(9, 25, far) * 0.6);
        const mottled = layered(x / 10, y / 10, 4139, 2);
        setTo(out, ANEMONE);
        blend(
          out,
          ANEMONE_PALE,
          ease(0.1, 1, fold) * 0.3 + ease(0, 0.5, mottled) * 0.3 + ease(0.3, 1, deep) * 0.3,
        );
        blend(out, ANEMONE_DARK, ease(0.2, 1, -fold) * 0.26 + (1 - ease(0, 0.35, deep)) * 0.25);
        const pucker = 1 - ease(3, 10, far + noise(x / 4, y / 4, 4141) * 1.5);
        blend(out, [54, 40, 30], pucker * 0.85);
        return fold * 0.8 * ease(4, 14, far) - pucker * 6;
      },
      (x, y) => Math.atan2(y - 46, x - 47),
    );
  },
});

// ---------------------------------------------------------- what the bird puts down

const FOOT: Rgb = [208, 166, 58];
const FOOT_DARK: Rgb = [118, 86, 28];
const FOOT_PALE: Rgb = [242, 218, 132];

/** Scaled toes, yellow, and the leg seen end on. The mud is pressed down round them. */
const birdFoot: Painter = {
  width: 440,
  height: 440,
  paint(ctx) {
    // Mud pressed down round the foot, uneven, gone before the picture's edge.
    const [pressed, sheet] = sheetOf(440, 440);
    const image = sheet.createImageData(440, 440);
    for (let y = 0; y < 440; y++) {
      for (let x = 0; x < 440; x++) {
        const far = Math.hypot((x - 226) / 1.2, y - 224) + layered(x / 46, y / 46, 615, 3) * 46;
        const dark = (1 - ease(18, 150, far)) * (0.42 + layered(x / 9, y / 9, 616, 2) * 0.1);
        const o = (y * 440 + x) * 4;
        image.data[o] = 36;
        image.data[o + 1] = 27;
        image.data[o + 2] = 20;
        image.data[o + 3] = clamp(dark) * 255;
      }
    }
    sheet.putImageData(image, 0, 0);
    ctx.drawImage(pressed, 0, 0);
    toes.paint(ctx, 440, 440);
  },
};

const toes: Painter = figure({
  width: 440,
  height: 440,
  seed: 613,
  steep: 1.2,
  brush: 1.2,
  stroke: 0.7,
  build(relief) {
    const centre = 220;
    const cx = 190;
    for (const [index, [angle, long, curl]] of (
      [
        [-0.5, 196, 0.16],
        [0.02, 226, -0.05],
        [0.52, 190, -0.18],
        [Math.PI + 0.1, 104, 0.1],
      ] as const
    ).entries()) {
      const at = (t: number, turn: number): readonly [number, number] => [
        cx + Math.cos(turn) * long * t,
        centre + Math.sin(turn) * long * t,
      ];
      const end = at(1, angle);
      const nail = [
        end[0] + Math.cos(angle - curl * 0.6) * 22,
        end[1] + Math.sin(angle - curl * 0.6) * 22,
      ] as const;
      addTube(
        relief,
        lineOf(limb([...end, 3, 4.6], [...nail, 0.5, 1.5]), 10),
        (_along, round, _radius, _height, out) => {
          setTo(out, [54, 47, 39]);
          blend(out, [128, 116, 96], (1 - ease(0, 0.5, Math.abs(round))) * 0.6);
          return 0;
        },
      );
      const line = lineOf(
        limb(
          [cx, centre, 8, 11.5],
          [...at(0.3, angle + curl * 0.75), 7, 9.4],
          [...at(0.55, angle + curl * 0.6), 6, 8.2],
          [...at(0.8, angle + curl * 0.3), 5, 7],
          [...end, 3, 5],
        ),
        90,
      );
      // Each joint of a toe is a little thicker than what is between.
      for (const point of line) {
        const t = Math.hypot(point.x - cx, point.y - centre) / long;
        for (const joint of [0.36, 0.62, 0.84])
          point.r += 1.5 * Math.exp(-Math.pow((t - joint) / 0.05, 2));
      }
      addTube(relief, line, (along, round, radius, _height, out) => {
        const t = along / long;
        // Plates across the top of the toe, small scales down its sides.
        const plate = (along / 8.5 + round * round * 0.5) % 1;
        const cut = 1 - ease(0, 0.2, Math.min(plate, 1 - plate));
        const tile = noise(along / 3, round * 5, 617 + index);
        const joint = [0.36, 0.62, 0.84].some((one) => Math.abs(t - one) < 0.03);
        const mud = ease(
          0.1,
          0.6,
          layered(along / 24, round * 1.2, 619 + index, 3) + Math.abs(round) * 0.3,
        );
        setTo(out, FOOT);
        blend(
          out,
          FOOT_PALE,
          (1 - ease(0, 0.6, Math.abs(round))) * 0.55 + ease(0.2, 0.8, tile) * 0.2,
        );
        blend(out, FOOT_DARK, cut * (joint ? 0.8 : 0.55) + ease(0.55, 1, Math.abs(round)) * 0.4);
        blend(out, [92, 72, 50], mud * 0.5 + ease(0.75, 1, t) * 0.2);
        return radius * (-cut * 0.12 + tile * 0.05);
      });
    }
    // The leg, end on: near black, with a wet edge.
    addShape(
      relief,
      (ctx) => {
        ctx.beginPath();
        ctx.ellipse(cx, centre, 27, 25.5, 0.3, 0, TAU);
        ctx.fill();
      },
      { base: 24, high: 14, round: 17 },
      (x, y, deep, out) => {
        const scale = noise(x / 5, y / 5, 621);
        setTo(out, [40, 39, 41]);
        blend(out, [96, 94, 92], ease(0.1, 0.6, scale) * 0.4);
        blend(out, [20, 19, 20], (1 - ease(0, 0.5, deep)) * 0.6);
        return scale * 1.6;
      },
      (x, y) => noise(x / 12, y / 12, 625) * 2.6,
    );
  },
});

/** The tip of the beak, coming down out of the splash: its base is lost. */
const birdBeak: Painter = figure({
  width: 200,
  height: 70,
  seed: 623,
  steep: 1.4,
  keep: (x) => ease(4, 78, x),
  build(relief) {
    const points = Array.from({ length: 41 }, (_, index) => {
      const t = index / 40;
      return [8 + t * 184, 35, 3, Math.max(1.4, 17 * Math.pow(1 - t, 0.8) + 0.8)] as const;
    });
    addTube(relief, limb(...points), (along, round, radius, _height, out) => {
      const streak = layered(along / 50, round * 5, 627, 2);
      const gape = 1 - ease(0.02, 0.1, Math.abs(round - 0.08));
      setTo(out, [48, 47, 46]);
      blend(
        out,
        [116, 112, 104],
        ease(-0.1, 0.5, streak) * 0.45 + (1 - ease(0.1, 0.5, Math.abs(round + 0.4))) * 0.35,
      );
      blend(out, [16, 16, 17], gape * 0.9 + ease(0.6, 1, round) * 0.4);
      return radius * (streak * 0.05 - gape * 0.18);
    });
  },
});

// ------------------------------------------------------------- what the crab leaves

const wetMud: Rgb = [98, 76, 53];

/** The mouth of its burrow: a hole with a low rim of balls of mud pushed out of it. */
const crabBurrow: Painter = figure({
  width: 128,
  height: 128,
  seed: 521,
  steep: 1.3,
  stroke: 0.4,
  rim: 0,
  build(relief, random) {
    const centre = 64;
    const out: Colour = { r: 0, g: 0, b: 0 };
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const far = Math.hypot(x - centre, y - centre) + layered(x / 14, y / 14, 523, 3) * 9;
        if (far > 52) continue;
        const i = y * 128 + x;
        const lumps = layered(x / 6, y / 6, 525, 3);
        const hole = 1 - ease(20, 26, far);
        const rim = Math.exp(-Math.pow((far - 33) / 9, 2));
        setTo(out, wetMud);
        blend(out, [150, 130, 102], rim * 0.35 + ease(0, 0.5, lumps) * 0.4);
        blend(out, [54, 40, 28], ease(0.05, 0.5, -lumps) * 0.5);
        blend(out, [16, 12, 9], hole * 0.96);
        relief.z[i] = 16 + rim * 9 + lumps * 3 - hole * 15;
        relief.r[i] = out.r;
        relief.g[i] = out.g;
        relief.b[i] = out.b;
        relief.cover[i] = 1;
        const turn = noise(x / 12, y / 12, 527) * 2.6;
        relief.fx[i] = Math.cos(turn);
        relief.fy[i] = Math.sin(turn);
      }
    }
    for (let index = 0; index < 26; index++) {
      const angle = random() * TAU;
      const far = 31 + random() * 15;
      ball(
        relief,
        centre + Math.cos(angle) * far,
        centre + Math.sin(angle) * far,
        2.4 + random() * 2.6,
        20,
        index,
      );
    }
  },
  keep: (x, y) =>
    1 - ease(33, 50, Math.hypot(x - 64, y - 64) + layered(x / 14, y / 14, 523, 3) * 9),
});

/** A ball of mud the crab has rolled. */
function ball(relief: Relief, x: number, y: number, r: number, z: number, seed: number): void {
  addTube(
    relief,
    limb([x - 0.4, y, z, r], [x + 0.4, y, z, r]),
    (_along, round, _radius, _height, out) => {
      setTo(out, [156, 134, 102]);
      blend(out, wetMud, 0.2 + 0.5 * Math.abs(noise(seed * 1.7, round * 2, 529)));
      return 0;
    },
  );
}

const crabPellets: Painter = figure({
  width: 160,
  height: 160,
  seed: 581,
  crisp: 0.8,
  steep: 1.7,
  relief: 0.5,
  brush: 0.55,
  stroke: 0.4,
  rim: 0.1,
  build(relief, random) {
    for (let line = 0; line < 7; line++) {
      const angle = (line / 7) * TAU + random() * 0.5;
      const count = 4 + Math.floor(random() * 4);
      for (let index = 0; index < count; index++) {
        const far = 26 + index * 8.2 + random() * 2;
        const turn = angle + (random() - 0.5) * 0.34;
        ball(
          relief,
          80 + Math.cos(turn) * far,
          80 + Math.sin(turn) * far,
          2.7 + random() * 1.9,
          0.5,
          line * 11 + index,
        );
      }
    }
  },
});

/** The animals of the mangrove, by the name the game asks for. */
export const MANGROVE_ANIMALS: Record<string, Painter> = {
  'crab.body': crabBody,
  'crab.claw': crabClaw,
  'crab.burrow': crabBurrow,
  'hermit.legs': hermitLegs,
  'fish.small': smallFish,
  barnacle,
  'anemone.crown': anemoneCrown,
  'anemone.disc': anemoneDisc,
  'anemone.shut': anemoneShut,
  'bird.foot': birdFoot,
  'bird.beak': birdBeak,
  'thing.crabPellets': crabPellets,
};
