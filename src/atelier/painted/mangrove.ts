import { rgba, type Painter, type Point } from '../../art/paint';
import { BARNACLED_LIMB, LIVE_BARNACLES } from '../../art/painters/mangrove';
import { seededRandom } from '../../core/random';
import {
  MUD,
  SILT,
  PEAT,
  RUST,
  SAND,
  SAND_PALE,
  OLIVE,
  BARK,
  BARK_GREY,
  BARK_DARK,
  TAU,
  LIGHT,
  blend,
  bark,
  lineOf,
  gnarl,
  fineRoots,
  ROOT_PASSES,
  shadeOnBed,
  layDown,
  algae,
  heap,
  bed,
  BED_LIGHT,
  BED_PASSES,
  setColour,
  dot,
  crumbs,
  small,
  greyWood,
  maskOf,
  shrunk,
  sheetOf,
} from './kit';
import { BARNACLES } from './mangroveAnimals';
import {
  addTube,
  clamp,
  ease,
  layered,
  lightUp,
  makeRelief,
  noise,
  type Relief,
  type Skin,
  type TubePoint,
} from './relief';

/**
 * The landing roots of the mangrove, painted (doc 14, "Painted files").
 * Each picture has the name, the direction and the solid part of the one the
 * game draws, so that either can stand in the other's place.
 */
/** Arching prop roots over each other, each coming down to the mud at both ends. */
export function tangle(seed: number, thick: number, thin: number): Painter {
  return {
    width: 900,
    height: 900,
    paint(ctx, size) {
      const random = seededRandom(seed);
      const centre = size / 2;
      const reach = centre * 0.9;
      const relief = makeRelief(size, size);
      const polar = (angle: number, r: number): Point => ({
        x: centre + Math.cos(angle) * r,
        y: centre + Math.sin(angle) * r,
      });
      const arch = (
        from: Point,
        to: Point,
        bow: number,
        r: number,
        height: number,
        id: number,
        feet: number,
      ): TubePoint[] => {
        const dx = to.x - from.x;
        const dy = to.y - from.y;
        const nx = -dy * bow;
        const ny = dx * bow;
        const lean = 0.5 + (random() - 0.5) * 0.22;
        const key: TubePoint[] = [];
        for (const [t, side, up, wide] of [
          [0, 0, null, 0.7],
          [0.13, 0.45, 0.5, 0.88],
          [lean * 0.72, 0.92, 0.94, 1.04],
          [lean + 0.14, 1, 1, 1.1],
          [0.87, 0.46, 0.5, 0.86],
          [1, 0, null, 0.62],
        ] as const) {
          key.push({
            x: from.x + dx * t + nx * side,
            y: from.y + dy * t + ny * side,
            // Both ends go down into the mud until nothing of them shows.
            z: up === null ? -r * 0.8 : height * up,
            r: r * wide,
          });
        }
        const long = Math.hypot(dx, dy);
        const line = gnarl(
          lineOf(key, Math.max(24, Math.round(long / 5))),
          seed + id * 31,
          14 + r * 1.3,
          6 + r * 0.75,
        );
        if (feet > 0) {
          for (const end of [0, line.length - 1]) {
            const near = Math.round(line.length * 0.07);
            const at = line[end === 0 ? near : end - near] as TubePoint;
            const tip = line[end] as TubePoint;
            const heading = Math.atan2(tip.y - at.y, tip.x - at.x);
            fineRoots(
              relief,
              random,
              at,
              heading,
              feet,
              2.6,
              r * 3.4,
              r * 0.2,
              seed + id * 101 + end,
            );
          }
        }
        addTube(relief, line, bark(seed + id * 7, (random() - 0.5) * 0.5));
        return line;
      };

      for (let index = 0; index < thin; index++) {
        const a = (index / thin) * TAU + random() * 0.8;
        const b = a + Math.PI * (0.32 + random() * 0.5);
        const near = reach * (0.62 + random() * 0.32);
        arch(
          polar(a, near),
          polar(b, reach * (0.62 + random() * 0.32)),
          (random() < 0.5 ? -1 : 1) * (0.1 + random() * 0.22),
          5.5 + random() * 4,
          26 + random() * 30,
          index + 40,
          0,
        );
      }
      for (let index = 0; index < thick; index++) {
        const a = (index / thick) * TAU + random() * 0.6;
        const b = a + Math.PI * (0.74 + random() * 0.36);
        const r = 16 + random() * 12;
        const line = arch(
          polar(a, reach * (0.76 + random() * 0.14)),
          polar(b, reach * (0.76 + random() * 0.14)),
          (random() < 0.5 ? -1 : 1) * (0.04 + random() * 0.17),
          r,
          52 + index * 15 + random() * 10,
          index,
          3,
        );
        if (random() < 0.75) {
          // A second root leaves the first near its top and comes down by itself.
          const start = line[Math.round(line.length * (0.35 + random() * 0.3))] as TubePoint;
          const away = Math.atan2(start.y - centre, start.x - centre) + (random() - 0.5) * 1.5;
          const end = polar(away, reach * (0.8 + random() * 0.1));
          const mid = {
            x: (start.x + end.x) / 2 + (random() - 0.5) * 80,
            y: (start.y + end.y) / 2 + (random() - 0.5) * 80,
          };
          const fr = r * (0.5 + random() * 0.18);
          const fork = gnarl(
            lineOf(
              [
                { ...start, z: start.z, r: fr * 1.25 },
                { ...mid, z: start.z * 0.86, r: fr },
                { ...end, z: -fr, r: fr * 0.75 },
              ],
              40,
            ),
            seed + index * 57,
            fr,
          );
          const at = fork[fork.length - 4] as TubePoint;
          const tip = fork[fork.length - 1] as TubePoint;
          fineRoots(
            relief,
            random,
            at,
            Math.atan2(tip.y - at.y, tip.x - at.x),
            3,
            2.2,
            fr * 4,
            fr * 0.24,
            seed + index * 211,
          );
          addTube(relief, fork, bark(seed + index * 19, (random() - 0.5) * 0.5));
        }
      }
      const lit = lightUp(relief, LIGHT);
      shadeOnBed(ctx, relief, lit, 0.54, seed);
      layDown(ctx, random, relief, lit, ROOT_PASSES, seed);
    },
  };
}

