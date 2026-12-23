import type { Action } from './actions';
import type { MenuKey } from './menuKeys';

/** What a gamepad says at one moment: how far each button is down, 0 to 1, and its left stick, -1 to 1. */
export interface PadMoment {
  buttons: readonly number[];
  x: number;
  y: number;
}

export type PadWay = 'up' | 'down' | 'left' | 'right';

/** What one button does, by its number in the browser's standard layout. */
export interface PadButton {
  button: number;
  /** While the game is played. */
  action?: Action;
  /** In a menu, on a page of the carnet. */
  menu?: MenuKey;
  /** The four arrows: they steer as the stick does. */
  way?: PadWay;
}

export interface PadTuning {
  /** A stick closer to its middle than this asks for nothing. */
  dead: number;
  /** While the pad is not in the hand, only a stick pushed this far counts: a worn one never rests. */
  take: number;
  /** In menus: how far a push has to go to choose, and how far back before it lets go. */
  menu: { push: number; keep: number };
  /** How far a trigger is pulled before it counts, and how far back before it lets go. */
  trigger: { pull: number; let: number };
  /** Held in a menu: seconds before the choice goes on by itself, and between two of them. */
  repeat: { after: number; every: number };
}

export interface PadNews {
  press: Action[];
  release: Action[];
  /** Which way to move: a direction of length 1, or none. */
  steer: { x: number; y: number };
  menu: MenuKey[];
  /** A button went down or the stick was pushed: the pad is in the player's hands. */
  touched: boolean;
}

/** These close the menu they open, so a menu hears them too. */
const OVER_MENUS: ReadonlySet<Action> = new Set<Action>(['pause', 'journal']);

const NOWHERE = { x: 0, y: 0 };

/**
 * Turns what a gamepad says, moment after moment, into actions and menu keys
 * (doc 03, "With a gamepad"; T275). A button acts when it goes down, for
 * the game or for the menu that is open then, never for both: the one that
 * chose "Resume" does not also eat, and a page turned does not also hide.
 */
export class PadReader {
  private readonly down = new Set<number>();
  /** The buttons that hold an action, from their press in play to their release. */
  private readonly holding = new Map<number, Action>();
  /** Where the stick or the arrows point, for menus. */
  private way: PadWay | null = null;
  private nextRepeat = Infinity;

  constructor(
    private readonly layout: readonly PadButton[],
    private readonly tuning: PadTuning,
  ) {}

  /**
   * `seconds` is the time now, `inMenu` whether a menu is listening, and
   * `inHand` whether the pad was the last thing the player used.
   */
  read(now: PadMoment, seconds: number, inMenu: boolean, inHand: boolean): PadNews {
    const news: PadNews = { press: [], release: [], steer: NOWHERE, menu: [], touched: false };
    for (const one of this.layout) this.readButton(one, now, inMenu, news);

    const far = Math.hypot(now.x, now.y);
    if (far >= this.tuning.take) news.touched = true;
    const pushed = far > (inHand || news.touched ? this.tuning.dead : this.tuning.take);
    const arrows = this.arrows();
    // In a menu the shrimp is not steered. A stick still held when it closes moves it again.
    if (!inMenu) {
      news.steer = arrows ?? (pushed ? { x: now.x / far, y: now.y / far } : NOWHERE);
    }
    this.readWay(now, seconds, inMenu, news);
    return news;
  }

  private readButton(one: PadButton, now: PadMoment, inMenu: boolean, news: PadNews): void {
    const { button, action, menu } = one;
    const { pull, let: back } = this.tuning.trigger;
    const was = this.down.has(button);
    const is = (now.buttons[button] ?? 0) > (was ? back : pull);
    if (is === was) return;
    if (!is) {
      this.down.delete(button);
      const held = this.holding.get(button);
      this.holding.delete(button);
      if (held && !this.isHeld(held)) news.release.push(held);
      return;
    }
    this.down.add(button);
    news.touched = true;
    if (inMenu && menu) news.menu.push(menu);
    if (!action || (inMenu && !OVER_MENUS.has(action))) return;
    if (!this.isHeld(action)) news.press.push(action);
    this.holding.set(button, action);
  }

  /** Two buttons may do the same: the action lasts until both are let go. */
  private isHeld(action: Action): boolean {
    return [...this.holding.values()].includes(action);
  }

  private pointing(way: PadWay): boolean {
    return this.layout.some((one) => one.way === way && this.down.has(one.button));
  }

  private arrows(): { x: number; y: number } | null {
    const x = (this.pointing('right') ? 1 : 0) - (this.pointing('left') ? 1 : 0);
    const y = (this.pointing('down') ? 1 : 0) - (this.pointing('up') ? 1 : 0);
    if (x === 0 && y === 0) return null;
    const far = Math.hypot(x, y);
    return { x: x / far, y: y / far };
  }

  /**
   * The choice moves once when the stick is pushed, then goes on while it is
   * held. A push that began in play does nothing in the menu that opened
   * over it, until it is let go.
   */
  private readWay(now: PadMoment, seconds: number, inMenu: boolean, news: PadNews): void {
    const { after, every } = this.tuning.repeat;
    const way = this.wayNow(now);
    if (!inMenu) {
      this.way = way;
      this.nextRepeat = Infinity;
    } else if (way !== this.way) {
      this.way = way;
      this.nextRepeat = seconds + after;
      if (way) news.menu.push(way);
    } else if (way && seconds >= this.nextRepeat) {
      this.nextRepeat = seconds + every;
      news.menu.push(way);
    }
  }

  private wayNow({ x, y }: PadMoment): PadWay | null {
    for (const way of ['up', 'down', 'left', 'right'] as const) if (this.pointing(way)) return way;
    const { push, keep } = this.tuning.menu;
    const along: Record<PadWay, number> = { up: -y, down: y, left: -x, right: x };
    // The way held stays the way until it is let go, so that a slant does not flicker.
    if (this.way && along[this.way] > keep) return this.way;
    if (Math.max(Math.abs(x), Math.abs(y)) < push) return null;
    if (Math.abs(y) >= Math.abs(x)) return y < 0 ? 'up' : 'down';
    return x < 0 ? 'left' : 'right';
  }
}

/** What is printed on a pad's buttons. */
export type PadFamily = 'letters' | 'shapes' | 'swapped';

/**
 * Which it is, from the name the browser gives it. Browsers write the maker
 * as words, as its number, or both. Anything unknown carries A, B, X and Y
 * the usual way, as most pads do.
 */
export function padFamily(id: string): PadFamily {
  if (/playstation|dualshock|dualsense|sony|\b0?54c\b/i.test(id)) return 'shapes';
  if (/nintendo|joy-?con|switch|\bpro controller|\b0?57e\b/i.test(id)) return 'swapped';
  return 'letters';
}
