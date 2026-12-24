import { expect, test, type Page } from '@playwright/test';
import { nextFrame } from './frame';

/** Release 0.2: the lagoon, chapter 2 (doc 08). */

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function waitForScene(page: Page, key: string): Promise<void> {
  await page.waitForFunction((scene) => window.__lvdc?.scenes().includes(scene), key);
}

async function openLagoon(page: Page, query = ''): Promise<void> {
  await page.goto(`./?explore=lagoon${query}`);
  await waitForScene(page, 'Play');
  await page.waitForFunction(() => window.__lvdc?.day() != null);
}

const day = (page: Page) => page.evaluate(() => window.__lvdc?.day() ?? null);

/** A life kept at the mangrove's creek mouth, after its first molt. */
const AT_THE_CREEK = {
  v: 1,
  generation: 1,
  area: 'mangrove',
  stage: 'juvenile',
  at: { x: 260, y: 2000 },
  stepsDone: ['s0.motes', 's0.brown', 's1.fill', 's1.sense', 's1.bird', 's1.greet', 's1.molt'],
  bonds: {},
  discoveries: ['place.drift', 'place.mangrove'],
  challenges: {},
  achievements: [],
  stats: {},
  playSeconds: 900,
  pinned: null,
  moodsNamed: [],
  promptsShown: {},
  cardsUnlocked: [],
  narrated: ['narr.c1.arrive'],
  placesSeen: ['drift', 'mangrove'],
  molts: 1,
  hunger: 0.3,
  favourite: null,
  journalSeen: [],
};

/**
 * What a life in chapter 2 has said already: the first lines of each place, the
 * first meeting, and its moods, named in chapter 1. Without them those must
 * lines come first, and a later line waits through the 20 s between lines.
 */
const IN_CHAPTER_2 = {
  moodsNamed: ['calm', 'hungry', 'content', 'curious', 'social', 'afraid'],
  narrated: ['narr.c1.arrive', 'narr.c1.meet', 'narr.c2.arrive', 'narr.c2.sand', 'narr.c2.dusk'],
  placesSeen: ['drift', 'mangrove', 'lagoon'],
};

test.describe('into the lagoon', () => {
  test('after the molt, the creek mouth leads on into the lagoon, by day', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => {
      localStorage.setItem('lvdc.save.v1', JSON.stringify(save));
    }, AT_THE_CREEK);
    await page.reload();
    await waitForScene(page, 'Title');
    // Continue.
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'mangrove');
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon', null, {
      timeout: 30_000,
    });
    await page.keyboard.up('ArrowLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'narr.c2.arrive');
    expect((await day(page))?.phase).toBe('day');
    // The lagoon begins its own hunger, and the life is kept at its start.
    const kept = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('lvdc.save.v1') ?? '{}'),
    );
    expect(kept.area).toBe('lagoon');
    expect(kept.stage).toBe('subAdult');
    expect(errors).toEqual([]);
  });

  test('stung once by the creek anemone and never again, leaving the mangrove is "Not again" (T159)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    // Just below the anemone at the creek mouth.
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      at: { x: 300, y: 2620 },
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'mangrove');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__lvdc?.player()?.sting !== 'none', null, {
      timeout: 20_000,
    });
    await page.keyboard.up('ArrowUp');
    expect(await page.evaluate(() => window.__lvdc?.progress()?.stats.stings)).toBe(1);
    // Away from the bank, up past the anemone at a distance, and out by the creek mouth.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => (window.__lvdc?.player()?.x ?? 0) > 600);
    await page.keyboard.up('ArrowRight');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => (window.__lvdc?.player()?.y ?? 9999) < 2250);
    await page.keyboard.up('ArrowUp');
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon', null, {
      timeout: 60_000,
    });
    await page.keyboard.up('ArrowLeft');
    const progress = await page.evaluate(() => window.__lvdc?.progress() ?? null);
    expect(progress?.stats.stings).toBe(1);
    expect(progress?.stats.keptFromSting).toBe(1);
    expect(progress?.challenges['c1.notAgain']).toBe(1);
    expect(errors).toEqual([]);
  });
});

