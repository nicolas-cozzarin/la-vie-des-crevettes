import Phaser from 'phaser';
import { MOOD_EXPRESSIONS, type RigExpression, type RigLook } from '../art/expressions';
import type { Doing } from '../core/farm/pondCrowd';
import { TAU } from '../core/movement/angles';
import type { MotionMode } from '../core/movement/ShrimpMotion';
import { ShrimpRig } from '../entities/ShrimpRig';

/**
 * Moving pictures of the shrimp of `ShrimpRig`, for a crowd too large to draw
 * part by part (T193). The rig itself is drawn once into a texture, in the
 * moments of each thing a shrimp does, so near and far are the same body.
 */

/** Pixels a BL in the pictures: about what a body of the pond takes on a 1080p screen. */
const BL = 150;
/** A picture's reach from the point the body is placed by, in BL. */
const BEHIND = 0.88;
const AHEAD = 0.9;
const ACROSS = 0.52;
const WIDTH = Math.ceil((BEHIND + AHEAD) * BL);
const HEIGHT = Math.ceil(ACROSS * 2 * BL);
const COLUMNS = 7;
/** Seconds the rig is let settle into a posture before it is drawn, and its step. */
const SETTLE = 1.2;
const STEP = 1 / 30;

interface Loop {
  /** Pictures in the loop, and the seconds it stands for. */
  count: number;
  seconds: number;
  mode: MotionMode;
  /** BL a second the rig is told it moves, for its legs. */
  speed?: number;
  grazing?: boolean;
  grooming?: boolean;
}

/** What has pictures of its own. One dug into the sand (D51) lies still under it. */
type Drawn = Exclude<Doing, 'dig'>;

const LOOPS: Readonly<Record<Drawn, Loop>> = {
  rest: { count: 10, seconds: 2.5, mode: 'rest' },
  // One whole step of every leg: 0.4 BL of the bed.
  walk: { count: 8, seconds: 0.8, mode: 'walk', speed: 0.5 },
  graze: { count: 8, seconds: 1, mode: 'rest', grazing: true },
  groom: { count: 8, seconds: 1, mode: 'rest', grooming: true },
  swim: { count: 6, seconds: 5 / 8.5, mode: 'swim', speed: 1.2 },
  flip: { count: 2, seconds: 0.24, mode: 'dart', speed: 6 },
};
const DOINGS = Object.keys(LOOPS) as Drawn[];

export class ShrimpFrames {
  /** The point of a picture the body is placed by, as an image's origin. */
  readonly origin = { x: BEHIND / (BEHIND + AHEAD), y: 0.5 };

  /** `looks`: the bodies to draw, each with every loop. `name` tells these pictures from others. */
  constructor(
    private readonly scene: Phaser.Scene,
    private readonly name: string,
    private readonly looks: readonly Partial<RigLook>[],
  ) {
    for (let look = 0; look < looks.length; look++) {
      if (!scene.textures.exists(this.key(look))) this.make(look);
    }
    // A lost picture card forgets what was drawn: draw it again when it is back.
    const again = () => looks.forEach((_, look) => this.paint(look));
    const renderer = scene.renderer;
    renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, again);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () =>
      renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, again),
    );
  }

  /** The texture of one look. */
  key(look: number): string {
    return `${this.name}.${look}`;
  }

  /** The picture of a loop at a moment, in seconds of that loop. */
  frame(what: Doing, seconds: number): string {
    const doing = what === 'dig' ? 'rest' : what;
    const { count, seconds: length } = LOOPS[doing];
    const through = seconds / length;
    return `${doing}.${Math.floor((through - Math.floor(through)) * count) % count}`;
  }

  /** The scale that draws a body this many pixels long. */
  scale(bodyLengthPx: number): number {
    return bodyLengthPx / BL;
  }

  private make(look: number): void {
    const total = DOINGS.reduce((sum, doing) => sum + LOOPS[doing].count, 0);
    const rows = Math.ceil(total / COLUMNS);
    const texture = this.scene.textures.addDynamicTexture(
      this.key(look),
      COLUMNS * WIDTH,
      rows * HEIGHT,
    );
    if (!texture) throw new Error(`Could not create the pictures "${this.key(look)}"`);
    this.each((doing, index, x, y) => texture.add(`${doing}.${index}`, 0, x, y, WIDTH, HEIGHT));
    this.paint(look);
  }

  /** Each picture's place in the texture, row by row. */
  private each(call: (doing: Drawn, index: number, x: number, y: number) => void): void {
    let at = 0;
    for (const doing of DOINGS) {
      for (let index = 0; index < LOOPS[doing].count; index++) {
        call(doing, index, (at % COLUMNS) * WIDTH, Math.floor(at / COLUMNS) * HEIGHT);
        at += 1;
      }
    }
  }

  private paint(look: number): void {
    const texture = this.scene.textures.get(this.key(look)) as Phaser.Textures.DynamicTexture;
    texture.clear();
    let rig: ShrimpRig | null = null;
    this.each((doing, index, x, y) => {
      const loop = LOOPS[doing];
      if (index === 0) {
        rig?.destroy();
        rig = new ShrimpRig(this.scene, BL, 0, { ...this.looks[look], bodyLengthPx: BL });
      }
      if (!rig) return;
      const pose = {
        x: x + BEHIND * BL,
        y: y + ACROSS * BL,
        heading: 0,
        mode: loop.mode,
        vx: (loop.speed ?? 0) * BL,
        vy: 0,
        height: 0,
      };
      const feel = {
        expression: turning(loop.seconds),
        afraid: false,
        target: null,
        startled: false,
        grazing: loop.grazing === true,
        rubbing: loop.grooming ? (1 as const) : null,
      };
      // Settle first, then on by one picture's time.
      const seconds = index === 0 ? SETTLE : loop.seconds / loop.count;
      const steps = Math.max(1, Math.ceil(seconds / STEP));
      // The antennae trail behind where the body was: start each picture in place.
      if (index > 0) rig.setLook({}, true);
      for (let step = 0; step < steps; step++) rig.update(seconds / steps, pose, feel);
      rig.drawInto(texture);
      // Drawn now, and not when the rig has moved on.
      texture.render();
    });
    (rig as ShrimpRig | null)?.destroy();
  }
}

/** Calm, its sweeps timed so that the loop closes. */
function turning(seconds: number): RigExpression {
  const calm = MOOD_EXPRESSIONS.calm;
  return {
    ...calm,
    antennaSweepRate: TAU / seconds,
    antennaSweep: seconds < 2 ? 0.05 : calm.antennaSweep,
    antennuleRate: (TAU / seconds) * Math.max(1, Math.round((calm.antennuleRate * seconds) / TAU)),
  };
}
