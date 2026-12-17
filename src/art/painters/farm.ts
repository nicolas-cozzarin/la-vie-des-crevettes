import { seededRandom } from '../../core/random';
import { glow, hex, mix, rgba, speckle, wrapped, type Painter } from '../paint';

/**
 * The other life (doc 18, level 4; release 1.1): the hatchery's tank, the
 * bag and the farm pond, seen from above. The tank is lit hard from straight
 * above and the same everywhere, so nothing here has a lit side. Looks are
 * in docs/11-world-catalogue.md, "The other life".
 */

const TAU = Math.PI * 2;
/** The tank's floor: off-white, a little grey and green from the water. */
const FLOOR = hex('#E9ECE6');
const SCUFF = hex('#B9BFB6');
const SCALE = hex('#D3D6C8');
/** Where the wall curves up out of the light, then the white of its lip. */
const WALL_SHADE = hex('#C9CEC9');
const WALL = hex('#F4F6F3');

/** The share of `farm.tank.rim`'s half-width where the wall stands. Keep in step with `TankScene`. */
export const TANK_RIM = 0.84;

/** The white beyond the tank's wall, for the view's background: `WALL`'s. */
export const TANK_WHITE = `#${WALL.map((part) => part.toString(16).padStart(2, '0')).join('')}`;

/**
 * The tank's floor, a tile (T152): smooth off-white, scuffed by brushes,
 * with faint rings of dried scale where the water stood at other levels.
 */
const tankFloor: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(1521);
    ctx.fillStyle = rgba(FLOOR, 1);
    ctx.fillRect(0, 0, size, size);
    // Broad, faint unevenness, so the white is not flat.
    for (let index = 0; index < 14; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 120 + random() * 220;
      const color = random() < 0.5 ? mix(FLOOR, SCUFF, 0.35) : mix(FLOOR, WALL, 0.6);
      wrapped(size, x, y, radius, (px, py) => glow(ctx, px, py, radius, color, 0.25));
    }
    // Rings of dried scale: thin, broken arcs.
    for (let index = 0; index < 5; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 90 + random() * 260;
      const from = random() * TAU;
      const sweep = 0.8 + random() * 2.2;
      const width = 1.5 + random() * 2;
      wrapped(size, x, y, radius + 4, (px, py) => {
        ctx.strokeStyle = rgba(SCALE, 0.55);
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(px, py, radius, from, from + sweep);
        ctx.stroke();
      });
    }
    // Scuffs left by brushes: short straight strokes in bunches, all one way.
    for (let bunch = 0; bunch < 22; bunch++) {
      const x = random() * size;
      const y = random() * size;
      const angle = 0.35 + (random() - 0.5) * 0.5;
      const count = 3 + Math.floor(random() * 5);
      for (let index = 0; index < count; index++) {
        const along = 20 + random() * 60;
        const ox = (random() - 0.5) * 30;
        const oy = (random() - 0.5) * 30;
        const alpha = 0.12 + random() * 0.18;
        wrapped(size, x, y, along + 30, (px, py) => {
          ctx.strokeStyle = rgba(SCUFF, alpha);
          ctx.lineWidth = 1 + random() * 1.2;
          ctx.beginPath();
          ctx.moveTo(px + ox, py + oy);
          ctx.lineTo(px + ox + Math.cos(angle) * along, py + oy + Math.sin(angle) * along);
          ctx.stroke();
        });
      }
    }
    speckle(ctx, random, 260, { x: 0, y: 0, w: size, h: size }, [0.6, 1.4], SCUFF, [0.15, 0.4]);
  },
};

/**
 * The white beyond the tank's wall, seen from above (T152): one round
 * picture, clear inside the wall and white from just past it to the corners.
 * `farm.tank.wall` is laid round over the edge, so the change from clear to
 * white is never seen.
 */
const tankRim: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const centre = size / 2;
    const fill = ctx.createRadialGradient(centre, centre, 0, centre, centre, centre);
    fill.addColorStop(0, rgba(WALL, 0));
    fill.addColorStop(TANK_RIM * 1.008, rgba(WALL, 0));
    fill.addColorStop(TANK_RIM * 1.03, rgba(WALL, 1));
    fill.addColorStop(1, rgba(WALL, 1));
    // Past the round, in the corners, a radial gradient keeps its last colour.
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, size, size);
  },
};

/**
 * The drain in the middle of the tank, from straight above (T153): a round
 * screen of fine mesh over the dark of the pipe, in a grey ring, with a soft
 * shade on the floor round it. Drawn 300 px across, about 4 BL.
 */
