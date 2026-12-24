import Phaser from 'phaser';
import { IMAGE_SCALE, imageFit } from '../art/fit';
import { ROCK_FILL, SLAB_MARGIN } from '../art/painters/world';
import { makeStills, MID_WATER, OVER_COVER, STILL_REACH, type Stills } from '../art/stills';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config';
import type { Obstacle } from '../core/movement/collision';
import { overBed } from '../core/movement/openWater';
import { seededRandom } from '../core/random';
import type { CoverSpot } from '../core/world/cover';
import type {
  AreaDef,
  CoverDef,
  CreatureDef,
  FoodDef,
  LandmarkDef,
  NamedZone,
  SeaBedDef,
  WallDef,
} from '../data/areas/types';
import { CAMERA, COVER, MOLT, SEA, SHADE, SWAY, WORLD } from '../data/tuning';
import { LIVE_KINDS, THREAT_KINDS } from './Creatures';
import { SwayingGrass, type SwayingClump } from './Swaying';

/**
 * Builds a place from its data with Phaser objects: the bed, what lies on it,
 * the edges, the roots and stones, the animals as still pictures, and the
 * cover above the shrimp. The sizing rules are the ones the atelier follows
 * (`src/atelier/scene.ts`, and doc 14, "From data to picture").
 */

/** A picture of the world: most are images; seagrass, which sways, is a rope (T140). */
export type Picture = Phaser.GameObjects.Image | Phaser.GameObjects.Rope;

/** A cover as the game uses it: a spot to hide under, and what is drawn for it. */
export interface CoverHandle extends CoverSpot {
  id: string;
  def: CoverDef;
  /** Faded together while the player is beneath. */
  images: Picture[];
  /** A floating leaf's shadow on the bed. */
  shadow?: Phaser.GameObjects.Image;
  alpha: number;
}

/** A food patch as drawn: its data and its picture, which fades as it is eaten. */
export interface FoodHandle {
  def: FoodDef;
  image: Picture;
}

/** Something the shrimp can be curious about, with the pictures that get the pale rim. */
export interface RimSpot {
  /** The discovery it stands for, as `Discoverable.id`. */
  id: string;
  x: number;
  y: number;
  images: Picture[];
}

export interface LoadedArea {
  area: AreaDef;
  bodyLengthPx: number;
  /** Everything solid: obstacles, edge strips and blocks. */
  obstacles: Obstacle[];
  covers: CoverHandle[];
  foods: FoodHandle[];
  zones: NamedZone[];
  /** The foods, landmarks, obstacles, covers and still animals that have a journal entry, for the pale rim. */
  spots: RimSpot[];
  /** Keep the bed under the view. Call after the camera moves. */
  placeGround(view: ViewRect): void;
  /** Whether the bed lies under all of this rectangle, for the browser test. */
  bedUnder(view: Phaser.Geom.Rectangle): boolean;
  /** Fade the cover the player is under, move the drifting leaves, sway the seagrass. */
  update(
    dt: number,
    playerX: number,
    playerY: number,
    /** The molt from close (T325): what lies over her and over this point clears further, by `amount`. */
    clear?: { amount: number; x: number; y: number } | null,
  ): void;
  /** How far the seagrass has given way round the shrimp, 0 to 1, for the browser test. */
  readonly parted: number;
  /** The shade on the bed under the roots and ledges, to fade with the light (T147). */
  shades: Phaser.GameObjects.Image[];
}

/** The view, in design pixels, at the game's zoom. */
export const VIEW_W = GAME_WIDTH / CAMERA.zoom;
export const VIEW_H = GAME_HEIGHT / CAMERA.zoom;

/**
 * What the camera sees now, in the area's pixels, with a little to spare on
 * each side. Larger than `VIEW_W` by `VIEW_H` once the view has eased out
 * after a molt: what is laid over the view must be as large as this (T163).
 */
export interface ViewRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function loadArea(scene: Phaser.Scene, area: AreaDef): LoadedArea {
  const bl = area.bodyLengthPx ?? 110;
  const flip = (name: string): boolean => WORLD.mirror && imageFit(name).faces === true;
  const imageOf = (name: string) => scene.textures.get(ensureTexture(scene, name)).getSourceImage();
  const stills = makeStills((name) => imageOf(name) as HTMLCanvasElement);

