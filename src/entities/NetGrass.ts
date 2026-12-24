import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { NetDust } from '../core/threat/dust';
import type { Net } from '../core/threat/net';
import { TornGrass } from '../core/threat/tornGrass';
import type { TuftDef } from '../data/areas/types';
import { NET } from '../data/tuning';

/** On the bed, over the marks the net leaves and under the shrimp. */
const ON_BED = DEPTH.groundObjects + 0.5;
/** A blade high in the water passes over the dust. */
const HIGH = DEPTH.overCover + 1.5;
/** `lagoon.litter.a`: the share of the picture its blade takes. */
const BLADE_SHARE = 0.8;

/**
 * The small plants where the net passes, and what it leaves of them (doc 10,
 * "The net"; doc 11, `shadow.tuft`; D63, T333): each sways a little, leans
 * away as the net comes, and is torn to stubs. Its blades go up in the dust
 * and come to lie on the bed. With reduced motion they do not sway or tumble:
 * they are seen again where they lie, as the dust thins.
 */
export class NetGrass {
  private readonly standing: Phaser.GameObjects.Image[];
  private readonly blades: Phaser.GameObjects.Image[] = [];
  private time = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bl: number,
    private readonly defs: readonly TuftDef[],
    private readonly grass: TornGrass,
  ) {
    this.standing = defs.map((def) =>
      scene.add
        .image(def.x, def.y, ensureTexture(scene, def.image))
        // It turns about its foot.
        .setOrigin(0.27, 0.5)
        .setDisplaySize(def.width, def.width)
        .setRotation(def.turn)
        .setDepth(ON_BED),
    );
  }

  update(
    dt: number,
    net: Net | null,
    dust: NetDust,
    view: Phaser.Geom.Rectangle,
    still: boolean,
  ): void {
    this.time += dt;
    this.standing.forEach((image, index) => {
      const def = this.defs[index];
      if (!def) return;
      if (this.grass.torn[index]) {
        const torn = `${def.image}.torn`;
        if (image.texture.key !== torn) {
          image
            .setTexture(ensureTexture(this.scene, torn))
            .setDisplaySize(def.width, def.width)
            .setRotation(def.turn);
        }
        return;
      }
      if (!seenIn(view, def.x, def.y, def.width)) return;
      const lean = this.grass.lean(def, net);
      // Pushed over the way the net goes, and shaking the more the nearer it is.
      const toward = net ? Math.sin((net.way > 0 ? 0 : Math.PI) - def.turn) : 0;
      const sway = still ? 0 : Math.sin(this.time * 1.1 + def.x * 0.01) * 0.035;
      const shiver = still ? 0 : Math.sin(this.time * 34 + index) * 0.05 * lean;
      image
        .setRotation(def.turn + sway + shiver + toward * NET.grass.turn * lean)
        .setDisplaySize(def.width * (1 + 0.12 * lean), def.width * (1 - 0.25 * lean));
    });
    this.drawBlades(dust, view, still);
  }

  private drawBlades(dust: NetDust, view: Phaser.Geom.Rectangle, still: boolean): void {
    const long = (NET.grass.blade * this.bl) / BLADE_SHARE;
    this.grass.loose.forEach((blade, index) => {
      let image = this.blades[index];
      if (!image) {
        image = this.scene.add.image(0, 0, ensureTexture(this.scene, 'lagoon.litter.a'));
        this.blades.push(image);
      }
      const { x, y, turn, up } = TornGrass.look(blade, still);
      const seen = seenIn(view, x, y, long * 2);
      if (image.visible !== seen) image.setVisible(seen);
      if (!seen) return;
      const size = long * blade.size * (1 + 0.5 * up);
      image
        .setPosition(x, y)
        .setRotation(turn)
        // It turns over as it tumbles, now flat, now on its edge.
        .setDisplaySize(size, size * (up > 0 ? 0.45 + 0.55 * Math.abs(Math.cos(turn * 1.3)) : 1))
        .setDepth(up > 0.12 ? HIGH : ON_BED + 0.1)
        .setAlpha(up > 0.12 ? 1 - 0.55 * dust.at(x, y) * (1 - up) : 1);
    });
  }

  destroy(): void {
    for (const image of [...this.standing, ...this.blades]) image.destroy();
  }
}

function seenIn(view: Phaser.Geom.Rectangle, x: number, y: number, size: number): boolean {
  return (
    x > view.x - size && x < view.right + size && y > view.y - size && y < view.bottom + size
  );
}
