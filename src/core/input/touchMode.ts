/** What the controls for a finger show (doc 03; T162). */
export type TouchMode =
  /** Nothing over the picture: its own words are touched. */
  | 'off'
  /** The stick, pause and the carnet. */
  | 'steer'
  /** The same, and every button. */
  | 'play'
  /** A way back. */
  | 'menu'
  /** A way back, and the paper follows the finger. */
  | 'book';

const MODES: readonly (readonly [scene: string, mode: TouchMode])[] = [
  ['Journal', 'book'],
  ['Settings', 'menu'],
  ['Controls', 'menu'],
  ['About', 'menu'],
  ['PondPage', 'menu'],
  ['Pause', 'off'],
  ['Title', 'off'],
  ['Play', 'play'],
  ['Drift', 'steer'],
  ['Tank', 'steer'],
  ['Bag', 'steer'],
];

/** The controls for the scenes that are running, those that lie on top first. */
export function touchModeFor(running: readonly string[]): TouchMode {
  return MODES.find(([scene]) => running.includes(scene))?.[1] ?? 'off';
}