test.describe('day and night', () => {
  test('with ?debug, F7 moves the day on: gold at dusk, dark at night, fewer threats', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await openLagoon(page, '&debug');
    expect((await day(page))?.phase).toBe('day');
    expect((await day(page))?.ambient).toBe(1);
    expect((await page.evaluate(() => window.__lvdc?.player()))?.moonlight).toBe(0);
    await page.keyboard.press('F7');
    await page.waitForFunction(() => (window.__lvdc?.day()?.dusk ?? 0) > 0.4);
    expect((await day(page))?.phase).toBe('dusk');
    await page.keyboard.press('F7');
    await page.waitForFunction(() => (window.__lvdc?.day()?.night ?? 0) > 0.6);
    const night = await day(page);
    expect(night?.phase).toBe('night');
    expect(night?.ambient).toBe(0.5);
    expect(night?.light.caustics).toBeLessThan(0.3);
    // The moon's light lies on the bed instead (T139).
    expect((await page.evaluate(() => window.__lvdc?.player()))?.moonlight).toBeGreaterThan(0.2);
    await page.keyboard.press('F7');
    expect((await day(page))?.ambient).toBe(2);
    expect(errors).toEqual([]);
  });

  test('at night the plankton lights up in the wake, and the first time is found', async ({
    page,
  }) => {
    await openLagoon(page, '&time=night&at=6000,4400');
    expect((await day(page))?.plankton).toBeGreaterThan(50);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() =>
      window.__lvdc?.feelings()?.discovered.includes('thing.glowingPlankton'),
    );
    await page.keyboard.up('ArrowLeft');
    expect((await day(page))?.lit).toBeGreaterThan(0);
  });

  test('a full graze at night in the bright shallows is a graze under the plankton', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    // A life a little hungry, on the golden film in zone F, where the plankton is thickest (T109).
    // One film takes off a quarter of the hunger, so this one meal ends full.
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      ...IN_CHAPTER_2,
      area: 'lagoon',
      at: { x: 5700, y: 4300 },
      hunger: 0.3,
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    for (const phase of ['dusk', 'night']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((want) => window.__lvdc?.day()?.phase === want, phase);
    }
    await page.keyboard.down('KeyE');
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'grazing');
    // Full, the shrimp stops grazing by itself.
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'free', null, {
      timeout: 40_000,
    });
    await page.keyboard.up('KeyE');
    const progress = await page.evaluate(() => window.__lvdc?.progress() ?? null);
    expect((await day(page))?.phase).toBe('night');
    expect(progress?.stats.nightMeals).toBe(1);
    expect(progress?.stats.glowMeals).toBe(1);
    expect(progress?.challenges['c2.glow']).toBe(1);
    // The gut filled on the way: its card comes, and the narrator says it short (T128).
    expect(progress?.stats.gutFull).toBe(1);
    expect(progress?.cards).toContain('gut');
    expect((await player(page))?.gut).toBe(1);
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'fact.gut', null, {
      timeout: 30_000,
    });
    expect(errors).toEqual([]);
  });
});

const player = (page: Page) => page.evaluate(() => window.__lvdc?.player() ?? null);

