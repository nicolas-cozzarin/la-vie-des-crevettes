import Phaser from 'phaser';
import { app } from '../app';
import { LARVA_BEATS } from '../art/painters/farm';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { EventBus } from '../core/events';
import { PartClock } from '../core/farm/farmLife';
import { TankMotion, type Round } from '../core/farm/tankMotion';
import { FeelingsModel, type FeelingsChange } from '../core/feelings/FeelingsModel';
import type { BondStage, FeelingsContext } from '../core/feelings/types';
import type { GameEvents } from '../core/gameEvents';
import { approach } from '../core/movement/angles';
import { newLife, type Life } from '../core/progress/life';
import { FARM_LINES, FARM_SAID } from '../data/story';
import { CAMERA, DRIFT, FARM, FEELINGS, FRAME, HUNGER, MOOD } from '../data/tuning';
import { debugState } from '../debug';
import { t } from '../i18n';
import { debugRequested } from '../platform/address';
import { AudioDirector } from '../systems/AudioDirector';
import { FarmGuide, type AimId } from '../systems/FarmGuide';
import { keepOtherLife } from '../systems/keep';
import { MoodPresenter } from '../systems/MoodPresenter';
import { Narrator } from '../systems/Narrator';
import type { GameHost, GameKey } from './games';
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
  /** Whether the floor is so light that the narrator's words are written dark. */
  lightFloor: boolean;
  /** How much of the usual dark edges of the view to take away, 0 to 1. */
  edges: number;
}

/** The middle of every room. Far from 0, so the view never meets the world's edge. */
export const MIDDLE = 4000;

/** The player on the event bus. */
const PLAYER = 'player';
/** Water that does not move. */
const STILL = { x: 0, y: 0 };

/**
 * A round room of the other life, seen from above (doc 18, level 4): the
 * hatchery's tank, then the bag. The postlarva swims in the Drift's last
 * shape, the wall stops it whichever way it goes, it feels as the larva of
 * the Drift does, and the part ends when its time is up. What the room holds,
 * how it looks, and what comes after it, is the scene's own. The rules are
 * in `core/farm`.
 */
export abstract class FarmRoomScene extends Phaser.Scene implements JournalHost, GameHost {
  protected abstract readonly part: 'tank' | 'bag';
  protected abstract readonly gameKey: GameKey;
  protected explore = false;
  protected life: Life = newLife();
  protected motion!: TankMotion;
  protected room!: Round;
  protected clock!: PartClock;
  protected bus!: EventBus<GameEvents>;
  protected feelings!: FeelingsModel;
  protected hud: HudScene | null = null;
  protected leaving = false;
  /** Says the aims, what comes of them and the facts (D48, D50). */
  private narrator!: Narrator;
  protected guide!: FarmGuide;
  /** Seconds the narrator has kept the next aim waiting. */
  private waited = 0;
  private presenter!: MoodPresenter;
  /** The room's bed, made by code, and no music (doc 18, level 4, "Sound"; T158). */
  private audio!: AudioDirector;
  private body!: Phaser.GameObjects.Image;
  private shadow!: Phaser.GameObjects.Image;
  private look!: RoomLook;
  private view = { x: 0, y: 0 };
  private larvae: string[] | null = null;

  init(data: FarmData): void {
    this.explore = data.explore === true;
    this.life = data.life ?? newLife();
    this.leaving = false;
  }

  /** What the room is. */
  protected abstract roomLook(): RoomLook;
  /** Draws the room round `room`, and makes what is in it. The postlarva is at `start`. */
  protected abstract build(room: Round, start: { x: number; y: number }): void;
  /** Where the postlarva starts. */
  protected startAt(room: Round): { x: number; y: number } {
    return { x: room.x, y: room.y };
  }
  /** How the water itself moves at a point, in pixels a second. Still, unless the room says. */
  protected carry?(x: number, y: number): { x: number; y: number };
  /** One step of what is in the room, after the postlarva's. */
  protected stepRoom?(dt: number): void;
  /** Draws what is in the room, once a frame. */
  protected drawRoom?(dt: number): void;
  /** The others close enough for company. */
  protected neighbours(): BondStage[] {
    return [];
  }
  /** Share of light the room takes away now, 0 to 1. */
  protected dim(): number {
    return 0;
  }
  /** Share of speed and turning left now, 1 for all. */
  protected slowNow(): number {
    return this.look.slow;
  }
  /** Radians the whole room is tilted now, as a bag sways. */
  protected tilt(): number {
    return 0;
  }
  /** Whether the view follows the postlarva now, or stays on the room's middle. */
  protected following(): boolean {
    return this.look.follows;
  }
  /** The colour the view goes to as the part ends. */
  protected endColor(): { r: number; g: number; b: number } {
    return { r: 0, g: 0, b: 0 };
  }

