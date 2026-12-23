import { app } from '../app';
import type { EventBus } from '../core/events';
import type { GameEvents } from '../core/gameEvents';
import { Progress, type ProgressEvent, type ProgressNews } from '../core/progress/Progress';
import { SmallLines, type SmallLine } from '../core/progress/SmallLines';
import type { Life } from '../core/progress/life';
import type { PlaceId } from '../core/world/kinds';
import { CHALLENGES } from '../data/challenges';
import { CARDS } from '../data/journal';
import { PROGRESS_DEFS } from '../data/progress';
import { SMALL_LINE } from '../data/tuning';
import { debugState } from '../debug';
import { i18n, t } from '../i18n';

const PLAYER = 'player';

export interface KeeperOptions {
  /** The shrimp has just arrived in this place, rather than coming back to it from a save. */
  arrived: boolean;
  /** With `?debug`, cards still to check unlock too. */
  author: boolean;
  /** Marks something found that has no place to be found at, such as the first other shrimp. */
  find: (id: string) => void;
  /** A small line has come: ring its bells. */
  ring?: (bells: 1 | 2) => void;
  /**
   * The other life (doc 18, level 4): nothing is counted and no small line
   * shows. Its own cards come by themselves, their facts said (T154, T155).
   */
  otherLife?: boolean;
}

/** What the small line and the save need to show over play. */
export interface HudLines {
  smallLine(line: SmallLine | null, alpha: number): void;
}

/**
 * Counts what the game does toward challenges, achievements and cards
 * (doc 12), tells the other systems what changed, and queues the small
 * lines at the top right. One for each scene that plays a place.
 */
export class ProgressKeeper {
  readonly progress: Progress;
  private readonly lines = new SmallLines(SMALL_LINE);
  private readonly stops: (() => void)[] = [];
  private lineNow: SmallLine | null = null;
  private readonly ring: ((bells: 1 | 2) => void) | undefined;
  /** Cards unlocked while the keeper was made, before a teller could hear them. */
  private readonly early: string[] | null = [];
  /** The other life: nothing counted, no line shown. */
  private readonly quiet: boolean;

  constructor(
    private readonly bus: EventBus<GameEvents>,
    life: Life,
    private readonly area: PlaceId,
    private readonly hud: () => HudLines | null,
    options: KeeperOptions,
  ) {
    this.progress = new Progress(PROGRESS_DEFS, life, options.author);
    this.ring = options.ring;
    this.quiet = options.otherLife === true;
    const on = <K extends keyof GameEvents>(type: K, handler: (event: GameEvents[K]) => void) =>
      this.stops.push(bus.on(type, handler));
    const hear = (event: ProgressEvent) => this.hear(event);

    on('food:eaten', ({ who, kind, full, night, glowing, onTheMove }) => {
      if (who !== PLAYER) return;
      hear({ kind: 'eaten', food: kind, area, full, night: night ?? false, glowing, onTheMove });
    });
    on('tailflip', ({ who }) => {
      if (who === PLAYER) hear({ kind: 'tailflip' });
    });
    on('greeting', ({ a, b }) => {
      if (a !== PLAYER && b !== PLAYER) return;
      options.find('creature.shrimp');
      hear({ kind: 'greeting', other: a === PLAYER ? b : a, area });
    });
    on('discovery', ({ id }) => {
      hear({ kind: 'discovery', id, area });
      const name = `name.${id}`;
      if (i18n.has(name)) {
        this.line({
          id: `found.${id}`,
          text: t('line.discovery', { name: t(name) }),
          icon: 'icon.type.find',
          bells: 1,
        });
      }
    });
    on('step:done', ({ id }) => hear({ kind: 'step', id }));
    on('threat:stage', ({ kind, stage }) => {
      hear({ kind: 'threat', threat: kind, stage, area });
      // The shadow with legs, and the long fish, are known once they have gone.
      if (kind === 'bird' && stage === 'release') options.find('creature.bird');
      if (kind === 'fish' && stage === 'release') options.find('creature.huntingFish');
    });
    on('threat:escaped', ({ kind, clean, still }) => {
      hear({ kind: 'escaped', threat: kind, clean, still });
    });
    on('cornered', () => hear({ kind: 'cornered', area }));
    on('zone:entered', ({ area: where, zone }) => hear({ kind: 'zone', area: where, zone }));
    on('molt:done', ({ who, molts }) => {
      if (who === PLAYER) hear({ kind: 'molt', molts });
    });
    on('ribbon:followed', () => hear({ kind: 'ribbon' }));
    on('groomed', ({ who }) => {
      if (who === PLAYER) hear({ kind: 'groomed' });
    });
    on('sense:used', () => hear({ kind: 'sense' }));
    on('mood:changed', ({ who, from, to }) => {
      if (who === PLAYER) hear({ kind: 'mood', from, to });
    });
    on('cover:left', ({ who, wary }) => {
      if (who === PLAYER) hear({ kind: 'coverLeft', wary });
    });
    on('bond:changed', ({ with: id, value }) => hear({ kind: 'bond', with: id, value }));

    if (options.arrived) hear({ kind: 'area', area });
    this.cardsOnArrival = this.early ?? [];
    this.early = null;

    debugState.progress = () => ({
      challenges: { ...life.challenges },
      achievements: [...life.achievements],
      cards: [...life.cards],
      discoveries: [...life.discoveries],
      stats: { ...life.stats },
      pinned: life.pinned,
      line: this.lineNow?.id ?? null,
      lineText: this.lineNow?.text ?? null,
    });
  }