test.describe('burrowing and resting', () => {
  test('holding Hide on open sand digs the shrimp in, and letting go brings it out', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'burrowing');
    await page.waitForFunction(
      () =>
        window.__lvdc?.player()?.tucked === true &&
        window.__lvdc?.feelings()?.conditions.includes('burrowed'),
    );
    // The first card found says which key opens the carnet, and only the first (T167).
    const line = (id: string) =>
      page
        .waitForFunction(
          (want) => {
            const now = window.__lvdc?.progress();
            return now?.line === want ? now.lineText : null;
          },
          id,
          { timeout: 40_000 },
        )
        .then((text) => text.jsonValue());
    // The first card names its page; the key to open the carnet has its own lesson (T306).
    expect(await line('card.whereMangrove')).toBe(
      'A new page in the carnet: Where the mangrove was.',
    );
    // Dug in by day: the card of the right sand (T166).
    expect(await line('card.rightSand')).toBe('A new page: The right sand');
    await page.keyboard.up('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'free');
    expect((await player(page))?.tucked).toBe(false);
    expect(errors).toEqual([]);
  });

  test('dug in and calm, E rests until dusk, and dusk wakes the shrimp', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    // Calm for a few seconds and comfortable enough, the rest is offered.
    await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.rest', null, {
      timeout: 60_000,
    });
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'resting');
    // Resting needs no key held.
    await page.keyboard.up('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.day()?.phase === 'dusk', null, {
      timeout: 40_000,
    });
    await page.waitForFunction(() => window.__lvdc?.player()?.activity !== 'resting');
    expect(errors).toEqual([]);
  });

  test('dug in by day and still, it falls asleep; a key wakes it, a hunter wakes it with a start (T136)', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    // Hide is held to stay dug in: it does not count as a key.
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.asleep === true, null, {
      timeout: 60_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.feelings()?.conditions)).toContain('asleep');
    const progress = await page.evaluate(() => window.__lvdc?.progress());
    expect(progress?.stats.slept).toBe(1);
    expect(progress?.stats['did.sleep']).toBe(1);
    expect(progress?.cards).toContain('sleep');
    // The heart slows toward 0.6 beats a second.
    await page.waitForFunction(() => (window.__lvdc?.player()?.pulse ?? 9) < 0.8);
    // Any other key wakes it at once.
    await page.keyboard.down('KeyD');
    await page.waitForFunction(() => window.__lvdc?.player()?.asleep === false);
    await page.keyboard.up('KeyD');
    // Back in the sand and still, it sleeps again; the fish's presence wakes it with a start.
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    await page.waitForFunction(() => window.__lvdc?.player()?.asleep === true, null, {
      timeout: 60_000,
    });
    await page.keyboard.press('F10');
    await page.waitForFunction(() => window.__lvdc?.threat()?.stage === 'presence', null, {
      timeout: 30_000,
    });
    await page.waitForFunction(() => window.__lvdc?.player()?.asleep === false);
    expect(
      (await page.evaluate(() => window.__lvdc?.feelings()?.values.fear)) ?? 0,
    ).toBeGreaterThan(0.1);
    await page.keyboard.up('ShiftLeft');
    expect(errors).toEqual([]);
  });

  test('dug in at dawn and resting until dusk, the whole day asleep is "A day\'s sleep" (T159)', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    for (const phase of ['dusk', 'night', 'dawn']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((want) => window.__lvdc?.day()?.phase === want, phase);
    }
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.rest', null, {
      timeout: 60_000,
    });
    expect((await day(page))?.phase).toBe('dawn');
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'resting');
    await page.keyboard.up('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.asleep === true, null, {
      timeout: 60_000,
    });
    await page.waitForFunction(() => window.__lvdc?.day()?.phase === 'dusk', null, {
      timeout: 60_000,
    });
    const progress = await page.evaluate(() => window.__lvdc?.progress() ?? null);
    expect(progress?.stats.sleptDay).toBe(1);
    expect(progress?.challenges['c2.daySleep']).toBe(1);
    expect(errors).toEqual([]);
  });
});

const threat = (page: Page) => page.evaluate(() => window.__lvdc?.threat() ?? null);

/** Keeps every stage the threat goes through, as the page draws. */
async function recordStages(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const seen: string[] = [];
    (window as unknown as { stagesSeen: string[] }).stagesSeen = seen;
    const look = () => {
      const stage = window.__lvdc?.threat()?.stage;
      if (stage && seen[seen.length - 1] !== stage) seen.push(stage);
      requestAnimationFrame(look);
    };
    look();
  });
  return () => page.evaluate(() => (window as unknown as { stagesSeen: string[] }).stagesSeen);
}

