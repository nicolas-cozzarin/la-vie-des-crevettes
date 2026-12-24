import type { Action } from '../core/input/actions';

/**
 * Every command in the pause menu's list (doc 03, "Lessons"; T308), by the end
 * of its key `command.<id>` (doc 13), the ones used most first. Moving is four
 * actions, told as one.
 */
export const COMMANDS: readonly { id: string; action: Action | null }[] = [
  { id: 'move', action: null },
  { id: 'eat', action: 'interact' },
  { id: 'sense', action: 'sense' },
  { id: 'hide', action: 'hide' },
  { id: 'dart', action: 'tailFlip' },
  { id: 'greet', action: 'greet' },
  { id: 'journal', action: 'journal' },
  { id: 'pause', action: 'pause' },
];
