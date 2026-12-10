import { describe, expect, it } from 'vitest';
import {
  doingNow,
  noteCondition,
  seenDoing,
  type DoingView,
  type OtherView,
} from '../../src/core/journal/fieldNotes';
import { newRecord, Progress } from '../../src/core/progress/Progress';
import { newLife } from '../../src/core/progress/life';
import { FIELD_NOTES } from '../../src/data/fieldNotes';
import { PROGRESS_DEFS } from '../../src/data/progress';
import { FieldNotes } from '../../src/systems/FieldNotes';

/** "What shrimp do" (doc 18; T130). */

const STILL: DoingView = {
  mode: 'rest',
  activity: 'free',
  tucked: false,
  soft: false,
  wary: false,
  axis: { x: 0, y: 0 },
  water: { vx: 0, vy: 0 },
  heldBack: false,
  eatingFavourite: false,
  grazingBeside: false,
};

const OTHER: OtherView = {
  mode: 'rest',
  activity: 'free',
  tucked: false,
  behaviour: 'wander',
  molting: false,
  rubbing: false,
};

describe('what the shrimp is doing', () => {
  it('is nothing at rest in open water', () => {
    expect(doingNow(STILL)).toEqual([]);
  });

  it('walks and swims as the motion does', () => {
    expect(doingNow({ ...STILL, mode: 'walk' })).toEqual(['walk']);
    expect(doingNow({ ...STILL, mode: 'swim' })).toEqual(['swim']);
  });

  it('hides, burrows, and hides while soft, only once tucked in', () => {
    expect(doingNow({ ...STILL, activity: 'hiding' })).toEqual([]);
    expect(doingNow({ ...STILL, activity: 'hiding', tucked: true })).toEqual(['hide']);
    expect(doingNow({ ...STILL, activity: 'burrowing', tucked: true })).toEqual(['burrow']);
    expect(doingNow({ ...STILL, activity: 'hiding', tucked: true, soft: true })).toEqual([
      'hide',
      'hideSoft',
    ]);
  });

  it('holds against a current on foot, and rides it swimming', () => {
    const water = { vx: 40, vy: 0 };
    const against = { ...STILL, water, axis: { x: -1, y: 0 } };
    expect(doingNow({ ...against, mode: 'walk' })).toContain('holdCurrent');
    // Swimming into it is not holding on.
    expect(doingNow({ ...against, mode: 'swim' })).not.toContain('holdCurrent');
    const along = { ...STILL, water, axis: { x: 0.8, y: 0.2 } };
    expect(doingNow({ ...along, mode: 'swim' })).toContain('rideTide');
    expect(doingNow({ ...along, mode: 'walk' })).not.toContain('rideTide');
    // Across the water is neither.
    const across = doingNow({ ...STILL, water, axis: { x: 0, y: 1 }, mode: 'swim' });
    expect(across).not.toContain('rideTide');
    // Where no water runs, neither.
    expect(doingNow({ ...STILL, mode: 'walk', axis: { x: -1, y: 0 } })).toEqual(['walk']);
  });

  it('stays wary, keeps away, eats its favourite, grazes side by side', () => {
    expect(doingNow({ ...STILL, wary: true })).toEqual(['wary']);
    expect(doingNow({ ...STILL, heldBack: true })).toEqual(['keepAway']);
    expect(doingNow({ ...STILL, eatingFavourite: true })).toEqual(['favourite']);
    expect(doingNow({ ...STILL, grazingBeside: true })).toEqual(['grazeTogether']);
  });
});

describe('what another shrimp is seen doing', () => {
  it('is what its body and its mind show', () => {
    expect(seenDoing(OTHER)).toEqual([]);
    expect(seenDoing({ ...OTHER, mode: 'dart' })).toEqual(['tailFlip']);
    expect(seenDoing({ ...OTHER, activity: 'grazing' })).toEqual(['pick']);
    expect(seenDoing({ ...OTHER, activity: 'hiding', tucked: true })).toEqual(['hide']);
    expect(seenDoing({ ...OTHER, activity: 'greeting' })).toEqual(['touch']);
    expect(seenDoing({ ...OTHER, behaviour: 'freeze' })).toEqual(['freeze']);
    expect(seenDoing({ ...OTHER, behaviour: 'follow' })).toEqual(['follow']);
    expect(seenDoing({ ...OTHER, behaviour: 'groom' })).toEqual(['clean']);
    expect(seenDoing({ ...OTHER, rubbing: true })).toEqual(['clean']);
    expect(seenDoing({ ...OTHER, molting: true })).toEqual(['molt']);
  });
});

describe('an entry', () => {
  it('is inked by doing it, by seeing it, or by a count kept before the page existed', () => {
    const record = newRecord();
    const progress = new Progress(PROGRESS_DEFS, record);
    const when = noteCondition('tailFlip', [{ stat: 'tailFlips' }]);
    expect(progress.meets(when)).toBe(false);
    record.stats['saw.tailFlip'] = 1;
    expect(progress.meets(when)).toBe(true);
    delete record.stats['saw.tailFlip'];
    record.stats.tailFlips = 2;
    expect(progress.meets(when)).toBe(true);
  });

  it('is counted once, with the place where it first was', () => {
    const counted: string[] = [];
    const notes = new FieldNotes({ count: (stat) => counted.push(stat) }, newLife(), 'lagoon');
    notes.did(['walk', 'walk']);
    notes.saw(['walk']);
    notes.did(['walk']);
    expect(counted).toEqual(['didIn.lagoon.walk', 'did.walk', 'sawIn.lagoon.walk', 'saw.walk']);
  });

  it('is not counted again in a life that already has it', () => {
    const life = newLife();
    life.stats['did.swim'] = 1;
    const counted: string[] = [];
    new FieldNotes({ count: (stat) => counted.push(stat) }, life, 'mangrove').did(['swim']);
    expect(counted).toEqual([]);
  });

  it('can be inked in a life where nothing else was done', () => {
    // Every entry has its own `did.` count, so each can be inked by play alone.
    for (const one of FIELD_NOTES) {
      const record = newRecord();
      record.stats[`did.${one.id}`] = 1;
      expect(new Progress(PROGRESS_DEFS, record).meets(one.when), one.id).toBe(true);
    }
  });
});