const ROOT_FILL = 0.46;

/**
 * A prop root where it goes into the mud, seen from above. The limb comes
 * down from the tree, out of sight over the water, and forks into short thick
 * roots that spread and sink. The ring they fill is solid.
 */
export function root(seed: number, limbs: readonly number[], spread: number): Painter {
  return {
    width: 640,
    height: 640,
    paint(ctx, size) {
      const random = seededRandom(seed);
      const centre = size / 2;
      const solid = centre * ROOT_FILL;
      const main = limbs[0] ?? 0;
      const relief = makeRelief(size, size);

      // The mud it stands in, heaped by the water and held by the roots.
      const heaped = heap(relief, centre, solid, seed);
      const ground = relief.z.slice();
      // A few strong roots, no two alike, each forking and thinning until it is gone in the mud.
      for (let index = 0; index < spread; index++) {
        const angle = main + Math.PI + ((index + 0.5) / spread - 0.5) * TAU * 0.8;
        const turn = angle + (random() - 0.5) * 0.55;
        const long = solid * (1.05 + random() * 0.6);
        const r = solid * (0.1 + random() * 0.13);
        const bend = (random() < 0.5 ? -1 : 1) * (0.2 + random() * 0.6);
        const on = (share: number, off: number, z: number, wide: number): TubePoint => ({
          x: centre + Math.cos(turn + bend * off) * long * share,
          y: centre + Math.sin(turn + bend * off) * long * share,
          z,
          r: Math.max(2, r * wide),
        });
        const line = gnarl(
          lineOf(
            [
              on(0, 0, 60, 1.9),
              on(0.3, 0.05, 48, 1.35),
              on(0.58, 0.35, 24, 0.95),
              on(0.84, 0.75, 3, 0.62),
              on(1.05, 1.1, -r * 0.2, 0.36),
              on(1.2, 1.4, -r * 0.5, 0.18),
            ],
            50,
          ),
          seed + index * 17,
          16,
        );
        for (const share of [0.42, 0.62]) {
          const from = line[Math.round(line.length * share)] as TubePoint;
          const ahead = line[Math.round(line.length * share) + 2] as TubePoint;
          const heading = Math.atan2(ahead.y - from.y, ahead.x - from.x);
          fineRoots(
            relief,
            random,
            from,
            heading,
            2,
            2.4,
            long * 0.55,
            r * 0.34,
            seed + index * 71,
          );
        }
        addTube(relief, line, bark(seed + index * 5, (random() - 0.5) * 0.4));
      }
      // The limb itself, higher and higher toward the tree.
      limbs.forEach((angle, index) => {
        const r = solid * (index === 0 ? 0.46 : 0.32);
        const side = (random() - 0.5) * 0.36;
        const on = (far: number, off: number, z: number, wide: number): TubePoint => ({
          x: centre + Math.cos(angle + off) * far,
          y: centre + Math.sin(angle + off) * far,
          z,
          r: r * wide,
        });
        const line = gnarl(
          lineOf(
            [
              on(-solid * 0.42, 0, 2, 0.6),
              on(0, 0, 40, 0.94),
              on(solid * 0.8, side * 0.4, 96, 0.96),
              on(solid * 1.6, side, 150, 0.98),
              on(solid * 2.4, side * 1.3, 200, 1.06),
            ],
            60,
          ),
          seed + index * 401,
          10,
        );
        addTube(relief, line, bark(seed + index * 91 + 3, 0));
      });
      const lit = lightUp(relief, { ...LIGHT, reach: 70 });

      // On the mud first: the shade, and a skirt of algae.
      shadeOnBed(ctx, relief, lit, 0.55, seed, 0.92);
      algae(
        ctx,
        random,
        size,
        (x, y) => {
          const far = Math.hypot(x - centre, y - centre) / solid;
          const patchy = layered(x / 74, y / 74, seed + 77, 3);
          return clamp((1.72 - far) * 1.1 + patchy * 1.5 - 0.35) * (1 - ease(1.62, 2.02, far));
        },
        seed,
        1.7,
        0.8,
      );
      // The limb runs dry as it rises out of the water.
      const keep = (x: number, y: number): number => {
        const far = Math.hypot(x - centre, y - centre) / solid;
        const ragged = layered(x / 40, y / 40, seed + 91, 3) * 0.22;
        const i = y * size + x;
        const mud = relief.z[i] === ground[i] ? (heaped[i] as number) : 1;
        return mud * (1 - ease(1.12, 2.0, far + ragged));
      };
      layDown(ctx, random, relief, lit, ROOT_PASSES, seed, keep);
    },
  };
}

