import { app } from '../app';
import type { Action } from '../core/input/actions';
import { Lessons, LESSONS, type LessonId, type LessonShown } from '../core/progress/lessons';
import type { Life } from '../core/progress/life';
import { LESSON } from '../data/tuning';
import { t } from '../i18n';
import type { HudScene } from '../scenes/HudScene';
import { actionKeys, moveKeys, steerKeys } from '../ui/commandKeys';
import type { CapGroup } from '../ui/KeyCaps';

/** The action each lesson is about. Moving is four, and the green grains need none. */
const TAUGHT: Readonly<Partial<Record<LessonId, Action>>> = {
  eat: 'interact',
  sense: 'sense',
  hide: 'hide',
  burrow: 'hide',
  greet: 'greet',
  dart: 'tailFlip',
  journal: 'journal',
  pause: 'pause',
};

/** What the HUD needs to draw a lesson: asked again when the player takes up another device. */
export interface LessonCard {
  id: LessonId;
  action: Action | null;
  words: () => string;
  keys: () => CapGroup[];
}

/**
 * Teaches the buttons one at a time, as they are first of use (doc 03,
 * "Lessons"; D58, T306). The rules are in `core/progress/lessons.ts`. Each
 * scene says what could be done now, and what was done; the HUD draws the
 * card. What has been learned is kept with the life's prompts.
 */
export class KeyTeacher {
  private readonly lessons: Lessons;
  private readonly doneFor = new Map<LessonId, number>();

  constructor(
    private readonly hud: () => HudScene | null,
    life: Life,
  ) {
    this.lessons = new Lessons(LESSON, life.promptsShown);
  }

  get shown(): LessonShown | null {
    return this.lessons.shown;
  }

  knows(id: LessonId): boolean {
    return this.lessons.knows(id);
  }

  /** Nothing is left to teach, and nothing shows. */
  get finished(): boolean {
    return this.shown === null && LESSONS.every((id) => this.knows(id));
  }

  did(id: LessonId): void {
    this.lessons.did(id);
  }

  /** The player has been doing it for `dt` more seconds: learned after `enough`. */
  doing(id: LessonId, dt: number, enough: number): void {
    if (this.knows(id)) return;
    const seconds = (this.doneFor.get(id) ?? 0) + dt;
    this.doneFor.set(id, seconds);
    if (seconds >= enough) this.did(id);
  }

  /** Once a frame. See `Lessons.step`. */
  update(dt: number, can: ReadonlySet<LessonId>, urgent: LessonId | null = null): void {
    this.lessons.step(dt, can, urgent);
    const { shown } = this;
    this.hud()?.lesson(shown && cardOf(shown.id), shown?.done ?? false);
  }
}

const CARDS = new Map<LessonId, LessonCard>();

function cardOf(id: LessonId): LessonCard {
  const known = CARDS.get(id);
  if (known) return known;
  const action = TAUGHT[id] ?? null;
  const card: LessonCard = {
    id,
    action,
    words: () => t(`lesson.${id}`, action === null ? undefined : { how: app.how(action) }),
    keys: () => {
      if (id === 'move') return moveKeys();
      if (id === 'steer') return steerKeys();
      if (action !== null) return actionKeys(action, true);
      return [
        {
          shape: 'row',
          caps: [
            { cap: { kind: 'picture', image: 'food.microalgae.b', bare: true }, action: null },
          ],
        },
      ];
    },
  };
  CARDS.set(id, card);
  return card;
}
