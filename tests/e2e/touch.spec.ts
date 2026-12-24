import { devices, expect, test, type CDPSession, type Page } from '@playwright/test';

/** The game played with fingers, on a phone held sideways (doc 03, "On a phone or tablet"; T162). */

/** A finger on the glass, in CSS pixels. */
type Finger = [x: number, y: number];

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

/** Several fingers at once, which Playwright's own tap cannot do. */
async function hands(page: Page) {
  const session: CDPSession = await page.context().newCDPSession(page);
  const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', fingers: Finger[]) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: fingers.map(([x, y], id) => ({ x, y, id })),
    });
  return {
    down: (...fingers: Finger[]) => send('touchStart', fingers),
    move: (...fingers: Finger[]) => send('touchMove', fingers),
    up: () => send('touchEnd', []),
  };
}

/** The middle of a control on the screen. */
async function middle(page: Page, name: string): Promise<Finger> {
  const box = await page.locator(`[data-touch="${name}"]`).boundingBox();
  if (!box) throw new Error(`"${name}" is not on the screen`);
  return [box.x + box.width / 2, box.y + box.height / 2];
}

/** A place of the picture, given in the design's 1920 by 1080. */
async function place(page: Page, x: number, y: number): Promise<Finger> {
  const box = await page.locator('#game canvas').boundingBox();
  if (!box) throw new Error('The game has no picture');
  return [box.x + (x / 1920) * box.width, box.y + (y / 1080) * box.height];
}

async function tap(page: Page, finger: Finger): Promise<void> {
  await page.touchscreen.tap(...finger);
}

const phone = devices['Pixel 7 landscape'];

test.describe('with a finger', () => {
  test.use({
    viewport: phone.viewport,
    // One pixel for each: the machine that runs the tests draws without a graphics card.
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    locale: 'fr-FR',
  });

  test('a life begins with a tap, and the stick steers the larva', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    await tap(page, await place(page, 960, 610));
    await waitForScene(page, 'Drift');
    await page.waitForFunction(() => window.__lvdc?.drift() !== null);
    // The larva only steers: no other button is there.
    await expect(page.locator('[data-touch="move"]')).toBeVisible();
    await expect(page.locator('[data-touch="tailFlip"]')).toBeHidden();

    const y = await page.evaluate(() => window.__lvdc?.drift()?.y ?? 0);
    const hand = await hands(page);
    await hand.down([130, 280]);
    await hand.move([130, 230]);
    await page.waitForFunction((from) => (window.__lvdc?.drift()?.y ?? from) < from - 100, y);
    await hand.up();
    expect(errors).toEqual([]);
  });

  test('walks any way, and flips with a second finger', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./?explore=mangrove');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    const hand = await hands(page);
    const now = () => page.evaluate(() => window.__lvdc?.player() ?? null);

    // Any way, not only eight: up and to the right, more right than up.
    const start = await now();
    await hand.down([130, 260]);
    await hand.move([170, 245]);
    await page.waitForFunction((x) => (window.__lvdc?.player()?.x ?? x) > x + 150, start?.x ?? 0);
    const heading = (await now())?.heading ?? 0;
    expect(heading).toBeCloseTo(Math.atan2(-15, 40), 1);

    const flip = await middle(page, 'tailFlip');
    await hand.down([170, 245], flip);
    await page.waitForFunction(() => window.__lvdc?.player()?.mode === 'dart');
    await hand.up();
    await page.waitForFunction(() => window.__lvdc?.player()?.mode === 'rest');

    expect(errors).toEqual([]);
  });

  test('one tap hides, and the next comes out', async ({ page }) => {
    await page.goto('./?explore=mangrove&at=1150,1860');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    expect(await page.evaluate(() => window.__lvdc?.settings()?.hideMode)).toBe('toggle');
    const hide = await middle(page, 'hide');
    await tap(page, hide);
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'hiding');
    await tap(page, hide);
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'free');
  });

  test('grazes for as long as the button is held, which its prompt lights', async ({ page }) => {
    await page.goto('./?explore=mangrove&at=1262,1700');
    await waitForScene(page, 'Play');
    await expect(page.locator('[data-touch="interact"]')).toHaveClass(/asked/);
    const hand = await hands(page);
    await hand.down(await middle(page, 'interact'));
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'grazing');
    await hand.up();
    await page.waitForFunction(() => window.__lvdc?.player()?.activity === 'free');
  });

  test('the carnet opens with a tap and turns its pages with a swipe', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./?explore=mangrove');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);
    const hand = await hands(page);
    const carnet = () => page.evaluate(() => window.__lvdc?.journal() ?? null);

    await tap(page, await middle(page, 'journal'));
    await waitForScene(page, 'Journal');
    await expect(page.locator('[data-touch="move"]')).toBeHidden();
    await hand.down([500, 200]);
    await hand.move([460, 200]);
    await hand.move([420, 200]);
    await hand.up();
    await expect.poll(async () => (await carnet())?.page).toBe('companions');
    await hand.down([380, 200]);
    await hand.move([420, 200]);
    await hand.move([460, 200]);
    await hand.up();
    await expect.poll(async () => (await carnet())?.page).toBe('discoveries');
    await tap(page, await middle(page, 'back'));
    await waitForScene(page, 'Play');
    expect(errors).toEqual([]);
  });

  test('the pause menu and the settings answer to taps', async ({ page }) => {
    const errors = watchErrors(page);
    await page.goto('./?explore=mangrove');
    await waitForScene(page, 'Play');
    await page.waitForFunction(() => window.__lvdc?.player() !== null);

    await tap(page, await middle(page, 'pause'));
    await waitForScene(page, 'Pause');
    // The third entry: the settings.
    await tap(page, await place(page, 330, 625));
    await waitForScene(page, 'Settings');
    // The general volume, down by one on its left arrow and up again on its right.
    const volume = () => page.evaluate(() => window.__lvdc?.settings()?.volume.master);
    const row = await page.evaluate(() => {
      // From Pause: language, two of controls, then the volumes, with the rows opened up.
      const gap = Math.min(62, (940 - 196 - 3 * 22) / 11);
      return 196 + 3 * gap + 2 * 22;
    });
    await tap(page, await place(page, 1250, row));
    await expect.poll(volume).toBeCloseTo(0.7);
    await tap(page, await place(page, 1370, row));
    await expect.poll(volume).toBeCloseTo(0.8);
    await tap(page, await middle(page, 'back'));
    await waitForScene(page, 'Pause');
    expect(errors).toEqual([]);
  });

  test('held upright, the game waits and shows the phone being turned', async ({ page }) => {
    await page.goto('./?explore=mangrove');
    await waitForScene(page, 'Play');
    await page.setViewportSize({ width: 412, height: 839 });
    await expect(page.locator('.touch-turn')).toBeVisible();
    await waitForScene(page, 'Pause');
    await page.setViewportSize({ width: 839, height: 412 });
    await expect(page.locator('.touch-turn')).toBeHidden();
  });

  test('a key puts the controls away, and a finger brings them back', async ({ page }) => {
    await page.goto('./?explore=mangrove');
    await waitForScene(page, 'Play');
    await expect(page.locator('[data-touch="interact"]')).toBeVisible();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('[data-touch="interact"]')).toBeHidden();
    await tap(page, [430, 100]);
    await expect(page.locator('[data-touch="interact"]')).toBeVisible();
  });
});

