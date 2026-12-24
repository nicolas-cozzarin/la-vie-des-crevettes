import type Phaser from 'phaser';
import { LOBSTER_JOINTS } from '../art/painters/reef';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { Arm, armLine } from '../core/coast/arm';
import { Gardener } from '../core/coast/gardener';
import { Lobster } from '../core/coast/lobster';
import type { Point } from '../core/movement/collision';
import { ARM, GARDENER, LOBSTER, SPINES } from '../data/tuning';
import type { CoverHandle, ViewRect } from './AreaLoader';

/** Points along the octopus's arm. */
const JOINTS = 30;

/** Whether a thing this wide shows in the view. */
export function seen(at: Point, reach: number, view: ViewRect): boolean {
  return (
    at.x > view.x - reach &&
    at.x < view.x + view.w + reach &&
    at.y > view.y - reach &&
    at.y < view.y + view.h + reach
  );
}

/** The gardener fish over its lawn, and its shadow on it (T226). */
export class GardenerView {
  readonly rule: Gardener;
  private readonly body: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    lawn: { x: number; y: number; r: number },
    private readonly bl: number,
    random: () => number,
  ) {
    this.rule = new Gardener(lawn, bl, GARDENER, random);
    this.shadow = scene.add
      .image(lawn.x, lawn.y, ensureTexture(scene, 'shadow.soft'))
      .setDisplaySize(1.2 * bl, 0.55 * bl)
      .setAlpha(0.4)
      .setDepth(DEPTH.bedAnimals - 1);
    this.body = scene.add
      .image(lawn.x, lawn.y, ensureTexture(scene, 'reef.gardener'))
      .setDepth(DEPTH.midWater + 1);
    const width = GARDENER.width * bl;
    this.body.setDisplaySize(width, (width * this.body.frame.height) / this.body.frame.width);
  }

  /** Returns whether it bumped the player on this step. */
  update(dt: number, player: Point, view: ViewRect): boolean {
    this.time += dt;
    const { rule, body, shadow, bl } = this;
    const bumped = rule.step(dt, player);
    const shows = seen(rule, bl * 2, view);
    body.setVisible(shows);
    shadow.setVisible(shows);
    if (shows) {
      // It wags as it goes, faster as it dashes.
      const wag = 0.07 * Math.sin(this.time * (rule.part === 'dashes' ? 26 : 8));
      body.setPosition(rule.x, rule.y).setRotation(rule.heading + wag);
      shadow.setPosition(rule.x + 0.12 * bl, rule.y + 0.24 * bl).setRotation(rule.heading);
    }
    return bumped;
  }
}

/** The octopus in its den: two eyes in the dark of it, and one arm that comes out to feel (T227). */
export class DenView {
  readonly rule: Arm;
  private readonly rope: Phaser.GameObjects.Rope;
  private readonly eyes: Phaser.GameObjects.Image;
  private time = 0;
  private stared = 0;
  /** What is left of the shrimp's jump from the last touch, in pixels a second. */
  readonly push = { x: 0, y: 0 };
  private readonly from = { x: 0, y: 0 };
  private since = Infinity;

  constructor(
    scene: Phaser.Scene,
    private readonly at: Point,
    private readonly bl: number,
  ) {
    this.rule = new Arm(at, bl, ARM);
    const key = ensureTexture(scene, 'octopus.arm');
    const points = Array.from({ length: JOINTS }, (_, index) => ({ x: index, y: 0 }));
    this.rope = scene.add
      .rope(0, 0, key, undefined, points, true)
      .setDepth(DEPTH.midWater + 2)
      .setVisible(false);
    const eyes = ensureTexture(scene, 'octopus.eyes');
    this.eyes = scene.add
      .image(at.x, at.y, eyes)
      .setDepth(DEPTH.groundObjects + 1)
      .setAlpha(0);
    const width = ARM.eyes * bl;
    this.eyes.setDisplaySize(width, (width * this.eyes.frame.height) / this.eyes.frame.width);
  }

