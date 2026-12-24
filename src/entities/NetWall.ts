import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { NetDust } from '../core/threat/dust';
import { ease } from '../core/threat/dust';
import type { Net } from '../core/threat/net';
import { NET } from '../data/tuning';

/** Over the shrimp, the rocks and all that swims, under the shadows on the water. */
const IN_WATER = DEPTH.overCover + 1;
const PICTURES = ['fx.dust.a', 'fx.dust.b', 'fx.dust.c'] as const;
/** Fresh dust is as painted. Old dust is greyer and darker, as less light comes through. */
const OLD = [0x8f, 0x98, 0xa4] as const;

function tint(age: number): number {
  const part = (channel: number): number => Math.round(255 + (channel - 255) * ease(age * 2.5));
  return (part(OLD[0]) << 16) | (part(OLD[1]) << 8) | part(OLD[2]);
}

/** A number from 0 to 1 that the same two always give. */
function chance(index: number, salt: number): number {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/**
 * The wall of dust the net raises, as pictures (doc 10, "The net"; doc 11,
 * `fx.dust`; D63, T330): the billows that `NetDust` says, and along the
 * grid's front edge a row of them boiling up off the bed. The shrimp sees
 * what is close to her, so near her it is thin. With reduced motion nothing
 * in it rolls or boils: it comes, hangs and thins.
 */
export class NetWall {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private used = 0;
  private time = 0;
  /** The shade the wall throws on the bed before it. */
  private readonly shade: Phaser.GameObjects.Image;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bl: number,
  ) {
    const { deep } = NET.dust.shade;
    this.shade = scene.add
      .image(0, 0, ensureTexture(scene, 'shadow.soft'))
      .setDisplaySize(deep * bl, NET.grid.across * 1.35 * bl)
      .setAlpha(NET.dust.shade.alpha)
      .setDepth(DEPTH.midWater + 0.1)
      .setVisible(false);
  }

  update(
    dt: number,
    dust: NetDust,
    net: Net | null,
    view: Phaser.Geom.Rectangle,
    her: { x: number; y: number },
    still: boolean,
  ): void {
    this.time += dt;
    this.used = 0;
    const standing = net?.band != null && net.front !== null;
    this.shade.setVisible(standing);
    if (net && standing) this.shade.setPosition(net.front ?? 0, net.lane);
    if (dust.about) {
      for (const billow of dust.inView(view, this.time, still)) {
        const { x, y, size, turn, alpha, age, pick } = billow;
        const shown = alpha * NET.dust.alpha * this.nearHer(x, y, her);
        this.put(x, y, size, turn, shown, tint(age), pick);
      }
      if (net) this.boil(net, view, her, still);
    }
    for (let index = this.used; index < this.images.length; index++) {
      const image = this.images[index];
      if (image?.visible) image.setVisible(false);
    }
  }

  /** The front of it: each heap comes up off the bed at the edge, swells, and is left behind. */
  private boil(
    net: Net,
    view: Phaser.Geom.Rectangle,
    her: { x: number; y: number },
    still: boolean,
  ): void {
    const { band, front } = net;
    if (!band || front === null) return;
    const { rows, gap, size, behind, lasts, alpha, corner } = NET.dust.boil;
    const margin = size[1] * corner * this.bl;
    if (front < view.x - margin || front > view.right + margin) return;
    const count = Math.round(band.h / (gap * this.bl));
    for (let at = 0; at < (count + 1) * rows; at++) {
      const place = at % (count + 1);
      // The rows overlap, each a little later in its rising than the one before.
      const index = at * 7 + 1;
      const y = band.y + (band.h * place) / count;
      if (y < view.y - margin || y > view.bottom + margin) continue;
      const long = lasts[0] + (lasts[1] - lasts[0]) * chance(index, 1);
      const turns = this.time / long + chance(index, 2);
      const through = still ? 0.45 : turns - Math.floor(turns);
      // Each time it comes up a little elsewhere, and turned another way.
      const again = still ? 0 : Math.floor(turns) % 97;
      const end = place === 0 || place === count ? corner : 1;
      const swollen = 1 - (1 - through) * (1 - through);
      const from = NET.dust.lead - through * behind;
      this.put(
        front + net.way * from * this.bl,
        y + (chance(index, 3 + again) - 0.5) * gap * this.bl,
        (size[0] + (size[1] - size[0]) * swollen) * end * this.bl,
        (chance(index, 5 + again) - 0.5) * 0.9 + (still ? 0 : (through - 0.5) * 0.5),
        alpha *
          Math.min(1, through * 5) *
          (1 - ease((through - 0.45) / 0.55)) *
          this.nearHer(front, y, her),
        0xffffff,
        chance(index, 7 + again),
      );
    }
  }

  /** How much of the dust at (x, y) is left for her to see through: the least close to her. */
  private nearHer(x: number, y: number, her: { x: number; y: number }): number {
    const { from, to, left } = NET.dust.clear;
    const away = Math.hypot(x - her.x, y - her.y) / this.bl;
    return left + (1 - left) * ease((away - from) / (to - from));
  }

  private put(
    x: number,
    y: number,
    size: number,
    turn: number,
    alpha: number,
    color: number,
    pick: number,
  ): void {
    if (alpha < 0.01) return;
    let image = this.images[this.used];
    if (!image) {
      image = this.scene.add.image(0, 0, ensureTexture(this.scene, PICTURES[0])).setDepth(IN_WATER);
      this.images.push(image);
    }
    this.used += 1;
    const name = PICTURES[Math.min(PICTURES.length - 1, Math.floor(pick * PICTURES.length))];
    image
      .setTexture(ensureTexture(this.scene, name ?? PICTURES[0]))
      .setVisible(true)
      .setPosition(x, y)
      .setDisplaySize(size, size)
      .setRotation(turn)
      .setAlpha(alpha)
      .setTint(color);
  }

  /** How many heaps of dust are in view, for the browser test. */
  get count(): number {
    return this.used;
  }

  destroy(): void {
    this.shade.destroy();
    for (const image of this.images) image.destroy();
  }
}
