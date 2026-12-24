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
  'music.drift': 'music-drift',
  'music.mangrove': 'music-mangrove',
  'music.lagoon': 'music-lagoon',
  'music.channel': 'music-channel',
  'music.sea': 'music-sea',
  'music.coast': 'music-coast',
  'music.uneasy': 'music-uneasy',
  'layer.chime': 'layer-chime',
  'layer.shimmer': 'layer-shimmer',
  'amb.drift': 'drift-bed',
  'amb.mangrove': 'mangrove-bed',
  'amb.lagoon': 'lagoon-bed',
  'amb.channel': 'channel-bed',
  'amb.sea': 'sea-bed',
  'amb.pools': 'pools-bed',
  'amb.cove': 'cove-bed',
  'amb.rain': 'rain',
  'amb.engine': 'engine',
  tap: ['tap-1', 'tap-2', 'tap-3', 'tap-4', 'tap-5', 'tap-6'],
  beat: ['beat-1', 'beat-2', 'beat-3', 'beat-4'],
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
  blowhole: ['blowhole-1', 'blowhole-2', 'blowhole-3'],
  wave: ['wave-1', 'wave-2', 'wave-3'],
  rasp: 'rasp',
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
  'amb.netDrag': 'its recording (T331)',
};

/**
 * How many semitones the two layers are moved to sound in the key of a track
 * (T175). They are in D; the tracks are in B, F, E flat, G with D, and E minor.
 */
export const LAYER_TUNE: Partial<Record<MusicName, number>> = {
  'music.drift': -3,
  'music.mangrove': 3,
  'music.lagoon': 1,
  'music.channel': 0,
  'music.sea': -3,
  'music.coast': 5,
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
  lagoon: { music: 'music.lagoon', ambience: 'amb.lagoon' },
  channel: { music: 'music.channel', ambience: 'amb.channel' },
  // The channel's water and track go on, with the engine over them when the net comes.
  shadow: { music: 'music.channel', ambience: 'amb.channel' },
  openSea: { music: 'music.sea', ambience: 'amb.sea' },
  // The coast after the story shares one piece, and each place has its own water (doc 17; T180).
  tidePools: { music: 'music.coast', ambience: 'amb.pools' },
  cove: { music: 'music.coast', ambience: 'amb.cove' },
  // A reef crackles with snapping shrimp, as the lagoon does.
  reef: { music: 'music.coast', ambience: 'amb.lagoon' },
  boulders: { music: 'music.coast', ambience: 'amb.pools' },
  blueEdge: { music: 'music.coast', ambience: 'amb.sea' },
  // The other life has no music (doc 18, level 4); its beds are made by code (T158).
  tank: { music: null, ambience: 'amb.tank' },
  bag: { music: null, ambience: 'amb.bag' },
  pond: { music: null, ambience: 'amb.pond' },
};