const tankDrain: Painter = {
  width: 256,
  height: 256,
  paint(ctx, size) {
    const centre = size / 2;
    const ring = size * 0.44;
    const screen = size * 0.36;
    // The shade on the floor round it.
    glow(ctx, centre, centre, size * 0.5, SCUFF, 0.5);
    // The ring of the fitting, a little raised: lit on its top.
    ctx.beginPath();
    ctx.arc(centre, centre, ring, 0, TAU);
    ctx.fillStyle = rgba(mix(WALL_SHADE, SCUFF, 0.6), 1);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(centre, centre, ring - 3, 0, TAU);
    ctx.strokeStyle = rgba(WALL, 0.7);
    ctx.lineWidth = 3;
    ctx.stroke();
    // The pipe's dark, seen through the screen.
    const dark = ctx.createRadialGradient(centre, centre, 0, centre, centre, screen);
    dark.addColorStop(0, rgba(hex('#2E3632'), 1));
    dark.addColorStop(1, rgba(hex('#6E7871'), 1));
    ctx.beginPath();
    ctx.arc(centre, centre, screen, 0, TAU);
    ctx.fillStyle = dark;
    ctx.fill();
    // The mesh: fine pale lines both ways, clipped to the screen.
    ctx.save();
    ctx.beginPath();
    ctx.arc(centre, centre, screen, 0, TAU);
    ctx.clip();
    ctx.strokeStyle = rgba(mix(WALL_SHADE, WALL, 0.5), 0.55);
    ctx.lineWidth = 1.2;
    for (let at = centre - screen; at <= centre + screen; at += 6) {
      ctx.beginPath();
      ctx.moveTo(at, centre - screen);
      ctx.lineTo(at, centre + screen);
      ctx.moveTo(centre - screen, at);
      ctx.lineTo(centre + screen, at);
      ctx.stroke();
    }
    ctx.restore();
    // The screen's own edge.
    ctx.beginPath();
    ctx.arc(centre, centre, screen, 0, TAU);
    ctx.strokeStyle = rgba(SCUFF, 0.9);
    ctx.lineWidth = 2.5;
    ctx.stroke();
  },
};

/** Where the wall's foot meets the floor, as a share of `farm.tank.wall`'s height from its top. */
export const TANK_WALL_FOOT = 0.69;

/**
 * A stretch of the tank's wall seen from straight above (T152), its top
 * toward the outside: the white lip with a crisp edge, the wall's face
 * curving down out of the light, grey at its foot, and a soft shade on the
 * floor beside it. Laid end to end round the tank, each turned to face the
 * middle. Repeats sideways.
 */
const tankWall: Painter = {
  width: 512,
  height: 128,
  paint(ctx, width, height) {
    const random = seededRandom(1522);
    const foot = height * TANK_WALL_FOOT;
    const lip = height * 0.16;
    // White beyond the lip.
    ctx.fillStyle = rgba(WALL, 1);
    ctx.fillRect(0, 0, width, lip);
    // The face, from the lip's white down to grey at the foot.
    const face = ctx.createLinearGradient(0, lip, 0, foot);
    face.addColorStop(0, rgba(WALL, 1));
    face.addColorStop(0.45, rgba(mix(WALL, WALL_SHADE, 0.5), 1));
    face.addColorStop(1, rgba(mix(WALL_SHADE, SCUFF, 0.35), 1));
    ctx.fillStyle = face;
    ctx.fillRect(0, lip, width, foot - lip);
    // Faint streaks down the face where water ran.
    for (let index = 0; index < 22; index++) {
      const x = random() * width;
      const w = 1 + random() * 3;
      ctx.fillStyle = rgba(SCUFF, 0.08 + random() * 0.1);
      ctx.fillRect(x, lip + random() * 8, w, (foot - lip) * (0.4 + random() * 0.6));
    }
    // The lip's edge: a bright rounded top and a crisp grey line.
    ctx.fillStyle = rgba(WALL, 1);
    ctx.fillRect(0, lip - 3, width, 4);
    ctx.fillStyle = rgba(mix(WALL_SHADE, SCUFF, 0.5), 0.9);
    ctx.fillRect(0, lip + 1, width, 2);
    // The foot: a thin darker line where the wall meets the floor.
    ctx.fillStyle = rgba(SCUFF, 0.75);
    ctx.fillRect(0, foot - 2, width, 2.5);
    // A soft shade on the floor along the foot, opaque, so that the
    // stretches may overlap without a darker seam, fading into the floor.
    const shade = ctx.createLinearGradient(0, foot, 0, height);
    shade.addColorStop(0, rgba(mix(FLOOR, SCUFF, 0.45), 1));
    shade.addColorStop(1, rgba(FLOOR, 1));
    ctx.fillStyle = shade;
    ctx.fillRect(0, foot, width, height - foot);
  },
};

