import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';

/** One ring of froth in a burst: when it starts, how wide it grows (BL), how strong and how it lies. */
export interface FrothLayer {
  after: number;
  size: number;
  alpha: number;
  turn: number;
}

/**
 * Froth thrown up through the water, spreading at the surface: the blowhole's
 * bursts and the pelican's strike (T222, T225).
 */
export class Froth {
  private readonly rings: Phaser.GameObjects.Image[];

  constructor(
    scene: Phaser.Scene,
    private readonly layers: readonly FrothLayer[],
  ) {
    const spray = ensureTexture(scene, 'fx.spray');
    this.rings = layers.map(() =>
      scene.add
        .image(0, 0, spray)
        .setDepth(DEPTH.surfaceLight - 1)
        .setVisible(false),
    );
  }

  /** Draws it at a point. `burst` is how far into the burst it is, 0 to 1, or null for none. */
  draw(at: { x: number; y: number }, burst: number | null, bodyLengthPx: number): void {
    this.rings.forEach((image, index) => {
      const layer = this.layers[index];
      const t = burst === null || !layer ? 0 : (burst - layer.after) / (1 - layer.after);
      image.setVisible(t > 0);
      if (t <= 0 || !layer) return;
      // Out fast, then slower as it spreads, and thinning all the while.
      const spread = 1 - Math.pow(1 - t, 3);
      const size = layer.size * bodyLengthPx * (0.25 + 0.75 * spread);
      image
        .setPosition(at.x, at.y)
        .setDisplaySize(size, size)
        .setRotation(layer.turn + t * 0.25)
        .setAlpha(layer.alpha * Math.min(1, t * 8) * (1 - t));
    });
  }
}
