import { expect, test, type Page } from '@playwright/test';
import { paintedIn } from '../../src/data/painted';

/** The pictures painted ahead of time and kept as files (D54). */
async function open(page: Page, address: string, area: string): Promise<string[]> {
  const files: string[] = [];
  page.on('request', (request) => {
    const name = /assets\/images\/(.+)\.webp/.exec(request.url())?.[1];
    if (name) files.push(name);
  });
  await page.goto(address);
  await page.waitForFunction((wanted) => window.__lvdc?.player()?.area === wanted, area);
  return files;
}

test('a painted place loads its own pictures', async ({ page }) => {
  const files = await open(page, './?explore=mangrove&at=1196,1766', 'mangrove');
  expect(files.sort()).toEqual([...paintedIn('mangrove')].sort());
});

test('a place that is not painted yet loads none', async ({ page }) => {
  expect(await open(page, './?explore=lagoon', 'lagoon')).toEqual(paintedIn('lagoon'));
});

test('the place opens all the same when a painted picture does not come', async ({ page }) => {
  await page.route('**/assets/images/**', (route) => route.abort());
  await open(page, './?explore=mangrove&at=1196,1766', 'mangrove');
});