test.describe('the hunting fish', () => {
  test('with ?debug, F10 brings it; a shrimp dug in is not seen, and it passes on', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    const stages = await recordStages(page);
    await page.keyboard.press('F10');
    await page.waitForFunction(() => window.__lvdc?.threat()?.fish != null);
    expect((await threat(page))?.kind).toBe('fish');
    await page.waitForFunction(() => window.__lvdc?.threat()?.stage === 'idle', null, {
      timeout: 60_000,
    });
    await page.keyboard.up('ShiftLeft');
    expect(await stages()).toEqual(['idle', 'cue', 'presence', 'release', 'idle']);
    expect((await threat(page))?.strikes).toBe(0);
    expect(
      await page.evaluate(() =>
        window.__lvdc?.feelings()?.discovered.includes('creature.huntingFish'),
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  });

  test('swimming near it brings the chase: it follows, holds still, and charges', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    const stages = await recordStages(page);
    await page.keyboard.press('F10');
    // Swimming toward it is what it notices. A fish that leaves unnoticed is called again.
    let held: string | null = null;
    await expect
      .poll(
        async () => {
          const now = await threat(page);
          if (now?.stage === 'idle') await page.keyboard.press('F10');
          const me = await player(page);
          let key: string | null = null;
          if (now?.stage === 'presence' && now.fish && me) {
            const dx = now.fish.x - me.x;
            const dy = now.fish.y - me.y;
            key =
              Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'KeyD' : 'KeyA') : dy > 0 ? 'KeyS' : 'KeyW';
          }
          if (key !== held) {
            if (held) await page.keyboard.up(held);
            if (key) await page.keyboard.down(key);
            held = key;
          }
          return now?.stage;
        },
        { timeout: 60_000, intervals: [200] },
      )
      .toBe('chase');
    if (held) await page.keyboard.up(held);
    try {
      await page.waitForFunction(() => (window.__lvdc?.threat()?.fish?.charges ?? 0) >= 1, null, {
        timeout: 20_000,
      });
    } catch (error) {
      // Says what the fish and the shrimp were doing, for a failure seen only on a slow machine.
      const fish = (await threat(page))?.fish;
      const me = await player(page);
      const feel = await page.evaluate(() => window.__lvdc?.feelings()?.conditions);
      throw new Error(
        `No charge. Stages ${JSON.stringify(await stages())}, fish ${JSON.stringify(fish)}, ` +
          `player ${JSON.stringify(me)}, conditions ${JSON.stringify(feel)}.`,
        { cause: error },
      );
    }
    expect(await stages()).toContain('chase');
    expect(errors).toEqual([]);
  });

  test('it follows a shrimp that swims, loses one that digs in, looks about, and leaves', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    await page.keyboard.down('KeyA');
    // A fish that leaves unnoticed is called again.
    await expect
      .poll(
        async () => {
          const now = await threat(page);
          if (now?.stage === 'idle') await page.keyboard.press('F10');
          return now?.stage;
        },
        { timeout: 60_000, intervals: [200] },
      )
      .toBe('chase');
    const from = (await threat(page))?.fish;
    // It comes after her, a good way from where it saw her first.
    await page.waitForFunction(
      (start) => {
        const fish = window.__lvdc?.threat()?.fish;
        return fish && start && Math.hypot(fish.x - start.x, fish.y - start.y) > 120;
      },
      from,
      { timeout: 20_000 },
    );
    await page.keyboard.up('KeyA');
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    await page.waitForFunction(() => window.__lvdc?.threat()?.stage === 'release', null, {
      timeout: 40_000,
    });
    await page.keyboard.up('ShiftLeft');
    expect((await threat(page))?.cornered).toBe(false);
    expect(errors).toEqual([]);
  });
});

