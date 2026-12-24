import type { DayPhase } from '../feelings/types';
import type { ThreatKind } from '../gameEvents';
import type { MoltStage } from '../molt/Molt';

/**
 * What the story of the wild life asks of the player now (doc 12, "The aim";
 * D57, T300): one small aim at a time, chosen from the steps done and from
 * what is happening. A hunter comes first, then the molt, then the first
 * thing of the chapter that can be done at this moment. Nothing here draws.
 */

/** An aim of the story, by the end of its key `line.aim.<id>` (doc 13). */
export const STORY_AIMS = [
  'brown',
  'roots',
  'fill',
  'sense',
  'deeper',
  'shadow',
  'greet',
  'look',
  'shell',
  'soft',
  'salt',
  'sand',
  'dusk',
  'bond',
  'dawn',
  'fish',
  'sea',
  'tide',
  'net',
  'others',
  'blue',
  'join',
  'still',
] as const;
export type StoryAimId = (typeof STORY_AIMS)[number];

/** What the choice reads, on each frame. */
export interface StoryMoment {
  chapter: number;
  /** The story steps done in this life (doc 12). */
  done: ReadonlySet<string>;
  /** The hunter whose visit can be seen or felt now, or null. */
  hunter: ThreatKind | null;
  molt: MoltStage;
  /** The time of day, where there is one. */
  phase: DayPhase | null;
  /** The named zones the shrimp is in. */
  zones: ReadonlySet<string>;
  /** On the way to the next place, landed, or spawning: nothing is left to do here. */
  over?: boolean;
}

/** The aim of each hunter's visit. */
const AWAY: Readonly<Record<string, StoryAimId>> = { bird: 'shadow', fish: 'fish', net: 'net' };

/** The aims that cannot wait for the one before to be struck through. */
export function isUrgent(aim: StoryAimId): boolean {
  return Object.values(AWAY).includes(aim);
}

/** The aim of this moment, or null when there is none. */
export function storyAim(now: StoryMoment): StoryAimId | null {
  if (now.over) return null;
  // Full grown in the open sea there is nowhere to hide: the others are the way out.
  const grown = now.chapter === 5 && now.done.has('s5.molt');
  if (now.hunter && !grown) return AWAY[now.hunter] ?? null;
  if (now.molt === 'signal' || now.molt === 'shelter') return 'shell';
  if (now.molt === 'soft') return 'soft';
  // Out of the old shell, and hardening: seconds in which nothing is asked.
  if (now.molt !== 'none') return null;
  switch (now.chapter) {
    case 0:
      // The water carries the larva there by itself. Eating is not needed, so it is not asked.
      return now.done.has('s0.brown') ? 'roots' : 'brown';
    case 1:
      return mangrove(now);
    case 2:
      return lagoon(now);
    case 3:
      // The way out opens once the fish has gone twice. Until then, with the others, who go there too.
      return now.done.has('s3.fish2') ? 'sea' : 'tide';
    case 4:
      return now.done.has('s4.net') && !now.done.has('s4.shoal') ? 'others' : 'sea';
    case 5:
      return openSea(now);
    default:
      return null;
  }
}

function mangrove({ done }: StoryMoment): StoryAimId {
  if (done.has('s1.molt')) return 'salt';
  if (!done.has('s1.fill')) return 'fill';
  if (!done.has('s1.sense')) return 'sense';
  if (!done.has('s1.bird')) return 'deeper';
  return done.has('s1.greet') ? 'look' : 'greet';
}

/**
 * The lagoon follows the day: each phase has its own thing to do. Only the
 * dawn's fish and the molt open the way out, so nothing before is asked once
 * they have come.
 */
function lagoon({ done, phase }: StoryMoment): StoryAimId {
  if (done.has('s2.molt')) return 'sea';
  if (done.has('s2.fish')) return 'look';
  if (phase === 'day' && !done.has('s2.burrow')) return 'sand';
  if (phase === 'dusk' && !done.has('s2.dusk')) return 'dusk';
  if (!done.has('s2.bond')) return 'bond';
  return phase === 'dusk' || phase === 'night' ? 'dawn' : 'look';
}

function openSea({ done, zones }: StoryMoment): StoryAimId | null {
  if (done.has('s5.spawn')) return null;
  // The last molt is soon asked for, at the shelf's edge.
  if (!done.has('s5.molt')) return 'look';
  if (!done.has('s5.blue')) return 'blue';
  return zones.has('D') ? 'still' : 'join';
}

/** The step that does each aim. The others are done by what the moment says, or only go. */
const DONE_BY: Partial<Record<StoryAimId, string>> = {
  brown: 's0.brown',
  fill: 's1.fill',
  sense: 's1.sense',
  greet: 's1.greet',
  sand: 's2.burrow',
  dusk: 's2.dusk',
  bond: 's2.bond',
  tide: 's3.fish2',
  others: 's4.shoal',
  blue: 's5.blue',
  still: 's5.spawn',
};

/** Whether the aim on screen is done, and is struck through, or only gives way to another. */
export function isAimDone(aim: StoryAimId, now: StoryMoment): boolean {
  const step = DONE_BY[aim];
  if (step) return now.done.has(step);
  switch (aim) {
    case 'shadow':
    case 'fish':
    case 'net':
      return now.hunter === null;
    case 'shell':
      return now.molt === 'molt' || now.molt === 'soft';
    case 'soft':
      return now.molt !== 'soft';
    case 'join':
      return now.zones.has('D');
    case 'roots':
    case 'salt':
    case 'sea':
      return now.over === true;
    default:
      return false;
  }
}
