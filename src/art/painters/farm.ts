import { seededRandom } from '../../core/random';
import { lateLarva, type Coat } from './drift';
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
export const LINER = hex('#1E2418');
export const LINER_SHEEN = hex('#3A4430');
export const FILM = hex('#4E5C2E');
export const SEAM = hex('#12160E');
/** The pond's water: opaque green (doc 11, "The other life"). */
export const POND_GREEN = hex('#3F5228');

/**
 * The pond's floor, a tile (T152): black plastic seen through green water,
 * smooth, a thin film of algae grown over it in soft patches, creased where
 * it sags, and one straight seam where two sheets overlap, welded.
 */
export const pondLiner: Painter = {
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

/** The pond's banks, its sludge and its wheels (T155). */
const SLUDGE = hex('#0B0D08');
const SLUDGE_SHEEN = hex('#2E3324');
export const BUBBLE = hex('#C9D6C2');
const FLOAT = hex('#101410');

/** Share of the bank strip's height, from the top, that is solid: where the slope meets the floor. */
export const POND_BANK_FOOT = 0.72;

/**
 * A stretch of the pond's bank from inside, a strip that repeats sideways
 * (T155): the same black plastic as the floor, rising toward the outside
 * (the top) and so lighter there, under less of the green water; folds run
 * down it where the sheet sags between the anchors at the crest; the film
 * grows on it too. At the foot a soft shade where it meets the floor.
 */
const pondBank: Painter = {
  width: 1024,
  height: 400,
  paint(ctx, width, height) {
    const random = seededRandom(1557);
    const foot = height * POND_BANK_FOOT;
    const slope = ctx.createLinearGradient(0, 0, 0, foot);
    slope.addColorStop(0, rgba(mix(LINER_SHEEN, POND_GREEN, 0.55), 1));
    slope.addColorStop(0.5, rgba(mix(LINER, LINER_SHEEN, 0.45), 1));
    slope.addColorStop(1, rgba(LINER, 1));
    ctx.fillStyle = slope;
    ctx.fillRect(0, 0, width, foot);
    // The film, thinner up the slope.
    for (let index = 0; index < 22; index++) {
      const x = random() * width;
      const y = 30 + random() * (foot - 40);
      const r = 30 + random() * 70;
      const alpha = 0.15 + random() * 0.2;
      wrapped(width, x, y, r, (px, py) => glow(ctx, px, py, r, FILM, alpha, 0.3), true);
    }
    // Where the sheet sags between two anchors: a dip in the crest, and folds down from it.
    const anchors = 6;
    for (let index = 0; index < anchors; index++) {
      const x = (index + 0.5 + (random() - 0.5) * 0.3) * (width / anchors);
      const span = width / anchors;
      const dip = 10 + random() * 16;
      wrapped(
        width,
        x,
        0,
        span,
        (px) => {
          // The sag: the crest a little lower between the anchors, its shadow below.
          ctx.fillStyle = rgba(LINER, 0.35);
          ctx.beginPath();
          ctx.moveTo(px - span / 2, 0);
          ctx.quadraticCurveTo(px, dip * 2, px + span / 2, 0);
          ctx.closePath();
          ctx.fill();
          // Folds running down the slope from the sag, fading toward the foot.
          for (let fold = 0; fold < 3; fold++) {
            const fx = px + (fold - 1) * span * 0.18 + (random() - 0.5) * 12;
            const length = foot * (0.45 + random() * 0.45);
            const lean = (random() - 0.5) * 30;
            const line = ctx.createLinearGradient(0, dip, 0, dip + length);
            line.addColorStop(0, rgba(SEAM, 0.55));
            line.addColorStop(1, rgba(SEAM, 0));
            ctx.strokeStyle = line;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(fx, dip);
            ctx.quadraticCurveTo(fx + lean, dip + length * 0.5, fx + lean * 0.4, dip + length);
            ctx.stroke();
            const ridge = ctx.createLinearGradient(0, dip, 0, dip + length);
            ridge.addColorStop(0, rgba(LINER_SHEEN, 0.5));
            ridge.addColorStop(1, rgba(LINER_SHEEN, 0));
            ctx.strokeStyle = ridge;
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(fx + 4, dip);
            ctx.quadraticCurveTo(
              fx + lean + 4,
              dip + length * 0.5,
              fx + lean * 0.4 + 4,
              dip + length,
            );
            ctx.stroke();
          }
        },
        true,
      );
    }
    speckle(ctx, random, 260, { x: 0, y: 20, w: width, h: foot - 30 }, [0.8, 2], FILM, [0.2, 0.45]);
    // The crest, where the plastic is anchored: a straight darker line along the top.
    ctx.fillStyle = rgba(SEAM, 0.6);
    ctx.fillRect(0, 0, width, 6);
    // The foot: a soft shade on the floor, fading out.
    const shade = ctx.createLinearGradient(0, foot, 0, height);
    shade.addColorStop(0, rgba(SEAM, 0.75));
    shade.addColorStop(0.35, rgba(SEAM, 0.3));
    shade.addColorStop(1, rgba(SEAM, 0));
    ctx.fillStyle = shade;
    ctx.fillRect(0, foot, width, height - foot);
  },
};

/**
 * The sludge in the middle of the pond (T155; T151: it settles where the
 * water is slowest): a black patch with a soft edge and a dull sheen, grains
 * of it scattered at the rim. Laid several times over itself, larger and
 * smaller, so the whole has no round edge.
 */
const pondSludge: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(1558);
    const middle = size / 2;
    const body = ctx.createRadialGradient(middle, middle, size * 0.08, middle, middle, size * 0.48);
    body.addColorStop(0, rgba(SLUDGE, 0.95));
    body.addColorStop(0.55, rgba(SLUDGE, 0.85));
    body.addColorStop(1, rgba(SLUDGE, 0));
    ctx.fillStyle = body;
    ctx.fillRect(0, 0, size, size);
    // Lumps: the edge is uneven.
    for (let index = 0; index < 14; index++) {
      const angle = random() * TAU;
      const reach = size * (0.22 + random() * 0.14);
      const r = size * (0.06 + random() * 0.08);
      glow(
        ctx,
        middle + Math.cos(angle) * reach,
        middle + Math.sin(angle) * reach,
        r,
        SLUDGE,
        0.6,
        0.3,
      );
    }
    // A dull sheen where it bulges.
    for (let index = 0; index < 6; index++) {
      const angle = random() * TAU;
      const reach = random() * size * 0.25;
      const r = size * (0.04 + random() * 0.06);
      glow(
        ctx,
        middle + Math.cos(angle) * reach,
        middle + Math.sin(angle) * reach,
        r,
        SLUDGE_SHEEN,
        0.25 + random() * 0.15,
      );
    }
    // Grains of it at the rim, on the liner.
    for (let index = 0; index < 160; index++) {
      const angle = random() * TAU;
      const reach = size * (0.3 + random() * 0.17);
      const r = 0.8 + random() * 2.2;
      ctx.fillStyle = rgba(SLUDGE, 0.35 + random() * 0.35);
      ctx.beginPath();
      ctx.arc(middle + Math.cos(angle) * reach, middle + Math.sin(angle) * reach, r, 0, TAU);
      ctx.fill();
    }
  },
};