  /** The cards that arriving unlocked, such as "The journey" at the open sea: their facts are said after the place's first line (D48). */
  readonly cardsOnArrival: readonly string[];

  /** A count with no event of its own, such as the yolk ending or landfall. */
  count(stat: string): void {
    this.hear({ kind: 'stat', stat });
  }

  /** The player touched something, such as another larva. */
  touched(what: string): void {
    this.hear({ kind: 'touched', what });
  }

  /** A line that is not progress, such as "Kept." when the life is saved. */
  say(id: string, text: string): void {
    this.line({ id, text, icon: null, bells: 1 });
  }

  /** Once a frame: conditions that last, and the small line. */
  update(dt: number, held: Readonly<Record<string, boolean>>): void {
    if (!this.quiet) this.report(this.progress.hold(dt, held));
    const { line, alpha, began } = this.lines.step(dt);
    if (began && line) this.ring?.(line.bells);
    this.lineNow = line;
    this.hud()?.smallLine(line, alpha);
  }

  destroy(): void {
    for (const stop of this.stops) stop();
    this.stops.length = 0;
    debugState.progress = null;
  }

  private hear(event: ProgressEvent): void {
    if (this.quiet) return;
    this.report(this.progress.hear(event));
  }

  private line(line: SmallLine): void {
    if (this.quiet) return;
    this.lines.push(line);
  }

  /** The first card ever found says where it went, and which key opens it (T167). */
  private cardText(id: string, first: boolean): string {
    const name = t(`card.${id}.name`);
    if (!first) return t('line.card', { name });
    // For a finger, the carnet's button is on the screen.
    if (app.touch.used) return t('line.firstCard.touch', { name });
    return t('line.firstCard', { name, key: app.actionKey('journal') });
  }

  private report(news: readonly ProgressNews[]): void {
    const cards = news.filter((one) => one.kind === 'card');
    const firstCard = this.progress.record.cards.size === cards.length ? cards[0] : undefined;
    for (const one of news) {
      if (one.kind === 'progress' || one.kind === 'done') {
        const def = CHALLENGES.find((challenge) => challenge.id === one.id);
        const name = t(`challenge.${one.id}.name`);
        const icon = `icon.type.${def?.type ?? 'find'}`;
        if (one.kind === 'progress') {
          this.bus.emit('challenge:progress', one);
          this.line({
            id: one.id,
            text: t('line.progress', { name, value: one.value, target: one.target }),
            icon,
            bells: 1,
          });
        } else {
          this.bus.emit('challenge:done', { id: one.id });
          this.line({ id: one.id, text: t('line.done', { name }), icon, bells: 1 });
        }
      } else if (one.kind === 'achievement') {
        this.bus.emit('achievement', { id: one.id });
        this.line({
          id: `ach.${one.id}`,
          text: t('line.achievement', { name: t(`ach.${one.id}.name`) }),
          icon: `icon.ach.${one.id}`,
          bells: 2,
        });
      } else {
        this.bus.emit('card:unlocked', { id: one.id });
        this.early?.push(one.id);
        this.line({
          id: `card.${one.id}`,
          text: this.cardText(one.id, one === firstCard),
          // The tab of the page it is on.
          icon: `icon.tab.${CARDS.find((card) => card.id === one.id)?.page ?? 'feel'}`,
          bells: 1,
          ...(one === firstCard ? { hold: SMALL_LINE.firstCard } : {}),
        });
      }
    }
  }
}