/**
 * A root with barnacles crowded on its limb, just above the mud, small ones
 * between the large. Those that open in the game have their place kept.
 */
function barnacled(foot: Painter): Painter {
  return {
    ...foot,
    paint(ctx, size, height) {
      foot.paint(ctx, size, height);
      const random = seededRandom(172);
      const centre = size / 2;
      const solid = centre * ROOT_FILL;
      const cones = BARNACLES.map((painter) => {
        const [canvas, sheet] = sheetOf(painter.width, painter.height);
        painter.paint(sheet, painter.width, painter.height);
        return canvas;
      });
      const [cos, sin] = [Math.cos(BARNACLED_LIMB), Math.sin(BARNACLED_LIMB)];
      const crowd: { x: number; y: number; r: number }[] = [...LIVE_BARNACLES];
      // As many as find room, the large first. They keep to the limb, in patches.
      for (let index = 0; index < 900; index++) {
        const r = 0.095 - 0.062 * (index / 900) + random() * 0.02;
        const along = random() * 1.55 - 0.3;
        // The crowd's edge wanders: here it goes round the limb, there it stops short.
        const side = random() < 0.5 ? -1 : 1;
        const wide = 0.41 + 0.24 * layered(along * 2.6, side * 9, 179, 2);
        const across = side * random() * (wide - r);
        if (along < -0.02 + 0.45 * layered(across * 3, 5, 181, 2)) continue;
        const x = cos * along - sin * across;
        const y = sin * along + cos * across;
        if (layered(along * 3.1, across * 3.1, 177, 2) < -0.2 + 0.3 * ease(0.95, 1.4, along)) {
          continue;
        }
        if (crowd.some((one) => Math.hypot(one.x - x, one.y - y) < (one.r + r) * 0.93)) continue;
        crowd.push({ x, y, r });
      }
      crowd.sort((a, b) => a.r - b.r);
      crowd.forEach(({ x, y, r }, index) => {
        const reach = r * solid;
        // Gone with the limb, as it rises out of the water.
        const left = 1 - ease(1.05, 1.5, Math.hypot(x, y));
        ctx.save();
        ctx.translate(centre + x * solid, centre + y * solid);
        ctx.fillStyle = rgba([26, 19, 14], 0.42 * left);
        ctx.beginPath();
        ctx.ellipse(reach * 0.16, reach * 0.22, reach * 1.12, reach * 1.08, 0, 0, TAU);
        ctx.fill();
        ctx.rotate(random() * TAU);
        ctx.globalAlpha = left;
        // The cone fills 29 of its picture's 48 pixels.
        const wide = (reach * 2 * 48) / 29.2;
        const cone = cones[index % cones.length] as HTMLCanvasElement;
        ctx.filter = 'brightness(0.8) sepia(0.28)';
        ctx.drawImage(cone, -wide / 2, -wide / 2, wide, wide);
        ctx.restore();
      });
    },
  };
}

