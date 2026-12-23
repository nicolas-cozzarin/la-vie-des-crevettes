import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { seededRandom, seedOf } from '../core/random';
import { Blowhole } from '../core/world/blowhole';
import type { BlowholeDef } from '../data/areas/types';
import { BLOWHOLE } from '../data/tuning';
import { Froth } from './Froth';

/**
 * The blowhole as it is drawn (T222): the worn hole in the rock, and at high
 * tide the froth of each burst, thrown up through the water and spreading at
 * the surface. The rule is in `core/world/blowhole`.
 */
export class BlowholeView {
  readonly rule: Blowhole;
  private readonly froth: Froth;

  constructor(scene: Phaser.Scene, def: BlowholeDef, areaId: string) {
    this.rule = new Blowhole(def, BLOWHOLE, seededRandom(seedOf(`${areaId}:blowhole`)));
    const hole = ensureTexture(scene, 'pools.blowhole');
    const frame = scene.textures.getFrame(hole);
    scene.add
      .image(def.x, def.y, hole)
      .setDisplaySize(def.width, (def.width * frame.height) / frame.width)
      .setDepth(DEPTH.groundObjects);
    this.froth = new Froth(scene, BLOWHOLE.froth);
  }

  /** One frame. Returns true when a burst begins. */
  update(dt: number, level: number, bodyLengthPx: number): boolean {
    const begins = this.rule.step(dt, level);
    this.froth.draw(this.rule.at, this.rule.burst, bodyLengthPx);
    return begins;
  }
}
