import Phaser from 'phaser';
import { IMAGE_SCALE } from '../art/fit';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { LightDef } from '../data/areas/types';
import { WATER_LIGHT } from '../data/tuning';
import { VIEW_H, VIEW_W } from './AreaLoader';

/** One layer of the light patches, and how far it has slid. */
interface DappleLayer {
  sprite: Phaser.GameObjects.TileSprite;
  share: number;
  scale: number;
  drift: { x: number; y: number };
  slide: { x: number; y: number };
}

/**
 * Light from above and how far the eye reaches. The dapple is a tile of
 * light patches, the size of the view, laid twice: each layer slides its own
 * way at its own size, and the second sways, so together they make a net that
 * keeps changing shape (section 11 of the plan). They only lighten. The murk
 * follows the shrimp, not the world: centred on it and twice the size of the
 * view, so it still covers the screen when the camera is held at the area's
 * edge and the shrimp is off centre.
 */
export class WaterLight {
  private readonly dapples: DappleLayer[];
  private readonly murk: Phaser.GameObjects.Image | null;
  private readonly strength: number;
  private time = 0;
  /** The day's share of the light, and the share a cloud takes away. */
  private level = 1;
  private shade = 0;

  constructor(scene: Phaser.Scene, light: LightDef | undefined) {
    this.strength = light?.dappleStrength ?? 1;
    const dapple = light?.dapple;
    this.dapples = dapple
      ? WATER_LIGHT.layers.map((layer) => ({
          sprite: scene.add
            .tileSprite(0, 0, VIEW_W + 4, VIEW_H + 4, ensureTexture(scene, dapple))
            .setOrigin(0)
            .setTileScale(layer.scale / IMAGE_SCALE)
            .setBlendMode(Phaser.BlendModes.SCREEN)
            .setAlpha(this.strength * layer.share)
            .setDepth(DEPTH.surfaceLight),
          share: layer.share,
          scale: layer.scale,
          drift: layer.drift,
          slide: { x: 0, y: 0 },
        }))
      : [];
    this.murk = light?.murk
      ? scene.add
          .image(0, 0, ensureTexture(scene, light.murk))
          .setDisplaySize(VIEW_W * 2, VIEW_H * 2)
          .setDepth(DEPTH.mood)
      : null;
  }

  /** How much of the dapple shows, against its usual strength: less at dusk, none at night. */
  setDappleLevel(level: number): void {
    this.level = level;
    this.show();
  }

  /** A cloud's shadow takes this share of the dapple away, 0 to 1 (section 11 of the plan). */
  setShade(share: number): void {
    if (Math.abs(share - this.shade) < 0.004) return;
    this.shade = share;
    this.show();
  }

  private show(): void {
    const level = this.level * (1 - this.shade);
    for (const layer of this.dapples) {
      layer.sprite.setAlpha(this.strength * layer.share * level).setVisible(level > 0.005);
    }
  }

  /** Lay the dapple over the view and centre the murk on the shrimp. */
  update(dt: number, viewLeft: number, viewTop: number, shrimpX: number, shrimpY: number): void {
    this.time += dt;
    const sway = WATER_LIGHT.sway;
    this.dapples.forEach((layer, index) => {
      layer.slide.x += layer.drift.x * dt;
      layer.slide.y += layer.drift.y * dt;
      // The second layer swings a little as it slides: the light seems to breathe.
      const swing = index === 0 ? 0 : sway.reach * Math.sin(this.time * sway.rate * Math.PI * 2);
      const scale = layer.scale / IMAGE_SCALE;
      layer.sprite
        .setPosition(viewLeft, viewTop)
        .setTilePosition(
          (viewLeft - layer.slide.x - swing) / scale,
          (viewTop - layer.slide.y + swing * 0.6) / scale,
        );
    });
    this.murk?.setPosition(shrimpX, shrimpY);
  }
}
