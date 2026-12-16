import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { currentAt, type Current } from '../core/movement/currents';
import { seededRandom, seedOf } from '../core/random';
import { SpeckField } from '../core/world/specks';
import type { AreaDef } from '../data/areas/types';
import { SPECKS } from '../data/tuning';

/**
 * Fine specks of silt hanging in the water (section 11 of the plan, "Water
 * that moves"), drawn with the marine snow's speck in the colour of silt. They
 * go with the water where it runs, however slowly, and show which way.
 */
export class WaterSpecks {
  private readonly field: SpeckField;
  private readonly images: Phaser.GameObjects.Image[];
  private readonly currents: readonly Current[];

  constructor(scene: Phaser.Scene, area: AreaDef, view: Phaser.Geom.Rectangle) {
    this.currents = area.currents ?? [];
    this.field = new SpeckField(SPECKS, seededRandom(seedOf(`${area.id}.specks`)), rect(view));
    const key = ensureTexture(scene, 'fx.snow');
    this.images = this.field.specks.map(() =>
      scene.add.image(0, 0, key).setDepth(DEPTH.midWater).setTint(SPECKS.tint).setAlpha(0),
    );
  }

  update(dt: number, view: Phaser.Geom.Rectangle): void {
    this.field.step(dt, rect(view), (x, y) => currentAt(this.currents, x, y));
    const [small, large] = SPECKS.size;
    this.field.specks.forEach((speck, index) => {
      const size = small + (large - small) * speck.size;
      this.images[index]
        ?.setPosition(speck.x, speck.y)
        .setDisplaySize(size, size)
        .setAlpha(SPECKS.alpha * (0.5 + 0.5 * speck.size) * SpeckField.fade(speck));
    });
  }

  destroy(): void {
    for (const image of this.images) image.destroy();
    this.images.length = 0;
  }
}

function rect(view: Phaser.Geom.Rectangle): { x: number; y: number; w: number; h: number } {
  return { x: view.x, y: view.y, w: view.width, h: view.height };
}
