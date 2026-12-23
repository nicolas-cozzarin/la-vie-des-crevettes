import { expect, test, type Page } from '@playwright/test';

/** The other life (doc 18, level 4): the farm, with one aim in each place (D50). */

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

const pond = (page: Page) => page.evaluate(() => window.__lvdc?.player()?.farm ?? null);

/** The pond is asking this now. */
async function waitForAim(page: Page, aim: string, timeout = 60_000): Promise<void> {
  await page.waitForFunction((want) => window.__lvdc?.player()?.farm?.aim === want, aim, {
    timeout,
  });
}

async function waitForCard(page: Page, card: string, timeout = 60_000): Promise<void> {
  await page.waitForFunction(
    (want) => window.__lvdc?.player()?.farm?.cards.includes(want) === true,
    card,
    { timeout },
  );
}

const when = (page: Page) =>
  page.evaluate(
    () => `${window.__lvdc?.player()?.farm?.day ?? 0}:${window.__lvdc?.day?.()?.phase ?? null}`,
  );

/** F7 in the pond: the next part of the day, at once. */
async function toPhase(page: Page, want: string): Promise<void> {
  await page.keyboard.press('F7');
  await expect.poll(() => when(page), { timeout: 10_000 }).toBe(want);
}

test.describe('the other life', () => {
  test('the tank, then the bag, then the pond, each asking one thing (T152, T191)', async ({
    page,
  }) => {
    test.setTimeout(240_000);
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

    // The tank asks its first thing, and waits: nothing drains.
    await page.waitForFunction(() => window.__lvdc?.farm()?.aim === 'eat', null, {
      timeout: 40_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.farm()?.drawdown)).toBe(0);

    // The journal opens over the tank at "Two lives", its farm side all questions, and closes back.
    await page.keyboard.press('KeyJ');
    await waitForScene(page, 'Journal');
    await page.waitForFunction(() => window.__lvdc?.journal?.()?.page === 'lives');
    const lives = await page.evaluate(() => window.__lvdc?.journal?.());
    expect(lives?.entries).toHaveLength(8);
    expect(lives?.inked).toEqual([]);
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
    expect(carried?.length).toBe(36);

    // The wall is near: it stops the postlarva.
    await page.keyboard.down('ArrowRight');
    await page.waitForFunction(() => window.__lvdc?.farm()?.wall === true, null, {
      timeout: 30_000,
    });
    await page.keyboard.up('ArrowRight');

    // The pause menu is laid over the bag, and goes.
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Pause');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Pause'));

    // Set floating on the pond, it warms: the aim is done, and the card of the tank and the pond comes, said.
    await page.waitForFunction(() => window.__lvdc?.farm()?.phase === 'floating', null, {
      timeout: 120_000,
    });
    await page.waitForFunction(() => window.__lvdc?.farm()?.narration === 'fact.tankToPond', null, {
      timeout: 60_000,
    });
    const warm = await page.evaluate(() => window.__lvdc?.farm());
    expect(warm?.cards).toContain('tankToPond');
    expect(warm?.aimsDone).toContain('warm');

    // F7 ends the bag: the pond, a place with no story.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });
    expect((await page.evaluate(() => window.__lvdc?.player()))?.steps).toEqual([]);
    // The bag's card goes on with the life into the pond.
    expect((await pond(page))?.cards).toContain('tankToPond');
    expect(errors).toEqual([]);
  });

  test('the pond in three nights, each asking one thing, then the gate, white and the carnet (T192, T194)', async ({
    page,
  }) => {
    // The day waits for the narrator, and CI plays at about half speed.
    test.setTimeout(300_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=pond&debug');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });
    expect(await when(page)).toBe('1:day');

    // The first day: hide. Nothing to dig, and why. Then the first night: meet another.
    await waitForAim(page, 'hide');
    await page.keyboard.down('Shift');
    await waitForCard(page, 'noSand');
    await page.keyboard.up('Shift');
    expect((await pond(page))?.aimsDone).toEqual(['hide']);
    await toPhase(page, '1:dusk');
    await toPhase(page, '1:night');
    await waitForAim(page, 'greet');
    await page.waitForFunction(() => window.__lvdc?.player()?.prompt === 'prompt.greet', null, {
      timeout: 20_000,
    });
    await page.keyboard.press('KeyF', { delay: 300 });
    await waitForCard(page, 'shortAntennae');

    // The second day: no room to rest, the shrimp only lying still.
    await toPhase(page, '1:dawn');
    await toPhase(page, '2:day');
    await waitForAim(page, 'rest');
    await waitForCard(page, 'howDense');

    // The second night: thin water, and a wheel that churns some.
    await toPhase(page, '2:dusk');
    await toPhase(page, '2:night');
    await waitForAim(page, 'breathe');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.thin === true, null, {
      timeout: 30_000,
    });
    expect((await pond(page))?.air).not.toBeNull();
    await toPhase(page, '2:dawn');
    await toPhase(page, '3:day');

    // The third day: the shell is too small, and comes off among the others.
    await waitForAim(page, 'molt');
    await waitForCard(page, 'softAmong');
    await toPhase(page, '3:dusk');

    // The last night (T157): dark, then later that night, a little way from the gate.
    await toPhase(page, '3:night');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'going', null, {
      timeout: 20_000,
    });
    expect((await pond(page))?.aim).toBe('gate');
    const away = (await pond(page))?.gate?.away ?? 0;
    expect(away).toBeGreaterThan(2);
    expect(away).toBeLessThan(8);
    expect((await pond(page))?.gate?.open).toBe(false);
    // F7: at the gate or not, the tide brings a wild shoal past its far end, and one comes to the screen.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.gate?.atScreen === true, null, {
      timeout: 60_000,
    });
    // The gate opens: the draining, its card said, fear held high.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'draining', null, {
      timeout: 10_000,
    });
    // The wild ones are gone from the passage as soon as the next frame is played.
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.gate?.wild === 0, null, {
      timeout: 5_000,
    });
    const draining = await pond(page);
    expect(draining?.gate?.open).toBe(true);
    expect(draining?.cards).toContain('lastMinutes');
    await page.waitForFunction(() => (window.__lvdc?.feelings()?.values.fear ?? 0) >= 0.5, null, {
      timeout: 30_000,
    });

    // Then white, a silence, and the carnet at "Two lives": what was tried is filled, the rest asked.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Hud'), null, {
      timeout: 30_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.scenes())).not.toContain('Journal');
    await waitForScene(page, 'Journal');
    const carnet = await page.evaluate(() => window.__lvdc?.journal?.());
    expect(carnet?.page).toBe('lives');
    expect(carnet?.index).toBe(7);
    expect(carnet?.inked).toEqual(['hide', 'dig', 'room', 'meet', 'shell', 'end']);

    // It closes on the title. An explored life is never kept.
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Title');
    expect(await page.evaluate(() => localStorage.getItem('lvdc.save.v1'))).toBeNull();
    expect(errors).toEqual([]);
  });

  test('the pond: strangers all round, crowded, and Hide scraping the liner (T155)', async ({
    page,
  }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=pond&debug&at=6000,4200');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });

    // Dozens made round the view, twice as close as they were (T193), the nearest drawn part by
    // part, the rest from pictures of the same body, some of them swimming over the others.
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.crowded === true, null, {
      timeout: 20_000,
    });
    const first = await pond(page);
    expect(first?.others).toBeGreaterThan(80);
    expect(first?.close).toBeGreaterThan(14);
    expect(first?.rigs).toBeGreaterThan(6);
    expect(first?.pictures).toBeGreaterThan(40);
    expect(first?.above).toBeGreaterThan(2);
    expect(await page.evaluate(() => window.__lvdc?.feelings()?.conditions)).toContain('crowded');
    expect(first?.cards).toEqual([]);

    // Far off across the pond, it is no emptier.
    await page.goto('./?explore=pond&debug&at=9000,9000');
    await page.waitForFunction(() => (window.__lvdc?.player()?.farm?.others ?? 0) > 80, null, {
      timeout: 30_000,
    });

    // Hide: nothing to go under, nothing to dig. The legs scrape twice and stop,
    // and the card comes, its fact said.
    await page.keyboard.down('Shift');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.scraping === true, null, {
      timeout: 10_000,
    });
    await page.waitForFunction(
      () => window.__lvdc?.player()?.farm?.cards.includes('noSand') === true,
      null,
      { timeout: 15_000 },
    );
    expect((await pond(page))?.scraping).toBe(false);
    expect(await page.evaluate(() => window.__lvdc?.player()?.activity)).toBe('free');
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'fact.noSand', null, {
      timeout: 15_000,
    });
    await page.keyboard.up('Shift');
    // Nothing is counted in the other life: no challenge, no achievement, no small line.
    const progress = await page.evaluate(() => window.__lvdc?.progress());
    expect(progress?.achievements).toEqual([]);
    expect(progress?.line).toBeNull();
    expect(errors).toEqual([]);
  });

  test('offered on the title once a life has spawned, heard, and keeping only its cards and places (T158)', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    const SAVE = {
      v: 1,
      generation: 2,
      area: 'lagoon',
      stage: 'juvenile',
      at: { x: 2400, y: 2600 },
      stepsDone: ['s0.motes'],
      bonds: {},
      discoveries: ['place.drift', 'place.lagoon'],
      challenges: {},
      achievements: ['landfall'],
      stats: { generation: 2 },
      playSeconds: 900,
      pinned: null,
      moodsNamed: [],
      promptsShown: {},
      cardsUnlocked: ['toLight'],
      narrated: [],
      placesSeen: ['drift', 'mangrove', 'lagoon'],
      molts: 1,
      hunger: 0.3,
      favourite: null,
      journalSeen: [],
    };
    type Saved = typeof SAVE;
    const kept = () =>
      page.evaluate(() => JSON.parse(localStorage.getItem('lvdc.save.v1') ?? 'null') as Saved);
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), SAVE);
    await page.reload();
    await waitForScene(page, 'Title');

    // Continue, New life, Another life.
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Tank');
    // The tank is kept among the places at once, and its bed is heard: made by code, no music.
    await page.waitForFunction(() =>
      JSON.parse(localStorage.getItem('lvdc.save.v1') ?? '{}').discoveries?.includes('place.tank'),
    );
    await page.waitForFunction(() => window.__lvdc?.audio()?.ambience === 'amb.tank', null, {
      timeout: 10_000,
    });
    expect((await page.evaluate(() => window.__lvdc?.audio()))?.music).toBeNull();

    await page.keyboard.press('F7');
    await waitForScene(page, 'Bag');
    await page.waitForFunction(() => window.__lvdc?.audio()?.ambience === 'amb.bag', null, {
      timeout: 10_000,
    });
    await page.waitForFunction(() => window.__lvdc?.farm()?.cards.includes('tankToPond'), null, {
      timeout: 120_000,
    });
    // The bag's card is kept as it comes.
    await page.waitForFunction(() =>
      JSON.parse(localStorage.getItem('lvdc.save.v1') ?? '{}').cardsUnlocked?.includes(
        'tankToPond',
      ),
    );

    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });
    await page.waitForFunction(() => window.__lvdc?.audio()?.ambience === 'amb.pond', null, {
      timeout: 10_000,
    });

    // Only its cards and its places went into the save: the life kept is the same.
    const after = await kept();
    expect(after.cardsUnlocked).toEqual(['toLight', 'tankToPond']);
    expect(after.discoveries).toEqual([
      'place.drift',
      'place.lagoon',
      'place.tank',
      'place.bag',
      'place.pond',
    ]);
    expect({ ...after, cardsUnlocked: [], discoveries: [] }).toEqual({
      ...SAVE,
      cardsUnlocked: [],
      discoveries: [],
    });
    expect(errors).toEqual([]);
  });

  test('another pond: one night as it was, one thing chosen, and the pond opens again with it (T210 to T212)', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const errors = watchErrors(page);
    const SAVE = {
      v: 1,
      generation: 2,
      area: 'lagoon',
      stage: 'juvenile',
      at: { x: 2400, y: 2600 },
      stepsDone: ['s0.motes'],
      bonds: {},
      discoveries: ['place.drift', 'place.lagoon', 'place.pond'],
      challenges: {},
      achievements: ['landfall'],
      stats: { generation: 2 },
      playSeconds: 900,
      pinned: null,
      moodsNamed: [],
      promptsShown: {},
      cardsUnlocked: ['noSand', 'howYoung'],
      narrated: [],
      placesSeen: ['drift', 'mangrove', 'lagoon'],
      molts: 1,
      hunger: 0.3,
      favourite: null,
      journalSeen: [],
    };
    await page.goto('./?debug');
    await waitForScene(page, 'Title');
    await page.evaluate((save) => localStorage.setItem('lvdc.save.v1', JSON.stringify(save)), SAVE);
    await page.reload();
    await waitForScene(page, 'Title');

    // Continue, New life, Another life, Another pond: it opens at dusk, as the pond was.
    for (let down = 0; down < 3; down++) await page.keyboard.press('ArrowDown');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__lvdc?.player()?.area === 'pond', null, {
      timeout: 30_000,
    });
    expect(await when(page)).toBe('1:dusk');
    expect((await pond(page))?.changes).toEqual([]);
    await toPhase(page, '1:night');
    await toPhase(page, '1:dawn');

    // The night over, the page: four things, none made. The first is chosen, then the next.
    await page.keyboard.press('F7');
    await waitForScene(page, 'PondPage');
    const first = await page.evaluate(() => window.__lvdc?.pondPage());
    expect(first).toEqual({
      over: false,
      made: [],
      left: ['fewer', 'sand', 'sheets', 'air'],
      chosen: 'fewer',
    });
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(() => window.__lvdc?.pondPage()?.chosen === 'sand');
    await page.keyboard.press('Enter');

    // The same pond by day, with sand: others lie in it, and so can the shrimp.
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.changes?.[0] === 'sand', null, {
      timeout: 30_000,
    });
    expect(await when(page)).toBe('1:day');
    await page.waitForFunction(() => (window.__lvdc?.player()?.farm?.dug ?? 0) > 20, null, {
      timeout: 20_000,
    });
    await waitForAim(page, 'dig');
    await page.keyboard.down('Shift');
    await waitForCard(page, 'earthFloor');
    await page.keyboard.up('Shift');
    expect((await pond(page))?.aimsDone).toEqual(['dig']);

    // The page again, with one made: left goes round to the last. Then out, by the title.
    await toPhase(page, '1:dusk');
    await toPhase(page, '1:night');
    await toPhase(page, '1:dawn');
    await page.keyboard.press('F7');
    await waitForScene(page, 'PondPage');
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(() => window.__lvdc?.pondPage())).toEqual({
      over: false,
      made: ['sand'],
      left: ['fewer', 'sheets', 'air'],
      chosen: 'air',
    });
    await page.keyboard.press('Escape');
    await waitForScene(page, 'Title');

    // Only the card is kept: the life saved is the same.
    const after = await page.evaluate(
      () => JSON.parse(localStorage.getItem('lvdc.save.v1') ?? 'null') as object,
    );
    expect(after).toEqual({ ...SAVE, cardsUnlocked: ['noSand', 'howYoung', 'earthFloor'] });
    expect(errors).toEqual([]);
  });

  test('another pond with all four made: one calm day, then the same gate, and what changed (T210)', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    const errors = watchErrors(page);
    await page.goto('./?explore=pond&changes=fewer,air,sheets,sand&debug');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.changes?.length === 4, null, {
      timeout: 30_000,
    });
    // Room all round, and never crowded.
    expect((await pond(page))?.others).toBeLessThan(40);
    await waitForAim(page, 'dig');
    await toPhase(page, '1:dusk');
    await toPhase(page, '1:night');
    expect((await pond(page))?.crowded).toBe(false);
    await toPhase(page, '1:dawn');
    await toPhase(page, '2:day');
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'narr.p.last', null, {
      timeout: 30_000,
    });
    // The water never thinned.
    expect((await pond(page))?.thin).toBe(false);
    await toPhase(page, '2:dusk');

    // The gate is the same.
    await toPhase(page, '2:night');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'going', null, {
      timeout: 20_000,
    });
    await waitForAim(page, 'gate');
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.gate?.atScreen === true, null, {
      timeout: 60_000,
    });
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'draining', null, {
      timeout: 10_000,
    });
    await page.keyboard.press('F7');

    // White, a silence, and the page of what changed. It leads only to the title.
    await waitForScene(page, 'PondPage');
    expect(await page.evaluate(() => window.__lvdc?.pondPage())).toEqual({
      over: true,
      made: ['fewer', 'air', 'sheets', 'sand'],
      left: [],
      chosen: null,
    });
    await page.keyboard.press('Enter');
    await waitForScene(page, 'Title');
    // An explored life is never kept.
    expect(await page.evaluate(() => localStorage.getItem('lvdc.save.v1'))).toBeNull();
    expect(errors).toEqual([]);
  });
});
