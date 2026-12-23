import { noteCondition, type NoteId } from '../core/journal/fieldNotes';
import type { Condition } from '../core/progress/Progress';

/**
 * "What shrimp do" (doc 18, "What shrimp do"; T130): the entries, in groups,
 * in the order the page lists them. The name is `do.<id>`, the small pencil
 * figure `icon.do.<id>`. `card` is the card of the carnet that goes with it.
 * The entries of doc 18 the game does not have yet (giving way and the
 * others of doc 09, T130) join when they are built.
 */
export const NOTE_GROUPS = ['moving', 'sensing', 'eating', 'body', 'danger', 'others'] as const;
export type NoteGroup = (typeof NOTE_GROUPS)[number];

export interface FieldNote {
  id: NoteId;
  group: NoteGroup;
  when: Condition;
  card?: string;
}

const note = (
  id: NoteId,
  group: NoteGroup,
  also: Parameters<typeof noteCondition>[1] = [],
  card?: string,
): FieldNote => ({ id, group, when: noteCondition(id, also), ...(card ? { card } : {}) });

export const FIELD_NOTES: readonly FieldNote[] = [
  note('walk', 'moving'),
  note('swim', 'moving'),
  note('tailFlip', 'moving', [{ stat: 'tailFlips' }], 'tailflip'),
  note('holdCurrent', 'moving'),
  note('rideTide', 'moving', [{ stat: 'landfalls' }], 'rideTide'),
  note('flick', 'sensing', [{ stat: 'senses' }], 'scent'),
  note('pick', 'eating', [{ distinct: 'eaten.' }]),
  note('favourite', 'eating', [{ distinct: 'favourites.' }]),
  note('clean', 'body', [{ stat: 'grooms' }, { stat: 'stingRubs' }], 'grooming'),
  note('molt', 'body', [{ stat: 'molts' }], 'molt'),
  note('hideSoft', 'body'),
  note('burrow', 'body', [], 'rightSand'),
  note('sleep', 'body', [{ stat: 'slept' }], 'sleep'),
  note('freeze', 'danger', [{ stat: 'escapedStill' }]),
  note('hide', 'danger'),
  note('startle', 'danger', [{ stat: 'frights' }], 'heart'),
  note('wary', 'danger', [{ stat: 'waryLeft' }], 'wary'),
  note('keepAway', 'danger', [], 'fear'),
  note('stopMinding', 'danger', [{ stat: 'usedTo' }], 'habit'),
  note('touch', 'others', [{ stat: 'greetings' }]),
  note('follow', 'others'),
  note('grazeTogether', 'others'),
  note('alarm', 'others', [], 'notAllSame'),
  note('spawn', 'others', [{ stat: 'spawned' }], 'nextOnes'),
];

/** Every entry inked: the achievement "Field notes" (doc 18). */
export const ALL_NOTED: Condition = { all: FIELD_NOTES.map((one) => one.when) };
