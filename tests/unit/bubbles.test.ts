import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { BubbleSeeps } from '../../src/core/world/bubbles';
import { BUBBLES } from '../../src/data/tuning';

const BL = 100;
const STILL = () => ({ vx: 0, vy: 0 });
const OPEN = () => true;
const SHRIMP = { x: 0, y: 0 };

function run(seeps: BubbleSeeps, seconds: number, free = OPEN): void {
  for (let time = 0; time < seconds; time += 0.05) seeps.step(0.05, SHRIMP, STILL, free);
}

describe('bubbles from the mud (section 11 of the plan; T144)', () => {
  it('now and then a few come up one after another, a little way from the shrimp', () => {
    const seeps = new BubbleSeeps(BUBBLES, BL, seededRandom(1));
    run(seeps, BUBBLES.every[0] - 0.1);
    expect(seeps.bubbles).toHaveLength(0);
    run(seeps, BUBBLES.every[1] - BUBBLES.every[0] + 1);
    expect(seeps.bubbles.length).toBeGreaterThan(0);
    const first = seeps.bubbles[0];
    const away = Math.hypot(first?.x ?? 0, first?.y ?? 0) / BL;
    expect(away).toBeGreaterThanOrEqual(BUBBLES.near[0] - 0.01);
    expect(away).toBeLessThanOrEqual(BUBBLES.near[1] + 0.01);
  });

  it('each rises, swelling a little, then leaves a ring on the surface and is gone', () => {
    const seeps = new BubbleSeeps({ ...BUBBLES, count: [1, 1] }, BL, seededRandom(2));
    while (seeps.bubbles.length === 0) seeps.step(0.05, SHRIMP, STILL, OPEN);
    const bubble = seeps.bubbles[0];
    if (!bubble) throw new Error('no bubble');
    const low = seeps.look(bubble).size;
    run(seeps, BUBBLES.rise * 0.9);
    expect(bubble.ring).toBe(false);
    expect(seeps.look(bubble).size).toBeGreaterThan(low);
    run(seeps, BUBBLES.rise * 0.2);
    expect(bubble.ring).toBe(true);
    run(seeps, BUBBLES.ring.life);
    expect(seeps.bubbles).not.toContain(bubble);
  });

  it('never comes up under a root or a stone', () => {
    const seeps = new BubbleSeeps(BUBBLES, BL, seededRandom(3));
    run(seeps, 120, () => false);
    expect(seeps.bubbles).toHaveLength(0);
  });
});
