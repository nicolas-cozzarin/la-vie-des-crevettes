import { describe, expect, it } from 'vitest';
import { newRecord, Progress, type ProgressNews } from '../../src/core/progress/Progress';
import { lifeAfter, newLife, type Life } from '../../src/core/progress/life';
import { PROGRESS_DEFS } from '../../src/data/progress';

const DT = 1 / 30;

function progress(unreleased = false) {
  return new Progress(PROGRESS_DEFS, newRecord(), unreleased);
}

function hold(p: Progress, seconds: number, flags: Record<string, boolean>): ProgressNews[] {
  const news: ProgressNews[] = [];
  for (let time = 0; time < seconds - 1e-9; time += DT) news.push(...p.hold(DT, flags));
  return news;
}

describe('challenges', () => {
  it('count motes toward fifteen, and are done at the target', () => {
    const p = progress();
    const eat = () =>
      p.hear({ kind: 'eaten', food: 'microalgae', area: 'drift', full: false, night: false });
    expect(eat()).toContainEqual({ kind: 'progress', id: 'c0.motes', value: 1, target: 15 });
    for (let index = 2; index < 15; index++) eat();
    expect(p.value('c0.motes')).toBe(14);
    expect(eat()).toContainEqual({ kind: 'done', id: 'c0.motes' });
    // Nothing more is said once done.
    expect(eat().filter((one) => 'id' in one && one.id === 'c0.motes')).toEqual([]);
    expect(p.value('c0.motes')).toBe(15);
  });

  it('count different foods tasted in the mangrove, not elsewhere', () => {
    const p = progress();
    const eat = (food: 'algaeFilm' | 'sandFilm' | 'mangroveLeaf', area: 'mangrove' | 'lagoon') =>
      p.hear({ kind: 'eaten', food, area, full: true, night: false });
    eat('algaeFilm', 'mangrove');
    eat('algaeFilm', 'mangrove');
    eat('sandFilm', 'lagoon');
    expect(p.value('c1.tastes')).toBe(1);
    eat('sandFilm', 'mangrove');
    eat('mangroveLeaf', 'mangrove');
    expect(p.isDone('c1.tastes')).toBe(true);
  });

  it('count three different shrimp greeted', () => {
    const p = progress();
    p.hear({ kind: 'greeting', other: 'nacre', area: 'mangrove' });
    p.hear({ kind: 'greeting', other: 'nacre', area: 'mangrove' });
    p.hear({ kind: 'greeting', other: 'young.1', area: 'mangrove' });
    expect(p.value('c1.greet3')).toBe(2);
    const news = p.hear({ kind: 'greeting', other: 'young.2', area: 'mangrove' });
    expect(news).toContainEqual({ kind: 'done', id: 'c1.greet3' });
  });

  it('watch a crab wave for 5 s without a break, and keep the best run', () => {
    const p = progress();
    hold(p, 3, { watchWave: true });
    hold(p, 1, { watchWave: false });
    expect(p.value('c1.crab')).toBe(3);
    hold(p, 4, { watchWave: true });
    expect(p.value('c1.crab')).toBe(4);
    expect(p.isDone('c1.crab')).toBe(false);
    const news = hold(p, 1.1, { watchWave: true });
    expect(news).toContainEqual({ kind: 'done', id: 'c1.crab' });
  });

  it('add up the seconds hidden beside another shrimp, with breaks', () => {
    const p = progress();
    hold(p, 1.2, { hiddenTogether: true });
    hold(p, 1, { hiddenTogether: false });
    expect(p.value('c1.together')).toBe(1);
    hold(p, 0.9, { hiddenTogether: true });
    expect(p.isDone('c1.together')).toBe(true);
  });

  it('report a seconds challenge only when a whole second is added', () => {
    const p = progress();
    const news = hold(p, 2.5, { watchWave: true }).filter((one) => one.kind === 'progress');
    expect(news.map((one) => (one.kind === 'progress' ? one.value : 0))).toEqual([1, 2]);
  });

  it('count a bird visit that ends with no strike as out of the shadow', () => {
    const p = progress();
    p.hear({ kind: 'escaped', threat: 'bird', clean: false, still: false });
    expect(p.isDone('c1.clean')).toBe(false);
    p.hear({ kind: 'escaped', threat: 'bird', clean: true, still: false });
    expect(p.isDone('c1.clean')).toBe(true);
  });

  it('count a discovery and a touch', () => {
    const p = progress();
    p.hear({ kind: 'discovery', id: 'thing.sunkenBranch', area: 'mangrove' });
    p.hear({ kind: 'touched', what: 'drift.larva' });
    expect(p.isDone('c1.branch')).toBe(true);
    expect(p.isDone('c0.larva')).toBe(true);
  });

  it('count a graze under the glowing plankton only when full, at night, and in it (T109)', () => {
    const p = progress();
    const eat = (full: boolean, night: boolean, glowing: boolean) =>
      p.hear({ kind: 'eaten', food: 'sandFilm', area: 'lagoon', full, night, glowing });
    eat(true, false, false);
    eat(false, true, true);
    eat(true, true, false);
    expect(p.isDone('c2.glow')).toBe(false);
    expect(eat(true, true, true)).toContainEqual({ kind: 'done', id: 'c2.glow' });
  });

  it('count seaweed eaten in one unbroken swim, keeping the best run (T112)', () => {
    const p = progress();
    const eat = (onTheMove: number) =>
      p.hear({
        kind: 'eaten',
        food: 'seaweed',
        area: 'channel',
        full: false,
        night: true,
        onTheMove,
      });
    eat(1);
    eat(2);
    // The swim broke: a new run starts, and the best stays at two.
    eat(1);
    expect(p.stat('best.seaweedSwim')).toBe(2);
    expect(p.value('c3.seaweed')).toBe(2);
    eat(2);
    expect(eat(3)).toContainEqual({ kind: 'done', id: 'c3.seaweed' });
  });

  it('count a sidestep, and the shed shell and the neighbours as found', () => {
    const p = progress();
    p.hear({ kind: 'stat', stat: 'sidesteps' });
    p.hear({ kind: 'discovery', id: 'thing.shedShell', area: 'lagoon' });
    p.hear({ kind: 'discovery', id: 'creature.pistolAndGoby', area: 'lagoon' });
    for (const id of ['c2.sidestep', 'c2.shell', 'c2.neighbours']) {
      expect(p.isDone(id)).toBe(true);
    }
  });
});

