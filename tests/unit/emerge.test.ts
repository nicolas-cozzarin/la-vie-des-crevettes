import { describe, expect, it } from 'vitest';
import { SHRIMP } from '../../src/art/shrimpParts';
import { ribbon, rounded, type LimbPoint } from '../../src/art/ribbon';
import { CloseView } from '../../src/core/molt/closeView';
import { emerging } from '../../src/core/molt/emerge';
import { labelPlace, type Along } from '../../src/core/molt/labelPlace';
import { MoltNotes } from '../../src/core/molt/MoltNotes';
import { sentenceStart } from '../../src/core/narration/sentences';
import en from '../../src/locales/en.json';
import fr from '../../src/locales/fr.json';
import { MOLT } from '../../src/data/tuning';

const DT = 0.1;
const SEGMENTS = SHRIMP.segmentLengths;
const at = (through: number) => emerging(through, SEGMENTS, MOLT.emerge);

/** Where the tail's end is, from where the head is and how the abdomen bends, in BL. */
function tail(through: number): { ahead: number; aside: number } {
  const now = at(through);
  let { ahead, aside } = now;
  SEGMENTS.forEach((length, index) => {
    const angle = now.turn + now.bend * ((index + 1) / SEGMENTS.length);
    const drawn = length * (1 - 0.42 * now.fold);
    ahead -= Math.cos(angle) * drawn;
    aside -= Math.sin(angle) * drawn;
  });
  return { ahead, aside };
}

describe('getting out of the old shell (T325)', () => {
  it('starts where the shrimp was, the shell closed over it', () => {
    const start = at(0);
    expect(start.lid).toBe(0);
    expect(start.legsIn).toBe(0);
    expect(start.turn).toBe(0);
    expect(start.ahead).toBeCloseTo(0);
    expect(start.aside).toBeCloseTo(0);
  });

  it('takes the shell of the head off first, before any of the body moves', () => {
    const { lift, draw } = MOLT.emerge;
    const opening = at((lift[0] + draw[0]) / 2);
    expect(opening.lid).toBeGreaterThan(0.2);
    expect(Math.hypot(opening.ahead, opening.aside)).toBeLessThan(0.001);
    expect(at(lift[1]).lid).toBe(1);
  });

  it('keeps the tail in the old shell until the last flick, and leaves it whole', () => {
    const before = tail(0);
    for (let through = 0; through <= MOLT.emerge.free[0]; through += 0.02) {
      const now = tail(through);
      const moved = Math.hypot(now.ahead - before.ahead, now.aside - before.aside);
      expect(moved, `at ${through.toFixed(2)}`).toBeLessThan(0.02);
    }
    const out = tail(1);
    expect(Math.hypot(out.ahead - before.ahead, out.aside - before.aside)).toBeGreaterThan(0.4);
  });

  it('ends stretched out beside the shell, on its own legs', () => {
    const end = at(1);
    expect(end.bend).toBeCloseTo(0);
    expect(end.fold).toBeCloseTo(0);
    expect(end.legsIn).toBe(0);
    expect(end.rise).toBeCloseTo(0);
    expect(end.aside).toBeGreaterThan(0.5);
  });

  it('never jumps from one frame to the next', () => {
    let last = at(0);
    // The longest frame of a slow machine through the shortest molt.
    for (let through = 0.005; through <= 1; through += 0.005) {
      const now = at(through);
      expect(Math.hypot(now.ahead - last.ahead, now.aside - last.aside)).toBeLessThan(0.06);
      expect(Math.abs(now.turn - last.turn)).toBeLessThan(0.12);
      last = now;
    }
  });
});

describe('the closer view (T325)', () => {
  const run = (
    view: CloseView,
    seconds: number,
    stage: string,
    { moving = false, telling = false } = {},
  ) => {
    for (let time = 0; time < seconds - 1e-9; time += DT) view.step(DT, { stage, moving, telling });
  };

  it('comes near as she shelters, and stays through the molt', () => {
    const view = new CloseView(MOLT.near);
    run(view, 5, 'signal');
    expect(view.amount).toBe(0);
    run(view, MOLT.shelter, 'shelter');
    expect(view.amount).toBeGreaterThan(0.5);
    run(view, MOLT.molt, 'molt');
    expect(view.amount).toBe(1);
  });

  it('goes back when the shelter is left', () => {
    const view = new CloseView(MOLT.near);
    run(view, MOLT.shelter, 'shelter');
    run(view, MOLT.near.out, 'signal');
    expect(view.amount).toBe(0);
  });

  it('stays while the shell is explained, and goes back after', () => {
    const view = new CloseView(MOLT.near);
    run(view, MOLT.molt, 'molt');
    run(view, 8, 'soft', { telling: true });
    expect(view.amount).toBe(1);
    run(view, MOLT.near.out + 0.1, 'soft');
    expect(view.amount).toBe(0);
  });

  it('goes back at once when the player moves, and does not come again', () => {
    const view = new CloseView(MOLT.near);
    run(view, MOLT.molt, 'molt');
    run(view, 0.1, 'soft', { moving: true, telling: true });
    run(view, MOLT.near.out + 0.1, 'soft', { telling: true });
    expect(view.amount).toBe(0);
  });
});