  /** A picture centred on a point, `width` wide, as the atelier's `drawCentred`. */
  const centred = (
    name: string,
    x: number,
    y: number,
    width: number,
    depth: number,
    rotation = 0,
    alpha = 1,
  ): Phaser.GameObjects.Image => {
    const key = ensureTexture(scene, name);
    const frame = scene.textures.getFrame(key);
    return scene.add
      .image(x, y, key)
      .setDisplaySize(width, (width * frame.height) / frame.width)
      .setRotation(rotation)
      .setAlpha(alpha)
      .setFlipX(flip(name))
      .setDepth(depth);
  };
  /** As `centred`, but a rope along the picture's length, which can bend (T140). */
  const roped = (
    name: string,
    x: number,
    y: number,
    width: number,
    depth: number,
    rotation = 0,
  ): Phaser.GameObjects.Rope => {
    const key = ensureTexture(scene, name);
    const frame = scene.textures.getFrame(key);
    // Evenly along the picture's length, from its upstream end.
    const points = Array.from({ length: SWAY.points }, (_, index) => ({
      x: frame.width * (index / (SWAY.points - 1) - 0.5),
      y: 0,
    }));
    return scene.add
      .rope(x, y, key, undefined, points, true)
      .setScale(width / frame.width)
      .setRotation(rotation)
      .setDepth(depth);
  };
  const shadow = (
    x: number,
    y: number,
    w: number,
    h: number,
    alpha: number,
    depth: number,
    rotation = 0,
  ): Phaser.GameObjects.Image =>
    scene.add
      .image(x, y, ensureTexture(scene, 'shadow.soft'))
      .setDisplaySize(w, h)
      .setRotation(rotation)
      .setAlpha(alpha)
      .setDepth(depth);

  // 1. The bed: one repeating image the size of the view, slid as the view moves.
  const groundScale = 1 / IMAGE_SCALE;
  const ground = scene.add
    .tileSprite(0, 0, VIEW_W + 4, VIEW_H + 4, ensureTexture(scene, area.ground))
    .setOrigin(0)
    .setTileScale(groundScale)
    .setDepth(DEPTH.bed);

  // 2. A second ground, feathered into the first.
  (area.groundPatches ?? []).forEach((patch, index) => {
    const key = `patch.${area.id}.${index}.${WORLD.mirror ? 'm' : 'n'}`;
    if (!scene.textures.exists(key)) {
      const w = Math.round(patch.zone.w * IMAGE_SCALE);
      const h = Math.round(patch.zone.h * IMAGE_SCALE);
      const texture = scene.textures.createCanvas(key, w, h);
      if (!texture) throw new Error(`Could not create the image "${key}"`);
      const ctx = texture.context;
      // The pattern lines up with the world, as the bed does.
      const pattern = ctx.createPattern(imageOf(patch.image) as HTMLCanvasElement, 'repeat');
      if (pattern) {
        pattern.setTransform(
          new DOMMatrix().translate(-patch.zone.x * IMAGE_SCALE, -patch.zone.y * IMAGE_SCALE),
        );
        ctx.fillStyle = pattern;
      }
      ctx.fillRect(0, 0, w, h);
      ctx.globalCompositeOperation = 'destination-in';
      ctx.translate(w / 2, h / 2);
      ctx.scale(w / h, 1);
      const reach = h / 2;
      const feather = patch.feather * IMAGE_SCALE;
      const mask = ctx.createRadialGradient(0, 0, Math.max(0, reach - feather), 0, 0, reach);
      mask.addColorStop(0, 'rgba(0,0,0,1)');
      mask.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mask;
      ctx.fillRect(-reach * 4, -reach * 4, reach * 8, reach * 8);
      texture.refresh();
    }
    scene.add
      .image(patch.zone.x, patch.zone.y, key)
      .setOrigin(0)
      .setDisplaySize(patch.zone.w, patch.zone.h)
      .setDepth(DEPTH.bed + 0.5);
  });

  // 2b. Open water (T122): the deep's darker water, very large and soft; the bed only
  // where it lies, its sand fading into the water on each side inside the place.
  // The wash lies over the bed's fade too, so the two darken together.
  if (area.bed) drawSeaBed(scene, area.bed, area.size);
  for (const wash of area.washes ?? []) {
    centred(wash.image, wash.x, wash.y, wash.width, DEPTH.bed + 0.47);
  }

