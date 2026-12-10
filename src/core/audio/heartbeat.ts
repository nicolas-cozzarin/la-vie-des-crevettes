/**
 * A heartbeat made by code, not recorded: two soft low thumps, the second
 * smaller (doc 05, "Sound effects"; doc 18, `pulse`). Nothing here knows
 * about the browser: `SoundOut` turns the samples into a sound.
 */

export interface Thump {
  /** Seconds from the start. */
  at: number;
  /** Its pitch in hertz, once it has settled. It starts a little higher and falls. */
  hz: number;
  /** 0 to 1. */
  level: number;
  /** Seconds for it to die to about a third. */
  decay: number;
}

export interface HeartbeatTuning {
  /** Seconds of the whole sound. */
  length: number;
  thumps: readonly Thump[];
  /** How loud the octave above is, beside each thump: small speakers hear little else. */
  octave: number;
}

/** Seconds a thump takes to rise, so that it does not click. */
const RISE = 0.008;
/** How much higher a thump starts, and how fast it falls to its pitch, in seconds. */
const BEND = { share: 0.45, time: 0.035 };

/** The samples of one beat, at this sample rate, from -1 to 1. */
export function heartbeatSamples(sampleRate: number, tuning: HeartbeatTuning): Float32Array {
  const samples = new Float32Array(Math.round(tuning.length * sampleRate));
  for (const thump of tuning.thumps) {
    const start = Math.round(thump.at * sampleRate);
    let phase = 0;
    for (let index = start; index < samples.length; index++) {
      const time = (index - start) / sampleRate;
      const hz = thump.hz * (1 + BEND.share * Math.exp(-time / BEND.time));
      phase += (2 * Math.PI * hz) / sampleRate;
      const envelope = thump.level * Math.min(1, time / RISE) * Math.exp(-time / thump.decay);
      const wave = Math.sin(phase) + tuning.octave * Math.sin(2 * phase);
      samples[index] = (samples[index] ?? 0) + (envelope * wave) / (1 + tuning.octave);
    }
  }
  // Fade the very end, so the sound stops without a click.
  const fade = Math.min(samples.length, Math.round(0.02 * sampleRate));
  for (let index = 0; index < fade; index++) {
    const at = samples.length - 1 - index;
    samples[at] = (samples[at] ?? 0) * (index / fade);
  }
  return samples;
}
