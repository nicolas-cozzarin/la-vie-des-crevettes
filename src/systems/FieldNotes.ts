import type { NoteId } from '../core/journal/fieldNotes';
import type { Life } from '../core/progress/life';
import type { PlaceId } from '../core/world/kinds';

/** What the notes count with: the keeper's `count`. */
interface Counter {
  count(stat: string): void;
}

/**
 * The player's field notes (doc 18, "What shrimp do"; T130): what the shrimp
 * did or saw done, counted once each, with the place where it first was
 * (`didIn.<area>.<id>`, `sawIn.<area>.<id>`). The page reads the counts.
 */
export class FieldNotes {
  private readonly noted = new Set<string>();

  constructor(
    private readonly keeper: Counter,
    life: Life,
    private readonly area: PlaceId,
  ) {
    for (const [key, value] of Object.entries(life.stats)) {
      if (value > 0 && (key.startsWith('did.') || key.startsWith('saw.'))) this.noted.add(key);
    }
  }

  /** The player's shrimp did these. */
  did(ids: Iterable<NoteId>): void {
    for (const id of ids) this.note('did', id);
  }

  /** The player saw another shrimp do these, close by. */
  saw(ids: Iterable<NoteId>): void {
    for (const id of ids) this.note('saw', id);
  }

  private note(how: 'did' | 'saw', id: NoteId): void {
    const key = `${how}.${id}`;
    if (this.noted.has(key)) return;
    this.noted.add(key);
    this.keeper.count(`${how}In.${this.area}.${id}`);
    this.keeper.count(key);
  }
}