  // 3. Scatter. Same numbers, in the same order, as the atelier draws.
  for (const scatter of area.scatter) {
    const random = seededRandom(scatter.seed);
    const texture = ensureTexture(scene, scatter.image);
    for (let index = 0; index < scatter.count; index++) {
      const x = scatter.zone.x + random() * scatter.zone.w;
      const y = scatter.zone.y + random() * scatter.zone.h;
      const size = scatter.size[0] + random() * (scatter.size[1] - scatter.size[0]);
      const squash = 0.7 + random() * 0.3;
      const turn = random() * Math.PI * 2;
      const shade = 0.82 + random() * 0.18;
      scene.add
        .image(x, y, texture)
        .setDisplaySize(size, size * squash)
        .setRotation(turn)
        .setTint(Phaser.Display.Color.GetColor(255 * shade, 250 * shade, 238 * shade))
        .setDepth(DEPTH.bed + 1);
    }
  }

  // 4. Food and the landmarks that lie on the bed. Fuzz grows on the seagrass: it is drawn with its clump.
  const foods: FoodHandle[] = [];
  const spots: RimSpot[] = [];
  for (const food of area.food ?? []) {
    if (food.kind === 'seagrassFuzz') continue;
    const image = centred(
      `food.${food.kind}`,
      food.x,
      food.y,
      food.size,
      DEPTH.groundObjects,
      food.rotation,
    );
    foods.push({ def: food, image });
    spots.push({ id: `food.${food.kind}`, x: food.x, y: food.y, images: [image] });
  }
  for (const landmark of area.landmarks ?? []) {
    if (landmark.layer !== 'ground') continue;
    const turn = landmark.rotation ?? 0;
    shadow(
      landmark.x + 5,
      landmark.y + 8,
      landmark.width * 1.05,
      landmark.width * 0.5,
      0.35,
      DEPTH.groundObjects,
      turn,
    );
    const picture = centred(
      landmark.image,
      landmark.x,
      landmark.y,
      landmark.width,
      DEPTH.groundObjects,
      turn,
    );
    if (landmark.discovery) {
      spots.push({ id: landmark.discovery, x: landmark.x, y: landmark.y, images: [picture] });
    }
  }

  // 5. The edges, then what stands on the bed. A root clump may close the end of an edge strip.
  const obstacles: Obstacle[] = [];
  for (const wall of area.walls ?? []) {
    addWall(scene, area, wall);
    obstacles.push(wallRect(area, wall));
  }
  for (const obstacle of area.obstacles) {
    obstacles.push(obstacle);
    if (obstacle.shape === 'circle') {
      const fill = imageFit(obstacle.image).fill ?? ROCK_FILL;
      const size = (obstacle.r * 2) / fill;
      shadow(
        obstacle.x + obstacle.r * 0.2,
        obstacle.y + obstacle.r * 0.26,
        obstacle.r * 2.5,
        obstacle.r * 2.5,
        0.5,
        DEPTH.groundObjects,
      );
      const { x, y, discovery } = obstacle;
      const picture = centred(obstacle.image, x, y, size, DEPTH.groundObjects, obstacle.rotation);
      if (discovery) spots.push({ id: discovery, x, y, images: [picture] });
    } else {
      addSlab(scene, obstacle.image, obstacle, shadow);
    }
  }
  obstacles.push(...(area.blocks ?? []));

  // 6. Animals: on the bed, in mid-water, or over the cover with their shadows below.
  // Those that move are drawn by the creatures system instead.
  for (const creature of area.creatures ?? []) {
    if (LIVE_KINDS.has(creature.kind) || THREAT_KINDS.has(creature.kind)) continue;
    let body: Phaser.GameObjects.Image;
    if (OVER_COVER.has(creature.kind)) {
      addStill(scene, area, creature, bl, DEPTH.midWater, stills, 'shadow');
      body = addStill(scene, area, creature, bl, DEPTH.overCover, stills, 'body');
    } else {
      const depth = MID_WATER.has(creature.kind) ? DEPTH.midWater : DEPTH.bedAnimals;
      body = addStill(scene, area, creature, bl, depth, stills, 'body');
    }
    spots.push({ id: `creature.${creature.kind}`, x: creature.x, y: creature.y, images: [body] });
  }

