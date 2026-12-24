import type { MixLevels } from '../core/audio/mix';
import {
  busOf,
  AMBIENCE_NAMES,
  EFFECT_NAMES,
  LOOP_NAMES,
  MUSIC_NAMES,
  type AmbienceName,
  type EffectName,
  type LoopName,
  type MusicName,
  type SoundName,
} from '../core/audio/sounds';
import { VoiceOut, type VoiceTuning } from './VoiceOut';

/**
 * The browser's sound, through Web Audio. It plays what the game asks for by
 * name and applies the levels of the mix; it decides nothing. A name with no
 * file plays nothing and fetches nothing. Browsers keep sound off until the
 * player presses a key or clicks, so the sound starts then (doc 03), and it
 * stops while the tab is hidden (doc 05, "Levels").
 */

export interface Volumes {
  master: number;
  music: number;
  ambience: number;
  effects: number;
  voice: number;
}

export interface SoundOutTuning {
  bus: { music: number; ambience: number; effects: number; voice: number; ceiling: number };
  crossfade: number;
  loopEase: number;
  /** How far a repeated effect strays each time, so that it is never twice the same: shares of its speed and level. */
  vary: Partial<Record<EffectName, { pitch: number; level: number }>>;
  voice: VoiceTuning;
}

/** Where a name's files are, without their ending. An effect with several plays a different one each time. */
export type FilesOf = (name: SoundName) => readonly string[];

/** A sound made by code: its samples at a sample rate, or null when it is a file. */
export type MadeOf = (name: SoundName) => ((sampleRate: number) => Float32Array) | null;

interface Playing {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

interface Graph {
  master: GainNode;
  heard: GainNode;
  music: GainNode;
  musicMuffle: BiquadFilterNode;
  area: GainNode;
  areaFilter: BiquadFilterNode;
  uneasy: GainNode;
  chime: GainNode;
  shimmer: GainNode;
  ambience: GainNode;
  ambienceMuffle: BiquadFilterNode;
  ambienceMix: GainNode;
  effects: GainNode;
  own: GainNode;
  ownFilter: BiquadFilterNode;
  /** The narrator: past the muffling and the silence of being cornered, which are the shrimp's. */
  voice: GainNode;
  /** The music and the ambience, which stand back while she speaks. */
  duck: GainNode;
}

const OWN_EFFECTS: ReadonlySet<EffectName> = new Set([
  'tap',
  'beat',
  'tailFlip',
  'greeting',
  'rustle',
  'moltCrack',
  'moltRelease',
  'startle',
  'heartbeat',
]);

/** The soft second sounds of the social and the curious mood. */
const LAYERS = ['layer.chime', 'layer.shimmer'] as const;

/** What a place brings with it, and lets go of. */
const AREA_NAMES: readonly SoundName[] = [...MUSIC_NAMES, ...AMBIENCE_NAMES];

/** Short enough that a level set on every frame follows without clicks. */
const SMOOTH = 0.03;

export class SoundOut {
  private context: AudioContext | null = null;
  private graph: Graph | null = null;
  /** By file, or by name for a sound made by code. */
  private readonly buffers = new Map<string, AudioBuffer | 'loading' | 'none'>();
  private readonly lastTake = new Map<EffectName, number>();
  private readonly ending: 'ogg' | 'm4a';
  private volumes: Volumes;
  private mix: MixLevels | null = null;
  private wanted: { music: MusicName | null; ambience: AmbienceName | null } = {
    music: null,
    ambience: null,
  };
  private music: { name: MusicName; playing: Playing } | null = null;
  private ambience: { name: AmbienceName; playing: Playing } | null = null;
  /** The uneasy track, the layers and the shrimp's own lasting sounds: always running, at their level. */
  private readonly held = new Map<SoundName, Playing>();
  private layerTune = 0;
  private readonly loopLevels = new Map<LoopName, number>();
  /** Beds laid over the area's, at their level: the rush at the gate (T158). */
  private readonly bedLevels = new Map<AmbienceName, number>();
  private hidden = false;
  /** The narrator's recordings. */
  readonly voice: VoiceOut;

  constructor(
    private readonly filesOf: FilesOf,
    private readonly tuning: SoundOutTuning,
    volumes: Volumes,
    private readonly madeOf: MadeOf = () => null,
  ) {
    this.volumes = { ...volumes };
    this.voice = new VoiceOut(tuning.voice);
    const probe = typeof Audio === 'function' ? new Audio() : null;
    this.ending = probe?.canPlayType('audio/ogg; codecs="vorbis"') ? 'ogg' : 'm4a';
  }

