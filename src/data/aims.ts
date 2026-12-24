import type { StoryAimId } from '../core/progress/storyAims';

/**
 * Where an aim of the story leads, if it leads anywhere: Sense shows a white
 * ribbon that way (D57, T302). An aim not listed can be done where the shrimp
 * is, or has nowhere to show.
 */
export type AimLead =
  /** The nearest of these. */
  | 'food'
  | 'cover'
  | 'shrimp'
  /** The nearest food that at least two others are close to, or the nearest shrimp. */
  | 'meal'
  /** The nearest of Nacre, Brise and Écume. */
  | 'companion'
  /** The way on to the next place. */
  | 'wayOut'
  /** The middle of a trigger or a zone of the place's data. */
  | { trigger: string }
  | { zone: string };

/**
 * The prompt that says how to do an aim. It comes whenever it can be done
 * here, and not only the first three times, for as long as the aim is asked
 * (T301).
 */
export const AIM_PROMPTS: Readonly<Partial<Record<StoryAimId, string>>> = {
  fill: 'prompt.graze',
  sense: 'prompt.sense',
  shadow: 'prompt.hide',
  greet: 'prompt.greet',
  shell: 'prompt.hide',
  sand: 'prompt.burrow',
  dusk: 'prompt.graze',
  bond: 'prompt.greet',
  fish: 'prompt.hide',
  net: 'prompt.hide',
};

export const AIM_LEADS: Readonly<Partial<Record<StoryAimId, AimLead>>> = {
  fill: 'food',
  deeper: { trigger: 'bird.first' },
  shadow: 'cover',
  fish: 'cover',
  greet: 'shrimp',
  shell: 'cover',
  salt: 'wayOut',
  dusk: 'meal',
  bond: 'companion',
  sea: 'wayOut',
  tide: 'wayOut',
  // Where the shoal gathers again: none of them can be tasted from afar.
  others: { zone: 'after' },
  blue: { zone: 'B' },
  join: { zone: 'D' },
};
