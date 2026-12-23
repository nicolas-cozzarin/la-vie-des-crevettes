import type { VoiceList } from '../core/audio/voice';
import takes from './voice.json';

/**
 * The recordings of the narrator, one for each line and language, written by
 * `npm run voice -- add` and never by hand (`tools/voice/README.md`).
 */
export const VOICE: VoiceList = takes;