/**
 * Breathing roots: a few slim pegs that come up through the mud from one long
 * root lying under it. They stand up, and lean a little, so that from above
 * one sees their sides taper to a point.
 */
const breathingRoot: Painter = {
  width: 256,
  height: 256,
  paint(ctx, size) {
    const random = seededRandom(613);
    const relief = makeRelief(size, size);
    // Where each comes out of the mud, how far it leans, and its girth.
    const pegs = [
      { x: 98, y: 118, dx: -10, dy: -52, r: 9 },
      { x: 150, y: 112, dx: 20, dy: -66, r: 10 },
      { x: 122, y: 150, dx: 4, dy: -84, r: 12 },
      { x: 164, y: 162, dx: 22, dy: -50, r: 9 },
      { x: 104, y: 180, dx: -14, dy: -44, r: 8 },
    ];
    pegs.forEach(({ x, y, dx, dy, r }, i) => {
      const tall = Math.hypot(dx, dy) * 1.1;
      const line = gnarl(
        lineOf(
          [
            { x: x - dx * 0.08, y: y - dy * 0.08, z: -10, r: r * 1.5 },
            { x, y, z: 4, r: r * 1.15 },
            { x: x + dx * 0.45, y: y + dy * 0.45, z: tall * 0.5, r: r * 0.86 },
            { x: x + dx * 0.85, y: y + dy * 0.85, z: tall * 0.9, r: r * 0.5 },
            { x: x + dx, y: y + dy, z: tall, r: r * 0.2 },
          ],
          30,
        ),
        617 + i * 6,
        4,
        5,
      );
      addTube(relief, line, bark(619 + i * 6, 0.12));
    });
    const lit = lightUp(relief, { ...LIGHT, reach: 60, steep: 1.35 });
    const near = (x: number, y: number): number => Math.hypot(x - 128, y - 134) / 128;
    shadeOnBed(ctx, relief, lit, 0.6, 613, (x, y) => 1 - ease(0.6, 0.95, near(x, y)));
    algae(
      ctx,
      random,
      size,
      (x, y) =>
        clamp((0.6 - near(x, y)) * 1.4 + layered(x / 40, y / 40, 647, 3) * 1.3 - 0.35) *
        (1 - ease(0.5, 0.8, near(x, y))),
      613,
      1.3,
      0.6,
    );
    layDown(ctx, random, relief, lit, ROOT_PASSES, 613, () => 1);
  },
};

