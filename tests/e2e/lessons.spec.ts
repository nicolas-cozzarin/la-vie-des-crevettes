import { expect, test, type Page } from '@playwright/test';

/** The buttons, taught one at a time as they are first of use (doc 03, "Lessons"; D58). */

const hud = (page: Page) => page.evaluate(() => window.__lvdc?.hud() ?? null);

async function lesson(page: Page, id: string, done = false): Promise<void> {
  await page.waitForFunction(
    ([want, over]) => {
      const now = window.__lvdc?.hud();
      return now?.lesson === want && now.lessonDone === over;
    },
    [id, done] as const,
    { timeout: 30_000 },
  );
}

/** Continues a life kept in the mangrove, beside its first food. */
async function continueLife(page: Page, promptsShown: Record<string, number>): Promise<void> {
  await page.goto('./');
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  await page.evaluate((kept) => localStorage.setItem('lvdc.save.v1', JSON.stringify(kept)), {
    v: 1,
    generation: 1,
    area: 'mangrove',
    stage: 'juvenile',
    at: { x: 1262, y: 1700 },
    stepsDone: ['s0.motes', 's0.brown'],
    bonds: {},
    discoveries: ['place.drift', 'place.mangrove'],
    challenges: {},
    achievements: [],
    stats: {},
    playSeconds: 60,
    pinned: null,
    moodsNamed: [],
    promptsShown,
    cardsUnlocked: [],
    narrated: ['narr.c1.arrive'],
    placesSeen: ['drift', 'mangrove'],
    molts: 0,
    hunger: 0.5,
    favourite: null,
    journalSeen: [],
  });
  await page.reload();
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__lvdc?.player()?.area === 'mangrove');
}

test('a new life is taught to steer first, and the lesson goes once it is done', async ({
  page,
}) => {
  await page.goto('./');
  await page.waitForFunction(() => window.__lvdc?.scenes().includes('Title'));
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__lvdc?.drift() != null);
  await lesson(page, 'steer');
  await page.keyboard.down('ArrowUp');
  await lesson(page, 'steer', true);
  await page.keyboard.up('ArrowUp');
  await page.waitForFunction(() => window.__lvdc?.hud()?.lesson !== 'steer');
});

test('in the mangrove, moving is taught, then eating beside food, and not again', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await continueLife(page, { 'lesson.move': 1 });
  await lesson(page, 'eat');
  await page.keyboard.down('KeyE');
  await lesson(page, 'eat', true);
  await page.keyboard.up('KeyE');
  await page.waitForFunction(() => window.__lvdc?.hud()?.lesson !== 'eat');

  await continueLife(page, {});
  await lesson(page, 'move');
});

test('what is already known is not taught', async ({ page }) => {
  await continueLife(
    page,
    Object.fromEntries(
      ['move', 'eat', 'sense', 'hide', 'burrow', 'greet', 'dart', 'journal', 'pause'].map((id) => [
        `lesson.${id}`,
        1,
      ]),
    ),
  );
  // Beside food, the short prompt says it, as it always did.
  await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.graze');
  await page.waitForTimeout(3000);
  expect((await hud(page))?.lesson).toBeNull();
});