  // 7. Cover, above the shrimp. A floating leaf throws its shadow on what lies below.
  for (const landmark of area.landmarks ?? []) {
    if (landmark.layer !== 'cover') continue;
    const picture = centred(
      landmark.image,
      landmark.x,
      landmark.y,
      landmark.width,
      DEPTH.cover,
      landmark.rotation,
    );
    if (landmark.discovery) {
      spots.push({ id: landmark.discovery, x: landmark.x, y: landmark.y, images: [picture] });
    }
  }
  // Floating at the surface: above everything in the water, its shadow below where the bed is.
  const floating: {
    def: LandmarkDef;
    x: number;
    y: number;
    image: Phaser.GameObjects.Image;
    shade: Phaser.GameObjects.Image;
  }[] = [];
  for (const landmark of area.landmarks ?? []) {
    if (landmark.layer !== 'surface') continue;
    const turn = landmark.rotation ?? 0;
    const shade = shadow(
      landmark.x + 0.6 * bl,
      landmark.y + 0.8 * bl,
      landmark.width * 1.1,
      landmark.width * 0.55,
      0,
      DEPTH.bed + 2,
      turn,
    );
    const image = centred(
      landmark.image,
      landmark.x,
      landmark.y,
      landmark.width,
      DEPTH.surfaceLight - 1,
      turn,
    ).setAlpha(SEA.floating.alpha);
    floating.push({ def: landmark, x: landmark.x, y: landmark.y, image, shade });
  }

  const covers: CoverHandle[] = [];
  const swaying: SwayingClump[] = [];
  const shades: Phaser.GameObjects.Image[] = [];
  const shaded: readonly string[] = SHADE.kinds;
  for (const cover of area.cover ?? []) {
    const images: Picture[] = [];
    // Under roots and ledges the bed lies in deep shade, over the food and under the animals (T147).
    if (shaded.includes(cover.kind)) {
      const across = cover.r * SHADE.size;
      shades.push(
        shadow(
          cover.x + cover.r * SHADE.offset.x,
          cover.y + cover.r * SHADE.offset.y,
          across,
          across,
          SHADE.alpha,
          DEPTH.groundObjects + 1,
        ),
      );
    }
    let leafShadow: Phaser.GameObjects.Image | undefined;
    if (cover.image) {
      const width = cover.width ?? (cover.r * 2) / (imageFit(cover.image).fill ?? 1);
      const turn = cover.rotation ?? 0;
      if (cover.kind === 'leaf') {
        leafShadow = shadow(
          cover.x + 0.3 * bl,
          cover.y + 0.4 * bl,
          width * 0.98,
          width * 0.5,
          0.5,
          DEPTH.cover - 1,
          turn,
        );
      }
      // Seagrass sways and parts, and the fuzz on it with it (T140).
      const sways = cover.kind === 'seagrass' && !flip(cover.image);
      const ropes: Phaser.GameObjects.Rope[] = [];
      const picture = (name: string, size: number, rotation: number | undefined): Picture => {
        if (!sways) return centred(name, cover.x, cover.y, size, DEPTH.cover, rotation);
        const rope = roped(name, cover.x, cover.y, size, DEPTH.cover, rotation);
        ropes.push(rope);
        return rope;
      };
      images.push(picture(cover.image, width, turn));
      for (const food of area.food ?? []) {
        if (food.kind !== 'seagrassFuzz' || food.x !== cover.x || food.y !== cover.y) continue;
        const image = picture('food.seagrassFuzz', food.size, food.rotation);
        images.push(image);
        foods.push({ def: food, image });
        spots.push({ id: 'food.seagrassFuzz', x: food.x, y: food.y, images: [image] });
      }
      if (ropes.length > 0) {
        swaying.push({ ropes, x: cover.x, y: cover.y, turn, width, r: cover.r });
      }
    }
    if (cover.discovery && images.length > 0) {
      spots.push({ id: cover.discovery, x: cover.x, y: cover.y, images: images.slice(0, 1) });
    }
    covers.push({
      id: cover.id,
      def: cover,
      x: cover.x,
      y: cover.y,
      r: cover.r,
      images,
      shadow: leafShadow,
      alpha: 1,
    });
  }

  const fadeRate = (1 - COVER.fadedAlpha) / COVER.fadeTime;
  const grass = swaying.length > 0 ? new SwayingGrass(swaying) : null;