function mudBed(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const sway = noise(x / 256, y / 128, 3, per(256), per(128)) * 34;
      const soft = layered(x / 128, y / 64, 11, 3, per(128), per(64));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      const silt = layered(x / 128, (y + sway) / 64, 31, 3, per(128), per(64));
      relief.z[i] = 20 + soft * 8 + lumps * 3.4 + silt * 2.4;
      out.r = MUD[0] / 255;
      out.g = MUD[1] / 255;
      out.b = MUD[2] / 255;
      blend(out, SILT, ease(-0.05, 0.6, soft * 0.6 + silt * 0.8) * 0.62);
      blend(out, PEAT, ease(0.05, 0.6, -soft * 0.7 - lumps * 0.5) * 0.45);
      blend(out, RUST, ease(0.12, 0.6, layered(x / 128, y / 128, 47, 2, per(128))) * 0.35);
      blend(out, OLIVE, ease(0.2, 0.62, layered(x / 64, y / 64, 53, 3, per(64))) * 0.42);
      setColour(relief, i, out);
      const turn = layered(x / 128, y / 128, 61, 2, per(128)) * 1.7;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  // Worm casts: a low heap with a hole in it.
  for (let index = 0; index < 34; index++) {
    const reach = 7 + random() * 9;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) + (1 - far * far) * reach * 0.42;
      if (far < 0.26) {
        relief.z[i] = (relief.z[i] as number) - reach * 0.75;
        for (const field of [relief.r, relief.g, relief.b]) field[i] = (field[i] as number) * 0.55;
      }
    });
  }
  // Pits left by what fed here.
  for (let index = 0; index < 90; index++) {
    const reach = 2.5 + random() * 4;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] = (relief.z[i] as number) - (1 - far * far) * reach * 0.8;
    });
  }
}

function sandBed(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const per = (cell: number): number => w / cell;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const soft = layered(x / 128, y / 128, 11, 3, per(128));
      const lumps = layered(x / 32, y / 32, 21, 3, per(32));
      // Ripples across the current, broken and uneven.
      const sway =
        noise(x / 128, y / 128, 71, per(128)) * 1.9 +
        noise(x / 32, y / 64, 73, per(32), per(64)) * 0.4;
      const wave = Math.sin((x / 1024) * TAU * 22 + sway * 3.2);
      const strong = ease(-0.25, 0.4, layered(x / 128, y / 256, 79, 2, per(128), per(256)));
      const crest = Math.pow((wave + 1) / 2, 1.7) * strong;
      relief.z[i] = 20 + soft * 9 + lumps * 2.4 + crest * 4.6;
      out.r = SAND[0] / 255;
      out.g = SAND[1] / 255;
      out.b = SAND[2] / 255;
      blend(out, SAND_PALE, crest * 0.34 + ease(0, 0.6, soft) * 0.4);
      blend(out, MUD, ease(0, 0.6, -soft - lumps * 0.3) * 0.5 + (1 - crest) * strong * 0.2);
      blend(out, OLIVE, ease(0.25, 0.7, layered(x / 64, y / 64, 53, 3, per(64))) * 0.25);
      setColour(relief, i, out);
      const turn = Math.PI / 2 + noise(x / 128, y / 128, 61, per(128)) * 0.7;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
  for (let index = 0; index < 16; index++) {
    const reach = 5 + random() * 6;
    dot(relief, random() * w, random() * h, reach, (far, i) => {
      relief.z[i] =
        (relief.z[i] as number) + (1 - far * far) * reach * 0.35 - (far < 0.28 ? reach * 0.6 : 0);
    });
  }
}

