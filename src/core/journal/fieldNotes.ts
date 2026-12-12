import type { ActivityName } from '../activity/Activity';
import type { MotionMode } from '../movement/ShrimpMotion';
import type { Condition, Count } from '../progress/Progress';

/**
 * "What shrimp do" (doc 18; T130): the player's own list of what a shrimp
 * does, each entry inked when the player's shrimp does it, or sees another
 * do it close by. These are the behaviours the game has now. Nothing here
 * knows about the engine.
 */
export const NOTE_IDS = [
  'walk',
  'swim',
  'tailFlip',
  'holdCurrent',
  'rideTide',
  'flick',
  'pick',
  'favourite',
  'clean',
  'molt',
  'hideSoft',
  'burrow',
  'sleep',
  'freeze',
  'hide',
  'startle',
  'wary',
  'keepAway',
  'stopMinding',
  'touch',
  'follow',
  'grazeTogether',
  'alarm',
  'spawn',
] as const;
export type NoteId = (typeof NOTE_IDS)[number];

/**
 * An entry is inked once the shrimp did it (`did.<id>`), saw it done
 * (`saw.<id>`), or once any count the game already keeps for it is above 0,
 * so a life saved before the page existed keeps what it did.
 */
export function noteCondition(id: NoteId, also: readonly Count[] = []): Condition {
  const counts: Count[] = [{ stat: `did.${id}` }, { stat: `saw.${id}` }, ...also];
  return { any: counts.map((count) => ({ count, atLeast: 1 })) };
}

/** The player's shrimp at one moment, as the page needs it. */
export interface DoingView {
  mode: MotionMode;
  activity: ActivityName;
  /** Tucked into cover or dug into the sand. */
  tucked: boolean;
  /** Soft after a molt. */
  soft: boolean;
  wary: boolean;
  /** Where the player steers, each axis from -1 to 1. */
  axis: { x: number; y: number };
  /** The water's speed where the shrimp is. Zero where none runs. */
  water: { vx: number; vy: number };
  /** Steering toward a place that hurt it, it is held back (T127). */
  heldBack: boolean;
  /** Eating its own favourite food (T35). */
  eatingFavourite: boolean;
  /** Eating while another shrimp grazes beside it. */
  grazingBeside: boolean;
}

/** How far the steering must point against or along the water to count, as a cosine. */
const ALONG = 0.5;

/** What the player's shrimp is doing now that the page lists. */
export function doingNow(view: DoingView): NoteId[] {
  const doing: NoteId[] = [];
  if (view.mode === 'walk') doing.push('walk');
  if (view.mode === 'swim') doing.push('swim');
  if (view.tucked && view.activity === 'hiding') doing.push('hide');
  if (view.tucked && view.activity === 'burrowing') doing.push('burrow');
  if (view.tucked && view.soft) doing.push('hideSoft');
  if (view.wary) doing.push('wary');
  if (view.heldBack) doing.push('keepAway');
  if (view.eatingFavourite) doing.push('favourite');
  if (view.grazingBeside) doing.push('grazeTogether');
  const water = Math.hypot(view.water.vx, view.water.vy);
  const steer = Math.hypot(view.axis.x, view.axis.y);
  if (water > 0 && steer > 0) {
    const along = (view.axis.x * view.water.vx + view.axis.y * view.water.vy) / (water * steer);
    // On the bed the legs hold against the water; off it, the water carries (doc 02, "Current").
    if (view.mode === 'walk' && along < -ALONG) doing.push('holdCurrent');
    if ((view.mode === 'swim' || view.mode === 'glide') && along > ALONG) doing.push('rideTide');
  }
  return doing;
}

/** Another shrimp, as the player can see it. */
export interface OtherView {
  mode: MotionMode;
  activity: ActivityName;
  tucked: boolean;
  /** What its mind chose (doc 10, "Choosing what to do"). */
  behaviour: string;
  molting: boolean;
  /** Rubbing an antenna that was stung (T127). */
  rubbing: boolean;
}

/** What the player sees another shrimp do, of what the page lists. */
export function seenDoing(view: OtherView): NoteId[] {
  const seen: NoteId[] = [];
  if (view.mode === 'walk') seen.push('walk');
  if (view.mode === 'swim') seen.push('swim');
  if (view.mode === 'dart') seen.push('tailFlip');
  if (view.activity === 'grazing') seen.push('pick');
  if (view.tucked && view.activity === 'hiding') seen.push('hide');
  if (view.tucked && view.activity === 'burrowing') seen.push('burrow');
  if (view.activity === 'greeting') seen.push('touch');
  if (view.behaviour === 'freeze') seen.push('freeze');
  if (view.behaviour === 'follow') seen.push('follow');
  if (view.behaviour === 'groom' || view.rubbing) seen.push('clean');
  if (view.molting) seen.push('molt');
  return seen;
}
