import { describe, expect, it } from 'vitest';
import { Molt, type MoltEvent } from '../../src/core/molt/Molt';
import { Unsteady } from '../../src/core/molt/Unsteady';
import { MOLT } from '../../src/data/tuning';

const DT = 0.1;

function run(molt: Molt, seconds: number, tucked: boolean): MoltEvent[] {
  const events: MoltEvent[] = [];
  for (let time = 0; time < seconds - 1e-9; time += DT) events.push(...molt.step(DT, tucked));
  return events;
}

const phases = (events: MoltEvent[]) =>
  events.flatMap((event) => (event.type === 'phase' ? [event.phase] : []));

describe('molt', () => {
  it('does nothing until the signal', () => {
    const molt = new Molt(MOLT, () => 0.5);
    expect(run(molt, 10, true)).toEqual([]);
    expect(molt.stage).toBe('none');
  });

  it('waits after the signal until the shrimp shelters, however long', () => {
    const molt = new Molt(MOLT, () => 0.5);
    expect(phases(molt.signal())).toEqual(['signal']);
    run(molt, 120, false);
    expect(molt.stage).toBe('signal');
    expect(molt.premolt).toBe(true);
  });

  it('begins after a moment of Hide in cover, and starts the count again if the shrimp leaves', () => {
    const molt = new Molt(MOLT, () => 0.5);
    const most = MOLT.shelter * 0.75;
    molt.signal();
    run(molt, most, true);
    expect(molt.stage).toBe('shelter');
    run(molt, 0.5, false);
    expect(molt.stage).toBe('signal');
    run(molt, most, true);
    expect(molt.stage).toBe('shelter');
    run(molt, MOLT.shelter * 0.5, true);
    expect(molt.stage).toBe('molt');
  });

  it('goes through the molt, soft and hardened, then is done', () => {
    const molt = new Molt(MOLT, () => 0.5);
    molt.signal();
    const events = run(molt, MOLT.shelter + 0.5, true);
    expect(molt.locked).toBe(true);
    events.push(...run(molt, MOLT.molt, true));
    expect(molt.stage).toBe('soft');
    expect(molt.locked).toBe(false);
    expect(molt.speed).toBe(0.5);
    events.push(...run(molt, MOLT.soft, false));
    expect(molt.stage).toBe('hardened');
    events.push(...run(molt, MOLT.hardened + 0.2, false));
    expect(phases(events)).toEqual(['shelter', 'molt', 'soft', 'hardened', 'none']);
    expect(events.filter((event) => event.type === 'done')).toHaveLength(1);
    expect(molt.stage).toBe('none');
    expect(molt.speed).toBe(1);
  });

  it('keeps threats away from the shelter until the shell is hard', () => {
    const molt = new Molt(MOLT, () => 0.5);
    molt.signal();
    expect(molt.guarded).toBe(false);
    run(molt, 0.5, true);
    expect(molt.guarded).toBe(true);
    run(molt, MOLT.shelter + MOLT.molt + MOLT.soft - 1, true);
    expect(molt.stage).toBe('soft');
    expect(molt.guarded).toBe(true);
    run(molt, 1.5, true);
    expect(molt.stage).toBe('hardened');
    expect(molt.guarded).toBe(false);
  });

  it("is shorter after a life's first, which alone has to be explained (T327)", () => {
    const seconds = (later: boolean): number => {
      const molt = new Molt(MOLT, () => 0.5);
      molt.signal(later);
      let time = 0;
      for (; molt.stage !== 'none'; time += DT) molt.step(DT, true);
      return time;
    };
    const { shelter, hardened, later } = MOLT;
    expect(seconds(false)).toBeCloseTo(shelter + MOLT.molt + MOLT.soft + hardened, 0);
    expect(seconds(true)).toBeCloseTo(shelter + later.molt + later.soft + hardened, 0);
    // From Hide to a hard shell: the author found the wait too long (D62).
    expect(seconds(false)).toBeLessThan(27);
    expect(seconds(true)).toBeLessThan(20);
  });

  it('scratches for 0.6 s every 3 to 5 s while waiting', () => {
    const molt = new Molt(MOLT, () => 0.5);
    molt.signal();
    let scratching = 0;
    for (let time = 0; time < 46; time += DT) {
      molt.step(DT, false);
      if (molt.scratching) scratching += DT;
    }
    // A gap of 4 s and a scratch of 0.6 s: about ten scratches in 46 s.
    expect(scratching).toBeGreaterThan(5);
    expect(scratching).toBeLessThan(7);
  });

  it('grows over the hardening', () => {
    const molt = new Molt(MOLT, () => 0.5);
    molt.signal();
    run(molt, MOLT.shelter + MOLT.molt + MOLT.soft + 0.4, true);
    expect(molt.stage).toBe('hardened');
    const from = molt.hardening;
    run(molt, MOLT.hardened / 2, true);
    expect(molt.hardening - from).toBeCloseTo(0.5, 1);
  });
});

describe('unsteady after the molt (doc 18, `unsteady`; T132)', () => {
  const walk = { moving: true, onBed: true };
  const stand = { moving: false, onBed: true };
  const steps = (unsteady: Unsteady, seconds: number, now: typeof walk): boolean[] => {
    const found: boolean[] = [];
    for (let time = 0; time < seconds - 1e-9; time += DT) found.push(unsteady.step(DT, now));
    return found;
  };

  it('is steady until the shell comes off', () => {
    const unsteady = new Unsteady(MOLT.unsteady);
    expect(unsteady.active).toBe(false);
    expect(steps(unsteady, 5, stand)).not.toContain(true);
    unsteady.begin();
    expect(unsteady.active).toBe(true);
  });

  it('standing before the first move does not count, so the sway is seen', () => {
    const unsteady = new Unsteady(MOLT.unsteady);
    unsteady.begin();
    expect(steps(unsteady, 10, stand)).not.toContain(true);
    expect(unsteady.active).toBe(true);
  });

  it('finds its balance once, after moving and then standing 2 s on the bed', () => {
    const unsteady = new Unsteady(MOLT.unsteady);
    unsteady.begin();
    steps(unsteady, 3, walk);
    expect(steps(unsteady, 1.9, stand)).not.toContain(true);
    expect(unsteady.active).toBe(true);
    expect(steps(unsteady, 0.2, stand)).toContain(true);
    expect(unsteady.active).toBe(false);
    expect(steps(unsteady, 5, stand)).not.toContain(true);
  });

  it('a stand broken by moving, or spent swimming, starts again', () => {
    const unsteady = new Unsteady(MOLT.unsteady);
    unsteady.begin();
    steps(unsteady, 1, walk);
    steps(unsteady, 1.5, stand);
    steps(unsteady, 0.2, walk);
    expect(steps(unsteady, 1.5, stand)).not.toContain(true);
    expect(steps(unsteady, 3, { moving: false, onBed: false })).not.toContain(true);
    expect(unsteady.active).toBe(true);
    expect(steps(unsteady, 2.1, stand)).toContain(true);
  });
});