describe('the labels on the picture (T326)', () => {
  const seen = { second: false, open: true, near: true };
  const run = (notes: MoltNotes, seconds: number, now: Parameters<MoltNotes['step']>[1]) => {
    for (let time = 0; time < seconds - 1e-9; time += DT) notes.step(DT, now);
  };

  it('names the old shell as she says that she leaves it, once it has opened', () => {
    const notes = new MoltNotes(MOLT.notes);
    run(notes, 2, { ...seen, line: 'leaving', open: false });
    expect(notes.old).toBe(0);
    run(notes, 1, { ...seen, line: 'leaving' });
    expect(notes.old).toBe(1);
    expect(notes.fresh).toBe(0);
  });

  it('keeps it between the two lines, and names the new shell with the second sentence', () => {
    const notes = new MoltNotes(MOLT.notes);
    run(notes, 1, { ...seen, line: 'leaving' });
    run(notes, MOLT.notes.gap - 0.5, { ...seen, line: null });
    expect(notes.old).toBe(1);
    run(notes, 2, { ...seen, line: 'fact' });
    expect(notes.fresh).toBe(0);
    run(notes, 1, { ...seen, line: 'fact', second: true });
    expect([notes.old, notes.fresh]).toEqual([1, 1]);
    run(notes, MOLT.notes.gap + MOLT.notes.fade + 0.2, { ...seen, line: null });
    expect([notes.old, notes.fresh]).toEqual([0, 0]);
  });

  it('shows nothing from far, and nothing without a line', () => {
    const notes = new MoltNotes(MOLT.notes);
    run(notes, 2, { ...seen, line: 'fact', second: true, near: false });
    expect([notes.old, notes.fresh]).toEqual([0, 0]);
    run(notes, 5, { ...seen, line: null });
    expect(notes.old).toBe(0);
  });

  it('finds where the second sentence of the fact begins, in each language', () => {
    for (const texts of [en, fr]) {
      const text = texts['fact.molt'];
      const start = sentenceStart(text, 1);
      expect(start).toBeGreaterThan(0.2);
      expect(start).toBeLessThan(0.8);
      expect(text.slice(Math.round(start * text.length))).toMatch(/^\p{Lu}/u);
    }
    expect(sentenceStart('One sentence.', 1)).toBe(0);
  });

  it('stands beside what it names, inside its band, and never on a body', () => {
    const band = { left: 60, right: 1860, top: 170, bottom: 740 };
    const size = { w: 360, h: 54 };
    const bl = 400;
    for (let turn = 0; turn < 16; turn++) {
      const heading = (turn / 16) * Math.PI * 2;
      const [cos, sin] = [Math.cos(heading), Math.sin(heading)];
      const body = (x: number, y: number): Along => ({
        from: { x: x + cos * 0.4 * bl, y: y + sin * 0.4 * bl },
        to: { x: x - cos * 0.55 * bl, y: y - sin * 0.55 * bl },
        wide: 0.1 * bl,
      });
      // Two bodies side by side, half a length apart; the label on the first one's outer side.
      const one = { x: 960 + sin * 0.3 * bl, y: 470 - cos * 0.3 * bl };
      const other = { x: 960 - sin * 0.3 * bl, y: 470 + cos * 0.3 * bl };
      const bodies = [body(one.x, one.y), body(other.x, other.y)];
      const tag = labelPlace(one, heading - Math.PI / 2, 0.42 * bl, size, bodies, band);
      expect(tag.x - size.w / 2).toBeGreaterThanOrEqual(band.left);
      expect(tag.x + size.w / 2).toBeLessThanOrEqual(band.right);
      expect(tag.y - size.h / 2).toBeGreaterThanOrEqual(band.top);
      expect(tag.y + size.h / 2).toBeLessThanOrEqual(band.bottom);
      for (const { from, to } of bodies) {
        for (let step = 0; step <= 20; step++) {
          const x = from.x + ((to.x - from.x) * step) / 20;
          const y = from.y + ((to.y - from.y) * step) / 20;
          const inside =
            Math.abs(x - tag.x) < size.w / 2 + 10 && Math.abs(y - tag.y) < size.h / 2 + 10;
          expect(inside, `heading ${turn}`).toBe(false);
        }
      }
    }
  });
});

describe('limbs seen from close (T325)', () => {
  const knee: LimbPoint[] = [
    [0, 0, 4],
    [10, 0, 3],
    [10, 10, 1],
  ];

  it('rounds the joints and leaves the ends where they are', () => {
    const line = rounded(knee);
    expect(line[0]).toEqual(knee[0]);
    expect(line[line.length - 1]).toEqual(knee[2]);
    // The corner itself is cut.
    const nearest = Math.min(...line.map(([x, y]) => Math.hypot(x - 10, y)));
    expect(nearest).toBeGreaterThan(1);
  });

  it('gives an outline as wide as the limb at each end', () => {
    const edge = ribbon(rounded(knee));
    const across = (a: number, b: number) => {
      const [one, two] = [edge[a], edge[b]];
      return Math.hypot((one?.x ?? 0) - (two?.x ?? 0), (one?.y ?? 0) - (two?.y ?? 0));
    };
    expect(across(0, edge.length - 1)).toBeCloseTo(4);
    expect(across(edge.length / 2 - 1, edge.length / 2)).toBeCloseTo(1);
  });
});
