import Phaser from 'phaser';
import { imageFit } from '../art/fit';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { darkAt } from '../core/coast/cave';
import { Cucumber, type Round } from '../core/coast/cucumber';
import { outFrom, Sleeper } from '../core/coast/sleeper';
import type { Point } from '../core/movement/collision';
import type { CaveDef } from '../data/areas/types';
import { CAVE, CUCUMBER, PARROTFISH } from '../data/tuning';
import type { ViewRect } from './AreaLoader';
import { seen } from './ReefLife';

/**
 * The caves of the boulders (T230): the great rock over each, which clears
 * once the shrimp is under it, the dark ways in, and the dark round her.
 */
export class CavesView {
  /** How far under the rocks the shrimp is, 0 in the open to 1. */
  dark = 0;
  private readonly roofs: { cave: CaveDef; images: Phaser.GameObjects.Image[]; wide: number }[];
  private readonly veil: Phaser.GameObjects.Image;
  /** Daylight at each way out, as it is seen from inside. */
  private readonly daylight: Phaser.GameObjects.Image[];

  constructor(
    scene: Phaser.Scene,
    private readonly caves: readonly CaveDef[],
    private readonly bl: number,
  ) {
    this.roofs = caves.map((cave) => {
      const roof = scene.add
        .image(cave.x, cave.y, ensureTexture(scene, cave.image))
        .setRotation(cave.rotation ?? 0)
        .setDepth(DEPTH.cover + 3);
      const wide = (2 * (cave.r + CAVE.stone * CAVE.over)) / (imageFit(cave.image).fill ?? 1);
      roof.setDisplaySize(wide, (wide * roof.frame.height) / roof.frame.width);
      const mouths = cave.doors.map((angle) => {
        const mouth = scene.add
          .image(
            cave.x + Math.cos(angle) * cave.r,
            cave.y + Math.sin(angle) * cave.r,
            ensureTexture(scene, 'boulders.mouth'),
          )
          .setRotation(angle)
          // No light plays on it.
          .setDepth(DEPTH.surfaceLight + 1);
        const tall = CAVE.door * 1.2;
        return mouth.setDisplaySize((tall * mouth.frame.width) / mouth.frame.height, tall);
      });
      return { cave, images: [roof, ...mouths], wide };
    });
    // Over the veil of night, under the glow of the plankton.
    this.veil = scene.add
      .image(0, 0, ensureTexture(scene, 'boulders.dark'))
      .setDepth(DEPTH.mood + 1)
      .setVisible(false);
    this.daylight = caves.flatMap((cave) =>
      cave.doors.map((angle) =>
        scene.add
          .image(
            cave.x + Math.cos(angle) * (cave.r + 1.8 * bl),
            cave.y + Math.sin(angle) * (cave.r + 1.8 * bl),
            ensureTexture(scene, 'fx.glow'),
          )
          .setDisplaySize(CAVE.glow * bl, CAVE.glow * bl)
          .setTint(CAVE.daylight)
          .setBlendMode(Phaser.BlendModes.SCREEN)
          .setDepth(DEPTH.mood + 2)
          .setVisible(false),
      ),
    );
  }

  /** `night`: from dusk to dawn, when no light comes in either. */
  update(dt: number, player: Point, night: boolean, view: ViewRect): void {
    const under = darkAt(this.caves, player.x, player.y, CAVE.edge * this.bl);
    // The eye needs a moment, in and out.
    const step = dt / CAVE.adapts;
    this.dark += Math.max(-step, Math.min(step, under - this.dark));
    const { dark } = this;
    for (const { cave, images, wide } of this.roofs) {
      const shows = seen(cave, wide / 2, view);
      // Every roof clears together: rooms open into one another.
      const alpha = 1 - (1 - CAVE.left) * dark;
      for (const image of images) image.setVisible(shows).setAlpha(alpha);
    }
    for (const light of this.daylight) {
      const shows = !night && dark > 0.01 && seen(light, (CAVE.glow / 2) * this.bl, view);
      light.setVisible(shows).setAlpha(CAVE.shines * dark);
    }
    this.veil.setVisible(dark > 0.01);
    if (dark > 0.01) {
      this.veil
        .setPosition(player.x, player.y)
        .setDisplaySize(2.2 * view.w, 2.2 * view.w)
        .setAlpha(CAVE.veil * dark);
    }
  }
}