/**
 * A paddle wheel seen from below the surface (T155), the way it drives the
 * water to the right: its two floats along the edges, dark against the
 * light; between them, where the paddles dip, a band of churned water white
 * with bubbles, the paddles dark across it, and a trail of bubbles after.
 * Soft all over: it is seen through the green water.
 */
export const pondWheel: Painter = {
  width: 640,
  height: 360,
  paint(ctx, width, height) {
    const random = seededRandom(1559);
    ctx.save();
    ctx.filter = 'blur(3px)';
    // The floats.
    for (const y of [46, height - 46]) {
      ctx.fillStyle = rgba(FLOAT, 0.55);
      ctx.beginPath();
      ctx.ellipse(width / 2, y, width * 0.36, 22, 0, 0, TAU);
      ctx.fill();
    }
    // The churn, and the trail of bubbles it leaves downstream.
    const churn = width * 0.42;
    for (let index = 0; index < 9; index++) {
      const y = 80 + (index / 8) * (height - 160);
      glow(ctx, churn, y, 70, BUBBLE, 0.32, 0.2);
    }
    for (let index = 0; index < 18; index++) {
      const x = churn + 40 + random() * (width * 0.5);
      const y = 80 + random() * (height - 160);
      const r = 20 + random() * 40;
      glow(ctx, x, y, r, BUBBLE, 0.08 + 0.12 * (1 - (x - churn) / (width * 0.6)));
    }
    // The paddles where they dip, dark across the churn, uneven so a flipped copy moves them.
    for (const [x, alpha] of [
      [churn - 34, 0.5],
      [churn + 10, 0.6],
      [churn + 46, 0.35],
    ] as const) {
      ctx.fillStyle = rgba(FLOAT, alpha);
      ctx.fillRect(x - 5, 74, 10, height - 148);
    }
    ctx.restore();
    // Small bubbles, sharp, in the churn and after it.
    for (let index = 0; index < 220; index++) {
      const spread = random() ** 2;
      const x = churn - 50 + spread * width * 0.55 + random() * 30;
      const y = 76 + random() * (height - 152);
      ctx.fillStyle = rgba(BUBBLE, 0.25 + random() * 0.4);
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + random() * 2.4, 0, TAU);
      ctx.fill();
    }
  },
};

