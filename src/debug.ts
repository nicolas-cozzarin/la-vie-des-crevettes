import type { ActivityName } from './core/activity/Activity';
import type { Mood } from './core/feelings/mood';
import type { Condition, DayPhase, Feelings, ThreatStage } from './core/feelings/types';
import type { DayLight } from './core/world/dayCycle';
import type { TideNow } from './core/world/tide';
import type { CoastLife } from './systems/CoastLife';
import type { ThreatKind } from './core/gameEvents';
import type { MotionMode } from './core/movement/ShrimpMotion';
import type { AudioSnapshot } from './systems/AudioDirector';
import type { ScentSnapshot } from './systems/ScentField';
import type { ShrimpSnapshot } from './systems/Shoal';

/** What the browser test can ask about the player's shrimp. */
export interface PlayerSnapshot {
  x: number;
  y: number;
  heading: number;
  mode: MotionMode;
  height: number;
  /** The area being played. */
  area: string;
  /** Opened by `?explore=`. */
  explore: boolean;
  activity: ActivityName;
  /** Under cover and settled. */
  tucked: boolean;
  /** Ids of the named zones the shrimp is in. */
  zones: string[];
  /** The free life, and how large the body is drawn there: 1 is the place's own size (T163). */
  free: boolean;
  size: number;
  /** Whether the bed fills the view, however far out it has eased (T163). */
  bedFills: boolean;
  /** Where a molt is, and how many molts this life has had. */
  molt: string;
  molts: number;
  /** How near the view has come for it, 0 to 1 (T325). */
  near: number;
  /** Swaying after a molt, until it has stood 2 s (doc 18, `unsteady`; T132). */
  unsteady: boolean;
  /** Leaves drifting overhead now (doc 18, `habit`; T133). */
  leaves: number;
  /** An engine is heard far off now (doc 18, `farEngine`; T135). */
  farEngine: boolean;
  /** Asleep now; rested, or short of sleep, from a day's sleep; seconds asleep since dusk (T136). */
  asleep: boolean;
  /** Cleaning its antennae, idle and at ease (T160). */
  grooming: boolean;
  rested: boolean;
  shortOfSleep: boolean;
  /** Out on open sand by day: the view's edges wash pale (doc 18, `nightEyes`; T137). */
  glare: boolean;
  /** Cloud shadows passing now (section 11 of the plan). */
  clouds: number;
  moonlight: number;
  /** How thick the murk is now, 0 to 1, or 0 where it holds steady (T146). */
  murk: number;
  parted: number;
  silt: number;
  underfoot: string | null;
  bubbles: number;
  /** How hard it is raining, 0 to 1; rings on the surface now; how brown the water is, 0 to 1 (T149, T150). */
  rain: number;
  rings: number;
  stain: number;
  slept: number;
  /** The story steps done in this life. */
  steps: string[];
  /** The story's aim now, and those struck through in this place (D57). */
  aim: string | null;
  aimsDone: string[];
  /** Where the arrow for a player who is lost points, while it can be seen (T304). */
  wayShown: { id: string; x: number; y: number } | null;
  /** Where the spawning is: not begun, under way by its phase, or over (T123). */
  spawning: string;
  /** Seconds this life has been played, by the game's own clock. */
  seconds: number;
  /** The open sea: the share of its current that runs, how far off the others show, and being one among them (T320 to T322). */
  sea: { flow: number; zoom: number; afar: number; among: boolean } | null;
  /** The line of narration on screen, by its key, or null. */
  narration: string | null;
  /** The place the shrimp is on its way to, or null. */
  leaving: string | null;
  /** The activity's prompt on screen, by its key, or null. */
  prompt: string | null;
  /** In thin water, at the end of the night (doc 18, `thinWater`; T126). */
  breathless: boolean;
  /** Where the sting is (doc 18; T127): none, touch, rub or sore. */
  sting: 'none' | 'touch' | 'rub' | 'sore';
  /** Beats per second of the heart, 0 while a beat is held back (doc 18, `pulse`; T128). */
  pulse: number;
  /** How full the gut is, 0 to 1 (doc 18, `gutLine`; T128). */
  gut: number;
  /** Where a pond is seen (D39): whether the player is in its water, and one waits at its mesh. */
  pond: { water: boolean; atMesh: boolean; moment: 'before' | 'at' | 'after' | null } | null;
  /**
   * The other life's pond from inside (T155): strangers made round the view,
   * those within 2 BL, crowded, those drawn whole and as shapes, the legs
   * scraping the liner, the cards of the life so far. Null elsewhere.
   */
  farm: {
    others: number;
    close: number;
    crowded: boolean;
    /** Drawn part by part, from pictures, and swimming over the others (T193). */
    rigs: number;
    pictures: number;
    above: number;
    /** Strangers dug into the sand, and what has changed in "Another pond" (D51). Null in the farm's own life. */
    dug: number;
    changes: string[] | null;
    scraping: boolean;
    cards: string[];
    /** The pond's day, from 1; the water thin now; the one that stays near, BL off; soft after the molt (T156). */
    day: number;
    thin: boolean;
    follower: number | null;
    soft: boolean;
    /** The last night's stage, and the gate: wild ones shown, one at the screen, open, BL from its mouth (T157). */
    last: 'cut' | 'going' | 'night' | 'draining' | 'over' | null;
    /** The aim under way and those done, the wheel to breathe at, and how dark the body has turned (T192). */
    aim: string | null;
    aimsDone: string[];
    air: { x: number; y: number } | null;
    dark: number;
    gate: { wild: number; atScreen: boolean; open: boolean; away: number } | null;
  } | null;
}