/** The film a shrimp grazes: thick in the middle, ragged at its edge, with small bubbles in it. */
const algaeFilm: Painter = {
  width: 320,
  height: 320,
  paint(ctx, size) {
    const random = seededRandom(307);
    const centre = size / 2;
    const film = (x: number, y: number): number => {
      const far = Math.hypot(x - centre, y - centre) / centre;
      const patchy = layered(x / 58, y / 58, 311, 3);
      return clamp((0.84 - far) * 1.9 + patchy * 1.35) * (1 - ease(0.72, 0.95, far));
    };
    algae(ctx, random, size, film, 307, 1, 1);
    algae(ctx, random, size, (x, y) => clamp(film(x, y) * 1.25 - 0.3), 313, 0.8, 1);
    for (let index = 0; index < 60; index++) {
      const x = random() * size;
      const y = random() * size;
      if (film(x, y) < 0.55 || random() < 0.45) continue;
      const r = 1.1 + random() * random() * 3;
      ctx.fillStyle = 'rgba(34,40,22,0.28)';
      ctx.beginPath();
      ctx.arc(x + r * 0.5, y + r * 0.6, r, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(178,186,132,0.3)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = 'rgba(222,226,192,0.5)';
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.arc(x, y, r, 2.4, 5.4);
      ctx.stroke();
      ctx.fillStyle = 'rgba(246,247,228,0.8)';
      ctx.fillRect(x - r * 0.5, y - r * 0.55, 1, 1);
    }
  },
};

/** A scrap of dead leaf, curled at one side and bitten at the other. */
function leafScrap(relief: Relief): void {
  const { w, h } = relief;
  const out = { r: 0, g: 0, b: 0 };
  const x0 = w * 0.1;
  const long = w * 0.8;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const t = (x - x0) / long;
      if (t <= 0 || t >= 1) continue;
      const spine = h / 2 + Math.sin(t * Math.PI) * h * 0.05;
      const half = h * 0.245 * Math.pow(Math.sin(Math.PI * Math.pow(t, 0.8)), 0.85);
      const v = (y - spine) / Math.max(1, half);
      const edge = 1 + noise(x / 9, y / 9, 331) * 0.08;
      if (Math.abs(v) > edge) continue;
      // Torn away near the tip, and a hole where it has rotted through.
      if (Math.hypot(x - w * 0.83, y - h * 0.36) < w * 0.13 + noise(x / 6, y / 6, 333) * 5)
        continue;
      if (Math.hypot(x - w * 0.42, (y - h * 0.62) * 1.4) < w * 0.045 + noise(x / 4, y / 4, 335) * 3)
        continue;
      const i = y * w + x;
      const mid = Math.abs(v) < 0.05 + 0.05 * (1 - t);
      const branch = Math.abs(((((t * 9 - Math.abs(v) * 1.5) % 1) + 1) % 1) - 0.5);
      const vein = 1 - ease(0.05, 0.14, branch);
      relief.z[i] = 5 + v * v * 7 + Math.sin(t * 3) * 2 + (mid ? 1.6 : 0) + vein * 0.7;
      const stain = layered(x / 24, y / 24, 337, 3);
      out.r = 110 / 255;
      out.g = 85 / 255;
      out.b = 55 / 255;
      blend(out, [140, 114, 76], ease(-0.1, 0.5, stain) * 0.7);
      blend(out, [66, 48, 32], ease(0.05, 0.5, -stain) * 0.7);
      blend(out, [104, 104, 58], ease(0.2, 0.6, layered(x / 40, y / 40, 339, 2)) * 0.5);
      blend(out, [172, 146, 104], mid ? 0.6 : vein * 0.22);
      setColour(relief, i, out);
      relief.cover[i] = 1;
      const turn = mid ? 0 : Math.sign(v) * 0.9;
      relief.fx[i] = Math.cos(turn);
      relief.fy[i] = Math.sin(turn);
    }
  }
}

function twig(relief: Relief): void {
  const s = relief.w / 128;
  const at = (x: number, y: number, z: number, r: number): TubePoint => ({
    x: x * s,
    y: y * s,
    z: z * s,
    r: r * s,
  });
  const fork = [at(56, 60, 3, 3), at(74, 78, 4, 2.6), at(96, 86, 2, 1.4)];
  const side = [at(84, 58, 3, 2), at(92, 70, 3, 1.4), at(108, 72, 1, 1)];
  const stem = [at(14, 76, 1, 4.4), at(52, 60, 4, 4), at(86, 58, 5, 3.2), at(114, 44, 2, 1.7)];
  addTube(relief, gnarl(lineOf(fork, 24), 341, 5), greyWood(341));
  addTube(relief, gnarl(lineOf(side, 20), 343, 4), greyWood(343));
  addTube(relief, gnarl(lineOf(stem, 40), 337, 7), greyWood(337));
}

