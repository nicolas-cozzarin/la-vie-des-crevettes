import { expect, test, type Page } from '@playwright/test';

/** The page for teachers (D56, T280): built whole, in both languages, and reached from About. */

function watchErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
  });
  return errors;
}

for (const { file, lang, title, other } of [
  { file: 'enseignants.html', lang: 'fr', title: 'Pour les enseignants', other: 'For teachers' },
  { file: 'teachers.html', lang: 'en', title: 'For teachers', other: 'Pour les enseignants' },
]) {
  test(`${file} opens on a computer and a phone, and leads to the other language`, async ({
    page,
  }) => {
    const errors = watchErrors(page);
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 800 });
      await page.goto(`./${file}`);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveText(title);
      await expect(page.locator('article')).toHaveCount(12);
      // Its two fonts are found, and nothing is wider than the screen.
      const seen = await page.evaluate(async () => {
        await document.fonts.ready;
        return {
          fonts: [...document.fonts].map((face) => face.status),
          wide: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      expect(seen).toEqual({ fonts: ['loaded', 'loaded'], wide: 0 });
    }
    await page.locator('.lang a').click();
    await expect(page.locator('h1')).toHaveText(other);
    expect(errors).toEqual([]);
  });
}

test('its links open the game, and the farm life with nothing kept', async ({ page }) => {
  await page.goto('./teachers.html');
  await page.getByRole('link', { name: 'Open the farm life' }).click();
  await page.waitForFunction(() => window.__lvdc?.farm()?.part === 'tank');
  expect(await page.evaluate(() => window.__lvdc?.farm()?.explore)).toBe(true);
  await page.goBack();
  await page.getByRole('link', { name: 'Open the game' }).click();
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
});

test('About leads to it, in the game\u2019s language', async ({ page }) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  // Play, Settings, About.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('About'));
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('h1')).toHaveText('For teachers');
});