/** What the browser test can ask about the time of day, where a place has one. */
export interface DaySnapshot {
  phase: DayPhase;
  /** Seconds left in the phase. */
  left: number;
  light: DayLight;
  /** How likely an ambient threat is, against the usual. */
  ambient: number;
  /** How strong the veils of dusk and night are on screen. */
  dusk: number;
  night: number;
  /** Plankton points drawn, those lit, and whether any is lit near the player. */
  plankton: number;
  lit: number;
  litNearPlayer: boolean;
}

/** What the browser test can ask about the player's feelings. */
export interface FeelingsSnapshot {
  values: Feelings;
  mood: Mood;
  /** The mood forced by the debug key, or null. */
  forced: Mood | null;
  conditions: Condition[];
  waryLeft: number;
  /** Journal entries found so far in this play. */
  discovered: string[];
  /** What the shrimp is curious about now, if anything. */
  curiousAbout: string | null;
}

/** What the browser test can ask about the other life's tank or bag (T152). */
export interface FarmSnapshot {
  part: 'tank' | 'bag';
  x: number;
  y: number;
  heading: number;
  /** Seconds into the part, and its length. */
  time: number;
  length: number;
  /** At the wall of the tank or the bag. */
  wall: boolean;
  explore: boolean;
  /** Share of speed and turning left now: less in the cold of the bag. */
  slow: number;
  /** The fact on screen, by its key, or null; the cards of the life so far. */
  narration: string | null;
  cards: string[];
  /** What the player is asked to do now, and what is done (T190). */
  aim: string | null;
  aimsDone: string[];
  /** The bag (T154): carried, floating or opening; how much the pond's water has come in, 0 to 1. */
  phase?: string;
  taste?: number;
  /** The tank (T153): the others, those within 4 BL, motes left and eaten, how far the drawdown is, 0 to 1. */
  others?: number;
  near?: number;
  motes?: number;
  eaten?: number;
  drawdown?: number;
}

/** Filled in by the play scene while it runs. Read by the debug hook in main.ts. */
export const debugState: {
  player: (() => PlayerSnapshot) | null;
  feelings: (() => FeelingsSnapshot) | null;
  scent: (() => ScentSnapshot[]) | null;
  shrimp: (() => ShrimpSnapshot[]) | null;
  creatures: (() => CreaturesSnapshot) | null;
  threat: (() => ThreatSnapshot) | null;
  drift: (() => DriftSnapshot) | null;
  farm: (() => FarmSnapshot) | null;
  journal: (() => JournalSnapshot) | null;
  progress: (() => ProgressSnapshot) | null;
  audio: (() => AudioSnapshot) | null;
  day: (() => DaySnapshot | null) | null;
  /** The tide, where the place has one (T220). */
  tide: (() => TideNow | null) | null;
  /** What lives only on the coast after the story, in its places (T225). */
  coast: (() => CoastLife['snapshot'] | null) | null;
  hud: (() => HudSnapshot) | null;
  pondPage: (() => PondPageSnapshot) | null;
} = {
  player: null,
  feelings: null,
  scent: null,
  shrimp: null,
  creatures: null,
  threat: null,
  drift: null,
  farm: null,
  journal: null,
  progress: null,
  audio: null,
  day: null,
  tide: null,
  coast: null,
  hud: null,
  pondPage: null,
};

