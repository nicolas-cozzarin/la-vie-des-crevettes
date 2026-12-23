import Phaser from 'phaser';
import { app } from '../app';
import { ensurePencil } from '../art/pencil';
import { ensureTexture } from '../art/TextureFactory';
import { COLORS, FONTS, GAME_WIDTH, TINTS } from '../config';
import { changesLeft, POND_CHANGES, withChange, type PondChange } from '../core/farm/changes';
import type { MenuKey } from '../core/input/menuKeys';
import type { Life } from '../core/progress/life';
import { CHANGE_SHOWN } from '../data/changes';
import { FARM, LIVES } from '../data/tuning';
import { debugState } from '../debug';
import { t } from '../i18n';
import { keepOtherLife } from '../systems/keep';
import { Button } from '../ui/Button';
import { onMenuKey } from '../ui/menuKeys';
import { textStyle } from '../ui/text';

export interface PondPageData {
  /** What has changed so far, in the order it was chosen. */
  made: readonly PondChange[];
  /** The pond's life is over: the four are shown, and nothing is left to choose. */
  over: boolean;
  life: Life;
  explore: boolean;
  /** Where the shrimp was, to be there again, as the data file writes it. */
  at?: { x: number; y: number };
}

/** Design positions: a sheet of the carnet, and four pictures across it. */
const PAPER = { x: 90, y: 90, w: 1740, h: 830 };
const TITLE_Y = 178;
const COLUMN = { gap: 410, picture: { y: 416, w: 360, h: 281 }, name: 600, words: 646, width: 348 };
const RING = { x: 196, top: 256, height: 630 };
const FOOT_Y = 980;
/** A question not answered yet, in pencil, as on the carnet's pages (T129). */
const QUESTION = 0.6;
const WASH = 0xd9e4dc;
const PENCIL = 0x2a2a2a;
/** Seconds between the choice and the pond: the picture takes its colours first. */
const CHOSEN = 0.9;

interface Panel {
  id: PondChange;
  x: number;
  ring: Phaser.GameObjects.Graphics;
  color: Phaser.GameObjects.Image;
}

/**
 * The page of "Another pond" (doc 12, "Another pond"; D51, T213): after each
 * night, what will change. What has changed is in colour with its short
 * fact, the rest in pencil with its question. Once the life is over it opens a last time, all
 * four in colour. A menu: the player's keys, a click or a tap.
 */
export class PondPageScene extends Phaser.Scene {
  private page!: PondPageData;
  private panels: Panel[] = [];
  /** The picture chosen, or null when the way out is. */
  private index: number | null = null;
  private out!: Button;
  private leaving = false;

  constructor() {
    super('PondPage');
  }

  init(data: PondPageData): void {
    this.page = data;
    this.leaving = false;
    this.panels = [];
  }

  create(): void {
    const { made, over, life, explore } = this.page;
    // A fact read here is a card found, whether or not its aim was done in time.
    for (const id of made) life.cards.add(CHANGE_SHOWN[id].card);
    if (!explore) keepOtherLife(app.store, life);

    const camera = this.cameras.main;
    camera.setBackgroundColor(COLORS.deepTeal);
    if (over) camera.fadeIn(LIVES.end.fade * 1000, 255, 255, 255);
    else camera.fadeIn(FARM.changed.fade.come * 1000, 0, 0, 0);
    this.add
      .graphics()
      .fillStyle(TINTS.paper, 1)
      .fillRoundedRect(PAPER.x, PAPER.y, PAPER.w, PAPER.h, 26);
    this.add
      .text(
        GAME_WIDTH / 2,
        TITLE_Y,
        t(over ? 'changes.done' : 'changes.ask'),
        textStyle(54, COLORS.ink, FONTS.title),
      )
      .setOrigin(0.5);
    POND_CHANGES.forEach((id, index) => this.addPanel(id, index));

    this.out = new Button(this, GAME_WIDTH / 2, FOOT_Y, 300, 50, t('pause.quit'), {
      onHover: () => this.select(null),
      onPress: () => this.toTitle(),
    });
    const first = POND_CHANGES.findIndex((id) => !made.includes(id));
    this.select(over || first < 0 ? null : first);
    onMenuKey(this, (key) => this.handle(key));

    debugState.pondPage = () => ({
      over: this.page.over,
      made: [...this.page.made],
      left: changesLeft(this.page.made),
      chosen: this.index === null ? null : (POND_CHANGES[this.index] ?? null),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      debugState.pondPage = null;
    });
  }

