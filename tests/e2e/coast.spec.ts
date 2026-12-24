import { expect, test, type Page } from '@playwright/test';
import { reef } from '../../src/data/areas/reef';
import { tidePools } from '../../src/data/areas/tidePools';
import { TIDE } from '../../src/data/tuning';

/** The coast beyond the story (doc 17; D52): its ways, its tide, and what it adds to the carnet. */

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

/** A life kept in a place: the second of its line, or the first, still in its story. */
function lifeIn(area: string, x: number, y: number, generation = 2) {
  return {
    v: 1,
    generation,
    area,
    stage: 'subAdult',
    at: { x, y },
    stepsDone: [],
    bonds: { nacre: 0.6, brise: 0.3 },
    discoveries: ['place.drift', 'place.mangrove'],
    challenges: {},
    achievements: [],
    stats: { generation },
    playSeconds: 6000,
    pinned: null,
    moodsNamed: ['calm', 'hungry', 'content', 'curious', 'social', 'afraid'],
    promptsShown: {},
    cardsUnlocked: [],
    narrated: ['narr.c1.arrive', 'narr.c1.meet', 'narr.c1.tight'],
    placesSeen: [],
    molts: 1,
    hunger: 0.3,
    favourite: null,
    journalSeen: [],
  };
}

type Kept = ReturnType<typeof lifeIn>;

async function continueLife(page: Page, life: Kept): Promise<void> {
  await page.goto('./');
  await waitForScene(page, 'Title');
  await page.evaluate((save) => {
    localStorage.setItem('lvdc.save.v1', JSON.stringify(save));
  }, life);
  await page.reload();
  await waitForScene(page, 'Title');
  await page.keyboard.press('Enter');
  await inPlace(page, life.area);
}

const inPlace = (page: Page, area: string) =>
  page.waitForFunction((id) => window.__lvdc?.player()?.area === id, area, { timeout: 40_000 });

const player = (page: Page) => page.evaluate(() => window.__lvdc?.player());

const says = (page: Page, line: string) =>
  page.waitForFunction((key) => window.__lvdc?.player()?.narration === key, line, {
    timeout: 60_000,
  });

const kept = (page: Page): Promise<Kept> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('lvdc.save.v1') ?? '{}'));