describe('achievements', () => {
  it('landfall, a first molt and a first greeting', () => {
    const p = progress();
    expect(p.hear({ kind: 'stat', stat: 'landfalls' })).toContainEqual({
      kind: 'achievement',
      id: 'landfall',
    });
    expect(p.hear({ kind: 'molt', molts: 1 })).toContainEqual({
      kind: 'achievement',
      id: 'newShell',
    });
    expect(p.hear({ kind: 'greeting', other: 'nacre', area: 'mangrove' })).toContainEqual({
      kind: 'achievement',
      id: 'antenna',
    });
    // Once only.
    expect(p.hear({ kind: 'greeting', other: 'young.1', area: 'mangrove' })).not.toContainEqual({
      kind: 'achievement',
      id: 'antenna',
    });
  });

  it('night grazer: ten full grazes at night, and slow company after the turtle (T109)', () => {
    const p = progress();
    const news: ProgressNews[] = [];
    for (let index = 0; index < 9; index++) {
      news.push(
        ...p.hear({ kind: 'eaten', food: 'sandFilm', area: 'lagoon', full: true, night: true }),
      );
    }
    p.hear({ kind: 'eaten', food: 'sandFilm', area: 'lagoon', full: true, night: false });
    p.hear({ kind: 'eaten', food: 'sandFilm', area: 'lagoon', full: false, night: true });
    expect(news).not.toContainEqual({ kind: 'achievement', id: 'nightGrazer' });
    expect(
      p.hear({ kind: 'eaten', food: 'sandFilm', area: 'lagoon', full: true, night: true }),
    ).toContainEqual({ kind: 'achievement', id: 'nightGrazer' });
    expect(hold(p, 20.1, { followTurtle: true })).toContainEqual({
      kind: 'achievement',
      id: 'slowCompany',
    });
  });

  it('fifty tail flips', () => {
    const p = progress();
    for (let index = 0; index < 49; index++) p.hear({ kind: 'tailflip' });
    expect(p.record.achievements.has('quickTail')).toBe(false);
    p.hear({ kind: 'tailflip' });
    expect(p.record.achievements.has('quickTail')).toBe(true);
  });

  it('unseen: the mangrove ends with no chase begun in it', () => {
    const chased = progress();
    chased.hear({ kind: 'area', area: 'mangrove' });
    chased.hear({ kind: 'threat', threat: 'bird', stage: 'chase', area: 'mangrove' });
    chased.hear({ kind: 'step', id: 's1.molt' });
    expect(chased.record.achievements.has('unseen')).toBe(false);

    const hidden = progress();
    hidden.hear({ kind: 'area', area: 'mangrove' });
    hidden.hear({ kind: 'threat', threat: 'bird', stage: 'presence', area: 'mangrove' });
    expect(hidden.hear({ kind: 'step', id: 's1.molt' })).toContainEqual({
      kind: 'achievement',
      id: 'unseen',
    });
  });

  it('unseen: the net hunts nobody, so the shadow does not earn it (T160)', () => {
    const p = progress();
    p.hear({ kind: 'area', area: 'shadow' });
    p.hear({ kind: 'step', id: 's4.shoal' });
    expect(p.record.achievements.has('unseen')).toBe(false);
  });

  it('stone still, and familiar faces with all three companions', () => {
    const p = progress();
    p.hear({ kind: 'escaped', threat: 'bird', clean: true, still: true });
    expect(p.record.achievements.has('stoneStill')).toBe(true);
    p.hear({ kind: 'bond', with: 'nacre', value: 0.3 });
    p.hear({ kind: 'bond', with: 'brise', value: 0.3 });
    expect(p.record.achievements.has('familiar')).toBe(false);
    p.hear({ kind: 'bond', with: 'ecume', value: 0.26 });
    expect(p.record.achievements.has('familiar')).toBe(true);
    expect(p.record.achievements.has('shoal')).toBe(false);
  });

  it('never cornered needs the open sea with no time cornered', () => {
    const p = progress();
    p.hear({ kind: 'cornered', area: 'mangrove' });
    p.hear({ kind: 'area', area: 'openSea' });
    expect(p.record.achievements.has('openWater')).toBe(true);
    expect(p.record.achievements.has('neverCornered')).toBe(false);

    const free = progress();
    free.hear({ kind: 'area', area: 'openSea' });
    expect(free.record.achievements.has('neverCornered')).toBe(true);
  });

  it('never cornered is not given to the next life as it begins (T160)', () => {
    const first = new Progress(PROGRESS_DEFS, newLife());
    first.hear({ kind: 'cornered', area: 'mangrove' });
    first.hear({ kind: 'area', area: 'openSea' });
    const next = lifeAfter(first.record as Life, 2);
    const second = new Progress(PROGRESS_DEFS, next);
    second.hear({ kind: 'area', area: 'drift' });
    second.hear({ kind: 'area', area: 'mangrove' });
    expect(next.achievements.has('neverCornered')).toBe(false);
    second.hear({ kind: 'area', area: 'openSea' });
    expect(next.achievements.has('neverCornered')).toBe(true);
  });
});

