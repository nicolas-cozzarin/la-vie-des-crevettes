import { seededRandom } from '../random';

/**
 * The other life's sounds, made by code, not recorded (doc 18, level 4,
 * "Sound"; T158): the tank's hum and its air, the bag's muffled slosh, the
 * pond's paddle wheels heard through the water with the pump's hum under
 * them, and the rush at the gate as the pond drains. Each is a bed that
 * loops without a seam. No music. Nothing here knows about the browser:
 * `SoundOut` turns the samples into a sound.
 */

/** A steady tone and its overtones, in hertz and levels. */
export interface HumTuning {
  hz: number;
  /** The level of each overtone: the first is the tone itself. */
  levels: readonly number[];
  /** Its level rises and falls this many times over the bed, by `depth`. */
  wobble: number;
  depth: number;
}

/** Noise through a band, in hertz, at a level. */
export interface WashTuning {
  low: number;
  high: number;
  level: number;
}

export interface TankBedTuning {
  /** Seconds of the bed. */
  length: number;
  hum: HumTuning;
  /** The hiss of the air stones. */
  air: WashTuning;
  /** Bubbles a second, their pitch from and to in hertz, how loud, and seconds to die. */
  bubbles: { rate: number; hz: [number, number]; level: [number, number]; decay: [number, number] };
}

export interface BagBedTuning {
  length: number;
  /** The water, heard through plastic. */
  water: WashTuning;
  /** The bag sways this many times over the bed; each sway sloshes. */
  sways: number;
  slosh: WashTuning & { seconds: number };
}

export interface PondBedTuning {
  length: number;
  /** The wheels' churn, heard through the water. */
  churn: WashTuning;
  /** Paddles hitting the water, this many over the bed, by `depth`. */
  paddles: number;
  depth: number;
  hum: HumTuning;
}

export interface RushTuning {
  length: number;
  rush: WashTuning;
  /** The deep roar under it. */
  roar: WashTuning;
  /** Gusts over the bed, by `depth`. */
  gusts: number;
  depth: number;
}

/** Seconds over which the end of a bed is laid over its start, so it loops with no seam. */
const SEAM = 0.25;
const TAU = Math.PI * 2;

/** One pole of low-pass, its step at a cutoff. */
function pole(hz: number, sampleRate: number): number {
  return 1 - Math.exp((-TAU * hz) / sampleRate);
}

/**
 * Noise through a band, as samples: `length` of them and `extra` more, the
 * same random seed giving the same noise. Two poles above and two below.
 */
function wash(
  length: number,
  sampleRate: number,
  tuning: WashTuning,
  random: () => number,
): Float32Array {
  const out = new Float32Array(length);
  const low = pole(tuning.high, sampleRate);
  const high = pole(tuning.low, sampleRate);
  let a = 0;
  let b = 0;
  let c = 0;
  let d = 0;
  for (let index = 0; index < length; index++) {
    const noise = random() * 2 - 1;
    a += low * (noise - a);
    b += low * (a - b);
    c += high * (b - c);
    d += high * (c - d);
    out[index] = b - d;
  }
  // As loud as asked, whatever the band: scaled by its own strength.
  let power = 0;
  for (const value of out) power += value * value;
  const rms = Math.sqrt(power / Math.max(1, length));
  const scale = rms > 0 ? (tuning.level * 0.3) / rms : 0;
  for (let index = 0; index < length; index++) out[index] = (out[index] ?? 0) * scale;
  return out;
}

/** A tone and its overtones, whole cycles over the bed so that it loops. */
function hum(length: number, sampleRate: number, tuning: HumTuning): Float32Array {
  const out = new Float32Array(length);
  const seconds = length / sampleRate;
  // Rounded to whole cycles over the bed's length.
  const hz = Math.round(tuning.hz * seconds) / seconds;
  const wobble = Math.round(tuning.wobble) / seconds;
  for (let index = 0; index < length; index++) {
    const time = index / sampleRate;
    let value = 0;
    tuning.levels.forEach((level, overtone) => {
      value += level * Math.sin(TAU * hz * (overtone + 1) * time);
    });
    out[index] = value * (1 - tuning.depth * 0.5 * (1 + Math.sin(TAU * wobble * time)));
  }
  return out;
}

/**
 * The bed, made `SEAM` seconds longer than it lasts, with that end laid over
 * its start: its last sample runs on into its first. Only for what does not
 * repeat (noise, bubbles): a tone in whole cycles loops by itself, and laid
 * over itself it would swell at the seam. `over`, if given, is added after,
 * and the whole kept within -1 to 1.
 */
function looped(
  made: Float32Array,
  length: number,
  sampleRate: number,
  over?: Float32Array,
): Float32Array {
  const seam = Math.min(Math.round(SEAM * sampleRate), made.length - length);
  const out = made.slice(0, length);
  for (let index = 0; index < seam; index++) {
    const into = index / seam;
    // Equal power: noise laid over noise keeps its loudness.
    const head = Math.sin((into * Math.PI) / 2);
    const tail = Math.cos((into * Math.PI) / 2);
    out[index] = (made[index] ?? 0) * head + (made[length + index] ?? 0) * tail;
  }
  for (let index = 0; index < length; index++) {
    const value = (out[index] ?? 0) + (over?.[index] ?? 0);
    out[index] = Math.max(-1, Math.min(1, value));
  }
  return out;
}

