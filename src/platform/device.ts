/** What kind of device the game is on, as far as the browser tells. */

/** A touch screen and no mouse: a phone or a tablet, most likely with no keyboard. */
export function touchOnly(): boolean {
  return window.matchMedia?.('(hover: none) and (pointer: coarse)').matches ?? false;
}

/** A program is playing, as in the browser tests: every browser says so. */
export function playedByAProgram(): boolean {
  return window.navigator.webdriver === true;
}

/** A screen the size of a phone's, whichever way it is held. In CSS pixels. */
export function phoneSized(): boolean {
  return Math.min(window.screen.width, window.screen.height) < 540;
}

/**
 * On a phone, use the whole screen, held sideways, once the finger that chose
 * is lifted: browsers allow it only then. Where the browser will not (an
 * iPhone), the game goes on in the page.
 */
export function fillScreen(): void {
  if (!touchOnly() || !phoneSized() || document.fullscreenElement) return;
  const page = document.documentElement;
  if (typeof page.requestFullscreen !== 'function') return;
  const go = async (): Promise<void> => {
    try {
      await page.requestFullscreen({ navigationUI: 'hide' });
      // Not every browser has it, and TypeScript's own list leaves it out.
      const orientation = window.screen.orientation as ScreenOrientation & {
        lock?: (to: string) => Promise<void>;
      };
      await orientation.lock?.('landscape');
    } catch {
      // Refused: nothing is lost.
    }
  };
  window.addEventListener('pointerup', () => void go(), { once: true });
}