test.describe('the turtle', () => {
  test('glides through the meadow and crops; its first shadow startles, once', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      ...IN_CHAPTER_2,
      area: 'lagoon',
      stage: 'subAdult',
      // In the meadow, just ahead of the turtle on its way to its first clump.
      at: { x: 4250, y: 820 },
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    const turtle = () =>
      page.evaluate(
        () => window.__lvdc?.creatures()?.animals.find((one) => one.id === 'turtle') ?? null,
      );
    const start = await turtle();
    expect(start?.state).toBe('glide');
    await page.waitForFunction(
      () => window.__lvdc?.player()?.narration === 'narr.c2.turtle',
      null,
      {
        timeout: 30_000,
      },
    );
    const stats = () => page.evaluate(() => window.__lvdc?.progress()?.stats ?? {});
    expect((await stats()).turtleShadow).toBe(1);
    await page.waitForFunction(() => window.__lvdc?.feelings()?.conditions.includes('wary'), null, {
      timeout: 5_000,
    });
    // It stops at the clump ahead and crops, its head in the blades.
    await page.waitForFunction(
      () =>
        window.__lvdc?.creatures()?.animals.find((one) => one.id === 'turtle')?.state === 'crop',
      null,
      { timeout: 30_000 },
    );
    const cropping = await turtle();
    expect(cropping && start && cropping.x < start.x).toBe(true);
    // Staying beside it counts toward following it.
    expect(
      await page.evaluate(() => window.__lvdc?.progress()?.challenges['c2.turtle'] ?? 0),
    ).toBeGreaterThan(0);
    expect((await stats()).turtleShadow).toBe(1);
    expect(errors).toEqual([]);
  });
});

test.describe('the pistol shrimp and the goby', () => {
  test('let a still shrimp find them; a tail flip sends them in, and they come back', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      ...IN_CHAPTER_2,
      area: 'lagoon',
      stage: 'subAdult',
      // A little over 2 BL from the burrow's mouth, in the rock garden.
      at: { x: 3520, y: 4270 },
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    const pair = () =>
      page.evaluate(
        () =>
          window.__lvdc?.creatures()?.animals.find((one) => one.id === 'pistolAndGoby')?.state ??
          null,
      );
    // Found while watching them, and said while they are watched.
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'narr.c2.door', null, {
      timeout: 50_000,
    });
    expect(
      await page.evaluate(() =>
        window.__lvdc?.feelings()?.discovered.includes('creature.pistolAndGoby'),
      ),
    ).toBe(true);
    expect(await pair()).not.toBe('in');
    // A tail flip close by: the goby flicks its tail and both are gone.
    await page.keyboard.down('KeyD');
    await page.keyboard.press('Space');
    await page.keyboard.up('KeyD');
    await page.waitForFunction(
      () =>
        window.__lvdc?.creatures()?.animals.find((one) => one.id === 'pistolAndGoby')?.state ===
        'in',
    );
    // After 6 s of calm they are back.
    await page.waitForFunction(
      () =>
        window.__lvdc?.creatures()?.animals.find((one) => one.id === 'pistolAndGoby')?.state !==
        'in',
      null,
      { timeout: 20_000 },
    );
    expect(errors).toEqual([]);
  });
});

test.describe("the lagoon's small things", () => {
  test('the sand volcanoes puff, the crackle is heard by staying, shed shells lie in the weed', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    const found = (id: string) =>
      page.evaluate((want) => window.__lvdc?.feelings()?.discovered.includes(want) ?? false, id);
    await openLagoon(page, '&at=5150,2330');
    await page.waitForFunction(() => (window.__lvdc?.creatures()?.puffing ?? []).length > 0, null, {
      timeout: 30_000,
    });
    // The crackle of the rock garden: not at once, but after 3 s there.
    await openLagoon(page, '&at=3000,4050');
    expect(await found('thing.crackle')).toBe(false);
    await page.waitForFunction(
      () => window.__lvdc?.feelings()?.discovered.includes('thing.crackle'),
      null,
      { timeout: 10_000 },
    );
    // A shed shell in the weed bank.
    await openLagoon(page, '&at=800,4380');
    await page.waitForFunction(
      () => window.__lvdc?.feelings()?.discovered.includes('thing.shedShell'),
      null,
      { timeout: 10_000 },
    );
    expect(errors).toEqual([]);
  });
});

test.describe('the dawn fish', () => {
  test('in the story, the first dawn brings the fish in from the pass', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      area: 'lagoon',
      stage: 'subAdult',
      at: { x: 7500, y: 2650 },
      narrated: ['narr.c1.arrive', 'narr.c2.arrive'],
      placesSeen: ['drift', 'mangrove', 'lagoon'],
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    await page.waitForFunction(() => window.__lvdc?.day() != null);
    // Dusk, night, then dawn.
    for (const phase of ['dusk', 'night', 'dawn']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((want) => window.__lvdc?.day()?.phase === want, phase);
    }
    await page.waitForFunction(() => window.__lvdc?.threat()?.kind === 'fish', null, {
      timeout: 10_000,
    });
    // It comes from the west, where the pass is.
    const fish = (await threat(page))?.fish;
    const me = await player(page);
    expect(fish && me && fish.x < me.x).toBe(true);
    expect(errors).toEqual([]);
  });
});