function sizes(seconds: number, sampleRate: number): { length: number; total: number } {
  const length = Math.round(seconds * sampleRate);
  return { length, total: length + Math.round(SEAM * sampleRate) };
}

function between(random: () => number, [from, to]: readonly [number, number]): number {
  return from + (to - from) * random();
}

/** The hatchery's tank: a pump's steady hum, the hiss of air, bubbles breaking. */
export function tankBed(sampleRate: number, tuning: TankBedTuning, seed = 1581): Float32Array {
  const random = seededRandom(seed);
  const { length, total } = sizes(tuning.length, sampleRate);
  const made = wash(total, sampleRate, tuning.air, random);
  // Each bubble rings once, a little higher as it goes, and dies fast.
  const count = Math.round(tuning.bubbles.rate * (total / sampleRate));
  for (let bubble = 0; bubble < count; bubble++) {
    const start = Math.floor(random() * total);
    const hz = between(random, tuning.bubbles.hz);
    const level = between(random, tuning.bubbles.level);
    const decay = between(random, tuning.bubbles.decay);
    const end = Math.min(total, start + Math.round(decay * 5 * sampleRate));
    let phase = 0;
    for (let index = start; index < end; index++) {
      const time = (index - start) / sampleRate;
      phase += (TAU * hz * (1 + time / (decay * 4))) / sampleRate;
      const envelope = level * Math.min(1, time / 0.002) * Math.exp(-time / decay);
      made[index] = (made[index] ?? 0) + envelope * Math.sin(phase);
    }
  }
  return looped(made, length, sampleRate, hum(length, sampleRate, tuning.hum));
}

/** Inside the bag: water heard through plastic, sloshing as the bag sways. */
export function bagBed(sampleRate: number, tuning: BagBedTuning, seed = 1582): Float32Array {
  const random = seededRandom(seed);
  const { length, total } = sizes(tuning.length, sampleRate);
  const water = wash(total, sampleRate, tuning.water, random);
  const slosh = wash(total, sampleRate, tuning.slosh, random);
  const seconds = length / sampleRate;
  const sway = Math.round(tuning.sways) / seconds;
  const made = new Float32Array(total);
  for (let index = 0; index < total; index++) {
    const time = index / sampleRate;
    // The water swells as the bag swings, and sloshes at each end of the swing.
    const swing = Math.sin(TAU * sway * time);
    const swell = 0.6 + 0.4 * swing * swing;
    const at = (time * sway) % 0.5;
    const since = at * (1 / sway);
    const burst = Math.exp(-since / tuning.slosh.seconds) * Math.min(1, since / 0.04);
    made[index] = (water[index] ?? 0) * swell + (slosh[index] ?? 0) * burst;
  }
  return looped(made, length, sampleRate);
}

/** The pond, from under the water: the wheels' churn, the paddles' beat, and a pump's hum. */
export function pondBed(sampleRate: number, tuning: PondBedTuning, seed = 1583): Float32Array {
  const random = seededRandom(seed);
  const { length, total } = sizes(tuning.length, sampleRate);
  const made = wash(total, sampleRate, tuning.churn, random);
  const seconds = length / sampleRate;
  const beat = Math.round(tuning.paddles) / seconds;
  for (let index = 0; index < total; index++) {
    const time = index / sampleRate;
    const paddle = 0.5 * (1 + Math.sin(TAU * beat * time));
    made[index] = (made[index] ?? 0) * (1 - tuning.depth + tuning.depth * paddle * paddle);
  }
  return looped(made, length, sampleRate, hum(length, sampleRate, tuning.hum));
}

/** The rush at the gate as the pond drains: hard water through a narrow passage, and its roar. */
export function drainRush(sampleRate: number, tuning: RushTuning, seed = 1584): Float32Array {
  const random = seededRandom(seed);
  const { length, total } = sizes(tuning.length, sampleRate);
  const rush = wash(total, sampleRate, tuning.rush, random);
  const roar = wash(total, sampleRate, tuning.roar, random);
  const seconds = length / sampleRate;
  const gust = Math.round(tuning.gusts) / seconds;
  const made = new Float32Array(total);
  for (let index = 0; index < total; index++) {
    const time = index / sampleRate;
    // Uneven gusts, every part of them in whole cycles over the bed.
    const swing = Math.sin(TAU * gust * time + 1.3 * Math.sin(TAU * gust * 3 * time));
    const level = 1 - tuning.depth * 0.5 * (1 + swing);
    made[index] = (rush[index] ?? 0) * level + (roar[index] ?? 0);
  }
  return looped(made, length, sampleRate);
}
