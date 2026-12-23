import Phaser from 'phaser';
import { app } from '../app';
import { loadPainted } from '../art/paintedFiles';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, TINTS } from '../config';
import { otherPondOffered } from '../core/farm/changes';
import { otherLifeOffered } from '../core/farm/farmLife';
import { lifeAfter, newLife, type Life } from '../core/progress/life';
import { lifeOf, loadSave, type SaveV1 } from '../core/save/save';
import { isPlayableArea } from '../data/areas/index';
import { PAINTED_TITLE, paintedFile } from '../data/painted';
import { FARM } from '../data/tuning';
import { t } from '../i18n';
import { drawnRequested } from '../platform/address';
import { fillScreen } from '../platform/device';
import { TitleWater } from '../systems/TitleWater';
import { MenuList } from '../ui/MenuList';
import { onMenuKey } from '../ui/menuKeys';
import { textStyle } from '../ui/text';

/** Seconds given to the sound to start before the foot of the title says how. */
const SILENT_FOR = 1;

/** Title screen: the name of the game and a short menu. */
export class TitleScene extends Phaser.Scene {
  private leaving = false;
  /** The line at the foot, and whether New life was asked for once and waits for its second Enter. */
  private foot!: Phaser.GameObjects.Text;
  private newLifeArmed = false;
  private water!: TitleWater;
  private menu: MenuList | null = null;
  private keys!: Phaser.GameObjects.Text;
  /** Seconds a gamepad has been in the hand with the sound still off, and whether the foot says so. */
  private silentFor = 0;
  private silent = false;

  constructor() {
    super('Title');
  }

  preload(): void {
    loadPainted(this, drawnRequested() ? [] : PAINTED_TITLE, paintedFile);
  }

  create(): void {
    // The title is quiet: a bed left playing by the place just left stops here.
    app.sound.setArea(null, null);
    this.leaving = false;
    this.newLifeArmed = false;
    this.silentFor = 0;
    this.silent = false;
    this.cameras.main.setBackgroundColor(COLORS.deepTeal);
    document.title = t('title.name');

    this.water = new TitleWater(this, () => app.settings.reducedMotion);
    this.menu = null;

    const centerX = GAME_WIDTH / 2;

    this.add
      .text(centerX, 300, t('title.name'), textStyle(120, COLORS.paper, FONTS.title))
      .setOrigin(0.5);
    this.add.text(centerX, 420, t('title.tagline'), textStyle(40, COLORS.paleGreen)).setOrigin(0.5);

    // With a life kept, it goes on from there, or a new one begins.
    const save = loadSave(app.store);
    const life = save
      ? [
          { label: t('title.menu.continue'), run: () => this.carryOn(save) },
          { label: t('title.menu.newLife'), run: () => this.askNewLife(save) },
        ]
      : [{ label: t('title.menu.play'), run: () => this.begin(null) }];
    // Once a life has ended in spawning, the other life is offered (T52).
    const highest = Math.max(save?.generation ?? 1, save?.stats.generation ?? 1);
    const other = save !== null && otherLifeOffered(highest, FARM.open);
    // Once that life has been lived to its end, its pond can be lived again, changed (D51).
    const pond = other && otherPondOffered(save.cardsUnlocked, FARM.open);
    const farm = [
      ...(other ? [{ key: 'title.otherLife', run: () => this.otherLife(save) }] : []),
      ...(pond ? [{ key: 'title.otherPond', run: () => this.otherPond(save) }] : []),
    ];
    const entries = [
      ...life,
      ...farm.map(({ key, run }) => ({ label: t(key), run })),
      { label: t('title.menu.settings'), run: () => this.toScene('Settings') },
      { label: t('title.menu.about'), run: () => this.toScene('About') },
    ];
    const top = pond ? 498 : other ? 550 : save ? 580 : 610;
    const gap = pond ? 86 : other ? 80 : save ? 76 : 84;
    const menu = new MenuList(
      this,
      centerX,
      top,
      entries,
      { size: 44, gap, color: COLORS.paper, marker: TINTS.paleGreen },
      () => this.disarm(),
    );
    this.menu = menu;
    onMenuKey(this, (key) => menu.handle(key));
    // The one line of each, in small type under it.
    farm.forEach(({ key }, index) => {
      this.add
        .text(
          centerX,
          top + (life.length + index) * gap + 44,
          t(`${key}.note`),
          textStyle(22, COLORS.paleGreen),
        )
        .setOrigin(0.5)
        .setAlpha(0.8);
    });

    this.keys = this.add
      .text(centerX, GAME_HEIGHT - 110, '', textStyle(24, COLORS.paleGreen))
      .setOrigin(0.5)
      .setAlpha(0.7);
    this.foot = this.add
      .text(centerX, GAME_HEIGHT - 64, '', textStyle(24, COLORS.paleGreen))
      .setOrigin(0.5);
    this.disarm();
  }