  private addPanel(id: PondChange, index: number): void {
    const { image, card } = CHANGE_SHOWN[id];
    const lived = this.page.made.includes(id);
    const x = GAME_WIDTH / 2 + (index - (POND_CHANGES.length - 1) / 2) * COLUMN.gap;
    const ring = this.add.graphics();
    const { y, w, h } = COLUMN.picture;
    if (!lived) this.add.image(x, y, ensurePencil(this, image)).setDisplaySize(w, h);
    const color = this.add
      .image(x, y, ensureTexture(this, image))
      .setDisplaySize(w, h)
      .setAlpha(lived ? 1 : 0);
    this.add
      .graphics()
      .lineStyle(2, PENCIL, 0.55)
      .strokeRect(x - w / 2, y - h / 2, w, h);
    const wrap = { align: 'center', wordWrap: { width: COLUMN.width, useAdvancedWrap: true } };
    this.add
      .text(x, COLUMN.name, t(`changes.${id}`), textStyle(32, COLORS.ink, FONTS.title))
      .setOrigin(0.5);
    this.add
      .text(x, COLUMN.words, t(lived ? `fact.${card}` : `card.${card}.question`), {
        ...textStyle(28, COLORS.ink),
        ...wrap,
        lineSpacing: 8,
      })
      .setOrigin(0.5, 0)
      .setAlpha(lived ? 1 : QUESTION);
    this.panels.push({ id, x, ring, color });
    if (lived || this.page.over) return;
    this.add
      .zone(x, RING.top + RING.height / 2, RING.x * 2, RING.height)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => this.select(index))
      .on('pointerdown', () => {
        this.select(index);
        this.choose(index);
      });
  }

  private handle(key: MenuKey): void {
    if (this.leaving) return;
    if (key === 'back') this.toTitle();
    else if (key === 'accept') {
      if (this.index === null) this.toTitle();
      else this.choose(this.index);
    } else if (key === 'down') this.select(null);
    else if (key === 'up') this.select(this.index ?? this.next(-1, 1));
    else this.select(this.next(this.index ?? -1, key === 'left' ? -1 : 1));
  }

  /** The next one that has not changed yet, going round. Null when there is none. */
  private next(from: number, step: 1 | -1): number | null {
    const count = POND_CHANGES.length;
    if (this.page.over) return null;
    for (let tried = 1; tried <= count; tried++) {
      const at = (((from + step * tried) % count) + count) % count;
      const id = POND_CHANGES[at];
      if (id && !this.page.made.includes(id)) return at;
    }
    return null;
  }

  private select(index: number | null): void {
    if (this.leaving) return;
    this.index = index;
    this.out.setLook(index === null ? 'selected' : 'idle');
    this.panels.forEach(({ x, ring }, at) => {
      ring.clear();
      if (at !== index) return;
      ring.fillStyle(WASH, 0.9);
      ring.fillRoundedRect(x - RING.x, RING.top, RING.x * 2, RING.height, 16);
      ring.lineStyle(2, PENCIL, 0.55);
      ring.strokeRoundedRect(x - RING.x, RING.top, RING.x * 2, RING.height, 16);
    });
  }

  /** This one changes: its picture takes its colours, and the pond comes back with it. */
  private choose(index: number): void {
    const panel = this.panels[index];
    if (!panel || this.leaving || this.page.over || this.page.made.includes(panel.id)) return;
    this.leaving = true;
    this.tweens.add({ targets: panel.color, alpha: 1, duration: CHOSEN * 700 });
    this.time.delayedCall(CHOSEN * 1000, () => {
      const camera = this.cameras.main;
      camera.fadeOut(FARM.changed.fade.leave * 1000, 0, 0, 0);
      camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        app.actions.clearQueued();
        this.scene.start('Play', {
          area: 'pond',
          life: this.page.life,
          explore: this.page.explore,
          at: this.page.at,
          arriving: true,
          changes: withChange(this.page.made, panel.id),
        });
      });
    });
  }

  private toTitle(): void {
    if (this.leaving) return;
    this.leaving = true;
    app.actions.clearQueued();
    this.scene.start('Title');
  }
}
