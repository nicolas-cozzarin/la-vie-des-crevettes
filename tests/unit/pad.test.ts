import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../../src/core/input/actions';
import { PadReader, padFamily, type PadMoment } from '../../src/core/input/pad';
import { PAD_LAYOUT, padMenuName, padNames } from '../../src/data/gamepad';
import { PAD } from '../../src/data/tuning';

const A = 0;
const B = 1;
const Y = 3;
const LB = 4;
const LT = 6;
const START = 9;
const UP = 12;
const RIGHT = 15;

/** A pad with these buttons down and its stick there. */
function pad(down: readonly number[] = [], x = 0, y = 0): PadMoment {
  return { buttons: Array.from({ length: 17 }, (_, at) => (down.includes(at) ? 1 : 0)), x, y };
}

function reader() {
  const pads = new PadReader(PAD_LAYOUT, PAD);
  return {
    play: (now: PadMoment, inHand = true) => pads.read(now, 0, false, inHand),
    menu: (now: PadMoment, seconds = 0) => pads.read(now, seconds, true, true),
  };
}

describe('a gamepad in play', () => {
  it('presses an action when a button goes down and lets it go when it comes up', () => {
    const { play } = reader();
    expect(play(pad([A])).press).toEqual(['interact']);
    expect(play(pad([A])).press).toEqual([]);
    expect(play(pad()).release).toEqual(['interact']);
  });

  it('holds an action until both of its buttons are up', () => {
    const { play } = reader();
    expect(play(pad([LT])).press).toEqual(['hide']);
    expect(play(pad([LT, LB])).press).toEqual([]);
    expect(play(pad([LB])).release).toEqual([]);
    expect(play(pad()).release).toEqual(['hide']);
  });

  it('counts a trigger once it is well pulled, and does not flutter at that point', () => {
    const { play } = reader();
    const pulled = (far: number): PadMoment => {
      const now = pad();
      return { ...now, buttons: now.buttons.map((_, at) => (at === LT ? far : 0)) };
    };
    expect(play(pulled(0.15)).press).toEqual([]);
    expect(play(pulled(0.4)).press).toEqual(['hide']);
    expect(play(pulled(0.3)).release).toEqual([]);
    expect(play(pulled(0.1)).release).toEqual(['hide']);
  });

  it('steers any way, never faster nor slower than the keys', () => {
    const { play } = reader();
    const { x, y } = play(pad([], 0.4, -0.3)).steer;
    expect(x).toBeCloseTo(0.8);
    expect(y).toBeCloseTo(-0.6);
    expect(play(pad([], 0.1, 0.1)).steer).toEqual({ x: 0, y: 0 });
  });

  it('steers with the arrows too, slanted when two are down', () => {
    const { play } = reader();
    expect(play(pad([UP])).steer).toEqual({ x: 0, y: -1 });
    const { x, y } = play(pad([UP, RIGHT])).steer;
    expect(x).toBeCloseTo(Math.SQRT1_2);
    expect(y).toBeCloseTo(-Math.SQRT1_2);
  });

  it('leaves a worn stick alone while the player uses something else', () => {
    const { play } = reader();
    const worn = play(pad([], 0.35, 0), false);
    expect(worn.steer).toEqual({ x: 0, y: 0 });
    expect(worn.touched).toBe(false);
    const pushed = play(pad([], 0.8, 0), false);
    expect(pushed.steer).toEqual({ x: 1, y: 0 });
    expect(pushed.touched).toBe(true);
  });
});

