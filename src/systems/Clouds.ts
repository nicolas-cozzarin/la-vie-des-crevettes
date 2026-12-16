import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { CloudShadows, type Cloud } from '../core/world/clouds';
import { seededRandom, seedOf } from '../core/random';
import type { AreaDef } from '../data/areas/types';
import { CLOUDS } from '../data/tuning';

/**
 * Cloud shadows over the bed (section 11 of the plan, "Water that moves"),
 * where the place is open to the sky. Each is `fx.cloud`, stretched to its
 * cloud and laid along the wind, over the light on the bed. Only seen.
 */
export class Clouds {
  private readonly shadows: CloudShadows;
  private readonly images = new Map<Cloud, Phaser.GameObjects.Image>();
  private readonly key: string;

  constructor(
    private readonly scene: Phaser.Scene,
    area: AreaDef,
    private readonly strength: number,
  ) {
    this.shadows = new CloudShadows(CLOUDS, seededRandom(seedOf(`${area.id}.clouds`)));
    this.key = ensureTexture(scene, 'fx.cloud');
  }

  /**
   * `sky`: a new cloud may come. `light`: how much daylight there is, 0 to 1,
   * which the shadows fade with. Returns how much shadow lies on `at`.
   */
  update(
    dt: number,
    view: Phaser.Geom.Rectangle,
    sky: boolean,
    light: number,
    at: { x: number; y: number },
  ): number {
    this.shadows.step(dt, sky, { x: view.x, y: view.y, w: view.width, h: view.height });
    for (const [cloud, image] of this.images) {
      if (this.shadows.clouds.includes(cloud)) continue;
      image.destroy();
      this.images.delete(cloud);
    }
    for (const cloud of this.shadows.clouds) {
      let image = this.images.get(cloud);
      if (!image) {
        image = this.scene.add
          .image(0, 0, this.key)
          .setDepth(DEPTH.surfaceLight + 1)
          .setRotation(CLOUDS.heading);
        this.images.set(cloud, image);
      }
      image
        .setPosition(cloud.x, cloud.y)
        .setDisplaySize(cloud.length, cloud.width)
        .setAlpha(CLOUDS.alpha * this.strength * light);
    }
    return this.shadows.coverAt(at.x, at.y) * this.strength * light;
  }

  /** How many clouds are passing now. */
  get count(): number {
    return this.shadows.clouds.length;
  }
}