  /** Listen for keys and clicks, the first of which starts the sound, and for the tab being hidden. */
  attach(): void {
    window.addEventListener('keydown', this.unlock, true);
    window.addEventListener('pointerdown', this.unlock, true);
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  /** True once the browser lets sound play. */
  get started(): boolean {
    return this.context !== null && this.context.state === 'running';
  }

  /** Whether a voice would be heard: sound plays and neither slider is at zero. */
  get speaks(): boolean {
    return this.started && this.volumes.master > 0 && this.volumes.voice > 0;
  }

  setVolumes(volumes: Volumes): void {
    this.volumes = { ...volumes };
    this.applyVolumes();
  }

  /**
   * The area's calm track and its bed. They cross over when the area changes.
   * `layerTune` moves the two layers, in semitones, into the track's key.
   */
  setArea(music: MusicName | null, ambience: AmbienceName | null, layerTune = 0): void {
    this.wanted = { music, ambience };
    if (this.layerTune !== layerTune) {
      this.layerTune = layerTune;
      // They come back in the new key, as soon as the mood asks for them.
      for (const layer of LAYERS) {
        this.letGo(this.held.get(layer) ?? null);
        this.held.delete(layer);
      }
    }
    this.followArea();
  }

  setMix(levels: MixLevels): void {
    this.mix = levels;
    const graph = this.graph;
    if (!graph) return;
    this.to(graph.area.gain, levels.area);
    this.to(graph.areaFilter.frequency, levels.areaBright);
    this.to(graph.uneasy.gain, levels.uneasy);
    this.to(graph.chime.gain, levels.chime);
    this.to(graph.shimmer.gain, levels.shimmer);
    this.to(graph.ambienceMix.gain, levels.ambience);
    this.to(graph.musicMuffle.frequency, levels.muffle);
    this.to(graph.ambienceMuffle.frequency, levels.muffle);
    this.to(graph.own.gain, levels.own);
    this.to(graph.ownFilter.frequency, levels.ownBright);
    this.to(graph.heard.gain, levels.heard);
    for (const name of ['music.uneasy', 'layer.chime', 'layer.shimmer'] as const) {
      const level =
        name === 'music.uneasy'
          ? levels.uneasy
          : name === 'layer.chime'
            ? levels.chime
            : levels.shimmer;
      if (level > 0.001) this.hold(name);
    }
  }

  /** How loud one of the shrimp's own lasting sounds is now, 0 to 1. */
  setLoop(name: LoopName, level: number): void {
    this.loopLevels.set(name, level);
    if (level > 0.001) this.hold(name);
    const playing = this.held.get(name);
    if (playing && this.context) {
      playing.gain.gain.setTargetAtTime(level, this.context.currentTime, this.tuning.loopEase / 3);
    }
  }

  /**
   * A bed laid over the area's, on the ambience's slider, at a level from 0
   * to 1 that eases there: the rush at the gate as the pond drains (T158).
   */
  setBed(name: AmbienceName, level: number): void {
    this.bedLevels.set(name, level);
    if (level > 0.001) this.hold(name);
    const playing = this.held.get(name);
    if (playing && this.context) {
      playing.gain.gain.setTargetAtTime(level, this.context.currentTime, this.tuning.loopEase / 3);
    }
  }

  /**
   * Play a sound once, at this share of its level, `after` so many seconds.
   * Returns its length in seconds, or null when it has no file yet.
   */
  play(name: EffectName, share = 1, after = 0): number | null {
    const buffer = this.buffer(name, this.nextTake(name));
    const context = this.context;
    const graph = this.graph;
    if (!buffer || !context || !graph || this.hidden) return null;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const into = OWN_EFFECTS.has(name) ? graph.own : graph.effects;
    const vary = this.tuning.vary[name];
    if (vary || share !== 1) {
      const stray = (most = 0) => 1 + (Math.random() * 2 - 1) * most;
      source.playbackRate.value = stray(vary?.pitch);
      const gain = context.createGain();
      gain.gain.value = share * stray(vary?.level);
      source.connect(gain).connect(into);
    } else {
      source.connect(into);
    }
    source.start(after > 0 ? context.currentTime + after : 0);
    return buffer.duration / source.playbackRate.value;
  }

  /** What the browser test can ask. */
  get snapshot(): {
    started: boolean;
    music: string | null;
    ambience: string | null;
    voice: string | null;
  } {
    return {
      started: this.started,
      music: this.music?.name ?? null,
      ambience: this.ambience?.name ?? null,
      voice: this.voice.saying,
    };
  }

  /**
   * Starts the sound, or tries again. Some browsers take a button of a
   * gamepad for a key and some do not, and then the next key or click does it (T278).
   */
  readonly unlock = (): void => {
    if (this.context) {
      if (this.context.state === 'suspended' && !this.hidden) void this.context.resume();
      return;
    }
    const Context = window.AudioContext as typeof AudioContext | undefined;
    if (!Context) return;
    const context = new Context();
    this.context = context;
    this.graph = this.build(context);
    this.voice.connect(context, this.graph.voice, this.graph.duck);
    this.applyVolumes();
    if (this.mix) this.setMix(this.mix);
    this.followArea();
    for (const [name, level] of this.loopLevels) this.setLoop(name, level);
    for (const [name, level] of this.bedLevels) this.setBed(name, level);
    this.prepare();
  };

  private readonly onVisibility = (): void => {
    this.hidden = document.visibilityState === 'hidden';
    const context = this.context;
    if (!context) return;
    if (this.hidden) void context.suspend();
    else void context.resume();
  };

  private build(context: AudioContext): Graph {
    const gain = (value = 1) => {
      const node = context.createGain();
      node.gain.value = value;
      return node;
    };
    const lowpass = (hz: number) => {
      const node = context.createBiquadFilter();
      node.type = 'lowpass';
      node.frequency.value = hz;
      return node;
    };
    const open = 20000;
    const master = gain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -9;
    limiter.ratio.value = 8;
    master.connect(limiter).connect(context.destination);
    const heard = gain();
    heard.connect(master);

    const voice = gain();
    voice.connect(master);
    const duck = gain();
    duck.connect(heard);

    const music = gain();
    const musicMuffle = lowpass(open);
    musicMuffle.connect(music).connect(duck);
    const areaFilter = lowpass(open);
    const area = gain();
    area.connect(areaFilter).connect(musicMuffle);
    const uneasy = gain(0);
    const chime = gain(0);
    const shimmer = gain(0);
    for (const node of [uneasy, chime, shimmer]) node.connect(musicMuffle);

    const ambience = gain();
    const ambienceMuffle = lowpass(open);
    const ambienceMix = gain();
    ambienceMix.connect(ambienceMuffle).connect(ambience).connect(duck);

    const effects = gain();
    effects.connect(heard);
    const ownFilter = lowpass(open);
    const own = gain();
    own.connect(ownFilter).connect(effects);

    return {
      master,
      heard,
      music,
      musicMuffle,
      area,
      areaFilter,
      uneasy,
      chime,
      shimmer,
      ambience,
      ambienceMuffle,
      ambienceMix,
      effects,
      own,
      ownFilter,
      voice,
      duck,
    };
  }

  private applyVolumes(): void {
    const graph = this.graph;
    if (!graph) return;
    const { bus } = this.tuning;
    const v = this.volumes;
    this.to(graph.master.gain, v.master * bus.ceiling);
    this.to(graph.music.gain, v.music * bus.music);
    this.to(graph.ambience.gain, v.ambience * bus.ambience);
    this.to(graph.effects.gain, v.effects * bus.effects);
    this.to(graph.voice.gain, v.voice * bus.voice);
  }

  /** The area's track and bed: start what is wanted, let go of what is not. */
  private followArea(): void {
    const context = this.context;
    const graph = this.graph;
    if (!context || !graph) return;
    const { music, ambience } = this.wanted;
    if (this.music?.name !== music) {
      this.letGo(this.music?.playing ?? null);
      this.music = null;
      const buffer = music ? this.buffer(music) : null;
      if (music && buffer)
        this.music = { name: music, playing: this.start(buffer, graph.area, true) };
    }
    if (this.ambience?.name !== ambience) {
      this.letGo(this.ambience?.playing ?? null);
      this.ambience = null;
      const buffer = ambience ? this.buffer(ambience) : null;
      if (ambience && buffer) {
        this.ambience = { name: ambience, playing: this.start(buffer, graph.ambienceMix, true) };
      }
    }
  }

  /** Start a looping sound that stays, at its level: the uneasy track, a layer, an own sound. */
  private hold(name: SoundName): void {
    if (this.held.has(name)) return;
    const graph = this.graph;
    const buffer = this.buffer(name);
    if (!graph || !buffer) return;
    const into =
      name === 'music.uneasy'
        ? graph.uneasy
        : name === 'layer.chime'
          ? graph.chime
          : name === 'layer.shimmer'
            ? graph.shimmer
            : busOf(name) === 'ambience'
              ? graph.ambienceMix
              : graph.own;
    const playing = this.start(buffer, into, false);
    if ((LAYERS as readonly string[]).includes(name)) {
      playing.source.playbackRate.value = 2 ** (this.layerTune / 12);
    }
    // The uneasy track and the layers follow their bus gains; own sounds start silent.
    playing.gain.gain.value = busOf(name) === 'music' ? 1 : 0;
    this.held.set(name, playing);
  }

  private start(buffer: AudioBuffer, into: AudioNode, fadeIn: boolean): Playing {
    const context = this.context as AudioContext;
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = context.createGain();
    source.connect(gain).connect(into);
    if (fadeIn) {
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, context.currentTime, this.tuning.crossfade / 3);
    }
    source.start();
    return { source, gain };
  }