  /** Returns whether the arm touched the player on this step. `gentle`: it stays in. */
  update(
    dt: number,
    player: Point & { tucked: boolean },
    gentle: boolean,
    view: ViewRect,
  ): boolean {
    const { rule, bl, at } = this;
    this.time += dt;
    this.since += dt;
    const away = Math.hypot(player.x - at.x, player.y - at.y) / bl;
    const touched = rule.step(dt, gentle ? { x: Infinity, y: Infinity, tucked: false } : player);
    if (touched) {
      // Away from the den, back into open water.
      const out = Math.max(1, away * bl);
      this.from.x = (player.x - at.x) / out;
      this.from.y = (player.y - at.y) / out;
      this.since = 0;
    }
    const felt = Math.max(0, 1 - this.since / ARM.shoved) * ARM.shove * bl;
    this.push.x = this.from.x * felt;
    this.push.y = this.from.y * felt;

    // Its eyes open on whoever comes by.
    this.stared += ((away <= ARM.wary ? 1 : 0) - this.stared) * Math.min(1, dt * 2.5);
    const shows = seen(at, (ARM.reach + 1) * bl, view);
    this.eyes.setVisible(shows && this.stared > 0.02).setAlpha(this.stared * 0.9);
    this.rope.setVisible(shows && rule.part !== 'home');
    if (this.rope.visible) {
      const whole = (ARM.reach + 0.6) * bl;
      const line = armLine(at, rule.tip, whole, this.time, ARM.winds * bl, JOINTS);
      const { points } = this.rope;
      // The picture's own height is the arm's width at its base.
      const scale = whole / this.rope.frame.width;
      this.rope.setScale(scale);
      line.forEach((point, index) => {
        const own = points[index];
        if (!own) return;
        own.x = point.x / scale;
        own.y = point.y / scale;
      });
      this.rope.setDirty();
    }
    return touched;
  }
}

/** The antennae of a spiny lobster. Its hole and the rest of it are a landmark of the place (T228). */
export class LobsterView {
  readonly rule = new Lobster(LOBSTER);
  private readonly images: readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image];
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly at: Point & { heading: number },
    private readonly bl: number,
  ) {
    const hole = scene.textures.getFrame(ensureTexture(scene, 'reef.lobster'));
    const key = ensureTexture(scene, 'reef.lobster.antenna');
    const scale = (LOBSTER.width * bl) / hole.width;
    const [cos, sin] = [Math.cos(at.heading), Math.sin(at.heading)];
    const antenna = (side: 'left' | 'right'): Phaser.GameObjects.Image => {
      const joint = LOBSTER_JOINTS[side];
      const [dx, dy] = [(joint.x - hole.width / 2) * scale, (joint.y - hole.height / 2) * scale];
      const image = scene.add
        .image(at.x + dx * cos - dy * sin, at.y + dx * sin + dy * cos, key)
        .setOrigin(0.012, 0.5)
        .setDepth(DEPTH.bedAnimals);
      const width = LOBSTER.antenna * bl;
      return image.setDisplaySize(width, (width * image.frame.height) / image.frame.width);
    };
    this.images = [antenna('left'), antenna('right')];
  }

  /** Returns how far the player is, in BL, when it begins to rasp on this step, and null when it does not. */
  update(dt: number, player: Point, hunted: boolean, view: ViewRect): number | null {
    const { at, bl, rule } = this;
    this.time += dt;
    const shows = seen(at, 6 * bl, view);
    for (const image of this.images) image.setVisible(shows);
    if (!shows) return null;
    const [dx, dy] = [player.x - at.x, player.y - at.y];
    const turn = Math.atan2(dy, dx) - at.heading;
    const toward = Math.atan2(Math.sin(turn), Math.cos(turn));
    const away = Math.hypot(dx, dy) / bl;
    const began = rule.step(dt, away, toward, hunted);
    // The bases saw against its head: a quick small shake.
    const shake = rule.rasping === null ? 0 : 0.045 * Math.sin(this.time * 70);
    rule.antennae.forEach((angle, side) => {
      this.images[side]?.setRotation(at.heading + angle + (side === 0 ? shake : -shake));
    });
    return began ? away : null;
  }
}

/** The long spines of an urchin lean toward whoever comes close (doc 17, "Life"). */
export function leanSpines(spines: readonly CoverHandle[], player: Point, bl: number): void {
  for (const { def, images } of spines) {
    const [dx, dy] = [player.x - def.x, player.y - def.y];
    const gap = Math.hypot(dx, dy);
    const near = Math.max(0, 1 - gap / (SPINES.from * bl));
    const lean = gap < 1 ? 0 : (near * Math.min(1, gap / (0.6 * bl)) * SPINES.lean * bl) / gap;
    for (const image of images) image.setPosition(def.x + dx * lean, def.y + dy * lean);
  }
}
