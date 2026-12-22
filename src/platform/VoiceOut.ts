/**
 * The narrator's recordings, through Web Audio (doc 05, "Voice"; T170). One
 * at a time. The music and the ambience stand back while she speaks. It is
 * told which file to say and decides nothing: which line has a recording that
 * still says its words is `core/audio/voice.ts`.
 */

export interface VoiceTuning {
  /** Seconds between the text beginning to show and the voice. */
  lead: number;
  /** A recording that takes longer than this to load is left out: the text is enough. Seconds. */
  late: number;
  /** The music and the ambience at this share while the voice speaks. */
  duck: number;
  /** Seconds they take to stand back and to return. */
  duckEase: number;
  /** Seconds a voice takes to fade when it is cut short. */
  fade: number;
}

interface Speaking {
  file: string;
  /** Null until it has loaded. */
  buffer: AudioBuffer | null;
  source: AudioBufferSourceNode | null;
  gain: GainNode | null;
  /** The context's time at which second 0 of the recording plays, or would have. */
  zero: number;
  /** Seconds already said when it was held. */
  said: number;
  held: boolean;
}

export class VoiceOut {
  private context: AudioContext | null = null;
  private out: AudioNode | null = null;
  private duck: GainNode | null = null;
  /** The files fetched ahead, still packed: a chapter's lines weigh less than one track. */
  private readonly files = new Map<string, Promise<ArrayBuffer | null>>();
  private speaking: Speaking | null = null;

  constructor(private readonly tuning: VoiceTuning) {}

  /** The browser lets sound play: where the voice goes, and what stands back for it. */
  connect(context: AudioContext, out: AudioNode, duck: GainNode): void {
    this.context = context;
    this.out = out;
    this.duck = duck;
  }

  /** The file being said, or null. */
  get saying(): string | null {
    return this.speaking?.file ?? null;
  }

  /** Fetch these ahead, one after another, and let go of any others. */
  async prepare(files: readonly string[]): Promise<void> {
    const wanted = new Set(files);
    for (const file of this.files.keys()) if (!wanted.has(file)) this.files.delete(file);
    for (const file of files) await this.fetch(file);
  }

  /** Fetch one that is about to be said. */
  load(file: string): void {
    void this.fetch(file);
  }

  /** Say a recording, now or as soon as it has loaded. It takes the place of any other. */
  say(file: string): void {
    const context = this.context;
    if (!context) return;
    this.stop();
    const speaking: Speaking = {
      file,
      buffer: null,
      source: null,
      gain: null,
      zero: context.currentTime + this.tuning.lead,
      said: 0,
      held: false,
    };
    this.speaking = speaking;
    const latest = context.currentTime + this.tuning.late;
    void this.fetch(file)
      // Decoding empties what it is given, so it is given a copy.
      .then((data) => (data ? context.decodeAudioData(data.slice(0)) : null))
      .catch(() => null)
      .then((buffer) => {
        if (this.speaking !== speaking) return;
        if (!buffer || (!speaking.held && context.currentTime > latest)) {
          this.speaking = null;
          return;
        }
        speaking.buffer = buffer;
        if (!speaking.held) this.play(speaking, 0, Math.max(speaking.zero, context.currentTime));
      });
  }

  /** The game stands still: the voice waits where it is. */
  hold(): void {
    const { speaking, context } = this;
    if (!speaking || !context || speaking.held) return;
    speaking.held = true;
    if (!speaking.source) return;
    speaking.said = Math.max(0, context.currentTime - speaking.zero);
    this.quiet(speaking);
  }

  /** The game goes on, and the voice with it. */
  goOn(): void {
    const { speaking, context } = this;
    if (!speaking || !context || !speaking.held) return;
    speaking.held = false;
    if (speaking.buffer) this.play(speaking, speaking.said, context.currentTime);
  }

  /** The line is gone: so is the voice. */
  stop(): void {
    const { speaking } = this;
    this.speaking = null;
    if (speaking) this.quiet(speaking);
  }

  private play(speaking: Speaking, from: number, at: number): void {
    const { context, out } = this;
    if (!context || !out || !speaking.buffer) return;
    const source = context.createBufferSource();
    source.buffer = speaking.buffer;
    const gain = context.createGain();
    source.connect(gain).connect(out);
    source.onended = () => {
      if (speaking.source !== source) return;
      speaking.source = null;
      if (this.speaking === speaking) this.speaking = null;
      this.standBack(false);
    };
    source.start(at, from);
    speaking.source = source;
    speaking.gain = gain;
    speaking.zero = at - from;
    this.standBack(true);
  }

  private quiet(speaking: Speaking): void {
    const { context } = this;
    const { source, gain } = speaking;
    speaking.source = null;
    speaking.gain = null;
    if (!context || !source || !gain) return;
    const { fade } = this.tuning;
    gain.gain.setTargetAtTime(0, context.currentTime, fade / 3);
    source.stop(context.currentTime + fade * 1.5);
    this.standBack(false);
  }

  /** The music and the ambience stand back for the voice, and return. */
  private standBack(speaking: boolean): void {
    const { context, duck } = this;
    if (!context || !duck) return;
    const { duck: share, duckEase } = this.tuning;
    duck.gain.setTargetAtTime(speaking ? share : 1, context.currentTime, duckEase / 3);
  }

  private fetch(file: string): Promise<ArrayBuffer | null> {
    const known = this.files.get(file);
    if (known) return known;
    const coming = fetch(`assets/audio/${file}`)
      .then((response) => (response.ok ? response.arrayBuffer() : null))
      .catch(() => null)
      .then((data) => {
        // One that did not come is asked for again the next time.
        if (!data) this.files.delete(file);
        return data;
      });
    this.files.set(file, coming);
    return coming;
  }
}