test.describe('with a finger, on a screen shaped like the picture', () => {
  test.use({
    viewport: { width: 667, height: 375 },
    deviceScaleFactor: 1,
    hasTouch: true,
    isMobile: true,
    locale: 'fr-FR',
  });

  test('the lines in the top corners stand beside the buttons there, not under them (T168)', async ({
    page,
  }) => {
    const errors = watchErrors(page);
    await page.addInitScript(() => {
      const kept = JSON.parse(localStorage.getItem('lvdc.settings.v1') ?? '{"v":1}');
      localStorage.setItem('lvdc.settings.v1', JSON.stringify({ ...kept, nameFeelings: true }));
    });
    const edges = async (which: 'line' | 'word' | 'aim') => {
      const tag = await page.waitForFunction((one) => window.__lvdc?.hud()?.[one] ?? null, which, {
        timeout: 30_000,
      });
      const box = await tag.jsonValue();
      if (!box) throw new Error(`No ${which}`);
      const [left] = await place(page, box.left, box.top);
      const [right] = await place(page, box.right, box.top);
      return { left, right };
    };
    const button = async (name: string) => {
      const box = await page.locator(`[data-touch="${name}"]`).boundingBox();
      if (!box) throw new Error(`"${name}" is not on the screen`);
      return { left: box.x, right: box.x + box.width };
    };
    // In the lagoon a card comes on arriving, with its small line.
    await page.goto('./?explore=lagoon');
    await waitForScene(page, 'Play');
    expect((await edges('line')).right).toBeLessThan((await button('journal')).left);
    // Beside a snail not met yet the shrimp grows curious, and the mood is named.
    await page.goto('./?explore=mangrove&at=1150,1860');
    await waitForScene(page, 'Play');
    expect((await edges('word')).left).toBeGreaterThan((await button('pause')).right);
    // On the farm, what the pond asks stands there too (D50).
    await page.goto('./?explore=pond');
    await waitForScene(page, 'Play');
    expect((await edges('aim')).left).toBeGreaterThan((await button('pause')).right);
    expect(errors).toEqual([]);
  });
});

test('with a keyboard and a mouse, nothing lies over the picture', async ({ page }) => {
  await page.goto('./?explore=mangrove');
  await waitForScene(page, 'Play');
  await expect(page.locator('.touch')).toHaveCount(0);
});
