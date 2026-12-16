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
  /** Its alpha before any flicker. */
  alpha: number;
  /** The moon's light, which shivers. */
  shiver: boolean;
}

/**
 * Light from above and how far the eye reaches. The dapple is a tile of
 * light patches, the size of the view, laid twice: each layer slides its own
 * way at its own size, and the second sways, so together they make a net that
 * keeps changing shape (section 11 of the plan). They only lighten. Where the
 * place has nights and sees the sky, the moon's bands are laid the same way,
 * over the night's indigo, and shown as the night deepens. Moonlight, here or
 * as a place's own dapple, shivers. The murk follows the shrimp, not the
 * world: centred on it and twice the size of the view, so it still covers the
 * screen when the camera is held at the area's edge and the shrimp is off
 * centre.
 */
export class WaterLight {
  private readonly dapples: DappleLayer[];
  private readonly moons: DappleLayer[];
  private readonly murk: Phaser.GameObjects.Image | null;
  private readonly strength: number;
  private readonly moonStrength: number;
  private time = 0;
  /** The day's share of the light, and the share a cloud takes away. */
  private level = 1;
  private shade = 0;
  /** How far into the night it is, 0 to 1. */
  private moonLevel = 0;

  /** `moon`: how much of the sky the place sees at night, 0 for none or no nights. */
  constructor(scene: Phaser.Scene, light: LightDef | undefined, moon = 0) {
    this.strength = light?.dappleStrength ?? 1;
    this.moonStrength = WATER_LIGHT.moon.strength * moon;
    const dapple = light?.dapple;
    this.dapples = dapple ? layers(scene, dapple, DEPTH.surfaceLight) : [];
    // Over the night's veil (at `mood + 1`), under the glowing plankton (`mood + 2`).
    this.moons = moon > 0 ? layers(scene, WATER_LIGHT.moon.key, DEPTH.mood + 1.5) : [];
    this.murk = light?.murk
      ? scene.add
          .image(0, 0, ensureTexture(scene, light.murk))
          .setDisplaySize(VIEW_W * 2, VIEW_H * 2)
          .setDepth(DEPTH.mood)
      : null;
    this.show();
  }

  /** How much of the dapple shows, against its usual strength: less at dusk, none at night. */
  setDappleLevel(level: number): void {
    if (level === this.level) return;
    this.level = level;
    this.show();
  }

  /** How far into the night it is, 0 to 1: the moon's light shows as much (T139). */
  setMoonLevel(level: number): void {
    if (Math.abs(level - this.moonLevel) < 0.004) return;
    this.moonLevel = level;
    this.show();
  }

  /** A cloud's shadow takes this share of the dapple away, 0 to 1 (section 11 of the plan). */
  setShade(share: number): void {
    if (Math.abs(share - this.shade) < 0.004) return;
    this.shade = share;
    this.show();
  }

  /** What the browser test reads: how strong the moon's light is now. */
  get moonlight(): number {
    return this.moons.length > 0 ? this.moonStrength * this.moonLevel : 0;
  }

  private show(): void {
    const level = this.level * (1 - this.shade);
    for (const layer of this.dapples) layer.alpha = this.strength * layer.share * level;
    for (const layer of this.moons) layer.alpha = this.moonStrength * layer.share * this.moonLevel;
    for (const layer of [...this.dapples, ...this.moons]) {
      layer.sprite.setAlpha(layer.alpha).setVisible(layer.alpha > 0.005);
    }
  }

  /** Lay the dapple over the view and centre the murk on the shrimp. */
  update(dt: number, viewLeft: number, viewTop: number, shrimpX: number, shrimpY: number): void {
    this.time += dt;
    const sway = WATER_LIGHT.sway;
    const shiver = WATER_LIGHT.moon.shiver;
    const turn = (rate: number, phase = 0) => Math.sin(this.time * rate * Math.PI * 2 + phase);
    for (const set of [this.dapples, this.moons]) {
      set.forEach((layer, index) => {
        if (!layer.sprite.visible) return;
        layer.slide.x += layer.drift.x * dt;
        layer.slide.y += layer.drift.y * dt;
        // The second layer swings a little as it slides: the light seems to breathe.
        const swing = index === 0 ? 0 : sway.reach * turn(sway.rate);
        let jumpX = 0;
        let jumpY = 0;
        if (layer.shiver) {
          // The moon's light trembles: two quick, uneven beats, each layer its own way.
          jumpX =
            shiver.reach *
            (0.6 * turn(shiver.rate, index) + 0.4 * turn(shiver.rate * 2.7, 1 + index));
          jumpY =
            shiver.reach *
            (0.6 * turn(shiver.rate * 1.3, 2 + index) + 0.4 * turn(shiver.rate * 3.1));
          const waver = 1 - shiver.flicker * 0.5 * (1 + turn(shiver.flickerRate, index * 2.1));
          layer.sprite.setAlpha(layer.alpha * waver);
        }
        const scale = layer.scale / IMAGE_SCALE;
        layer.sprite
          .setPosition(viewLeft, viewTop)
          .setTilePosition(
            (viewLeft - layer.slide.x - swing - jumpX) / scale,
            (viewTop - layer.slide.y + swing * 0.6 - jumpY) / scale,
          );
      });
    }
    this.murk?.setPosition(shrimpX, shrimpY);
  }
}

/** The two layers of one light picture, laid over the view at `depth`. */
function layers(scene: Phaser.Scene, key: string, depth: number): DappleLayer[] {
  return WATER_LIGHT.layers.map((layer) => ({
    sprite: scene.add
      .tileSprite(0, 0, VIEW_W + 4, VIEW_H + 4, ensureTexture(scene, key))
      .setOrigin(0)
      .setTileScale(layer.scale / IMAGE_SCALE)
      .setBlendMode(Phaser.BlendModes.SCREEN)
      .setDepth(depth),
    share: layer.share,
    scale: layer.scale,
    drift: layer.drift,
    slide: { x: 0, y: 0 },
    alpha: 0,
    shiver: key === WATER_LIGHT.moon.key,
  }));
}
