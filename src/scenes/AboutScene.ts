import Phaser from 'phaser';
import { COLORS, FONTS, GAME_WIDTH, TINTS } from '../config';
import { CREDITS_SHOWN, MUSIC_SHOWN, RECORDISTS } from '../data/credits';
import { CARDS, SOURCES } from '../data/journal';
import { TEACHERS_FILE, TEACHERS_FROM } from '../data/teachers';
import { i18n, t } from '../i18n';
import { openPage } from '../platform/address';
import { Button } from '../ui/Button';
import { onMenuKey } from '../ui/menuKeys';
import { textStyle } from '../ui/text';

const PANEL = { x: 90, y: 34, w: 1740, h: 1012 };
const LIST_X = 170;
/** The sources stand in two columns this far apart, so that each can be read (T174). */
const COLUMN = 760;
const COLUMNS = 2;
const LIST_WIDTH = 1580;
const LINE_GAP = 34;
/** Where the lists start, and the lowest a line may sit, above the Back button. */
const LIST_TOP = 218;
const LIST_BOTTOM = 945;
const HEADING_GAP = 44;
const GROUP_GAP = 16;
const TEXT_SIZE = 20;
/** Back, and the page for teachers beside it. */
const BUTTON = { y: 1002, w: 300, h: 50, apart: 340 };
/** The lines that the music's credit, the voice's, and the names of those who recorded the sounds take. */
const MUSIC_LINES = 1;
const VOICE_LINES = 1;
const RECORDISTS_LINES = 3;

/**
 * About, from the title (doc 07, "About page"): a personal project, the
 * sources of the carnet, the credits, and the way to the page for teachers
 * (D56, T281). It names no organisation (D5).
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
      .text(centerX, 92, t('about.title'), textStyle(54, COLORS.ink, FONTS.title))
      .setOrigin(0.5);
    this.add
      .text(centerX, 158, t('about.personal'), textStyle(30, COLORS.ink, FONTS.title))
      .setOrigin(0.5);

    // The sources of the cards players can see: those read, and those the author released (D48).
    const cited = new Set(CARDS.filter((card) => card.released).flatMap((card) => card.sources));
    const sources = Object.entries(SOURCES).filter(([key]) => cited.has(key));
    // The lines close up as the lists grow, so that both fit above Back (T124).
    const perColumn = Math.ceil(sources.length / COLUMNS);
    const lines = perColumn + CREDITS_SHOWN.length + MUSIC_LINES + VOICE_LINES + RECORDISTS_LINES;
    const room = LIST_BOTTOM - LIST_TOP - 2 * HEADING_GAP - GROUP_GAP;
    const gap = Math.min(LINE_GAP, room / lines);
    const heading = (key: string, y: number) =>
      this.add.text(LIST_X, y, t(key), textStyle(26, COLORS.inkSoft)).setOrigin(0, 0.5);
    /** A text whose first line sits at `y`. */
    const line = (text: string, x: number, y: number, width: number) =>
      this.add
        .text(x, y - TEXT_SIZE * 0.65, text, {
          ...textStyle(TEXT_SIZE, COLORS.ink),
          wordWrap: { width },
          lineSpacing: Math.max(0, gap - TEXT_SIZE * 1.3),
        })
        .setOrigin(0, 0);

    heading('about.sources', LIST_TOP);
    sources.forEach(([key], n) => {
      const x = LIST_X + Math.floor(n / perColumn) * COLUMN;
      line(
        t(`source.${key}`),
        x,
        LIST_TOP + HEADING_GAP + (n % perColumn) * gap,
        LIST_X + LIST_WIDTH - x,
      );
    });

    let y = LIST_TOP + HEADING_GAP + perColumn * gap + GROUP_GAP;
    heading('about.credits', y);
    y += HEADING_GAP;
    for (const credit of CREDITS_SHOWN) {
      line(`${credit.title}, ${credit.author}. ${credit.licence}`, LIST_X, y, LIST_WIDTH);
      y += gap;
    }
    const { titles, author, terms } = MUSIC_SHOWN;
    line(`${titles.join(', ')} by ${author} – ${terms}`, LIST_X, y, LIST_WIDTH);
    y += MUSIC_LINES * gap;
    line(t('about.voice'), LIST_X, y, LIST_WIDTH);
    y += VOICE_LINES * gap;
    line(`Freesound: ${RECORDISTS.join(', ')}. CC0 1.0`, LIST_X, y, LIST_WIDTH);

    const choices = [
      { key: 'controls.back', run: () => this.back() },
      { key: 'teach.title', run: () => this.toTeachers() },
    ];
    const buttons = choices.map(
      ({ key, run }, n) =>
        new Button(
          this,
          centerX + (n - (choices.length - 1) / 2) * BUTTON.apart,
          BUTTON.y,
          BUTTON.w,
          BUTTON.h,
          t(key),
          { onPress: run, onHover: () => choose(n) },
        ),
    );
    let chosen = 0;
    const choose = (n: number) => {
      chosen = Math.min(choices.length - 1, Math.max(0, n));
      buttons.forEach((button, at) => button.setLook(at === chosen ? 'selected' : 'idle'));
    };
    choose(0);
    onMenuKey(this, (key) => {
      if (key === 'back') this.back();
      else if (key === 'left') choose(chosen - 1);
      else if (key === 'right') choose(chosen + 1);
      else if (key === 'accept') choices[chosen]?.run();
    });
  }

  /**
   * The page for teachers, in the game's language where it has it, in place of the game. The
   * browser may keep the game as it is and bring it back, so nothing is closed.
   */
  private toTeachers(): void {
    if (this.leaving) return;
    openPage(TEACHERS_FILE[TEACHERS_FROM[i18n.lang]]);
  }

  private back(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start('Title');
  }
}
