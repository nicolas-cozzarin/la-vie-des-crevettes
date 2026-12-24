import Phaser from 'phaser';
import { app } from '../app';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, TINTS } from '../config';
import { t } from '../i18n';
import { MenuList } from '../ui/MenuList';
import { onMenuKey } from '../ui/menuKeys';
import { CommandList } from '../ui/CommandList';
import { textStyle } from '../ui/text';
import { GAMES, type GameHost, type GameKey } from './games';

/** The menu's paper on the left, and the paper of the commands beside it. */
const MENU = { x: 90, y: 250, w: 480, h: 580 };
const LIST = { x: 606, y: 30, w: 1224, h: 1020 };

/**
 * The pause menu, laid over the paused game, with every command beside it
 * (D58, T308). Escape always brings it up.
 */
export class PauseScene extends Phaser.Scene {
  private leaving = false;
  private list!: CommandList;

  constructor() {
    super('Pause');
  }

  create(): void {
    this.leaving = false;
    const centerX = GAME_WIDTH / 2;
    const centerY = GAME_HEIGHT / 2;

    const veil = this.add
      .rectangle(centerX, centerY, GAME_WIDTH, GAME_HEIGHT, TINTS.deepTeal, 0.5)
      .setAlpha(0);
    // Nothing changes brightness faster than half a second.
    this.tweens.add({ targets: veil, alpha: 1, duration: 500 });

    const panel = this.add.graphics();
    panel.fillStyle(TINTS.paper, 0.97);
    panel.fillRoundedRect(MENU.x, MENU.y, MENU.w, MENU.h, 28);
    panel.fillRoundedRect(LIST.x, LIST.y, LIST.w, LIST.h, 28);
    this.list = new CommandList(this, LIST);

    const menuX = MENU.x + MENU.w / 2;
    this.add
      .text(menuX, MENU.y + 90, t('pause.title'), textStyle(72, COLORS.ink, FONTS.title))
      .setOrigin(0.5);

    const menu = new MenuList(
      this,
      menuX,
      MENU.y + 215,
      [
        { label: t('pause.resume'), run: () => this.resume() },
        { label: t('pause.journal'), run: () => this.leave('Journal') },
        { label: t('pause.settings'), run: () => this.leave('Settings') },
        { label: t('pause.quit'), run: () => this.leave('Title') },
      ],
      { size: 40, gap: 80, color: COLORS.ink, marker: TINTS.deepTeal },
    );
    onMenuKey(this, (key) => {
      if (key === 'back') this.resume();
      else menu.handle(key);
    });
  }

  override update(): void {
    this.list.update();
    // The player's own pause key closes the menu too.
    if (app.actions.justPressed('pause')) this.resume();
  }

  private resume(): void {
    if (this.leaving) return;
    this.leaving = true;
    // Keys pressed in the menu must not act inside the game.
    app.actions.clearQueued();
    this.scene.resume(this.paused());
    this.scene.stop();
  }

  private leave(to: 'Journal' | 'Settings' | 'Title'): void {
    if (this.leaving) return;
    this.leaving = true;
    if (to === 'Journal') {
      this.scene.start('Journal', { game: this.paused(), from: 'pause' });
    } else if (to === 'Settings') {
      this.scene.start('Settings', { from: 'Pause' });
    } else {
      // Nothing found since the last rest is lost by leaving (doc 02, "Saving").
      const game = this.paused();
      (this.scene.get(game) as Phaser.Scene & GameHost).keepNow();
      this.scene.stop(game);
      this.scene.start('Title');
    }
  }

  /** The game under the menu. */
  private paused(): GameKey {
    return GAMES.find((key) => this.scene.isPaused(key)) ?? 'Play';
  }
}
