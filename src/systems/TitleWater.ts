import type Phaser from 'phaser';
import { IMAGE_SCALE } from '../art/fit';
import { MOOD_EXPRESSIONS, STAGE_LOOKS } from '../art/expressions';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH, GAME_HEIGHT, GAME_WIDTH, TINTS } from '../config';
import { Pulse } from '../core/feelings/Pulse';
import { angleDiff } from '../core/movement/angles';
import { ShrimpMotion } from '../core/movement/ShrimpMotion';
import { seededRandom } from '../core/random';
import { Stroll } from '../core/title/stroll';
import { FRAME, MOTION, PULSE, TITLE } from '../data/tuning';
import { ShrimpRig } from '../entities/ShrimpRig';

/** The words of a menu stand at depth 0, so all of this is laid beneath them. */
const BENEATH = -DEPTH.interface;

/**
 * What is behind the words of the title (T161): the lagoon's sand under deep
 * water, the light moving over it, and one shrimp with nothing asked of it.
 * Its antennae turn to the entry that is chosen. With reduced motion the
 * light holds still and the shrimp stays where it stands.
 */
export class TitleWater {
  private readonly light: { sprite: Phaser.GameObjects.TileSprite; vx: number; vy: number }[];
  private readonly motion: ShrimpMotion;
  private readonly rig: ShrimpRig;
  private readonly stroll: Stroll;
  private readonly pulse = new Pulse(PULSE);
  /** Seconds since the choice moved, and where it stood. */
  private sinceMoved = Infinity;
  private lastChosenY: number | null = null;

  constructor(
    scene: Phaser.Scene,
    private readonly still: () => boolean,
  ) {
    const tile = (key: string, scale: number, depth: number) =>
      scene.add
        .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, ensureTexture(scene, key))
        .setOrigin(0)
        .setTileScale(scale / IMAGE_SCALE)
        .setDepth(BENEATH + depth);
    tile('lagoon.bed', TITLE.scale, DEPTH.bed);
    scene.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, TINTS.deepTeal, TITLE.deep)
      .setOrigin(0)
      .setDepth(BENEATH + DEPTH.bed + 1);
    this.light = TITLE.light.map(({ scale, alpha, vx, vy }) => ({
      sprite: tile('light.caustics', scale, DEPTH.surfaceLight).setBlendMode('ADD').setAlpha(alpha),
      vx,
      vy,
    }));

    const [first] = TITLE.stroll.stops;
    const { length } = TITLE;
    this.motion = new ShrimpMotion(
      { ...MOTION, bodyLengthPx: length, walkSpeed: TITLE.walk, walkToSwim: Infinity, turnRate: 1 },
      { x: first?.x ?? 0, y: first?.y ?? 0, heading: TITLE.heading },
    );
    this.stroll = new Stroll(TITLE.stroll, seededRandom(Date.now() >>> 0));
    this.rig = new ShrimpRig(scene, length, BENEATH + DEPTH.bedAnimals, STAGE_LOOKS.subAdult);
    this.update(0, null);
  }

  /** An entry behind it is let be: antennae bent back over the body look like fear. */
  private faces(entry: { x: number; y: number }): boolean {
    const { x, y, heading } = this.motion;
    const toward = Math.atan2(entry.y - y, entry.x - x);
    return Math.abs(angleDiff(toward, heading)) < TITLE.ahead;
  }

  /** `chosen`: where the chosen entry is, for the antennae. */
  update(seconds: number, chosen: { x: number; y: number } | null): void {
    const frame = Math.min(seconds, FRAME.longest);
    const step = this.still()
      ? { axis: { x: 0, y: 0 }, grooming: false }
      : this.stroll.step(frame, this.motion.x, this.motion.y);
    for (let left = frame; left > 1e-6; left -= FRAME.step) {
      this.motion.step(Math.min(left, FRAME.step), { ...step.axis, dart: false });
    }
    if (!this.still()) {
      for (const one of this.light) {
        one.sprite.tilePositionX += one.vx * frame;
        one.sprite.tilePositionY += one.vy * frame;
      }
    }
    // The choice moves: for a while the antennae turn to it.
    const y = chosen?.y ?? null;
    this.sinceMoved = y === this.lastChosenY ? this.sinceMoved + frame : 0;
    this.lastChosenY = y;
    const attends =
      this.sinceMoved < TITLE.attends && !step.grooming && chosen !== null && this.faces(chosen);
    this.pulse.step(frame, { mood: 'calm', wary: false, startled: false, asleep: false });
    this.rig.update(frame, this.motion, {
      expression: attends ? { ...MOOD_EXPRESSIONS.calm, aim: TITLE.aim } : MOOD_EXPRESSIONS.calm,
      afraid: false,
      target: attends ? chosen : null,
      startled: false,
      grooming: step.grooming,
      pulse: { swell: this.pulse.swell, shown: 1 },
      gut: TITLE.gut,
    });
  }
}
