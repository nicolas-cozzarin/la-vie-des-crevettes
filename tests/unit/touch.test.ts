import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { ACTIONS } from '../../src/core/input/actions';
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