/** A sea cucumber on its round, and the string of clean sand behind it (T231). */
export class CucumberView {
  readonly rule: Cucumber;
  private readonly body: Phaser.GameObjects.Image;
  private readonly heaps: Phaser.GameObjects.Image[];
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    round: Round,
    private readonly bl: number,
  ) {
    this.rule = new Cucumber(round, bl, CUCUMBER);
    this.heaps = this.rule.trail.map(() =>
      scene.add
        .image(0, 0, ensureTexture(scene, 'boulders.sandString'))
        .setDepth(DEPTH.groundObjects + 1),
    );
    this.body = scene.add
      .image(0, 0, ensureTexture(scene, 'boulders.seaCucumber'))
      .setDepth(DEPTH.bedAnimals);
    this.lay();
  }

  /** Returns where the player must be moved to, out from over it. */
  update(dt: number, player: Point & { radiusPx: number }, view: ViewRect): Point | null {
    this.time += dt;
    if (this.rule.step(dt)) this.lay();
    const { rule, body, bl } = this;
    const shows = seen(rule, CUCUMBER.width * bl, view);
    body.setVisible(shows);
    if (!shows) return null;
    // It draws itself in and lets itself out as it goes.
    const width = CUCUMBER.width * bl * (1 + 0.035 * Math.sin((this.time * 2 * Math.PI) / 5));
    const tall = (CUCUMBER.width * bl * body.frame.height) / body.frame.width;
    body.setPosition(rule.x, rule.y).setRotation(rule.heading).setDisplaySize(width, tall);
    const { long, wide } = CUCUMBER.body;
    return outFrom(
      { x: rule.x, y: rule.y, heading: rule.heading, long: long * bl, wide: wide * bl },
      player,
      player.radiusPx,
    );
  }

  /** The heaps where they were left, the oldest nearly gone. */
  private lay(): void {
    const { trail } = this.rule;
    this.heaps.forEach((image, index) => {
      const at = trail[index];
      if (!at) return;
      const width = CUCUMBER.heap * this.bl;
      image
        .setPosition(at.x, at.y)
        .setRotation(Math.sin(at.x * 0.7 + at.y) * 1.4)
        .setDisplaySize(width, (width * image.frame.height) / image.frame.width)
        .setAlpha(1 - (index / trail.length) ** 2);
    });
  }
}

/** A parrotfish asleep in its bubble, from dusk to dawn. Nothing wakes it (T232). */
export class BubbleView {
  readonly rule: Sleeper;
  private readonly image: Phaser.GameObjects.Image;
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    readonly at: { x: number; y: number; heading: number },
    private readonly bl: number,
    dark: boolean,
  ) {
    this.rule = new Sleeper(dark);
    this.image = scene.add
      .image(at.x, at.y, ensureTexture(scene, 'boulders.parrotfish'))
      .setRotation(at.heading)
      .setDepth(DEPTH.midWater + 1);
  }

  /** Returns where the player must be moved to, out from the bubble. */
  update(
    dt: number,
    player: Point & { radiusPx: number },
    dark: boolean,
    view: ViewRect,
  ): Point | null {
    this.time += dt;
    const { bl, at, image } = this;
    this.rule.step(dark, seen(at, (PARROTFISH.width / 2) * bl, view));
    image.setVisible(this.rule.here);
    if (!this.rule.here) return null;
    // The bubble gives with its slow breath.
    const breath = Math.sin((this.time / PARROTFISH.breath) * 2 * Math.PI);
    const width = PARROTFISH.width * bl;
    const tall = (width * image.frame.height) / image.frame.width;
    image.setDisplaySize(width * (1 - 0.004 * breath), tall * (1 + 0.016 * breath));
    const { long, wide } = PARROTFISH.body;
    return outFrom({ ...at, long: long * bl, wide: wide * bl }, player, player.radiusPx);
  }
}