  /** What the part asks of the player, and what comes of it: once a frame (D50). */
  protected abstract stepAims(dt: number): void;
  /** An aim has lasted its longest and goes, not done. */
  protected aimOver?(aim: AimId): void;
  /** Seconds the part's clock may not pass yet: it waits for the player there. */
  protected waitAt(): number {
    return Infinity;
  }

  /**
   * Whether the next aim may be asked: the narrator has said what came
   * before, or has kept it waiting long enough.
   */
  protected ready(dt: number): boolean {
    this.waited = this.narrator.busy ? this.waited + dt : Infinity;
    if (this.waited < FARM.aims.breath) return false;
    this.waited = 0;
    return true;
  }

  /** What the other life finds is added to the save as it comes, unless exploring (T158). */
  private keepFound(): void {
    if (!this.explore) keepOtherLife(app.store, this.life);
  }
  /** Starts the next part, once the view has gone dark. */
  protected abstract next(): void;

  create(): void {
    const look = this.roomLook();
    this.look = look;
    this.larvae = null;
    // The place goes into the journal's Discoveries, with no line said (doc 12; T158).
    this.life.discoveries.add(`place.${this.part}`);
    this.keepFound();
    const camera = this.cameras.main;
    camera.setBackgroundColor(look.background);
    camera.setZoom(CAMERA.zoom * look.zoom);

    // The body's middle keeps half a body from the wall, so its head never goes into it.
    this.room = { x: MIDDLE, y: MIDDLE, r: look.radius - DRIFT.length.late / 2 };
    const start = this.startAt(this.room);
    this.motion = new TankMotion(FARM.tank.swim, start.x, start.y);
    this.motion.heading = -Math.PI / 2;
    this.clock = new PartClock(look.length);

    // Feelings: hunger and company run, as in the Drift.
    this.bus = new EventBus<GameEvents>();
    this.feelings = new FeelingsModel(FEELINGS, MOOD, { hunger: HUNGER.start.other });
    this.presenter = new MoodPresenter(camera, {
      hud: () => this.hud,
      reducedMotion: () => app.settings.reducedMotion,
      nameFeelings: () => app.settings.nameFeelings,
      word: (mood) => t(`mood.${mood}`),
      lighter: look.edges,
    });
    this.build({ x: MIDDLE, y: MIDDLE, r: look.radius }, start);

    // Light from straight above: the shadow lies right under the body.
    this.shadow = this.add
      .image(start.x, start.y, ensureTexture(this, 'shadow.soft'))
      .setDepth(DEPTH.bedAnimals - 1)
      .setAlpha(0.42);
    this.body = this.add
      .image(start.x, start.y, this.larvaPictures()[0] ?? '')
      .setDepth(DEPTH.midWater + 6);

    // The journal gains the place, with no line on screen (doc 18, "Journal").
    this.life.discoveries.add(`place.${this.part}`);
    this.view = look.follows ? { ...start } : { x: MIDDLE, y: MIDDLE };
    camera.centerOn(this.view.x, this.view.y);
    camera.fadeIn(FARM.fade * 1000, 0, 0, 0);

    // The player knows the keys by now: no first hints here.
    this.scene.launch('Hud', { larva: true, hints: false, dark: look.lightFloor });
    this.hud = this.scene.get('Hud') as HudScene;
    this.narrator = new Narrator(
      () => this.hud,
      this.life.narrated,
      this.life.placesSeen,
      FARM_LINES,
    );
    this.narrator.prepareLines(FARM_SAID[this.part]);
    this.guide = new FarmGuide(
      this.narrator,
      () => this.hud,
      this.life,
      () => this.keepFound(),
    );
    this.waited = 0;
    this.audio = new AudioDirector(this, {
      area: this.part,
      bus: this.bus,
      hud: () => this.hud,
      walkSpeed: 1,
      music: false,
    });

    debugState.farm = () => this.snapshot();
    debugState.audio = () => this.audio.snapshot;
    debugState.feelings = () => ({
      values: { ...this.feelings.values },
      mood: this.feelings.mood,
      forced: this.feelings.forcedMood,
      conditions: this.feelings.conditionList,
      waryLeft: this.feelings.waryRemaining,
      discovered: [...this.life.discoveries],
      curiousAbout: null,
    });

    // `?debug`: F7 moves time on to the end of the part.
    const stopDebug = debugRequested()
      ? app.keyboard.onDebugKey((key) => {
          if (key === 'time' && !this.clock.over) this.skip();
        })
      : null;
    const stopBlur = app.keyboard.onBlur(() => this.openPause());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopBlur();
      stopDebug?.();
      this.bus.clear();
      debugState.farm = null;
      debugState.feelings = null;
      debugState.audio = null;
      this.narrator.clear();
      this.guide.clear();
      this.audio.destroy();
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
    const frame = Math.min(deltaMs / 1000, FRAME.longest);
    const axis = this.leaving ? { x: 0, y: 0 } : actions.axis();
    let remaining = frame;
    while (remaining > 1e-6) {
      const dt = Math.min(remaining, FRAME.step);
      const carry = this.carry?.(this.motion.x, this.motion.y) ?? STILL;
      this.motion.step(dt, axis, this.room, this.slowNow(), carry);
      if (this.clock.step(dt, this.waitAt())) this.end();
      remaining -= dt;
    }
    this.stepRoom?.(frame);
    if (!this.leaving) this.stepAims(frame);
    this.stepFeelings(frame, axis.x !== 0 || axis.y !== 0);
    this.drawRoom?.(frame);
    this.draw();
    this.presenter.update(frame, {
      mood: this.feelings.mood,
      waryLeft: 0,
      x: this.motion.x,
      y: this.motion.y,
      target: null,
      sensing: false,
      dim: this.dim(),
    });
    this.narrator.update(frame);
    const over = this.guide.update(frame);
    if (over) this.aimOver?.(over);
    this.audio.update(frame, {
      mood: this.feelings.mood,
      hidden: false,
      wary: false,
      waryLeft: 0,
      frozen: false,
      soft: false,
      dark: 0,
      mode: 'rest',
      speed: 0,
      activity: 'free',
    });
    this.follow(frame);
    this.hud?.track(frame, axis.x !== 0 || axis.y !== 0, false);
  }