/** The gate in the bank, from inside the pond (T157). */
const GATE_CONCRETE = mix(hex('#7E8276'), POND_GREEN, 0.35);
const GATE_CONCRETE_DARK = mix(hex('#40443A'), POND_GREEN, 0.3);
const CLAY = mix(hex('#6E5E46'), POND_GREEN, 0.35);
const CHANNEL_WATER = hex('#5F7768');
const WOOD = mix(hex('#5A4630'), POND_GREEN, 0.25);
const CHURN = hex('#C9D6CC');

/** The gate's frame, in its picture's pixels: 640 wide is 4.4 BL. */
export const GATE = {
  width: 640,
  height: 660,
  /** Each concrete cheek's width; the opening is what is left, 3 BL. */
  cheek: 102,
  /** The screen across the mouth, and the boards further out. */
  screen: { y: 26, h: 30 },
  boards: { y: 160, h: 36 },
};

/**
 * The gate through the bank, seen from above from the pond (T157; doc 18,
 * level 4): its mouth at the top, at the bank's foot, and the passage out
 * through the bank to the channel at the bottom. Two concrete cheeks with
 * grooves for the screen and the boards, stained green from the water; the
 * passage's floor of clay, the pond's green water over it near the mouth,
 * the channel's paler water at the far end. The screen and the boards are
 * `farm.pond.screen`, drawn over whatever is in the passage.
 */
