import { describe, expect, it } from 'vitest';
import {
  changedComfort,
  changedCrowd,
  changedNights,
  changesLeft,
  isPondChange,
  opensAt,
  otherPondOffered,
  POND_CHANGES,
  withChange,
  type PondChange,
} from '../../src/core/farm/changes';
import { PondCrowd, type Shelter } from '../../src/core/farm/pondCrowd';
import { PondNights, type PondBeat } from '../../src/core/farm/pondNights';
import type { DayPhase } from '../../src/core/feelings/types';
import { next } from '../../src/core/world/dayCycle';
import { CHANGE_SHOWN } from '../../src/data/changes';
import { CARDS } from '../../src/data/journal';
import { NARRATION_LINES, saidWithChange } from '../../src/data/story';
import { FARM } from '../../src/data/tuning';

/** "Another pond" (D51, T210): after each night, one thing in the farm's pond changes. */

const ALL: readonly PondChange[] = POND_CHANGES;

describe('what changes in the pond (T210)', () => {
  it('one more each time, in any order, until all four are made', () => {
    expect(changesLeft([])).toEqual(['fewer', 'sand', 'sheets', 'air']);
    const made = withChange(withChange([], 'air'), 'sand');
    expect(made).toEqual(['air', 'sand']);
    expect(changesLeft(made)).toEqual(['fewer', 'sheets']);
    expect(withChange(made, 'sand')).toEqual(made);
    expect(changesLeft(ALL)).toEqual([]);
  });

  it('knows a change by its name, and nothing else', () => {
    expect(ALL.every(isPondChange)).toBe(true);
    expect(isPondChange('gate')).toBe(false);
  });

  it("is offered once the farm's life has been lived to its end, and only while the farm is open", () => {
    expect(otherPondOffered(['noSand', 'lastMinutes'], true)).toBe(false);
    expect(otherPondOffered(['noSand', 'howYoung'], true)).toBe(true);
    expect(otherPondOffered(['howYoung'], false)).toBe(false);
  });

  it('comfort can go higher with each change, and never as high as it goes', () => {
    const each = [0, 1, 2, 3, 4].map((n) => changedComfort(ALL.slice(0, n), FARM.changed.comfort));
    for (let n = 1; n < each.length; n++) expect(each[n]).toBeGreaterThan(each[n - 1] ?? 1);
    expect(each[4]).toBeLessThan(1);
  });
});

/** The days of a pond with these changes, played through: what each phase brings, and how it ends. */
function lived(made: readonly PondChange[]) {
  const tuning = changedNights(made, FARM.changed.thinAt);
  const nights = new PondNights(tuning);
  const brought: string[] = [];
  const thin: string[] = [];
  let phase: DayPhase = tuning.start;
  for (let step = 0; step < 20; step++) {
    const what: PondBeat | null = nights.take(true);
    if (what) brought.push(`${nights.day}:${phase}:${what}`);
    if (nights.thin(phase, 0.9)) thin.push(`${nights.day}:${phase}`);
    phase = next(phase);
    if (nights.begin(phase)) return { brought, thin, end: 'gate' };
    if (nights.over) return { brought, thin, end: 'page' };
  }
  return { brought, thin, end: 'never' };
}

describe('the days between two changes (T210)', () => {
  it('begin with one night as it was, thin water and all, and then the page', () => {
    expect(opensAt([])).toBe('dusk');
    expect(lived([])).toEqual({
      brought: ['1:dusk:again'],
      thin: ['1:night', '1:dawn'],
      end: 'page',
    });
  });

  it.each([
    ['fewer', ['1:day:room']],
    ['sand', ['1:day:sand']],
    ['sheets', ['1:day:sheets']],
    ['air', ['1:dusk:stirred', '1:night:eat']],
  ] as const)('%s brings one thing to try, then the page opens again', (one, brought) => {
    expect(lived([one])).toMatchObject({ brought, end: 'page' });
    // Asked by the last change alone, whatever was made before it.
    const others = ALL.filter((other) => other !== one).slice(0, 2);
    expect(lived([...others, one])).toMatchObject({ brought, end: 'page' });
  });

  it('the water thins each night until there is more air', () => {
    expect(lived(['fewer', 'sand']).thin).toEqual(['1:night', '1:dawn']);
    expect(lived(['air']).thin).toEqual([]);
    expect(lived(['air', 'sheets']).thin).toEqual([]);
  });

  it('with all four there is one calm day more, and the night after it is the last', () => {
    for (const last of ALL) {
      const made = [...ALL.filter((one) => one !== last), last];
      const { brought, end } = lived(made);
      expect(brought[brought.length - 1]).toBe('2:day:stay');
      expect(end).toBe('gate');
    }
  });

  it('are short: a whole run takes six to eight minutes, with what the narrator holds', () => {
    const { day, dusk, night, dawn } = FARM.changed.day;
    const whole = day + dusk + night + dawn;
    // The first night, four days, and the calm day before the gate.
    const least = dusk + night + dawn + 4 * whole + day + dusk + FARM.pond.last.drain.least;
    expect(least).toBeLessThan(6 * 60);
  });
});

