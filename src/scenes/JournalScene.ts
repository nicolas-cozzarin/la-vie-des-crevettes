import Phaser from 'phaser';
import { app } from '../app';
import { bringPainted } from '../art/paintedFiles';
import { BODY_FRAME, BODY_LAYERS } from '../art/painters/body';
import { ensureTexture } from '../art/TextureFactory';
import { COLORS, FONTS, GAME_HEIGHT, GAME_WIDTH, TINTS } from '../config';
import { FARM_PARTS } from '../core/farm/farmLife';
import type { MenuKey } from '../core/input/menuKeys';
import {
  cardEntries,
  isCardPage,
  lastLived,
  lifeRows,
  journalPages,
  mapEntries,
  challengeLines,
  chaptersReached,
  companionLines,
  companionMet,
  moveCursor,
  pinChallenge,
  stageOf,
  unlockedMarks,
  whereFrom,
  type CardEntries,
  type ChallengeLine,
  type CompanionLine,
  type JournalCursor,
  type JournalPage,
  type LifeRow,
  type MapEntry,
} from '../core/journal/journal';
import { Progress } from '../core/progress/Progress';
import { isFree, type Life } from '../core/progress/life';
import { AREA_IDS, type PlaceId } from '../core/world/kinds';
import { ACHIEVEMENTS } from '../data/achievements';
import { BODY_PARTS } from '../data/body';
import { CHALLENGES, CHAPTERS } from '../data/challenges';
import { COAST_ROWS, findsIn, MAP_PLACES, type MapPlace } from '../data/coastMap';
import {
  coastKnown,
  DISCOVERY_GROUPS,
  listedDiscoveries,
  type DiscoveryEntry,
} from '../data/discoveries';
import { FIELD_NOTES, NOTE_GROUPS } from '../data/fieldNotes';
import { CARDS, type CardPage } from '../data/journal';
import { LIFE_LINES } from '../data/lives';
import { PAINTED_FILES, paintedFile } from '../data/painted';
import { PROGRESS_DEFS } from '../data/progress';
import { COMPANIONS, type CompanionId } from '../data/shrimp';
import { LIVES } from '../data/tuning';
import { debugState } from '../debug';
import { t } from '../i18n';
import { drawnRequested } from '../platform/address';
import { Narrator } from '../systems/Narrator';
import { onMenuKey } from '../ui/menuKeys';
import { textStyle } from '../ui/text';
import type { GameKey } from './games';

/** What the journal is read from. */
export interface JournalLoan {
  life: Life;
  area: PlaceId;
  unreleased: boolean;
}

/** What a game scene lends the journal while it is open. */
export interface JournalHost {
  journalLife(): JournalLoan;
}

export type JournalData =
  /** Over a paused game. Opened from the pause menu, it goes back there. */
  | { from: 'game' | 'pause'; game: GameKey }
  /** At the end of the farm's life: at "Two lives", with nothing behind it. It closes on the title (T194). */
  | { from: 'end'; lent: JournalLoan };

/** Design positions (doc 12, "Look"). */
const BOOK = { left: 210, top: 90, right: 1710, bottom: 990 };
const LEFT = { left: 240, right: 940, top: 120, bottom: 960 };
const RIGHT = { left: 980, right: 1680, top: 120, bottom: 960 };
const INNER = 30;
const TAB = { x: 1690, top: 150, w: 70, h: 120, gap: 10, icon: 56 };
/** The height six tabs take. With seven, each is shorter, so they all fit beside the paper (T126). */
const TAB_ROOM = 6 * TAB.h + 5 * TAB.gap;
const HELP_Y = 1020;
const LIST_TOP = 230;
const LIST_BOTTOM = 930;
const RIGHT_X = (RIGHT.left + RIGHT.right) / 2;
const TEXT_WIDTH = RIGHT.right - RIGHT.left - 2 * INNER - 40;

const PAPER_SHADE = 0xe8dfc8;
const WASH = 0xd9e4dc;
const NEW_DOT = 0xd9a441;
const PENCIL = 0x2a2a2a;
/** A question of a card not found yet, in pencil (doc 18, "Questions"; T129). */
const QUESTION = { size: 24, alpha: 0.55, chosen: 0.8 };
/** Discoveries: where the name of the chosen one is written, under its drawing. */
const NAME_Y = 660;
/** "Your body": where the drawing's frame sits on the left page (T131). */
const BODY_TOP = 160;
const BODY_LEFT = (LEFT.left + LEFT.right) / 2 - BODY_FRAME.width / 2;
/** "Two lives": eight rows across both pages, their sources at the foot (T194). */
const TWO = { top: 206, heading: 172, figure: 54, text: 86, size: 22, name: 27, foot: 904 };
/**
 * "The coast": two rows of five small watercolours, each with its count under
 * it, and the chosen one larger on the right page, over its finds (T235).
 */
const MAP = {
  top: 268,
  row: 306,
  width: 118,
  large: { top: 208, width: 236 },
  finds: { top: 604, across: 8, row: 84, step: 80, box: 62, faint: 0.2 },
  /** Seconds a watercolour takes to come up out of the paper. */
  wet: 0.5,
};
/** How faint a figure of "What shrimp do" is before it is inked (T130). */
const FIGURE_FAINT = 0.3;

const COMPANION_IDS = Object.keys(COMPANIONS) as CompanionId[];
const STAGES = ['stranger', 'familiar', 'companion', 'close'] as const;
const CHALLENGE_TYPE = new Map(CHALLENGES.map((one) => [one.id, one.type]));

/** One row of a list or grid on the left page, before it is drawn. */
interface Row {
  height: number;
  /** A group heading, or the entries across this row. */
  heading?: string;
  entries?: number[];
}

/**
 * "Le carnet" (doc 12, "The journal"): an open field notebook on the dimmed
 * game, its pages with tabs down the right edge. "The coast" comes in the
 * free life (T235), "A wild life" (T126) and "Among humans" (D39) once their
 * first card unlocks, "Two lives" once the farm is found (T194). Play pauses
 * behind it.
 * Menu keys only, so it follows the player's bindings.
 */
export class JournalScene extends Phaser.Scene {
  private game_: GameKey = 'Play';
  private lent: JournalLoan | null = null;
  private from: JournalData['from'] = 'game';
  private life!: Life;
  private area: PlaceId = 'mangrove';
  private unreleased = false;
  private progress!: Progress;
  private cursor: JournalCursor = { page: 'discoveries', index: 0 };
  /** The first row shown on each page, for pages longer than the paper. */
  private scroll: Record<JournalPage, number> = {
    discoveries: 0,
    coast: 0,
    companions: 0,
    body: 0,
    do: 0,
    feel: 0,
    wild: 0,
    humans: 0,
    lives: 0,
    challenges: 0,
    achievements: 0,
  };
  /** What was there when the journal was last opened. */
  private seen = new Set<string>();
  private drawn: Phaser.GameObjects.GameObject[] = [];
  private title: Phaser.GameObjects.Text | null = null;
  private leaving = false;
  private help!: Phaser.GameObjects.Text;
  /** Whether nothing is being said where the help line stands. */
  private lastSaid = true;
  /** At the end of the farm's life the narrator says the last fact here. */
  private narrator: Narrator | null = null;
  /** On "Two lives", the lines that write themselves: when each begins, and how fast. */
  private writing = new Map<string, { from: number; speed: number }>();
  /** When the journal opened, on the scene's clock. */
  private opened = 0;
  /** Those of them on the paper now. */
  private inking: { text: Phaser.GameObjects.Text; full: string; id: string }[] = [];

