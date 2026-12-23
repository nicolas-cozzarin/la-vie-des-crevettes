import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { seededRandom, seedOf } from '../core/random';
import { Blowhole } from '../core/world/blowhole';
import type { BlowholeDef } from '../data/areas/types';
import { BLOWHOLE } from '../data/tuning';

/**
 * The blowhole as it is drawn (T222): the worn hole in the rock, and at high
 * tide the froth of each burst, thrown up through the water and spreading at
 * the surface. The rule is in `core/world/blowhole`.
 */
export class BlowholeView {
  readonly rule: Blowhole;
  private readonly froth: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, def: BlowholeDef, areaId: string) {
    this.rule = new Blowhole(def, BLOWHOLE, seededRandom(seedOf(`${areaId}:blowhole`)));
    const hole = ensureTexture(scene, 'pools.blowhole');
    const frame = scene.textures.getFrame(hole);
    scene.add
      .image(def.x, def.y, hole)
      .setDisplaySize(def.width, (def.width * frame.height) / frame.width)
      .setDepth(DEPTH.groundObjects);
    const spray = ensureTexture(scene, 'fx.spray');
    this.froth = BLOWHOLE.froth.map(() =>
      scene.add
        .image(def.x, def.y, spray)
        .setDepth(DEPTH.surfaceLight - 1)
        .setVisible(false),
    );
  }

  /** One frame. Returns true when a burst begins. */
  update(dt: number, level: number, bodyLengthPx: number): boolean {
    const begins = this.rule.step(dt, level);
    const burst = this.rule.burst;
    this.froth.forEach((image, index) => {
      const layer = BLOWHOLE.froth[index];
      const t = burst === null || !layer ? 0 : (burst - layer.after) / (1 - layer.after);
      image.setVisible(t > 0);
      if (t <= 0 || !layer) return;
      // Out fast, then slower as it spreads, and thinning all the while.
      const spread = 1 - Math.pow(1 - t, 3);
      const size = layer.size * bodyLengthPx * (0.25 + 0.75 * spread);
      image
        .setDisplaySize(size, size)
        .setRotation(layer.turn + t * 0.25)
        .setAlpha(layer.alpha * Math.min(1, t * 8) * (1 - t));
    });
    return begins;
  }
}
