import { ACTIONS, type Action, type ActionInput } from './actions';
import type { Bindings } from './bindings';

export type ActionMode = 'hold' | 'toggle';

/** What presses an action without a key: the controls on the screen (T162), a gamepad (T275). */
export type Presser = 'finger' | 'pad';

/**
 * Turns key presses into actions. It knows nothing about the browser: an
 * adapter feeds it `keyDown` and `keyUp`, and the game calls `update` once
 * per frame before reading.
 */
export class ActionState implements ActionInput {
  private bindings: Bindings;
  private readonly modes = new Map<Action, ActionMode>();
  private readonly downCodes = new Set<string>();
  /** Actions held by a button that is no key, for each that has some. */
  private readonly pressed: Record<Presser, Set<Action>> = { finger: new Set(), pad: new Set() };
  /** Where each one's stick points, or nowhere. */
  private readonly sticks: Record<Presser, { x: number; y: number }> = {
    finger: { x: 0, y: 0 },
    pad: { x: 0, y: 0 },
  };
  /** What the game sees as held, after hold or toggle is applied. */
  private readonly active = new Set<Action>();
  private readonly queuedPressed = new Set<Action>();
  private readonly queuedReleased = new Set<Action>();
  private framePressed = new Set<Action>();
  private frameReleased = new Set<Action>();

  constructor(bindings: Bindings) {
    this.bindings = bindings;
  }

  setBindings(bindings: Bindings): void {
    this.bindings = bindings;
    this.reset();
  }

  /** In toggle mode one press starts the action and the next one stops it. */
  setMode(action: Action, mode: ActionMode): void {
    this.modes.set(action, mode);
    this.setActive(action, false);
  }

  /** Is this key bound to anything? The adapter uses it to decide what to swallow. */
  isBound(code: string): boolean {
    return this.actionsFor(code).length > 0;
  }

  keyDown(code: string): void {
    if (this.downCodes.has(code)) return; // key repeat
    const actions = this.actionsFor(code);
    const wasHeld = actions.map((action) => this.isPhysicallyDown(action));
    this.downCodes.add(code);
    actions.forEach((action, index) => {
      if (wasHeld[index]) return;
      if (this.modes.get(action) === 'toggle') {
        this.setActive(action, !this.active.has(action));
      } else {
        this.setActive(action, true);
      }
    });
  }

  keyUp(code: string): void {
    if (!this.downCodes.delete(code)) return;
    for (const action of this.actionsFor(code)) {
      if (this.modes.get(action) === 'toggle') continue;
      if (!this.isPhysicallyDown(action)) this.setActive(action, false);
    }
  }

  /** A button goes down, on the screen or on a pad: the same as a key bound to the action. */
  press(action: Action, by: Presser = 'finger'): void {
    const held = this.isPhysicallyDown(action);
    this.pressed[by].add(action);
    if (held) return;
    this.setActive(action, this.modes.get(action) === 'toggle' ? !this.active.has(action) : true);
  }

  release(action: Action, by: Presser = 'finger'): void {
    if (!this.pressed[by].delete(action) || this.modes.get(action) === 'toggle') return;
    if (!this.isPhysicallyDown(action)) this.setActive(action, false);
  }

  /**
   * A stick: a direction of length 1, or 0, 0. It may point any way. Pushing
   * it comes out of a Hide that a tap began: the thumb says where to go, and
   * needs no second tap first.
   */
  steer(x: number, y: number, by: Presser = 'finger'): void {
    const stick = this.sticks[by];
    const begins = stick.x === 0 && stick.y === 0 && (x !== 0 || y !== 0);
    if (begins && this.modes.get('hide') === 'toggle') this.setActive('hide', false);
    this.sticks[by] = { x, y };
  }

  /** One of them is put away or gone: everything it held is let go. */
  letGo(by: Presser): void {
    for (const action of [...this.pressed[by]]) this.release(action, by);
    this.sticks[by] = { x: 0, y: 0 };
  }

  /** Let go of everything, for instance when the window loses focus. */
  releaseAll(): void {
    this.downCodes.clear();
    this.forgetPressed();
    for (const action of ACTIONS) this.setActive(action, false);
  }

  /** Forget everything, including presses not yet seen by the game. */
  reset(): void {
    this.downCodes.clear();
    this.forgetPressed();
    this.active.clear();
    this.queuedPressed.clear();
    this.queuedReleased.clear();
    this.framePressed = new Set();
    this.frameReleased = new Set();
  }

  /**
   * Drop presses and releases the game has not seen yet, and keep what is held.
   * Used when play starts or resumes, so a key pressed in a menu does nothing.
   */
  clearQueued(): void {
    this.queuedPressed.clear();
    this.queuedReleased.clear();
    this.framePressed = new Set();
    this.frameReleased = new Set();
  }

  /** Call once per frame, before reading. */
  update(): void {
    this.framePressed = new Set(this.queuedPressed);
    this.frameReleased = new Set(this.queuedReleased);
    this.queuedPressed.clear();
    this.queuedReleased.clear();
  }

  isDown(action: Action): boolean {
    return this.active.has(action);
  }

  justPressed(action: Action): boolean {
    return this.framePressed.has(action);
  }

  justReleased(action: Action): boolean {
    return this.frameReleased.has(action);
  }

  axis(): { x: number; y: number } {
    for (const stick of [this.sticks.pad, this.sticks.finger]) {
      if (stick.x !== 0 || stick.y !== 0) return { ...stick };
    }
    const x = (this.isDown('moveRight') ? 1 : 0) - (this.isDown('moveLeft') ? 1 : 0);
    const y = (this.isDown('moveDown') ? 1 : 0) - (this.isDown('moveUp') ? 1 : 0);
    if (x !== 0 && y !== 0) return { x: x * Math.SQRT1_2, y: y * Math.SQRT1_2 };
    return { x, y };
  }

  private setActive(action: Action, on: boolean): void {
    if (on === this.active.has(action)) return;
    if (on) {
      this.active.add(action);
      this.queuedPressed.add(action);
      if (action === 'tailFlip') this.endToggled();
    } else {
      this.active.delete(action);
      this.queuedReleased.add(action);
    }
  }

  /** A tail flip ends what was toggled on (doc 10, "Activities"). */
  private endToggled(): void {
    for (const [action, mode] of this.modes) {
      if (mode === 'toggle') this.setActive(action, false);
    }
  }

  private forgetPressed(): void {
    for (const by of ['finger', 'pad'] as const) {
      this.pressed[by].clear();
      this.sticks[by] = { x: 0, y: 0 };
    }
  }

  private isPhysicallyDown(action: Action): boolean {
    const [first, second] = this.bindings[action];
    return (
      this.pressed.finger.has(action) ||
      this.pressed.pad.has(action) ||
      (first !== null && this.downCodes.has(first)) ||
      (second !== null && this.downCodes.has(second))
    );
  }

  private actionsFor(code: string): Action[] {
    return ACTIONS.filter((action) => {
      const pair = this.bindings[action];
      return pair[0] === code || pair[1] === code;
    });
  }
}
