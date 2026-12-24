import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { currentAt, type Current } from '../core/movement/currents';
import { seededRandom, seedOf } from '../core/random';
import { SiltField, type SiltShrimp } from '../core/world/silt';
import type { AreaDef } from '../data/areas/types';
import { SILT } from '../data/tuning';

/**
 * Silt stirred from the bed by the shrimp (section 11 of the plan; T141):
 * the sand volcano's puff, in the colour of this place's silt, over the bed
 * and under everything that stands or moves on it.
 */
export class Silt {
  private readonly field: SiltField;
  private readonly images: Phaser.GameObjects.Image[];
  private readonly currents: readonly Current[];

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly bl: number,
    private readonly silt: { strength: number; tint: number },
  ) {
    this.currents = area.currents ?? [];
    this.field = new SiltField(SILT, bl, seededRandom(seedOf(`${area.id}.silt`)));
    const key = ensureTexture(scene, 'fx.sandPuff');
    this.images = Array.from({ length: SILT.most }, () =>
      scene.add
        .image(0, 0, key)
        .setDepth(DEPTH.groundObjects + 1)
        .setTint(silt.tint)
        .setVisible(false),
    );
  }

  /** `rushing`: where something large rushes over the bed, as the hunting fish on a charge, or null. */
  update(dt: number, shrimp: SiltShrimp, rushing: { x: number; y: number } | null = null): void {
    this.field.wash(rushing);
    this.field.step(dt, shrimp, (x, y) => currentAt(this.currents, x, y));
    this.images.forEach((image, index) => {
      const puff = this.field.puffs[index];
      if (!puff) {
        if (image.visible) image.setVisible(false);
        return;
      }
      const look = SiltField.look(puff);
      image
        .setVisible(true)
        .setPosition(puff.x, puff.y)
        .setRotation(puff.turn)
        .setDisplaySize(look.size * this.bl, look.size * this.bl)
        .setAlpha(look.alpha * this.silt.strength);
    });
  }

  /** A puff as from a flip, here. */
  kick(x: number, y: number): void {
    this.field.kick(x, y);
  }

  /** How many puffs are in the water now. For the browser test. */
  get count(): number {
    return this.field.puffs.length;
  }
}