const pondGate: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width, height) {
    const random = seededRandom(1571);
    const { cheek } = GATE;
    const inner = { x: cheek, w: width - cheek * 2 };
    // The passage: clay under water, the pond's green at the mouth, the channel's toward the far end.
    ctx.fillStyle = rgba(CLAY, 1);
    ctx.fillRect(inner.x, 0, inner.w, height);
    speckle(
      ctx,
      random,
      500,
      { x: inner.x, y: 0, w: inner.w, h: height },
      [1, 3],
      GATE_CONCRETE_DARK,
      [0.15, 0.4],
    );
    const water = ctx.createLinearGradient(0, 0, 0, height);
    water.addColorStop(0, rgba(POND_GREEN, 0.75));
    water.addColorStop(0.45, rgba(mix(POND_GREEN, CHANNEL_WATER, 0.5), 0.55));
    water.addColorStop(1, rgba(CHANNEL_WATER, 0.35));
    ctx.fillStyle = water;
    ctx.fillRect(inner.x, 0, inner.w, height);
    // Ripples of silt along the floor, across the way the water runs.
    for (let index = 0; index < 16; index++) {
      const y = 70 + random() * (height - 90);
      ctx.strokeStyle = rgba(mix(CLAY, CHURN, 0.25), 0.18);
      ctx.lineWidth = 3 + random() * 3;
      ctx.beginPath();
      ctx.moveTo(inner.x + 6, y);
      ctx.quadraticCurveTo(
        width / 2,
        y + (random() - 0.5) * 24,
        inner.x + inner.w - 6,
        y + (random() - 0.5) * 10,
      );
      ctx.stroke();
    }
    // The cheeks: concrete, stained green-brown up from the floor, their tops pale.
    for (const left of [0, width - cheek]) {
      const face = ctx.createLinearGradient(left, 0, left + cheek, 0);
      const outer = left === 0 ? 0 : 1;
      face.addColorStop(outer, rgba(mix(GATE_CONCRETE, CHURN, 0.12), 1));
      face.addColorStop(1 - outer, rgba(GATE_CONCRETE_DARK, 1));
      ctx.fillStyle = face;
      ctx.fillRect(left, 0, cheek, height);
      speckle(
        ctx,
        random,
        260,
        { x: left, y: 0, w: cheek, h: height },
        [0.6, 1.8],
        GATE_CONCRETE_DARK,
        [0.25, 0.6],
      );
      for (let index = 0; index < 8; index++) {
        glow(ctx, left + random() * cheek, random() * height, 30 + random() * 40, FILM, 0.25);
      }
      // Grooves on the inner face: one for the screen, one for the boards.
      const groove = left === 0 ? cheek - 14 : left + 4;
      ctx.fillStyle = rgba(SEAM, 0.7);
      for (const slot of [GATE.screen, GATE.boards])
        ctx.fillRect(groove, slot.y - 4, 10, slot.h + 8);
      // Its edges.
      ctx.strokeStyle = rgba(SEAM, 0.55);
      ctx.lineWidth = 3;
      ctx.strokeRect(left + 1.5, -2, cheek - 3, height + 4);
    }
    // The cheeks' shade on the passage floor.
    for (const [from, to] of [
      [inner.x, inner.x + 36],
      [inner.x + inner.w, inner.x + inner.w - 36],
    ] as const) {
      const shade = ctx.createLinearGradient(from, 0, to, 0);
      shade.addColorStop(0, rgba(SEAM, 0.45));
      shade.addColorStop(1, rgba(SEAM, 0));
      ctx.fillStyle = shade;
      ctx.fillRect(Math.min(from, to), 0, 36, height);
    }
    // The sill at the mouth, where the liner is folded over the concrete.
    ctx.fillStyle = rgba(LINER, 0.9);
    ctx.fillRect(inner.x, 0, inner.w, 12);
    ctx.fillStyle = rgba(LINER_SHEEN, 0.5);
    ctx.fillRect(inner.x, 10, inner.w, 3);
  },
};

/**
 * The screen across the gate's mouth while the pond is full (T157): a frame
 * with a fine mesh, film and silt caught on it. Clear everywhere else, so it
 * lies over whatever comes up the passage to it. Lifted out when the pond
 * is drained.
 */
const pondScreen: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width) {
    const random = seededRandom(1572);
    const { cheek, screen } = GATE;
    const inner = { x: cheek - 6, w: width - cheek * 2 + 12 };
    // The screen: a dark frame and a fine grid, the passage seen through.
    ctx.fillStyle = rgba(GATE_CONCRETE_DARK, 0.3);
    ctx.fillRect(inner.x, screen.y, inner.w, screen.h);
    ctx.strokeStyle = rgba(mix(GATE_CONCRETE, CHURN, 0.3), 0.6);
    ctx.lineWidth = 1.2;
    for (let x = inner.x + 4; x < inner.x + inner.w; x += 7) {
      ctx.beginPath();
      ctx.moveTo(x, screen.y);
      ctx.lineTo(x, screen.y + screen.h);
      ctx.stroke();
    }
    for (let y = screen.y + 4; y < screen.y + screen.h; y += 6) {
      ctx.beginPath();
      ctx.moveTo(inner.x, y);
      ctx.lineTo(inner.x + inner.w, y);
      ctx.stroke();
    }
    ctx.strokeStyle = rgba(SEAM, 0.8);
    ctx.lineWidth = 5;
    ctx.strokeRect(inner.x, screen.y, inner.w, screen.h);
    for (let index = 0; index < 20; index++) {
      glow(
        ctx,
        inner.x + random() * inner.w,
        screen.y + random() * screen.h,
        6 + random() * 12,
        FILM,
        0.45,
      );
    }
  },
};

