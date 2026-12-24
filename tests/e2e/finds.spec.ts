import { expect, test, type Page } from '@playwright/test';

/**
 * The finds of the mangrove that were listed in the carnet and stood nowhere
 * until T298: each is found by staying near it, as the player does. That
 * every find has a place is in `tests/content/coastMap.test.ts`; here, that
 * the game gives it.
 */

async function stayAt(page: Page, x: number, y: number): Promise<void> {
  await page.goto(`./?explore=mangrove&at=${x},${y}`);
  await page.waitForFunction(() => window.__lvdc?.player() !== null);
}

async function finds(page: Page, id: string): Promise<void> {
  await page.waitForFunction((one) => window.__lvdc?.progress()?.discoveries.includes(one), id);
}

const barnacles = (page: Page) =>
  page.evaluate(
    () =>
      window.__lvdc?.creatures()?.animals.find((one) => one.id === 'barnacles.1')?.state ?? null,
  );

test.describe('the finds of the mangrove', () => {
  test('mud balls are found by looking at the bank from the water (T295)', async ({ page }) => {
    await stayAt(page, 2460, 430);
    await finds(page, 'thing.crabPellets');
  });

  test('breathing roots are found by coming to them, and stop the shrimp (T297)', async ({
    page,
  }) => {
    await stayAt(page, 3900, 960);
    await page.keyboard.down('KeyD');
    await finds(page, 'thing.breathingRoots');
    await page.keyboard.up('KeyD');
  });

  test('barnacles are found on their root, and shut when the shrimp moves (T296)', async ({
    page,
  }) => {
    await stayAt(page, 1280, 2215);
    await finds(page, 'creature.barnacles');
    expect(await barnacles(page)).toBe('open');
    await page.keyboard.down('KeyD');
    await expect.poll(() => barnacles(page)).toBe('shut');
    await page.keyboard.up('KeyD');
    // Calm again, they open again.
    await expect.poll(() => barnacles(page), { timeout: 20_000 }).toBe('open');
  });
});