  return {
    area,
    bodyLengthPx: bl,
    obstacles,
    covers,
    foods,
    zones: area.zones ?? [],
    spots,
    placeGround({ x, y, w, h }) {
      if (ground.width !== w || ground.height !== h) ground.setSize(w, h);
      ground.setPosition(x, y).setTilePosition(x / groundScale, y / groundScale);
    },
    bedUnder: (view) => Phaser.Geom.Rectangle.ContainsRect(ground.getBounds(), view),
    update(dt, playerX, playerY, clear = null) {
      for (const one of floating) {
        const drift = one.def.drift;
        if (drift) {
          const within = drift.within;
          one.x = wrap(one.x + drift.x * dt, within.x, within.x + within.w);
          one.y = wrap(one.y + drift.y * dt, within.y, within.y + within.h);
          one.image.setPosition(one.x, one.y);
        }
        const sx = one.x + 0.6 * bl;
        const sy = one.y + 0.8 * bl;
        one.shade.setPosition(sx, sy).setAlpha(SEA.floating.shadow * overBed(area.bed, sx, sy));
      }
      for (const cover of covers) {
        const drift = cover.def.drift;
        if (drift) {
          const within = drift.within;
          cover.x = wrap(cover.x + drift.x * dt, within.x, within.x + within.w);
          cover.y = wrap(cover.y + drift.y * dt, within.y, within.y + within.h);
          for (const image of cover.images) image.setPosition(cover.x, cover.y);
          cover.shadow?.setPosition(cover.x + 0.3 * bl, cover.y + 0.4 * bl);
        }
        const over = (x: number, y: number) => Math.hypot(x - cover.x, y - cover.y) < cover.r;
        const beneath = over(playerX, playerY) || (clear !== null && over(clear.x, clear.y));
        const faded =
          COVER.fadedAlpha + (MOLT.near.cover - COVER.fadedAlpha) * (clear?.amount ?? 0);
        const target = beneath ? faded : 1;
        if (cover.alpha !== target) {
          const step = fadeRate * dt;
          cover.alpha =
            cover.alpha < target
              ? Math.min(target, cover.alpha + step)
              : Math.max(target, cover.alpha - step);
          for (const image of cover.images) image.setAlpha(cover.alpha);
        }
      }
      grass?.update(dt, scene.cameras.main.worldView, { x: playerX, y: playerY });
    },
    shades,
    get parted() {
      return grass?.parted ?? 0;
    },
  };
}

/**
 * The bed under open water: its picture tiled over the bed's zone and the
 * fade beyond it, and over the fade a band of the water's colour, clear at
 * the bed's edge and full at the fade's end.
 */
function drawSeaBed(scene: Phaser.Scene, bed: SeaBedDef, size: { w: number; h: number }): void {
  const { fade } = bed;
  // With lobes it may lie anywhere: it is laid everywhere, and the water over it.
  const zone = bed.lobes ? { x: 0, y: 0, ...size } : bed.zone;
  const left = zone.x > 0 ? Math.max(0, zone.x - fade) : zone.x;
  const top = zone.y > 0 ? Math.max(0, zone.y - fade) : zone.y;
  const right =
    zone.x + zone.w < size.w ? Math.min(size.w, zone.x + zone.w + fade) : zone.x + zone.w;
  const bottom =
    zone.y + zone.h < size.h ? Math.min(size.h, zone.y + zone.h + fade) : zone.y + zone.h;
  scene.add
    .tileSprite(left, top, right - left, bottom - top, ensureTexture(scene, bed.image))
    .setOrigin(0)
    .setTileScale(1 / IMAGE_SCALE)
    .setTilePosition(left * IMAGE_SCALE, top * IMAGE_SCALE)
    .setDepth(DEPTH.bed + 0.4);
  if (bed.lobes) {
    drawRim(scene, bed, size);
    return;
  }
  const key = `fade.${bed.water}`;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, 256, 4);
    if (!texture) throw new Error(`Could not create the image "${key}"`);
    const ctx = texture.context;
    const fill = ctx.createLinearGradient(0, 0, 256, 0);
    fill.addColorStop(0, `${bed.water}00`);
    fill.addColorStop(1, `${bed.water}ff`);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, 256, 4);
    texture.refresh();
  }
  // Each band runs from the bed's edge outward: clear there, the water's colour at its end.
  const band = (x: number, y: number, length: number, across: number, turn: number): void => {
    scene.add
      .image(x, y, key)
      .setOrigin(0, 0.5)
      .setDisplaySize(length, across)
      .setRotation(turn)
      .setDepth(DEPTH.bed + 0.45);
  };
  const midY = zone.y + zone.h / 2;
  const midX = zone.x + zone.w / 2;
  if (zone.x - left > 0) band(zone.x, midY, zone.x - left, bottom - top, Math.PI);
  if (right - (zone.x + zone.w) > 0)
    band(zone.x + zone.w, midY, right - zone.x - zone.w, bottom - top, 0);
  if (zone.y - top > 0) band(midX, zone.y, zone.y - top, right - left, -Math.PI / 2);
  if (bottom - (zone.y + zone.h) > 0)
    band(midX, zone.y + zone.h, bottom - zone.y - zone.h, right - left, Math.PI / 2);
}

