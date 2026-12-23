import { describe, expect, it } from 'vitest';
import {
  cardEntries,
  challengeLines,
  chaptersReached,
  companionLines,
  companionMet,
  isCardPage,
  lastLived,
  lifeRows,
  journalPages,
  mapEntries,
  moveCursor,
  pinChallenge,
  unlockedMarks,
  whereFrom,
  type JournalPage,
} from '../../src/core/journal/journal';
import { newRecord, Progress } from '../../src/core/progress/Progress';
import { AREA_IDS } from '../../src/core/world/kinds';
import { LIFE_LINES } from '../../src/data/lives';
import { PROGRESS_DEFS } from '../../src/data/progress';

const COUNTS: Record<JournalPage, number> = {
  discoveries: 4,
  coast: 0,
  companions: 3,
  body: 15,
  do: 22,
  feel: 0,
  wild: 0,
  humans: 0,
  lives: 0,
  challenges: 2,
  achievements: 5,
};

describe('the journal', () => {
  it('turns pages with Left and Right and moves through entries with Up and Down, round', () => {
    const start = { page: 'discoveries' as const, index: 0 };
    expect(moveCursor(start, 'right', COUNTS)).toEqual({ page: 'companions', index: 0 });
    expect(moveCursor(start, 'left', COUNTS)).toEqual({ page: 'achievements', index: 0 });
    expect(moveCursor(start, 'up', COUNTS)).toEqual({ page: 'discoveries', index: 3 });
    expect(moveCursor({ page: 'discoveries', index: 3 }, 'down', COUNTS).index).toBe(0);
    // A page with nothing on it keeps its cursor at 0.
    expect(moveCursor({ page: 'feel', index: 0 }, 'down', COUNTS)).toEqual({
      page: 'feel',
      index: 0,
    });
  });

  it('has the page "Among humans" only once its first card unlocks, after What shrimp feel (D39)', () => {
    const feel = { page: 'feel' as const, index: 0 };
    expect(journalPages(COUNTS)).not.toContain('humans');
    expect(moveCursor(feel, 'right', COUNTS).page).toBe('challenges');
    const one = { ...COUNTS, humans: 1 };
    expect(journalPages(one)).toEqual([
      'discoveries',
      'companions',
      'body',
      'do',
      'feel',
      'humans',
      'challenges',
      'achievements',
    ]);
    expect(moveCursor(feel, 'right', one).page).toBe('humans');
    expect(moveCursor({ page: 'challenges', index: 0 }, 'left', one).page).toBe('humans');
  });

  it('has the page "A wild life" only once its first card unlocks, between What shrimp feel and Among humans (T126)', () => {
    expect(journalPages(COUNTS)).not.toContain('wild');
    const both = { ...COUNTS, wild: 1, humans: 1 };
    expect(journalPages(both)).toEqual([
      'discoveries',
      'companions',
      'body',
      'do',
      'feel',
      'wild',
      'humans',
      'challenges',
      'achievements',
    ]);
    const feel = { page: 'feel' as const, index: 0 };
    expect(moveCursor(feel, 'right', both).page).toBe('wild');
    expect(moveCursor({ page: 'wild', index: 0 }, 'right', both).page).toBe('humans');
    expect(isCardPage('wild')).toBe(true);
    expect(isCardPage('challenges')).toBe(false);
  });

  it('has the page "Two lives" only once the farm is found, after Among humans (T194)', () => {
    expect(journalPages(COUNTS)).not.toContain('lives');
    const found = { ...COUNTS, humans: 1, lives: 8 };
    expect(moveCursor({ page: 'humans', index: 0 }, 'right', found).page).toBe('lives');
    expect(moveCursor({ page: 'lives', index: 0 }, 'right', found).page).toBe('challenges');
    expect(moveCursor({ page: 'lives', index: 0 }, 'up', found).index).toBe(7);
  });

  it('has the page "The coast" only once the coast is open, after the discoveries (T235)', () => {
    expect(journalPages(COUNTS)).not.toContain('coast');
    const open = { ...COUNTS, coast: 10 };
    expect(moveCursor({ page: 'discoveries', index: 0 }, 'right', open).page).toBe('coast');
    expect(moveCursor({ page: 'coast', index: 0 }, 'right', open).page).toBe('companions');
    expect(moveCursor({ page: 'coast', index: 0 }, 'up', open).index).toBe(9);
  });

  it('paints a place of the map once it is reached, and counts what it holds wherever that was found (T235)', () => {
    const holds = { here: ['food.film', 'thing.den'], there: ['food.film', 'thing.shell'] };
    const finds = (place: 'here' | 'there') => holds[place].map((id) => ({ id }));
    const known = new Set(['place.here', 'food.film', 'thing.den']);
    expect(mapEntries(['here', 'there'] as const, finds, known)).toEqual([
      { place: 'here', reached: true, found: 2, total: 2 },
      { place: 'there', reached: false, found: 1, total: 2 },
    ]);
  });

  it('fills the farm side of "Two lives" as its cards come (T194)', () => {
    const none = lifeRows(LIFE_LINES, new Set(), new Set());
    expect(none.map((row) => row.id)).toEqual([
      ...['eat', 'hide', 'dig', 'room'],
      ...['meet', 'shell', 'breathe', 'end'],
    ]);
    expect(none.some((row) => row.filled || row.fresh)).toBe(false);
    // Scraping the plastic answers two lines at once.
    const cards = new Set(['greenWater', 'noSand']);
    const rows = lifeRows(LIFE_LINES, cards, new Set(['c:greenWater']));
    expect(rows.filter((row) => row.filled).map((row) => row.id)).toEqual(['eat', 'hide', 'dig']);
    expect(rows.filter((row) => row.fresh).map((row) => row.id)).toEqual(['hide', 'dig']);
  });

  it('opens "Two lives" at the line of the last card found, or the first (T194)', () => {
    expect(lastLived(LIFE_LINES, new Set())).toBe(0);
    expect(lastLived(LIFE_LINES, new Set(['toLight']))).toBe(0);
    // A card of the farm with no line there is passed over.
    expect(lastLived(LIFE_LINES, new Set(['noSand', 'howDense', 'paleDark']))).toBe(3);
  });

  it('has "Your body" and "What shrimp do" after the companions (T130, T131)', () => {
    expect(journalPages(COUNTS).slice(0, 4)).toEqual(['discoveries', 'companions', 'body', 'do']);
    const companions = { page: 'companions' as const, index: 0 };
    expect(moveCursor(companions, 'right', COUNTS).page).toBe('body');
    expect(moveCursor({ page: 'do', index: 0 }, 'right', COUNTS).page).toBe('feel');
  });

  it('lists the cards found, then the questions of the rest in the page order (T129)', () => {
    const ofPage = ['toLight', 'shapes', 'heart', 'molt'];
    expect(cardEntries('feel', ['heart', 'toLight'], ofPage)).toEqual({
      found: ['heart', 'toLight'],
      questions: ['shapes', 'molt'],
    });
    // What shrimp feel asks its questions from the start.
    expect(cardEntries('feel', [], ofPage).questions).toEqual(ofPage);
    expect(cardEntries('feel', ofPage, ofPage).questions).toEqual([]);
  });

  it('asks nothing on a page that has not opened yet, so it stays hidden (T129)', () => {
    const ofPage = ['whereMangrove', 'inPonds'];
    expect(cardEntries('humans', [], ofPage)).toEqual({ found: [], questions: [] });
    expect(cardEntries('wild', [], ['thinWater']).questions).toEqual([]);
    expect(cardEntries('humans', ['inPonds'], ofPage).questions).toEqual(['whereMangrove']);
    const counts = { ...COUNTS, humans: cardEntries('humans', [], ofPage).questions.length };
    expect(journalPages(counts)).not.toContain('humans');
  });

  it('shows the challenges of the chapters reached, and nothing of the others', () => {
    const record = newRecord();
    const progress = new Progress(PROGRESS_DEFS, record);
    progress.hear({ kind: 'area', area: 'drift' });
    let reached = chaptersReached(PROGRESS_DEFS, record);
    expect([...reached]).toEqual([0]);
    expect(challengeLines(PROGRESS_DEFS, progress, reached, null).map((line) => line.id)).toEqual([
      'c0.motes',
      'c0.larva',
      'c0.tide',
    ]);
    progress.hear({ kind: 'area', area: 'mangrove' });
    reached = chaptersReached(PROGRESS_DEFS, record);
    const lines = challengeLines(PROGRESS_DEFS, progress, reached, 'c1.crab');
    expect(lines.every((line) => line.chapter <= 1)).toBe(true);
    expect(lines.find((line) => line.id === 'c1.crab')).toMatchObject({ pinned: true, best: true });
    expect(lines.find((line) => line.id === 'c1.greet3')).toMatchObject({
      value: 0,
      target: 3,
      best: false,
    });
  });

  it('pins one challenge at a time, lets it go on a second press, and never pins one done', () => {
    const line = {
      id: 'c1.crab',
      chapter: 1,
      value: 0,
      target: 5,
      done: false,
      best: true,
      pinned: false,
    };
    expect(pinChallenge(null, line)).toBe('c1.crab');
    expect(pinChallenge('c1.branch', line)).toBe('c1.crab');
    expect(pinChallenge('c1.crab', { ...line, pinned: true })).toBeNull();
    expect(pinChallenge('c1.branch', { ...line, done: true })).toBe('c1.branch');
  });

  it('remembers where each thing was found and each shrimp met', () => {
    const record = newRecord();
    const progress = new Progress(PROGRESS_DEFS, record);
    progress.hear({ kind: 'discovery', id: 'thing.seedPod', area: 'mangrove' });
    progress.hear({ kind: 'greeting', other: 'nacre', area: 'mangrove' });
    expect(whereFrom(record, 'foundIn', 'thing.seedPod', AREA_IDS)).toBe('mangrove');
    expect(whereFrom(record, 'metIn', 'nacre', AREA_IDS)).toBe('mangrove');
    expect(whereFrom(record, 'foundIn', 'thing.sunkenBranch', AREA_IDS)).toBeNull();
    expect(unlockedMarks(record)).toContain('d:thing.seedPod');
  });

  it('shows a companion once met, and her lines as the bond grows', () => {
    const record = newRecord();
    const stages = PROGRESS_DEFS.bondStages;
    const lines = () => companionLines('nacre', record, stages, AREA_IDS).map((one) => one.line);
    expect(companionMet('nacre', record)).toBe(false);
    record.stats['greeted.nacre'] = 1;
    record.stats['metIn.mangrove.nacre'] = 1;
    expect(companionMet('nacre', record)).toBe(true);
    // A stranger: nothing written yet.
    expect(lines()).toEqual([]);
    record.bonds.nacre = stages.familiar;
    expect(lines()).toEqual(['look', 'way', 'met']);
    record.bonds.nacre = stages.companion;
    expect(lines()).toEqual(['look', 'way', 'met', 'more']);
    record.bonds.nacre = stages.close;
    // Close with no memory yet: the memory line waits.
    expect(lines()).toEqual(['look', 'way', 'met', 'more']);
    record.stats['softWith.nacre'] = 1;
    expect(lines()).toEqual(['look', 'way', 'met', 'more', 'yourMolt']);
    // The first threat fled together comes before the molt.
    record.stats['fledWith.nacre.bird'] = 1;
    expect(companionLines('nacre', record, stages, AREA_IDS).at(-1)).toEqual({
      line: 'fled',
      threat: 'bird',
    });
  });
});
