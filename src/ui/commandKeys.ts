import { app } from '../app';
import type { Action } from '../core/input/actions';
import type { CapGroup } from './KeyCaps';

const MOVES = ['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as const;

/** What a stick is drawn as, for a finger and for a gamepad. */
const STICK: CapGroup = {
  shape: 'row',
  caps: [{ cap: { kind: 'picture', image: 'touch.stick.small' }, action: null }],
};

/** The keys that move the shrimp, one cross for each slot: or a stick. */
export function moveKeys(): CapGroup[] {
  return byKeys() ? slotsOf(MOVES, 'cross') : [STICK];
}

/** The two keys that steer the larva up and down: or a stick. */
export function steerKeys(): CapGroup[] {
  return byKeys() ? slotsOf(['moveUp', 'moveDown'], 'row') : [STICK];
}

/** What does an action, for the device in hand: each of its keys, or its button. `first` alone for a lesson. */
export function actionKeys(action: Action, first = false): CapGroup[] {
  const caps = app.capsOf(action);
  return (first ? caps.slice(0, 1) : caps).map((cap) => ({
    shape: 'row',
    caps: [{ cap, action }],
  }));
}

function byKeys(): boolean {
  return app.device === 'keys';
}

/** The keys of some actions, a group for each slot that holds them all. */
function slotsOf(actions: readonly Action[], shape: CapGroup['shape']): CapGroup[] {
  const { bindings } = app.settings;
  const groups = ([0, 1] as const)
    .filter((slot) => actions.every((action) => bindings[action][slot] !== null))
    .map((slot): CapGroup => ({
      shape,
      caps: actions.map((action) => ({
        cap: { kind: 'key', text: app.keyName(bindings[action][slot]) },
        action,
      })),
    }));
  if (groups.length > 0) return groups;
  // Bound here and there: the first key each one has.
  return [
    {
      shape,
      caps: actions.map((action) => ({
        cap: { kind: 'key', text: app.actionKey(action) },
        action,
      })),
    },
  ];
}
