import { describe, expect, it } from 'vitest';
import { ChaseView, type ChaseSight } from '../../src/core/threat/chaseView';
import { CHASE_VIEW } from '../../src/data/tuning';

const BL = 100;
const DT = 1 / 60;
const HERE = { x: 1000, y: 1000 };

function after(view: ChaseView, seconds: number, sight: Partial<ChaseSight>): ChaseView {
  for (let time = 0; time < seconds; time += DT) {
    view.step(DT, HERE, { fish: null, chasing: false, steady: false, ...sight });
  }
  return view;
}

describe('the view while the hunting fish is about (T318)', () => {
  const near = { x: 1000 + 4 * BL, y: 1000 };

  it('draws back a little for the visit, more for the chase, and comes close again', () => {
    const view = new ChaseView(CHASE_VIEW, BL);
    expect(after(view, 5, { fish: near }).zoom).toBeCloseTo(CHASE_VIEW.visit, 2);
    expect(after(view, 5, { fish: near, chasing: true }).zoom).toBeCloseTo(CHASE_VIEW.chase, 2);
    expect(after(view, 15, {}).zoom).toBeCloseTo(1, 2);
  });

  it('looks toward the fish in a chase only, and never far from the shrimp', () => {
    const view = new ChaseView(CHASE_VIEW, BL);
    expect(after(view, 5, { fish: near }).lean.x).toBe(0);
    after(view, 5, { fish: near, chasing: true });
    expect(view.lean.x).toBeCloseTo(4 * BL * CHASE_VIEW.lean, 0);
    after(view, 5, { fish: { x: 1000, y: 1000 + 40 * BL }, chasing: true });
    expect(view.lean.y).toBeCloseTo(CHASE_VIEW.leanMost * BL, 0);
    expect(view.lean.x).toBeCloseTo(0, 0);
  });

  it('with reduced motion the zoom stays as it was', () => {
    const view = new ChaseView(CHASE_VIEW, BL);
    expect(after(view, 5, { fish: near, chasing: true, steady: true }).zoom).toBe(1);
  });
});