/**
 * The boards in their grooves further out along the gate's passage (T157):
 * the top one's edge seen from above, its grain, and the pond's water
 * spilling over it, pale where it churns. Under whatever swims over them.
 * Taken out when the pond is drained.
 */
const pondBoards: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width) {
    const random = seededRandom(1573);
    const { cheek, boards } = GATE;
    const inner = { x: cheek - 6, w: width - cheek * 2 + 12 };
    // The boards: the top one's edge seen from above, its grain, and the water over it.
    const wood = ctx.createLinearGradient(0, boards.y, 0, boards.y + boards.h);
    wood.addColorStop(0, rgba(mix(WOOD, CHURN, 0.15), 1));
    wood.addColorStop(1, rgba(mix(WOOD, SEAM, 0.4), 1));
    ctx.fillStyle = wood;
    ctx.fillRect(inner.x, boards.y, inner.w, boards.h);
    for (let index = 0; index < 7; index++) {
      const y = boards.y + 4 + random() * (boards.h - 8);
      ctx.strokeStyle = rgba(SEAM, 0.35);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(inner.x, y);
      ctx.lineTo(inner.x + inner.w, y + (random() - 0.5) * 4);
      ctx.stroke();
    }
    ctx.fillStyle = rgba(SEAM, 0.5);
    ctx.fillRect(inner.x, boards.y + boards.h - 4, inner.w, 4);
    // Where the water spills over: churn and bubbles just past the boards.
    const lip = boards.y + boards.h;
    for (let index = 0; index < 34; index++) {
      glow(
        ctx,
        inner.x + 10 + random() * (inner.w - 20),
        lip + random() * 46,
        8 + random() * 18,
        CHURN,
        0.12 + random() * 0.14,
      );
    }
    ctx.lineCap = 'round';
    for (let index = 0; index < 26; index++) {
      const x = inner.x + 12 + random() * (inner.w - 24);
      const reach = 16 + random() * 36;
      ctx.strokeStyle = rgba(CHURN, 0.25);
      ctx.lineWidth = 1.5 + random() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, lip + 2);
      ctx.lineTo(x + (random() - 0.5) * 10, lip + reach);
      ctx.stroke();
    }
  },
};

/**
 * The bag net's mesh as a shadow on the clay (T157; doc 18, "The draining"):
 * a soft grid, darkest in the middle, fading to nothing at the edges, the
 * lines bowed a little where the net sags in the flow.
 */
const pondNet: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const middle = size / 2;
    ctx.save();
    ctx.lineWidth = 7;
    ctx.strokeStyle = rgba(SEAM, 0.85);
    const step = 30;
    for (let along = step / 2; along < size; along += step) {
      const bow = 10 * Math.sin((along / size) * Math.PI);
      ctx.beginPath();
      ctx.moveTo(along, 0);
      ctx.quadraticCurveTo(along + bow, middle, along, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, along);
      ctx.quadraticCurveTo(middle, along + bow * 1.6, size, along);
      ctx.stroke();
    }
    ctx.restore();
    // Fade it out toward the edges: keep only a soft round of it.
    ctx.globalCompositeOperation = 'destination-in';
    const keep = ctx.createRadialGradient(middle, middle, size * 0.12, middle, middle, size * 0.5);
    keep.addColorStop(0, 'rgba(0,0,0,1)');
    keep.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = keep;
    ctx.fillRect(0, 0, size, size);
    ctx.globalCompositeOperation = 'source-over';
  },
};

