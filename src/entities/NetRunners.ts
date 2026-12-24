import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { Runner, Runners } from '../core/threat/runners';
import { ShrimpFrames } from '../systems/ShrimpFrames';

/** They swim over the bed, the rocks and the shrimp that walk. */
const SWIMS = DEPTH.midWater + 0.2;

/**
 * The shrimp that run ahead of the net, as pictures (doc 10, "The net"; D63,
 * T332). Each fades as the dust comes over it, and is not seen again.
 */
export class NetRunners {
  private readonly frames: ShrimpFrames;
  private readonly bodies: Phaser.GameObjects.Image[] = [];
  private readonly shadows: Phaser.GameObjects.Image[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bl: number,
  ) {
    this.frames = new ShrimpFrames(scene, 'net.runner', [
      { antennaLength: 1.1, eyeScale: 1.05 },
      { antennaLength: 1, eyeScale: 1.1, tint: 0xd8d2c0 },
    ]);
  }

  update(runners: Runners | null): void {
    const list: readonly Runner[] = runners?.list ?? [];
    list.forEach((one, index) => {
      const long = this.bl * one.size;
      const look = Math.round(one.size * 100) % 2;
      const { x: ox, y: oy } = this.frames.origin;
      this.shadow(index)
        .setVisible(true)
        .setPosition(one.x + 0.2 * this.bl, one.y + 0.28 * this.bl)
        .setDisplaySize(long * 1.2, long * 0.42)
        .setRotation(one.heading)
        .setAlpha(0.4 * one.seen);
      this.body(index)
        .setTexture(
          this.frames.key(look),
          this.frames.frame(one.mode === 'dart' ? 'flip' : 'swim', one.time * 1.6),
        )
        .setVisible(true)
        .setOrigin(ox, oy)
        .setPosition(one.x, one.y)
        .setScale(this.frames.scale(long))
        .setRotation(one.heading)
        .setAlpha(one.seen);
    });
    for (let index = list.length; index < this.bodies.length; index++) {
      this.bodies[index]?.setVisible(false);
      this.shadows[index]?.setVisible(false);
    }
  }

  private body(index: number): Phaser.GameObjects.Image {
    return (this.bodies[index] ??= this.scene.add
      .image(0, 0, this.frames.key(0))
      .setDepth(SWIMS + 0.1));
  }

  private shadow(index: number): Phaser.GameObjects.Image {
    return (this.shadows[index] ??= this.scene.add
      .image(0, 0, ensureTexture(this.scene, 'shadow.soft'))
      .setDepth(SWIMS));
  }

  destroy(): void {
    for (const image of [...this.bodies, ...this.shadows]) image.destroy();
  }
}
