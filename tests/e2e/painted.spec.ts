import { expect, test, type Page } from '@playwright/test';
import { PAINTED_BODY, paintedIn } from '../../src/data/painted';

/** The pictures painted ahead of time and kept as files (D54). */
async function watch(page: Page, address: string): Promise<string[]> {
  const files: string[] = [];
  page.on('request', (request) => {
    const name = /assets\/images\/(.+)\.webp/.exec(request.url())?.[1];
    if (name) files.push(name);
  });
  await page.goto(address);
  return files;
}

async function open(page: Page, address: string, area: string): Promise<string[]> {
  const files = await watch(page, address);
  await page.waitForFunction((wanted) => window.__lvdc?.player()?.area === wanted, area);
  return files;
}

test('a painted place loads its own pictures', async ({ page }) => {
  const files = await open(page, './?explore=mangrove&at=1196,1766', 'mangrove');
  expect(files.sort()).toEqual([...PAINTED_BODY, ...paintedIn('mangrove')].sort());
});

test('a place of the coast loads its own, and those it shares', async ({ page }) => {
  const files = await open(page, './?explore=boulders&at=11000,5430', 'boulders');
  expect(files.sort()).toEqual([...PAINTED_BODY, ...paintedIn('boulders')].sort());
});

test('the tank, which is not an area, loads its own too', async ({ page }) => {
  const files = await watch(page, './?explore=tank');
  await page.waitForFunction(() => window.__lvdc?.farm()?.part === 'tank');
  expect(files.sort()).toEqual([...PAINTED_BODY, ...paintedIn('tank')].sort());
});

test('the Drift, which is not an area either, loads its own', async ({ page }) => {
  const files = await watch(page, './?explore=drift');
  await page.waitForFunction(() => window.__lvdc?.drift() != null);
  expect(files.sort()).toEqual([...PAINTED_BODY, ...paintedIn('drift')].sort());
});

test('a place asked for as drawn by code loads none', async ({ page }) => {
  const files = await open(page, './?explore=pond&drawn', 'pond');
  expect(files).toEqual([]);
});

test('the place opens all the same when a painted picture does not come', async ({ page }) => {
  await page.route('**/assets/images/**', (route) => route.abort());
  await open(page, './?explore=mangrove&at=1196,1766', 'mangrove');
});
