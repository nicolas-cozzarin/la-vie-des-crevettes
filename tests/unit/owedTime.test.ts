import { describe, expect, it } from 'vitest';
import { OwedTime } from '../../src/core/time/OwedTime';

describe('time owed after a slow picture', () => {
  it('plays a quick frame as it is, and draws it', () => {
    const time = new OwedTime(100, 2000);
    expect(time.frame(16)).toEqual({ play: 16, draw: true });
    expect(time.frame(16)).toEqual({ play: 16, draw: true });
  });

  it('pays a slow picture back in pieces, and draws again once little is owed', () => {
    const time = new OwedTime(100, 2000);
    const played = [time.frame(450), time.frame(10), time.frame(10), time.frame(10)];
    expect(played.map((one) => one.play)).toEqual([100, 100, 100, 100]);
    expect(played.map((one) => one.draw)).toEqual([false, false, false, true]);
  });

  it('plays as much time as has passed, however slow the pictures', () => {
    const time = new OwedTime(100, 2000);
    let passed = 0;
    let played = 0;
    let slow = false;
    for (let i = 0; i < 400; i++) {
      const delta = slow ? 700 : 5;
      const frame = time.frame(delta);
      passed += delta;
      played += frame.play;
      slow = frame.draw;
    }
    expect(passed - played).toBeLessThan(800);
  });

  it('lets go of a stall longer than it can catch up', () => {
    const time = new OwedTime(100, 2000);
    let played = time.frame(60_000).play;
    for (let i = 0; i < 100; i++) played += time.frame(0).play;
    expect(played).toBeCloseTo(2000);
  });
});