/** A flake of bark, split along its grain at both ends. */
function barkFlake(relief: Relief, random: () => number): void {
  const { w, h } = relief;
  const shape = maskOf(w, h, (ctx) => {
    // Long splinters side by side, none as long as the next.
    for (let index = 0; index < 9; index++) {
      const y = h * (0.34 + (index / 8) * 0.31);
      const near = index === 0 || index === 8 ? 0.6 : 1;
      const from = w * (0.42 - index * 0.012 - (0.08 + random() * 0.2) * near);
      const to = w * (0.66 - index * 0.012 + (0.04 + random() * 0.2) * near);
      ctx.beginPath();
      ctx.moveTo(from, y + (random() - 0.5) * 4);
      ctx.lineTo(from + 9, y - 5);
      ctx.lineTo(to - 12, y - 5 + (random() - 0.5) * 3);
      ctx.lineTo(to, y + (random() - 0.5) * 5);
      ctx.lineTo(to - 8, y + 5);
      ctx.lineTo(from + 12, y + 5);
      ctx.fill();
    }
  });
  const out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if ((shape[i] as number) < 0.5) continue;
      const v = (y / h - 0.5) / 0.2;
      const grain = noise(x / 60, y / 6.5, 349);
      const deep = Math.pow(1 - Math.abs(grain), 4);
      const rough = layered(x / 26, y / 9, 351, 3);
      relief.z[i] = 9 - v * v * 5 + rough * 2 - deep * 1.8;
      out.r = BARK[0] / 255;
      out.g = BARK[1] / 255;
      out.b = BARK[2] / 255;
      blend(out, BARK_GREY, ease(-0.2, 0.5, rough) * 0.6);
      blend(out, BARK_DARK, deep * 0.45);
      setColour(relief, i, out);
      relief.cover[i] = 1;
    }
  }
}

/** The long shell of a mud snail, its tip to the left, wound in ribbed whorls, silt in the seams. */
function snailShell(relief: Relief): void {
  const { h } = relief;
  const mid = h / 2;
  const foot: Skin = (_along, round, _radius, _height, out) => {
    out.r = 0.55 - Math.abs(round) * 0.1;
    out.g = 0.52 - Math.abs(round) * 0.1;
    out.b = 0.46 - Math.abs(round) * 0.1;
    return 0;
  };
  addTube(
    relief,
    [
      { x: 112, y: mid + 3, z: -7, r: 15 },
      { x: 134, y: mid + 3, z: -7, r: 13 },
    ],
    foot,
  );
  const points: TubePoint[] = [];
  for (let index = 0; index <= 60; index++) {
    const t = index / 60;
    const half = shellHalf(t);
    // Each whorl bulges a little past the seam before it.
    const whorl = (Math.pow(t, 0.8) * 9) % 1;
    points.push({
      x: 12 + t * 118,
      y: mid - 2 * Math.sin(t * Math.PI),
      z: half * 0.7,
      r: half * (0.9 + 0.12 * Math.sin(whorl * Math.PI)),
    });
  }
  addTube(relief, points, (along, round, radius, _height, out) => {
    const t = along / 118;
    // The seams lean, as a thread winds.
    const turn = Math.pow(clamp(t), 0.8) * 9 + round * 0.34;
    const whorl = turn - Math.floor(turn);
    const seam = 1 - ease(0, 0.16, Math.min(whorl, 1 - whorl));
    const rib = Math.sin(round * 9 + turn * 2.4);
    const stain = layered(along / 20, round * 2, 547, 3);
    out.r = 104 / 255;
    out.g = 90 / 255;
    out.b = 75 / 255;
    blend(out, [158, 142, 118], ease(-0.2, 0.5, stain) * 0.5 + ease(0.3, 1, rib) * 0.25);
    blend(out, [62, 50, 40], ease(0, 0.5, -stain) * 0.5);
    blend(out, [42, 34, 28], seam * 0.75);
    blend(out, OLIVE, ease(0.15, 0.6, layered(along / 34, round * 1.4, 551, 2)) * 0.45);
    return radius * (rib * 0.045 - seam * 0.12 + stain * 0.05);
  });
  // A brush goes round the whorls, not along the cone.
  for (let i = 0; i < relief.fx.length; i++) {
    const fx = relief.fx[i] as number;
    relief.fx[i] = -(relief.fy[i] as number) + 0.3;
    relief.fy[i] = fx;
    const long = Math.hypot(relief.fx[i] as number, relief.fy[i] as number);
    relief.fx[i] = (relief.fx[i] as number) / long;
    relief.fy[i] = (relief.fy[i] as number) / long;
  }
}

