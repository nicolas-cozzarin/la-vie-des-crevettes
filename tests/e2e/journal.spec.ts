import { expect, test, type Page } from '@playwright/test';
import { nextFrame } from './frame';

/** Step 9: the carnet, the small line, and the save (doc 12, doc 08). */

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

async function openMangrove(page: Page): Promise<void> {
  await page.goto('./?explore=mangrove');
  await waitForScene(page, 'Play');
  await page.waitForFunction(() => window.__lvdc?.player() !== null);
}

async function journal(page: Page) {
  const snapshot = await page.evaluate(() => window.__lvdc?.journal() ?? null);
  if (!snapshot) throw new Error('The journal is not open.');
  return snapshot;
}

/** A life kept in the mangrove, after the greeting, as the save holds it. */
const SAVE = {
  v: 1,
  generation: 1,
  area: 'mangrove',
  stage: 'juvenile',
  at: { x: 1560, y: 1860 },
  stepsDone: ['s0.motes', 's0.brown', 's1.fill', 's1.sense', 's1.bird', 's1.greet'],
  bonds: { nacre: 0.3 },
  discoveries: ['place.drift', 'place.mangrove', 'food.microalgae', 'thing.seedPod'],
  challenges: { 'c0.motes': 15 },
  achievements: ['landfall'],
  stats: { 'eaten.microalgae': 15, landfalls: 1, 'reached.drift': 1, 'reached.mangrove': 1 },
  playSeconds: 400,
  pinned: null,
  moodsNamed: [],
  promptsShown: {},
  cardsUnlocked: ['toLight'],
  narrated: [],
  placesSeen: ['drift', 'mangrove'],
  molts: 0,
  hunger: 0.3,
  favourite: null,
  journalSeen: [],
};

async function keepLife(page: Page): Promise<void> {
  await page.goto('./');
  await waitForScene(page, 'Title');
  await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), SAVE);
  await page.reload();
  await waitForScene(page, 'Title');
}

type Saved = Omit<typeof SAVE, 'stats'> & { stats: Record<string, number> };
const saved = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('lvdc.save.v1') ?? 'null') as Saved | null);

test.describe('the carnet', () => {
  test('opens with its key over the paused game, pins a challenge, and closes', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await openMangrove(page);
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    expect(await page.evaluate(() => window.__lvdc?.scenes())).not.toContain('Play');
    expect((await journal(page)).page).toBe('discoveries');

    // Right five times, past "Your body" and "What shrimp do": "Among humans", open since the mangrove (T252).
    for (let turn = 0; turn < 5; turn++) await page.keyboard.press('ArrowRight');
    const humans = await journal(page);
    expect(humans.page).toBe('humans');
    expect(humans.entries[0]).toBe('wildYoung');
    // Then the challenges, only those of the chapter reached.
    await page.keyboard.press('ArrowRight');
    const page4 = await journal(page);
    expect(page4.page).toBe('challenges');
    expect(page4.entries).toContain('c1.crab');
    expect(page4.entries.every((id) => id.startsWith('c1.'))).toBe(true);

    const at = page4.entries.indexOf('c1.crab');
    for (let step = 0; step < at; step++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    expect((await journal(page)).pinned).toBe('c1.crab');

    await page.keyboard.press('Escape');
    await page.waitForFunction(() => window.__lvdc?.journal() === null);
    await waitForScene(page, 'Play');
    expect(await page.evaluate(() => window.__lvdc?.progress()?.pinned)).toBe('c1.crab');
    expect(errors).toEqual([]);
  });

  test('opens from the pause menu and goes back to it', async ({ page }) => {
    await openMangrove(page);
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Pause');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Journal');
    await page.keyboard.press('ArrowRight');
    expect((await journal(page)).page).toBe('companions');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Pause');
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Play');
  });

  test('a discovery with a note shows it, with its source; one without does not (T165)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await keepLife(page);
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    const shown = async (id: string) => {
      const to = (await journal(page)).entries.indexOf(id);
      expect(to, id).toBeGreaterThanOrEqual(0);
      for (let guard = 0; guard < 60 && (await journal(page)).index !== to; guard++) {
        await page.keyboard.press('ArrowDown');
        await nextFrame(page);
      }
      return (await journal(page)).written;
    };
    const food = await shown('food.microalgae');
    expect(food).toEqual(['Microalgae']);
    const place = await shown('place.mangrove');
    expect(place).toEqual([
      'The mangrove',
      'Many young sea animals find shelter among mangrove roots.',
      'Source: NOAA, Florida Keys, Mangrove Forest',
    ]);
    // Not found yet: its note is not given away.
    expect((await shown('creature.turtle')).join()).not.toContain('seagrass');
    expect(errors).toEqual([]);
  });

  test('asks in pencil the questions of the cards not found yet (T129)', async ({ page }) => {
    const errors = watchErrors(page);
    await keepLife(page);
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    for (let turn = 0; turn < 4; turn++) await page.keyboard.press('ArrowRight');
    const feel = await journal(page);
    expect(feel.page).toBe('feel');
    // The card found first, then the questions of the rest, in their order.
    expect(feel.entries.slice(0, 3)).toEqual(['toLight', '?shapes', '?rideTide']);
    expect(feel.entries).not.toContain('?toLight');
    expect(feel.entries).not.toContain('?thinWater');
    expect(feel.fresh).toEqual(['toLight']);
    await page.keyboard.press('ArrowDown');
    expect((await journal(page)).index).toBe(1);
    // Up from the first entry goes round to the last question.
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    const last = await journal(page);
    expect(last.index).toBe(last.entries.length - 1);
    // "A wild life" and "Among humans" still wait for their first card.
    await page.keyboard.press('ArrowRight');
    expect((await journal(page)).page).toBe('challenges');
    expect(errors).toEqual([]);
  });

  test('inks what the shrimp did, on "What shrimp do" and "Your body" (T130, T131)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await openMangrove(page);
    // A walk: the motion walks before it swims.
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.mode === 'walk');
    await page.waitForFunction(() => (window.__lvdc?.progress()?.stats['did.walk'] ?? 0) > 0);
    await page.keyboard.up('ArrowLeft');
    const stats = (await page.evaluate(() => window.__lvdc?.progress()?.stats)) ?? {};
    expect(stats['didIn.mangrove.walk']).toBe(1);

    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('ArrowRight');
    const body = await journal(page);
    expect(body.page).toBe('body');
    expect(body.entries).toHaveLength(15);
    expect(body.inked).toContain('walkingLegs');
    expect(body.inked).not.toContain('heart');
    expect(body.fresh).toContain('walkingLegs');

    await page.keyboard.press('ArrowRight');
    const notes = await journal(page);
    expect(notes.page).toBe('do');
    expect(notes.entries).toContain('walk');
    expect(notes.inked).toContain('walk');
    expect(notes.inked).not.toContain('spawn');
    // Down to an entry not yet inked, and its page draws.
    const at = notes.entries.indexOf('spawn');
    for (let step = 0; step < at; step++) await page.keyboard.press('ArrowDown');
    expect((await journal(page)).index).toBe(at);

    // Closed and opened again, what was inked is no longer new.
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Play');
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    for (let turn = 0; turn < 3; turn++) await page.keyboard.press('ArrowRight');
    expect((await journal(page)).fresh).not.toContain('walk');
    expect(errors).toEqual([]);
  });

  test('a place found shows its small line', async ({ page }) => {
    await openMangrove(page);
    await page.waitForFunction(() => window.__lvdc?.progress()?.line === 'found.place.mangrove');
  });
});