  /** The watercolours of "The coast" still to paint, one a frame, so that turning the page never stops the game. */
  private wet: { place: MapPlace; x: number; y: number; width: number }[] = [];

  /** Counts the pages drawn, so that a picture that comes late is not laid on another page. */
  private turned = 0;

  /** Painted pictures whose file did not come: they are drawn by code. */
  private readonly missing = new Set<string>();

  constructor() {
    super('Journal');
  }

  init(data: JournalData): void {
    this.from = data.from;
    this.lent = data.from === 'end' ? data.lent : null;
    if (data.from !== 'end') this.game_ = data.game;
    this.leaving = false;
    this.lastSaid = true;
  }

  create(): void {
    const lent = this.lent ?? (this.scene.get(this.game_) as unknown as JournalHost).journalLife();
    this.life = lent.life;
    this.area = lent.area;
    this.unreleased = lent.unreleased;
    this.progress = new Progress(PROGRESS_DEFS, this.life, this.unreleased);
    this.seen = new Set(this.life.journalSeen);
    this.cursor = this.opening();
    this.drawn = [];
    this.inking = [];
    this.writing = this.toWrite();
    this.opened = this.time.now;
    const ending = this.from === 'end';
    if (ending) {
      const camera = this.cameras.main;
      camera.setBackgroundColor(0xffffff);
      camera.fadeIn(LIVES.end.fade * 1000, 255, 255, 255);
    }

    const veil = this.add
      .rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2, GAME_WIDTH, GAME_HEIGHT, TINTS.deepTeal, 0.6)
      .setAlpha(0);
    // Nothing changes brightness faster than half a second.
    this.tweens.add({ targets: veil, alpha: 1, duration: 500 });
    // The hints over play would show under the help line.
    this.scene.setVisible(false, 'Hud');
    this.drawBook();
    this.help = this.add
      .text(GAME_WIDTH / 2, HELP_Y, '', textStyle(22, COLORS.paper))
      .setOrigin(0.5)
      .setAlpha(0.7);
    this.nameKeys();
    this.narrator = ending ? this.sayLast() : null;
    this.render();