  /** What the browser test can ask. A room adds its own. */
  protected snapshot() {
    return {
      part: this.part,
      x: this.motion.x,
      y: this.motion.y,
      heading: this.motion.heading,
      time: this.clock.time,
      length: this.clock.length,
      wall: this.motion.atWall(this.room, 2),
      explore: this.explore,
      slow: this.slowNow(),
      narration: this.narrator.showing,
      aim: this.guide.current,
      aimsDone: [...this.guide.done],
      cards: [...this.life.cards],
    };
  }

  /** `?debug` F7: time moves on to the end. */
  protected skip(): void {
    this.clock.step(this.clock.length);
    this.end();
  }

  private stepFeelings(dt: number, moving: boolean): void {
    const context: FeelingsContext = {
      motion: 'swim',
      activity: 'drifting',
      hidden: false,
      nearCover: false,
      moving,
      tired: false,
      neighbours: this.neighbours(),
      companionWithin2: false,
      restingAgainstClose: false,
      curiosityPull: 0,
      threat: null,
      inCurrent: false,
      dayPhase: null,
    };
    this.report(this.feelings.step(dt, context));
  }

  private report(change: FeelingsChange): void {
    if (change.mood) {
      this.bus.emit('mood:changed', { who: PLAYER, ...change.mood });
      this.presenter.moodChanged(change.mood.to);
    }
    for (const { condition, on } of change.conditions) {
      this.bus.emit('condition:changed', { who: PLAYER, condition, on });
    }
  }

  /** The postlarva's pictures, its limbs in the moments of one beat (T191). */
  protected larvaPictures(): string[] {
    this.larvae ??= Array.from({ length: LARVA_BEATS }, (_, beat) =>
      ensureTexture(this, `farm.larva.${this.part}.${beat}`),
    );
    return this.larvae;
  }

  /** The picture for a point in the beat, counted in beats. */
  protected larvaAt(beat: number): string {
    const pictures = this.larvaPictures();
    return pictures[Math.floor((beat - Math.floor(beat)) * pictures.length)] ?? '';
  }

  private draw(): void {
    const { x, y, heading } = this.motion;
    // The body swells a little with each beat of its limbs.
    const beat = this.motion.push - 0.5;
    this.body.setTexture(this.larvaAt(this.motion.beat / (Math.PI * 2)));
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
    const camera = this.cameras.main;
    camera.setZoom(CAMERA.zoom * this.look.zoom * this.presenter.zoom);
    camera.setRotation(app.settings.reducedMotion ? 0 : this.tilt());
    if (!this.following()) return;
    const ease = approach(dt, CAMERA.followTime * 2);
    this.view.x += (this.motion.x - this.view.x) * ease;
    this.view.y += (this.motion.y - this.view.y) * ease;
    camera.centerOn(this.view.x, this.view.y);
  }

  /** The part is over: the view goes, then the next part comes. */
  private end(): void {
    if (this.leaving) return;
    this.leaving = true;
    const camera = this.cameras.main;
    const { r, g, b } = this.endColor();
    camera.fadeOut(FARM.fade * 1000, r, g, b);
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

  /** What the other life finds is kept as it comes, and nothing else of it is (T158). */
  keepNow(): void {
    this.keepFound();
  }
}
