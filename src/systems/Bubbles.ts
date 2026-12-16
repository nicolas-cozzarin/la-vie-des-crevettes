import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { resolveCircle, type Obstacle } from '../core/movement/collision';
import { currentAt, type Current } from '../core/movement/currents';
import { seededRandom, seedOf } from '../core/random';
import { BubbleSeeps } from '../core/world/bubbles';
import type { AreaDef } from '../data/areas/types';
import { BUBBLES } from '../data/tuning';

/** How many bubbles and rings can be drawn at once. */
const MOST = 12;

/**
 * Bubbles from the mud (section 11 of the plan; T144): each rises in
 * mid-water as `fx.bubble`, then leaves a ring, `fx.ripple`, on the surface.
 */
export class Bubbles {
  private readonly seeps: BubbleSeeps;
  private readonly risers: Phaser.GameObjects.Image[];
  private readonly rings: Phaser.GameObjects.Image[];
  private readonly currents: readonly Current[];

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly bl: number,
    private readonly obstacles: readonly Obstacle[],
  ) {
    this.currents = area.currents ?? [];
    this.seeps = new BubbleSeeps(BUBBLES, bl, seededRandom(seedOf(`${area.id}.bubbles`)));
    const bubble = ensureTexture(scene, 'fx.bubble');
    const ripple = ensureTexture(scene, 'fx.ripple');
    this.risers = Array.from({ length: MOST }, () =>
      scene.add.image(0, 0, bubble).setDepth(DEPTH.midWater).setVisible(false),
    );
    this.rings = Array.from({ length: MOST }, () =>
      scene.add.image(0, 0, ripple).setDepth(DEPTH.surfaceLight).setVisible(false),
    );
  }

  update(dt: number, shrimp: { x: number; y: number }): void {
    const reach = 0.3 * this.bl;
    this.seeps.step(
      dt,
      shrimp,
      (x, y) => currentAt(this.currents, x, y),
      (x, y) => {
        const out = resolveCircle(x, y, reach, this.obstacles);
        return out.x === x && out.y === y;
      },
    );
    let risers = 0;
    let rings = 0;
    for (const bubble of this.seeps.bubbles) {
      const look = this.seeps.look(bubble);
      const image = bubble.ring ? this.rings[rings++] : this.risers[risers++];
      image
        ?.setVisible(true)
        .setPosition(bubble.x, bubble.y)
        .setDisplaySize(look.size * this.bl, look.size * this.bl)
        .setAlpha(look.alpha * (bubble.ring ? 0.6 : 1));
    }
    for (let index = risers; index < MOST; index++) this.risers[index]?.setVisible(false);
    for (let index = rings; index < MOST; index++) this.rings[index]?.setVisible(false);
  }

  /** Bubbles rising and rings on the surface now. For the browser test. */
  get count(): number {
    return this.seeps.bubbles.length;
  }
}