describe('what is said and shown of each change (T212)', () => {
  it('each has its picture, and a card with its short fact', () => {
    const cards = CARDS.map((card) => card.id);
    for (const one of ALL) expect(cards).toContain(CHANGE_SHOWN[one].card);
  });

  it('the lines to load ahead are lines the narrator has, and the end only once all are made', () => {
    expect(saidWithChange([])).toEqual(['narr.p.start']);
    for (const one of ALL) {
      expect(saidWithChange([one])).toContain(`fact.${CHANGE_SHOWN[one].card}`);
      expect(saidWithChange([one])).not.toContain('narr.p.gate');
    }
    for (const line of saidWithChange(ALL)) expect(NARRATION_LINES[line], line).toBeDefined();
    expect(saidWithChange(ALL)).toContain('narr.p.gate');
  });
});

describe('the strangers in a changed pond (T211)', () => {
  const base = FARM.pond.crowd;
  const bl = 124;
  const floor = { x: 0, y: 0, w: 60 * bl, h: 60 * bl };
  const at = { x: 30 * bl, y: 30 * bl };
  const still = () => ({ x: 0, y: 0 });
  const crowd = (made: readonly PondChange[], shelters?: readonly Shelter[]) => {
    const one = new PondCrowd(changedCrowd(base, made, FARM.changed.crowd), floor, bl, 5, shelters);
    one.around(at.x, at.y);
    return one;
  };
  const settle = (one: PondCrowd, seconds: number, player = { x: -9999, y: -9999 }) => {
    for (let t = 0; t < seconds; t += 0.1) one.step(0.1, player, still);
  };

  it('are as they were while nothing has changed', () => {
    expect(changedCrowd(base, [], FARM.changed.crowd)).toEqual(base);
    expect(changedCrowd(base, ['air', 'sheets'], FARM.changed.crowd)).toEqual(base);
  });

  it('fewer: under a quarter of them, and never crowded', () => {
    const before = crowd([]);
    const after = crowd(['fewer']);
    expect(after.members.length).toBeLessThan(before.members.length / 4);
    expect(after.members.length).toBeGreaterThan(5);
    settle(after, 20);
    expect(after.near(at.x, at.y, 2 * bl)).toBeLessThan(FARM.pond.crowded.more);
  });

  it('nobody digs into plastic', () => {
    const one = crowd([]);
    for (const night of [false, true]) {
      one.setNight(night);
      for (let t = 0; t < 30; t += 1) {
        settle(one, 1);
        expect(one.members.some((each) => each.doing === 'dig')).toBe(false);
      }
    }
  });

  it('on sand most lie dug in by day, and most are out by night', () => {
    const one = crowd(['sand']);
    const dug = () =>
      one.members.filter((each) => each.doing === 'dig').length / one.members.length;
    settle(one, 40);
    expect(dug()).toBeGreaterThan(0.5);
    // As the night falls they come out, before it is over.
    one.setNight(true);
    settle(one, FARM.changed.day.night);
    expect(dug()).toBeLessThan(0.35);
  });

  it('one dug in stays where it is, until it is walked into: then it comes out and goes', () => {
    const one = crowd(['sand']);
    settle(one, 40);
    const dug = one.members.find((each) => each.doing === 'dig' && each.wait > 5 && !each.follower);
    expect(dug).toBeDefined();
    if (!dug) return;
    const { x, y } = dug;
    const carry = () => ({ x: 40, y: 0 });
    for (let t = 0; t < 2; t += 0.1) one.step(0.1, { x: -9999, y: -9999 }, carry);
    expect(dug.doing).toBe('dig');
    expect(Math.hypot(dug.x - x, dug.y - y)).toBeLessThan(1);
    one.startledBy(x + 5, y);
    settle(one, 1);
    expect(dug.doing).toBe('dig');
    one.step(0.1, { x: x + 10, y }, still);
    expect(dug.doing).toBe('walk');
  });

  it('with sheets, more of them stay under one than there would be by chance', () => {
    const shelters: Shelter[] = [
      { x: at.x - 2 * bl, y: at.y, r: 1.25 * bl },
      { x: at.x + 2.4 * bl, y: at.y + 0.5 * bl, r: 1.25 * bl },
    ];
    const under = (one: PondCrowd) =>
      shelters.reduce((sum, each) => sum + one.near(each.x, each.y, each.r), 0);
    expect(under(crowd(['sheets'], shelters))).toBeGreaterThan(1.3 * under(crowd(['sheets'])));
  });
});
