import type { DayPhase } from '../feelings/types';
import type { PondCrowdTuning } from './pondCrowd';
import type { PondBeat, PondNightsTuning } from './pondNights';

/**
 * "Another pond" (doc 18, level 4; D51, T210): the farm's pond lived again,
 * and after each night one thing in it changes, chosen by the player. The
 * changes add up, in any order, until all four are made. What each brings,
 * and when, is here. Nothing here draws.
 */

/** What can change, in the order the page shows it. */
export const POND_CHANGES = ['fewer', 'sand', 'sheets', 'air'] as const;
export type PondChange = (typeof POND_CHANGES)[number];

export function isPondChange(id: string): id is PondChange {
  return (POND_CHANGES as readonly string[]).includes(id);
}

/** What has not changed yet, in the page's order. */
export function changesLeft(made: readonly PondChange[]): PondChange[] {
  return POND_CHANGES.filter((one) => !made.includes(one));
}

/** The changes made so far and one more. One made already is not made twice. */
export function withChange(made: readonly PondChange[], one: PondChange): PondChange[] {
  return made.includes(one) ? [...made] : [...made, one];
}

/** Whether the title offers it: once the pond's life has been lived to its end, which its last card tells. */
export function otherPondOffered(cards: Iterable<string>, open: boolean): boolean {
  return open && [...cards].includes('howYoung');
}

/** What the new day brings with each change: what is asked, or only seen. */
const FIRST: Readonly<Record<PondChange, { phase: DayPhase; what: PondBeat }>> = {
  fewer: { phase: 'day', what: 'room' },
  sand: { phase: 'day', what: 'sand' },
  sheets: { phase: 'day', what: 'sheets' },
  // More air is felt by night: that day begins at dusk.
  air: { phase: 'dusk', what: 'stirred' },
};

/** The phase the pond opens at with these changes: dusk before any is made, for the night as it was. */
export function opensAt(made: readonly PondChange[]): DayPhase {
  const last = made[made.length - 1];
  return last ? FIRST[last].phase : 'dusk';
}

/**
 * What the days bring, for `PondNights`. Each change is lived for a day and
 * its night, then the page opens again. With all four made there is one day
 * more, and the night after it is the last.
 */
export function changedNights(
  made: readonly PondChange[],
  thinAt: number,
): PondNightsTuning & { start: DayPhase } {
  const last = made[made.length - 1];
  const all = changesLeft(made).length === 0;
  const brings: { day: number; phase: DayPhase; what: PondBeat }[] = [];
  if (!last) brings.push({ day: 1, phase: 'dusk', what: 'again' });
  else {
    brings.push({ day: 1, ...FIRST[last] });
    if (last === 'air') brings.push({ day: 1, phase: 'night', what: 'eat' });
  }
  if (all) brings.push({ day: 2, phase: 'day', what: 'stay' });
  return {
    start: opensAt(made),
    nights: all ? 2 : Infinity,
    until: all ? undefined : 1,
    thin: made.includes('air') ? null : 'each',
    thinAt,
    brings,
  };
}

/** How the crowd differs with each change. */
export interface ChangedCrowdTuning {
  /** Fewer: BL between neighbours, and how many swim over them. */
  fewer: { spacing: number; over: number };
  /** Sand: how often one chooses to dig in, by day and by night, against the others' things to do. */
  sand: { day: number; night: number };
}

/** The strangers in a pond with these changes. */
export function changedCrowd(
  base: PondCrowdTuning,
  made: readonly PondChange[],
  t: ChangedCrowdTuning,
): PondCrowdTuning {
  const crowd = { ...base };
  if (made.includes('fewer')) {
    crowd.spacing = t.fewer.spacing;
    crowd.over = { ...base.over, count: t.fewer.over };
  }
  if (made.includes('sand')) {
    crowd.chosen = {
      day: { ...base.chosen.day, dig: t.sand.day },
      night: { ...base.chosen.night, dig: t.sand.night },
    };
  }
  return crowd;
}

/** The highest comfort can go: `from` in the pond as it was, `each` more for every change. */
export function changedComfort(
  made: readonly PondChange[],
  t: { from: number; each: number },
): number {
  return t.from + t.each * made.length;
}
