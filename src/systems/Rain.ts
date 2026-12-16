import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { seededRandom, seedOf } from '../core/random';
import { Showers } from '../core/world/rain';
import type { AreaDef } from '../data/areas/types';
import { RAIN } from '../data/tuning';

interface Ring {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  size: number;
  age: number;
}

/**
 * Rain on the surface (section 11 of the plan; T149): while a shower falls,
 * drops ring the surface over the view, `fx.rainRing` widening and fading at
 * the surface's depth. The light it dims and the water it browns are
 * `WaterLight`'s. Only seen: nothing in play depends on it.
 */
export class Rain {
  readonly showers: Showers;
  private readonly rings: Ring[];
  private readonly random: () => number;
  /** Drops owed, from the last frames, not yet drawn. */
  private owed = 0;

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly bl: number,
    private readonly sky: number,
  ) {
    this.showers = new Showers(RAIN, seededRandom(seedOf(`${area.id}.rain`)));
    this.random = seededRandom(seedOf(`${area.id}.drops`));
    const ripple = ensureTexture(scene, 'fx.rainRing');
    this.rings = Array.from({ length: RAIN.rings.most }, () => ({
      image: scene.add.image(0, 0, ripple).setDepth(DEPTH.surfaceLight).setVisible(false),
      x: 0,
      y: 0,
      size: 0,
      age: -1,
    }));
  }

  /** `day`: a new shower may start. */
  update(dt: number, view: Phaser.Geom.Rectangle, day: boolean): void {
    this.showers.step(dt, day);
    const { rings } = RAIN;
    this.owed += dt * rings.rate * this.sky * this.showers.intensity;
    while (this.owed >= 1) {
      this.owed -= 1;
      const free = this.rings.find((ring) => ring.age < 0);
      if (!free) break;
      free.x = view.x + this.random() * view.width;
      free.y = view.y + this.random() * view.height;
      free.size = (rings.size[0] + (rings.size[1] - rings.size[0]) * this.random()) * this.bl;
      free.age = 0;
    }
    if (this.owed > 1) this.owed = 0;
    for (const ring of this.rings) {
      if (ring.age < 0) continue;
      ring.age += dt;
      const done = ring.age / rings.life;
      if (done >= 1) {
        ring.age = -1;
        ring.image.setVisible(false);
        continue;
      }
      const size = ring.size * (0.25 + 0.75 * done);
      ring.image
        .setVisible(true)
        .setPosition(ring.x, ring.y)
        .setDisplaySize(size, size)
        .setAlpha(rings.alpha * (1 - done));
    }
  }

  /** Rings on the surface now. For the browser test. */
  get count(): number {
    return this.rings.filter((ring) => ring.age >= 0).length;
  }
}
