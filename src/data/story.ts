import type { NarrationLine } from '../core/narration/NarrationQueue';
import type { StoryStep } from '../core/progress/Story';
import { changesLeft, type PondChange } from '../core/farm/changes';
import { CARDS } from './journal';

/** The story steps: chapters 0 to 5 (doc 12, "Story steps"). */
export const STORY_STEPS: readonly StoryStep[] = [
  { id: 's0.motes', chapter: 0, when: { kind: 'eaten', food: 'microalgae', count: 5 } },
  { id: 's0.brown', chapter: 0, when: { kind: 'zone', area: 'drift', zone: 'D' } },
  { id: 's1.fill', chapter: 1, when: { kind: 'hunger', atMost: 0.15 } },
  { id: 's1.sense', chapter: 1, when: { kind: 'sense', seconds: 1.5 } },
  {
    id: 's1.bird',
    chapter: 1,
    when: { kind: 'threat', threat: 'bird', stage: 'release', area: 'mangrove', count: 1 },
  },
  { id: 's1.greet', chapter: 1, when: { kind: 'greeting' } },
  { id: 's1.molt', chapter: 1, when: { kind: 'molt', area: 'mangrove' } },
  { id: 's2.burrow', chapter: 2, when: { kind: 'duskHidden' } },
  { id: 's2.dusk', chapter: 2, when: { kind: 'shoalGraze', phase: 'dusk', with: 2 } },
  { id: 's2.bond', chapter: 2, when: { kind: 'bond', atLeast: 0.5 } },
  {
    id: 's2.fish',
    chapter: 2,
    when: { kind: 'threat', threat: 'fish', stage: 'release', area: 'lagoon', count: 1 },
  },
  { id: 's2.molt', chapter: 2, when: { kind: 'molt', area: 'lagoon' } },
  { id: 's3.tide', chapter: 3, when: { kind: 'zone', area: 'channel', zone: 'D' } },
  {
    id: 's3.fish2',
    chapter: 3,
    when: { kind: 'threat', threat: 'fish', stage: 'release', area: 'channel', count: 2 },
  },
  {
    id: 's4.net',
    chapter: 4,
    when: { kind: 'threat', threat: 'net', stage: 'release', area: 'shadow', count: 1 },
  },
  // Found again once the net has scattered it, not before (T121).
  {
    id: 's4.shoal',
    chapter: 4,
    when: { kind: 'shoalNear', area: 'shadow', with: 3 },
    after: 's4.net',
  },
  // The last molt has only the ledge for shelter.
  { id: 's5.molt', chapter: 5, when: { kind: 'molt', area: 'openSea' } },
  { id: 's5.blue', chapter: 5, when: { kind: 'zone', area: 'openSea', zone: 'B' } },
  // Full grown, among the others, and still: it happens (T31, T123).
  {
    id: 's5.spawn',
    chapter: 5,
    when: { kind: 'still', area: 'openSea', zone: 'D', seconds: 3 },
    after: 's5.molt',
  },
];

/**
 * The narration lines built so far, with their weight (doc 13, "Narration").
 * A line not listed here never shows. `every` is in seconds.
 */
