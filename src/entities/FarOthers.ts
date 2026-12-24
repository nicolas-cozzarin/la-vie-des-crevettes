import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { fromAfar } from '../core/npc/gathering';
import { SEA } from '../data/tuning';

/** One of the others, where it truly is. */
export interface FarOther {
  x: number;
  y: number;
  heading: number;
  bodyLengthPx: number;
}

/**
 * The others gathered in the blue, seen from far off (doc 11, `fx.farShrimp`;
 * T322): small pale shapes on the side where they are, too far to have legs or
 * eyes. They keep the places the shrimp themselves have about their middle,
 * and are gone once those come into the view.
 */
export class FarOthers {
  private readonly shapes: Phaser.GameObjects.Image[] = [];
  private time = 0;
  private alpha = 0;

  constructor(scene: Phaser.Scene, count: number) {
    const key = ensureTexture(scene, 'fx.farShrimp');
    for (let index = 0; index < count; index++) {
      this.shapes.push(
        scene.add
          .image(0, 0, key)
          .setDepth(DEPTH.bed + 4)
          .setAlpha(0),
      );
    }
  }

  /** `share`: how much of them may show, 0 to 1. */
  update(
    dt: number,
    view: { x: number; y: number; width: number; height: number },
    others: readonly FarOther[],
    share: number,
  ): void {
    this.time += dt;
    const t = SEA.afar;
    const middle = { x: 0, y: 0 };
    for (const one of others) {
      middle.x += one.x / others.length;
      middle.y += one.y / others.length;
    }
    const eye = {
      x: view.x + view.width / 2,
      y: view.y + view.height / 2,
      halfW: view.width / 2,
      halfH: view.height / 2,
    };
    const seen = fromAfar(eye, middle, t);
    this.alpha = others.length === 0 ? 0 : t.alpha * seen.shown * share;
    this.shapes.forEach((shape, index) => {
      const one = others[index];
      if (!one || this.alpha < 0.01) {
        shape.setAlpha(0);
        return;
      }
      // A little up and down in the water, each in its own time, so they read as alive.
      const sway = Math.sin(this.time * 0.9 + index * 2.1);
      const length = one.bodyLengthPx * seen.scale * t.size;
      shape
        .setPosition(
          seen.x + (one.x - middle.x) * seen.scale * t.spread,
          seen.y + (one.y - middle.y) * seen.scale * t.spread + sway * 4,
        )
        .setRotation(one.heading + sway * 0.08)
        .setDisplaySize(length, length * (shape.frame.height / shape.frame.width))
        .setAlpha(this.alpha * (0.75 + 0.25 * sway));
    });
  }

  /** How strongly they show now. */
  get shown(): number {
    return this.alpha;
  }
}