describe('cards', () => {
  it('unlock from what the shrimp does: the yolk, the shapes, landfall, Sense, a fright', () => {
    const p = progress();
    expect(p.hear({ kind: 'stat', stat: 'yolkEnded' })).toContainEqual({
      kind: 'card',
      id: 'toLight',
    });
    p.hear({ kind: 'stat', stat: 'shapeChanges' });
    expect(p.record.cards.has('shapes')).toBe(false);
    p.hear({ kind: 'stat', stat: 'shapeChanges' });
    expect(p.record.cards.has('shapes')).toBe(true);
    p.hear({ kind: 'stat', stat: 'landfalls' });
    p.hear({ kind: 'sense' });
    p.hear({ kind: 'mood', from: 'calm', to: 'afraid' });
    expect([...p.record.cards]).toEqual(['toLight', 'shapes', 'rideTide', 'scent', 'heart']);
  });

  it('unlock "Among humans" on the moments of doc 18: the lagoon, the wall, the net, the shoal (T124)', () => {
    const p = progress();
    expect(p.hear({ kind: 'area', area: 'lagoon' })).toContainEqual({
      kind: 'card',
      id: 'whereMangrove',
    });
    p.hear({ kind: 'area', area: 'channel' });
    expect(p.hear({ kind: 'discovery', id: 'place.wall', area: 'channel' })).toContainEqual({
      kind: 'card',
      id: 'inPonds',
    });
    // The survey around the farms comes with the wall, released by the author (D48).
    expect(p.record.cards.has('wildVirus')).toBe(true);
    expect(p.hear({ kind: 'step', id: 's4.net' })).toContainEqual({ kind: 'card', id: 'fromSea' });
    expect(p.hear({ kind: 'step', id: 's4.shoal' })).toContainEqual({
      kind: 'card',
      id: 'withThem',
    });
  });

  it('unlock "In ponds" on reaching the open sea too, for a player who never passed the wall', () => {
    const p = progress();
    expect(p.record.cards.has('inPonds')).toBe(false);
    expect(p.hear({ kind: 'area', area: 'openSea' })).toContainEqual({
      kind: 'card',
      id: 'inPonds',
    });
  });

  it('a card still to check unlocks only for the author, with ?debug', () => {
    // Every card of the game is released now (D48), so one held back is made here.
    const held = {
      ...PROGRESS_DEFS,
      cards: [{ id: 'held', when: { count: { stat: 'molts' }, atLeast: 1 }, released: false }],
    };
    const p = new Progress(held, newRecord());
    p.hear({ kind: 'molt', molts: 1 });
    expect(p.record.cards.has('held')).toBe(false);
    const author = new Progress(held, newRecord(), true);
    expect(author.hear({ kind: 'molt', molts: 1 })).toContainEqual({ kind: 'card', id: 'held' });
  });

  it('releases the molt card now that its source is read (D48)', () => {
    expect(progress().hear({ kind: 'molt', molts: 1 })).toContainEqual({
      kind: 'card',
      id: 'molt',
    });
  });

  it('of the coast come in the order of a life: the mangrove, the creek mouth, the pond, the net, the last molt (D53, T252)', () => {
    const p = progress();
    const five = ['wildYoung', 'highTide', 'pondOut', 'netMarks', 'parasite'];
    const found = () => five.filter((id) => p.record.cards.has(id));
    p.hear({ kind: 'area', area: 'mangrove' });
    expect(found()).toEqual(five.slice(0, 1));
    p.hear({ kind: 'stat', stat: 'creekWay' });
    expect(found()).toEqual(five.slice(0, 2));
    p.hear({ kind: 'stat', stat: 'pondWaterLeft' });
    expect(found()).toEqual(five.slice(0, 3));
    p.hear({ kind: 'stat', stat: 'netMarks' });
    expect(found()).toEqual(five.slice(0, 4));
    p.hear({ kind: 'step', id: 's5.molt' });
    expect(found()).toEqual(five);
  });

  it('of T166 come with their moments: a taste underfoot, a dig by day, two answers', () => {
    const p = progress();
    for (let patch = 1; patch <= 4; patch++) p.hear({ kind: 'stat', stat: `underfoot.${patch}` });
    // The same patch again is not a fifth.
    p.hear({ kind: 'stat', stat: 'underfoot.4' });
    expect(p.record.cards.has('footTaste')).toBe(false);
    p.hear({ kind: 'stat', stat: 'underfoot.5' });
    expect(p.record.cards.has('footTaste')).toBe(true);
    p.hear({ kind: 'stat', stat: 'buriedByDay' });
    p.hear({ kind: 'stat', stat: 'answeredApart' });
    expect([...p.record.cards]).toEqual(['footTaste', 'rightSand', 'notAllSame']);
  });

  it('of the ebb comes on reaching the bar, cornered on the way or not', () => {
    const p = progress();
    p.hear({ kind: 'area', area: 'channel' });
    p.hear({ kind: 'cornered', area: 'channel' });
    p.hear({ kind: 'zone', area: 'channel', zone: 'E' });
    expect(p.record.cards.has('ebb')).toBe(false);
    p.hear({ kind: 'zone', area: 'channel', zone: 'F' });
    expect(p.record.cards.has('ebb')).toBe(true);
  });
});