export const NARRATION_LINES: Readonly<Record<string, NarrationLine>> = {
  'narr.c0.start': { must: true },
  'narr.c0.yolk': {},
  'narr.c0.taste': {},
  'narr.c0.change': {},
  'narr.c0.others': {},
  'narr.c0.brown': {},
  'narr.c0.land': { must: true },
  'narr.c1.arrive': { must: true },
  'narr.c1.full': {},
  'narr.c1.senseHint': { must: true },
  'narr.c1.sensed': { must: true },
  // A warning goes ahead of every other line (T311).
  'narr.c1.bird': { must: true, now: true },
  'narr.c1.cover': { must: true },
  'narr.c1.birdGone': { must: true },
  'narr.c1.wary': {},
  'narr.c1.meet': { must: true },
  'narr.c1.greet': { must: true },
  'narr.c1.nacre': { must: true },
  'narr.c1.tight': { must: true },
  'narr.c1.notHere': { must: true, each: true, every: 40 },
  'narr.c1.molt': { must: true },
  'narr.c1.soft': { must: true },
  'narr.c1.hard': { must: true },
  'narr.c1.salt': { must: true },
  'narr.c1.closed': { must: true, each: true, every: 40 },
  'narr.c2.arrive': { must: true },
  'narr.c2.sand': { must: true },
  'narr.c2.burrowed': { must: true },
  'narr.c2.dusk': { must: true },
  'narr.c2.graze': {},
  'narr.c2.glow': { must: true },
  'narr.c2.brise': { must: true },
  'narr.c2.ecume': { must: true },
  'narr.c2.turtle': { must: true },
  'narr.c2.door': { must: true },
  'narr.c2.call': { must: true },
  'narr.c2.faces': { must: true, now: true },
  'narr.c2.fishGone': { must: true },
  'narr.c2.alarm': { must: true },
  'narr.c2.herMolt': { must: true },
  'narr.c2.notAlone': {},
  'narr.c2.lean': { must: true },
  'narr.c3.start': { must: true },
  'narr.c3.food': {},
  'narr.c3.narrows': {},
  'narr.c3.pool': {},
  'narr.c3.bar': {},
  // The pond's gate: a short scene, each line within 20 s of the one before (T124).
  'narr.c3.taste': { must: true },
  'narr.c3.many': { must: true },
  'narr.c3.stay': { must: true },
  'narr.c4.sound': { must: true },
  // Shown every time: the sound's line comes less than 20 s before it (the author, 2026-11-28).
  'narr.c4.hull': { must: true, now: true },
  'narr.c4.after': { must: true },
  'narr.c4.alone': { must: true },
  'narr.c4.all': { must: true, now: true },
  'narr.c4.some': { must: true, now: true },
  // The way across is short: this tells which way to go before the fish comes (T321).
  'narr.c5.edge': { must: true, now: true },
  'narr.c5.last': { must: true },
  'narr.c5.fish': { must: true, now: true },
  'narr.c5.carried': { must: true, each: true },
  'narr.c5.grown': { must: true },
  'narr.c5.deep': {},
  'narr.c5.others': { must: true },
  // The free life only. Said each time, or keeping still there would seem to do nothing (T167).
  'narr.c5.notYet': { must: true, each: true, every: 40 },
  // What it says is happening now, so it does not wait for the line before to be read twice.
  'narr.c5.spawn': { must: true, now: true },
  // A must line, or it would never show: the spawn's line began less than 20 s before (T123).
  'narr.c5.one': { must: true },
  // The farm: each line is a must line, as each says an aim or what came of it (D50, T190).
  'narr.f.start': { must: true },
  'narr.f.eat': { must: true },
  'narr.f.edge': { must: true },
  'narr.f.wall': { must: true },
  'narr.f.drain': { must: true },
  'narr.f.cold': { must: true },
  'narr.f.warm': { must: true },
  'narr.f.pond': { must: true },
  'narr.f.liner': { must: true },
  'narr.f.others': { must: true },
  'narr.f.short': { must: true },
  'narr.f.dark': { must: true },
  'narr.f.rest': { must: true },
  'narr.f.noRoom': { must: true },
  'narr.f.thin': { must: true },
  'narr.f.breathe': { must: true },
  'narr.f.tight': { must: true },
  'narr.f.soft': { must: true },
  'narr.f.gate': { must: true },
  'narr.f.wild': { must: true },
  'narr.f.pull': { must: true },
  // "Another pond": the same (D51, T212).
  'narr.p.start': { must: true },
  'narr.p.fewer': { must: true },
  'narr.p.still': { must: true },
  'narr.p.sand': { must: true },
  'narr.p.dug': { must: true },
  'narr.p.sheets': { must: true },
  'narr.p.under': { must: true },
  'narr.p.air': { must: true },
  'narr.p.ate': { must: true },
  'narr.p.last': { must: true },
  'narr.p.gate': { must: true },
  'narr.fewer': {},
  'narr.mood.calm': { must: true },
  'narr.mood.hungry': { must: true },
  'narr.mood.content': { must: true },
  'narr.mood.curious': { must: true },
  'narr.mood.social': { must: true },
  'narr.mood.afraid': { must: true },
  'narr.veryHungry': { each: true, every: 90 },
  'narr.tired': {},
  'narr.groom': {},
  'narr.frozen': { must: true },
  'narr.favourite': { must: true },
  'narr.tooFast': { must: true },
  // Nothing else says what the violet ribbon is, and the place is soon forgotten (T207).
  'narr.sensedDanger': { must: true },
  // The coast after the story (doc 17, T229). The first line of each place, and what a player must know.
  'narr.coast.door': { must: true },
  'narr.coast.pools': { must: true },
  'narr.coast.ebb': { must: true },
  'narr.coast.alone': { must: true },
  'narr.coast.passing': {},
  'narr.coast.cove': { must: true },
  'narr.coast.reef': { must: true },
  'narr.coast.boulders': { must: true },
  'narr.coast.edge': { must: true },
  'narr.coast.arm': { must: true, now: true },
  'narr.cornered': { must: true, now: true, each: true },
  'end.continued': { must: true, each: true, every: 40 },
  // Each card's fact, said short when the card comes (D48). Must lines, since a
  // card comes on a moment that has its own line; they yield, so that the
  // moment's own lines come first.
  ...Object.fromEntries(CARDS.map((card) => [`fact.${card.id}`, { must: true, yields: true }])),
  // `narr.c1.molt` has just told what brings this one, and the shell is soon hard (T328).
  'fact.molt': { must: true, yields: true, told: true },
};

