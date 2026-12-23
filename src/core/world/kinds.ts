/**
 * Closed list. Every food is algae or plant matter. There is no animal food
 * and no way to add one without changing this type. See CLAUDE.md, rule 1.
 */
export const FOOD_KINDS = [
  'microalgae',
  'algaeFilm',
  'mangroveLeaf',
  'seagrassFuzz',
  'sandFilm',
  'seaweed',
  'seaLettuce',
  'turf',
] as const;
export type FoodKind = (typeof FOOD_KINDS)[number];

/** Those that grow on the coast beyond the story only (D45, doc 17). */
export const COAST_FOODS: readonly FoodKind[] = ['seaLettuce', 'turf'];

/** The six places of one life, in the order the shrimp lives them. */
export const STORY_IDS = ['drift', 'mangrove', 'lagoon', 'channel', 'shadow', 'openSea'] as const;

/** The places of the coast beyond the story, open in the free life (doc 17; D52). */
export const COAST_IDS = ['tidePools', 'cove', 'reef', 'boulders', 'blueEdge'] as const;
export type CoastId = (typeof COAST_IDS)[number];

/** Every place a wild life can be in: the story's first, then the coast's. */
export const AREA_IDS = [...STORY_IDS, ...COAST_IDS] as const;
export type AreaId = (typeof AREA_IDS)[number];

/**
 * Every place the game is played in: the places of one life, and the other
 * life's tank, bag and pond (doc 18, level 4; release 1.1), which no story
 * leads to. The pond is played in `PlayScene`, the tank and the bag in
 * scenes of their own.
 */
export type PlaceId = AreaId | 'tank' | 'bag' | 'pond';

/** How grown the shrimp is. Each area is lived at one stage (doc 11, "Scale"). */
export const LIFE_STAGES = ['larva', 'juvenile', 'subAdult', 'adult'] as const;
export type LifeStage = (typeof LIFE_STAGES)[number];