/** World pixels to one of the rim's picture. It is all soft edges, so it can be coarse. */
const RIM_GRAIN = 20;

/** The red, green and blue of a colour written `#RRGGBB`. */
function rgbOf(color: string): readonly number[] {
  return [1, 3, 5].map((at) => Number.parseInt(color.slice(at, at + 2), 16));
}

/**
 * The water over a bed with a rim of its own shape (T233): clear over the
 * bed, the dark of the rock where it falls away, and then the water's colour.
 */
function drawRim(scene: Phaser.Scene, bed: SeaBedDef, size: { w: number; h: number }): void {
  const key = `rim.${bed.water}.${size.w}.${bed.zone.x}`;
  if (!scene.textures.exists(key)) {
    const w = Math.ceil(size.w / RIM_GRAIN);
    const h = Math.ceil(size.h / RIM_GRAIN);
    const texture = scene.textures.createCanvas(key, w, h);
    if (!texture) throw new Error(`Could not create the image "${key}"`);
    const water = rgbOf(bed.water);
    const cliff = rgbOf(bed.cliff ?? bed.water);
    const picture = texture.context.createImageData(w, h);
    const ease = (from: number, to: number, value: number): number => {
      const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
      return t * t * (3 - 2 * t);
    };
    for (let row = 0; row < h; row++) {
      for (let column = 0; column < w; column++) {
        const gone = 1 - overBed(bed, (column + 0.5) * RIM_GRAIN, (row + 0.5) * RIM_GRAIN);
        const deep = ease(0.35, 1, gone);
        const at = (row * w + column) * 4;
        for (let index = 0; index < 3; index++) {
          const [from = 0, to = 0] = [cliff[index], water[index]];
          picture.data[at + index] = from + (to - from) * deep;
        }
        picture.data[at + 3] = 255 * ease(0, 0.55, gone);
      }
    }
    texture.context.putImageData(picture, 0, 0);
    texture.refresh();
  }
  scene.add
    .image(0, 0, key)
    .setOrigin(0)
    .setDisplaySize(size.w, size.h)
    .setDepth(DEPTH.bed + 0.45);
}

function wrap(value: number, min: number, max: number): number {
  const span = max - min;
  if (span <= 0) return value;
  return ((((value - min) % span) + span) % span) + min;
}

/** The solid part of an edge strip, for collision: `depth` thick along its edge. */
export function wallRect(area: AreaDef, wall: WallDef): Obstacle {
  const { w, h } = area.size;
  const length = wall.to - wall.from;
  switch (wall.side) {
    case 'top':
      return { shape: 'rect', x: wall.from, y: 0, w: length, h: wall.depth };
    case 'bottom':
      return { shape: 'rect', x: wall.from, y: h - wall.depth, w: length, h: wall.depth };
    case 'left':
      return { shape: 'rect', x: 0, y: wall.from, w: wall.depth, h: length };
    case 'right':
      return { shape: 'rect', x: w - wall.depth, y: wall.from, w: wall.depth, h: length };
  }
}

/**
 * An edge strip: its picture repeats along the edge with the solid part toward
 * the outside. The picture is turned so that "along the edge" is its x and
 * "into the area" its y, as the atelier's `drawWall` does.
 */