/** Draws one painter's picture into a box of this one, for the journal's drawings. */
export function inset(
  ctx: CanvasRenderingContext2D,
  painter: Painter,
  box: { x: number; y: number; w: number; h: number },
): void {
  ctx.save();
  ctx.translate(box.x, box.y);
  ctx.scale(box.w / painter.width, box.h / painter.height);
  painter.paint(ctx, painter.width, painter.height);
  ctx.restore();
}

/** The young in the tank, as the journal draws them: short strokes, greyed so they show on white. */
const YOUNG = mix(SCUFF, hex('#7C8272'), 0.6);

/**
 * The tank, for the journal (T158): the whole round of it from above, the
 * drain in the middle, hundreds of the young packed in, and the white lip
 * of its wall.
 */
const placeTank: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(1581);
    const centre = size / 2;
    const r = size * 0.45;
    ctx.save();
    ctx.beginPath();
    ctx.arc(centre, centre, r, 0, TAU);
    ctx.clip();
    inset(ctx, tankFloor, { x: 0, y: 0, w: size, h: size });
    const drain = size * 0.15;
    inset(ctx, tankDrain, { x: centre - drain / 2, y: centre - drain / 2, w: drain, h: drain });
    ctx.lineCap = 'round';
    ctx.lineWidth = size * 0.005;
    for (let index = 0; index < 460; index++) {
      const angle = random() * TAU;
      const away = Math.sqrt(random()) * r * 0.94;
      if (away < drain * 0.6) continue;
      const x = centre + Math.cos(angle) * away;
      const y = centre + Math.sin(angle) * away;
      const heading = random() * TAU;
      const half = size * (0.006 + random() * 0.004);
      ctx.strokeStyle = rgba(YOUNG, 0.35 + random() * 0.35);
      ctx.beginPath();
      ctx.moveTo(x - Math.cos(heading) * half, y - Math.sin(heading) * half);
      ctx.lineTo(x + Math.cos(heading) * half, y + Math.sin(heading) * half);
      ctx.stroke();
    }
    // Where the wall curves up out of the light.
    const shade = ctx.createRadialGradient(centre, centre, r * 0.84, centre, centre, r);
    shade.addColorStop(0, rgba(WALL_SHADE, 0));
    shade.addColorStop(1, rgba(WALL_SHADE, 0.95));
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
    // The lip, and its outer edge.
    ctx.strokeStyle = rgba(WALL, 1);
    ctx.lineWidth = size * 0.04;
    ctx.beginPath();
    ctx.arc(centre, centre, r + size * 0.02, 0, TAU);
    ctx.stroke();
    ctx.strokeStyle = rgba(WALL_SHADE, 1);
    ctx.lineWidth = size * 0.005;
    ctx.beginPath();
    ctx.arc(centre, centre, r + size * 0.04, 0, TAU);
    ctx.stroke();
  },
};

/**
 * The pond, for the journal (T158): from above, a square of opaque green
 * inside its black banks, a paddle wheel in the middle of each side turning
 * the water round, and the gate through the lower bank a third of the way
 * along, as in the area.
 */