test.describe('the save', () => {
  test('closing the tab mid-chapter and returning resumes at the last rest', async ({ page }) => {
    const errors = watchErrors(page);
    await keepLife(page);
    // Continue is the first entry when a life is kept.
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);

    // A rest under cover keeps the life where the shrimp is.
    await page.keyboard.down('ShiftLeft');
    await page.waitForFunction(() => window.__lvdc?.player()?.tucked === true);
    await page.waitForFunction(() => {
      const save = JSON.parse(localStorage.getItem('lvdc.save.v1') ?? 'null');
      return save !== null && save.playSeconds > 400;
    });
    await page.keyboard.up('ShiftLeft');
    const rest = await saved(page);
    expect(rest?.at).not.toBeNull();
    expect(rest?.stepsDone).toContain('s1.greet');

    // The tab is closed, and opened again.
    await page.reload();
    await waitForScene(page, 'Title');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    const back = await page.evaluate(() => window.__lvdc?.player());
    expect(back?.area).toBe('mangrove');
    expect(back?.explore).toBe(false);
    expect(
      Math.hypot((back?.x ?? 0) - (rest?.at?.x ?? 0), (back?.y ?? 0) - (rest?.at?.y ?? 0)),
    ).toBeLessThan(40);
    expect(back?.steps).toContain('s1.greet');
    expect(errors).toEqual([]);
  });

  test('leaving by the pause menu keeps what was found since the last rest (T160)', async ({
    page,
  }) => {
    await keepLife(page);
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    const before = await saved(page);
    // A tail flip is counted at once, and there was no rest since.
    await page.keyboard.press('Space');
    await page.waitForFunction(() => (window.__lvdc?.progress()?.stats.tailFlips ?? 0) > 0);
    const flips = await page.evaluate(() => window.__lvdc?.progress()?.stats.tailFlips);

    await page.keyboard.press('Escape');
    await waitForScene(page, 'Pause');
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Title');
    const after = await saved(page);
    expect(after?.stats.tailFlips).toBe(flips);
    expect(after?.area).toBe('mangrove');
    expect(after?.at).toEqual(before?.at);
  });

  test('New life begins in the Drift and keeps the carnet', async ({ page }) => {
    await keepLife(page);
    await page.keyboard.press('ArrowDown');
    // It ends the life under way, so it is asked for twice (T160).
    await page.keyboard.press('Enter');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__lvdc?.scenes())).toEqual(['Title']);
    expect((await saved(page))?.area).toBe('mangrove');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Drift');
    await page.waitForFunction(() => window.__lvdc?.progress() !== null);
    const progress = await page.evaluate(() => window.__lvdc?.progress());
    expect(progress?.discoveries).toContain('thing.seedPod');
    expect(progress?.achievements).toContain('landfall');
    const save = await saved(page);
    expect(save?.area).toBe('drift');
    expect(save?.stepsDone).toEqual([]);
  });
});