/** How half as wide the shell is at a share of its length, as in the picture the game draws. */
const shellHalf = (t: number): number =>
  3 + 25 * Math.pow(t, 0.85) * (t < 0.88 ? 1 : 1 - Math.pow((t - 0.88) / 0.12, 2) * 0.55);

/** The seams between the whorls, drawn over the strokes: a dark line, and the pale edge beside it. */
function whorls(ctx: CanvasRenderingContext2D, random: () => number): void {
  const mid = 45;
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  ctx.lineCap = 'round';
  for (let index = 0; index < 10; index++) {
    const t = Math.pow((index + 0.7) / 10.4, 0.92);
    const x = 12 + t * 118;
    const reach = shellHalf(t) + 1;
    const wide = 0.9 + t * 1.6;
    for (const [shift, tone, alpha, width] of [
      [0, [30, 24, 20], 0.7, wide * 1.25],
      [wide * 1.5, [196, 180, 150], 0.4, wide * 0.8],
    ] as const) {
      ctx.strokeStyle = rgba(tone, alpha * (0.85 + random() * 0.15));
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x - 4 + shift, mid - reach);
      ctx.quadraticCurveTo(x + 7 + shift, mid - reach * 0.1, x - 1 + shift, mid + reach);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export const MANGROVE_LANDING: Readonly<Record<string, Painter>> = {
  'mangrove.mud': bed(101, 1024, mudBed, BED_LIGHT, BED_PASSES, (ctx, random) => {
    crumbs(ctx, random, 1024, 420, [PEAT, BARK_DARK, [112, 82, 48], [94, 70, 44]], [1.2, 8]);
    crumbs(ctx, random, 1024, 150, [[158, 144, 118]], [0.8, 2.6]);
  }),
  'mangrove.sandmud': bed(131, 1024, sandBed, BED_LIGHT, BED_PASSES, (ctx, random) => {
    crumbs(ctx, random, 1024, 260, [PEAT, BARK_DARK, [120, 92, 58]], [1, 5]);
    crumbs(
      ctx,
      random,
      1024,
      420,
      [
        [196, 184, 158],
        [176, 160, 130],
      ],
      [0.8, 3],
    );
  }),
  // One for each way a limb can come down, as in the pictures the game draws.
  // Painted larger than they are kept, for the fine roots.
  'mangrove.root.a': shrunk(root(163, [-0.7], 7), 512),
  'mangrove.root.b': shrunk(root(173, [2.7], 8), 512),
  'mangrove.root.c': shrunk(root(181, [-2.3, 0.5], 6), 512),
  'mangrove.root.d': shrunk(root(167, [1.4], 7), 512),
  'mangrove.root.e': shrunk(root(179, [-1.75], 8), 512),
  'mangrove.root.f': shrunk(root(193, [0.25], 7), 512),
  'mangrove.root.barnacled': shrunk(barnacled(root(171, [BARNACLED_LIMB], 7)), 512),
  'mangrove.tangle.a': shrunk(tangle(191, 7, 11), 760),
  'mangrove.tangle.b': shrunk(tangle(197, 7, 10), 760),
  'thing.breathingRoot': shrunk(breathingRoot, 128),
  'mangrove.litter.a': small(160, 160, 331, leafScrap),
  'mangrove.litter.b': small(160, 160, 337, twig),
  'mangrove.litter.c': small(160, 160, 347, barkFlake),
  'food.algaeFilm': algaeFilm,
  'snail.shell': small(160, 90, 541, snailShell, 0, whorls),
};