/** What the browser test can ask about the page of "Another pond" (D51). */
export interface PondPageSnapshot {
  over: boolean;
  /** What has changed, what can still change, and what is chosen now, or null for the way out. */
  made: string[];
  left: string[];
  chosen: string | null;
}

/** A paper tag over the picture, by its edges, in the picture's pixels. */
export interface TagSnapshot {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** What the browser test can ask about the lines in the top corners (T168). */
export interface HudSnapshot {
  /** The button being taught, and whether the player has just done it (D58). */
  lesson: string | null;
  lessonDone: boolean;
  /** The small line at the right, and the mood's name at the left, or null while they do not show. */
  line: TagSnapshot | null;
  word: TagSnapshot | null;
  /** The farm's aim, at the left (D50). */
  aim: TagSnapshot | null;
  /** The labels on the picture now (T326). */
  labels: string[];
}

/** What the browser test can ask about the open journal. */
export interface JournalSnapshot {
  page: string;
  index: number;
  /** The ids of the entries on this page. */
  entries: string[];
  pinned: string | null;
  /** Entries on this page with the dot of "new since last opened". */
  fresh: string[];
  /** On "Your body" and "What shrimp do": the entries inked (T130, T131). */
  inked: string[];
  /** What is written on the right page, from the top down. */
  written: string[];
}

/** What the browser test can ask about the life's progress. */
export interface ProgressSnapshot {
  challenges: Record<string, number>;
  achievements: string[];
  cards: string[];
  discoveries: string[];
  stats: Record<string, number>;
  pinned: string | null;
  /** The small line on screen, by its id, or null. */
  line: string | null;
  /** What it reads. */
  lineText: string | null;
}

/** What the browser test can ask about the larva in the Drift. */
export interface DriftSnapshot {
  x: number;
  y: number;
  /** How far along the Drift, the way the water runs. */
  along: number;
  heading: number;
  shape: 'early' | 'mid' | 'late';
  /** A to E. */
  zone: string;
  /** Seconds since the Drift began. */
  time: number;
  yolk: boolean;
  /** Motes eaten, and other larvae touched. */
  eaten: number;
  touched: number;
  /** Other larvae still drifting. */
  larvae: number;
  landing: boolean;
  /** Seconds swum against the flow, for "With the tide" (T159). */
  against: number;
  explore: boolean;
  steps: string[];
  aim: string | null;
  aimsDone: string[];
  narration: string | null;
  nearestMote: { x: number; y: number; distance: number } | null;
}

/** What the browser test can ask about the threat under way. */
export interface ThreatSnapshot {
  stage: ThreatStage;
  kind: ThreatKind | null;
  notice: number;
  strikes: number;
  ring: { x: number; y: number } | null;
  predator: { x: number; y: number } | null;
  /** The cornered sequence is running. */
  cornered: boolean;
  /** Where danger was a short while ago (T205). */
  marks: { id: string; x: number; y: number }[];
  /** The hunting fish, from its cue to the end of its release. */
  fish: { x: number; y: number; heading: number; phase: string; charges: number } | null;
  /** The net, from the hull's coming to the end of its release (T120). */
  net: {
    hull: { x: number; y: number };
    band: { x: number; y: number; w: number; h: number } | null;
    lane: number;
    way: 1 | -1;
    under: number;
    wasUnder: boolean;
    wayOut: string | null;
    gone: boolean;
  } | null;
  /** Heaps of the net's dust in view, and how hard the bed shakes, 0 to 1 (T330, T331). */
  dust: number;
  shake: number;
  /** The shrimp running ahead of the net, and how much of each is seen through its dust (T332). */
  runners: { x: number; y: number; seen: number }[];
  /** How many plants a net has torn here (T333). */
  torn: number;
  /** How loud the net's engine is, 0 to 1. */
  throb: number;
  /** The strips of bed the nets have passed over, from one x to another (T250). */
  netPasses: { way: 1 | -1; lane: number; from: number; to: number }[];
}

/** What the browser test can ask about the animals: where each is, and how strong the rim is. */
export interface CreaturesSnapshot {
  /** A school also says how far its fish are from their places, in BL. */
  animals: { id: string; x: number; y: number; state: string; scattered?: number }[];
  rim: number;
  /** The sand volcanoes puffing now. */
  puffing?: string[];
  /** Food riding the current: each clump, and whether it is eaten on this pass (T112). */
  drifting?: { id: string; x: number; y: number; eaten: boolean }[];
  /** Each sea anemone's openness, 0 shut to 1 open, by id (T127). */
  anemones?: Record<string, number>;
}
