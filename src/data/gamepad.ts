import type { Action } from '../core/input/actions';
import type { MenuKey } from '../core/input/menuKeys';
import type { PadButton, PadFamily } from '../core/input/pad';

/**
 * What each button of a gamepad does (doc 03, "With a gamepad"; T275), by its
 * number in the browser's standard layout. That goes by where a button is,
 * so the same place does the same on every make. Where two do the same, the
 * first here is the one that prompts name.
 */
export const PAD_LAYOUT: readonly PadButton[] = [
  // Under the right thumb: bottom, right, left, top.
  { button: 0, action: 'interact', menu: 'accept' },
  { button: 1, action: 'tailFlip', menu: 'back' },
  { button: 2, action: 'greet', menu: 'clear' },
  { button: 3, action: 'journal' },
  // The triggers, then the two above them, which also turn the carnet's pages.
  { button: 6, action: 'hide' },
  { button: 7, action: 'sense' },
  { button: 4, action: 'hide', menu: 'left' },
  { button: 5, action: 'sense', menu: 'right' },
  // The small ones in the middle.
  { button: 9, action: 'pause' },
  { button: 8, action: 'journal' },
  { button: 12, way: 'up' },
  { button: 13, way: 'down' },
  { button: 14, way: 'left' },
  { button: 15, way: 'right' },
];

/**
 * What is printed on the buttons, the same in every language. The small one
 * on the left has no name here: each make calls it something else.
 */
const PRINTED: Readonly<Record<PadFamily, Readonly<Record<number, string>>>> = {
  letters: { 0: 'A', 1: 'B', 2: 'X', 3: 'Y', 4: 'LB', 5: 'RB', 6: 'LT', 7: 'RT', 9: '☰' },
  shapes: { 0: '✕', 1: '○', 2: '□', 3: '△', 4: 'L1', 5: 'R1', 6: 'L2', 7: 'R2', 9: 'Options' },
  swapped: { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 9: '+' },
};

const named = (buttons: readonly PadButton[], family: PadFamily): string[] =>
  buttons.map((one) => PRINTED[family][one.button]).filter((name) => name !== undefined);

/** The names of the buttons that do an action, the one to name first. None for moving. */
export function padNames(action: Action, family: PadFamily): string[] {
  return named(
    PAD_LAYOUT.filter((one) => one.action === action),
    family,
  );
}

/** The name of the button that says a menu key. */
export function padMenuName(key: MenuKey, family: PadFamily): string {
  return (
    named(
      PAD_LAYOUT.filter((one) => one.menu === key),
      family,
    )[0] ?? ''
  );
}