  private letGo(playing: Playing | null): void {
    const context = this.context;
    if (!playing || !context) return;
    const { crossfade } = this.tuning;
    playing.gain.gain.setTargetAtTime(0, context.currentTime, crossfade / 3);
    playing.source.stop(context.currentTime + crossfade * 1.5);
    window.setTimeout(() => this.release(), crossfade * 2000);
  }

  /**
   * Let go of the tracks and beds of places left behind. Decoded, three
   * minutes of music take about 60 MB; the browser keeps the packed file.
   */
  private release(): void {
    const kept = new Set<SoundName>(this.held.keys());
    for (const name of [this.wanted.music, this.wanted.ambience]) if (name) kept.add(name);
    const files = new Set([...kept].flatMap((name) => this.filesOf(name)));
    for (const name of AREA_NAMES) {
      for (const file of this.filesOf(name)) {
        if (!files.has(file) && this.buffers.get(file) instanceof AudioBuffer) {
          this.buffers.delete(file);
        }
      }
    }
  }

  /** The small sounds load as soon as sound may play, so that the first of each is heard. */
  private prepare(): void {
    const names: SoundName[] = [...EFFECT_NAMES, ...LOOP_NAMES];
    // One at a time: a sound made by code takes some of a frame.
    const next = () => {
      const name = names.shift();
      if (!name) return;
      for (let take = 0; take < Math.max(1, this.filesOf(name).length); take++) {
        this.buffer(name, take);
      }
      window.setTimeout(next, 0);
    };
    next();
  }

