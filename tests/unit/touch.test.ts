import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { ACTIONS } from '../../src/core/input/actions';
import { moveIn, type Box, type CornerTag } from '../../src/core/input/moveIn';
import { readStick } from '../../src/core/input/stick';
import { Swipe } from '../../src/core/input/swipe';
import { touchModeFor } from '../../src/core/input/touchMode';
import { TOUCH_BUTTONS, touchImage } from '../../src/data/touch';
import { TOUCH } from '../../src/data/tuning';

describe('the stick (T162)', () => {
  const tuning = { radius: 50, dead: 10 };

  it('asks for nothing while the thumb rests where it came down', () => {
    expect(readStick(6, -7, tuning).axis).toEqual({ x: 0, y: 0 });
  });

  it('gives a direction of length 1, however far the thumb goes', () => {
    for (const far of [11, 40, 300]) {
      const { axis } = readStick(0.6 * far, 0.8 * far, tuning);
      expect(axis.x).toBeCloseTo(0.6);
      expect(axis.y).toBeCloseTo(0.8);
    }
  });

  it('keeps its knob inside the ring', () => {
    expect(readStick(30, 0, tuning).knob).toEqual({ x: 30, y: 0 });
    expect(readStick(300, 0, tuning).knob.x).toBeCloseTo(50);
  });
});

describe('a finger on the carnet (T162)', () => {
  const tuning = { entry: 20, page: 50 };

  it('goes down the list as the finger goes up, one entry at a time, and back', () => {
    const swipe = new Swipe(tuning);
    expect(swipe.to(0, -10)).toEqual([]);
    expect(swipe.to(2, -45)).toEqual(['down', 'down']);
    expect(swipe.to(2, -50)).toEqual([]);
    expect(swipe.to(2, -21)).toEqual(['up']);
  });

  it('turns one page for one slide', () => {
    const swipe = new Swipe(tuning);
    expect(swipe.to(-55, 5)).toEqual(['right']);
    expect(swipe.to(-300, 5)).toEqual([]);
    expect(new Swipe(tuning).to(55, 5)).toEqual(['left']);
  });

  it('is one or the other to its end', () => {
    const swipe = new Swipe(tuning);
    swipe.to(0, -25);
    expect(swipe.to(-200, -25)).toEqual([]);
  });
});

describe('what the screen shows a finger (T162)', () => {
  it('follows the scene that lies on top', () => {
    expect(touchModeFor(['Play', 'Hud'])).toBe('play');
    expect(touchModeFor(['Drift', 'Hud'])).toBe('steer');
    expect(touchModeFor(['Hud', 'Pause'])).toBe('off');
    expect(touchModeFor(['Hud', 'Journal'])).toBe('book');
    expect(touchModeFor(['Settings'])).toBe('menu');
    expect(touchModeFor(['Title'])).toBe('off');
    // The page of "Another pond" is tapped as a menu is (D51).
    expect(touchModeFor(['PondPage'])).toBe('menu');
    expect(touchModeFor([])).toBe('off');
  });

  it('has a painted button for every action but moving', () => {
    for (const action of ACTIONS) {
      if (action.startsWith('move')) continue;
      const image = touchImage(action);
      expect(image, action).not.toBeNull();
      expect(PAINTERS[image ?? ''], action).toBeDefined();
    }
  });

  it('lays the buttons apart, wide enough for a thumb, on the shortest phone', () => {
    for (const one of TOUCH_BUTTONS) {
      expect(one.size).toBeGreaterThanOrEqual(48);
      // Under the carnet's mark at the top.
      expect(one.bottom + one.size / 2).toBeLessThan(320 - 62);
      for (const other of TOUCH_BUTTONS) {
        if (one === other) continue;
        const apart = Math.hypot(one.right - other.right, one.bottom - other.bottom);
        expect(apart).toBeGreaterThan((one.size + other.size) / 2 + 2);
      }
    }
    // And clear of the half the stick has.
    const reach = Math.max(...TOUCH_BUTTONS.map((one) => one.right + one.size / 2));
    expect(568 - reach).toBeGreaterThan(568 * 0.44);
    expect(TOUCH.stick.radius).toBeLessThan(TOUCH.stick.size / 2);
  });
});

describe('a line in a top corner and the button there (T168)', () => {
  const GAP = 16;
  /** The small line and the mood's name as `HudScene` lays them, with text at 150% as on a phone. */
  const line: CornerTag = { side: 'right', edge: 1860, top: 19, bottom: 121 };
  const word: CornerTag = { side: 'left', edge: 60, top: 28, bottom: 112 };

  /** The picture fitted to a screen, and the 52-pixel buttons of its corners. */
  const on = (width: number, height: number) => {
    const scale = Math.min(width / 1920, height / 1080);
    const picture = {
      left: (width - 1920 * scale) / 2,
      top: (height - 1080 * scale) / 2,
      scale,
    };
    const pause: Box = { left: 12, top: 10, right: 64, bottom: 62 };
    const carnet: Box = { left: width - 64, top: 10, right: width - 12, bottom: 62 };
    return { picture, pause, carnet };
  };

  it('moves in on a screen shaped like the picture, until the button is clear of it', () => {
    for (const [width, height] of [
      [1280, 720],
      [667, 375],
      [1180, 700],
    ] as const) {
      const { picture, pause, carnet } = on(width, height);
      const right = line.edge - moveIn(line, carnet, picture, GAP);
      expect(right).toBeLessThan(line.edge);
      expect(picture.left + right * picture.scale).toBeCloseTo(carnet.left - GAP * picture.scale);
      const left = word.edge + moveIn(word, pause, picture, GAP);
      expect(left).toBeGreaterThan(word.edge);
      expect(picture.left + left * picture.scale).toBeCloseTo(pause.right + GAP * picture.scale);
    }
  });

  it('stays where it is with the button beside the picture, or above it', () => {
    for (const [width, height] of [
      [844, 390],
      [1024, 768],
    ] as const) {
      const { picture, pause, carnet } = on(width, height);
      expect(moveIn(line, carnet, picture, GAP)).toBe(0);
      expect(moveIn(word, pause, picture, GAP)).toBe(0);
    }
  });

  it('stays where it is with no button on the screen', () => {
    expect(moveIn(line, null, on(1280, 720).picture, GAP)).toBe(0);
  });
});
