import { expect, test, type Page } from '@playwright/test';

/** The game played with a gamepad and nothing else (doc 03, "With a gamepad"; T275 to T278). */

const XBOX = 'Xbox 360 Controller (XInput STANDARD GAMEPAD)';
const PLAYSTATION = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';

const A = 0;
const B = 1;
const X = 2;
const Y = 3;
const LB = 4;
const RB = 5;
const LT = 6;
const RT = 7;
const MENU = 9;
const DOWN = 13;

interface FakePad {
  id: string;
  index: number;
  connected: boolean;
  mapping: string;
  buttons: { pressed: boolean; touched: boolean; value: number }[];
  axes: number[];
}

type PadWindow = Window & {
  fakePad: FakePad | null;
  /** Called each time the game looks at the pads. */
  looked: (() => void) | null;
};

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

/** A gamepad that the test holds, as a browser would tell of it. */
async function holdPad(page: Page, id = XBOX): Promise<void> {
  await page.addInitScript((name) => {
    const holder = window as unknown as PadWindow;
    holder.fakePad = {
      id: name,
      index: 0,
      connected: true,
      mapping: 'standard',
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })),
      axes: [0, 0, 0, 0],
    };
    // Plain data stands in for the browser's own pads: the game only reads it.
    navigator.getGamepads = () => {
      holder.looked?.();
      return [holder.fakePad as unknown as Gamepad | null, null, null, null];
    };
  }, id);
}

async function set(page: Page, button: number, value: number): Promise<void> {
  await page.evaluate(
    ([at, far]) => {
      const pad = (window as unknown as PadWindow).fakePad;
      if (pad) pad.buttons[at ?? 0] = { pressed: far === 1, touched: far === 1, value: far ?? 0 };
    },
    [button, value],
  );
}

/** Two frames of the game, so that it has looked at the pad since. */
async function look(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((done) => {
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(() => done())),
        );
      }),
  );
}

const down = (page: Page, button: number) => set(page, button, 1);
const up = (page: Page, button: number) => set(page, button, 0);

/**
 * A short press: the button is up again before the game's next look at the
 * pad. Counted in looks and not in frames or seconds: a single frame can take
 * longer than the time after which a held button goes on by itself.
 */
async function press(page: Page, button: number): Promise<void> {
  await page.evaluate(
    (at) =>
      new Promise<void>((done) => {
        const holder = window as unknown as PadWindow;
        const push = (pressed: boolean): void => {
          const pad = holder.fakePad;
          if (pad) pad.buttons[at] = { pressed, touched: pressed, value: pressed ? 1 : 0 };
        };
        push(true);
        holder.looked = () => {
          holder.looked = null;
          queueMicrotask(() => {
            push(false);
            done();
          });
        };
      }),
    button,
  );
  await look(page);
}

async function stick(page: Page, x: number, y: number): Promise<void> {
  await page.evaluate(
    ([across, along]) => {
      const pad = (window as unknown as PadWindow).fakePad;
      if (pad) pad.axes = [across ?? 0, along ?? 0, 0, 0];
    },
    [x, y],
  );
}

async function play(page: Page, query: string): Promise<void> {
  await page.goto(`./?explore=${query}`);
  await waitForScene(page, 'Play');
  await page.waitForFunction(() => window.__lvdc?.player() !== null);
}

const activity = (page: Page, name: string) =>
  page.waitForFunction((one) => window.__lvdc?.player()?.activity === one, name);