    onMenuKey(this, (key) => this.handle(key));
    debugState.journal = () => ({
      page: this.cursor.page,
      index: this.cursor.index,
      entries: this.entryIds(this.cursor.page),
      pinned: this.life.pinned,
      fresh: this.entryIds(this.cursor.page).filter((id) => this.isNew(this.cursor.page, id)),
      inked: this.entryIds(this.cursor.page).filter((id) => this.inked(this.cursor.page, id)),
      written: this.drawn
        .filter((one) => one instanceof Phaser.GameObjects.Text && one.x === RIGHT_X)
        .map((one) => (one as Phaser.GameObjects.Text).text),
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      debugState.journal = null;
      this.narrator?.clear();
      this.narrator = null;
    });
  }

  override update(_time: number, delta: number): void {
    this.narrator?.update(delta / 1000);
    this.writeOn();
    this.nameKeys();
    this.paintOne();
    // The Journal key, or the player's own pause key, closes it too.
    if (app.actions.justPressed('journal') || app.actions.justPressed('pause')) this.close();
  }

  /**
   * The line at the foot, for what the player holds: nothing for a finger.
   * At the end of the farm's life it waits for the last fact, said in its place.
   */
  private nameKeys(): void {
    const { device } = app;
    this.help.setVisible(this.lastSaid && device !== 'finger');
    const names = { pin: app.menuName('accept'), close: app.menuName('back') };
    const text = t(device === 'pad' ? 'journal.help.pad' : 'journal.help', names);
    if (text !== this.help.text) this.help.setText(text);
  }

  private handle(key: MenuKey): void {
    if (key === 'back') {
      this.close();
      return;
    }
    if (key === 'accept') {
      this.accept();
      return;
    }
    const next = moveCursor(this.cursor, key, this.counts());
    if (next.page === this.cursor.page && next.index === this.cursor.index) return;
    this.cursor = next;
    this.render();
  }

  /** Enter pins the chosen challenge. Elsewhere it does nothing (doc 12, "Keys"). */
  private accept(): void {
    if (this.cursor.page !== 'challenges') return;
    const line = this.challengeLines()[this.cursor.index];
    if (!line) return;
    this.life.pinned = pinChallenge(this.life.pinned, line);
    this.render();
  }

  private close(): void {
    if (this.leaving) return;
    this.leaving = true;
    if (this.from === 'end') {
      app.actions.clearQueued();
      this.scene.start('Title');
      return;
    }
    this.life.journalSeen = new Set([...unlockedMarks(this.life), ...this.inkedMarks()]);
    this.scene.setVisible(true, 'Hud');
    // Keys pressed in the journal must not act inside the game.
    app.actions.clearQueued();
    if (this.from === 'pause') {
      this.scene.start('Pause');
      return;
    }
    this.scene.resume(this.game_);
    this.scene.stop();
  }

  // The farm's life (D50, T194).

  private get onFarm(): boolean {
    return (FARM_PARTS as readonly string[]).includes(this.area);
  }

  /** On the farm, and at its end, it opens at "Two lives", on the last line filled. */
  private opening(): JournalCursor {
    if (!this.onFarm) return { page: 'discoveries', index: 0 };
    const index =
      this.from === 'end' ? LIFE_LINES.length - 1 : lastLived(LIFE_LINES, this.life.cards);
    return { page: 'lives', index };
  }

  /** The lines filled since the journal was last opened write themselves, one after the other. At the end, the last one does. */
  private toWrite(): Map<string, { from: number; speed: number }> {
    const plan = new Map<string, { from: number; speed: number }>();
    if (this.cursor.page !== 'lives') return plan;
    if (this.from === 'end') {
      const last = LIFE_LINES[LIFE_LINES.length - 1];
      if (last) plan.set(last.id, { from: LIVES.end.wait, speed: LIVES.end.speed });
      return plan;
    }
    let from = LIVES.wait;
    for (const row of this.lifeRows()) {
      if (!row.fresh) continue;
      plan.set(row.id, { from, speed: LIVES.speed });
      from += t(`lives.${row.id}.farm`).length / LIVES.speed;
    }
    return plan;
  }

  /** The lines that write themselves go on by a few letters. */
  private writeOn(): void {
    const now = (this.time.now - this.opened) / 1000;
    for (const { text, full, id } of this.inking) {
      const plan = this.writing.get(id);
      const letters = plan ? Math.max(0, Math.floor((now - plan.from) * plan.speed)) : full.length;
      const shown = full.slice(0, letters);
      if (text.text !== shown) text.setText(shown);
    }
  }

  /** The last fact, said as the last line writes itself. Its words stand where the help line does. */
  private sayLast(): Narrator {
    const line = this.add
      .text(GAME_WIDTH / 2, HELP_Y, '', textStyle(28, COLORS.paper))
      .setOrigin(0.5)
      .setAlpha(0);
    const narrator = new Narrator(
      () => ({
        narrate: (text, alpha) => {
          if (text !== null && text !== line.text) line.setText(text);
          line.setAlpha(text === null ? 0 : alpha);
          this.lastSaid = text === null && !narrator.busy;
        },
        placeName: () => {},
      }),
      new Set(),
      new Set(),
    );
    narrator.fact('howYoung');
    return narrator;
  }

  // What each page holds.

  private counts(): Record<JournalPage, number> {
    return {
      discoveries: this.discoveries().length,
      coast: coastKnown(isFree(this.life), this.life.discoveries) ? MAP_PLACES.length : 0,
      companions: this.companions().length,
      body: BODY_PARTS.length,
      do: FIELD_NOTES.length,
      feel: this.cardCount('feel'),
      wild: this.cardCount('wild'),
      humans: this.cardCount('humans'),
      lives: this.onFarm || this.life.discoveries.has('place.tank') ? LIFE_LINES.length : 0,
      challenges: this.challengeLines().length,
      achievements: ACHIEVEMENTS.length,
    };
  }

  private entryIds(page: JournalPage): string[] {
    switch (page) {
      case 'discoveries':
        return this.discoveries().map((one) => one.id);
      case 'coast':
        return [...MAP_PLACES];
      case 'companions':
        return this.companions();
      case 'body':
        return BODY_PARTS.map((part) => part.id);
      case 'do':
        return FIELD_NOTES.map((one) => one.id);
      case 'feel':
      case 'wild':
      case 'humans': {
        // A question is its card's id after a question mark.
        const { found, questions } = this.cardEntries(page);
        return [...found, ...questions.map((id) => `?${id}`)];
      }
      case 'lives':
        return LIFE_LINES.map((line) => line.id);
      case 'challenges':
        return this.challengeLines().map((line) => line.id);
      case 'achievements':
        return ACHIEVEMENTS.map((one) => one.id);
    }
  }

  /** The companions in the order of doc 11. Only those met have a name. */
  private companions(): string[] {
    return COMPANION_IDS.filter((id) => companionMet(id, this.life));
  }

  /** The cards of a page in the order they were unlocked. */
  private cards(page: CardPage): string[] {
    return [...this.life.cards].filter((id) =>
      CARDS.some((card) => card.id === id && card.page === page),
    );
  }

  /** The cards a page can show in this life, in their own order. */
  private cardsOf(page: CardPage): string[] {
    return CARDS.filter((card) => card.page === page && (card.released || this.unreleased)).map(
      (card) => card.id,
    );
  }

  /** The cards found, then the questions of the rest (T129). */
  private cardEntries(page: CardPage): CardEntries {
    return cardEntries(page, this.cards(page), this.cardsOf(page));
  }

  private cardCount(page: CardPage): number {
    const { found, questions } = this.cardEntries(page);
    return found.length + questions.length;
  }

  private challengeLines(): ChallengeLine[] {
    return challengeLines(
      PROGRESS_DEFS,
      this.progress,
      chaptersReached(PROGRESS_DEFS, this.life),
      this.life.pinned,
    );
  }

  /** The lines of "Two lives", from the cards found (T194). */
  private lifeRows(): LifeRow[] {
    return lifeRows(LIFE_LINES, this.life.cards, this.seen);
  }

  /** The places of "The coast", and what was found in each (T235). */
  private mapEntries(): MapEntry<MapPlace>[] {
    return mapEntries(MAP_PLACES, findsIn, this.life.discoveries);
  }

  /** On "The coast", "Your body", "What shrimp do" and "Two lives": whether an entry is inked (T130, T131, T194, T235). */
  private inked(page: JournalPage, id: string): boolean {
    if (page === 'coast') return this.mapEntries().some((one) => one.place === id && one.reached);
    if (page === 'lives') return this.lifeRows().some((row) => row.id === id && row.filled);
    const entry =
      page === 'body'
        ? BODY_PARTS.find((part) => part.id === id)
        : page === 'do'
          ? FIELD_NOTES.find((one) => one.id === id)
          : undefined;
    return entry !== undefined && this.progress.meets(entry.when);
  }

  /** The marks of what is inked on "Your body" and "What shrimp do", for the dots. */
  private inkedMarks(): string[] {
    return [
      ...BODY_PARTS.filter((part) => this.progress.meets(part.when)).map((part) => `b:${part.id}`),
      ...FIELD_NOTES.filter((one) => this.progress.meets(one.when)).map((one) => `n:${one.id}`),
    ];
  }

  private isNew(page: JournalPage, id: string): boolean {
    if (page === 'body' || page === 'do') {
      return this.inked(page, id) && !this.seen.has(`${page === 'body' ? 'b' : 'n'}:${id}`);
    }
    if (page === 'lives') return this.lifeRows().some((row) => row.id === id && row.fresh);
    const cards = isCardPage(page);
    const mark =
      page === 'discoveries'
        ? `d:${id}`
        : cards
          ? `c:${id}`
          : page === 'achievements'
            ? `a:${id}`
            : null;
    if (!mark) return false;
    const unlocked =
      page === 'discoveries'
        ? this.life.discoveries.has(id)
        : cards
          ? this.life.cards.has(id)
          : this.life.achievements.has(id);
    return unlocked && !this.seen.has(mark);
  }

  // Drawing.

  private drawBook(): void {
    const book = this.add.graphics();
    book.fillStyle(0x000000, 0.25);
    book.fillRoundedRect(
      BOOK.left + 8,
      BOOK.top + 12,
      BOOK.right - BOOK.left,
      BOOK.bottom - BOOK.top,
      18,
    );
    book.fillStyle(TINTS.paper, 1);
    book.fillRoundedRect(BOOK.left, BOOK.top, BOOK.right - BOOK.left, BOOK.bottom - BOOK.top, 18);
    // The spine: a soft shadow down the middle.
    for (let step = 0; step < 12; step++) {
      const alpha = 0.012 * (12 - step);
      book.fillStyle(0x6b5a3a, alpha);
      book.fillRect(960 - step * 2, BOOK.top, 2, BOOK.bottom - BOOK.top);
      book.fillRect(960 + step * 2, BOOK.top, 2, BOOK.bottom - BOOK.top);
    }
    // A faint pencil frame round each page.
    book.lineStyle(1.5, PENCIL, 0.12);
    book.strokeRect(LEFT.left, LEFT.top, LEFT.right - LEFT.left, LEFT.bottom - LEFT.top);
    book.strokeRect(RIGHT.left, RIGHT.top, RIGHT.right - RIGHT.left, RIGHT.bottom - RIGHT.top);
  }

  private keep<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.drawn.push(object);
    return object;
  }

  private render(): void {
    for (const object of this.drawn) object.destroy();
    this.drawn = [];
    this.inking = [];
    this.wet = [];
    this.turned++;
    this.drawTabs();
    switch (this.cursor.page) {
      case 'discoveries':
        this.drawDiscoveries();
        break;
      case 'coast':
        this.drawCoast();
        break;
      case 'companions':
        this.drawCompanions();
        break;
      case 'body':
        this.drawBody();
        break;
      case 'do':
        this.drawDo();
        break;
      case 'feel':
      case 'wild':
      case 'humans':
        this.drawCards(this.cursor.page);
        break;
      case 'lives':
        this.drawLives();
        break;
      case 'challenges':
        this.drawChallenges();
        break;
      case 'achievements':
        this.drawAchievements();
        break;
    }
  }

  private drawTabs(): void {
    const pages = journalPages(this.counts());
    const h = Math.min(TAB.h, (TAB_ROOM - (pages.length - 1) * TAB.gap) / pages.length);
    pages.forEach((page, index) => {
      const y = TAB.top + index * (h + TAB.gap);
      const chosen = page === this.cursor.page;
      const tab = this.keep(this.add.graphics());
      tab.fillStyle(chosen ? TINTS.paper : PAPER_SHADE, 1);
      // The chosen tab joins the page it opens.
      const from = chosen ? TAB.x - 24 : TAB.x;
      tab.fillRoundedRect(from, y, TAB.x + TAB.w - from, h, { tl: 0, tr: 14, br: 14, bl: 0 });
      tab.lineStyle(1.5, PENCIL, chosen ? 0.3 : 0.18);
      tab.strokeRoundedRect(TAB.x, y, TAB.w, h, { tl: 0, tr: 14, br: 14, bl: 0 });
      const icon = this.keep(
        this.add
          .image(TAB.x + TAB.w / 2, y + h / 2, ensureTexture(this, `icon.tab.${page}`))
          .setDisplaySize(TAB.icon, TAB.icon)
          .setAlpha(chosen ? 1 : 0.55),
      );
      icon.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.cursor = { page, index: 0 };
        this.render();
      });
    });
    this.title = this.keep(
      this.add.text(
        LEFT.left + INNER,
        LEFT.top + 24,
        t(`journal.tab.${this.cursor.page}`),
        textStyle(44, COLORS.ink, FONTS.title),
      ),
    );
  }

  /** The count at the top right of the left page. */
  /** The count at the top right of the left page, or under a title too long to share its line. */
  private count(text: string): void {
    const count = this.keep(
      this.add
        .text(LEFT.right - INNER, LEFT.top + 50, text, textStyle(26, COLORS.ink))
        .setOrigin(1, 0.5)
        .setAlpha(0.7),
    );
    const titleEnd = (this.title?.x ?? 0) + (this.title?.width ?? 0);
    if (titleEnd + 24 > count.x - count.width) count.setY(LEFT.top + 98);
  }

  /**
   * Lays rows down the left page from the first one shown, moving it so the
   * chosen entry is on the paper. Returns the y of each row drawn.
   */
  private layRows(rows: readonly Row[], chosen: number): { row: Row; y: number }[] {
    const room = LIST_BOTTOM - LIST_TOP;
    const rowOf = rows.findIndex((row) => row.entries?.includes(chosen));
    let first = Math.min(this.scroll[this.cursor.page], Math.max(0, rowOf));
    // Keep a heading with the first row under it.
    if (first > 0 && rows[first - 1]?.heading !== undefined && rowOf === first) first -= 1;
    const fits = (from: number) => {
      let height = 0;
      for (let index = from; index <= rowOf; index++) height += rows[index]?.height ?? 0;
      return height <= room;
    };
    while (rowOf >= 0 && !fits(first)) first++;
    this.scroll[this.cursor.page] = first;
    const laid: { row: Row; y: number }[] = [];
    let y = LIST_TOP;
    for (let index = first; index < rows.length; index++) {
      const row = rows[index] as Row;
      if (y + row.height > LIST_BOTTOM + 1) break;
      laid.push({ row, y });
      y += row.height;
    }
    // Never leave a heading alone at the foot of the page.
    if (laid.length > 1 && laid[laid.length - 1]?.row.heading !== undefined) laid.pop();
    return laid;
  }

  /** A soft wash behind the chosen entry, as if pencilled round. */
  private ring(x: number, y: number, w: number, h: number): void {
    const ring = this.keep(this.add.graphics());
    ring.fillStyle(WASH, 0.6);
    ring.fillRoundedRect(x, y, w, h, 12);
    ring.lineStyle(2, PENCIL, 0.55);
    ring.strokeRoundedRect(x, y, w, h, 12);
  }

  private dot(x: number, y: number): void {
    this.keep(this.add.circle(x, y, 7, NEW_DOT, 1));
  }

  /**
   * Lays a picture once its painted file is there: now if it is, or if it has
   * none, and otherwise when it comes, unless the page has been turned (T345).
   */
  private whenThere(name: string, lay: (late: boolean) => void): void {
    const painted = PAINTED_FILES.includes(name) && !this.missing.has(name) && !drawnRequested();
    if (!painted || this.textures.exists(name)) {
      lay(false);
      return;
    }
    const page = this.turned;
    void bringPainted(this, name, paintedFile(name)).then((came) => {
      if (!came) this.missing.add(name);
      if (page === this.turned && this.scene.isActive()) lay(true);
    });
  }

  /** What comes late comes up out of the paper. */
  private comeUp(image: Phaser.GameObjects.Image): void {
    this.tweens.add({
      targets: image,
      alpha: { from: 0, to: image.alpha },
      duration: MAP.wet * 1000,
    });
  }

  /** A picture fitted into a box, faint when not found yet. One not found stays as drawn by code. */
  private picture(
    name: string | null,
    x: number,
    y: number,
    box: number,
    found: boolean,
    faint = 0.12,
  ): void {
    const wanted = name ?? 'icon.type.find';
    const lay = (late: boolean): void => {
      const image = this.keep(this.add.image(x, y, ensureTexture(this, wanted)));
      const scale = Math.min(box / image.width, box / image.height);
      image.setScale(scale);
      if (!found) image.setTint(PENCIL).setAlpha(faint);
      if (late) this.comeUp(image);
    };
    if (found) this.whenThere(wanted, lay);
    else lay(false);
  }

  private chooseOnClick(object: Phaser.GameObjects.GameObject, index: number, then?: () => void) {
    (object as Phaser.GameObjects.Zone)
      .setInteractive({ useHandCursor: true })
      .on('pointerdown', () => {
        if (this.cursor.index === index && then) then();
        this.cursor = { page: this.cursor.page, index };
        this.render();
      });
  }

  /** Text on the right page, wrapped to its width. Returns the y under it. */
  private write(
    text: string,
    y: number,
    size: number,
    alpha = 1,
    font: string = FONTS.text,
  ): number {
    const style = {
      ...textStyle(size, COLORS.ink, font),
      align: 'center',
      wordWrap: { width: TEXT_WIDTH, useAdvancedWrap: true },
      lineSpacing: size === 26 ? 12 : 6,
    };
    const shown = this.keep(
      this.add.text(RIGHT_X, y, text, style).setOrigin(0.5, 0).setAlpha(alpha),
    );
    return y + shown.height;
  }

  /** What the page lists: the coast's finds join in the free life (T221). */
  private discoveries(): readonly DiscoveryEntry[] {
    return listedDiscoveries(isFree(this.life), this.life.discoveries);
  }

  private drawDiscoveries(): void {
    const all = this.discoveries();
    const found = all.filter((one) => this.life.discoveries.has(one.id)).length;
    this.count(t('journal.count', { found, total: all.length }));
    const rows: Row[] = [];
    for (const group of DISCOVERY_GROUPS) {
      rows.push({ height: 52, heading: t(`journal.group.${group}`) });
      const ids = all
        .map((one, index) => ({ one, index }))
        .filter((entry) => entry.one.group === group);
      for (let at = 0; at < ids.length; at += 4) {
        rows.push({ height: 130, entries: ids.slice(at, at + 4).map((entry) => entry.index) });
      }
    }
    const cell = (LEFT.right - LEFT.left - 2 * INNER) / 4;
    for (const { row, y } of this.layRows(rows, this.cursor.index)) {
      if (row.heading !== undefined) {
        this.keep(
          this.add
            .text(LEFT.left + INNER, y + 30, row.heading, textStyle(24, COLORS.ink))
            .setOrigin(0, 0.5)
            .setAlpha(0.7),
        );
        continue;
      }
      (row.entries ?? []).forEach((index, column) => {
        const entry = all[index] as DiscoveryEntry;
        const x = LEFT.left + INNER + cell * column + cell / 2;
        const middle = y + 62;
        if (index === this.cursor.index) this.ring(x - cell / 2 + 6, y + 6, cell - 12, 116);
        this.picture(entry.image, x, middle, 92, this.life.discoveries.has(entry.id));
        if (this.isNew('discoveries', entry.id)) this.dot(x + cell / 2 - 20, y + 20);
        this.chooseOnClick(this.keep(this.add.zone(x, middle, cell, 124)), index);
      });
    }
    const chosen = all[this.cursor.index];
    if (!chosen) return;
    const known = this.life.discoveries.has(chosen.id);
    const wash = this.keep(this.add.graphics());
    if (known) {
      wash.fillStyle(WASH, 0.55);
      wash.fillCircle(RIGHT_X + 10, 420, 200);
    }
    this.picture(chosen.image, RIGHT_X, 410, 360, known);
    if (!known) {
      this.write(t('journal.notYet'), 680, 26, 0.7);
      return;
    }
    let y = this.write(t(`name.${chosen.id}`), NAME_Y, 34, 1, FONTS.title);
    if (chosen.note) y = this.write(t(`note.${chosen.id}`), y + 20, 26);
    const where =
      chosen.group === 'places' ? null : whereFrom(this.life, 'foundIn', chosen.id, AREA_IDS);
    if (where) {
      const place = t('journal.where', { place: t(`name.place.${where}`) });
      y = this.write(place, y + (chosen.note ? 16 : 24), 26, chosen.note ? 0.85 : 1);
    }
    if (!chosen.note) return;
    const source = chosen.note.map((key) => t(`source.${key}`)).join('; ');
    this.write(t('journal.source', { source }), y + 16, 20, 0.7);
  }

  /**
   * "The coast" (doc 12; T235): the places as they lie, sea to the left and
   * land to the right. One not reached yet is bare paper in a pencil line.
   * Nothing marks where the shrimp is: it is a record, not a guide.
   */
  private drawCoast(): void {
    const entries = this.mapEntries();
    const reached = entries.filter((one) => one.reached).length;
    this.count(t('journal.count', { found: reached, total: entries.length }));
    const cell = (LEFT.right - LEFT.left - 2 * INNER) / COAST_ROWS[0].length;
    const tall = MAP.width * 1.5;
    COAST_ROWS.forEach((row, line) => {
      row.forEach((place, column) => {
        const index = MAP_PLACES.indexOf(place);
        const entry = entries[index];
        if (!entry) return;
        const x = LEFT.left + INNER + cell * (column + 0.5);
        const y = MAP.top + line * MAP.row + tall / 2;
        if (index === this.cursor.index) this.ring(x - cell / 2, y - tall / 2 - 8, cell, tall + 58);
        this.watercolour(entry, x, y, MAP.width);
        if (entry.reached) {
          const { found, total } = entry;
          this.keep(
            this.add
              .text(
                x,
                y + tall / 2 + 26,
                t('journal.count', { found, total }),
                textStyle(22, COLORS.ink),
              )
              .setOrigin(0.5)
              .setAlpha(0.75),
          );
        }
        this.chooseOnClick(this.keep(this.add.zone(x, y + 20, cell, tall + 50)), index);
      });
    });
    const chosen = entries[this.cursor.index];
    if (!chosen) return;
    const large = MAP.large;
    this.watercolour(chosen, RIGHT_X, large.top + large.width * 0.75, large.width);
    if (!chosen.reached) {
      this.write(t('journal.notYet'), MAP.finds.top, 26, 0.7);
      return;
    }
    this.write(t(`name.place.${chosen.place}`), RIGHT.top + 26, 34, 1, FONTS.title);
    // What it holds, as small drawings: inked once found, in pencil before.
    const finds = findsIn(chosen.place);
    const { top, across, row, step, box, faint } = MAP.finds;
    finds.forEach((one, at) => {
      const line = Math.floor(at / across);
      const inLine = Math.min(across, finds.length - line * across);
      const x = RIGHT_X + ((at % across) - (inLine - 1) / 2) * step;
      const known = this.life.discoveries.has(one.id);
      this.picture(one.image, x, top + (line + 0.5) * row, box, known, faint);
    });
  }

  /** A place's watercolour, or its pencil line. One that has to be drawn by code waits its turn. */
  private watercolour(entry: MapEntry<MapPlace>, x: number, y: number, width: number): void {
    if (!entry.reached) {
      const line = this.keep(this.add.graphics());
      line.lineStyle(2, PENCIL, 0.28);
      line.strokeRoundedRect(
        x - width / 2 + 3,
        y - width * 0.75 + 3,
        width - 6,
        width * 1.5 - 6,
        8,
      );
      return;
    }
    const one = { place: entry.place, x, y, width };
    const name = `map.${entry.place}`;
    this.whenThere(name, (late) => {
      if (this.textures.exists(name)) {
        const image = this.layWatercolour(one);
        if (late) this.comeUp(image);
      }
      // The chosen one is seen first, so it is painted first.
      else if (width === MAP.large.width) this.wet.unshift(one);
      else this.wet.push(one);
    });
  }

  private layWatercolour({ place, x, y, width }: JournalScene['wet'][number]) {
    const image = this.keep(this.add.image(x, y, ensureTexture(this, `map.${place}`)));
    return image.setDisplaySize(width, width * 1.5);
  }

  private paintOne(): void {
    const next = this.wet.shift();
    if (!next) return;
    this.comeUp(this.layWatercolour(next));
  }

  /**
   * "Your body" (doc 18; T131): the drawing, each part faint until it has
   * been used, then inked. The chosen part has a wash behind it. The right
   * page says what it is, how it was used, and the card that goes with it.
   */
  private drawBody(): void {
    const used = BODY_PARTS.filter((part) => this.progress.meets(part.when)).length;
    this.count(t('journal.count', { found: used, total: BODY_PARTS.length }));
    const chosen = BODY_PARTS[this.cursor.index];
    const anchorOf = (id: string) => BODY_LAYERS[id]?.anchor ?? { x: 0, y: 0 };
    if (chosen) {
      const at = anchorOf(chosen.id);
      this.keep(this.add.circle(BODY_LEFT + at.x, BODY_TOP + at.y, 34, WASH, 0.9));
    }
    BODY_PARTS.forEach((part, index) => {
      const layer = BODY_LAYERS[part.id];
      if (!layer) return;
      const inked = this.progress.meets(part.when);
      const image = this.keep(
        this.add
          .image(BODY_LEFT + layer.x, BODY_TOP + layer.y, ensureTexture(this, `body.${part.id}`))
          .setOrigin(0, 0),
      );
      if (!inked) image.setTint(PENCIL).setAlpha(index === this.cursor.index ? 0.5 : 0.2);
      const at = anchorOf(part.id);
      if (this.isNew('body', part.id)) this.dot(BODY_LEFT + at.x + 20, BODY_TOP + at.y - 20);
      this.chooseOnClick(
        this.keep(this.add.zone(BODY_LEFT + at.x, BODY_TOP + at.y, 44, 44)),
        index,
      );
    });
    if (!chosen) return;
    const inked = this.progress.meets(chosen.when);
    const name = t(`body.${chosen.id}.name`);
    let y = this.write(name, RIGHT.top + 80, 34, inked ? 1 : QUESTION.alpha, FONTS.title);
    if (!inked) {
      this.write(t('journal.notUsed'), y + 36, 26, 0.7);
      return;
    }
    y = this.write(t(`body.${chosen.id}.note`), y + 36, 26);
    y = this.write(t(`body.${chosen.id}.how`), y + 30, 26, 0.85);
    const source = chosen.sources.map((key) => t(`source.${key}`)).join('; ');
    y = this.write(t('journal.source', { source }), y + 30, 20, 0.7);
    if (chosen.card) this.cardLink(chosen.card, y + 44);
  }

  /**
   * "What shrimp do" (doc 18; T130): the behaviours by group, each with its
   * small figure, in pencil until the shrimp does it or sees another do it.
   */
  private drawDo(): void {
    const done = FIELD_NOTES.filter((one) => this.progress.meets(one.when)).length;
    this.count(t('journal.count', { found: done, total: FIELD_NOTES.length }));
    const rows: Row[] = [];
    for (const group of NOTE_GROUPS) {
      rows.push({ height: 46, heading: t(`do.group.${group}`) });
      FIELD_NOTES.forEach((one, index) => {
        if (one.group === group) rows.push({ height: 58, entries: [index] });
      });
    }
    const width = LEFT.right - LEFT.left - 2 * INNER;
    for (const { row, y } of this.layRows(rows, this.cursor.index)) {
      if (row.heading !== undefined) {
        this.keep(
          this.add
            .text(LEFT.left + INNER, y + 26, row.heading, textStyle(22, COLORS.ink))
            .setOrigin(0, 0.5)
            .setAlpha(0.7),
        );
        continue;
      }
      const index = row.entries?.[0] ?? 0;
      const note = FIELD_NOTES[index];
      if (!note) continue;
      const inked = this.progress.meets(note.when);
      const chosen = index === this.cursor.index;
      const middle = y + 29;
      if (chosen) this.ring(LEFT.left + INNER, y + 3, width, 52);
      this.picture(`icon.do.${note.id}`, LEFT.left + INNER + 36, middle, 48, inked, FIGURE_FAINT);
      const alpha = inked ? 1 : chosen ? QUESTION.chosen : QUESTION.alpha;
      this.keep(
        this.add
          .text(LEFT.left + INNER + 76, middle, t(`do.${note.id}`), textStyle(24, COLORS.ink))
          .setOrigin(0, 0.5)
          .setAlpha(alpha),
      );
      if (this.isNew('do', note.id)) this.dot(LEFT.right - INNER - 20, middle);
      const zone = this.add.zone((LEFT.left + LEFT.right) / 2, middle, LEFT.right - LEFT.left, 54);
      this.chooseOnClick(this.keep(zone), index);
    }
    const chosen = FIELD_NOTES[this.cursor.index];
    if (!chosen) return;
    const inked = this.progress.meets(chosen.when);
    if (inked) {
      const wash = this.keep(this.add.graphics());
      wash.fillStyle(WASH, 0.55);
      wash.fillCircle(RIGHT_X + 10, 380, 170);
    }
    this.picture(`icon.do.${chosen.id}`, RIGHT_X, 370, 260, inked, FIGURE_FAINT);
    let y = this.write(t(`do.${chosen.id}`), 600, 34, inked ? 1 : QUESTION.alpha, FONTS.title);
    y = this.write(
      inked ? this.noteWhere(chosen.id) : t('journal.notDone'),
      y + 24,
      26,
      inked ? 0.85 : 0.7,
    );
    if (chosen.card) this.cardLink(chosen.card, y + 44);
  }

  /** Where a behaviour was first done, or else first seen. */
  private noteWhere(id: string): string {
    const did = whereFrom(this.life, 'didIn', id, AREA_IDS);
    if (did) return t('journal.didIn', { place: t(`name.place.${did}`) });
    const saw = whereFrom(this.life, 'sawIn', id, AREA_IDS);
    if (saw) return t('journal.sawIn', { place: t(`name.place.${saw}`) });
    return t('journal.done');
  }

  /** The card that goes with an entry: its title once found, or else its question, in pencil. */
  private cardLink(card: string, y: number): void {
    if (this.life.cards.has(card)) {
      this.write(t('journal.inCarnet', { name: t(`card.${card}.name`) }), y, 24, 0.85);
    } else {
      this.write(t(`card.${card}.question`), y, 24, QUESTION.alpha);
    }
  }

  private drawCompanions(): void {
    const met = this.companions();
    this.count(t('journal.count', { found: met.length, total: COMPANION_IDS.length }));
    if (met.length === 0) {
      this.write(t('journal.noCompanion'), 500, 26, 0.7);
      return;
    }
    met.forEach((id, index) => {
      const y = LIST_TOP + 20 + index * 200;
      if (index === this.cursor.index)
        this.ring(LEFT.left + INNER, y, LEFT.right - LEFT.left - 2 * INNER, 180);
      this.picture(`icon.companion.${id}`, LEFT.left + 130, y + 90, 150, true);
      this.keep(
        this.add
          .text(
            LEFT.left + 240,
            y + 90,
            t(`companion.${id}.name`),
            textStyle(34, COLORS.ink, FONTS.title),
          )
          .setOrigin(0, 0.5),
      );
      const zone = this.add.zone((LEFT.left + LEFT.right) / 2, y + 90, LEFT.right - LEFT.left, 180);
      this.chooseOnClick(this.keep(zone), index);
    });
    const id = met[this.cursor.index] as CompanionId | undefined;
    if (!id) return;
    this.picture(`icon.companion.${id}`, RIGHT_X, 290, 230, true);
    this.write(t(`companion.${id}.name`), 420, 34, 1, FONTS.title);
    // Four stamps: those reached inked, the rest in pencil. No bar (doc 12).
    const stage = STAGES.indexOf(stageOf(this.life.bonds[id] ?? 0, PROGRESS_DEFS.bondStages));
    STAGES.forEach((name, index) => {
      const x = RIGHT_X + (index - 1.5) * 130;
      const stamp = this.keep(this.add.image(x, 540, ensureTexture(this, `icon.bond.${name}`)));
      stamp.setDisplaySize(80, 80);
      if (index > stage) stamp.setTint(PENCIL).setAlpha(0.25);
      this.keep(
        this.add
          .text(x, 600, t(`bond.${name}`), textStyle(20, COLORS.ink))
          .setOrigin(0.5, 0)
          .setAlpha(index > stage ? 0.45 : 0.85),
      );
    });
    let y = 660;
    for (const line of companionLines(id, this.life, PROGRESS_DEFS.bondStages, AREA_IDS)) {
      y = this.write(this.companionText(id, line), y, 26) + 10;
    }
  }

  private companionText(id: CompanionId, line: CompanionLine): string {
    switch (line.line) {
      case 'look':
      case 'way':
      case 'more':
        return t(`companion.${id}.${line.line}`);
      case 'met':
        return t('companion.met', { place: t(`name.place.${line.area}`) });
      case 'favourite':
        return t('companion.favourite', { food: t(`name.food.${COMPANIONS[id].favourite}`) });
      case 'fled':
        return t('companion.memory.fled', { threat: t(`companion.memory.threat.${line.threat}`) });
      case 'yourMolt':
      case 'herMolt':
        return t(`companion.memory.${line.line}`);
    }
  }

  private drawCards(page: CardPage): void {
    const { found, questions } = this.cardEntries(page);
    const remaining = Math.max(0, this.cardsOf(page).length - found.length);
    if (remaining > 0) this.count(t('journal.remaining', { n: remaining }));
    // A question is written in pencil, wrapped, and its row is as tall as it is.
    const width = LEFT.right - LEFT.left - 2 * INNER - 48;
    const asked = questions.map((id) =>
      this.add
        .text(LEFT.left + INNER + 24, 0, t(`card.${id}.question`), {
          ...textStyle(QUESTION.size, COLORS.ink),
          wordWrap: { width, useAdvancedWrap: true },
          lineSpacing: 4,
        })
        .setOrigin(0, 0.5)
        .setAlpha(QUESTION.alpha)
        .setVisible(false),
    );
    const rows: Row[] = [
      ...found.map((_, index) => ({ height: 64, entries: [index] })),
      ...asked.map((text, at) => ({
        height: Math.max(64, Math.ceil(text.height) + 34),
        entries: [found.length + at],
      })),
    ];
    for (const { row, y } of this.layRows(rows, this.cursor.index)) {
      const index = row.entries?.[0] ?? 0;
      const middle = y + row.height / 2;
      if (index === this.cursor.index)
        this.ring(LEFT.left + INNER, y + 4, LEFT.right - LEFT.left - 2 * INNER, row.height - 8);
      const question = asked[index - found.length];
      if (question) {
        // Made before the wash, so brought over it. Darker when chosen, to read on it.
        const alpha = index === this.cursor.index ? QUESTION.chosen : QUESTION.alpha;
        this.children.bringToTop(question);
        this.keep(question.setY(middle).setAlpha(alpha).setVisible(true));
      } else {
        const id = found[index] as string;
        this.keep(
          this.add
            .text(LEFT.left + INNER + 24, middle, t(`card.${id}.name`), textStyle(28, COLORS.ink))
            .setOrigin(0, 0.5),
        );
        if (this.isNew(page, id)) this.dot(LEFT.right - INNER - 20, middle);
      }
      const zone = this.add.zone(
        (LEFT.left + LEFT.right) / 2,
        middle,
        LEFT.right - LEFT.left,
        row.height - 4,
      );
      this.chooseOnClick(this.keep(zone), index);
    }
    for (const text of asked) if (!text.visible) text.destroy();

    const id = found[this.cursor.index];
    const card = CARDS.find((one) => one.id === id);
    if (!id || !card) {
      // A question: written in pencil on the right page too, and not found yet.
      const ask = questions[this.cursor.index - found.length];
      if (!ask) return;
      const y = this.write(t(`card.${ask}.question`), RIGHT.top + 80, 34, QUESTION.alpha);
      this.write(t('journal.notYet'), y + 36, 26, 0.7);
      return;
    }
    let y = this.write(t(`card.${id}.name`), RIGHT.top + 80, 34, 1, FONTS.title);
    y = this.write(t(`card.${id}.text`), y + 36, 26);
    const source = card.sources.map((key) => t(`source.${key}`)).join('; ');
    this.write(t('journal.source', { source }), y + 36, 20, 0.7);
  }

  /**
   * "Two lives" (doc 12; D50, T194): what a shrimp does in the wild on the
   * left page, the same on a farm on the right one. The wild side is always
   * written. The farm's is a question in pencil until the player has tried it
   * there. The sources of the chosen line stand at the foot, each side's own.
   */
  private drawLives(): void {
    const rows = this.lifeRows();
    const left = LEFT.left + INNER;
    const right = RIGHT.left + INNER;
    // The two headings stand on either side of the spine.
    const heading = (x: number, side: 'wild' | 'farm') =>
      this.keep(
        this.add
          .text(x, TWO.heading, t(`lives.${side}`), textStyle(30, COLORS.ink, FONTS.title))
          .setOrigin(side === 'wild' ? 1 : 0, 0.5)
          .setAlpha(0.8),
      );
    heading(LEFT.right - INNER, 'wild');
    heading(right, 'farm');
    this.keep(
      this.add
        .text(
          RIGHT.right - INNER,
          TWO.heading,
          t('journal.count', {
            found: rows.filter((row) => row.filled).length,
            total: rows.length,
          }),
          textStyle(24, COLORS.ink),
        )
        .setOrigin(1, 0.5)
        .setAlpha(0.7),
    );
    const paragraph = (x: number, text: string, width: number, alpha = 1) =>
      this.keep(
        this.add
          .text(x, 0, text, {
            ...textStyle(TWO.size, COLORS.ink),
            wordWrap: { width, useAdvancedWrap: true },
          })
          .setAlpha(alpha),
      );
    // Written first, to know how tall each row is; what is left over is shared out.
    const written = LIFE_LINES.map((line, index) => {
      const chosen = index === this.cursor.index;
      const filled = rows[index]?.filled === true;
      const wild = paragraph(
        left + TWO.text,
        t(`lives.${line.id}.wild`),
        LEFT.right - INNER - left - TWO.text,
      );
      const farm = paragraph(
        right,
        t(filled ? `lives.${line.id}.farm` : (line.question ?? `card.${line.card}.question`)),
        RIGHT.right - INNER - right,
        filled ? 1 : chosen ? QUESTION.chosen : QUESTION.alpha,
      );
      return { line, wild, farm, height: Math.max(TWO.name + wild.height, farm.height) };
    });
    const room = TWO.foot - TWO.top;
    const spare = (room - written.reduce((sum, one) => sum + one.height, 0)) / written.length;
    const rules = this.keep(this.add.graphics());
    rules.lineStyle(1.5, PENCIL, 0.14);
    let y = TWO.top;
    written.forEach(({ line, wild, farm, height }, index) => {
      const row = rows[index];
      const tall = height + spare;
      const middle = y + tall / 2;
      if (index === this.cursor.index) {
        const width = LEFT.right - LEFT.left - INNER;
        this.ring(LEFT.left + INNER / 2, y + 1, width, tall - 2);
        this.ring(RIGHT.left + INNER / 2, y + 1, width, tall - 2);
      } else if (index > 0 && index - 1 !== this.cursor.index) {
        rules.lineBetween(left, y, LEFT.right - INNER, y);
        rules.lineBetween(right, y, RIGHT.right - INNER, y);
      }
      this.picture(`icon.do.${line.figure}`, left + 34, middle, TWO.figure, true);
      const name = t(`lives.${line.id}.name`);
      const top = y + (tall - TWO.name - wild.height) / 2;
      this.keep(
        this.add.text(left + TWO.text, top, name, textStyle(TWO.size, COLORS.ink, FONTS.title)),
      );
      wild.setY(top + TWO.name);
      farm.setY(middle - farm.height / 2);
      // Made before the wash of the chosen row, so brought over it.
      for (const text of [wild, farm]) this.children.bringToTop(text);
      if (row?.filled && this.writing.has(row.id)) this.ink(farm, row.id);
      if (row?.fresh && this.from !== 'end') this.dot(RIGHT.right - INNER, y + 18);
      const zone = this.add.zone(
        (LEFT.left + RIGHT.right) / 2,
        middle,
        RIGHT.right - LEFT.left,
        tall,
      );
      this.chooseOnClick(this.keep(zone), index);
      y += tall;
    });
    const line = LIFE_LINES[this.cursor.index];
    if (!line) return;
    const foot = (x: number, keys: readonly string[]) => {
      const source = keys.map((key) => t(`source.${key}`)).join('; ');
      this.keep(
        this.add
          .text(x, TWO.foot, t('journal.source', { source }), {
            ...textStyle(20, COLORS.ink),
            wordWrap: { width: LEFT.right - LEFT.left - 2 * INNER, useAdvancedWrap: true },
          })
          .setAlpha(0.7),
      );
    };
    foot(left, line.wild);
    if (rows[this.cursor.index]?.filled) foot(right, line.farm);
  }

  /** A line that writes itself: cut into its lines first, so that no word jumps to the next one. */
  private ink(text: Phaser.GameObjects.Text, id: string): void {
    const full = text.getWrappedText().join('\n');
    text.setWordWrapWidth(null);
    text.setText('');
    this.inking.push({ text, full, id });
    this.writeOn();
  }

  private drawChallenges(): void {
    const lines = this.challengeLines();
    this.count(
      t('journal.count', { found: lines.filter((line) => line.done).length, total: lines.length }),
    );
    const rows: Row[] = [];
    let chapter = -1;
    lines.forEach((line, index) => {
      if (line.chapter !== chapter) {
        chapter = line.chapter;
        const area = CHAPTERS.find((one) => one.chapter === chapter)?.area ?? 'drift';
        rows.push({ height: 52, heading: t(`name.place.${area}`) });
      }
      rows.push({ height: 60, entries: [index] });
    });
    const width = LEFT.right - LEFT.left - 2 * INNER;
    for (const { row, y } of this.layRows(rows, this.cursor.index)) {
      if (row.heading !== undefined) {
        this.keep(
          this.add
            .text(LEFT.left + INNER, y + 30, row.heading, textStyle(24, COLORS.ink))
            .setOrigin(0, 0.5)
            .setAlpha(0.7),
        );
        continue;
      }
      const index = row.entries?.[0] ?? 0;
      const line = lines[index] as ChallengeLine;
      const middle = y + 30;
      if (index === this.cursor.index) this.ring(LEFT.left + INNER, y + 3, width, 54);
      const type = CHALLENGE_TYPE.get(line.id) ?? 'find';
      this.keep(
        this.add
          .image(LEFT.left + INNER + 30, middle, ensureTexture(this, `icon.type.${type}`))
          .setDisplaySize(40, 40),
      );
      const name = this.keep(
        this.add
          .text(
            LEFT.left + INNER + 64,
            middle,
            t(`challenge.${line.id}.name`),
            textStyle(26, COLORS.ink),
          )
          .setOrigin(0, 0.5),
      );
      this.keep(
        this.add
          .text(
            LEFT.right - INNER - 16,
            middle,
            `${line.value}/${line.target}`,
            textStyle(24, COLORS.ink),
          )
          .setOrigin(1, 0.5)
          .setAlpha(0.75),
      );
      if (line.pinned) this.pin(LEFT.right - INNER - 100, middle);
      // Done: inked through with one pencil stroke.
      if (line.done) {
        const stroke = this.keep(this.add.graphics());
        stroke.lineStyle(2.5, PENCIL, 0.7);
        stroke.lineBetween(name.x - 4, middle + 2, name.x + name.width + 6, middle - 1);
      }
      const zone = this.add.zone((LEFT.left + LEFT.right) / 2, middle, width, 56);
      this.chooseOnClick(this.keep(zone), index, () => this.accept());
    }
    const line = lines[this.cursor.index];
    if (!line) return;
    let y = this.write(t(`challenge.${line.id}.name`), RIGHT.top + 120, 34, 1, FONTS.title);
    y = this.write(t(`challenge.${line.id}.what`), y + 30, 26);
    const where = line.best
      ? t('journal.best', { value: line.value, target: line.target })
      : `${line.value}/${line.target}`;
    y = this.write(where, y + 30, 26, 0.8);
    if (line.pinned) {
      this.pin(RIGHT_X, y + 50);
      this.write(t('line.pinned', { name: t(`challenge.${line.id}.name`) }), y + 80, 22, 0.75);
    }
  }

  /** A small pin mark: a round head and its point, in pencil. */
  private pin(x: number, y: number): void {
    const pin = this.keep(this.add.graphics());
    pin.fillStyle(NEW_DOT, 0.9);
    pin.fillCircle(x, y - 6, 8);
    pin.lineStyle(2.5, PENCIL, 0.8);
    pin.strokeCircle(x, y - 6, 8);
    pin.lineBetween(x, y + 2, x - 4, y + 16);
  }

  private drawAchievements(): void {
    const earned = ACHIEVEMENTS.filter((one) => this.life.achievements.has(one.id)).length;
    this.count(t('journal.count', { found: earned, total: ACHIEVEMENTS.length }));
    const columns = 5;
    const cell = (LEFT.right - LEFT.left - 2 * INNER) / columns;
    const rows: Row[] = [];
    for (let at = 0; at < ACHIEVEMENTS.length; at += columns) {
      rows.push({
        height: 140,
        entries: ACHIEVEMENTS.slice(at, at + columns).map((_, offset) => at + offset),
      });
    }
    for (const { row, y } of this.layRows(rows, this.cursor.index)) {
      (row.entries ?? []).forEach((index, column) => {
        const def = ACHIEVEMENTS[index];
        if (!def) return;
        const x = LEFT.left + INNER + cell * column + cell / 2;
        const middle = y + 70;
        if (index === this.cursor.index) this.ring(x - cell / 2 + 4, y + 6, cell - 8, 128);
        this.stamp(def.id, x, middle, 104);
        if (this.isNew('achievements', def.id)) this.dot(x + cell / 2 - 16, y + 20);
        this.chooseOnClick(this.keep(this.add.zone(x, middle, cell, 132)), index);
      });
    }
    const def = ACHIEVEMENTS[this.cursor.index];
    if (!def) return;
    this.stamp(def.id, RIGHT_X, 360, 300);
    const y = this.write(t(`ach.${def.id}.name`), 560, 34, 1, FONTS.title);
    const shown =
      chaptersReached(PROGRESS_DEFS, this.life).has(def.chapter) ||
      this.life.achievements.has(def.id);
    this.write(shown ? t(`ach.${def.id}.how`) : t('journal.later'), y + 30, 26, 0.85);
  }

  /** A stamp, inked and washed when earned; a faint pencil circle when not. */
  private stamp(id: string, x: number, y: number, size: number): void {
    if (this.life.achievements.has(id)) {
      this.keep(
        this.add.image(x, y, ensureTexture(this, `icon.ach.${id}`)).setDisplaySize(size, size),
      );
      return;
    }
    const circle = this.keep(this.add.graphics());
    circle.lineStyle(2, PENCIL, 0.25);
    circle.strokeCircle(x, y, size * 0.46);
  }
}
