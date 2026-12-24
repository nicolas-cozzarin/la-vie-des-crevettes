import Phaser from 'phaser';
import { app } from '../app';
import { CaptionLine, type Caption } from '../core/audio/captions';
import {
  engineLevel,
  ownLoops,
  ownPace,
  RELIEF,
  stageCue,
  strikeCue,
  type Cue,
  type OwnDoing,
} from '../core/audio/cues';
import { SoundMix, type MixInput, type MixLevels } from '../core/audio/mix';
import { heardFrom } from '../core/audio/near';
import { Patter } from '../core/audio/patter';
import { LOOP_NAMES, type EffectName } from '../core/audio/sounds';
import type { EventBus } from '../core/events';
import type { GameEvents } from '../core/gameEvents';
import type { FoodKind, PlaceId } from '../core/world/kinds';
import { AREA_SOUND, LAYER_TUNE } from '../data/sounds';
import { SOUND } from '../data/tuning';
import { t } from '../i18n';

const PLAYER = 'player';
/** Seconds between the two bells of an achievement. */
const SECOND_BELL = 0.6;
/** How many of the last sounds asked for the browser test can see. */
const HEARD_KEPT = 12;

/** Where the caption is drawn. */
export interface CaptionView {
  caption(text: string | null, alpha: number): void;
}

export interface AudioDirectorOptions {
  area: PlaceId;
  bus: EventBus<GameEvents>;
  hud: () => CaptionView | null;
  /** Pixels per second at a full walk and a full swim, to set how fast her legs are heard. */
  pace?: { walk: number; swim: number };
  /** The food the shrimp likes best, for its warm note. */
  favourite?: () => FoodKind | null;
  /** False: no music at all, not even the uneasy track or the layers (the other life; doc 18, level 4). */
  music?: boolean;
}

export interface AudioSnapshot {
  started: boolean;
  music: string | null;
  ambience: string | null;
  /** The recording the narrator is saying, or null. */
  voice: string | null;
  mix: MixLevels;
  /** The caption on screen, by its key, or null. None shows with captions off. */
  caption: string | null;
  /**
   * The last sounds asked for, oldest first, whether or not they have a file
   * yet. Heartbeats are counted apart: they come too often to keep here.
   */
  heard: string[];
  /** Heartbeats asked for so far (doc 18, `pulse`; T128). */
  heartbeats: number;
  /** Feet heard to come down so far, and beats of the swimmerets (T181). */
  steps: { taps: number; beats: number };
}

/**
 * Mixes music, ambience and effects from the mood and the game's events (doc
 * 05, doc 10 "Sound"). The rules are in `core/audio`; this listens, keeps the
 * captions, and tells the browser's sound what to do. One for each scene that
 * plays a place.
 */
