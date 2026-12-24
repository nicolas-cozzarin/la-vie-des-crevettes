import { expect, test, type Page } from '@playwright/test';

/** The story's small aim at the top left, its prompt, and the way Sense shows to it (doc 12, "The aim"; D57). */

const player = (page: Page) => page.evaluate(() => window.__lvdc?.player() ?? null);

/** Continues a life kept in a place, with these steps of its story done. */
async function continueAt(
  page: Page,
  save: {
    area: string;
    at: { x: number; y: number };
    steps: string[];
    generation?: number;
    hunger?: number;
  },
): Promise<void> {
  const { area, at, steps, generation = 1, hunger = 0.4 } = save;
  await page.goto('./?debug');
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  await page.evaluate((kept) => localStorage.setItem('lvdc.save.v1', JSON.stringify(kept)), {
    v: 1,
    generation,
    area,
    stage: 'juvenile',
    at,
    stepsDone: ['s0.motes', 's0.brown', ...steps],
    bonds: {},
    discoveries: ['place.drift', 'place.mangrove'],
    challenges: {},
    achievements: [],
    stats: {},
    playSeconds: 600,
    pinned: null,
    moodsNamed: [],
    // Shown three times already: only an aim brings them again.
    promptsShown: {
      'prompt.graze': 3,
      'prompt.sense': 3,
      'prompt.hide': 3,
      'prompt.greet': 3,
    },
    cardsUnlocked: [],
    narrated: ['narr.c1.arrive'],
    placesSeen: ['drift', 'mangrove'],
    molts: 0,
    hunger,
    favourite: null,
    journalSeen: [],
  });
  await page.reload();
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction((where) => window.__lvdc?.player()?.area === where, area);
}

test('eating, the aim stays with its prompt; full, it is struck through and Sense is asked', async ({
  page,
}) => {
  // Hungry enough for one patch of film, not for three.
  await continueAt(page, { area: 'mangrove', at: { x: 1262, y: 1700 }, steps: [], hunger: 0.25 });
  expect((await player(page))?.aim).toBe('fill');
  await page.waitForFunction(() => (window.__lvdc?.hud()?.aim ?? null) !== null);
  await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.graze');
  await page.keyboard.down('KeyE');
  await page.waitForFunction(() => window.__lvdc?.player()?.aim === 'sense', null, {
    timeout: 30_000,
  });
  await page.keyboard.up('KeyE');
  expect((await player(page))?.aimsDone).toEqual(['fill']);
  await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.sense', null, {
    timeout: 20_000,
  });
});

test('Sense leads the way to the clearing, and there the aim is to hide from the bird', async ({
  page,
}) => {
  await continueAt(page, {
    area: 'mangrove',
    at: { x: 2450, y: 2000 },
    steps: ['s1.fill', 's1.sense'],
  });
  expect((await player(page))?.aim).toBe('deeper');
  await page.keyboard.down('KeyQ');
  await page.waitForFunction(() =>
    window.__lvdc?.scent()?.some(({ id, alpha }) => id === 'aim.deeper' && alpha > 0.3),
  );
  await page.keyboard.up('KeyQ');
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__lvdc?.player()?.aim === 'shadow', null, {
    timeout: 30_000,
  });
  await page.keyboard.up('ArrowRight');
  expect((await player(page))?.aimsDone).toEqual([]);
});

test('when the shell is too small, the aim and its prompt say to hide, and the molt follows', async ({
  page,
}) => {
  await continueAt(page, {
    area: 'mangrove',
    at: { x: 4120, y: 1720 },
    steps: ['s1.fill', 's1.sense', 's1.bird', 's1.greet'],
  });
  expect((await player(page))?.aim).toBe('look');
  await page.keyboard.press('F8');
  await page.waitForFunction(() => window.__lvdc?.player()?.aim === 'shell');
  await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.hide');
  await page.keyboard.down('ShiftLeft');
  await page.waitForFunction(() => window.__lvdc?.player()?.aim === 'soft', null, {
    timeout: 40_000,
  });
  await page.keyboard.up('ShiftLeft');
  expect((await player(page))?.aimsDone).toEqual(['shell']);
});

test('the free life has no aim', async ({ page }) => {
  await continueAt(page, {
    area: 'mangrove',
    at: { x: 1262, y: 1700 },
    steps: [],
    generation: 2,
  });
  await page.waitForFunction(() => (window.__lvdc?.player()?.narration ?? null) !== undefined);
  expect((await player(page))?.aim).toBeNull();
  expect(await page.evaluate(() => window.__lvdc?.hud()?.aim ?? null)).toBeNull();
});

test('to a player who does not get nearer, an arrow shows the way out', async ({ page }) => {
  await continueAt(page, {
    area: 'mangrove',
    at: { x: 2600, y: 1950 },
    steps: ['s1.fill', 's1.sense', 's1.bird', 's1.greet', 's1.molt'],
  });
  expect((await player(page))?.aim).toBe('salt');
  expect((await player(page))?.wayShown).toBeNull();
  // Nothing is pressed.
  await page.waitForFunction(() => window.__lvdc?.player()?.wayShown != null, null, {
    timeout: 50_000,
  });
  const lost = await player(page);
  expect(lost?.wayShown?.x).toBeLessThan(100);
});

test('the open sea, where nothing shows it, says where it ends', async ({ page }) => {
  await continueAt(page, {
    area: 'openSea',
    at: { x: 700, y: 2300 },
    steps: ['s1.sense', 's2.molt', 's3.fish2', 's4.net', 's4.shoal', 's5.molt', 's5.blue'],
  });
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'narr.c1.closed', null, {
    timeout: 45_000,
  });
  await page.keyboard.up('ArrowLeft');
});