test.describe('with a gamepad', () => {
  test('a life begins from the title, and the stick steers the larva', async ({ page }) => {
    const errors = watchErrors(page);
    await holdPad(page);
    await page.goto('./');
    await waitForScene(page, 'Title');
    expect(await page.evaluate(() => window.__lvdc?.device())).toBe('keys');
    await press(page, A);
    await waitForScene(page, 'Drift');
    expect(await page.evaluate(() => window.__lvdc?.device())).toBe('pad');
    await page.waitForFunction(() => window.__lvdc?.drift() !== null);
    const y = await page.evaluate(() => window.__lvdc?.drift()?.y ?? 0);
    await stick(page, 0, -1);
    await page.waitForFunction((from) => (window.__lvdc?.drift()?.y ?? from) < from - 100, y);
    expect(errors).toEqual([]);
  });

  test('walks any way, flips, eats and hides', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await holdPad(page);
    await play(page, 'mangrove');
    const now = () => page.evaluate(() => window.__lvdc?.player() ?? null);

    const start = await now();
    await stick(page, 0.8, -0.3);
    await page.waitForFunction((x) => (window.__lvdc?.player()?.x ?? x) > x + 150, start?.x ?? 0);
    expect((await now())?.heading ?? 0).toBeCloseTo(Math.atan2(-0.3, 0.8), 1);
    await down(page, B);
    await page.waitForFunction(() => window.__lvdc?.player()?.mode === 'dart');
    await up(page, B);
    await stick(page, 0, 0);
    await page.waitForFunction(() => window.__lvdc?.player()?.mode === 'rest');

    await play(page, 'mangrove&at=1262,1700');
    await down(page, A);
    await activity(page, 'grazing');
    await up(page, A);
    await activity(page, 'free');

    await play(page, 'mangrove&at=1150,1860');
    await down(page, LT);
    await activity(page, 'hiding');
    await up(page, LT);
    await activity(page, 'free');
    await down(page, RT);
    await page.waitForFunction(() => (window.__lvdc?.scent()?.length ?? 0) > 0);
    await up(page, RT);
    expect(errors).toEqual([]);
  });

  test('pauses, and the button that goes on does not also eat', async ({ page }) => {
    const errors = watchErrors(page);
    await holdPad(page);
    await play(page, 'mangrove&at=1262,1700');
    await press(page, MENU);
    await waitForScene(page, 'Pause');
    // Its own button closes it, as the key does.
    await press(page, MENU);
    await waitForScene(page, 'Play');
    await press(page, MENU);
    await waitForScene(page, 'Pause');
    // "Resume" is the first line. The button stays down over food.
    await down(page, A);
    await page.waitForFunction(() => !window.__lvdc?.scenes().includes('Pause'));
    await waitForScene(page, 'Play');
    await look(page);
    expect(await page.evaluate(() => window.__lvdc?.player()?.activity)).toBe('free');
    await up(page, A);
    await look(page);
    await down(page, A);
    await activity(page, 'grazing');
    expect(errors).toEqual([]);
  });

  test('opens the carnet, turns its pages and closes it', async ({ page }) => {
    const errors = watchErrors(page);
    await holdPad(page);
    await play(page, 'mangrove');
    const carnet = () => page.evaluate(() => window.__lvdc?.journal() ?? null);
    // The stick is still held from walking: the pages do not run by themselves.
    await stick(page, 1, 0);
    await look(page);
    await press(page, Y);
    await waitForScene(page, 'Journal');
    await look(page);
    expect((await carnet())?.page).toBe('discoveries');
    await stick(page, 0, 0);
    await look(page);

    await press(page, RB);
    await expect.poll(async () => (await carnet())?.page).toBe('companions');
    await press(page, LB);
    await expect.poll(async () => (await carnet())?.page).toBe('discoveries');
    await press(page, DOWN);
    await expect.poll(async () => (await carnet())?.index).toBe(1);
    // Held, it goes on by itself.
    await stick(page, 0, 1);
    await expect.poll(async () => (await carnet())?.index ?? 0).toBeGreaterThan(3);
    await stick(page, 0, 0);
    await press(page, B);
    await waitForScene(page, 'Play');
    await look(page);
    // B went back, and the shrimp did not flip its tail.
    expect(await page.evaluate(() => window.__lvdc?.player()?.mode)).not.toBe('dart');
    expect(errors).toEqual([]);
  });

  test('changes the settings, and clears a key on the Controls screen', async ({ page }) => {
    const errors = watchErrors(page);
    await holdPad(page, PLAYSTATION);
    await page.goto('./');
    await waitForScene(page, 'Title');
    await press(page, DOWN);
    await press(page, A);
    await waitForScene(page, 'Settings');
    await press(page, DOWN);
    await press(page, A);
    await waitForScene(page, 'Controls');
    const keys = () => page.evaluate(() => window.__lvdc?.bindings().moveUp);
    // Waiting for a key of the keyboard, the way back only stops the waiting.
    await press(page, A);
    await press(page, B);
    expect(await page.evaluate(() => window.__lvdc?.scenes())).toContain('Controls');
    await press(page, X);
    await expect.poll(keys).toEqual([null, 'ArrowUp']);
    await press(page, B);
    await waitForScene(page, 'Settings');

    const sense = () => page.evaluate(() => window.__lvdc?.settings().senseMode);
    await press(page, DOWN);
    await press(page, RB);
    await expect.poll(sense).toBe('toggle');
    await press(page, B);
    await waitForScene(page, 'Title');
    expect(errors).toEqual([]);
  });

  test('picks what changes in "Another pond"', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = watchErrors(page);
    await holdPad(page);
    await play(page, 'pond&changes=&debug');
    // The first night goes by, a phase for each press.
    for (const phase of ['night', 'dawn']) {
      await page.keyboard.press('F7');
      await page.waitForFunction((one) => window.__lvdc?.day()?.phase === one, phase);
    }
    await page.keyboard.press('F7');
    await waitForScene(page, 'PondPage');
    const chosen = () => page.evaluate(() => window.__lvdc?.pondPage()?.chosen);
    await expect.poll(chosen).toBe('fewer');
    await stick(page, 1, 0);
    await expect.poll(chosen).toBe('sand');
    await stick(page, 0, 0);
    await look(page);
    await press(page, A);
    await page.waitForFunction(() => window.__lvdc?.player()?.farm?.changes?.[0] === 'sand', null, {
      timeout: 30_000,
    });
    expect(errors).toEqual([]);
  });

  test('gives way to a key, and takes over again', async ({ page }) => {
    await holdPad(page);
    await play(page, 'mangrove');
    const device = () => page.evaluate(() => window.__lvdc?.device());
    await press(page, X);
    await expect.poll(device).toBe('pad');
    await page.keyboard.press('KeyQ');
    await expect.poll(device).toBe('keys');
    // A worn stick, a little off its middle, takes nothing over and moves nobody.
    await stick(page, 0.35, 0);
    await look(page);
    expect(await device()).toBe('keys');
    expect(await page.evaluate(() => window.__lvdc?.player()?.mode)).toBe('rest');
    await stick(page, 0.9, 0);
    await expect.poll(device).toBe('pad');
  });

  test('pauses when the pad is gone', async ({ page }) => {
    await holdPad(page);
    await play(page, 'mangrove');
    await press(page, X);
    await stick(page, 1, 0);
    await look(page);
    await page.evaluate(() => {
      (window as unknown as PadWindow).fakePad = null;
    });
    await waitForScene(page, 'Pause');
  });
});