/** The pond's liner under its green water, and the film that grows on it. */
const LINER = hex('#1E2418');
const LINER_SHEEN = hex('#3A4430');
const FILM = hex('#4E5C2E');
const SEAM = hex('#12160E');
/** The pond's water: opaque green (doc 11, "The other life"). */
const POND_GREEN = hex('#3F5228');

/**
 * The pond's floor, a tile (T152): black plastic seen through green water,
 * smooth, a thin film of algae grown over it in soft patches, creased where
 * it sags, and one straight seam where two sheets overlap, welded.
 */
const pondLiner: Painter = {
  width: 1024,
  height: 1024,
  paint(ctx, size) {
    const random = seededRandom(1522);
    ctx.fillStyle = rgba(LINER, 1);
    ctx.fillRect(0, 0, size, size);
    // A dull sheen where the plastic bulges.
    for (let index = 0; index < 10; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 140 + random() * 200;
      wrapped(size, x, y, radius, (px, py) => glow(ctx, px, py, radius, LINER_SHEEN, 0.3));
    }
    // The film, in soft patches.
    for (let index = 0; index < 26; index++) {
      const x = random() * size;
      const y = random() * size;
      const radius = 50 + random() * 150;
      const alpha = 0.25 + random() * 0.3;
      wrapped(size, x, y, radius, (px, py) => glow(ctx, px, py, radius, FILM, alpha, 0.3));
    }
    speckle(ctx, random, 500, { x: 0, y: 0, w: size, h: size }, [0.8, 2.2], FILM, [0.2, 0.5]);
    // Creases where it sags: long faint lines, a darker fold and a paler ridge beside it.
    for (let index = 0; index < 7; index++) {
      const x = random() * size;
      const y = random() * size;
      const angle = random() * TAU;
      const length = 120 + random() * 260;
      const bend = (random() - 0.5) * 60;
      wrapped(size, x, y, length, (px, py) => {
        const ex = px + Math.cos(angle) * length;
        const ey = py + Math.sin(angle) * length;
        const mx = (px + ex) / 2 - Math.sin(angle) * bend;
        const my = (py + ey) / 2 + Math.cos(angle) * bend;
        for (const [shift, color, alpha] of [
          [0, SEAM, 0.5],
          [3, LINER_SHEEN, 0.35],
        ] as const) {
          ctx.strokeStyle = rgba(color, alpha);
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(px + shift, py + shift);
          ctx.quadraticCurveTo(mx + shift, my + shift, ex + shift, ey + shift);
          ctx.stroke();
        }
      });
    }
    // The seam: straight across the tile, so it lines up with the next.
    const seam = size * 0.62;
    ctx.fillStyle = rgba(SEAM, 0.7);
    ctx.fillRect(0, seam - 3, size, 6);
    ctx.fillStyle = rgba(LINER_SHEEN, 0.5);
    ctx.fillRect(0, seam + 3, size, 3);
  },
};

/** The bag's plastic and the light through it, dimmed (doc 04, "Hatchery tank, dimmed"). */
const PLASTIC = hex('#334446');
const BAG_WATER_COLOR = hex('#5B6F6C');
const BAG_FOLD = hex('#1F2A2B');
const BAG_LIGHT = hex('#9DB0AC');

/** Where the bag's round of water ends, as a share of `farm.bag`'s half-height. Keep in step with `BagScene`. */
export const BAG_WATER = 0.62;

/**
 * Inside the bag, from above (T154): a round of cold water pressed in by
 * clear plastic, the plastic curving up all round it and folded in creases,
 * dim light coming through, and bubbles along the top edge where the air
 * is. Laid under the postlarvae, centred on the bag, so that its round of
 * water is the bag's.
 */
