import { describe, expect, it } from 'vitest';
import { hasEaten, isFree, lifeAfter, newLife } from '../../src/core/progress/life';
import { isWayOpen } from '../../src/core/progress/wayOut';

/** A life well on its way, with a carnet and counts of its own. */
function lived() {
  const life = newLife();
  life.discoveries.add('place.mangrove');
  life.achievements.add('landfall');
  life.cards.add('journey');
  life.challenges['c1.tastes'] = 2;
  life.stepsDone.add('s1.fill');
  life.narrated.add('narr.c1.arrive');
  life.bonds.nacre = 0.6;
  life.molts = 3;
  life.favourite = 'algaeFilm';
  life.playSeconds = 900;
  life.promptsShown.sense = 2;
  life.stats = {
    tailFlips: 40,
    molts: 3,
    cornered: 2,
    'cornered.mangrove': 1,
    missing: 1,
    'missing.lagoon': 1,
    'released.channel.fish': 2,
    'led.lagoon.brise': 1,
    mealsSinceMolt: 7,
    'best.seaweedSwim': 2,
  };
  return life;
}

describe('the life after (T123)', () => {
  it('keeps the carnet and the counts', () => {
    const next = lifeAfter(lived(), 2);
    expect([...next.discoveries]).toEqual(['place.mangrove']);
    expect([...next.achievements]).toEqual(['landfall']);
    expect([...next.cards]).toEqual(['journey']);
    expect(next.challenges).toEqual({ 'c1.tastes': 2 });
    expect(next.stats.tailFlips).toBe(40);
    expect(next.stats.molts).toBe(3);
    expect(next.stats['best.seaweedSwim']).toBe(2);
    expect(next.playSeconds).toBe(900);
    expect(next.promptsShown).toEqual({ sense: 2 });
  });

  it('teaches the buttons again when the story begins again, not in the next life (T306)', () => {
    const old = lived();
    old.promptsShown['lesson.hide'] = 1;
    expect(lifeAfter(old, 2).promptsShown['lesson.hide']).toBe(1);
    expect(lifeAfter(old).promptsShown).toEqual({});
  });

  it('knows whether it has tasted anything yet', () => {
    const life = newLife();
    expect(hasEaten(life)).toBe(false);
    life.stats['eaten.microalgae'] = 1;
    expect(hasEaten(life)).toBe(true);
  });

  it('begins with its own body, and no step done', () => {
    const next = lifeAfter(lived(), 2);
    expect(next.stepsDone.size).toBe(0);
    expect(next.molts).toBe(0);
    expect(next.favourite).toBeNull();
  });

  it('leaves behind what the old life counted toward its own story', () => {
    const next = lifeAfter(lived(), 2);
    for (const key of [
      'cornered',
      'cornered.mangrove',
      'missing',
      'missing.lagoon',
      'released.channel.fish',
      'led.lagoon.brise',
      'mealsSinceMolt',
    ]) {
      expect(next.stats[key], key).toBeUndefined();
    }
  });

  it('is the next generation, counted for "Second tide", or the same one by default', () => {
    const next = lifeAfter(lived(), 2);
    expect(next.generation).toBe(2);
    expect(next.stats.generation).toBe(2);
    const again = lifeAfter(lived());
    expect(again.generation).toBe(1);
  });

  it('shares nothing with the old life it came from', () => {
    const old = lived();
    const next = lifeAfter(old, 2);
    next.discoveries.add('place.lagoon');
    next.challenges['c1.tastes'] = 3;
    expect(old.discoveries.has('place.lagoon')).toBe(false);
    next.bonds.nacre = 0.9;
    next.narrated.add('narr.c1.meet');
    expect(old.challenges['c1.tastes']).toBe(2);
    expect(old.bonds.nacre).toBe(0.6);
    expect(old.narrated.has('narr.c1.meet')).toBe(false);
  });
});

describe('the free life (T163)', () => {
  it('begins with the second generation', () => {
    expect(isFree(newLife())).toBe(false);
    expect(isFree(lifeAfter(lived(), 2))).toBe(true);
  });

  it('carries the bonds over, and says nothing twice but how a life begins', () => {
    const old = lived();
    old.narrated.add('narr.c0.start').add('narr.c0.land').add('narr.c0.yolk');
    const next = lifeAfter(old, 2);
    expect(next.bonds).toEqual({ nacre: 0.6 });
    expect([...next.narrated].sort()).toEqual(['narr.c0.yolk', 'narr.c1.arrive']);
  });

  it('gives way to the story again in a new life, which knows no one yet', () => {
    const free = lifeAfter(lived(), 3);
    const again = lifeAfter(free, 1);
    expect(isFree(again)).toBe(false);
    expect(again.bonds).toEqual({});
    expect(again.narrated.size).toBe(0);
    expect(again.stats.generation).toBe(3);
    expect([...again.discoveries]).toEqual(['place.mangrove']);
  });

  it('opens every way out, both ways; the story opens each with its step, and none back', () => {
    const story = newLife();
    const out = { needsStep: 's1.molt' };
    const back = { back: true };
    expect(isWayOpen(out, story)).toBe(false);
    story.stepsDone.add('s1.molt');
    expect(isWayOpen(out, story)).toBe(true);
    expect(isWayOpen(back, story)).toBe(false);
    const free = lifeAfter(story, 2);
    expect(isWayOpen(out, free)).toBe(true);
    expect(isWayOpen(back, free)).toBe(true);
  });
});
