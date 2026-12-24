import { expect, test, type Page } from '@playwright/test';

/** Release 1.0: the free life (doc 02, "Free life"; T163). */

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

/** The second life of a line, kept in a place. Its forebear told the whole story. */
function lifeIn(area: string, x: number, y: number, more: Record<string, unknown> = {}) {
  return {
    v: 1,
    generation: 2,
    area,
    stage: 'subAdult',
    at: { x, y },
    stepsDone: [],
    bonds: { nacre: 0.6, brise: 0.3 },
    discoveries: ['place.drift', 'place.mangrove', 'place.lagoon', 'place.channel'],
    challenges: {},
    achievements: ['secondTide'],
    stats: { generation: 2 },
    playSeconds: 6000,
    pinned: null,
    moodsNamed: ['calm', 'hungry', 'content', 'curious', 'social', 'afraid'],
    promptsShown: {},
    cardsUnlocked: [],
    narrated: ['narr.c1.arrive', 'narr.c1.meet', 'narr.c1.tight', 'narr.c5.grown'],
    placesSeen: [],
    molts: 2,
    hunger: 0.3,
    favourite: null,
    journalSeen: [],
    ...more,
  };
}

type Kept = ReturnType<typeof lifeIn>;

/** Keeps a life and goes to the title. */
async function keep(page: Page, life: Kept): Promise<void> {
  await page.goto('./');
  await waitForScene(page, 'Title');
  await page.evaluate((save) => {
    localStorage.setItem('lvdc.save.v1', JSON.stringify(save));
  }, life);
  await page.reload();
  await waitForScene(page, 'Title');
}

async function continueLife(page: Page, life: Kept): Promise<void> {
  await keep(page, life);
  await page.keyboard.press('Enter');
  await inPlace(page, life.area);
}

const inPlace = (page: Page, area: string) =>
  page.waitForFunction((id) => window.__lvdc?.player()?.area === id, area, { timeout: 40_000 });

const player = (page: Page) => page.evaluate(() => window.__lvdc?.player());

const kept = (page: Page): Promise<Kept> =>
  page.evaluate(() => JSON.parse(localStorage.getItem('lvdc.save.v1') ?? '{}'));

test.describe('the free life', () => {
  test('from the open sea she can go back to the mangrove, and out again', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    const legs = [
      { from: 'openSea', x: 13760, y: 2300, to: 'shadow', key: 'ArrowRight' },
      { from: 'shadow', x: 6760, y: 1600, to: 'channel', key: 'ArrowRight' },
      { from: 'channel', x: 11760, y: 1300, to: 'lagoon', key: 'ArrowRight' },
      { from: 'lagoon', x: 7760, y: 2650, to: 'mangrove', key: 'ArrowRight' },
      { from: 'mangrove', x: 260, y: 2000, to: 'lagoon', key: 'ArrowLeft' },
    ];
    for (const leg of legs) {
      await continueLife(page, lifeIn(leg.from, leg.x, leg.y));
      expect((await player(page))?.free, leg.from).toBe(true);
      await page.keyboard.down(leg.key);
      await inPlace(page, leg.to);
      await page.keyboard.up(leg.key);
      const save = await kept(page);
      expect(save.area).toBe(leg.to);
      expect(save.generation).toBe(2);
      // Hungry as before, not as each chapter begins.
      expect(save.hunger).toBeLessThan(0.45);
      if (leg.key === 'ArrowRight' && leg.to !== 'mangrove') {
        // Back from beyond, she comes in on the sea's side.
        expect((await player(page))?.x, leg.to).toBeLessThan(900);
        expect(save.at?.x, leg.to).toBeLessThan(900);
      }
      if (leg.from === 'channel') {
        expect(await page.evaluate(() => window.__lvdc?.day()?.phase)).toBe('dawn');
      }
    }
    expect(errors).toEqual([]);
  });

  test('twelve full meals bring a molt; the third leaves her full grown', async ({ page }) => {
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    // On the golden film at the creek mouth, eleven meals after the last molt.
    await continueLife(
      page,
      lifeIn('mangrove', 380, 2360, { stats: { generation: 2, mealsSinceMolt: 11 } }),
    );
    const before = await player(page);
    expect(before?.molt).toBe('none');
    expect(before?.size).toBeCloseTo(1.12 ** 2, 2);
    await page.keyboard.down('KeyE');
    await page.waitForFunction(() => window.__lvdc?.player()?.molt === 'signal', null, {
      timeout: 60_000,
    });
    await page.keyboard.up('KeyE');
    // Told again, though the one before her heard it.
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'narr.c1.tight');

    // The same molt, waiting where there is cover.
    await continueLife(
      page,
      lifeIn('mangrove', 1560, 1860, { stats: { generation: 2, mealsSinceMolt: 12 } }),
    );
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.molts === 3, null, {
      timeout: 200_000,
    });
    await page.keyboard.up('ShiftLeft');
    const after = await player(page);
    expect(after?.size).toBeCloseTo(1.12 ** 3, 2);
    expect(after?.molt).toBe('none');
    expect(after?.bedFills).toBe(true);
    expect((await page.evaluate(() => window.__lvdc?.progress()))?.stats.mealsSinceMolt).toBe(0);
    expect(errors).toEqual([]);
  });

  test('in the gathering, she spawns once full grown, and the bonds go on', async ({ page }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await continueLife(page, lifeIn('openSea', 3200, 3050));
    // Not grown yet: told so, and nothing more comes of keeping still (T167).
    await page.waitForFunction(
      () => window.__lvdc?.player()?.narration === 'narr.c5.notYet',
      null,
      {
        timeout: 60_000,
      },
    );
    await page.waitForTimeout(8000);
    expect((await page.evaluate(() => window.__lvdc?.progress()))?.stats.spawned).toBeUndefined();

    await continueLife(page, lifeIn('openSea', 3200, 3050, { molts: 3 }));
    await waitForScene(page, 'Drift');
    await page.waitForFunction(() => window.__lvdc?.drift() != null, null, { timeout: 30_000 });
    const save = await kept(page);
    expect(save.generation).toBe(3);
    expect(save.molts).toBe(0);
    expect(save.stepsDone).toEqual([]);
    expect(save.bonds.nacre).toBeGreaterThanOrEqual(0.6);
    expect(save.narrated).toContain('narr.c1.arrive');
    expect(errors).toEqual([]);
  });

  test('"New life" tells the story again from its beginning', async ({ page }) => {
    const errors = watchErrors(page);
    await keep(page, lifeIn('lagoon', 7400, 2650, { stats: { generation: 4 }, generation: 4 }));
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Drift');
    await page.waitForFunction(() => window.__lvdc?.drift() != null, null, { timeout: 30_000 });
    const save = await kept(page);
    expect(save.generation).toBe(1);
    expect(save.stats.generation).toBe(4);
    expect(save.bonds).toEqual({});
    expect(save.discoveries).toContain('place.lagoon');
    expect(errors).toEqual([]);
  });
});
