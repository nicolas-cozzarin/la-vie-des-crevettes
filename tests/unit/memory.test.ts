import { describe, expect, it } from 'vitest';
import { seededRandom } from '../../src/core/random';
import { DangerMemory } from '../../src/core/threat/memory';
import { ThreatDirector, type ThreatEvent } from '../../src/core/threat/ThreatDirector';
import { BIRD, DANGER_MEMORY, FISH, THREAT } from '../../src/data/tuning';

const BL = 100;
const DT = 1 / 30;

function strike(x: number, y: number, hit = false): ThreatEvent {
  return { type: 'strike', x, y, hit };
}

function memory(): DangerMemory {
  return new DangerMemory(DANGER_MEMORY, BL);
}

describe('danger memory (doc 10, "Danger memory"; T205)', () => {
  it('keeps the place of a strike for 60 s, whether it landed or not', () => {
    for (const hit of [true, false]) {
      const one = memory();
      one.step(DT, [strike(300, 200, hit)], null);
      expect(one.marks.map(({ x, y }) => ({ x, y }))).toEqual([{ x: 300, y: 200 }]);
      one.step(59, [], null);
      expect(one.marks).toHaveLength(1);
      one.step(1.1, [], null);
      expect(one.marks).toHaveLength(0);
    }
  });

  it('counts from the last moment a predator stood there', () => {
    const one = memory();
    for (let time = 0; time < 30; time += 1) one.step(1, [], { x: 0, y: 0 });
    one.step(59, [], null);
    expect(one.marks).toHaveLength(1);
    one.step(1.1, [], null);
    expect(one.marks).toHaveLength(0);
  });

  it('danger again within 2 BL is the same place, and its time starts again', () => {
    const one = memory();
    one.step(DT, [strike(0, 0)], null);
    one.step(40, [], null);
    one.step(DT, [strike(1.5 * BL, 0)], null);
    expect(one.marks).toHaveLength(1);
    one.step(40, [], null);
    expect(one.marks[0]).toMatchObject({ x: 0, y: 0 });
    one.step(DT, [strike(2.5 * BL, 0)], null);
    expect(one.marks).toHaveLength(2);
    expect(new Set(one.marks.map((mark) => mark.id)).size).toBe(2);
  });

  it('remembers nothing of a shadow, a ring or a stage', () => {
    const one = memory();
    one.step(
      DT,
      [
        { type: 'stage', kind: 'bird', stage: 'cue' },
        { type: 'ring', x: 0, y: 0, warn: 1 },
        { type: 'landed', x: 0, y: 0 },
      ],
      null,
    );
    expect(one.marks).toHaveLength(0);
  });

  /** One whole visit of a threat to a shrimp that walks about in the open, and what is left of it. */
  function visit(kind: 'bird' | 'fish', gentle: boolean) {
    const threat = new ThreatDirector(
      THREAT,
      BIRD,
      { covers: [], obstacles: [], bounds: { x: 0, y: 0, w: 6000, h: 4000 }, bl: BL },
      seededRandom(3),
      { gentle, kinds: [kind] },
      FISH,
    );
    const one = memory();
    const strikes: { x: number; y: number }[] = [];
    const stands: { x: number; y: number }[] = [];
    threat.request(kind, false, null, true);
    let time = 0;
    do {
      // Round a circle of 3 BL, at a walk.
      const angle = time * 0.4;
      if (threat.stage === 'presence' && !gentle) threat.notice = 1;
      const events = threat.step(DT, {
        x: 3000 + 300 * Math.cos(angle),
        y: 2000 + 300 * Math.sin(angle),
        vx: -120 * Math.sin(angle),
        vy: 120 * Math.cos(angle),
        mode: 'walk',
        hidden: false,
        underCover: false,
        darted: false,
        soft: false,
        coverGap: 2,
      });
      for (const event of events) if (event.type === 'strike') strikes.push(event);
      if (threat.standing) stands.push(threat.standing);
      one.step(DT, events, threat.standing);
      time += DT;
    } while (threat.stage !== 'idle' && time < 60);
    expect(threat.stage).toBe('idle');
    return { marks: one.marks, strikes, stands };
  }

  it('after the bird, holds where it stood and where it struck, and nowhere else', () => {
    const { marks, strikes, stands } = visit('bird', false);
    expect(strikes.length).toBeGreaterThan(0);
    const places = [...strikes, ...stands];
    for (const place of places) {
      expect(marks.some((mark) => Math.hypot(mark.x - place.x, mark.y - place.y) <= 2 * BL)).toBe(
        true,
      );
    }
    for (const mark of marks) {
      expect(places.some((place) => place.x === mark.x && place.y === mark.y)).toBe(true);
    }
  });

  it('after a bird that only stood, as in gentle mode, holds where it stood', () => {
    const { marks, strikes, stands } = visit('bird', true);
    expect(strikes).toHaveLength(0);
    expect(marks).toHaveLength(1);
    expect(marks[0]).toMatchObject(stands[0] as { x: number; y: number });
  });

  it('after the fish, holds where it charged, and not where it circled', () => {
    const { marks, strikes, stands } = visit('fish', false);
    expect(stands).toHaveLength(0);
    expect(strikes.length).toBeGreaterThan(0);
    expect(marks.length).toBeGreaterThan(0);
    expect(visit('fish', true).marks).toHaveLength(0);
  });
});