test.describe("a companion's molt", () => {
  test('with ?debug, Shift and F8: she finds cover and molts, and staying close counts', async ({
    page,
  }) => {
    // Her whole molt, from the first sign to hard again, is about a minute of the
    // game's time. Without a graphics card, as on the CI machine, frames come so
    // slowly that the game's time runs at about half speed, so each wait gets room.
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      ...IN_CHAPTER_2,
      area: 'lagoon',
      stage: 'subAdult',
      // At the edge of the meadow, above the shoal's ground, where Brise rests.
      at: { x: 4200, y: 1700 },
      bonds: { brise: 0.3 },
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    await page.waitForFunction(() => window.__lvdc?.day() != null);
    for (const phase of ['dusk', 'night']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((want) => window.__lvdc?.day()?.phase === want, phase);
    }
    const brise = () =>
      page.evaluate(() => window.__lvdc?.shrimp()?.find((one) => one.id === 'brise') ?? null);
    // The shoal must have seen the night before she begins, or she is let molt a second time in it.
    await nextFrame(page);
    await page.keyboard.press('Shift+F8');
    await page.waitForFunction(() =>
      window.__lvdc?.shrimp()?.some((one) => one.id === 'brise' && one.molt === 'signal'),
    );
    // She walks to the seagrass and tucks in, then molts.
    await page.waitForFunction(
      () => window.__lvdc?.shrimp()?.some((one) => one.id === 'brise' && one.molt === 'molt'),
      null,
      { timeout: 60_000 },
    );
    expect((await brise())?.activity).toBe('hiding');
    await page.waitForFunction(
      () => window.__lvdc?.player()?.narration === 'narr.c2.herMolt',
      null,
      {
        timeout: 60_000,
      },
    );
    await page.waitForFunction(
      () => window.__lvdc?.shrimp()?.some((one) => one.id === 'brise' && one.molt === 'none'),
      null,
      { timeout: 120_000 },
    );
    const stats = await page.evaluate(() => window.__lvdc?.progress()?.stats ?? {});
    expect(stats.stayedThroughMolt).toBe(1);
    expect(stats['stayedWith.brise']).toBe(1);
    expect((await brise())?.bond).toBeCloseTo(0.45);
    expect(errors).toEqual([]);
  });
});

test.describe('thin water', () => {
  test('at dawn the weed bank is short of breath, and leaving it finds two cards', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    // A life in zone I, the weed bank, moved on to dawn: the water is thin (doc 18, T126).
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), {
      ...AT_THE_CREEK,
      ...IN_CHAPTER_2,
      area: 'lagoon',
      at: { x: 1400, y: 4400 },
    });
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'lagoon');
    expect((await player(page))?.breathless).toBe(false);
    for (const phase of ['dusk', 'night', 'dawn']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((want) => window.__lvdc?.day()?.phase === want, phase);
    }
    await page.waitForFunction(() => window.__lvdc?.player()?.breathless === true);
    expect((await player(page))?.prompt).not.toBe('prompt.graze');
    // Up and out of the weed bank while the water is still thin.
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__lvdc?.player()?.breathless === false, null, {
      timeout: 30_000,
    });
    await page.keyboard.up('ArrowUp');
    expect((await day(page))?.phase).toBe('dawn');
    const progress = await page.evaluate(() => window.__lvdc?.progress() ?? null);
    expect(progress?.stats.thinWaterLeft).toBe(1);
    expect(progress?.challenges['c2.breath']).toBe(1);
    expect(progress?.cards).toContain('thinWater');
    expect(progress?.cards).toContain('pondWater');
    // The narrator says the card's fact in short, after the lines before it.
    await page.waitForFunction(
      () => window.__lvdc?.player()?.narration === 'fact.thinWater',
      null,
      {
        timeout: 60_000,
      },
    );
    expect(errors).toEqual([]);
  });
});

