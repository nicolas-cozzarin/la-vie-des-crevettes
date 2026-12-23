import { bagBed, drainRush, pondBed, tankBed } from '../core/audio/farmBeds';
import { heartbeatSamples } from '../core/audio/heartbeat';
import type { AmbienceName, MusicName, SoundName } from '../core/audio/sounds';
import { SOUND } from './tuning';
import type { PlaceId } from '../core/world/kinds';

/**
 * The sound files the game has, by the name the code asks for. Each value is
 * the file's name under `public/assets/audio/`, without its ending: both an
 * `.ogg` and an `.m4a` must be there (doc 05, "Files"), and both need a row
 * in `CREDITS.md`. An effect may have several files: a different one plays each
 * time. A name with no file here is made by code (`MADE_SOUNDS`) or is silent
 * on purpose (`SILENT`).
 */
export const SOUND_FILES: Partial<Record<SoundName, string | readonly string[]>> = {
  'amb.drift': 'drift-bed',
  'amb.mangrove': 'mangrove-bed',
  'amb.lagoon': 'lagoon-bed',
  'amb.channel': 'channel-bed',
  'amb.sea': 'sea-bed',
  'amb.rain': 'rain',
  'amb.engine': 'engine',
  walk: 'walk',
  swim: 'swim',
  graze: 'graze',
  sense: 'sense',
  burrow: 'burrow',
  tailFlip: ['tail-1', 'tail-2'],
  warmNote: 'warm-note',
  greeting: 'greeting',
  rustle: ['rustle-1', 'rustle-2', 'rustle-3'],
  moltCrack: 'molt-crack',
  moltRelease: 'molt-release',
  bell: 'bell',
  threatCue: 'threat-cue',
  splash: 'splash',
  rush: 'rush',
  relief: 'relief',
  startle: 'startle',
  step: 'step',
  longSound: 'long-sound',
  menuTap: 'menu-tap',
  menuPage: 'menu-page',
};

/**
 * Sounds made by code instead of a file: the samples at a sample rate. Made
 * here, they need no file and no credit.
 */
export const MADE_SOUNDS: Partial<Record<SoundName, (sampleRate: number) => Float32Array>> = {
  heartbeat: (sampleRate) => heartbeatSamples(sampleRate, SOUND.heart),
  'amb.tank': (sampleRate) => tankBed(sampleRate, SOUND.farm.tank),
  'amb.bag': (sampleRate) => bagBed(sampleRate, SOUND.farm.bag),
  'amb.pond': (sampleRate) => pondBed(sampleRate, SOUND.farm.pond),
  'amb.drain': (sampleRate) => drainRush(sampleRate, SOUND.farm.drain),
};

/**
 * The names that play nothing yet, and what each waits for. A new name goes
 * here, or gets a sound: a test sees to it that none is silent by oversight.
 */
export const SILENT: Partial<Record<SoundName, string>> = {
  'music.drift': 'the music (doc 08)',
  'music.mangrove': 'the music (doc 08)',
  'music.uneasy': 'the music (doc 08)',
  'layer.chime': 'the music (doc 08)',
  'layer.shimmer': 'the music (doc 08)',
};

/** The files of a name, none when it has none. */
export function soundFiles(name: SoundName): readonly string[] {
  const files = SOUND_FILES[name];
  return files === undefined ? [] : typeof files === 'string' ? [files] : files;
}

/** Each area's calm track and ambience bed (doc 05, "Ambience"). Null: none yet. */
export const AREA_SOUND: Record<
  PlaceId,
  { music: MusicName | null; ambience: AmbienceName | null }
> = {
  drift: { music: 'music.drift', ambience: 'amb.drift' },
  mangrove: { music: 'music.mangrove', ambience: 'amb.mangrove' },
  lagoon: { music: null, ambience: 'amb.lagoon' },
  channel: { music: null, ambience: 'amb.channel' },
  // The channel's water, with the engine over it when the net comes.
  shadow: { music: null, ambience: 'amb.channel' },
  openSea: { music: null, ambience: 'amb.sea' },
  // The other life has no music (doc 18, level 4); its beds are made by code (T158).
  tank: { music: null, ambience: 'amb.tank' },
  bag: { music: null, ambience: 'amb.bag' },
  pond: { music: null, ambience: 'amb.pond' },
};
