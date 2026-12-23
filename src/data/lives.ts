import type { NoteId } from '../core/journal/fieldNotes';

/**
 * The double page "Two lives" (D50, T194): what a shrimp does in the wild, and
 * the same thing on a farm. Texts are `lives.<id>.name`, `.wild` and `.farm`
 * (doc 13). They are journal facts: each has its sources, and none changes
 * without the author.
 */
export interface LifeLine {
  id: string;
  /** The card that fills the farm's side. Until it comes, a question in pencil stands there. */
  card: string;
  /** The small figure beside it, one of "What shrimp do": `icon.do.<figure>`. */
  figure: NoteId;
  wild: readonly string[];
  farm: readonly string[];
  /** The question's text, where it is not the card's own. */
  question?: string;
}

export const LIFE_LINES: readonly LifeLine[] = [
  {
    id: 'eat',
    card: 'greenWater',
    figure: 'pick',
    wild: ['CHEMO2020'],
    farm: ['FAO', 'DIRINGER2010'],
  },
  {
    id: 'hide',
    card: 'noSand',
    figure: 'hide',
    wild: ['FAO'],
    farm: ['RPW2023'],
    question: 'lives.hide.question',
  },
  {
    id: 'dig',
    card: 'noSand',
    figure: 'burrow',
    wild: ['SANTOS2013'],
    farm: ['RPW2023'],
  },
  {
    id: 'room',
    card: 'howDense',
    figure: 'grazeTogether',
    wild: ['RIVERA2008'],
    farm: ['FAO', 'RPW2023'],
  },
  {
    id: 'meet',
    card: 'shortAntennae',
    figure: 'touch',
    wild: ['FOX2001', 'GUTIERREZ2024'],
    farm: ['GAMBERONI2026'],
  },
  {
    id: 'shell',
    card: 'softAmong',
    figure: 'molt',
    wild: ['WASSENBERG1984'],
    farm: ['RPW2023'],
  },
  {
    id: 'breathe',
    card: 'nightWater',
    figure: 'swim',
    wild: ['STICKLE1989'],
    farm: ['RPW2023'],
  },
  {
    id: 'end',
    card: 'howYoung',
    figure: 'spawn',
    wild: ['RPM2024', 'FAO'],
    farm: ['RPM2024', 'RPW2023'],
  },
];
