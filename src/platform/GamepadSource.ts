import type { ActionState } from '../core/input/ActionState';
import type { MenuKey } from '../core/input/menuKeys';
import {
  PadReader,
  padFamily,
  type PadButton,
  type PadFamily,
  type PadTuning,
} from '../core/input/pad';

export interface GamepadSourceOptions {
  layout: readonly PadButton[];
  tuning: PadTuning;
  menuKey: (key: MenuKey) => void;
  /** Whether a menu is listening. */
  inMenu: () => boolean;
  /** Told when the pad is taken up, after a key, a click or a finger. */
  taken: () => void;
  /** Told of every button that goes down. */
  pressed: () => void;
  /** The pad in use is gone: its battery, its cable. */
  lost: () => void;
}

/** Fewer than these and it is no gamepad: browsers list pedals and headsets too. */
const LEAST = { buttons: 4, axes: 2 };

/**
 * Reads the browser's gamepads and feeds the game, as `KeyboardSource` and
 * `TouchPad` do (doc 03, "With a gamepad"; T275). Browsers send no events for
 * buttons, so it is asked once a frame. They hide a pad until one of its
 * buttons is pressed.
 *
 * One pad is read at a time, the one last pressed, so that a second one lying
 * on a table with a worn stick moves nothing.
 */
export class GamepadSource {
  private reader: PadReader;
  private index: number | null = null;
  private kind: PadFamily = 'letters';
  private inHand = false;
  /** Which pads had a button down at the last look. */
  private readonly busy = new Map<number, boolean>();

  constructor(
    private readonly state: ActionState,
    private readonly options: GamepadSourceOptions,
  ) {
    this.reader = this.fresh();
  }

  attach(): void {
    window.addEventListener('keydown', this.putDown, true);
    window.addEventListener('pointerdown', this.putDown, true);
  }

  /** Whether the pad is what the player used last, for the words that name a button. */
  get used(): boolean {
    return this.inHand;
  }

  /** Whether there is one, used last or not. */
  get connected(): boolean {
    return this.index !== null;
  }

  get family(): PadFamily {
    return this.kind;
  }

  /** Call once per frame, before the actions are updated. */
  poll(milliseconds: number): void {
    // Another window has the keyboard, and the pad with it.
    if (!document.hasFocus()) return;
    const pad = this.pick(pads());
    if (!pad) {
      this.lose();
      return;
    }
    const news = this.reader.read(
      { buttons: pad.buttons.map((one) => one.value), x: pad.axes[0] ?? 0, y: pad.axes[1] ?? 0 },
      milliseconds / 1000,
      this.options.inMenu(),
      this.inHand,
    );
    if (news.touched && !this.inHand) {
      this.inHand = true;
      this.options.taken();
    }
    if (news.press.length > 0 || news.menu.length > 0) this.options.pressed();
    for (const action of news.release) this.state.release(action, 'pad');
    for (const action of news.press) this.state.press(action, 'pad');
    this.state.steer(news.steer.x, news.steer.y, 'pad');
    for (const key of news.menu) this.options.menuKey(key);
  }

  /** The pad to read: the one read so far, unless a button has just gone down on another. */
  private pick(all: readonly Gamepad[]): Gamepad | null {
    const now = all.find((pad) => pad.index === this.index);
    let next = now ?? all.find(isBusy) ?? all.find((pad) => pad.mapping === 'standard') ?? all[0];
    for (const pad of all) {
      // One seen for the first time with a button down may be stuck.
      if (now && isBusy(pad) && this.busy.get(pad.index) === false) next = pad;
      this.busy.set(pad.index, isBusy(pad));
    }
    if (!next) return null;
    if (next !== now) {
      if (this.index !== null) this.letGo();
      this.index = next.index;
      this.kind = padFamily(next.id);
    }
    return next;
  }

  private lose(): void {
    if (this.index === null) return;
    this.letGo();
    this.index = null;
    this.busy.clear();
    if (!this.inHand) return;
    this.inHand = false;
    this.options.lost();
  }

  private letGo(): void {
    this.reader = this.fresh();
    this.state.letGo('pad');
  }

  private fresh(): PadReader {
    return new PadReader(this.options.layout, this.options.tuning);
  }

  private readonly putDown = (): void => {
    this.inHand = false;
  };
}

function isBusy(pad: Gamepad): boolean {
  return pad.buttons.some((one) => one.pressed);
}

/** Every gamepad the browser tells of. None where it has no such thing, or a page's frame forbids it. */
function pads(): Gamepad[] {
  try {
    return (navigator.getGamepads?.() ?? []).filter(
      (pad): pad is Gamepad =>
        pad !== null &&
        pad.connected &&
        pad.buttons.length >= LEAST.buttons &&
        pad.axes.length >= LEAST.axes,
    );
  } catch {
    return [];
  }
}
