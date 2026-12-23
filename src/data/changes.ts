import type { PondChange } from '../core/farm/changes';

/**
 * The four things that can change in "Another pond" (D51): the picture on the
 * page, `changes.<id>` its name there (doc 13), and the card whose short fact
 * is written under it once it has been lived.
 */
export const CHANGE_SHOWN: Readonly<Record<PondChange, { image: string; card: string }>> = {
  fewer: { image: 'farm.change.fewer', card: 'fewerOthers' },
  sand: { image: 'farm.change.sand', card: 'earthFloor' },
  sheets: { image: 'farm.change.sheets', card: 'hangingSheets' },
  air: { image: 'farm.change.air', card: 'moreAir' },
};
