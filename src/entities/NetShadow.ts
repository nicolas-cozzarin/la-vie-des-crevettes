import type Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { seededRandom } from '../core/random';
import type { ThreatDirector } from '../core/threat/ThreatDirector';
import { NET } from '../data/tuning';

/** Seconds the throb takes to fade once the net has gone. */
const FADE = 3;
/** The rope's picture is 128 by 1024: BL along the net's way when it is 14 BL across. */
const ROPE_DEEP = NET.grid.across / 8;

/**
 * The net itself, drawn from what the director says (doc 10, "The net"; doc
 * 11, `shadow.hull`, `shadow.grid`, `shadow.rope`). It is never an object: the
 * hull's long shadow crossing, the shadow of the weighted rope at its mouth
 * dragging and knocking along the bed, the band of mesh behind it, pulled in
 * surges, the specks in the water trembling with the throb, and the grains
 * that jump on the bed (T331). With reduced motion, only what crosses moves.
 */
export class NetShadow {
  private readonly hull: Phaser.GameObjects.Image;
  private readonly grid: Phaser.GameObjects.Image;
  private readonly rope: Phaser.GameObjects.Image;
  private readonly specks: {
    image: Phaser.GameObjects.Image;
    x: number;
    y: number;
    phase: number;
  }[] = [];
  private readonly grains: {
    image: Phaser.GameObjects.Image;
    x: number;
    y: number;
    size: number;
    /** Its place among the grains: one jumps once the bed shakes harder than this. */
    heavy: number;
    phase: number;
  }[] = [];
  private readonly random = seededRandom(1803);
  private time = 0;
  /** How loud the engine is, 0 to 1: the specks tremble with it. */
  throb = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly bl: number,
  ) {
    this.hull = scene.add
      .image(0, 0, ensureTexture(scene, 'shadow.hull'))
      .setDisplaySize(NET.hull.long * bl, NET.hull.wide * bl)
      .setDepth(DEPTH.surfaceLight)
      .setVisible(false);
    this.grid = scene.add
      .image(0, 0, ensureTexture(scene, 'shadow.grid'))
      .setDisplaySize(NET.grid.deep * bl, NET.grid.across * bl)
      .setDepth(DEPTH.surfaceLight + 0.1)
      .setVisible(false);
    // On the bed, under the dust it raises.
    this.rope = scene.add
      .image(0, 0, ensureTexture(scene, 'shadow.rope'))
      .setDisplaySize(ROPE_DEEP * bl, NET.grid.across * bl)
      .setDepth(DEPTH.overCover + 0.5)
      .setVisible(false);
    const speck = ensureTexture(scene, 'fx.speck');
    for (let index = 0; index < NET.specks.count; index++) {
      const size = 5 + this.random() * 9;
      this.specks.push({
        image: scene.add
          .image(0, 0, speck)
          .setDisplaySize(size, size)
          .setAlpha(NET.specks.alpha * (0.5 + this.random() * 0.5))
          .setDepth(DEPTH.midWater + 0.5),
        x: this.random(),
        y: this.random(),
        phase: this.random() * Math.PI * 2,
      });
    }
    const grain = ensureTexture(scene, 'fx.grain.bed');
    const { count, size } = NET.shake.grains;
    for (let index = 0; index < count; index++) {
      this.grains.push({
        image: scene.add
          .image(0, 0, grain)
          .setDepth(DEPTH.groundObjects + 0.7)
          .setVisible(false),
        x: this.random(),
        y: this.random(),
        size: size[0] + this.random() * (size[1] - size[0]),
        heavy: index / count,
        phase: this.random(),
      });
    }
  }

  /** `shake` is how hard the bed shakes where the shrimp is, 0 to 1. */
  update(
    dt: number,
    threat: ThreatDirector,
    view: Phaser.Geom.Rectangle,
    shake: number,
    still: boolean,
  ): void {
    this.time += dt;
    const net = threat.net;
    const isNet = threat.kind === 'net';
    let want = 0;
    if (isNet && threat.stage === 'cue') want = threat.stageTime / threat.stageLength;
    else if (isNet && (threat.stage === 'presence' || threat.stage === 'cornered')) want = 1;
    else if (isNet && threat.stage === 'release') want = Math.max(0, 1 - threat.stageTime / FADE);
    this.throb += (want - this.throb) * Math.min(1, dt * 2);

    this.hull.setVisible(net !== null);
    const band = net?.band ?? null;
    this.grid.setVisible(band !== null);
    this.rope.setVisible(band !== null);
    if (net) this.hull.setPosition(net.hull.x, net.hull.y).setRotation(net.hull.heading);
    if (net && band && net.front !== null) {
      const { bl } = this;
      const { far, every } = NET.surge;
      // It is hauled, not carried: a pull, a slack, and the mesh stretches and closes with it.
      const pull = still ? 0 : Math.sin((this.time / every) * Math.PI * 2);
      const lag = still ? 0 : Math.sin((this.time / every) * Math.PI * 2 - 0.9);
      const deep = NET.grid.deep * bl;
      this.grid
        .setPosition(
          band.x + band.w / 2 + net.way * lag * far * bl,
          band.y + band.h / 2 + (still ? 0 : Math.sin(this.time * 1.7) * 0.06 * bl),
        )
        .setDisplaySize(deep * (1 + 0.035 * pull), NET.grid.across * bl * (1 - 0.012 * pull))
        .setFlipX(net.way < 0);
      // The rope knocks over the bed, a little out of time with the pull.
      const knock = still ? 0 : Math.abs(Math.sin(this.time * 9.7)) * 0.05 * bl;
      this.rope
        .setPosition(
          net.front - net.way * (ROPE_DEEP * 0.3 * bl - pull * far * 0.5 * bl - knock),
          this.grid.y,
        )
        .setFlipX(net.way < 0);
    }
    this.drawSpecks(view, still);
    this.drawGrains(view, still ? 0 : shake);
  }

  /**
   * Specks held in the water, each trembling with the throb. They stay where
   * they are in the place and wrap round the view, so they pass as it moves.
   */
  private drawSpecks(view: Phaser.Geom.Rectangle, still: boolean): void {
    const shake = still ? 0 : this.throb * NET.specks.tremble;
    for (const speck of this.specks) {
      const jitter = Math.sin(this.time * 31 + speck.phase) * shake;
      const jitterY = Math.cos(this.time * 27 + speck.phase * 1.7) * shake;
      const at = wrapped(view, speck.x, speck.y);
      speck.image.setPosition(at.x + jitter, at.y + jitterY);
    }
  }

  /** Grains of the bed, jumping as it shakes: more of them, and higher, the harder it does. */
  private drawGrains(view: Phaser.Geom.Rectangle, shake: number): void {
    const { hop, lasts } = NET.shake.grains;
    for (const grain of this.grains) {
      const jumps = shake > 0.04 + grain.heavy * 0.8;
      if (grain.image.visible !== jumps) grain.image.setVisible(jumps);
      if (!jumps) continue;
      const turns = this.time / (lasts * (0.8 + grain.phase * 0.5)) + grain.phase;
      const through = turns - Math.floor(turns);
      const up = 4 * through * (1 - through) * shake;
      const at = wrapped(view, grain.x, grain.y);
      const side = Math.sin(grain.phase * 40 + Math.floor(turns) * 2.4) * hop * 0.7 * this.bl;
      const size = grain.size * (1 + up * 0.8);
      grain.image
        .setPosition(at.x + side * through * shake, at.y - up * hop * this.bl)
        .setDisplaySize(size, size)
        .setAlpha(0.35 + 0.6 * up);
    }
  }

  destroy(): void {
    this.hull.destroy();
    this.grid.destroy();
    this.rope.destroy();
    for (const { image } of [...this.specks, ...this.grains]) image.destroy();
  }
}

/** Where something that stays in its place, and comes round again past the view's edge, is now. */
function wrapped(view: Phaser.Geom.Rectangle, x: number, y: number): { x: number; y: number } {
  const wrap = (value: number, size: number): number => ((value % size) + size) % size;
  return {
    x: view.x + wrap(x * view.width - view.x, view.width),
    y: view.y + wrap(y * view.height - view.y, view.height),
  };
}
