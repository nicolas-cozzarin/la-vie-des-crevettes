import type Phaser from 'phaser';
import { OwedTime } from './core/time/OwedTime';
import { TEST_CLOCK } from './data/tuning';

/**
 * For the browser tests only (T164). Their machines have no graphics card and
 * draw one to seven pictures a second. A frame that long is cut short in play,
 * so the game would run slower than the clock a test waits by. Here the time
 * is played in full, in short pieces, and only the drawing is left out while
 * the game catches up. Every rule runs as it does for a player.
 */
export function keepTime(game: Phaser.Game): void {
  const time = new OwedTime(TEST_CLOCK.piece, TEST_CLOCK.most);
  const drawn = game.step.bind(game);
  game.step = (now: number, delta: number) => {
    const { play, draw } = time.frame(delta);
    if (draw) drawn(now, play);
    else game.headlessStep(now, play);
  };
}
