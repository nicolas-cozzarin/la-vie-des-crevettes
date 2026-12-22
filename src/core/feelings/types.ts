import type { ActivityName } from '../activity/Activity';
import type { MotionMode } from '../movement/ShrimpMotion';

/**
 * The words of docs/10-feelings-and-states.md as types. Nothing here knows
 * about the engine or the data files.
 */

/** Five numbers from 0 to 1: the inside of a shrimp. */
export interface Feelings {
  hunger: number;
  fear: number;
  comfort: number;
  curiosity: number;
  company: number;
}

/** Yes or no facts about a shrimp that change rules or posture. */
export const CONDITIONS = [
  'tired',
  'peckish',
  'veryHungry',
  'sheltered',
  'hidden',
  'burrowed',
  'frozen',
  'startled',
  'wary',
  'premolt',
  'soft',
  'inCurrent',
  /** In thin water: the shell's sides flutter and it will not eat (doc 18, `thinWater`; T126). */
  'breathless',
  /** Asleep, by day, tucked in or dug in (doc 18, `sleep`; T136). Small frights do not reach it. */
  'asleep',
  /** Slept enough the day before: from dusk until dawn, a little more at ease (T136). */
  'rested',
  /** Woken by a hunter by day and not slept enough after: from dusk until dawn, a little less at ease (T136). */
  'shortOfSleep',
  /** More than 8 shrimp within 2 BL, in the farm pond (doc 18, `crowded`; T155). Less at ease. */
  'crowded',
] as const;
export type Condition = (typeof CONDITIONS)[number];

/** Things that happen to a shrimp and move a feeling. */
export const STIMULUS_KINDS = [
  /** A large shadow crosses within 3 BL. */
  'shadow',
  /** A predator comes into sight. Once per visit. */
  'predatorSeen',
  /** A strike or charge misses nearby. */
  'missNearby',
  /** A companion or neighbour takes fright within 5 BL. */
  'alarm',
  /** A sudden harmless event. The amount, if given, is the gain: 0.15 to 0.25. */
  'startle',
  /** The engine. The amount, if given, is the gain on this step. */
  'engine',
  /** Under the net's grid. The amount is the seconds spent there on this step. */
  'netGrid',
  /** A strike or charge lands. */
  'cornered',
  /** Something new comes into the journal. */
  'discovery',
  /** The shrimp itself flips its tail. */
  'tailFlip',
  /** An anemone's tentacles, brushed (doc 18, "One item apart: the sting"). */
  'sting',
  /**
   * A drifting leaf's shadow passes over (doc 18, `habit`; T133). The amount
   * is the share left after getting used to it. It brings no wariness.
   */
  'leafShadow',
] as const;
export type StimulusKind = (typeof STIMULUS_KINDS)[number];

export type BondStage = 'stranger' | 'familiar' | 'companion' | 'close';
export type ThreatStage = 'idle' | 'cue' | 'presence' | 'chase' | 'cornered' | 'release';
export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';

/** What the feelings need to know about a threat on this step. */
export interface ThreatView {
  stage: ThreatStage;
  /** The predator can be seen from where the shrimp is. */
  inSight: boolean;
  within8: boolean;
  /** The chase is after this shrimp. */
  afterMe: boolean;
}

/**
 * What the scene gathers about the world for one step. The model never looks
 * at the world itself.
 */
export interface FeelingsContext {
  motion: MotionMode;
  activity: ActivityName;
  /** Tucked in under cover, or dug into sand. */
  hidden: boolean;
  /** The edge of a cover is within 1.5 BL. */
  nearCover: boolean;
  /** The player steers, or the shrimp moves by its own choice. */
  moving: boolean;
  /** From `ShrimpMotion`: after three tail flips in a row. */
  tired: boolean;
  /** Bond stage of every shrimp within 4 BL. */
  neighbours: readonly BondStage[];
  /** A shrimp with a bond of 0.5 or more is within 2 BL. */
  companionWithin2: boolean;
  restingAgainstClose: boolean;
  /** 0 to 1, the pull of the nearest unknown thing. */
  curiosityPull: number;
  threat: ThreatView | null;
  inCurrent: boolean;
  dayPhase: DayPhase | null;
  /** In water short of oxygen (doc 18, `thinWater`). Left out, false. */
  breathless?: boolean;
  /** Stung: rubbing the antenna or holding it low (doc 18, the sting). Left out, false. */
  sore?: boolean;
  /** Cleaning its antennae, idle and at ease (doc 02; T160). Left out, false. */
  grooming?: boolean;
  /** More than 8 shrimp within 2 BL (doc 18, `crowded`; T155). Left out, false. */
  crowded?: boolean;
  /**
   * The farm pond (doc 18, "Feelings in the pond life"; T155): comfort's
   * target goes no higher than this, and hunger no higher than that, since
   * farmed shrimp are fed several times a day. Left out, no limit.
   */
  comfortCap?: number;
  hungerCap?: number;
  /**
   * The pond drained (doc 18, "Feelings in the pond life"; T157): fear is
   * held at least this high, whatever else holds. Left out, no floor.
   */
  fearAtLeast?: number;
}

