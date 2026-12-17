import { expect, test, type Page } from '@playwright/test';

/** Release 1.1, the other life (doc 18, level 4): the way in and out (T152). */

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

async function waitForScene(page: Page, key: string, timeout = 30_000): Promise<void> {
  await page.waitForFunction((scene) => window.__lvdc?.scenes().includes(scene), key, {
    timeout,
  });
}

const part = (page: Page) => page.evaluate(() => window.__lvdc?.farm()?.part ?? null);

test.describe('the other life', () => {
  test('the tank, then the bag, then the pond, then white and the title', async ({ page }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=tank&debug');
    await waitForScene(page, 'Tank');
    await page.waitForFunction(() => window.__lvdc?.farm()?.part === 'tank');

    // Hundreds of others of one age, some close by, and clouds of microalgae (T153).
    const start = await page.evaluate(() => window.__lvdc?.farm());
    expect(start?.others).toBeGreaterThan(500);
    expect(start?.motes).toBeGreaterThan(100);
    expect(start?.drawdown).toBe(0);
    await page.waitForFunction(() => (window.__lvdc?.farm()?.near ?? 0) > 0, null, {
      timeout: 20_000,
    });

    // The postlarva swims where the keys push it.
    await page.keyboard.down('ArrowUp');
    await page.waitForFunction((y) => (window.__lvdc?.farm()?.y ?? y) < y - 60, start?.y ?? 0, {
      timeout: 20_000,
    });
    await page.keyboard.up('ArrowUp');

    // The journal opens over the tank and closes back to it.
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Journal'));
    expect(await part(page)).toBe('tank');

    // F7 ends the tank: dark, then the bag.
    await page.keyboard.press('F7');
    await waitForScene(page, 'Bag');
    await page.waitForFunction(() => window.__lvdc?.farm()?.part === 'bag');

    // In the bag: carried, cold, others pressed close (T154).
    const carried = await page.evaluate(() => window.__lvdc?.farm());
    expect(carried?.phase).toBe('carried');
    expect(carried?.slow).toBe(0.5);
    expect(carried?.others).toBeGreaterThan(5);

    // The wall is near: it stops the postlarva.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.__lvdc?.farm()?.wall === true, null, {
      timeout: 30_000,
    });
    await page.keyboard.up('ArrowRight');
    const bag = await page.evaluate(() => window.__lvdc?.farm());
    expect(bag?.length).toBe(45);

    // The pause menu is laid over the bag, and goes.
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Pause');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Pause'));

    // Set floating on the pond, it warms, its water greens, and the card of the tank and the pond comes, said.
    await page.waitForFunction(() => window.__lvdc?.farm()?.phase === 'floating', null, {
      timeout: 120_000,
    });
    await page.waitForFunction(() => window.__lvdc?.farm()?.narration === 'fact.tankToPond', null, {
      timeout: 30_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.farm()?.cards)).toContain('tankToPond');

    // F7 ends the bag: the pond, a place with no story.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });
    const pond = await page.evaluate(() => window.__lvdc?.player());
    expect(pond?.steps).toEqual([]);
    expect(pond?.narration).toBeNull();

    // F7 ends the pond while it has no day: white, a silence, then the title.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Hud'), null, {
      timeout: 30_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.scenes())).not.toContain('Title');
    await waitForScene(page, 'Title', 30_000);
    expect(await page.evaluate(() => localStorage.getItem('lvdc.save.v1'))).toBeNull();
    expect(errors).toEqual([]);
  });
});
