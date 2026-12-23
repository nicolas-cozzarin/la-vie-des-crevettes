import { expect, test, type Page } from '@playwright/test';
import { PAINTED_FILES } from '../../src/data/painted';

/** The painted trial (D54): asked for by the address, and otherwise nowhere. */
async function open(page: Page, more: string): Promise<string[]> {
  const files: string[] = [];
  page.on('request', (request) => {
    const name = /assets\/images\/(.+)\.webp/.exec(request.url())?.[1];
    if (name) files.push(name);
  });
  await page.goto(`./?explore=mangrove&at=1196,1766${more}`);
  await page.waitForFunction(() => window.__lvdc?.player()?.area === 'mangrove');
  return files;
}

test('the painted pictures load when the address asks for them', async ({ page }) => {
  const files = await open(page, '&painted');
  expect(files.sort()).toEqual([...PAINTED_FILES].sort());
});

test('players load none of them', async ({ page }) => {
  expect(await open(page, '')).toEqual([]);
});

test('the place opens all the same when a painted picture does not come', async ({ page }) => {
  await page.route('**/assets/images/**', (route) => route.abort());
  await open(page, '&painted');
});