/**
 * The lines as the farm says them (D50, T190). One comes back from the wild
 * life; there it may be dropped, here it follows an aim, so it is said.
 */
export const FARM_LINES: Readonly<Record<string, NarrationLine>> = {
  ...NARRATION_LINES,
  'narr.c0.taste': { must: true },
};

/** What the narrator says in each part of the farm, to load ahead (T190). */
export const FARM_SAID: Readonly<Record<'tank' | 'bag' | 'pond', readonly string[]>> = {
  tank: ['start', 'eat', 'edge', 'wall', 'drain']
    .map((line) => `narr.f.${line}`)
    .concat('fact.greenWater'),
  bag: ['cold', 'warm'].map((line) => `narr.f.${line}`).concat('fact.tankToPond'),
  pond: [
    ...['pond', 'liner', 'others', 'short', 'dark', 'rest', 'noRoom', 'thin', 'breathe'],
    ...['tight', 'soft', 'gate', 'wild', 'pull'],
  ]
    .map((line) => `narr.f.${line}`)
    .concat(
      ['noSand', 'shortAntennae', 'paleDark', 'howDense', 'nightWater', 'softAmong'].map(
        (card) => `fact.${card}`,
      ),
      'fact.lastMinutes',
    ),
};

/** The lines of each change in "Another pond" and its fact, to load ahead (D51). */
const SAID_WITH: Readonly<Record<PondChange, readonly string[]>> = {
  fewer: ['narr.p.fewer', 'narr.p.still', 'fact.fewerOthers'],
  sand: ['narr.p.sand', 'narr.p.dug', 'fact.earthFloor'],
  sheets: ['narr.p.sheets', 'narr.p.under', 'fact.hangingSheets'],
  air: ['narr.p.air', 'narr.p.ate', 'fact.moreAir'],
};

/** What the narrator says in the pond with these changes: the last one's lines, and once all are made the end's. */
export function saidWithChange(made: readonly PondChange[]): readonly string[] {
  const last = made[made.length - 1];
  if (!last) return ['narr.p.start'];
  const end = ['narr.p.last', 'narr.p.gate', 'narr.f.wild', 'narr.f.pull', 'fact.lastMinutes'];
  return [...SAID_WITH[last], ...(changesLeft(made).length === 0 ? end : [])];
}
