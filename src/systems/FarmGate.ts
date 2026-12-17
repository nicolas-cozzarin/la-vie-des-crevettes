import type Phaser from 'phaser';
import { MOOD_EXPRESSIONS, STAGE_LOOKS } from '../art/expressions';
import { GATE } from '../art/painters/farm';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { OtherShrimp } from '../core/activity/Activity';
import type { WildShoal } from '../core/farm/lastNight';
import { seededRandom } from '../core/random';
import { ShrimpRig } from '../entities/ShrimpRig';

/** The gate's pictures are drawn this many BL across: the opening between the cheeks is 3 BL. */
const GATE_WIDTH = 4.4;
/** Seconds for the screen and the boards to be lifted out as the gate opens. */
const LIFT = 2.5;
/** The bag net's shadow on the clay: BL across, and BL out from the mouth. */
const NET = { size: 3.2, out: 1.6, alpha: 0.95 };
/**
 * The water running out once the gate is open: specks drawn out into short
 * lines, within `reach` BL of the mouth, moving toward it and out along the
 * passage, `long` BL long at full pull.
 */
const RUSH = { count: 22, reach: 4, long: 0.9, alpha: 0.5 };
/** The wild ones show fully within this many BL of the passage's middle, and not at all beyond `hidden`. */
const SHOWN = { full: 1.15, hidden: 1.85 };
/** Greet reaches the one at the screen from this many BL. */
const GREET = 2.4;
/** The one at the screen: Greet's id. Antennae touch through the mesh; nobody to bond with. */
export const WILD_ONE = 'wild.one';

/**
 * The gate in the pond's bottom bank, from inside (T157; doc 18, level 4):
 * the concrete passage out through the bank, the boards and the screen
 * across it while the pond is full, the wild shoal that the tide brings
 * past its far end on the last night, the one that comes up to the screen,
 * and, once the gate is open, the bag net's shadow on the clay.
 */
export class FarmGate {
  private readonly gate: Phaser.GameObjects.Image;
  private readonly boards: Phaser.GameObjects.Image;
  private readonly screen: Phaser.GameObjects.Image;
  private readonly net: Phaser.GameObjects.Image;
  private readonly wild: ShrimpRig[] = [];
  private shownCount = 0;
  private shoal: WildShoal | null = null;
  private opened = -1;
  private readonly rush: { image: Phaser.GameObjects.Image; x: number; y: number; age: number }[] =
    [];
  private readonly random = seededRandom(1574);

  constructor(
    scene: Phaser.Scene,
    /** The middle of the gate's mouth. Its passage runs out from there, down the picture. */
    readonly mouth: { x: number; y: number },
    private readonly bl: number,
    count: number,
  ) {
    const width = GATE_WIDTH * bl;
    const height = (width * GATE.height) / GATE.width;
    const place = (key: string, depth: number) =>
      scene.add
        .image(mouth.x, mouth.y, ensureTexture(scene, key))
        .setOrigin(0.5, 0)
        .setDisplaySize(width, height)
        .setDepth(depth);
    this.gate = place('farm.pond.gate', DEPTH.groundObjects + 1);
    this.boards = place('farm.pond.boards', DEPTH.groundObjects + 1.5);
    this.screen = place('farm.pond.screen', DEPTH.groundObjects + 3);
    this.net = scene.add
      .image(mouth.x, mouth.y + NET.out * bl, ensureTexture(scene, 'farm.pond.net'))
      .setDisplaySize(NET.size * bl, NET.size * bl)
      .setDepth(DEPTH.groundObjects + 1.2)
      .setAlpha(0);
    const streak = ensureTexture(scene, 'fx.streak');
    for (let index = 0; index < RUSH.count; index++) {
      const image = scene.add.image(0, 0, streak).setDepth(DEPTH.midWater).setVisible(false);
      this.rush.push({ image, x: 0, y: 0, age: Infinity });
    }
    for (let index = 0; index < count; index++) {
      const rig = new ShrimpRig(scene, bl, DEPTH.groundObjects + 2, STAGE_LOOKS.subAdult);
      rig.setVisible(false);
      this.wild.push(rig);
    }
  }

  /** The tide brings the wild shoal past (the last night). */
  watch(shoal: WildShoal | null): void {
    this.shoal = shoal;
  }

  /** The gate opens: the screen and the boards are lifted out, and the net's shadow shows. */
  open(): void {
    if (this.opened < 0) this.opened = 0;
  }

