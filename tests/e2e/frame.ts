import type { Page } from '@playwright/test';

/**
 * Waits until the game has played a frame. Two keys pressed one after the
 * other can both arrive between two frames, before the game has answered the
 * first: a scene that is being laid out again hears nothing yet, and a rule
 * that follows the time of day has not seen it change.
 */
export async function nextFrame(page: Page): Promise<void> {
  await page.evaluate(
    () => new Promise((played) => requestAnimationFrame(() => requestAnimationFrame(played))),
  );
}