function addWall(scene: Phaser.Scene, area: AreaDef, wall: WallDef): void {
  const key = ensureTexture(scene, wall.image);
  const frame = scene.textures.getFrame(key);
  const solid = imageFit(wall.image).solid ?? 0.5;
  const scale = wall.depth / (solid * frame.height);
  // Two pixels short: the picture repeats, and its dark top would show as a thin line at its clear end.
  const thick = (frame.height - 2) * scale;
  const { w, h } = area.size;
  const horizontal = wall.side === 'top' || wall.side === 'bottom';
  const length = horizontal ? w : h;
  // After turning, a strip that ran from `from` to `to` runs the other way on two sides.
  const flipped = wall.side === 'bottom' || wall.side === 'left';
  const start = flipped ? length - wall.to : wall.from;
  const end = flipped ? length - wall.from : wall.to;
  const piece = (from: number, to: number, first = 1, last = 1): void => {
    const at = {
      top: { x: from, y: 0, rotation: 0 },
      bottom: { x: w - from, y: h, rotation: Math.PI },
      left: { x: 0, y: h - from, rotation: -Math.PI / 2 },
      right: { x: w, y: from, rotation: Math.PI / 2 },
    }[wall.side];
    scene.add
      .tileSprite(at.x, at.y, to - from, thick, key)
      .setOrigin(0)
      .setRotation(at.rotation)
      .setTileScale(scale)
      // The pattern starts at the edge's own start, not at the strip's.
      .setTilePosition(from / scale, 0)
      .setAlpha(first, last, first, last)
      .setDepth(DEPTH.groundObjects);
  };
  const fade = wall.fades ?? 0;
  piece(start + fade, end - fade);
  if (fade > 0) {
    piece(start, start + fade, 0, 1);
    piece(end - fade, end, 1, 0);
  }
}

/** A stone slab: a rectangle obstacle, as the sand flat has. */
function addSlab(
  scene: Phaser.Scene,
  image: string,
  obstacle: Extract<Obstacle, { shape: 'rect' }>,
  shadow: (x: number, y: number, w: number, h: number, alpha: number, depth: number) => unknown,
): void {
  const key = ensureTexture(scene, image);
  const centerX = obstacle.x + obstacle.w / 2;
  const centerY = obstacle.y + obstacle.h / 2;
  const upright = obstacle.h > obstacle.w;
  const long = Math.max(obstacle.w, obstacle.h);
  const short = Math.min(obstacle.w, obstacle.h);
  const frame = scene.textures.getFrame(key);
  // The stone fills its image except for a margin left for its soft edge.
  const scaleX = long / (frame.width - SLAB_MARGIN * 2);
  const scaleY = short / (frame.height - SLAB_MARGIN * 2);
  shadow(
    centerX + 10,
    centerY + 14,
    obstacle.w * 1.25,
    obstacle.h * 1.25,
    0.38,
    DEPTH.groundObjects,
  );
  scene.add
    .image(centerX, centerY, key)
    .setScale(scaleX, scaleY)
    .setRotation(upright ? Math.PI / 2 : 0)
    .setDepth(DEPTH.groundObjects);
}

/**
 * An animal as a still picture: drawn once into its own texture with the
 * atelier's code, then placed. The ones that move are not drawn here (step 6).
 */
function addStill(
  scene: Phaser.Scene,
  area: AreaDef,
  creature: CreatureDef,
  bl: number,
  depth: number,
  stills: Stills,
  part: 'body' | 'shadow',
): Phaser.GameObjects.Image {
  const reach = STILL_REACH[creature.kind] * bl;
  const key = `still.${area.id}.${creature.id}.${part}.${WORLD.mirror ? 'm' : 'n'}`;
  if (!scene.textures.exists(key)) {
    const size = Math.ceil(2 * reach * IMAGE_SCALE);
    const texture = scene.textures.createCanvas(key, size, size);
    if (!texture) throw new Error(`Could not create the image "${key}"`);
    const ctx = texture.context;
    ctx.scale(IMAGE_SCALE, IMAGE_SCALE);
    ctx.translate(reach - creature.x, reach - creature.y);
    if (part === 'shadow') stills.swimmerShadow(ctx, creature, bl);
    else stills.drawCreature(ctx, creature, bl);
    texture.refresh();
  }
  return scene.add
    .image(creature.x, creature.y, key)
    .setDisplaySize(2 * reach, 2 * reach)
    .setDepth(depth);
}
