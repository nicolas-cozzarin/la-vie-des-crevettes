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
    // The whole life, its four nights and the last one at the gate; CI plays at about half speed.
    test.setTimeout(300_000);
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
    // The bag's card goes on with the life into the pond.
    expect(pond?.farm?.cards).toContain('tankToPond');

    // Four days and nights (T156). F7 moves the pond's day on a phase at a time.
    const when = () =>
      page.evaluate(() => {
        const phase = window.__lvdc?.day?.()?.phase ?? null;
        return `${window.__lvdc?.player()?.farm?.day ?? 0}:${phase}`;
      });
    const next = async () => {
      const before = await when();
      await page.keyboard.press('F7');
      await page.waitForFunction(
        (was) =>
          `${window.__lvdc?.player()?.farm?.day ?? 0}:${window.__lvdc?.day?.()?.phase ?? null}` !==
          was,
        before,
        { timeout: 10_000 },
      );
      return when();
    };
    expect(await when()).toBe('1:day');
    // The first dusk: how many to a square metre, said.
    expect(await next()).toBe('1:dusk');
    expect((await page.evaluate(() => window.__lvdc?.player()?.farm?.cards)) ?? []).toContain(
      'howDense',
    );
    await page.waitForFunction(() => window.__lvdc?.player()?.narration === 'fact.howDense', null, {
      timeout: 15_000,
    });
    for (const want of ['1:night', '1:dawn', '2:day', '2:dusk', '2:night']) {
      expect(await next()).toBe(want);
    }
    // The second dawn, after the water thinned all over the pond: why.
    expect(await next()).toBe('2:dawn');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.thin === true, null, {
      timeout: 10_000,
    });
    expect((await page.evaluate(() => window.__lvdc?.player()?.farm))?.cards).toContain(
      'nightWater',
    );
    await page.waitForFunction(
      () => window.__lvdc?.feelings()?.conditions.includes('breathless') === true,
      null,
      { timeout: 10_000 },
    );
    expect(await next()).toBe('3:day');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.thin === false, null, {
      timeout: 10_000,
    });
    // As the third night falls, the shell is too small.
    expect(await next()).toBe('3:dusk');
    expect(await page.evaluate(() => window.__lvdc?.player()?.molt)).not.toBe('none');
    for (const want of ['3:night', '3:dawn', '4:day', '4:dusk']) {
      expect(await next()).toBe(want);
    }

    // The last night (T157): dark, then later that night, near the gate.
    expect(await next()).toBe('4:night');
    const farm = () => page.evaluate(() => window.__lvdc?.player()?.farm ?? null);
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'night', null, {
      timeout: 20_000,
    });
    expect((await farm())?.gate?.away).toBeLessThan(3);
    expect((await farm())?.gate?.open).toBe(false);
    // The tide brings a wild shoal past the far end, and one comes to the screen.
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.gate?.atScreen === true, null, {
      timeout: 60_000,
    });
    // The gate opens: the draining, its card said, fear held high.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.last === 'draining', null, {
      timeout: 10_000,
    });
    const draining = await farm();
    expect(draining?.gate?.open).toBe(true);
    expect(draining?.gate?.wild).toBe(0);
    expect(draining?.cards).toContain('lastMinutes');
    await page.waitForFunction(
      () => window.__lvdc?.player()?.narration === 'fact.lastMinutes',
      null,
      { timeout: 15_000 },
    );
    await page.waitForFunction(() => (window.__lvdc?.feelings()?.values.fear ?? 0) >= 0.5, null, {
      timeout: 30_000,
    });

    // Then white, a silence, and the title.
    await page.keyboard.press('F7');
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Hud'), null, {
      timeout: 30_000,
    });
    expect(await page.evaluate(() => window.__lvdc?.scenes())).not.toContain('Title');
    await waitForScene(page, 'Title', 30_000);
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
    const farm = () => page.evaluate(() => window.__lvdc?.player()?.farm ?? null);

    // Strangers about every 1.2 BL: dozens made round the view, the nearest drawn whole.
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.crowded === true, null, {
      timeout: 20_000,
    });
    const first = await farm();
    expect(first?.others).toBeGreaterThan(30);
    expect(first?.close).toBeGreaterThan(8);
    expect(first?.rigs).toBeGreaterThan(3);
    expect(first?.shapes).toBeGreaterThan(5);
    expect(await page.evaluate(() => window.__lvdc?.feelings()?.conditions)).toContain('crowded');
    expect(first?.cards).toEqual([]);

    // Far off across the pond, it is no emptier.
    await page.goto('./?explore=pond&debug&at=9000,9000');
    await page.waitForFunction(() => (window.__lvdc?.player()?.farm?.others ?? 0) > 30, null, {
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
    expect((await farm())?.scraping).toBe(false);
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
});