  /** Which of an effect's files plays now: any but the last one played. */
  private nextTake(name: EffectName): number {
    const count = this.filesOf(name).length;
    if (count < 2) return 0;
    const last = this.lastTake.get(name) ?? 0;
    const take = (last + 1 + Math.floor(Math.random() * (count - 1))) % count;
    this.lastTake.set(name, take);
    return take;
  }

  /** The decoded sound, or null while it loads or when it has no file. Loading starts here. */
  private buffer(name: SoundName, take = 0): AudioBuffer | null {
    const file = this.filesOf(name)[take];
    const known = this.buffers.get(file ?? name);
    if (known instanceof AudioBuffer) return known;
    if (known !== undefined) return null;
    const context = this.context;
    if (!context) return null;
    if (file === undefined) {
      const samples = this.madeOf(name)?.(context.sampleRate);
      if (!samples) {
        this.buffers.set(name, 'none');
        return null;
      }
      const buffer = context.createBuffer(1, samples.length, context.sampleRate);
      buffer.getChannelData(0).set(samples);
      this.buffers.set(name, buffer);
      return buffer;
    }
    this.buffers.set(file, 'loading');
    void fetch(`assets/audio/${file}.${this.ending}`)
      .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject(response.status)))
      .then((data) => context.decodeAudioData(data))
      .then((decoded) => {
        this.buffers.set(file, decoded);
        // A track or a lasting sound asked for while it loaded starts now.
        this.followArea();
        if (this.mix) this.setMix(this.mix);
        for (const [loop, level] of this.loopLevels) this.setLoop(loop, level);
        for (const [bed, level] of this.bedLevels) this.setBed(bed, level);
        // The place may have been left while its track loaded.
        this.release();
      })
      .catch(() => this.buffers.set(file, 'none'));
    return null;
  }

  private to(param: AudioParam, value: number): void {
    const context = this.context;
    if (!context || Math.abs(param.value - value) < 1e-4 * Math.max(1, value)) return;
    param.setTargetAtTime(value, context.currentTime, SMOOTH);
  }
}