  /** The shrimp behind the words, and its antennae on the entry that is chosen. */
  override update(_time: number, deltaMs: number): void {
    this.water.update(deltaMs / 1000, this.menu?.chosen ?? null);
    this.nameKeys(deltaMs / 1000);
  }

  /** How to choose, for what the player holds. A finger needs no keys named (doc 03). */
  private nameKeys(dt: number): void {
    const { device } = app;
    this.keys.setVisible(device !== 'finger');
    const text =
      device === 'pad' ? t('title.keys.pad', { key: app.menuName('accept') }) : t('title.keys');
    if (text !== this.keys.text) this.keys.setText(text);
    // Not every browser starts the sound for a gamepad's button (T278).
    this.silentFor = device === 'pad' && !app.sound.started ? this.silentFor + dt : 0;
    const silent = this.silentFor > SILENT_FOR;
    if (silent === this.silent) return;
    this.silent = silent;
    if (!this.newLifeArmed) this.disarm();
  }

  /** The foot of the title: empty, unless the browser keeps nothing, or keeps the sound off. */
  private disarm(): void {
    this.newLifeArmed = false;
    this.foot
      .setText(this.silent ? t('hint.sound') : app.persistent ? '' : t('notice.notKept'))
      .setColor(COLORS.paleGreen)
      .setAlpha(0.6);
  }

  /**
   * A new life takes the place of the one under way, so it is asked for
   * twice (T160). In the Drift, which always begins again from its start,
   * there is nothing yet to lose.
   */
  private askNewLife(save: SaveV1): void {
    if (this.newLifeArmed || save.area === 'drift') {
      this.begin(save);
      return;
    }
    this.newLifeArmed = true;
    this.foot
      .setText(
        app.touch.used
          ? t('title.newLife.confirm.touch')
          : t('title.newLife.confirm', { key: app.menuName('accept') }),
      )
      .setColor(COLORS.paper)
      .setAlpha(1);
  }

  /**
   * A life begins in the Drift. A new life keeps the carnet: what was found,
   * the challenges, achievements and cards. Nothing is ever taken away (doc 12).
   * It is a first life again, with its story, also after the free life (T163).
   */
  private begin(save: SaveV1 | null): void {
    if (this.leaving) return;
    this.leaving = true;
    fillScreen();
    // What one life counted toward its own story starts again (T123).
    const life: Life = save ? lifeAfter(lifeOf(save), 1) : newLife();
    // The key that chose must not also act inside the game.
    app.actions.clearQueued();
    this.scene.start('Drift', { life });
  }

  /** Back to the life where it was kept: the Drift from its start, or a place at the last rest. */
  private carryOn(save: SaveV1): void {
    if (this.leaving) return;
    this.leaving = true;
    fillScreen();
    app.actions.clearQueued();
    const life = lifeOf(save);
    if (save.area !== 'drift' && isPlayableArea(save.area)) {
      this.scene.start('Play', {
        area: save.area,
        life,
        resume: true,
        at: save.at ?? undefined,
      });
    } else {
      this.scene.start('Drift', { life });
    }
  }

  /**
   * The other life: the tank, the bag, the pond. A life of its own that is
   * never kept; the journal shows the carnet as it stands (doc 18, level 4).
   */
  private otherLife(save: SaveV1): void {
    if (this.leaving) return;
    this.leaving = true;
    fillScreen();
    app.actions.clearQueued();
    this.scene.start('Tank', { life: lifeAfter(lifeOf(save)) });
  }

  /** "Another pond" (D51): the farm's pond on its first night as it was, to change after each night. */
  private otherPond(save: SaveV1): void {
    if (this.leaving) return;
    this.leaving = true;
    fillScreen();
    app.actions.clearQueued();
    this.scene.start('Play', {
      area: 'pond',
      life: lifeAfter(lifeOf(save)),
      arriving: true,
      changes: [],
    });
  }

  private toScene(key: 'Settings' | 'About'): void {
    if (this.leaving) return;
    this.leaving = true;
    this.scene.start(key, { from: 'Title' });
  }
}