test.describe('the sting', () => {
  test('brushing an anemone stings: a flip, the antenna rubbed while still, held low, a card', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    // Below the anemone beside the second film in the rock garden (doc 11, T127).
    await openLagoon(page, '&at=3945,4550');
    const anemones = () => page.evaluate(() => window.__lvdc?.creatures()?.anemones ?? {});
    expect((await anemones())['anemone.film']).toBe(1);
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => window.__lvdc?.player()?.sting !== 'none', null, {
      timeout: 20_000,
    });
    await page.keyboard.up('ArrowUp');
    expect(
      (await page.evaluate(() => window.__lvdc?.feelings()?.values.fear)) ?? 0,
    ).toBeGreaterThan(0.2);
    // It folds shut.
    await page.waitForFunction(
      () => (window.__lvdc?.creatures()?.anemones?.['anemone.film'] ?? 1) < 0.1,
    );
    // Kept still, it rubs the antenna: the card comes with the first rubbing.
    await page.waitForFunction(() => window.__lvdc?.player()?.sting === 'rub');
    await page.waitForFunction(
      () => (window.__lvdc?.progress()?.stats.stingRubs ?? 0) === 1,
      null,
      { timeout: 10_000 },
    );
    expect(await page.evaluate(() => window.__lvdc?.progress()?.cards)).toContain('grooming');
    expect(await page.evaluate(() => window.__lvdc?.progress()?.stats.stings)).toBe(1);
    // After 8 s of rubbing, the antenna is held low, and fear stays at 0.2 or more.
    await page.waitForFunction(() => window.__lvdc?.player()?.sting === 'sore', null, {
      timeout: 30_000,
    });
    expect(
      (await page.evaluate(() => window.__lvdc?.feelings()?.values.fear)) ?? 0,
    ).toBeGreaterThanOrEqual(0.2 - 1e-6);
    // Sense leads back to it with the violet ribbon: the place is remembered (T205).
    await page.keyboard.down('KeyQ');
    await page.waitForFunction(() =>
      window.__lvdc
        ?.scent()
        ?.some((one) => one.kind === 'danger' && one.id === 'anemone.film' && one.alpha > 0.3),
    );
    await page.keyboard.up('KeyQ');
    expect(errors).toEqual([]);
  });
});

test.describe('water that moves', () => {
  test("by day a cloud's shadow comes over the lagoon from beyond the view (T138)", async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600');
    expect((await page.evaluate(() => window.__lvdc?.player()))?.clouds).toBe(0);
    await page.waitForFunction(() => (window.__lvdc?.player()?.clouds ?? 0) > 0, null, {
      timeout: 100_000,
    });
    expect(errors).toEqual([]);
  });

  test('with ?debug, F2 brings a shower: rings on the surface, and the water browns (T149, T150)', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    const before = await page.evaluate(() => window.__lvdc?.player());
    expect(before?.rain).toBe(0);
    expect(before?.stain).toBe(0);
    await page.keyboard.press('F2');
    await page.waitForFunction(() => (window.__lvdc?.player()?.rings ?? 0) > 0, null, {
      timeout: 30_000,
    });
    await page.waitForFunction(() => (window.__lvdc?.player()?.stain ?? 0) > 0.01);
    expect(errors).toEqual([]);
  });

  test('the murk slowly thickens or clears (T146)', async ({ page }) => {
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600');
    const first = (await page.evaluate(() => window.__lvdc?.player()))?.murk ?? -1;
    expect(first).toBeGreaterThanOrEqual(0);
    expect(first).toBeLessThanOrEqual(1);
    await page.waitForFunction(
      (before) => Math.abs((window.__lvdc?.player()?.murk ?? before) - before) > 0.004,
      first,
      { timeout: 30_000 },
    );
    expect(errors).toEqual([]);
  });
});