describe('the record', () => {
  it('keeps going from a record already made, as from a save', () => {
    const p = progress();
    for (let index = 0; index < 10; index++) {
      p.hear({ kind: 'eaten', food: 'microalgae', area: 'drift', full: false, night: false });
    }
    const again = new Progress(PROGRESS_DEFS, p.record);
    const news = again.hear({
      kind: 'eaten',
      food: 'microalgae',
      area: 'drift',
      full: false,
      night: false,
    });
    expect(news).toEqual([{ kind: 'progress', id: 'c0.motes', value: 11, target: 15 }]);
  });

  it('keeps how many visits of each threat reached release in each place (T115)', () => {
    const p = progress();
    p.hear({ kind: 'threat', threat: 'fish', stage: 'release', area: 'channel' });
    p.hear({ kind: 'threat', threat: 'fish', stage: 'chase', area: 'channel' });
    p.hear({ kind: 'threat', threat: 'fish', stage: 'release', area: 'channel' });
    expect(p.stat('released.channel.fish')).toBe(2);
  });

  it('counts a clean run on reaching the bar never cornered in the channel, once a visit (c3.uncornered)', () => {
    const p = progress();
    p.hear({ kind: 'area', area: 'channel' });
    // The bar of another place, or another zone, is not the end of the run.
    p.hear({ kind: 'zone', area: 'lagoon', zone: 'F' });
    p.hear({ kind: 'zone', area: 'channel', zone: 'E' });
    expect(p.stat('cleanRuns')).toBe(0);
    expect(p.hear({ kind: 'zone', area: 'channel', zone: 'F' })).toContainEqual({
      kind: 'done',
      id: 'c3.uncornered',
    });
    p.hear({ kind: 'zone', area: 'channel', zone: 'F' });
    expect(p.stat('cleanRuns')).toBe(1);

    const cornered = progress();
    cornered.hear({ kind: 'area', area: 'channel' });
    cornered.hear({ kind: 'cornered', area: 'channel' });
    cornered.hear({ kind: 'zone', area: 'channel', zone: 'F' });
    expect(cornered.stat('cleanRuns')).toBe(0);
    // A new visit starts clean.
    cornered.hear({ kind: 'area', area: 'channel' });
    cornered.hear({ kind: 'zone', area: 'channel', zone: 'F' });
    expect(cornered.stat('cleanRuns')).toBe(1);
  });

  it('counts a visit afresh each time a place is entered', () => {
    const p = progress();
    p.hear({ kind: 'area', area: 'mangrove' });
    p.hear({ kind: 'threat', threat: 'bird', stage: 'chase', area: 'mangrove' });
    expect(p.stat('chases.mangrove')).toBe(1);
    p.hear({ kind: 'area', area: 'mangrove' });
    expect(p.stat('chases.mangrove')).toBe(0);
  });
});
