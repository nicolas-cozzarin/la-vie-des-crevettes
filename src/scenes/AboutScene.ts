import Phaser from 'phaser';
import { COLORS, FONTS, GAME_WIDTH, TINTS } from '../config';
import { CREDITS_SHOWN, RECORDISTS } from '../data/credits';
import { CARDS, SOURCES } from '../data/journal';
import { t } from '../i18n';
import { Button } from '../ui/Button';
import { onMenuKey } from '../ui/menuKeys';
import { textStyle } from '../ui/text';

const PANEL = { x: 360, y: 34, w: 1200, h: 1012 };
const LIST_X = 460;
const LINE_GAP = 40;
/** Where the lists start, and the lowest a line may sit, above the Back button. */
const LIST_TOP = 300;
const LIST_BOTTOM = 925;
const HEADING_GAP = 52;
/** The lines the names of those who recorded the sounds take, together. */
const RECORDISTS_LINES = 3;

/**
 * About, from the title (doc 07, "About page"): a personal project, the
 * sources of the carnet, and the credits. It names no organisation (D5).
 * The line on counting visits comes with the counter.
 */
export class AboutScene extends Phaser.Scene {
  private leaving = false;

  constructor() {
    super('About');
  }

  create(): void {
    this.leaving = false;
    this.cameras.main.setBackgroundColor(COLORS.deepTeal);
    const centerX = GAME_WIDTH / 2;
    const panel = this.add.graphics();
    panel.fillStyle(TINTS.paper, 0.98);
    panel.fillRoundedRect(PANEL.x, PANEL.y, PANEL.w, PANEL.h, 28);

    this.add
      .text(centerX, 110, t('about.title'), textStyle(60, COLORS.ink, FONTS.title))
      .setOrigin(0.5);
    this.add
      .text(centerX, 205, t('about.personal'), textStyle(32, COLORS.ink, FONTS.title))
      .setOrigin(0.5);

    // The sources of the cards players can see: those read, and those the author released (D48).
    const cited = new Set(CARDS.filter((card) => card.released).flatMap((card) => card.sources));
    const sources = Object.entries(SOURCES).filter(([key]) => cited.has(key));
    // The lines close up as the lists grow, so that both fit above Back (T124).
    const headings = CREDITS_SHOWN.length > 0 ? 2 : 1;
    const lines = sources.length + CREDITS_SHOWN.length + RECORDISTS_LINES;
    const room = LIST_BOTTOM - LIST_TOP - headings * HEADING_GAP - 24;
    const gap = Math.min(LINE_GAP, room / Math.max(1, lines));
    const size = Math.min(24, Math.round(gap * 0.62));
    let y = LIST_TOP;
    const heading = (key: string) => {
      this.add.text(LIST_X, y, t(key), textStyle(26, COLORS.inkSoft)).setOrigin(0, 0.5);
      y += HEADING_GAP;
    };
    const line = (text: string) => {
      this.add
        .text(LIST_X, y, text, {
          ...textStyle(size, COLORS.ink),
          wordWrap: { width: PANEL.w - 200 },
        })
        .setOrigin(0, 0.5);
      y += gap;
    };

    heading('about.sources');
    for (const [key] of sources) line(t(`source.${key}`));

    if (CREDITS_SHOWN.length > 0) {
      y += 24;
      heading('about.credits');
      for (const credit of CREDITS_SHOWN) {
        line(`${credit.title}, ${credit.author}. ${credit.licence}`);
      }
      this.add
        .text(LIST_X, y - gap / 2, `Freesound: ${RECORDISTS.join(', ')}. CC0 1.0`, {
          ...textStyle(size, COLORS.ink),
          wordWrap: { width: PANEL.w - 200 },
          lineSpacing: Math.max(0, gap - size * 1.3),
        })
        .setOrigin(0, 0);
    }

    const back = new Button(this, centerX, 980, 240, 50, t('controls.back'), {
      onPress: () => this.back(),
    });
    back.setLook('selected');
    onMenuKey(this, (key) => {
      if (key === 'back' || key === 'accept') this.back();
    });
  }

  private back(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('Title');
  }
}