describe('a gamepad in a menu', () => {
  it('confirms and goes back, and asks nothing of the shrimp', () => {
    const { menu } = reader();
    const chosen = menu(pad([A]));
    expect(chosen.menu).toEqual(['accept']);
    expect(chosen.press).toEqual([]);
    menu(pad());
    const back = menu(pad([B], 1, 0));
    expect(back.menu).toContain('back');
    expect(back.press).toEqual([]);
    expect(back.steer).toEqual({ x: 0, y: 0 });
  });

  it('does not eat with the button that chose to go on', () => {
    const { menu, play } = reader();
    menu(pad([A]));
    expect(play(pad([A])).press).toEqual([]);
    expect(play(pad()).release).toEqual([]);
    expect(play(pad([A])).press).toEqual(['interact']);
  });

  it('lets go in a menu of what was held in play', () => {
    const { menu, play } = reader();
    play(pad([LT]));
    expect(menu(pad([LT])).release).toEqual([]);
    expect(menu(pad()).release).toEqual(['hide']);
  });

  it('hears the two buttons that close what they open', () => {
    const { menu } = reader();
    expect(menu(pad([START])).press).toEqual(['pause']);
    expect(menu(pad([START, Y])).press).toEqual(['journal']);
  });

  it('turns a page once for each press of the button above the trigger', () => {
    const { menu } = reader();
    expect(menu(pad([LB])).menu).toEqual(['left']);
    expect(menu(pad([LB]), 5).menu).toEqual([]);
  });

  it('moves the choice once, then goes on while the stick is held', () => {
    const { menu } = reader();
    const down = pad([], 0, 1);
    expect(menu(down, 0).menu).toEqual(['down']);
    expect(menu(down, 0.2).menu).toEqual([]);
    expect(menu(down, 0.5).menu).toEqual(['down']);
    expect(menu(down, 0.55).menu).toEqual([]);
    expect(menu(down, 0.7).menu).toEqual(['down']);
    expect(menu(pad(), 0.8).menu).toEqual([]);
    expect(menu(down, 0.9).menu).toEqual(['down']);
  });

  it('keeps its way while the stick slants or comes back a little', () => {
    const { menu } = reader();
    expect(menu(pad([], 0.7, 0)).menu).toEqual(['right']);
    expect(menu(pad([], 0.65, 0.7)).menu).toEqual([]);
    expect(menu(pad([], 0.45, 0)).menu).toEqual([]);
    expect(menu(pad([], 0.2, 0)).menu).toEqual([]);
    expect(menu(pad([], 0.7, 0)).menu).toEqual(['right']);
  });

  it('does not take the push that steered the shrimp for a choice', () => {
    const { menu, play } = reader();
    const right = pad([], 1, 0);
    play(right);
    expect(menu(right, 0).menu).toEqual([]);
    expect(menu(right, 3).menu).toEqual([]);
    menu(pad(), 3.1);
    expect(menu(right, 3.2).menu).toEqual(['right']);
  });
});

describe('the names of its buttons', () => {
  it('go by the make', () => {
    expect(padFamily('Xbox 360 Controller (XInput STANDARD GAMEPAD)')).toBe('letters');
    expect(padFamily('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe(
      'shapes',
    );
    expect(padFamily('54c-ce6-DualSense Wireless Controller')).toBe('shapes');
    expect(padFamily('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe(
      'swapped',
    );
    expect(padFamily('Unknown pad (Vendor: 1054c Product: 0001)')).toBe('letters');
  });

  it('exist for every action but moving, and for every word a menu says', () => {
    const moving = ['moveUp', 'moveDown', 'moveLeft', 'moveRight'];
    for (const family of ['letters', 'shapes', 'swapped'] as const) {
      for (const action of ACTIONS.filter((one) => !moving.includes(one))) {
        expect(padNames(action, family), `${family} ${action}`).not.toEqual([]);
      }
      for (const key of ['accept', 'back', 'clear'] as const) {
        expect(padMenuName(key, family), `${family} ${key}`).not.toBe('');
      }
    }
  });

  it('name the trigger before the button above it', () => {
    expect(padNames('hide', 'letters')).toEqual(['LT', 'LB']);
    expect(padNames('sense', 'shapes')).toEqual(['R2', 'R1']);
  });

  it('go by the place: the bottom one eats on every make', () => {
    expect(padNames('interact', 'letters')).toEqual(['A']);
    expect(padNames('interact', 'shapes')).toEqual(['✕']);
    expect(padNames('interact', 'swapped')).toEqual(['B']);
  });
});
