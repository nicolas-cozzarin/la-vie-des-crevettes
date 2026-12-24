/**
 * Every sound the game asks for, by name: doc 05, "Sounds for the first
 * release". A name with no file plays nothing (`src/data/sounds.ts` says
 * which names have one). Nothing here knows about the engine.
 */

/** Music: one calm track per area, the uneasy track shared by all, and two layers. */
export const MUSIC_NAMES = [
  'music.drift',
  'music.mangrove',
  'music.lagoon',
  /** The channel, and on into the shadow. */
  'music.channel',
  'music.sea',
  /** The coast after the story: the tide pools and the cove (doc 17). */
  'music.coast',
  'music.uneasy',
  /** Joins while social: a slow chime pattern. */
  'layer.chime',
  /** Joins while curious: a light high shimmer. */
  'layer.shimmer',
] as const;
export type MusicName = (typeof MUSIC_NAMES)[number];

/** One bed per area, looping under the music. */
export const AMBIENCE_NAMES = [
  'amb.drift',
  'amb.mangrove',
  'amb.lagoon',
  'amb.channel',
  'amb.sea',
  'amb.pools',
  'amb.cove',
  /** Laid over a place's own bed: rain on the surface, and an engine far off or overhead. */
  'amb.rain',
  'amb.engine',
  /** The net's weight dragged along the bed, laid over the engine (D63). */
  'amb.netDrag',
  /** The other life's beds, made by code (T158). `amb.drain` lies over the pond's as it drains. */
  'amb.tank',
  'amb.bag',
  'amb.pond',
  'amb.drain',
] as const;
export type AmbienceName = (typeof AMBIENCE_NAMES)[number];

/** The shrimp's own sounds that last as long as what it does. */
export const LOOP_NAMES = ['graze', 'sense', 'burrow'] as const;
export type LoopName = (typeof LOOP_NAMES)[number];

/** Sounds played once. */
export const EFFECT_NAMES = [
  /** One foot down on the bed, and one beat of the swimmerets: a patter of many (T181). */
  'tap',
  'beat',
  'tailFlip',
  'warmNote',
  'greeting',
  'rustle',
  'moltCrack',
  'moltRelease',
  'bell',
  'threatCue',
  'splash',
  'rush',
  'relief',
  'startle',
  /** The heron's foot coming down in the water. */
  'step',
  /** The long call in the deep (doc 11, `thing.longSound`). */
  'longSound',
  /** The tide pools' blowhole as it bursts, and a small wave on the cove's beach (doc 17; T180). */
  'blowhole',
  'wave',
  /** The reef's spiny lobster (T180). */
  'rasp',
  /** The heart, heard while it beats fast. Made by code, not a file (doc 18, `pulse`; T128). */
  'heartbeat',
  'menuTap',
  'menuPage',
] as const;
export type EffectName = (typeof EFFECT_NAMES)[number];

export type SoundName = MusicName | AmbienceName | LoopName | EffectName;

export const SOUND_NAMES: readonly SoundName[] = [
  ...MUSIC_NAMES,
  ...AMBIENCE_NAMES,
  ...LOOP_NAMES,
  ...EFFECT_NAMES,
];

/** Which bus a sound plays on, for its volume slider. */
export type SoundBus = 'music' | 'ambience' | 'effects';

export function busOf(name: SoundName): SoundBus {
  if ((MUSIC_NAMES as readonly string[]).includes(name)) return 'music';
  if ((AMBIENCE_NAMES as readonly string[]).includes(name)) return 'ambience';
  return 'effects';
}