const placePond: Painter = {
  width: 512,
  height: 512,
  paint(ctx, size) {
    const random = seededRandom(1582);
    const bank = size * 0.09;
    const inner = size - bank * 2;
    // The banks, black plastic, creased where its sheets meet.
    ctx.fillStyle = rgba(LINER, 1);
    ctx.fillRect(0, 0, size, size);
    ctx.lineWidth = size * 0.004;
    for (let along = bank; along <= size - bank; along += inner / 6) {
      ctx.strokeStyle = rgba(LINER_SHEEN, 0.5 + random() * 0.3);
      for (const [x0, y0, x1, y1] of [
        [along, 0, along, bank],
        [along, size, along, size - bank],
        [0, along, bank, along],
        [size, along, size - bank, along],
      ] as const) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = rgba(SEAM, 1);
    ctx.strokeRect(bank, bank, inner, inner);
    // The water: opaque, a little lighter where the wheels stir it.
    ctx.fillStyle = rgba(POND_GREEN, 1);
    ctx.fillRect(bank, bank, inner, inner);
    ctx.save();
    ctx.beginPath();
    ctx.rect(bank, bank, inner, inner);
    ctx.clip();
    glow(ctx, size / 2, size / 2, inner * 0.3, mix(POND_GREEN, SLUDGE, 0.5), 0.45);
    // The wheels drive the water round clockwise: right along the top, down the right side.
    const wheel = { w: inner * 0.26, h: inner * 0.26 * (pondWheel.height / pondWheel.width) };
    for (const [x, y, turn] of [
      [size / 2, bank + wheel.h * 0.6, 0],
      [size - bank - wheel.h * 0.6, size / 2, Math.PI / 2],
      [size / 2, size - bank - wheel.h * 0.6, Math.PI],
      [bank + wheel.h * 0.6, size / 2, -Math.PI / 2],
    ] as const) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(turn);
      inset(ctx, pondWheel, { x: -wheel.w / 2, y: -wheel.h / 2, w: wheel.w, h: wheel.h });
      ctx.restore();
    }
    ctx.restore();
    // The gate through the lower bank.
    const gate = { x: size / 3, w: inner * 0.05 };
    ctx.fillStyle = rgba(GATE_CONCRETE, 1);
    ctx.fillRect(gate.x - gate.w, size - bank, gate.w * 2, bank);
    ctx.fillStyle = rgba(mix(POND_GREEN, CHANNEL_WATER, 0.5), 1);
    ctx.fillRect(gate.x - gate.w / 2, size - bank, gate.w, bank);
    ctx.fillStyle = rgba(WOOD, 1);
    ctx.fillRect(gate.x - gate.w / 2, size - bank * 0.55, gate.w, bank * 0.12);
  },
};

/** The gate, for the journal (T158): its passage, the screen across its mouth and the boards beyond, all in one. */
const placeGate: Painter = {
  width: GATE.width,
  height: GATE.height,
  paint(ctx, width, height) {
    const whole = { x: 0, y: 0, w: width, h: height };
    inset(ctx, pondGate, whole);
    inset(ctx, pondBoards, whole);
    inset(ctx, pondScreen, whole);
  },
};

/**
 * The postlarva of the hatchery (T191): the Drift's last shape, as clear as
 * there, with its edges drawn firmer so that it shows on a white floor. Its
 * limbs in four moments of one beat.
 */
const FARM_COAT: Coat = {
  glass: [216, 226, 226],
  limb: [122, 142, 150],
  edge: [138, 160, 168],
  line: [82, 104, 114],
  drawn: 0.75,
};
/** In the dim bag it is as clear as in the Drift. */
export const LARVA_BEATS = 4;
const beating = (name: string, coat?: Coat): Record<string, Painter> =>
  Object.fromEntries(
    Array.from({ length: LARVA_BEATS }, (_, beat) => [
      `${name}.${beat}`,
      lateLarva(beat / LARVA_BEATS, coat),
    ]),
  );

export const farmPainters: Record<string, Painter> = {
  ...beating('farm.larva.tank', FARM_COAT),
  ...beating('farm.larva.bag'),
  'farm.tank.floor': tankFloor,
  'farm.tank.rim': tankRim,
  'farm.tank.wall': tankWall,
  'farm.tank.drain': tankDrain,
  'farm.bag': bag,
  'farm.pond.liner': pondLiner,
  'farm.pond.murk': pondMurk,
  'farm.pond.bank': pondBank,
  'farm.pond.sludge': pondSludge,
  'farm.pond.wheel': pondWheel,
  'farm.pond.gate': pondGate,
  'farm.pond.boards': pondBoards,
  'farm.pond.screen': pondScreen,
  'farm.pond.net': pondNet,
  'farm.place.tank': placeTank,
  'farm.place.pond': placePond,
  'farm.place.gate': placeGate,
};
