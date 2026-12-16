import Phaser from 'phaser';
import { app } from '../app';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { PartClock } from '../core/farm/farmLife';
import { TankMotion, type Round } from '../core/farm/tankMotion';
import { approach } from '../core/movement/angles';
import { newLife, type Life } from '../core/progress/life';
import { CAMERA, DRIFT, FARM, FRAME } from '../data/tuning';
import { debugState } from '../debug';
import { debugRequested } from '../platform/address';
import type { GameKey } from './games';
import type { HudScene } from './HudScene';
import type { JournalHost } from './JournalScene';

export interface FarmData {
  /** Opened by `?explore=tank` or `bag`: the same parts, and the life is never kept. */
  explore?: boolean;
  /** The life whose carnet the journal shows. A new one when left out. */
  life?: Life;
}

/** What a room of the other life is. */
export interface RoomLook {
  /** Seconds before the next part. */
  length: number;
  /** Pixels from the middle to the wall. */
  radius: number;
  /** The view's zoom, against the story's. */
  zoom: number;
  /** The share of speed and turning left, 1 for all. */
  slow: number;
  /** The colour beyond the wall. */
  background: string;
  /** Whether the view follows the postlarva, or stays on the room's middle. */
  follows: boolean;
  /** A tint for the clear body where the ground is light, or null. */
  bodyTint: number | null;
  /** How much of the usual dark edges of the view to take away, 0 to 1. */
  edges: number;
}

/** The middle of every room. Far from 0, so the view never meets the world's edge. */
const MIDDLE = 4000;

/**
 * A round room of the other life, seen from above (doc 18, level 4): the
 * hatchery's tank, then the bag. The postlarva swims in the Drift's last
 * shape, the wall stops it whichever way it goes, and the part ends when its
 * time is up. What the room looks like, and what comes after it, is the
 * scene's own. The rules are in `core/farm`.
 */
export abstract class FarmRoomScene extends Phaser.Scene implements JournalHost {
  protected abstract readonly part: 'tank' | 'bag';
  protected abstract readonly gameKey: GameKey;
  protected explore = false;
  protected life: Life = newLife();
  protected motion!: TankMotion;
  protected room!: Round;
  protected clock!: PartClock;
  protected hud: HudScene | null = null;
  protected leaving = false;
  private body!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private look!: RoomLook;
  private view = { x: 0, y: 0 };

  init(data: FarmData): void {
    this.explore = data.explore === true;
    this.life = data.life ?? newLife();
    this.leaving = false;
  }

  /** What the room is. */
  protected abstract roomLook(): RoomLook;
  /** Draws the room round `room`. */
  protected abstract paintRoom(room: Round): void;
  /** Starts the next part, once the view has gone dark. */
  protected abstract next(): void;

  create(): void {
    const look = this.roomLook();
    this.look = look;
    const camera = this.cameras.main;
    camera.setBackgroundColor(look.background);
    camera.setZoom(CAMERA.zoom * look.zoom);

    // The body's middle keeps half a body from the wall, so its head never goes into it.
    this.room = { x: MIDDLE, y: MIDDLE, r: look.radius - DRIFT.length.late / 2 };
    this.paintRoom({ x: MIDDLE, y: MIDDLE, r: look.radius });
    this.motion = new TankMotion(FARM.tank.swim, MIDDLE, MIDDLE);
    this.motion.heading = -Math.PI / 2;
    this.clock = new PartClock(look.length);

    // Light from straight above: the shadow lies right under the body.
    this.shadow = this.add
      .image(MIDDLE, MIDDLE, ensureTexture(this, 'shadow.soft'))
      .setDepth(DEPTH.bedAnimals - 1)
      .setAlpha(0.22);
    this.body = this.add
      .image(MIDDLE, MIDDLE, ensureTexture(this, 'larva.late'))
      .setDepth(DEPTH.midWater + 6);
    if (look.bodyTint !== null) this.body.setTint(look.bodyTint);

    // The journal gains the place, with no line on screen (doc 18, "Journal").
    this.life.discoveries.add(`place.${this.part}`);
    this.view = { x: MIDDLE, y: MIDDLE };
    camera.centerOn(MIDDLE, MIDDLE);
    camera.fadeIn(FARM.fade * 1000, 0, 0, 0);

    // The player knows the keys by now: no first hints here.
    this.scene.launch('Hud', { larva: true, hints: false });
    this.hud = this.scene.get('Hud') as HudScene;

    debugState.farm = () => ({
      part: this.part,
      x: this.motion.x,
      y: this.motion.y,
      heading: this.motion.heading,
      time: this.clock.time,
      length: this.clock.length,
      wall: this.motion.atWall(this.room, 2),
      explore: this.explore,
    });

    // `?debug`: F7 moves time on to the end of the part.
    const stopDebug = debugRequested()
      ? app.keyboard.onDebugKey((key) => {
          if (key === 'time' && !this.clock.over) {
            this.clock.step(this.clock.length);
            this.end();
          }
        })
      : null;
    const stopBlur = app.keyboard.onBlur(() => this.openPause());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopBlur();
      stopDebug?.();
      debugState.farm = null;
      this.hud = null;
      this.scene.stop('Hud');
    });
  }

  override update(_time: number, deltaMs: number): void {
    const actions = app.actions;
    if (!this.leaving && actions.justPressed('pause')) {
      this.openPause();
      return;
    }
    if (!this.leaving && actions.justPressed('journal')) {
      this.openJournal();
      return;
    }
    this.hud?.setEdges(0, this.look.edges);
    const frame = Math.min(deltaMs / 1000, FRAME.longest);
    const axis = this.leaving ? { x: 0, y: 0 } : actions.axis();
    let remaining = frame;
    while (remaining > 1e-6) {
      const dt = Math.min(remaining, FRAME.step);
      this.motion.step(dt, axis, this.room, this.look.slow);
      if (this.clock.step(dt)) this.end();
      remaining -= dt;
    }
    this.draw();
    this.follow(frame);
    this.hud?.track(frame, axis.x !== 0 || axis.y !== 0, false);
  }

  private draw(): void {
    const { x, y, heading } = this.motion;
    // The body swells a little with each beat of its limbs.
    const beat = this.motion.push - 0.5;
    const length = DRIFT.length.late;
    const scale = (length * 2) / this.body.width;
    this.body
      .setPosition(x, y)
      .setRotation(heading)
      .setScale(scale * (1 + 0.04 * beat));
    this.shadow
      .setPosition(x, y)
      .setRotation(heading)
      .setDisplaySize(length * 1.1, length * 0.4);
  }

  private follow(dt: number): void {
    if (!this.look.follows) return;
    const ease = approach(dt, CAMERA.followTime * 2);
    this.view.x += (this.motion.x - this.view.x) * ease;
    this.view.y += (this.motion.y - this.view.y) * ease;
    this.cameras.main.centerOn(this.view.x, this.view.y);
  }

  /** The part is over: the view goes, then the next part comes. */
  private end(): void {
    if (this.leaving) return;
    this.leaving = true;
    const camera = this.cameras.main;
    camera.fadeOut(FARM.fade * 1000, 0, 0, 0);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      app.actions.clearQueued();
      this.next();
    });
  }

  private openPause(): void {
    if (!this.scene.isActive() || this.leaving) return;
    this.scene.pause();
    this.scene.launch('Pause');
  }

  private openJournal(): void {
    if (!this.scene.isActive() || this.leaving) return;
    this.scene.pause();
    this.scene.launch('Journal', { game: this.gameKey, from: 'game' });
  }

  journalLife() {
    return { life: this.life, area: this.part, unreleased: debugRequested() };
  }
}
