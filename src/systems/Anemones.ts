import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { Anemone } from '../core/creatures/anemone';
import { seededRandom, seedOf } from '../core/random';
import type { AreaDef } from '../data/areas/types';
import { ANEMONE } from '../data/tuning';

interface Shown {
  rule: Anemone;
  crown: Phaser.GameObjects.Image;
  /** A second, smaller crown turned against the first, so the tentacles seem to sway apart. */
  inner: Phaser.GameObjects.Image;
  disc: Phaser.GameObjects.Image;
  shut: Phaser.GameObjects.Image;
  turn: number;
  phase: number;
}

/** Seconds for one slow sway of the tentacles, and how far they turn. */
const SWAY = { period: 5.5, turn: 0.06 };

/**
 * The sea anemones of a place (doc 11, `creature.anemone`; T127). Each opens
 * its crown of tentacles on the bed. Brushed, it stings and folds in to a
 * small knob, and opens again slowly. The rules are in `core/creatures/anemone`.
 */
export class Anemones {
  readonly all: Anemone[] = [];
  private readonly shown: Shown[] = [];
  private clock = 0;

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly bl: number,
  ) {
    const crown = ensureTexture(scene, 'anemone.crown');
    const disc = ensureTexture(scene, 'anemone.disc');
    const shut = ensureTexture(scene, 'anemone.shut');
    const depth = DEPTH.groundObjects + 2;
    for (const def of area.anemones ?? []) {
      const rule = new Anemone(def.id, def.x, def.y, ANEMONE);
      const random = seededRandom(seedOf(`${area.id}:${def.id}`));
      const turn = random() * Math.PI * 2;
      this.all.push(rule);
      this.shown.push({
        rule,
        crown: scene.add.image(def.x, def.y, crown).setDepth(depth).setRotation(turn),
        inner: scene.add
          .image(def.x, def.y, crown)
          .setDepth(depth + 0.01)
          .setRotation(turn + 0.6),
        disc: scene.add.image(def.x, def.y, disc).setDepth(depth + 0.02),
        shut: scene.add.image(def.x, def.y, shut).setDepth(depth + 0.03),
        turn,
        phase: random() * Math.PI * 2,
      });
    }
    this.draw();
  }

  /** The open anemone whose tentacles a shrimp here brushes, if any. */
  touching(x: number, y: number, heading: number): Anemone | null {
    return this.all.find((one) => one.touchedBy(x, y, heading, this.bl)) ?? null;
  }

  /** Each anemone's openness, by id, for the browser test. */
  get openness(): Record<string, number> {
    return Object.fromEntries(this.all.map((one) => [one.id, one.openness]));
  }

  update(dt: number): void {
    this.clock += dt;
    for (const one of this.all) one.step(dt);
    this.draw();
  }

  private draw(): void {
    const reach = ANEMONE.reach * this.bl;
    for (const one of this.shown) {
      const open = one.rule.openness;
      // The tentacles draw in toward the disc as it closes.
      const spread = 0.2 + 0.8 * open;
      const size = reach * 2.15 * spread;
      const sway = Math.sin((this.clock / SWAY.period) * Math.PI * 2 + one.phase) * SWAY.turn;
      one.crown
        .setDisplaySize(size, size)
        .setRotation(one.turn + sway)
        .setAlpha(Math.min(1, open * 1.4));
      one.inner
        .setDisplaySize(size * 0.72, size * 0.72)
        .setRotation(one.turn + 0.6 - sway * 1.4)
        .setAlpha(0.8 * Math.min(1, open * 1.4));
      const disc = reach * 0.6 * (0.7 + 0.3 * open);
      one.disc.setDisplaySize(disc, disc).setAlpha(open);
      const knob = reach * 0.62;
      one.shut.setDisplaySize(knob, knob).setAlpha(1 - open);
    }
  }

  destroy(): void {
    for (const one of this.shown) {
      one.crown.destroy();
      one.inner.destroy();
      one.disc.destroy();
      one.shut.destroy();
    }
  }
}