const bag: Painter = {
  width: 1024,
  height: 576,
  paint(ctx, width, height) {
    const random = seededRandom(1541);
    const cx = width / 2;
    const cy = height / 2;
    const water = (height / 2) * BAG_WATER;
    ctx.fillStyle = rgba(PLASTIC, 1);
    ctx.fillRect(0, 0, width, height);
    // Light through the plastic, brighter toward the top left.
    glow(ctx, width * 0.3, height * 0.2, width * 0.45, BAG_LIGHT, 0.22);
    glow(ctx, width * 0.75, height * 0.75, width * 0.3, BAG_LIGHT, 0.08);
    // Folds of plastic, from the round of water outward.
    for (let index = 0; index < 70; index++) {
      const angle = random() * TAU;
      const from = water + 20 + random() * 30;
      const to = from + 120 + random() * 380;
      const bend = (random() * 2 - 1) * 0.35;
      const light = random() < 0.45;
      ctx.strokeStyle = rgba(light ? BAG_LIGHT : BAG_FOLD, light ? 0.18 : 0.3);
      ctx.lineWidth = 3 + random() * 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * from, cy + Math.sin(angle) * from);
      const mid = (from + to) / 2;
      ctx.quadraticCurveTo(
        cx + Math.cos(angle + bend) * mid,
        cy + Math.sin(angle + bend) * mid,
        cx + Math.cos(angle + bend * 1.6) * to,
        cy + Math.sin(angle + bend * 1.6) * to,
      );
      ctx.stroke();
    }
    // The plastic curving up round the water: dark at its foot, catching light above.
    for (let ring = 0; ring < 14; ring++) {
      ctx.strokeStyle = rgba(BAG_FOLD, 0.06);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, water + 4 + ring * 2, 0, TAU);
      ctx.stroke();
    }
    for (let ring = 0; ring < 8; ring++) {
      ctx.strokeStyle = rgba(BAG_LIGHT, 0.07);
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, water + 34 + ring * 2, Math.PI * 0.9, Math.PI * 1.9);
      ctx.stroke();
    }
    // The round of water, clear and cold.
    const fill = ctx.createRadialGradient(cx - water * 0.3, cy - water * 0.3, 0, cx, cy, water);
    fill.addColorStop(0, rgba(mix(BAG_WATER_COLOR, BAG_LIGHT, 0.25), 1));
    fill.addColorStop(0.85, rgba(BAG_WATER_COLOR, 1));
    fill.addColorStop(1, rgba(mix(BAG_WATER_COLOR, PLASTIC, 0.5), 1));
    ctx.beginPath();
    ctx.arc(cx, cy, water, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    // Faint creases in the plastic under the water.
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, water, 0, TAU);
    ctx.clip();
    for (let index = 0; index < 9; index++) {
      const angle = random() * TAU;
      const reach = water * (0.4 + random() * 0.7);
      ctx.strokeStyle = rgba(random() < 0.5 ? BAG_LIGHT : BAG_FOLD, 0.12);
      ctx.lineWidth = 2 + random() * 4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(angle) * water * 1.1, cy + Math.sin(angle) * water * 1.1);
      ctx.quadraticCurveTo(
        cx + Math.cos(angle + 0.3) * reach * 0.6,
        cy + Math.sin(angle + 0.3) * reach * 0.6,
        cx + Math.cos(angle + 0.5) * (water - reach),
        cy + Math.sin(angle + 0.5) * (water - reach),
      );
      ctx.stroke();
    }
    ctx.restore();
    // Bubbles where the air is, along the top edge.
    for (let index = 0; index < 90; index++) {
      const x = width * (0.08 + random() * 0.84);
      const y = 6 + Math.pow(random(), 1.8) * height * 0.16;
      const radius = 2.5 + Math.pow(random(), 2) * 12;
      ctx.beginPath();
      ctx.arc(x, y, radius, 0, TAU);
      ctx.fillStyle = rgba(BAG_LIGHT, 0.08);
      ctx.fill();
      ctx.strokeStyle = rgba(BAG_LIGHT, 0.45);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - radius * 0.35, y - radius * 0.35, Math.max(0.8, radius * 0.22), 0, TAU);
      ctx.fillStyle = rgba(WALL, 0.6);
      ctx.fill();
    }
    // The edges darker, where the plastic folds away out of the light.
    const edge = ctx.createRadialGradient(cx, cy, height * 0.45, cx, cy, width * 0.6);
    edge.addColorStop(0, rgba(BAG_FOLD, 0));
    edge.addColorStop(1, rgba(BAG_FOLD, 0.55));
    ctx.fillStyle = edge;
    ctx.fillRect(0, 0, width, height);
  },
};

/**
 * The pond's water (T152): opaque green, the floor seen only within about
 * 3 BL of the shrimp. Drawn centred on the shrimp at twice the size of the
 * view, which at the pond's 124 px a BL is about 22 BL across.
 */
const pondMurk: Painter = {
  width: 512,
  height: 288,
  paint(ctx, width, height) {
    const cx = width / 2;
    const cy = height / 2;
    // Twice the view, 22 BL across: one BL is about 23 pixels here.
    const bl = width / 22;
    const fill = ctx.createRadialGradient(cx, cy, bl * 1.2, cx, cy, bl * 4.2);
    fill.addColorStop(0, rgba(POND_GREEN, 0));
    fill.addColorStop(0.45, rgba(POND_GREEN, 0.55));
    fill.addColorStop(1, rgba(POND_GREEN, 0.97));
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, height);
  },
};

export const farmPainters: Record<string, Painter> = {
  'farm.tank.floor': tankFloor,
  'farm.tank.rim': tankRim,
  'farm.tank.wall': tankWall,
  'farm.tank.drain': tankDrain,
  'farm.bag': bag,
  'farm.pond.liner': pondLiner,
  'farm.pond.murk': pondMurk,
};