/** A context with nothing going on: a shrimp alone in the open, standing still. */
export const QUIET_CONTEXT: FeelingsContext = {
  motion: 'rest',
  activity: 'free',
  hidden: false,
  nearCover: false,
  moving: false,
  tired: false,
  neighbours: [],
  companionWithin2: false,
  restingAgainstClose: false,
  curiosityPull: 0,
  threat: null,
  inCurrent: false,
  dayPhase: null,
};

export interface HungerTuning {
  /** Per second while walking: 1/240 empties to full in 4 minutes. */
  walkRate: number;
  restFactor: number;
  /** Hidden, burrowed or resting. */
  stillFactor: number;
  swimFactor: number;
  /** A larva in the Drift, per second. */
  larvaRate: number;
  tailFlip: number;
  peckish: number;
  veryHungry: number;
}

export interface FearTuning {
  /**
   * Fear added by each stimulus. `startle` and `engine` are the gain when the
   * caller gives none. `netGrid` is per second.
   */
  gains: Record<
    | 'shadow'
    | 'predatorSeen'
    | 'missNearby'
    | 'alarm'
    | 'startle'
    | 'engine'
    | 'netGrid'
    | 'sting'
    | 'leafShadow',
    number
  >;
  /** One stimulus never adds more than this. */
  cap: number;
  /** Fear is set to this when cornered, and held for `corneredHold` seconds. */
  cornered: number;
  corneredHold: number;
  softFactor: number;
  waryFactor: number;
  /** Falls per second. Only the largest that applies is used. */
  falls: {
    open: number;
    companion: number;
    restingClose: number;
    hidden: number;
    hiddenNearThreat: number;
  };
  /** Floors. */
  chase: number;
  near: number;
  /** A gain this large or more makes the body flinch. */
  startleGain: number;
  startleTime: number;
  /** Fear and quiet seconds before a still shrimp freezes. */
  freezeFear: number;
  freezeAfter: number;
  /** While the stung antenna is rubbed and then held low, fear stays at least this. */
  sore: number;
  /** Asleep, a fright that would add less fear than this does not reach the shrimp (T136). */
  asleep: number;
}

export interface ComfortTuning {
  base: number;
  fed: number;
  sheltered: number;
  company: number;
  settled: number;
  fear: number;
  rise: number;
  fall: number;
  discovery: number;
  /** Taken from the target while breathless (doc 18, `thinWater`). */
  breathless: number;
  /** Given at once on leaving thin water. */
  breatheEasy: number;
  /** Added to the target while rested, from dusk until dawn (doc 18, `sleep`; T136). */
  rested: number;
  /** Taken from the target while short of sleep, from dusk until dawn (T136). */
  shortOfSleep: number;
  /** Taken from the target while crowded (doc 18, `crowded`; T155). */
  crowded: number;
}

export interface RiseFall {
  rise: number;
  fall: number;
}

export interface CompanyTuning extends RiseFall {
  weights: Record<BondStage, number>;
}

export interface WaryTuning {
  afterFright: number;
  afterCornered: number;
  afterStartle: number;
  /** Seconds hidden that end it early. */
  restEnds: number;
}

/** What the time of day does to the feelings, from chapter 2 (doc 10, "Day and night"). */
export interface DayFeelingsTuning {
  /** By day, in the open, fear falls at this share of its speed. */
  openFall: number;
  /** Added to comfort's target by day in the open. */
  openComfort: number;
  /** Added to comfort's target at dusk. */
  duskComfort: number;
}

export interface FeelingsTuning {
  hunger: HungerTuning;
  fear: FearTuning;
  comfort: ComfortTuning;
  curiosity: RiseFall & { fearBlocks: number };
  company: CompanyTuning;
  wary: WaryTuning;
  /** Without it, the time of day changes nothing. */
  day?: DayFeelingsTuning;
}
