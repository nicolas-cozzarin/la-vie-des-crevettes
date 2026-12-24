import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { AIM_ARROW } from '../data/tuning';

interface Point {
  x: number;
  y: number;
}

/**
 * The arrow beside the shrimp that shows the way to the story's aim, once the
 * player has gone a while without getting nearer (doc 12, "The aim"; T304).
 */
export class WayArrow {
  private readonly image: Phaser.GameObjects.Image;
  private alpha = 0;
  private time = 0;
  private toward = 0;

  constructor(scene: Phaser.Scene) {
    this.image = scene.add
      .image(0, 0, ensureTexture(scene, 'fx.way'))
      .setDepth(DEPTH.mood + 1)
      .setVisible(false);
  }

  /** Whether it can be seen, for the browser test. */
  get visible(): boolean {
    return this.image.visible;
  }

  /** Once a frame. `to`: where to go, or null to let it fade. `still`: with reduced motion. */
  update(dt: number, from: Point, to: Point | null, dark: number, still: boolean): void {
    const { size, away, sway, swayTime, alpha, fade } = AIM_ARROW;
    this.time += dt;
    this.alpha = Phaser.Math.Clamp(this.alpha + ((to ? 1 : -1) * dt) / fade, 0, 1);
    if (to) this.toward = Math.atan2(to.y - from.y, to.x - from.x);
    const push = still ? 0 : sway * Math.sin((this.time * Math.PI * 2) / swayTime);
    this.image
      .setVisible(this.alpha > 0)
      .setPosition(
        from.x + Math.cos(this.toward) * (away + push),
        from.y + Math.sin(this.toward) * (away + push),
      )
      .setDisplaySize(size, size * (this.image.height / this.image.width))
      .setRotation(this.toward)
      .setAlpha(this.alpha * alpha * (1 - dark));
  }

  destroy(): void {
    this.image.destroy();
  }
}
