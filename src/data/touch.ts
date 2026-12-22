import type { Action } from '../core/input/actions';

/**
 * The buttons under the right thumb (doc 03, "On a phone or tablet"; T162):
 * where each stands from the bottom right corner to its middle, and how wide
 * it is, in CSS pixels, so that a thumb finds them the same size on a phone
 * and on a tablet. The pictures are those of "What shrimp do".
 */
export interface TouchButton {
  action: Action;
  image: string;
  right: number;
  bottom: number;
  size: number;
}

export const TOUCH_BUTTONS: readonly TouchButton[] = [
  { action: 'interact', image: 'icon.do.pick', right: 66, bottom: 62, size: 84 },
  { action: 'tailFlip', image: 'icon.do.tailFlip', right: 156, bottom: 48, size: 68 },
  { action: 'hide', image: 'icon.do.hide', right: 54, bottom: 152, size: 68 },
  { action: 'sense', image: 'icon.do.flick', right: 136, bottom: 128, size: 60 },
  { action: 'greet', image: 'icon.do.touch', right: 50, bottom: 226, size: 56 },
];

/** The small ones at the top, while the game is played. */
export const TOUCH_CORNERS = {
  pause: 'touch.pause',
  journal: 'icon.tab.discoveries',
} as const;

/** The picture that stands for an action where a prompt would name its key. */
export function touchImage(action: Action): string | null {
  if (action === 'pause' || action === 'journal') return TOUCH_CORNERS[action];
  return TOUCH_BUTTONS.find((one) => one.action === action)?.image ?? null;
}