  /** The one at the screen, when the shrimp is near enough to touch antennae through it. */
  greetable(x: number, y: number): OtherShrimp[] {
    const one = this.shoal?.atScreen;
    if (!one) return [];
    const at = this.world(one.x, one.y);
    return Math.hypot(at.x - x, at.y - y) <= GREET * this.bl ? [{ id: WILD_ONE, ...at }] : [];
  }

  /** Where the one at the screen is, for the antennae of a greeting. */
  where(id: string): { x: number; y: number } | null {
    const one = this.shoal?.atScreen;
    return id === WILD_ONE && one ? this.world(one.x, one.y) : null;
  }

  /** How far a point is from the gate's mouth, in BL, for the end of the draining. */
  fromMouth(x: number, y: number): number {
    return Math.hypot(x - this.mouth.x, y - this.mouth.y) / this.bl;
  }

  /** `pull`: BL a second the draining water pulls toward the gate now, 0 before it opens. */
  draw(dt: number, pull = 0): void {
    if (this.opened >= 0) {
      this.opened += dt;
      const left = Math.max(0, 1 - this.opened / LIFT);
      this.boards.setAlpha(left);
      this.screen.setAlpha(left);
      this.net.setAlpha(NET.alpha * (1 - left));
    }
    this.drawRush(dt, pull);
    const ones = this.shoal?.ones ?? [];
    const staying = this.shoal?.atScreen ?? null;
    this.shownCount = 0;
    this.wild.forEach((rig, index) => {
      const one = ones[index];
      const shown = one
        ? Math.max(0, Math.min(1, (SHOWN.hidden - Math.abs(one.x)) / (SHOWN.hidden - SHOWN.full)))
        : 0;
      if (!one || shown <= 0) {
        rig.setVisible(false);
        return;
      }
      rig.setVisible(true);
      rig.setAlpha(shown);
      this.shownCount += 1;
      const at = this.world(one.x, one.y);
      rig.update(
        dt,
        {
          x: at.x,
          y: at.y,
          heading: one.heading,
          mode: one === staying ? 'rest' : 'swim',
          vx: one === staying ? 0 : Math.cos(one.heading) * this.bl,
          vy: one === staying ? 0 : Math.sin(one.heading) * this.bl,
          height: 1,
        },
        { expression: MOOD_EXPRESSIONS.calm, afraid: false, target: null, startled: false },
      );
    });
  }

  /** For the debug snapshot. */
  get shown(): { wild: number; atScreen: boolean; open: boolean } {
    return {
      wild: this.shownCount,
      atScreen: this.shoal?.atScreen != null,
      open: this.opened >= 0,
    };
  }

  /** The water running toward the mouth and out along the passage, faster as the pull grows. */
  private drawRush(dt: number, pull: number): void {
    const bl = this.bl;
    const speed = Math.max(pull, 0.6) * 2 * bl;
    for (const one of this.rush) {
      if (pull <= 0) {
        one.image.setVisible(false);
        continue;
      }
      one.age += dt;
      // Out past the far end of the passage, or long gone: placed again round the mouth.
      if (one.age > 3 || one.y > this.mouth.y + 4.5 * bl) {
        const angle = Math.PI + this.random() * Math.PI;
        const reach = (0.3 + this.random()) * RUSH.reach * 0.5 * bl;
        one.x = this.mouth.x + Math.cos(angle) * reach;
        one.y = this.mouth.y + Math.sin(angle) * reach * 0.8;
        one.age = 0;
      }
      // Toward the mouth on the pond's side; straight out along the passage beyond it.
      const inPassage = one.y > this.mouth.y;
      const dx = inPassage ? 0 : this.mouth.x - one.x;
      const dy = inPassage ? 1 : this.mouth.y + 0.2 * bl - one.y;
      const away = Math.hypot(dx, dy) || 1;
      one.x += (dx / away) * speed * dt;
      one.y += (dy / away) * speed * dt;
      const fade = Math.min(1, one.age / 0.4, (3 - one.age) / 0.6);
      one.image
        .setVisible(true)
        .setPosition(one.x, one.y)
        .setRotation(Math.atan2(dy, dx))
        .setDisplaySize(RUSH.long * bl * Math.min(1, pull / 1.5 + 0.3), 5)
        .setAlpha(RUSH.alpha * Math.min(1, pull) * Math.max(0, fade));
    }
  }

  destroy(): void {
    for (const one of this.rush) one.image.destroy();
    this.rush.length = 0;
    this.gate.destroy();
    this.boards.destroy();
    this.screen.destroy();
    this.net.destroy();
    for (const rig of this.wild) rig.destroy();
    this.wild.length = 0;
  }

  private world(x: number, y: number): { x: number; y: number } {
    return { x: this.mouth.x + x * this.bl, y: this.mouth.y + y * this.bl };
  }
}
