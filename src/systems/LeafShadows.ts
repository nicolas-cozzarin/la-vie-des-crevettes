import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { seededRandom, seedOf } from '../core/random';
import { DriftingLeaves, type Leaf } from '../core/world/leaves';
import type { AreaDef } from '../data/areas/types';
import { LEAVES } from '../data/tuning';

interface Drawn {
  leaf: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image;
}

/**
 * Leaves drifting on the surface, as drawn (doc 18, `habit`; T133): a small
 * mangrove leaf on the surface, over the roots and under the murk, and its
 * soft shadow on the bed, offset as
 * under the floating leaves. The rules are `DriftingLeaves` in
 * `src/core/world/leaves.ts`.
 */
export class LeafShadows {
  private readonly drift: DriftingLeaves;
  private readonly drawn = new Map<Leaf, Drawn>();
  private readonly width: number;

  constructor(
    private readonly scene: Phaser.Scene,
    area: AreaDef & { leaves: { heading: number } },
    bl: number,
  ) {
    this.width = LEAVES.size * bl;
    this.drift = new DriftingLeaves(
      area.leaves.heading,
      {
        first: LEAVES.first,
        every: LEAVES.every,
        speed: LEAVES.speed * bl,
        reach: LEAVES.reach * bl,
        aim: LEAVES.aim * bl,
        shadow: { x: LEAVES.shadow.x * bl, y: LEAVES.shadow.y * bl },
        over: LEAVES.over * bl,
      },
      seededRandom(seedOf(`${area.id}.leaves`)),
    );
  }

  /** A leaf now, to pass over `at` (`?debug`, Shift and F10). */
  send(at: { x: number; y: number }): void {
    this.drift.send(at);
  }

  /** One step: the leaves whose shadow has just come over the shrimp. */
  step(dt: number, at: { x: number; y: number }): number {
    const arrived = this.drift.step(dt, at).length;
    const alive = new Set(this.drift.leaves);
    for (const [leaf, drawn] of this.drawn) {
      if (alive.has(leaf)) continue;
      drawn.leaf.destroy();
      drawn.shadow.destroy();
      this.drawn.delete(leaf);
    }
    for (const leaf of this.drift.leaves) {
      const drawn = this.drawn.get(leaf) ?? this.draw(leaf);
      const shade = this.drift.shadowOf(leaf);
      drawn.leaf.setPosition(leaf.x, leaf.y);
      drawn.shadow.setPosition(shade.x, shade.y);
    }
    return arrived;
  }

  /** How many leaves are drifting now. */
  get count(): number {
    return this.drift.leaves.length;
  }

  private draw(leaf: Leaf): Drawn {
    const key = ensureTexture(this.scene, 'mangrove.leaf.floating.a');
    const frame = this.scene.textures.getFrame(key);
    const turn = leaf.heading + 0.4;
    const drawn = {
      leaf: this.scene.add
        .image(leaf.x, leaf.y, key)
        .setDisplaySize(this.width, (this.width * frame.height) / frame.width)
        .setRotation(turn)
        .setDepth(DEPTH.cover + 0.1),
      shadow: this.scene.add
        .image(leaf.x, leaf.y, ensureTexture(this.scene, 'shadow.soft'))
        .setDisplaySize(this.width * 1.1, this.width * 0.6)
        .setRotation(turn)
        .setAlpha(LEAVES.alpha)
        .setDepth(DEPTH.cover - 1),
    };
    this.drawn.set(leaf, drawn);
    return drawn;
  }
}