export class AudioDirector {
  private readonly mix = new SoundMix(SOUND.mix);
  private readonly captions = new CaptionLine(SOUND.caption);
  private readonly stops: (() => void)[] = [];
  private readonly heard: string[] = [];
  private bellLeft = -1;
  private paused = false;
  private heartbeats = 0;
  private readonly feet = new Patter(SOUND.steps);
  private readonly swimmerets = new Patter(SOUND.strokes);
  private readonly steps = { taps: 0, beats: 0 };
  /** The engine's level now, and the one it is going to. */
  private engine = { now: 0, to: 0 };
  private drag = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly options: AudioDirectorOptions,
  ) {
    const sound = AREA_SOUND[options.area];
    const tune = sound.music ? LAYER_TUNE[sound.music] : undefined;
    app.sound.setArea(sound.music, sound.ambience, tune);
    const bus = options.bus;
    const on = <K extends keyof GameEvents>(type: K, handler: (event: GameEvents[K]) => void) =>
      this.stops.push(bus.on(type, handler));

    on('tailflip', ({ who }) => {
      if (who === PLAYER) this.play('tailFlip');
    });
    on('food:eaten', ({ who, kind, first }) => {
      if (who === PLAYER && (first || kind === options.favourite?.())) this.play('warmNote');
    });
    on('greeting', ({ a, b }) => {
      if (a === PLAYER || b === PLAYER) this.play('greeting');
    });
    on('cover:entered', ({ who }) => {
      if (who === PLAYER) this.play('rustle');
    });
    on('molt:phase', ({ who, phase }) => {
      if (who !== PLAYER) return;
      if (phase === 'molt') this.play('moltCrack');
      else if (phase === 'soft') this.play('moltRelease');
    });
    on('condition:changed', ({ who, condition, on: now }) => {
      if (who === PLAYER && condition === 'startled' && now) this.play('startle');
    });
    on('threat:stage', ({ kind, stage }) => {
      this.cue(stageCue(kind, stage));
      this.engine.to = engineLevel(kind, stage, SOUND.engine) ?? this.engine.to;
    });
    on('threat:strike', ({ kind }) => this.cue(strikeCue(kind)));
    on('threat:escaped', () => this.cue(RELIEF));

    // The narrator stops with the scene, and goes on with it from the same word.
    const onPause = () => {
      this.hush();
      app.sound.voice.hold();
    };
    const onResume = () => app.sound.voice.goOn();
    const { PAUSE, SLEEP, RESUME, WAKE } = Phaser.Scenes.Events;
    for (const event of [PAUSE, SLEEP]) scene.events.on(event, onPause);
    for (const event of [RESUME, WAKE]) scene.events.on(event, onResume);
    this.stops.push(() => {
      for (const event of [PAUSE, SLEEP]) scene.events.off(event, onPause);
      for (const event of [RESUME, WAKE]) scene.events.off(event, onResume);
    });
  }

  /** Once a frame, with the shrimp's state. */
  update(dt: number, state: MixInput & OwnDoing): void {
    this.paused = false;
    const levels = this.mix.step(dt, state);
    app.sound.setMix(
      this.options.music === false ? { ...levels, uneasy: 0, chime: 0, shimmer: 0 } : levels,
    );
    this.patter(dt, state);
    const loops = ownLoops(state);
    for (const name of LOOP_NAMES) app.sound.setLoop(name, loops[name]);
    this.stepEngine(dt);
    if (this.bellLeft >= 0) {
      this.bellLeft -= dt;
      if (this.bellLeft < 0) this.play('bell');
    }
    const { caption, alpha } = this.captions.step(dt);
    const on = app.settings.captions;
    this.options.hud()?.caption(on && caption ? this.words(caption) : null, alpha);
  }

  /** A small line has come: a low bell, two for an achievement (doc 12). */
  ring(bells: 1 | 2): void {
    this.play('bell');
    if (bells === 2) this.bellLeft = SECOND_BELL;
  }

  /**
   * The crackle of the rock garden, found by staying there (T108). Its sound
   * is part of the lagoon's ambience; the caption says it is there.
   */
  crackle(): void {
    this.caption({ key: 'caption.crackle', params: {} }, null);
  }

  /**
   * The long call in the deep, found by staying there, once and never
   * explained (doc 11, `thing.longSound`; T123).
   */
  longSound(): void {
    this.caption({ key: 'caption.longSound', params: {} }, this.play('longSound'));
  }

  /** Something strikes the water close by, and it is no threat: the pelican (doc 17; T225). */
  splash(): void {
    this.caption({ key: 'caption.strike', params: {} }, this.play('splash'));
  }

  /** A sound that comes from one spot, this many BL away: louder the nearer it is (T180). */
  near(name: keyof typeof SOUND.reach, away: number): void {
    const share = heardFrom(away, SOUND.reach[name]);
    if (share > 0) this.play(name, share);
  }

  /**
   * An engine far off, by day, comes or has gone (doc 18, `farEngine`; T135).
   */
  farEngine(on: boolean): void {
    this.engine.to = on ? SOUND.engine.far : 0;
    if (on) this.caption({ key: 'caption.engineFar', params: {} }, null);
  }

  /** Rain on the surface, 0 to 1 (doc 05, "Ambience"; T149). */
  rain(level: number): void {
    app.sound.setBed('amb.rain', level);
  }

  /** Out of thin water: a warm note (doc 18, `thinWater`; T126). */
  breatheEasy(): void {
    this.play('warmNote');
  }

  /**
   * The player's heart beat, at this many beats a second. Heard only while it
   * beats fast (doc 18, `pulse`; T128).
   */
  heartbeat(rate: number): void {
    if (rate < SOUND.heart.from) return;
    // Not kept with the last sounds: a racing heart would push every other one out.
    this.heartbeats += 1;
    app.sound.play('heartbeat');
  }

  /** The rush at the gate, 0 to 1, as the pond drains (T158). */
  rush(level: number): void {
    app.sound.setBed('amb.drain', level);
  }

  /** The net dragged along the bed, 0 far off to 1 overhead (D63). */
  netDrag(level: number): void {
    if (level === this.drag) return;
    this.drag = level;
    app.sound.setBed('amb.netDrag', level);
  }

  /** The white at the end of the other life: nothing is heard (doc 18, level 4). */
  silence(): void {
    this.hush();
    this.stopBeds();
    app.sound.setArea(null, null);
  }

  /** A companion takes fright and the player feels it: only a caption (doc 10, "Alarm"). */
  alarmed(name: string): void {
    this.caption({ key: 'caption.alarm', params: { name } }, null);
  }

  get snapshot(): AudioSnapshot {
    return {
      ...app.sound.snapshot,
      mix: { ...this.mix.levels },
      caption: app.settings.captions ? (this.captions.showing?.key ?? null) : null,
      heard: [...this.heard],
      heartbeats: this.heartbeats,
      steps: { ...this.steps },
    };
  }

  destroy(): void {
    this.hush();
    this.stopBeds();
    for (const stop of this.stops) stop();
    this.stops.length = 0;
    this.captions.clear();
  }

  /** The scene stops for a while, or the picture has gone: the shrimp's own sounds stop. */
  hush(): void {
    if (this.paused) return;
    this.paused = true;
    for (const name of LOOP_NAMES) app.sound.setLoop(name, 0);
  }

  /** What lies over a place's own bed goes with the place. */
  private stopBeds(): void {
    this.engine = { now: 0, to: 0 };
    this.rush(0);
    this.rain(0);
    this.netDrag(0);
    app.sound.setBed('amb.engine', 0);
  }

  /** Her legs, one by one. Not kept with the last sounds: they would push every other one out. */
  private patter(dt: number, doing: OwnDoing): void {
    const { pace: full } = this.options;
    if (!full) return;
    const pace = ownPace(doing, full);
    for (const { after, level } of this.feet.step(dt, pace.walk)) {
      this.steps.taps += 1;
      app.sound.play('tap', level, after);
    }
    for (const { after, level } of this.swimmerets.step(dt, pace.swim)) {
      this.steps.beats += 1;
      app.sound.play('beat', level, after);
    }
  }

  private stepEngine(dt: number): void {
    const { engine } = this;
    if (engine.now === engine.to) return;
    const most = dt / SOUND.engine.ease;
    engine.now += Math.max(-most, Math.min(most, engine.to - engine.now));
    app.sound.setBed('amb.engine', engine.now);
  }

  private cue(cue: Cue | null): void {
    if (!cue) return;
    const seconds = cue.sound ? this.play(cue.sound) : null;
    if (cue.caption) this.caption({ key: cue.caption, params: {} }, seconds);
  }

  private play(name: EffectName, share = 1): number | null {
    this.heard.push(name);
    if (this.heard.length > HEARD_KEPT) this.heard.shift();
    return app.sound.play(name, share);
  }

  private caption(caption: Caption, seconds: number | null): void {
    this.captions.show(caption, seconds);
  }

  private words(caption: Caption): string {
    return t(caption.key, caption.params);
  }
}