test.describe('a world that answers', () => {
  test('the seagrass gives way round the shrimp among its blades, and comes back (T140)', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    // In the middle of a clump of the meadow.
    await openLagoon(page, '&at=3700,1160');
    await page.waitForFunction(() => (window.__lvdc?.player()?.parted ?? 0) > 0.9);
    // Out of it, the blades come back.
    await page.keyboard.down('KeyS');
    await page.waitForFunction(() => (window.__lvdc?.player()?.parted ?? 1) === 0, null, {
      timeout: 60_000,
    });
    await page.keyboard.up('KeyS');
    expect(errors).toEqual([]);
  });

  test('walking onto food, the patch brightens underfoot (T142)', async ({ page }) => {
    const errors = watchErrors(page);
    // A step short of the golden film on the flat.
    await openLagoon(page, '&at=5260,2640');
    expect((await page.evaluate(() => window.__lvdc?.player()))?.underfoot).toBeNull();
    await page.keyboard.down('KeyD');
    await page.waitForFunction(() => window.__lvdc?.player()?.underfoot === 'gold.flat.1', null, {
      timeout: 30_000,
    });
    await page.keyboard.up('KeyD');
    // Counted toward "On foot" (T159).
    const progress = await page.evaluate(() => window.__lvdc?.progress() ?? null);
    expect(progress?.stats['underfoot.lagoon.gold.flat.1']).toBe(1);
    expect(progress?.challenges['c1.foot']).toBe(1);
    expect(errors).toEqual([]);
  });

  test('in the mangrove, bubbles come up out of the mud now and then (T144)', async ({ page }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=mangrove&at=1400,2000');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => (window.__lvdc?.player()?.bubbles ?? 0) > 0, null, {
      timeout: 80_000,
    });
    expect(errors).toEqual([]);
  });

  test('digging into the sand raises a cloud of silt, which settles (T141)', async ({ page }) => {
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600');
    expect((await page.evaluate(() => window.__lvdc?.player()))?.silt).toBe(0);
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => (window.__lvdc?.player()?.silt ?? 0) >= 5);
    await page.waitForFunction(() => window.__lvdc?.player()?.silt === 0, null, {
      timeout: 30_000,
    });
    await page.keyboard.up('ShiftLeft');
    expect(errors).toEqual([]);
  });
});

test.describe('glare', () => {
  test('by day the open sand glares until the shrimp digs in; the first dusk after brings a card (T137)', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&at=5200,2600&debug');
    expect((await day(page))?.phase).toBe('day');
    await page.waitForFunction(() => window.__lvdc?.player()?.glare === true);
    // Dug in, out of the light.
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    expect((await page.evaluate(() => window.__lvdc?.player()))?.glare).toBe(false);
    await page.keyboard.up('ShiftLeft');
    // F7: dusk. The view opens, and the card comes.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.day()?.phase === 'dusk');
    await page.waitForFunction(() => window.__lvdc?.player()?.glare === false);
    const progress = await page.evaluate(() => window.__lvdc?.progress());
    expect(progress?.stats.glareDusk).toBe(1);
    expect(progress?.cards).toContain('nightEyes');
    expect(errors).toEqual([]);
  });
});

test.describe('an engine far off', () => {
  test('once by day an engine is heard far off: while it lasts no one greets, then the card (T135)', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await openLagoon(page, '&debug');
    expect((await day(page))?.phase).toBe('day');
    // 30 s into the day, 12 s of throb.
    await page.waitForFunction(() => window.__lvdc?.player()?.farEngine === true, null, {
      timeout: 120_000,
    });
    const progress = await page.evaluate(() => window.__lvdc?.progress());
    expect(progress?.stats.farEngine).toBe(1);
    expect(progress?.cards).toContain('noise');
    // No one may be greeted while it lasts.
    expect((await page.evaluate(() => window.__lvdc?.player()))?.prompt).not.toBe('prompt.greet');
    await page.waitForFunction(() => window.__lvdc?.player()?.farEngine === false, null, {
      timeout: 40_000,
    });
    // Once a life: it does not come again.
    expect((await page.evaluate(() => window.__lvdc?.progress()))?.stats.farEngine).toBe(1);
    expect(errors).toEqual([]);
  });
});