test.describe('the coast beyond the story', () => {
  test('in the free life a creek leads from the mangrove to the tide pools, and back', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('mangrove', 3800, 3700));
    await page.keyboard.down('ArrowDown');
    await inPlace(page, 'tidePools');
    await page.keyboard.up('ArrowDown');
    const save = await kept(page);
    expect(save.area).toBe('tidePools');
    expect(save.discoveries).toContain('place.tidePools');
    expect(save.narrated).toContain('narr.coast.door');
    await says(page, 'narr.coast.pools');
    // One clock for the whole coast: the tide is the seconds this line has lived.
    expect(await page.evaluate(() => window.__lvdc?.tide()?.level)).toBeGreaterThanOrEqual(0);

    await page.keyboard.down('ArrowUp');
    await inPlace(page, 'mangrove');
    await page.keyboard.up('ArrowUp');
    // She comes in where she went out, and the ones with her come too.
    const back = await player(page);
    expect(back?.y).toBeGreaterThan(3300);
    expect(back?.x).toBeGreaterThan(3400);
    expect(back?.x).toBeLessThan(4200);
    expect(errors).toEqual([]);
  });

  test('the narrator says that the water leaves, and that a pool is alone', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    // Pool I, a little before the tide turns.
    const life = lifeIn('tidePools', 10900, 6700);
    life.playSeconds = 120 * 50 + TIDE.high - 2;
    await continueLife(page, life);
    await says(page, 'narr.coast.ebb');
    await says(page, 'narr.coast.alone');
    expect(await page.evaluate(() => window.__lvdc?.tide()?.phase)).toBe('low');
    expect(errors).toEqual([]);
  });

  test('the gutter leads on to the cove, whose waves pull and drain', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('tidePools', 420, 6400));
    await page.keyboard.down('ArrowLeft');
    await inPlace(page, 'cove');
    await page.keyboard.up('ArrowLeft');
    await says(page, 'narr.coast.cove');
    expect((await kept(page)).discoveries).toContain('place.cove');
    // The coast's one piece goes on over the cove's own water (T180).
    await page.waitForFunction(() => window.__lvdc?.audio()?.ambience === 'amb.cove');
    expect(await page.evaluate(() => window.__lvdc?.audio()?.music)).toBe('music.coast');
    // The surf goes round, and the sand crabs with it.
    await page.waitForFunction(() => (window.__lvdc?.coast()?.crabs.out ?? 0) > 0, null, {
      timeout: 40_000,
    });
    await page.waitForFunction(() => (window.__lvdc?.coast()?.crabs.sifting ?? 0) > 0, null, {
      timeout: 40_000,
    });
    // By day the hollow is empty.
    expect(await page.evaluate(() => window.__lvdc?.coast()?.turtle)).toBe(false);
    expect(errors).toEqual([]);
  });

  test('a wave carries whoever rests at the beach', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=cove&at=6000,520&debug');
    await inPlace(page, 'cove');
    const start = (await player(page))?.y ?? 0;
    await page.waitForFunction((y) => Math.abs((window.__lvdc?.player()?.y ?? y) - y) > 40, start, {
      timeout: 40_000,
    });
    // Each wave is heard as it comes in (T180).
    await page.waitForFunction(() => window.__lvdc?.audio()?.heard.includes('wave'), null, {
      timeout: 40_000,
    });
    // At dusk the turtle is in its hollow, and nobody can stand under it.
    await page.goto('./?explore=cove&at=7900,6250&time=dusk&debug');
    await inPlace(page, 'cove');
    await page.waitForFunction(
      () => {
        const at = window.__lvdc?.player();
        return at !== null && at !== undefined && Math.hypot(at.x - 7900, at.y - 6250) > 250;
      },
      null,
      { timeout: 40_000 },
    );
    expect(await page.evaluate(() => window.__lvdc?.coast()?.turtle)).toBe(true);
    expect(errors).toEqual([]);
  });

  test('the cove leads on to the reef, where a fish keeps its lawn', async ({ page }) => {
    test.setTimeout(150_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('cove', 420, 5000));
    await page.keyboard.down('ArrowLeft');
    await inPlace(page, 'reef');
    await page.keyboard.up('ArrowLeft');
    await says(page, 'narr.coast.reef');
    expect((await kept(page)).discoveries).toContain('place.reef');

    // On the lawn, the gardener fish bumps the shrimp away from its middle.
    await page.goto('./?explore=reef&at=14500,2100&debug');
    await inPlace(page, 'reef');
    await page.waitForFunction(
      () => {
        const at = window.__lvdc?.player();
        return at !== null && at !== undefined && Math.hypot(at.x - 14500, at.y - 2100) > 60;
      },
      null,
      { timeout: 40_000 },
    );
    expect(errors).toEqual([]);
  });

  test('a spiny lobster is heard to rasp at whoever comes close (T180)', async ({ page }) => {
    const errors = watchErrors(page);
    const { x, y, heading } = reef.coast?.lobsters?.[0] ?? { x: 0, y: 0, heading: 0 };
    const at = [x + 200 * Math.cos(heading), y + 200 * Math.sin(heading)].map(Math.round);
    await page.goto(`./?explore=reef&at=${at.join()}&debug`);
    await inPlace(page, 'reef');
    await page.waitForFunction(() => window.__lvdc?.audio()?.heard.includes('rasp'), null, {
      timeout: 40_000,
    });
    expect(errors).toEqual([]);
  });

  test("hiding near the octopus's den does not help", async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('reef', 5300, 6550));
    await page.keyboard.down('ShiftLeft');
    // It comes, touches, and draws back.
    await page.waitForFunction(() => window.__lvdc?.coast()?.arms.includes('draws'), null, {
      timeout: 60_000,
    });
    await page.keyboard.up('ShiftLeft');
    await says(page, 'narr.coast.arm');
    const found = await page.evaluate(() => window.__lvdc?.feelings()?.discovered ?? []);
    expect(found).toContain('creature.arm');
    expect((await player(page))?.area).toBe('reef');
    expect(errors).toEqual([]);
  });

  test('the reef leads on to the boulders, where it is dark under the rocks by day', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('reef', 420, 5000));
    await page.keyboard.down('ArrowLeft');
    await inPlace(page, 'boulders');
    await page.keyboard.up('ArrowLeft');
    await says(page, 'narr.coast.boulders');
    expect((await kept(page)).discoveries).toContain('place.boulders');

    // Through the first door, out of the day.
    await page.goto('./?explore=boulders&at=11000,5430&time=day&debug');
    await inPlace(page, 'boulders');
    expect(await page.evaluate(() => window.__lvdc?.day()?.night)).toBe(0);
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => (window.__lvdc?.coast()?.underRock ?? 0) > 0.95, null, {
      timeout: 60_000,
    });
    await page.keyboard.up('ArrowLeft');
    const inside = await page.evaluate(() => window.__lvdc?.day());
    expect(inside?.phase).toBe('day');
    expect(inside?.night).toBeGreaterThan(0.3);
    // Under the rock the water and the music are muffled (T180).
    await page.waitForFunction((hz) => (window.__lvdc?.audio()?.mix.muffle ?? hz) < hz, 1300, {
      timeout: 20_000,
    });
    expect(errors).toEqual([]);
  });

  test('a parrotfish sleeps among the boulders at night, and is not there by day', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    const asleep = () => page.evaluate(() => window.__lvdc?.coast()?.bubbles ?? []);
    await page.goto('./?explore=boulders&at=14200,7230&time=day&debug');
    await inPlace(page, 'boulders');
    expect(await asleep()).not.toContain(true);
    await page.goto('./?explore=boulders&at=14200,7230&time=night&debug');
    await inPlace(page, 'boulders');
    await page.waitForFunction(
      () => window.__lvdc?.feelings()?.discovered.includes('creature.parrotfish'),
      null,
      { timeout: 30_000 },
    );
    expect(await asleep()).not.toContain(false);
    expect(errors).toEqual([]);
  });

  test('the boulders lead on to the blue edge, and the deep to the open sea', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('boulders', 420, 6000));
    await page.keyboard.down('ArrowLeft');
    await inPlace(page, 'blueEdge');
    await page.keyboard.up('ArrowLeft');
    await says(page, 'narr.coast.edge');
    expect((await kept(page)).discoveries).toContain('place.blueEdge');

    // Over the deep, whoever stays hears the long call.
    await continueLife(page, lifeIn('blueEdge', 3000, 7000));
    await page.waitForFunction(
      () => window.__lvdc?.feelings()?.discovered.includes('thing.longSound'),
      null,
      { timeout: 60_000 },
    );

    await continueLife(page, lifeIn('blueEdge', 3000, 420));
    await page.keyboard.down('ArrowUp');
    await inPlace(page, 'openSea');
    await page.keyboard.up('ArrowUp');
    // And back the same way.
    await page.keyboard.down('ArrowDown');
    await inPlace(page, 'blueEdge');
    await page.keyboard.up('ArrowDown');
    expect(errors).toEqual([]);
  });

  test('the carnet has a map of the coast in the free life, painted where she has been', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    const life = lifeIn('cove', 6000, 6000);
    life.discoveries.push('place.tidePools', 'creature.snail');
    await continueLife(page, life);
    const files: string[] = [];
    page.on('response', (response) => {
      const name = /assets\/images\/(.+)\.webp/.exec(response.url())?.[1];
      if (name && response.ok()) files.push(name);
    });
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    // The mangrove's painted picture comes, though she is in the cove (T345).
    await expect.poll(() => files).toContain('mangrove.tangle.a');
    await page.keyboard.press('ArrowRight');
    // Each place reached has its small painting, once, and no other is asked for.
    const maps = () => files.filter((name) => name.startsWith('map.')).sort();
    await expect.poll(maps).toEqual(['map.cove', 'map.mangrove', 'map.tidePools']);
    const map = await page.evaluate(() => window.__lvdc?.journal());
    expect(map?.page).toBe('coast');
    expect(map?.entries).toHaveLength(10);
    // The cove itself counts as soon as she is in it.
    expect(map?.inked).toEqual(['mangrove', 'cove', 'tidePools']);
    // The way the entries go ends in the tide pools, one step back from the first.
    await page.keyboard.press('ArrowUp');
    expect((await page.evaluate(() => window.__lvdc?.journal()))?.index).toBe(9);
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Play');
    expect(errors).toEqual([]);
  });

  test('in the story the same wall of roots is shut', async ({ page }) => {
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('mangrove', 3800, 3560, 1));
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(5000);
    await page.keyboard.up('ArrowDown');
    const still = await player(page);
    expect(still?.area).toBe('mangrove');
    expect(still?.y).toBeLessThan(3900);
    expect(errors).toEqual([]);
  });

  test('the rock between two pools is crossed at high tide only', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    // Pool I, joined to nothing while the sea is out.
    await page.goto('./?explore=tidePools&at=10900,6700&tide=low&debug');
    await inPlace(page, 'tidePools');
    await page.keyboard.down('ArrowUp');
    await page.waitForTimeout(6000);
    const low = await player(page);
    expect(low?.y).toBeGreaterThan(6400);

    await page.goto('./?explore=tidePools&at=10900,6700&tide=high&debug');
    await inPlace(page, 'tidePools');
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction(() => (window.__lvdc?.player()?.y ?? 9999) < 6200, null, {
      timeout: 40_000,
    });
    await page.keyboard.up('ArrowUp');
    expect(errors).toEqual([]);
  });

  test('at high tide the blowhole is heard close by, and not from far off (T180)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    const { x, y } = tidePools.blowhole ?? { x: 0, y: 0 };
    const heard = () => page.evaluate(() => window.__lvdc?.audio()?.heard.includes('blowhole'));
    await page.goto(`./?explore=tidePools&at=${x},${y + 700}&tide=high&debug`);
    await inPlace(page, 'tidePools');
    await page.waitForFunction(() => window.__lvdc?.audio()?.heard.includes('blowhole'), null, {
      timeout: 40_000,
    });
    // As far as the place allows: the same bursts, unheard.
    await page.goto('./?explore=tidePools&at=10900,6700&tide=high&debug');
    await inPlace(page, 'tidePools');
    await page.waitForTimeout(12_000);
    expect(await heard()).toBe(false);
    expect(errors).toEqual([]);
  });

  test('what is on the rock goes down with the water', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    // Between pools E and J, over rock that stands well above the low tide.
    await page.goto('./?explore=tidePools&at=8620,1760&tide=falling&debug');
    await inPlace(page, 'tidePools');
    const start = await player(page);
    await page.waitForFunction(() => (window.__lvdc?.tide()?.level ?? 1) < 0.15, null, {
      timeout: 90_000,
    });
    const end = await player(page);
    expect(
      Math.hypot((end?.x ?? 0) - (start?.x ?? 0), (end?.y ?? 0) - (start?.y ?? 0)),
    ).toBeGreaterThan(100);
    expect(errors).toEqual([]);
  });
});
