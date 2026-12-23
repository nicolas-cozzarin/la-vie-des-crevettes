import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { Well } from '../core/coast/well';
import { seededRandom, seedOf } from '../core/random';
import { WELL } from '../data/tuning';
import type { ViewRect } from './AreaLoader';
import { seen } from './ReefLife';

interface Mote {
  image: Phaser.GameObjects.Image;
  /** Where it comes up: an angle, and a share of the way out. */
  angle: number;
  from: number;
  size: number;
  /** Seconds since it came into sight. */
  age: number;
}

/**
 * Cold green water welling up from the deep (T233): two soft clouds that turn
 * against each other, and specks that rise. Seen from above, what rises grows
 * and brightens, and spreads outward with the water.
 */
export class WellView {
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly motes: Mote[];
  private readonly random: () => number;
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly well: Well,
    private readonly bl: number,
  ) {
    this.random = seededRandom(seedOf(`well.${well.x}.${well.y}`));
    this.clouds = [1, 0.72].map((share) =>
      scene.add
        .image(well.x, well.y, ensureTexture(scene, 'edge.cold'))
        .setDisplaySize(2.3 * well.r * share, 2.3 * well.r * share)
        .setDepth(DEPTH.bed + 2),
    );
    const speck = ensureTexture(scene, 'fx.snow');
    this.motes = Array.from({ length: WELL.motes }, () => ({
      image: scene.add.image(0, 0, speck).setDepth(DEPTH.surfaceLight - 2),
      ...this.fresh(),
      age: this.random() * WELL.rises,
    }));
  }

  update(dt: number, view: ViewRect): void {
    this.time += dt;
    const { well, bl, time } = this;
    const shows = seen(well, well.r * 1.2, view);
    this.clouds.forEach((cloud, index) => {
      cloud.setVisible(shows);
      if (!shows) return;
      const way = index === 0 ? 1 : -1;
      cloud
        .setRotation(way * time * WELL.turns + index)
        .setAlpha(WELL.shows * (0.82 + 0.18 * Math.sin(time * 0.5 + index * 2)));
    });
    for (const mote of this.motes) {
      mote.age += dt;
      if (mote.age >= WELL.rises) Object.assign(mote, this.fresh());
      mote.image.setVisible(shows);
      if (!shows) continue;
      const through = mote.age / WELL.rises;
      const away = well.r * (mote.from + (1 - mote.from) * 0.55 * through * through);
      const size = mote.size * bl * (0.35 + 0.9 * through);
      // Out of the dark slowly, and away at the top.
      const shown = Math.min(1, through / 0.4) * Math.min(1, (1 - through) / 0.2);
      mote.image
        .setPosition(
          well.x + Math.cos(mote.angle) * away + Math.sin(time * 0.7 + mote.angle * 9) * 6,
          well.y + Math.sin(mote.angle) * away,
        )
        .setDisplaySize(size, size)
        .setAlpha(0.75 * shown);
    }
  }

  private fresh(): Omit<Mote, 'image'> {
    const [small, large] = WELL.mote;
    return {
      angle: this.random() * Math.PI * 2,
      from: Math.sqrt(this.random()) * 0.8,
      size: small + (large - small) * this.random(),
      age: 0,
    };
  }
}
