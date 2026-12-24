import Phaser from 'phaser';
import { app } from '../app';
import { MOOD_EXPRESSIONS, STAGE_LOOKS, withActivity, withConditions } from '../art/expressions';
import { COLORS, DEPTH, GAME_HEIGHT, GAME_WIDTH } from '../config';
import { Activity, type OtherShrimp } from '../core/activity/Activity';
import { Bonds } from '../core/bonds/Bonds';
import { EventBus } from '../core/events';
import { burrowOf } from '../core/creatures/crab';
import { FoodPatch } from '../core/food/FoodPatch';
import { Underfoot } from '../core/food/underfoot';
import { FeelingsModel, type FeelingsChange } from '../core/feelings/FeelingsModel';
import { gutFullness } from '../core/feelings/gut';
import { Pulse } from '../core/feelings/Pulse';
import { MOODS, type Mood } from '../core/feelings/mood';
import type { FeelingsContext } from '../core/feelings/types';
import type { GameEvents, ThreatKind } from '../core/gameEvents';
import { stageAfter } from '../core/molt/growth';
import type { MoltEvent } from '../core/molt/Molt';
import { Unsteady } from '../core/molt/Unsteady';
import { Habit } from '../core/feelings/habit';
import { Weighing } from '../core/feelings/weigh';
import { Grooming } from '../core/feelings/grooming';
import { Sleep } from '../core/feelings/sleep';
import { CardMoments } from '../core/progress/moments';
import { DaySleep, StingVisit } from '../core/progress/teach';
import { FarEngine } from '../core/world/farEngine';
import { Glare } from '../core/world/glare';
import { approach, rotateToward } from '../core/movement/angles';
import { moveCircle, type Bounds, type Obstacle } from '../core/movement/collision';
import { isClear } from '../core/npc/steer';
import { carried, currentAt, inCurrent, runAt, type Current } from '../core/movement/currents';
import { amongOthers } from '../core/npc/gathering';
import { doingNow } from '../core/journal/fieldNotes';
import { AFLOAT_BELOW, overBed } from '../core/movement/openWater';
import { pickMissing } from '../core/npc/losses';
import { seededRandom, seedOf } from '../core/random';
import { RibbonMemory, ribbons, type Ribbon, type ScentSource } from '../core/scent/ribbons';
import { ShrimpMotion, type Mover } from '../core/movement/ShrimpMotion';
import { ChaseView } from '../core/threat/chaseView';
import type { ThreatEvent } from '../core/threat/ThreatDirector';
import { distanceToCover, isUnder, nearestCover } from '../core/world/cover';
import { underRock } from '../core/coast/cave';
import { coastSeconds, dayAt, passTime, untilPhase } from '../core/world/coastClock';
import { tideStart } from '../core/world/tide';
import { DayCycle, next as nextPhase } from '../core/world/dayCycle';
import type { DayPhase } from '../core/feelings/types';
import { DiscoveryTracker, type Discoverable, type Pull } from '../core/world/discovery';
import { CHALLENGE_TARGETS } from '../data/challenges';
import { COAST_FOODS, FOOD_KINDS, type FoodKind, type LifeStage } from '../core/world/kinds';
import { inThin, thinPlaces } from '../core/world/thinWater';
import { sideToward, Stung, type Anemone } from '../core/creatures/anemone';
import { atSide, gapToRect, inRect, ZoneTracker, type Rect } from '../core/world/zones';
import { isFree, lifeAfter, newLife, type Life } from '../core/progress/life';
import type { LessonId } from '../core/progress/lessons';
import type { StoryMoment } from '../core/progress/storyAims';
import { isWayOpen } from '../core/progress/wayOut';
import { Spawning, type SpawnPhase } from '../core/spawn/Spawning';
import { ACTIONS } from '../core/input/actions';
import { RestSaver } from '../core/save/RestSaver';
import {
  areaFor,
  FIRST_AREA,
  isPlayableArea,
  farmPlace,
  pointFor,
  DRAWN_FOR,
  STAGE_IN,
  COAST_AREAS,
  STORY_AREAS,
  storyArea,
  type PlayableArea,
} from '../data/areas';
import type { AreaDef } from '../data/areas/types';
import { FOODS } from '../data/foods';
import { AIM_PROMPTS } from '../data/aims';
import { COMPANIONS } from '../data/shrimp';
import { FARM_LINES, FARM_SAID, saidWithChange } from '../data/story';
import {
  BLOWHOLE,
  CAVE,
  PLUNGE,
  BOND,
  BURROW,
  CAMERA,
  CHASE_VIEW,
  CREATURES,
  CLOUDS,
  CURIOSITY,
  CURRENT,
  DAY,
  FAR_ENGINE,
  FEAR,
  FEELINGS,
  FISH,
  FARM,
  FRAME,
  GRAZE,
  GROOMING,
  GREET,
  GUT,
  HABIT,
  HIDE,
  HUNGER,
  LESSON,
  LOSSES,
  MOLT,
  MOOD,
  MOOD_SCREEN,
  MOTION,
  NOTES,
  NPC,
  PULSE,
  REST,
  SAVE,
  SEA,
  SENSE,
  SOUND,
  SLEEP,
  SPAWN,
  STING,
  STORY,
  TEACH,
  TIDE,
  UNDERFOOT,
  WEIGH,
} from '../data/tuning';
import { debugState } from '../debug';
import { LastNight, type LastNightEvent } from '../core/farm/lastNight';
import { changedComfort, changedNights, opensAt, type PondChange } from '../core/farm/changes';
import { PondNights } from '../core/farm/pondNights';
import { SandLid } from '../entities/SandLid';
import { ShrimpRig } from '../entities/ShrimpRig';
import { i18n, t } from '../i18n';
import { debugRequested, drawnRequested, exploreTide, exploreTime } from '../platform/address';
import { paintedFile, paintedIn } from '../data/painted';
import { loadPainted } from '../art/paintedFiles';
import { onPageLeave } from '../platform/pageLeave';
import { loadArea, type CoverHandle, type LoadedArea, type Picture } from '../systems/AreaLoader';
import { Creatures, LIVE_KINDS, pelletsOf, THREAT_KINDS } from '../systems/Creatures';
import { AudioDirector } from '../systems/AudioDirector';
import { DayNight } from '../systems/DayNight';
import { MoodPresenter } from '../systems/MoodPresenter';
import { Rim } from '../systems/Rim';
import { keepLife, keepOtherLife } from '../systems/keep';
import { CLOSE, Molting } from '../systems/Molting';
import { MoltView } from '../systems/MoltView';
import { ProgressKeeper } from '../systems/ProgressKeeper';
import { FieldNotes } from '../systems/FieldNotes';
import { KeyTeacher } from '../systems/KeyTeacher';
import { LeafShadows } from '../systems/LeafShadows';
import { Narrator } from '../systems/Narrator';
import { StoryGuide } from '../systems/StoryGuide';
import { WayArrow } from '../systems/WayArrow';
import { StoryTeller, type StoryFrame } from '../systems/StoryTeller';
import { Threats } from '../systems/Threats';
import { TidalShore } from '../systems/TidalShore';
import { BlowholeView } from '../systems/BlowholeView';
import { ScentField } from '../systems/ScentField';
import { SandVolcanoes } from '../systems/SandVolcanoes';
import { Anemones } from '../systems/Anemones';
import { ShedShells } from '../systems/ShedShells';
import { DriftingFoods } from '../systems/DriftingFoods';
import { Streaks } from '../systems/Streaks';
import { EggCloud } from '../entities/EggCloud';
import { FarOthers } from '../entities/FarOthers';
import { SeaSnow } from '../entities/SeaSnow';
import { Shoal } from '../systems/Shoal';
import { Travellers } from '../systems/Travellers';
import { Pond, POND_ONE } from '../systems/Pond';
import { FarmGate, WILD_ONE } from '../systems/FarmGate';
import { FarmGuide } from '../systems/FarmGuide';
import { FarmPond, STRANGER } from '../systems/FarmPond';
import { ChangedPondStory } from '../systems/ChangedPondStory';
import { PondStory } from '../systems/PondStory';
import { WaterLight } from '../systems/WaterLight';
import { WaterSpecks } from '../systems/WaterSpecks';
import { Silt } from '../systems/Silt';
import { Rain } from '../systems/Rain';
import { Bubbles } from '../systems/Bubbles';
import { Clouds } from '../systems/Clouds';
import { CoastLife } from '../systems/CoastLife';
import type { GameHost } from './games';
import type { HudScene } from './HudScene';
import type { JournalHost } from './JournalScene';
import type { PondPageData } from './PondPageScene';

export interface PlayData {
  area?: string;
  /** Opened by `?explore=`: one place, no story. */
  explore?: boolean;
  /** Explore mode, or coming back from a save: where to start instead of the area's spawn, as the data file writes it. */
  at?: { x: number; y: number };
  /** The life so far, from the place before or from the save. A new one when left out. */
  life?: Life;
  /** Coming back to this place from the save, rather than arriving in it. */
  resume?: boolean;
  /** Arriving from the place before: the view fades in. */
  arriving?: boolean;
  /** The place it arrives from. In the free life it may come back from beyond (T163). */
  from?: PlayableArea;
  /** The colour it fades in from: black, unless the place before ended in light, as the bag does. */
  arrivingFrom?: { r: number; g: number; b: number };
  /** Cards found in the place before whose facts were not said there: said here, after the first line (T305). */
  facts?: readonly string[];
  /** "Another pond" (D51): what has changed in the farm's pond so far. Left out, the farm's own life. */
  changes?: readonly PondChange[];
}

/** The player's shrimp on the event bus. */
const PLAYER = 'player';
const NOTHING: ReadonlySet<LessonId> = new Set();
/** How firmly the antennae turn to where the pond draws the shrimp, 0 to 1. */
const CALLED = 0.75;
/** BL from the gate within which the wild one at its screen can be seen. */
const SEES_GATE = 4.5;

/**
 * The things of an area the shrimp can come to know: its creatures, its
 * foods, and the landmarks, obstacles and covers that have a journal entry. A food is
 * found by tasting it.
 */
function discoverables(area: AreaDef): Discoverable[] {
  const things: Discoverable[] = [];
  for (const creature of area.creatures ?? []) {
    // A hunter is known once it has come and gone, not by going to where it starts.
    if (THREAT_KINDS.has(creature.kind)) continue;
    things.push({
      id: `creature.${creature.kind}`,
      kind: 'creature',
      x: creature.x,
      y: creature.y,
      // An animal that moves is found where it is now, not where it started.
      ref: LIVE_KINDS.has(creature.kind) ? creature.id : undefined,
    });
    // On the bank, out of reach: they are found by looking at them from the water (T295).
    if (creature.kind === 'fiddlerCrab') {
      things.push({
        id: 'thing.crabPellets',
        kind: 'thing',
        ...burrowOf(creature, area.bodyLengthPx ?? 110),
        ref: pelletsOf(creature.id),
        within: CREATURES.pellets.seen,
      });
    }
  }
  for (const food of area.food ?? []) {
    things.push({ id: `food.${food.kind}`, kind: 'food', x: food.x, y: food.y });
  }
  for (const { discovery, x, y } of [...area.obstacles, ...(area.landmarks ?? [])]) {
    if (discovery) things.push({ id: discovery, kind: 'thing', x, y });
  }
  for (const shell of area.shedShells ?? []) {
    things.push({ id: 'thing.shedShell', kind: 'thing', x: shell.x, y: shell.y });
  }
  for (const anemone of area.anemones ?? []) {
    things.push({ id: 'creature.anemone', kind: 'creature', x: anemone.x, y: anemone.y });
  }
  for (const crab of area.coast?.sandCrabs ?? []) {
    things.push({ id: 'creature.sandCrab', kind: 'creature', x: crab.x, y: crab.y });
  }
  for (const cover of area.cover ?? []) {
    if (cover.discovery) {
      things.push({ id: cover.discovery, kind: 'thing', x: cover.x, y: cover.y, under: cover.r });
    }
  }
  return things;
}

/**
 * Play. Loads one area and lets the shrimp live in it. The story, which
 * chooses the area, comes in step 8. Until then Play opens the mangrove, and
 * `?explore=<area>` opens any area that has data.
 */
export class PlayScene extends Phaser.Scene implements JournalHost, GameHost {
  private areaId: PlayableArea = FIRST_AREA;
  private explore = false;
  private resume = false;
  private arriving = false;
  private from: PlayableArea | undefined;
  /** The free life: every way out open, and no story steps (doc 02; T163). */
  private free = false;
  private arrivingFrom = { r: 0, g: 0, b: 0 };
  private factsBefore: readonly string[] = [];
  private start: { x: number; y: number } | null = null;
  private area!: AreaDef;
  private loaded!: LoadedArea;
  private light!: WaterLight;
  private activity!: Activity<CoverHandle, FoodPatch>;
  private zones!: ZoneTracker;
  /** Moments that only a card waits for (T251). */
  private moments!: CardMoments;
  private bodyLengthPx = 110;
  private motion!: ShrimpMotion;
  private rig!: ShrimpRig;
  private mover!: Mover;
  private view = { x: 0, y: 0 };
  private lead = { x: 0, y: 0 };
  /** The view drawn back while the hunting fish is about (T318). */
  private chaseView!: ChaseView;

  private bus!: EventBus<GameEvents>;
  private feelings!: FeelingsModel;
  /** The heart, seen through the shell (doc 18, `pulse`). */
  private readonly pulse = new Pulse(PULSE);
  private discovery!: DiscoveryTracker;
  private things: Discoverable[] = [];
  private pull: Pull = { value: 0, target: null };
  /** Where the water is thin now, and whether the player is in it (doc 18, `thinWater`; T126). */
  private thin: Rect[] = [];
  private breathless = false;
  private presenter!: MoodPresenter;
  private audio!: AudioDirector;

  private patches: FoodPatch[] = [];
  /** The food with water over it: all of it, but where the tide has left some dry (T220). */
  private inWater: readonly FoodPatch[] = [];
  /** The shelter with water over it: all of it, but where the tide is out (T220). */
  private shelters: readonly CoverHandle[] = [];
  /** The rock the tide covers and leaves, where the place has it (T220). */
  private tidal: TidalShore | null = null;
  /** What lives on the coast after the story and nowhere else, or null in any other place (doc 17). */
  private coast: CoastLife | null = null;
  /** An octopus's arm has touched the player here (T227). */
  private armFelt = false;
  private blowhole: BlowholeView | null = null;
  private foodImages = new Map<FoodPatch, Picture>();
  private scent!: ScentField;
  private memory!: RibbonMemory;
  /** Sense shows a danger ribbon now, long enough to be seen (T207). */
  private sensedDanger = false;
  /** Sense shows at least one trail (doc 13, `narr.c1.sensed`). */
  private trails = false;
  /** Seconds of play, for the ribbon memory. */
  private clock = 0;
  /** The patch of the meal under way, once the mouth is on it, and whether it is a first taste. */
  private meal: { food: FoodPatch; first: boolean } | null = null;
  private wiggleLeft = 0;
  /** The gut was full on the last frame (doc 18, `gutLine`). */
  private gutWasFull = false;
  /** The player's favourite food, chosen at random for each life (T35). */
  private favourite: FoodKind = 'algaeFilm';
  /** The prompt showing now. How many times each has shown is kept in the life. */
  private promptNow: string | null = null;
  /** What the journal counts, the small line, and when to keep the life at rest. */
  private keeper!: ProgressKeeper;
  /** "What shrimp do": what the shrimp did or saw done (T130). */
  private notes!: FieldNotes;
  /** Seconds until the notes look again. */
  private notesIn = 0;
  private restSaver!: RestSaver;
  /** Where the life was last kept, as the data file writes it, or null for the place's start. */
  private keptAt: { x: number; y: number } | null = null;
  /** Last frame's activity and tuck, to tell when Sense or cover is left. */
  private wasSensing = 0;
  private wasTucked = false;
  /** Dug into the sand by day on the last frame (T166). */
  private wasBuriedByDay = false;
  /** The turtle's shadow lies over the player now, and whether this is the first time. */
  private turtleShade = { over: false, first: false };

  /** The other shrimp, and the player's bonds with them. Bonds are kept in the life. */
  private bonds!: Bonds;
  private shoal!: Shoal;
  /** Strangers passing through, where the area has them (T114). */
  private travellers: Travellers | null = null;
  /** A farm pond seen through its gate (D39). */
  private pond: Pond | null = null;
  /** The other life's pond from inside: its strangers, its wheels, the liner under Hide (T155). */
  private farm: FarmPond | null = null;
  /** How much brighter the other shrimp are drawn while the player is social (doc 10, "Screen"). */
  private lift = 0;
  /** The crabs, snails and fish that move, and the pale rim on what the shrimp is curious about. */
  private creatures!: Creatures;
  private volcanoes!: SandVolcanoes;
  /** The sea anemones, and the sting on the player (doc 18, "One item apart: the sting"; T127). */
  private anemones!: Anemones;
  private stung!: Stung;
  /** The player steered on the last step, which pauses the rubbing. */
  private steering = false;
  /** This sting's rubbing has begun: grooming is counted once a sting. */
  private rubbedThisSting = false;
  /** Just stung: the way the flip goes, straight away from the anemone, whatever is steered. */
  private flinchAway: { x: number; y: number } | null = null;
  private shells!: ShedShells;
  private drifting!: DriftingFoods;
  private streaks!: Streaks;
  /** Silt hanging in the water, drifting the way it runs (section 11 of the plan). */
  private specks: WaterSpecks | null = null;
  private silt: Silt | null = null;
  private bubbles: Bubbles | null = null;
  private rain: Rain | null = null;
  private underfoot = new Underfoot(UNDERFOOT);
  /** "A day's sleep" and "Not again": followed over a day, and over this visit (T159). */
  private daySleep = new DaySleep(TEACH.daySleep * DAY.length.day);
  private stingVisit = new StingVisit();
  /** The food pictures brightened now, to be put back. */
  private brightFood = new Set<FoodPatch>();
  /** Cloud shadows passing by day, where the place is open to the sky (section 11 of the plan). */
  private clouds: Clouds | null = null;
  /** Marine snow, where the place has it (doc 11, `fx.snow`). */
  private snow: SeaSnow | null = null;
  /** The spawning, and its eggs once begun (doc 12, `s5.spawn`; T123). */
  private spawning = new Spawning(SPAWN);
  private eggs: EggCloud | null = null;
  /** How much the view has closed in on the egg it follows. */
  private spawnZoom = 1;
  /** How far the view has drawn back over open water (T322). */
  private seaZoom = 1;
  /** One among the others gathered in the blue: a hunter no longer tells her apart (T321). */
  private amongMany = false;
  /** The others seen from far off, where some are gathered (T322). */
  private farOthers: FarOthers | null = null;
  /** The place's currents at their full run, and the share of it that runs now (T320). */
  private fullCurrents: readonly Current[] = [];
  /** Those that run until the story brings the others on, as they run now (T324). */
  private holding: Current[] = [];
  private flow = 1;
  /** The facts that the spawning left unsaid, for the next life's Drift (T323). */
  private untold: string[] = [];
  /** Seconds with no key held among the others, and no hunter about. */
  private stillFor = 0;
  /** Still among the others and not full grown, and told so (doc 13, `narr.c5.notYet`; T167). */
  private toldNotYet = false;
  /** Drifting food eaten in this unbroken swim (doc 12, `c3.seaweed`). */
  private onTheMove = 0;
  private rim!: Rim;
  /** The bird and what it does, and the cornered sequence (step 7). */
  private threats!: Threats;
  /** The player's molt (step 8), and how far the view has eased out with it. */
  private molting!: Molting;
  /** The molt from close, and its labels (T325, T326). */
  private moltView!: MoltView;
  /** Clumsy after the molt, until the balance is found again (doc 18, `unsteady`; T132). */
  private unsteady!: Unsteady;
  /** Leaves drifting overhead, and getting used to their shadows (doc 18, `habit`; T133). */
  private leaves!: LeafShadows | null;
  private habit!: Habit;
  /** One need set against another, for the card "Weighing it up" (doc 18, `weigh`; T134). */
  private weighing!: Weighing;
  /** An engine far off, once a life by day, where the place has one (doc 18, `farEngine`; T135). */
  private farEngine!: FarEngine | null;
  /** Sleep by day, tucked in or dug in (doc 18, `sleep`; T136). */
  private sleep!: Sleep;
  /** Cleaning its antennae, idle and at ease (doc 02; T160). */
  private grooming!: Grooming;
  /** Glare out on open sand by day (doc 18, `nightEyes`; T137). */
  private glare!: Glare;

  private hud: HudScene | null = null;

  /** Day and night, where the place has them (chapter 2 on), and how they are drawn. */
  private day: DayCycle | null = null;
  private dayNight: DayNight | null = null;
  /** Leaving for the next place: the view fades and the keys do nothing. */
  private leaving = false;
  /** The place to go to next, so the next place starts with its own hunger. */
  private leavingTo: PlayableArea | null = null;
  /** The other life's pond: its days and nights, and what each brings (doc 18, level 4; T156). */
  private nights: PondNights | null = null;
  /** What the pond asks and tells, and how far the body has turned dark, 0 to 1 (T192). */
  private pondStory: PondStory | null = null;
  private darkened = 0;
  /** Its gate in the bottom bank, and its last night, once begun (T157). */
  private gate: FarmGate | null = null;
  private lastNight: LastNight | null = null;
  /** "Another pond" (D51): the changes made so far, or null in the farm's own life. */
  private changes: readonly PondChange[] | null = null;
  /** Ate on the last frame. */
  private ate = false;
  /** The picture has gone white at its end: nothing more moves or sounds. */
  private white = false;
  /** The sand over the shrimp when it digs in, where the bed is sand. */
  private lid: SandLid | null = null;
  /** Seconds tucked or dug in, calm: "Rest until dusk" may be chosen after a few. */
  private calmTucked = 0;
  /** Resting until dusk: the day runs faster until it comes. */
  private restingToDusk = false;
  /** "Rest until dusk" was chosen on this frame: the key that chose it does not wake it. */
  private restBegunNow = false;
  /** The draws for who goes missing (D42), seeded so a run replays. */
  private lossRandom: () => number = Math.random;
  /** When the last tail flip began, by the scene's clock, for a sidestep. */
  private lastFlip = -Infinity;

  /** The life this place is part of. In explore mode, a life of its own. */
  private life: Life = newLife();
  /** The story and its narration. None in explore mode. */
  private narrator: Narrator | null = null;
  private teller: StoryTeller | null = null;
  /** The story's aim, small on the screen. None in the free life, nor on the farm, which has its own (D57). */
  private guide: StoryGuide | null = null;
  /** The buttons, taught as they are first of use (D58). None on the farm, where they are known. */
  private teacher: KeyTeacher | null = null;
  private arrow: WayArrow | null = null;

  constructor() {
    super('Play');
  }

  init(data: PlayData): void {
    this.areaId = data.area !== undefined && isPlayableArea(data.area) ? data.area : FIRST_AREA;
    this.explore = data.explore === true;
    this.resume = !this.explore && data.resume === true;
    this.changes = farmPlace(this.areaId) && data.changes ? [...data.changes] : null;
    const starts = this.explore || this.resume || this.changes !== null;
    this.start = starts && data.at ? pointFor(this.areaId, data.at.x, data.at.y) : null;
    this.keptAt = this.resume && data.at ? { ...data.at } : null;
    this.life = data.life ?? newLife();
    this.arriving = data.arriving === true;
    this.from = data.from;
    this.free = !this.explore && storyArea(this.areaId) !== null && isFree(this.life);
    this.arrivingFrom = data.arrivingFrom ?? { r: 0, g: 0, b: 0 };
    this.factsBefore = data.facts ?? [];
  }

  preload(): void {
    loadPainted(this, drawnRequested() ? [] : paintedIn(this.areaId), paintedFile);
  }

  create(): void {
    // The free life may come into a place from its far side (T163).
    const placed = areaFor(this.areaId, this.free ? this.from : undefined, {
      free: this.free,
      changes: this.changes ?? [],
    });
    const usual = areaFor(this.areaId).spawn;
    const cameBack = placed.spawn.x !== usual.x || placed.spawn.y !== usual.y;
    // Currents that run with the tide, the surf or the story change as it does: this place has its own.
    const area: AreaDef =
      placed.shore || placed.coast || placed.currentsAfter
        ? { ...placed, currents: (placed.currents ?? []).map((current) => ({ ...current })) }
        : placed;
    this.area = area;
    this.fullCurrents = placed.currents ?? [];
    this.flow = this.flowGoal;
    this.holding =
      this.flow === 0 ? (placed.currentsBefore ?? []).map((current) => ({ ...current })) : [];
    area.currents?.push(...this.holding);
    this.setClock(cameBack);
    this.tidal = area.shore
      ? new TidalShore(this, area, area.shore, coastSeconds(this.life))
      : null;
    this.blowhole =
      this.tidal && area.blowhole ? new BlowholeView(this, area.blowhole, area.id) : null;
    const water = this.tidal?.shore;
    const bounds: Bounds = { x: 0, y: 0, w: area.size.w, h: area.size.h };

    this.loaded = loadArea(this, area);
    this.bodyLengthPx = this.loaded.bodyLengthPx;
    this.creatures = new Creatures(this, area, this.bodyLengthPx);
    this.volcanoes = new SandVolcanoes(this, area, this.bodyLengthPx);
    this.anemones = new Anemones(this, area, this.bodyLengthPx);
    this.stung = new Stung(STING);
    this.steering = false;
    this.rubbedThisSting = false;
    this.flinchAway = null;
    this.shells = new ShedShells(this, area, this.bodyLengthPx);
    this.drifting = new DriftingFoods(this, area, this.bodyLengthPx);
    this.unsteady = new Unsteady(MOLT.unsteady);
    this.habit = new Habit(HABIT);
    this.weighing = new Weighing(WEIGH);
    this.sleep = new Sleep(SLEEP);
    this.grooming = new Grooming(GROOMING);
    this.glare = new Glare();
    this.farEngine = area.farEngine
      ? new FarEngine(FAR_ENGINE, (this.life.stats.farEngine ?? 0) > 0)
      : null;
    this.leaves = area.leaves
      ? new LeafShadows(this, { ...area, leaves: area.leaves }, this.bodyLengthPx)
      : null;
    this.streaks = new Streaks(this, area, this.bodyLengthPx);
    // Only now, as the streaks look for water that can run fast.
    if (area.currentsAfter) this.runSea();
    this.snow = area.snow ? new SeaSnow(this, area.snow === 'rises') : null;
    this.specks = area.snow ? null : new WaterSpecks(this, area, this.cameras.main.worldView);
    this.silt = area.silt ? new Silt(this, area, this.loaded.bodyLengthPx, area.silt) : null;
    this.underfoot = new Underfoot(UNDERFOOT);
    this.daySleep = new DaySleep(TEACH.daySleep * DAY.length.day);
    this.stingVisit = new StingVisit();
    this.bubbles = area.bubbles
      ? new Bubbles(this, area, this.loaded.bodyLengthPx, this.loaded.obstacles)
      : null;
    this.brightFood = new Set();
    this.clouds = area.sky ? new Clouds(this, area, area.sky) : null;
    this.rain =
      area.sky && area.rain ? new Rain(this, area, this.loaded.bodyLengthPx, area.sky) : null;
    this.spawning = new Spawning(SPAWN);
    this.eggs = null;
    this.spawnZoom = 1;
    this.untold = [];
    this.stillFor = 0;
    this.toldNotYet = false;
    this.onTheMove = 0;
    this.rim = new Rim();
    const obstacles = this.loaded.obstacles;

    // Kept out over the deep with the last shell still to change: back by the only shelter (T320).
    if (
      this.start &&
      this.flow === 0 &&
      overBed(area.bed, this.start.x, this.start.y) < AFLOAT_BELOW
    ) {
      this.start = null;
      this.keptAt = null;
    }
    const asked = this.start ? { ...area.spawn, ...this.start } : area.spawn;
    // Kept where the sea has since gone out: in the water nearest to there.
    const spawn = water
      ? { ...asked, ...water.keep(asked.x, asked.y, MOTION.radius * this.bodyLengthPx) }
      : asked;
    this.motion = new ShrimpMotion({ ...MOTION, bodyLengthPx: this.bodyLengthPx }, spawn);
    this.mover = (x, y, dx, dy) => {
      const to = moveCircle(x, y, dx, dy, this.motion.radiusPx, obstacles, bounds);
      return water ? water.keep(to.x, to.y, this.motion.radiusPx) : to;
    };
    const stage = STAGE_IN[this.areaId];
    this.rig = new ShrimpRig(this, this.bodyLengthPx, DEPTH.bedAnimals, STAGE_LOOKS[this.stage]);
    this.rig.update(0, this.motion);
    this.activity = new Activity<CoverHandle, FoodPatch>(
      HIDE,
      this.bodyLengthPx,
      GRAZE,
      GREET,
      BURROW,
    );
    this.lid = area.sand
      ? new SandLid(this, area.bed?.image ?? area.ground, this.bodyLengthPx, DEPTH.bedAnimals + 1)
      : null;
    this.calmTucked = 0;
    this.thin = [];
    this.breathless = false;
    this.lastFlip = -Infinity;
    this.restingToDusk = false;
    this.restBegunNow = false;
    this.zones = new ZoneTracker(this.loaded.zones);
    this.moments = new CardMoments();
    this.light = new WaterLight(this, area.light, area.dayCycle ? (area.sky ?? 0) : 0, area.id);
    this.light.shadeUnder(this.loaded.shades);
    // A place with a day cycle opens by day; explore mode may ask for another time.
    this.day = null;
    this.dayNight = null;
    if (area.dayCycle) {
      const phase: DayPhase = (this.explore ? exploreTime() : null) ?? 'day';
      // The other life's pond has days of its own, shorter, and no glowing plankton (T156).
      const pond = farmPlace(this.areaId);
      const changes = this.changes;
      this.day = new DayCycle(
        pond
          ? {
              ...DAY,
              length: changes ? FARM.changed.day : FARM.pond.day,
              night: FARM.pond.night,
            }
          : DAY,
        // In the free life the day goes on from place to place (T220).
        this.free && !pond
          ? dayAt(coastSeconds(this.life), DAY.length)
          : { phase: changes ? opensAt(changes) : phase, into: 0 },
      );
      this.dayNight = new DayNight(this, area, this.loaded.bodyLengthPx, this.light, {
        plankton: !pond,
      });
    }
    this.coast = area.coast
      ? new CoastLife(this, this.loaded, area.coast, this.bodyLengthPx, this.nowDark)
      : null;
    this.armFelt = false;
    this.leaving = false;
    this.leavingTo = null;

    // Feelings. What is found lives only as long as the scene until saving
    // comes in step 9.
    this.bus = new EventBus<GameEvents>();
    // In "Another pond" it is hungry enough to eat at any time.
    const hunger =
      (this.changes ? FARM.pond.feelings.hunger : null) ??
      this.life.hunger ??
      (HUNGER.start as Record<string, number>)[area.id] ??
      HUNGER.start.other;
    this.feelings = new FeelingsModel(FEELINGS, MOOD, { hunger });
    const own = this.stage;
    const range = own === 'larva' ? CURIOSITY.range.juvenile : CURIOSITY.range[own];
    this.discovery = new DiscoveryTracker(
      { range, weights: CURIOSITY.weights, find: CURIOSITY.find },
      this.bodyLengthPx,
      this.life.discoveries,
    );
    this.bus.on('discovery', ({ id }) => this.life.discoveries.add(id));
    this.things = discoverables(area);
    this.pull = { value: 0, target: null };
    this.enterZones();

    // Food, and the scent that leads to it.
    this.patches = [];
    this.foodImages = new Map();
    for (const { def, image } of this.loaded.foods) {
      const patch = new FoodPatch(
        def.id,
        def.kind,
        def.x,
        def.y,
        def.size * GRAZE.patchShare,
        FOODS[def.kind],
      );
      this.patches.push(patch);
      // Fuzz rides on its seagrass, which fades on its own when the shrimp is under it.
      if (def.kind !== 'seagrassFuzz') this.foodImages.set(patch, image);
      // On the farm pond's liner the film lies under green water (T155).
      if (farmPlace(this.areaId) && 'setTint' in image) image.setTint(FARM.pond.filmTint);
    }
    this.findWet();
    this.scent = new ScentField(this, this.bodyLengthPx, DEPTH.scent);
    this.memory = new RibbonMemory(SENSE.followWindow);
    this.clock = 0;
    this.meal = null;
    this.wiggleLeft = 0;
    // One she can find on the way: the coast's foods are beyond the story.
    const likes = FOOD_KINDS.filter((kind) => kind !== 'microalgae' && !COAST_FOODS.includes(kind));
    this.favourite =
      this.life.favourite ??
      likes[Math.floor(seededRandom(Date.now() >>> 0)() * likes.length)] ??
      'algaeFilm';
    this.life.favourite = this.favourite;
    this.promptNow = null;
    this.wasSensing = 0;
    this.wasTucked = false;
    this.wasBuriedByDay = false;
    this.turtleShade = { over: false, first: false };

    // Other shrimp. From chapter 2 they keep together as a shoal.
    this.bonds = new Bonds(BOND);
    this.bonds.load(this.life.bonds);
    this.shoal = new Shoal(this, {
      area,
      stage,
      bodyLengthPx: this.bodyLengthPx,
      obstacles,
      bounds,
      covers: this.loaded.covers,
      foods: this.patches,
      water,
      bonds: this.bonds,
      bus: this.bus,
      depth: DEPTH.bedAnimals,
      together: stage === 'subAdult' || stage === 'adult',
      missing: this.life.stats[`missing.${area.id}`] ?? 0,
      led: Object.keys(this.life.stats)
        .filter((key) => key.startsWith(`led.${area.id}.`))
        .map((key) => key.slice(`led.${area.id}.`.length)),
    });
    this.shoal.anemones = this.anemones.all;
    this.travellers = area.travellers
      ? new Travellers(this, this.shoal, area, this.bodyLengthPx, obstacles, bounds)
      : null;
    this.gather(area, obstacles);
    this.farOthers = area.gathering ? new FarOthers(this, SEA.gathering.count) : null;
    this.seaZoom = this.seaZoomGoal;
    this.amongMany = false;
    this.pond = area.pond ? new Pond(this, area.pond, this.bodyLengthPx, area.id) : null;
    this.farm =
      area.farmPond && farmPlace(this.areaId)
        ? new FarmPond(
            this,
            { ...area, farmPond: area.farmPond },
            this.bodyLengthPx,
            this.changes ?? [],
          )
        : null;
    this.gate =
      this.farm && area.farmPond
        ? new FarmGate(this, area.farmPond.gate, this.bodyLengthPx, FARM.pond.last.shoal.count)
        : null;
    this.lastNight = null;
    this.lossRandom = seededRandom(seedOf(`${area.id}:losses`));
    this.lift = 0;

    const camera = this.cameras.main;
    // The other life's pond has no story, as explore mode has none (doc 18, level 4).
    const place = this.explore ? null : storyArea(this.areaId);
    this.nights = !farmPlace(this.areaId)
      ? null
      : new PondNights(
          this.changes ? changedNights(this.changes, FARM.changed.thinAt) : FARM.pond.nights,
        );
    this.pondStory = null;
    this.darkened = 0;
    // In "Another pond" the body turned dark long ago.
    if (this.changes) this.darken(1);
    this.ate = false;
    this.white = false;
    const story = place !== null && !this.free;
    const life = this.life;
    this.threats = new Threats(this, {
      area,
      loaded: this.loaded,
      bodyLengthPx: this.bodyLengthPx,
      camera,
      gentle: app.settings.gentleMode,
      reducedMotion: () => app.settings.reducedMotion,
      seed: Date.now() >>> 0,
      // In the story the first bird waits for Sense, and one ambient bird may follow it.
      // Once it has gone, it does not come again on coming back from the save.
      // The channel's fish follow the shoal until they have come and gone twice.
      // The net comes once in the story.
      armed: story
        ? (id) => {
            if (id === 'bird.first') {
              return life.stepsDone.has('s1.sense') && !life.stepsDone.has('s1.bird');
            }
            if (id === 'net') return !life.stepsDone.has('s4.net');
            if (id === 'fish.blue') {
              return life.stepsDone.has('s5.molt') && !life.stepsDone.has('s5.spawn');
            }
            return !id.startsWith('fish.') || !life.stepsDone.has('s3.fish2');
          }
        : undefined,
      ambient:
        area.id === 'openSea' ? 0 : story ? ambientInStory(area.id, life.stepsDone) : undefined,
      netPassed: life.stepsDone.has('s4.net'),
    });
    this.shoal.watch(this.threats);
    this.molting = new Molting(
      this,
      this.bodyLengthPx,
      DEPTH.bedAnimals,
      STAGE_LOOKS[this.stage],
      Date.now() >>> 0,
    );
    // The body has the size of its molts, and the view with it.
    if (place) this.molting.restore(life.molts, DRAWN_FOR[this.areaId]);
    this.moltView = new MoltView(this.molting, this.bodyLengthPx, () => app.settings.reducedMotion);
    camera.setBackgroundColor(COLORS.deepTeal);
    this.presenter = new MoodPresenter(camera, {
      hud: () => this.hud,
      reducedMotion: () => app.settings.reducedMotion,
      nameFeelings: () => app.settings.nameFeelings,
      word: (mood) => t(`mood.${mood}`),
      drain: this.area.light?.drain,
    });
    this.view = { x: spawn.x, y: spawn.y };
    this.lead = { x: 0, y: 0 };
    this.chaseView = new ChaseView(CHASE_VIEW, this.bodyLengthPx);
    this.aim();
    if (this.arriving) {
      const { r, g, b } = this.arrivingFrom;
      camera.fadeIn(STORY.leaveFade * 1000, r, g, b);
    }

    // Said each time: a scene launched with nothing keeps what it was launched with before.
    this.scene.launch('Hud', { dark: false });
    this.hud = this.scene.get('Hud') as HudScene;
    this.audio = new AudioDirector(this, {
      area: this.areaId,
      bus: this.bus,
      hud: () => this.hud,
      pace: {
        walk: MOTION.walkSpeed * this.bodyLengthPx,
        swim: MOTION.swimSpeed * this.bodyLengthPx,
      },
      favourite: () => this.favourite,
      music: !farmPlace(this.areaId),
    });

    // What the journal counts. Explore mode counts too, in a life of its own that is never kept.
    this.keeper = new ProgressKeeper(this.bus, this.life, this.areaId, () => this.hud, {
      arrived: !this.resume,
      author: debugRequested(),
      find: (id) => {
        if (this.discovery.add(id)) this.found(id);
      },
      ring: (bells) => this.audio.ring(bells),
      otherLife: farmPlace(this.areaId),
    });
    this.keeper.progress.record.bonds = this.life.bonds;
    this.notes = new FieldNotes(this.keeper, this.life, this.areaId);
    this.notesIn = 0;
    if (this.discovery.add(`place.${this.areaId}`)) this.found(`place.${this.areaId}`);
    this.keepOtherLife();
    this.restSaver = new RestSaver(SAVE);
    if (!this.resume && place) {
      // Each chapter's start is kept (doc 02, "Saving"), and in the free life each arrival.
      if (cameBack) this.keptAt = pointFor(this.areaId, spawn.x, spawn.y);
      keepLife(app.store, this.life, { area: place, stage: this.stage, at: this.keptAt });
      this.restSaver.savedNow();
    }

    // The story of this place, told one line at a time.
    this.narrator = null;
    this.teller = null;
    this.guide = story ? new StoryGuide(() => this.hud) : null;
    const teacher = new KeyTeacher(() => this.hud, life);
    this.teacher = farmPlace(this.areaId) || teacher.finished ? null : teacher;
    this.bus.on('greeting', ({ a, b }) => {
      if (a === PLAYER || b === PLAYER) this.teacher?.did('greet');
    });
    this.arrow = story ? new WayArrow(this) : null;
    if (place) {
      const narrator = new Narrator(() => this.hud, life.narrated, life.placesSeen);
      this.narrator = narrator;
      narrator.prepare(place);
      this.teller = new StoryTeller(this.bus, narrator, life, place, this.favourite);
      this.bus.on('step:done', ({ id }) => {
        if (id === 's1.bird') this.threats.director.ambientLeft = 1;
        // After the dawn fish, the lagoon's fish may come at any time.
        if (id === 's2.fish') this.threats.director.ambientLeft = Infinity;
        // The net scatters the shoal; found again, it goes on with the player (T121).
        if (id === 's4.net') this.shoal.regroupAt(this.regroupPoint());
        if (id === 's4.shoal') this.shoal.regroupAt(null);
        // The water runs, and those who waited by the rock go on with her (T320).
        if (id === area.currentsAfter) this.shoal.regroupAt(null);
        // Still among the others, full grown: it happens (T31, T123).
        if (id === 's5.spawn') this.beginSpawning();
      });
      // In the free life the net comes again, and the shoal gathers again after it.
      if (this.free) {
        this.bus.on('threat:stage', ({ kind, stage: at }) => {
          if (kind === 'net' && at === 'release') this.shoal.regroupAt(this.regroupPoint());
        });
      }
      if (life.stepsDone.has('s4.net') && !life.stepsDone.has('s4.shoal')) {
        this.shoal.regroupAt(this.regroupPoint());
      }
      // Until the water runs, the shoal waits by the rock, and shows where it is (T320).
      if (this.flow === 0) this.shoal.regroupAt(area.journey?.[0] ?? null);
      narrator.enter(place);
      this.teller.arrive();
      // Cards that arriving unlocked, or the last moments of the place before: their facts follow the place's first line (D48).
      for (const id of [...this.factsBefore, ...this.keeper.cardsOnArrival]) narrator.fact(id);
      if (this.day) this.teller.dayPhase(this.day.phase, false);
    }
    // The other life: an aim at a time, what comes of it, and the facts (D48, D50).
    if (this.farm && this.nights) {
      this.narrator = new Narrator(() => this.hud, life.narrated, life.placesSeen, FARM_LINES);
      this.narrator.prepareLines(this.changes ? saidWithChange(this.changes) : FARM_SAID.pond);
      const guide = new FarmGuide(
        this.narrator,
        () => this.hud,
        life,
        () => this.keepOtherLife(),
      );
      this.pondStory = this.changes
        ? new ChangedPondStory(guide, this.nights, this.farm, this.changes)
        : new PondStory(guide, this.nights, this.farm, () => this.beginMolt());
    }
    this.answerDay([]);

    debugState.player = () => ({
      x: this.motion.x,
      y: this.motion.y,
      heading: this.motion.heading,
      mode: this.motion.mode,
      height: this.motion.height,
      area: this.area.id,
      explore: this.explore,
      free: this.free,
      size: this.molting.growth,
      bedFills: this.loaded.bedUnder(this.cameras.main.worldView),
      activity: this.activity.name,
      tucked: this.activity.tucked,
      zones: [...this.zones.current],
      molt: this.molting.molt.stage,
      molts: this.life.molts,
      near: this.moltView.amount,
      unsteady: this.unsteady.active,
      leaves: this.leaves?.count ?? 0,
      farEngine: this.farEngine?.on === true,
      asleep: this.sleep.asleep,
      grooming: this.grooming.on,
      rested: this.feelings.has('rested'),
      shortOfSleep: this.feelings.has('shortOfSleep'),
      slept: this.sleep.slept,
      glare: this.glare.on,
      clouds: this.clouds?.count ?? 0,
      moonlight: this.light.moonlight,
      murk: this.light.murkiness,
      parted: this.loaded.parted,
      silt: this.silt?.count ?? 0,
      underfoot: this.underfoot.last,
      bubbles: this.bubbles?.count ?? 0,
      rain: this.rain?.showers.intensity ?? 0,
      rings: this.rain?.count ?? 0,
      stain: this.rain?.showers.stain ?? 0,
      steps: [...this.life.stepsDone],
      aim: this.guide?.current ?? null,
      aimsDone: [...(this.guide?.done ?? [])],
      wayShown: this.arrow?.visible === true ? (this.guide?.arrow ?? null) : null,
      spawning: this.spawning.phase,
      seconds: this.life.playSeconds,
      sea: this.farOthers
        ? {
            flow: this.flow,
            zoom: this.seaZoom,
            afar: this.farOthers.shown,
            among: this.amongMany,
          }
        : null,
      narration: this.narrator?.showing ?? null,
      leaving: this.leavingTo,
      prompt: this.promptNow,
      breathless: this.feelings.has('breathless'),
      sting: this.stung.phase,
      pulse: this.pulse.beatsPerSecond,
      gut: gutFullness(this.feelings.values.hunger, GUT),
      farm: this.farm
        ? {
            others: this.farm.crowd.members.length,
            close: this.farm.close,
            crowded: this.farm.crowded,
            ...this.farm.shown,
            changes: this.changes ? [...this.changes] : null,
            scraping: this.farm.scrape.scraping,
            cards: [...this.life.cards],
            day: this.nights?.day ?? 0,
            thin: this.thin.length > 0,
            follower: this.farm.followerAway,
            soft: this.molting.molt.stage === 'soft',
            last: this.lastNight?.stage ?? null,
            aim: this.pondStory?.aim ?? null,
            aimsDone: [...(this.pondStory?.done ?? [])],
            air: this.farm.air,
            dark: this.darkened,
            gate: this.gate
              ? { ...this.gate.shown, away: this.gate.fromMouth(this.motion.x, this.motion.y) }
              : null,
          }
        : null,
      pond: this.pond
        ? {
            water: this.inPondWater,
            atMesh: this.pond.greetable.length > 0,
            moment: this.shoal.gateStage,
          }
        : null,
    });
    debugState.day = () =>
      this.day && this.dayNight
        ? {
            phase: this.day.phase,
            left: this.day.left,
            light: { ...this.day.light },
            ambient: this.threats.director.ambientFactor,
            ...this.dayNight.snapshot,
          }
        : null;
    debugState.coast = () => this.coast?.snapshot ?? null;
    debugState.tide = () => (this.tidal ? { ...this.tidal.tide } : null);
    debugState.scent = () => this.scent.snapshot;
    debugState.shrimp = () => this.shoal.snapshot;
    debugState.creatures = () => ({
      animals: this.creatures.snapshot,
      rim: this.rim.snapshot,
      puffing: this.volcanoes.puffing,
      anemones: this.anemones.openness,
      drifting: this.drifting.places,
    });
    debugState.threat = () => this.threats.snapshot;
    debugState.audio = () => this.audio.snapshot;
    debugState.feelings = () => ({
      values: { ...this.feelings.values },
      mood: this.feelings.mood,
      forced: this.feelings.forcedMood,
      conditions: this.feelings.conditionList,
      waryLeft: this.feelings.waryRemaining,
      discovered: [...this.discovery.known],
      curiousAbout: this.pull.target?.id ?? null,
    });

    // `?debug`: F9 cycles the forced mood, to look at each one. F10 calls
    // the bird at once. F8 brings the molt signal, and Shift and F8 a
    // companion's, the nearest. F6 sends a drifting leaf over the shrimp. F2
    // brings a shower where a place has rain.
    const stopDebug = debugRequested()
      ? app.keyboard.onDebugKey((key) => {
          if (key === 'mood') this.cycleMood();
          else if (key === 'threat') this.threats.callThreat(this.motion.x, this.motion.y);
          else if (key === 'time') this.nextTime();
          else if (key === 'herMolt') this.shoal.moltNearest();
          else if (key === 'leaf') this.leaves?.send(this.motion);
          else if (key === 'travellers') this.travellers?.now();
          else if (key === 'rain') this.rain?.showers.now();
          else this.beginMolt();
        })
      : null;

    // If the tab loses focus, the game pauses.
    const stopBlur = app.keyboard.onBlur(() => this.openPause());
    const stopLeave = onPageLeave(() => this.keepNow());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      stopBlur();
      stopLeave();
      stopDebug?.();
      this.bus.clear();
      debugState.player = null;
      debugState.feelings = null;
      debugState.scent = null;
      debugState.shrimp = null;
      debugState.creatures = null;
      debugState.threat = null;
      debugState.audio = null;
      debugState.day = null;
      debugState.tide = null;
      debugState.coast = null;
      this.audio.destroy();
      this.dayNight?.destroy();
      this.lid?.destroy();
      // In the story the next place starts with its own hunger (doc 10, "Hunger").
      this.life.hunger = this.leavingTo && !this.free ? null : this.feelings.values.hunger;
      this.teller?.destroy();
      this.keeper.destroy();
      this.narrator?.clear();
      this.threats.destroy();
      this.molting.destroy();
      this.scent.destroy();
      this.arrow?.destroy();
      this.arrow = null;
      this.shoal.destroy();
      this.pond?.destroy();
      this.pond = null;
      this.farm?.destroy();
      this.farm = null;
      this.gate?.destroy();
      this.gate = null;
      this.rig.destroy();
      this.hud = null;
      this.scene.stop('Hud');
    });
  }

  override update(_time: number, deltaMs: number): void {
    const actions = app.actions;
    if (this.white) return;

    if (actions.justPressed('pause')) {
      this.teacher?.did('pause');
      this.openPause();
      return;
    }
    if (actions.justPressed('journal')) {
      this.teacher?.did('journal');
      this.openJournal();
      return;
    }

    // A slow frame is played as several short steps, so the shrimp covers the
    // same ground whatever the frame rate.
    const frame = Math.min(deltaMs / 1000, FRAME.longest);
    // Gentle mode can be changed from the pause menu's settings.
    this.threats.director.gentle = app.settings.gentleMode;
    // Cornered, in the molt itself, and through the spawning, the keys do nothing.
    const locked =
      this.threats.cornered.running ||
      this.molting.molt.locked ||
      this.spawning.running ||
      this.leaving ||
      this.lastNight?.stage === 'cut';
    const sequence = this.threats.cornered.update(frame);
    // Soft after a molt, the shrimp moves at half speed.
    const slow = this.molting.molt.speed * (this.lastNight?.hold ?? 1);
    const axisNow = actions.axis();
    // No key held: in the gathering, the spawning comes of it (doc 12, `s5.spawn`).
    const anyKey = axisNow.x !== 0 || axisNow.y !== 0 || ACTIONS.some((one) => actions.isDown(one));
    // A held Hide keeps the shrimp tucked in; any other key wakes it (doc 18, `sleep`).
    const stirring =
      axisNow.x !== 0 ||
      axisNow.y !== 0 ||
      ACTIONS.some((one) => one !== 'hide' && actions.isDown(one));
    const { gathering } = this.area;
    const among = gathering !== undefined && this.zones.current.has(gathering);
    this.stillFor = locked || anyKey || !among || this.threats.about ? 0 : this.stillFor + frame;
    // Stung: slower until the rubbing is done, and slow to go back to where it hurt (doc 18).
    const sting = locked
      ? 1
      : this.stung.speed *
        this.stung.keep(this.motion.x, this.motion.y, axisNow, this.bodyLengthPx);
    const own = locked
      ? { x: 0, y: 0 }
      : { x: axisNow.x * slow * sting, y: axisNow.y * slow * sting };
    const tailFlip = !locked && actions.justPressed('tailFlip');
    let dart = tailFlip;
    if (sequence.flip) dart = this.flipAway();
    if (sequence.place) {
      const inCover = this.wake();
      this.teller?.woke(inCover);
    }
    if (sequence.done) {
      this.feelings.stimulus('cornered');
      this.bus.emit('cornered', { kind: this.threats.director.kind ?? 'bird' });
    }
    this.restBegunNow = false;
    if (!locked && actions.justPressed('interact') && this.mayRest()) {
      this.activity.rest();
      this.restingToDusk = true;
      this.restBegunNow = true;
      this.teller?.rested();
    }
    let darted = false;
    let remaining = frame;
    let eating = false;
    // The animals that move are found where they are now.
    for (const thing of this.things) {
      const now = thing.ref ? this.creatures.where(thing.ref) : null;
      if (now) {
        thing.x = now.x;
        thing.y = now.y;
      }
      if (thing.ref) thing.away = !this.creatures.seen(thing.ref);
    }
    while (remaining > 1e-6) {
      const dt = Math.min(remaining, FRAME.step);
      this.clock += dt;
      // Brushing an anemone's open tentacles: it stings, and the body flips away by itself.
      if (!locked && this.stung.mayBeStung) {
        const anemone = this.anemones.touching(this.motion.x, this.motion.y, this.motion.heading);
        if (anemone) dart = this.stungBy(anemone);
      }
      // Hiding and grazing walk the body by themselves; otherwise the player's own direction.
      const before = this.activity.name;
      const result = this.activity.update(
        this.activityInput(dt, own, dart, locked),
        this.shelters,
        this.edible,
      );
      const { axis } = result;
      // Greeting turns the head to the other shrimp; the body stays where it is.
      if (result.face !== undefined) {
        this.motion.heading = rotateToward(this.motion.heading, result.face, MOTION.turnRate * dt);
      }
      // Antennae touched through the pond's mesh: a greeting, with nobody to bond with.
      if (result.greeted === POND_ONE) {
        this.bus.emit('greeting', { a: PLAYER, b: POND_ONE });
        this.shoal.pondGreeted();
      } else if (result.greeted?.startsWith(STRANGER) || result.greeted === WILD_ONE) {
        // A stranger of the farm pond, or the wild one at the gate's screen:
        // antennae touched, and nobody to bond with.
        this.bus.emit('greeting', { a: PLAYER, b: result.greeted });
        if (result.greeted !== WILD_ONE) this.pondStory?.greeted();
      } else if (result.greeted) this.shoal.playerGreeted(this.clock, result.greeted);
      if (result.called) this.shoal.playerCalled(this.clock);
      eating = this.stepMeal(dt, before, result.eating);
      for (const patch of this.patches) patch.step(dt);
      for (const alarm of this.shoal.takeAlarms()) {
        this.feelings.stimulus('alarm');
        this.alarmedBy(alarm.from);
        // A fright passed on from another shrimp (T130).
        this.notes.did(['alarm']);
      }
      this.stepSting(dt, own.x !== 0 || own.y !== 0);
      this.stepGrooming(dt, !locked && !anyKey && !dart);
      this.stepFeelings(dt, axis.x !== 0 || axis.y !== 0 || dart);
      this.shoal.playerMolting = this.molting.molt.guarded;
      this.shoal.step(dt, this.clock, {
        x: this.motion.x,
        y: this.motion.y,
        heading: this.motion.heading,
        mode: this.motion.mode,
        activity: this.activity.name,
        under: this.activity.tucked ? this.activity.cover : null,
        eating,
        hunger: this.feelings.values.hunger,
      });
      // Two of them answered the same alarm differently (doc 18, `notAllSame`; T166).
      if (this.shoal.takeAnswers()) this.keeper.count('answeredApart');
      this.travellers?.update(dt, this.cameras.main.worldView, this.motion);
      // A Close companion began to lead the player to food: once a chapter. A favourite seen eaten.
      for (const id of this.shoal.takeLed()) {
        this.keeper.count(`led.${this.areaId}.${id}`);
        this.notes.did(['follow']);
      }
      for (const id of this.shoal.takeFavourites()) this.keeper.count(`favourites.${id}`);
      // Stayed with a companion through her whole molt: the journal remembers it (doc 12, `c2.molt`).
      for (const id of this.shoal.takeStayed()) {
        this.keeper.count('stayedThroughMolt');
        this.keeper.count(`stayedWith.${id}`);
      }
      // Beyond the bed, in open water, the shrimp only swims (T122).
      this.motion.bed = overBed(this.area.bed, this.motion.x, this.motion.y);
      // A flip goes the way the player steers; stung, it goes away from the anemone.
      const way = this.flinchAway ?? axis;
      this.flinchAway = null;
      const moved = this.motion.step(dt, { x: way.x, y: way.y, dart }, this.mover);
      this.drift(dt);
      this.stepFarm(dt);
      this.stepMolt(dt);
      this.stepUnsteady(dt);
      this.stepLeaves(dt);
      this.stepFarEngine(dt);
      if (moved.darted) {
        this.lastFlip = this.clock;
        this.feelings.stimulus('tailFlip');
        this.bus.emit('tailflip', { who: PLAYER });
        if (this.shoal.playerFlipped(this.clock, this.motion.x, this.motion.y)) {
          this.teller?.startledStranger();
        }
        this.creatures.flip(this.motion.x, this.motion.y);
        this.farm?.crowd.startledBy(this.motion.x, this.motion.y);
      }
      darted = darted || moved.darted;
      this.answerThreat(this.threats.step(dt, this.threatPlayer(moved.darted)));
      for (const kind of this.threats.felt(PLAYER, this.motion.x, this.motion.y)) {
        this.feelings.stimulus(kind);
      }
      // The net's engine growing, and its grid overhead, are felt for as long as they last.
      for (const { kind, amount } of this.threats.ongoing(this.motion.x, this.motion.y, dt)) {
        this.feelings.stimulus(kind, amount);
      }
      dart = false;
      remaining -= dt;
    }

    this.enterZones(frame);
    this.leaveBy();
    this.stepDay(frame);
    this.stepTide(frame);
    this.stepCoast(frame);
    this.stepSleep(frame, locked, stirring);
    this.stepGlare();
    this.threats.enter(this.motion.x, this.motion.y);
    this.threats.draw(frame, this.motion);
    this.moltView.update(frame, own.x !== 0 || own.y !== 0 || darted, this.narrator);
    this.loaded.update(frame, this.motion.x, this.motion.y, this.moltView.clear);
    this.pond?.update(frame, this.motion);
    // Passing the pond's gate finds its place in the journal (doc 11, `place.wall`).
    const passed = this.area.pond?.discovery;
    if (passed && (this.shoal.gateStage ?? 'before') !== 'before' && this.discovery.add(passed)) {
      this.found(passed);
    }
    // Walking up to a hermit crab without sending it into its shell (doc 12, "Slowly").
    if (this.creatures.update(frame, this.motion) > 0) this.keeper.count('gentle.hermitCrab');
    this.watchTurtle();
    this.watchMoments();
    this.volcanoes.update(frame);
    this.anemones.update(frame);
    this.shells.update(frame);
    this.eatOnTheMove();
    this.drifting.update(frame);
    this.streaks.update(frame, this.cameras.main.worldView);
    this.snow?.update(frame, this.cameras.main.worldView);
    this.specks?.update(frame, this.cameras.main.worldView);
    this.silt?.update(
      frame,
      {
        x: this.motion.x,
        y: this.motion.y,
        heading: this.motion.heading,
        mode: this.motion.mode,
        burrowDepth: this.activity.burrowDepth,
      },
      this.threats.rushing,
    );
    this.bubbles?.update(frame, this.motion);
    this.stepClouds(frame);
    this.stepRain(frame);
    this.stepSpawning(frame);
    this.stepSea(frame);
    this.rim.set(this.rimmed());
    this.rim.update(frame);
    for (const [patch, image] of this.foodImages) image.setAlpha(0.15 + 0.85 * patch.amount);
    this.stepUnderfoot(frame);
    this.wiggleLeft = Math.max(0, this.wiggleLeft - frame);
    this.molting.draw(frame, this.moltView.amount);
    this.rig.setGrowth(this.molting.growth);
    this.rig.setAlpha(this.feelings.has('soft') ? MOLT.softAlpha : 1);
    const beats = this.pulse.step(frame, {
      mood: this.feelings.mood,
      wary: this.feelings.has('wary'),
      startled: this.feelings.has('startled'),
      asleep: this.sleep.asleep,
    });
    if (beats > 0) this.audio.heartbeat(this.pulse.beatsPerSecond);
    this.ate = eating;
    this.rig.update(frame, this.motion, this.feel(eating));
    this.lid?.update(this.motion.x, this.motion.y, this.motion.heading, this.activity.burrowDepth);
    const lift = this.feelings.mood === 'social' ? MOOD_SCREEN.socialLift : 0;
    this.lift += (lift - this.lift) * approach(frame, MOOD.screen);
    this.shoal.draw(frame, this.cameras.main.worldView, this.lift);
    this.farm?.draw(frame, this.motion);
    this.stepLastNight(frame);
    this.gate?.draw(frame, this.lastNight?.pull ?? 0);
    if (this.lastNight) {
      const pull = this.lastNight.pull / FARM.pond.last.drain.pull.to;
      this.audio.rush(pull > 0 ? Math.pow(pull, SOUND.farm.drainCurve) : 0);
    }
    this.audio.netDrag(this.threats.drag);
    this.scrapeLiner(frame, locked, own);
    this.stepPondStory(frame);
    this.showScent(frame);
    this.tellStory(frame);
    this.showPrompt(own, locked);
    this.hud?.hush(this.threats.cornered.darkness);
    this.presenter.update(frame, {
      mood: this.feelings.mood,
      waryLeft: this.feelings.waryRemaining,
      x: this.motion.x,
      y: this.motion.y,
      target: this.feelings.mood === 'curious' ? this.pull.target : null,
      sensing: this.activity.name === 'sensing',
      shaded: this.threats.underGrid(this.motion.x, this.motion.y),
      asleep: this.sleep.asleep,
      glare: this.glare.on,
    });
    this.audio.update(frame, {
      mood: this.feelings.mood,
      hidden: this.feelings.has('hidden'),
      wary: this.feelings.has('wary'),
      waryLeft: this.feelings.waryRemaining,
      frozen: this.feelings.has('frozen'),
      soft: this.feelings.has('soft'),
      dark: this.threats.cornered.darkness,
      asleep: this.sleep.asleep,
      underRock: this.coast?.underRock ?? 0,
      mode: this.motion.mode,
      speed: Math.hypot(this.motion.vx, this.motion.vy),
      activity: this.activity.name,
      depth: this.activity.burrowDepth,
    });
    this.follow(frame);
    this.hud?.label(this.moltView.labels(this.motion, this.cameras.main));
    this.teach(frame, own, locked, darted && !locked);
    this.keep(frame, own, locked);
  }

  /**
   * "What shrimp do" (T130): what the shrimp is doing, and what the others
   * close by are seen doing. A few times a second, not every frame.
   */
  private takeNotes(own: { x: number; y: number }): void {
    const { x, y } = this.motion;
    const bl = this.bodyLengthPx;
    const grazing = this.activity.name === 'grazing';
    const steering = own.x !== 0 || own.y !== 0;
    this.notes.did(
      doingNow({
        mode: this.motion.mode,
        activity: this.activity.name,
        tucked: this.activity.tucked,
        soft: this.feelings.has('soft'),
        wary: this.feelings.has('wary'),
        axis: own,
        water: currentAt(this.area.currents ?? [], x, y),
        heldBack: steering && this.stung.keep(x, y, own, bl) < 1,
        eatingFavourite: grazing && this.meal?.food.kind === this.favourite,
        grazingBeside: grazing && this.shoal.grazingNear(x, y, NOTES.beside * bl),
      }),
    );
    this.notes.saw(this.shoal.seenNear(x, y, NOTES.seen * bl));
  }

  /**
   * What the journal counts on each frame, Sense and cover as they are left,
   * and keeping the life at each rest under cover (doc 02, "Saving").
   */
  private keep(frame: number, own: { x: number; y: number }, locked: boolean): void {
    const { x, y } = this.motion;
    const bl = this.bodyLengthPx;
    const sensing = this.activity.name === 'sensing';
    if (sensing) this.wasSensing += frame;
    else if (this.wasSensing > 0) {
      this.bus.emit('sense:used', { seconds: this.wasSensing });
      this.wasSensing = 0;
    }
    const tucked = this.activity.tucked;
    if (tucked !== this.wasTucked) {
      const coverId = this.activity.cover?.id ?? '';
      if (tucked) this.bus.emit('cover:entered', { who: PLAYER, coverId });
      else this.bus.emit('cover:left', { who: PLAYER, coverId, wary: this.feelings.has('wary') });
      this.wasTucked = tucked;
    }
    // Dug into the sand while it is day, whatever the hour it began (doc 18, `rightSand`; T166).
    const buried =
      tucked && this.activity.name === 'burrowing' && this.onSand && this.day?.phase === 'day';
    if (buried && !this.wasBuriedByDay) this.keeper.count('buriedByDay');
    this.wasBuriedByDay = buried;
    this.life.playSeconds += frame;
    this.notesIn -= frame;
    if (this.notesIn <= 0) {
      this.notesIn = NOTES.every;
      this.takeNotes(own);
    }
    this.keeper.update(frame, {
      watchWave: this.creatures.wavingNear(x, y, 3 * bl),
      hiddenTogether: tucked && this.shoal.hiddenNear(x, y, 1.5 * bl),
      followTurtle: this.creatures.turtleNear(x, y, CREATURES.turtle.follow),
      allThreeClose: this.shoal.allCompanionsNear(x, y, STORY.allThree * bl),
      // Still, touching a Close companion who rests too (doc 12, `c5.rest`; T123).
      restClose: this.shoal.restingAgainstClose(x, y),
    });
    const place = this.explore ? null : storyArea(this.areaId);
    if (!place) return;
    const resting =
      tucked &&
      own.x === 0 &&
      own.y === 0 &&
      !locked &&
      this.threats.director.stage === 'idle' &&
      this.molting.molt.stage === 'none';
    if (this.restSaver.step(frame, resting)) {
      this.life.hunger = this.feelings.values.hunger;
      const at = pointFor(this.areaId, x, y);
      this.keptAt = at;
      if (keepLife(app.store, this.life, { area: place, stage: this.stage, at })) {
        this.keeper.say('saved', t('notice.saved'));
      }
    }
  }

  /** The player is in the water let out of a pond: it will not eat, and smells nothing it knows. */
  private get inPondWater(): boolean {
    return this.pond?.tainted(this.motion.x, this.motion.y) ?? false;
  }

  /**
   * The food the player may graze: none while in the pond's water (doc 18,
   * "Level 3"), or in thin water (doc 18, `thinWater`).
   */
  private get edible(): readonly FoodPatch[] {
    return this.inPondWater || this.breathless ? [] : this.inWater;
  }

  /** The food and shelter the water covers now. Out of it nothing can be smelled or reached (T220). */
  private findWet(): void {
    const water = this.tidal?.shore;
    this.inWater = water ? water.wet(this.patches) : this.patches;
    this.shelters = water ? water.wet(this.loaded.covers) : this.loaded.covers;
  }

  /** Every other shrimp the player's Greet may reach: the shoal, and one at the pond's mesh. */
  private get greetable(): OtherShrimp[] {
    if (this.farEngine?.on === true) return [];
    if (this.farm) {
      const { x, y } = this.motion;
      return [...this.farm.greetable(x, y), ...(this.gate?.greetable(x, y) ?? [])];
    }
    if (!this.pond) return this.shoal.greetable;
    // The one behind the mesh first, until antennae have touched. Brise goes to the
    // mesh too and stands nearer, so Greet would always find her instead (T164).
    const behind = this.pond.greetable;
    const { x, y } = this.motion;
    if (this.shoal.meshWaits && this.activity.greetable(x, y, behind)) return behind;
    return [...this.shoal.greetable, ...behind];
  }

  private activityInput(dt: number, own: { x: number; y: number }, dart: boolean, locked = false) {
    const actions = app.actions;
    const held = (action: 'hide' | 'interact' | 'sense' | 'greet') =>
      !locked && actions.isDown(action);
    return {
      dt,
      x: this.motion.x,
      y: this.motion.y,
      heading: this.motion.heading,
      // Through the molt itself no key does anything: under cover it stays as it was put
      // there, and dug in it comes out, since a prawn molts on the sand (WASSENBERG1984; T325).
      hide: held('hide'),
      interact: held('interact'),
      sense: held('sense'),
      tailFlip: dart,
      axis: own,
      hunger: this.feelings.values.hunger,
      fear: this.feelings.values.fear,
      tasted: (kind: FoodKind) => this.discovery.known.has(`food.${kind}`),
      // One press greets, so a tap that begins and ends between two frames counts too.
      greet: held('greet') || (!locked && actions.justPressed('greet')),
      others: this.greetable,
      // Soft, it stays on the sand and does not dig (WASSENBERG1984).
      sand: this.onSand && this.molting.molt.stage !== 'soft',
      // Any key wakes a resting shrimp, except the one that just chose to rest.
      wake:
        !locked &&
        (own.x !== 0 ||
          own.y !== 0 ||
          actions.justPressed('tailFlip') ||
          actions.justPressed('hide') ||
          actions.justPressed('sense') ||
          actions.justPressed('greet') ||
          (actions.justPressed('interact') && !this.restBegunNow)),
    };
  }

  /**
   * "Rest until dusk" may be chosen: a place with a day, by day or at dawn,
   * tucked or dug in, calm for a few seconds and comfortable enough (doc 10,
   * "Comfort"), with no threat and no molt under way.
   */
  private mayRest(): boolean {
    const phase = this.day?.phase;
    return (
      (phase === 'day' || phase === 'dawn') &&
      this.activity.canRest &&
      this.calmTucked >= REST.calm &&
      this.feelings.values.comfort >= REST.comfort &&
      this.threats.director.stage === 'idle' &&
      this.molting.molt.stage === 'none'
    );
  }

  /**
   * Eating on this step, if the mouth is on the food. The first bite of a meal
   * is when a food is first tasted and the wiggle comes; the meal ends when
   * grazing does. Returns whether the shrimp ate.
   */
  private stepMeal(dt: number, before: string, eating: boolean): boolean {
    const food = this.activity.name === 'grazing' ? this.activity.food : null;
    if (food && eating) {
      if (!this.meal) {
        const wary = this.feelings.has('wary');
        if (this.weighing.mealBegins({ wary, tucked: this.activity.tucked })) {
          this.keeper.count('ateWary');
        }
        const first = this.discovery.add(`food.${food.kind}`);
        if (first) this.found(`food.${food.kind}`);
        if (first || food.kind === this.favourite) this.wiggleLeft = GRAZE.wiggle;
        if (this.memory.followed(food.id, this.clock)) {
          this.bus.emit('ribbon:followed', { kind: food.kind, patchId: food.id });
        }
        this.meal = { food, first };
      }
      // At dusk the golden film is worth more (doc 10, "Day and night").
      const dusk = this.day?.phase === 'dusk' && food.kind === 'sandFilm';
      this.feelings.eat(food.graze(dt) * (dusk ? DAY.effects.duskFilm : 1));
    }
    // The gut fills while grazing: its card comes the first time (T128).
    const gutFull = this.feelings.values.hunger <= GUT.full;
    if (gutFull && !this.gutWasFull && food && eating) this.keeper.count('gutFull');
    this.gutWasFull = gutFull;
    if (before === 'grazing' && this.activity.name !== 'grazing' && this.meal) {
      const night = this.day?.phase === 'night';
      this.bus.emit('food:eaten', {
        night,
        glowing: night && (this.dayNight?.thickAt(this.motion.x, this.motion.y) ?? false),
        who: PLAYER,
        kind: this.meal.food.kind,
        first: this.meal.first,
        full: this.feelings.values.hunger < GRAZE.full,
        patchId: this.meal.food.id,
        cleared: this.meal.food.amount <= 0,
      });
      this.meal = null;
    }
    return food !== null && eating;
  }

  /**
   * Ribbons: all four kinds while sensing; food alone, faint and close, when
   * hungry (doc 10, "Hunger").
   */
  private showScent(dt: number): void {
    const { x, y } = this.motion;
    const bl = this.bodyLengthPx;
    let shown: { ribbon: Ribbon; alpha: number }[] = [];
    this.sensedDanger = false;
    this.trails = false;
    if (this.activity.name === 'sensing') {
      const range = this.discovery.range * bl;
      const unknown = this.things
        .filter((thing) => thing.kind !== 'food' && !this.discovery.known.has(thing.id))
        .map((thing, index) => ({ id: `${thing.id}#${index}`, x: thing.x, y: thing.y }));
      // The pinned challenge's target has a white ribbon too (doc 12, "Pinning").
      const pinned = this.pinnedTarget();
      // In the pond's water, Sense finds only the unknown (doc 18, "Level 3").
      const tainted = this.inPondWater;
      const aim = tainted ? null : this.aimPlace();
      const found = ribbons(
        x,
        y,
        {
          foods: tainted ? [] : this.inWater,
          shrimp: tainted ? [] : this.shoal.sources,
          dangers: tainted ? [] : this.dangers,
          unknown,
          pinned,
          aim,
        },
        range,
        SENSE,
      );
      this.memory.shown(found, this.clock);
      shown = found.map((ribbon) => ({ ribbon, alpha: ribbon.strength }));
      this.trails = found.length > 0;
      this.sensedDanger = found.some(
        ({ kind, distance }) => kind === 'danger' && distance > SENSE.short.fades * bl,
      );
    } else if (this.feelings.values.hunger >= MOOD.hungry.enter && !this.inPondWater) {
      const near = ribbons(
        x,
        y,
        { foods: this.inWater, shrimp: [], dangers: [], unknown: [] },
        SENSE.hungryReach * bl,
        SENSE,
      );
      shown = near.map((ribbon) => ({ ribbon, alpha: ribbon.strength * SENSE.hungryStrength }));
    }
    // Asked to find food in "Another pond", the nearest film is tasted from further off (D51).
    if (this.changes && this.pondStory?.aim === 'eat') {
      const near = { foods: this.edible, shrimp: [], dangers: [], unknown: [] };
      shown = ribbons(x, y, near, SENSE.hungryReach * bl, SENSE).map((ribbon) => ({
        ribbon,
        alpha: ribbon.strength,
      }));
    }
    // Near the gate the water tastes of the sea, and the taste leads there (T192).
    if (this.gate && this.pondStory?.aim === 'gate') {
      const { x: gx, y: gy } = this.gate.mouth;
      const pinned = { id: 'pond.gate', x: gx, y: gy };
      const sea = { foods: [], shrimp: [], dangers: [], unknown: [], pinned };
      shown = ribbons(x, y, sea, 9 * bl, SENSE).map((ribbon) => ({ ribbon, alpha: 0.9 }));
    }
    this.scent.update(dt, x, y, shown);
  }

  /**
   * Where the shrimp was in danger: where a predator stood or struck a short
   * while ago, and the anemones that stung it in this visit (T205).
   */
  private get dangers(): ScentSource[] {
    const stings = [...this.stung.marks].map(([id, { x, y }]) => ({ id, x, y }));
    return [...this.threats.marks, ...stings];
  }

  /** What the story needs from this frame, and the narration's own step. */
  private tellStory(dt: number): void {
    const teller = this.teller;
    if (teller) {
      const { x, y } = this.motion;
      const has = this.feelings.has.bind(this.feelings);
      let nearest = Infinity;
      for (const other of this.shoal.greetable) {
        nearest = Math.min(nearest, Math.hypot(other.x - x, other.y - y) / this.bodyLengthPx);
      }
      teller.update({
        dt,
        hunger: this.feelings.values.hunger,
        mood: this.feelings.mood,
        sensing: this.activity.name === 'sensing',
        trails: this.trails,
        sensedDanger: this.sensedDanger,
        tucked: this.activity.tucked,
        wary: has('wary'),
        tired: this.motion.tired,
        frozen: has('frozen'),
        grooming: this.grooming.on,
        veryHungry: has('veryHungry'),
        visit: this.threats.director.stage !== 'idle',
        hunter: ['idle', 'release'].includes(this.threats.director.stage)
          ? null
          : this.threats.director.kind,
        foodHere: this.patches.length > 0 || (this.area.drifting ?? []).length > 0,
        nearestShrimp: nearest,
        atWayOut:
          !this.leaving &&
          ((this.area.exits ?? []).some(
            (exit) => !exit.back && !exit.coast && inRect(x, y, exit.zone),
          ) ||
            atSide(x, y, this.area.size, this.area.openEdges ?? [], STORY.openEdge) ||
            (this.flow === 0 && inCurrent(this.holding, x, y))),
        premolt: this.molting.molt.premolt,
        shoalNear: this.shoal.near(x, y, STORY.shoalNear * this.bodyLengthPx),
        burrowed: this.activity.name === 'burrowing' && this.activity.tucked,
        softNotAlone:
          this.molting.molt.stage === 'soft' && this.shoal.companionNear(x, y, NPC.molt.stay),
        herSoft: this.shoal.softStaying ? t(`companion.${this.shoal.softStaying}.name`) : null,
        atTheDoor: this.creatures.watching(
          'pistolAndGoby',
          x,
          y,
          CREATURES.burrowPair.alarm * this.bodyLengthPx,
        ),
        seaweedNear: this.drifting.near(x, y, STORY.seaweedNear * this.bodyLengthPx),
        zones: this.zones.current,
        netCue: this.threats.director.kind === 'net' && this.threats.director.stage === 'cue',
        stillFor: this.stillFor,
        pond: this.pond
          ? {
              water: this.inPondWater,
              atMesh: this.pond.facing(x, y),
              moment: this.shoal.gateStage,
            }
          : undefined,
        coast: this.free || this.tidal ? this.coastSeen(x, y) : undefined,
      });
      if (teller.takeMoltDue()) this.beginMolt();
      // Together again after the net, the shoal goes on with the player.
      const together = this.shoal.near(
        this.motion.x,
        this.motion.y,
        STORY.shoalNear * this.bodyLengthPx,
      );
      if (this.free && together >= STORY.regrouped) this.shoal.regroupAt(null);
    }
    const { guide } = this;
    if (guide) {
      const dark = this.threats.cornered.darkness;
      const busy = this.activity.name !== 'free' || this.inPondWater;
      guide.update(dt, this.moment(), dark);
      guide.watch(dt, { x: this.motion.x, y: this.motion.y, bl: this.bodyLengthPx, busy }, () =>
        this.aimPlace(),
      );
      this.arrow?.update(dt, this.motion, guide.arrow, dark, app.settings.reducedMotion);
    }
    this.narrator?.update(dt);
  }

  /** What is happening, for the story's aim (doc 12, "The aim"; D57). */
  private moment(): StoryMoment {
    const { stage, kind } = this.threats.director;
    // The net is only heard at first. The others show themselves from their cue.
    const there = stage !== 'idle' && stage !== 'release' && !(kind === 'net' && stage === 'cue');
    return {
      chapter: this.teller?.chapter ?? 1,
      done: this.life.stepsDone,
      hunter: there ? kind : null,
      molt: this.molting.molt.stage,
      phase: this.day?.phase ?? null,
      zones: this.zones.current,
      over: this.leaving || this.spawning.running,
    };
  }

  /** Where the story's aim leads, for the ribbon Sense shows that way (T302). */
  private aimPlace(): ScentSource | null {
    if (!this.guide) return null;
    const { x, y } = this.motion;
    const shrimp = this.shoal.sources;
    return this.guide.leads(x, y, {
      area: this.area,
      foods: this.patches.filter((patch) => patch.amount > 0),
      covers: this.loaded.covers,
      shrimp,
      companions: shrimp.filter(({ id }) => id in COMPANIONS),
      beside: STORY.shoalNear * this.bodyLengthPx,
    });
  }

  /** What the coast after the story has the narrator tell (T229). */
  private coastSeen(x: number, y: number): NonNullable<StoryFrame['coast']> {
    const near = STORY.coastDoor * this.bodyLengthPx;
    const tide = this.tidal?.tide.phase;
    return {
      door: (this.area.exits ?? []).some(
        ({ coast, back, zone }) => coast && !back && gapToRect(x, y, zone) <= near,
      ),
      ebb: tide === 'falling',
      alone: tide === 'low' && this.tidal?.shore.cutOff(x, y) === true,
      arm: this.armFelt,
    };
  }

  /**
   * "Hold E to graze" when a graze could start, "F to greet" when another
   * shrimp is close enough, the first three times each (doc 03). In the
   * story, "Hold Q to sense the water" comes with the Sense hint.
   */
  private showPrompt(own: { x: number; y: number }, locked: boolean): void {
    let key: string | null = null;
    let action: 'interact' | 'greet' | 'sense' | 'hide' = 'interact';
    const { x, y } = this.motion;
    // Tucked or dug in by day, calm: the rest can be chosen.
    // The farm's first aims bring their keys, each time (D50).
    const aim = this.pondStory?.aim;
    // So do the story's, for as long as each is asked (D57, T301).
    const now = this.guide?.current;
    const how = now ? AIM_PROMPTS[now] : undefined;
    const changed = locked ? null : this.changedPrompt();
    if (changed) {
      ({ key, action } = changed);
    } else if (aim === 'hide' && !this.changes && !locked && this.farm?.scrape.scraping === false) {
      key = 'prompt.hide';
      action = 'hide';
    } else if (
      aim === 'greet' &&
      !locked &&
      this.activity.name === 'free' &&
      this.activity.greetable(x, y, this.greetable)
    ) {
      key = 'prompt.greet';
      action = 'greet';
    } else if (
      !locked &&
      this.activity.name === 'free' &&
      how === 'prompt.hide' &&
      this.activity.canHide(x, y, this.loaded.covers)
    ) {
      // To hide from a hunter, or to change shell: nothing else says that it takes a key.
      key = 'prompt.hide';
      action = 'hide';
    } else if (!locked && this.mayRest()) {
      key = 'prompt.rest';
    } else if (
      !locked &&
      this.activity.name === 'free' &&
      this.teller?.wantsBurrow &&
      this.activity.canBurrow(x, y, this.shelters, this.onSand)
    ) {
      // The story's sand line brings its prompt, until the shrimp first digs in.
      key = 'prompt.burrow';
      action = 'hide';
    } else if (!locked && this.activity.name === 'free' && this.teller?.wantsSense) {
      // The story's Sense hint brings its prompt, until Sense is used.
      key = 'prompt.sense';
      action = 'sense';
    } else if (!locked && this.activity.name === 'free' && own.x === 0 && own.y === 0) {
      const input = this.activityInput(0, own, false);
      const food = this.activity.grazeable(input, this.edible);
      if (food) {
        const full = this.feelings.values.hunger < GRAZE.full;
        key = full ? 'prompt.taste' : 'prompt.graze';
      } else if (
        // In the pond one is always near enough: the key is shown while it is the aim, above.
        !this.pondStory &&
        this.activity.greetable(this.motion.x, this.motion.y, this.greetable)
      ) {
        key = 'prompt.greet';
        action = 'greet';
      } else if (
        this.shoal.anyCompanion &&
        !this.shoal.companionNear(this.motion.x, this.motion.y)
      ) {
        key = 'prompt.call';
        action = 'greet';
      }
    }
    if (key !== this.promptNow) {
      const asked = changed !== null || key === `prompt.${aim}` || key === how;
      if (key !== null && !asked) {
        const shown = this.life.promptsShown;
        const times = shown[key] ?? 0;
        if (times >= 3) key = null;
        else shown[key] = times + 1;
      }
      this.promptNow = key;
      const says = key;
      this.hud?.prompt(
        says === null ? null : () => t(says, { key: app.actionKey(action), how: app.how(action) }),
        action,
      );
    }
  }

  /**
   * The buttons, one at a time, each the first time it is of use (doc 03,
   * "Lessons"; T306): what the player has done now, and what could be done.
   */
  private teach(dt: number, own: { x: number; y: number }, locked: boolean, darted: boolean): void {
    const { teacher, activity } = this;
    if (!teacher) return;
    if (own.x !== 0 || own.y !== 0) teacher.doing('move', dt, LESSON.moving);
    if (this.ate) teacher.doing('eat', dt, LESSON.eating);
    if (activity.name === 'sensing') teacher.doing('sense', dt, LESSON.sensing);
    // Waking under cover after being cornered is not the player's doing.
    if (activity.tucked && app.actions.isDown('hide')) {
      teacher.did(activity.name === 'burrowing' ? 'burrow' : 'hide');
    }
    if (darted) teacher.did('dart');
    const free = !locked && activity.name === 'free' && !this.leaving;
    teacher.update(
      dt,
      free ? this.teachable(teacher) : NOTHING,
      free ? this.urgent(teacher) : null,
    );
  }

  private teachable(teacher: KeyTeacher): ReadonlySet<LessonId> {
    const can = new Set<LessonId>(['move']);
    const { activity } = this;
    const { x, y } = this.motion;
    const input = this.activityInput(0, { x: 0, y: 0 }, false);
    const fed = teacher.knows('eat');
    // A prompt that asks for another button is not covered by a lesson.
    const clear = (prompt: string) => this.promptNow === null || this.promptNow === prompt;
    if (!fed && activity.grazeable(input, this.edible)) can.add('eat');
    if (this.teller?.wantsSense || (this.explore && fed && clear('prompt.sense'))) can.add('sense');
    if (fed && clear('prompt.hide') && activity.canHide(x, y, this.loaded.covers)) can.add('hide');
    if (this.teller?.wantsBurrow && activity.canBurrow(x, y, this.shelters, this.onSand)) {
      can.add('burrow');
    }
    if (clear('prompt.greet') && activity.greetable(x, y, this.greetable)) can.add('greet');
    // What nothing asks for yet waits for a quiet moment.
    if (fed && this.promptNow === null && this.threats.director.stage === 'idle') {
      can.add('pause');
      if (teacher.knows('sense')) can.add('dart').add('journal');
    }
    return can;
  }

  /** A hunter is there, and the button that would help is not known yet: to hide here, or to get away. */
  private urgent(teacher: KeyTeacher): LessonId | null {
    const { stage, ring } = this.threats.director;
    if (stage !== 'presence' && stage !== 'chase') return null;
    const { x, y } = this.motion;
    if (this.activity.canHide(x, y, this.loaded.covers)) return 'hide';
    return !teacher.knows('dart') && (ring !== null || stage === 'chase') ? 'dart' : null;
  }

  /** In "Another pond", the key of what is asked, once it can be done here (D51). */
  private changedPrompt(): { key: string; action: 'interact' | 'hide' } | null {
    if (!this.changes || this.activity.name !== 'free') return null;
    const { x, y } = this.motion;
    const { covers } = this.loaded;
    const aim = this.pondStory?.aim;
    if (aim === 'hide' && this.activity.canHide(x, y, covers)) {
      return { key: 'prompt.hide', action: 'hide' };
    }
    if (aim === 'dig' && this.activity.canBurrow(x, y, covers, this.onSand)) {
      return { key: 'prompt.burrow', action: 'hide' };
    }
    const food =
      aim === 'eat'
        ? this.activity.grazeable(this.activityInput(0, { x: 0, y: 0 }, false), this.edible)
        : null;
    return food ? { key: 'prompt.graze', action: 'interact' } : null;
  }

  /**
   * Thin water at the end of the night (doc 18, `thinWater`; T126). Swimming
   * out of it while it is still thin brings comfort back at once, a warm
   * note, and its cards. Thin water that the day ends brings nothing.
   */
  private stepThinWater(): void {
    const day = this.day;
    // In the other life's pond the water thins everywhere at once (T156).
    const nights = this.nights;
    if (nights) {
      const { w, h } = this.area.size;
      this.thin = day && nights.thin(day.phase, day.along) ? [{ x: 0, y: 0, w, h }] : [];
    } else {
      this.thin = day ? thinPlaces(this.area.thinWater ?? [], day.phase, day.along) : [];
    }
    this.shoal.thin = this.thin;
    const { x, y } = this.motion;
    const now = inThin(this.thin, x, y) && this.farm?.airy(x, y) !== true;
    if (this.breathless && !now && this.thin.length > 0) {
      this.feelings.breatheEasy();
      this.audio.breatheEasy();
      this.keeper.count('thinWaterLeft');
    }
    // The gills of "Your body" (T131).
    if (now && !this.breathless) this.keeper.count('breathless');
    this.breathless = now;
  }

  /**
   * Stung (doc 18, "One item apart: the sting"; T127). The anemone folds shut,
   * fear jumps, and the tail flips by itself, straight away from the anemone.
   * Returns true: the flip.
   */
  private stungBy(anemone: Anemone): boolean {
    const { x, y } = this.motion;
    anemone.brushed();
    this.stung.start(anemone, sideToward(x, y, this.motion.heading, anemone));
    this.rubbedThisSting = false;
    this.feelings.stimulus('sting');
    this.keeper.count('stings');
    this.stingVisit.stung(anemone.id);
    const length = Math.hypot(x - anemone.x, y - anemone.y) || 1;
    this.flinchAway = { x: (x - anemone.x) / length, y: (y - anemone.y) / length };
    return true;
  }

  /** The sting's steps: the rubbing waits while the player steers. */
  private stepSting(dt: number, steering: boolean): void {
    this.steering = steering;
    this.stung.step(dt, steering);
    if (this.stung.rubbing(steering) && !this.rubbedThisSting) {
      this.rubbedThisSting = true;
      this.bus.emit('groomed', { who: PLAYER });
      this.keeper.count('stingRubs');
    }
  }

  /**
   * Grooming (doc 02; T160): idle on the bed, at ease and with nothing under
   * way, the shrimp cleans its antennae by itself. Each whole bout counts.
   */
  private stepGrooming(dt: number, idle: boolean): void {
    const mood = this.feelings.mood;
    const done = this.grooming.step(dt, {
      idle:
        idle &&
        this.activity.name === 'free' &&
        this.motion.mode === 'rest' &&
        this.molting.molt.stage === 'none',
      atEase:
        (mood === 'calm' || mood === 'social') &&
        !this.feelings.has('wary') &&
        !this.breathless &&
        !this.threats.about &&
        this.stung.phase === 'none',
      comfort: this.feelings.values.comfort,
    });
    if (done) this.bus.emit('groomed', { who: PLAYER });
  }

  /** One step of the feelings, in the same loop as the motion (doc 15, "One clock"). */
  private stepFeelings(dt: number, moving: boolean): void {
    const { x, y } = this.motion;
    for (const id of this.discovery.step(dt, x, y, this.things)) this.found(id);
    const pinned = this.pinnedTarget();
    this.pull = this.discovery.pull(
      x,
      y,
      this.things,
      pinned ? { thing: pinned, weight: CURIOSITY.pinned } : null,
    );

    const context: FeelingsContext = {
      motion: this.motion.mode,
      activity: this.activity.name,
      hidden: this.activity.tucked || this.inCave,
      nearCover: this.activity.canHide(x, y, this.shelters),
      moving,
      tired: this.motion.tired,
      neighbours: this.farm ? this.farm.neighbours(x, y) : this.shoal.neighbours(x, y),
      companionWithin2: this.shoal.companionNear(x, y),
      restingAgainstClose: this.shoal.restingAgainstClose(x, y),
      curiosityPull: this.pull.value,
      threat: this.threats.view(x, y, true),
      inCurrent: inCurrent(this.area.currents ?? [], x, y),
      dayPhase: this.day?.phase ?? null,
      breathless: this.breathless,
      sore: this.stung.sore,
      grooming: this.grooming.on,
      // The farm pond: crowded, never at ease, never hungry for long (doc 18; T155).
      ...(this.farm
        ? {
            crowded: this.farm.crowded,
            comfortCap: this.changes
              ? changedComfort(this.changes, FARM.changed.comfort)
              : FARM.pond.feelings.comfort,
            hungerCap: FARM.pond.feelings.hunger,
            fearAtLeast: this.lastNight?.fear,
          }
        : {}),
    };
    this.report(this.feelings.step(dt, context));
  }

  /** One step of the molt: its phases, and the body getting out of the old shell. */
  private stepMolt(dt: number): void {
    const cover = this.activity.cover;
    const sheltered = this.moltSheltered();
    this.answerMolt(this.molting.step(dt, sheltered, this.motion, this.mover, cover));
  }

  /** The shell has become too small. Only a life's first molt is explained (T327). */
  private beginMolt(): void {
    this.answerMolt(this.molting.signal(this.life.molts > 0 || this.farm !== null));
  }

  /**
   * Whether the molt may begin now. In the wild it waits until the shrimp is
   * tucked in under cover. The farm pond has none (T156): after a while the
   * body cannot wait, and it begins where it is.
   */
  private moltSheltered(): boolean {
    if (!this.farm) return this.activity.tucked;
    return this.pondStory?.mustMolt === true;
  }

  /**
   * Clumsy after the molt (doc 18, `unsteady`; T132): once it has moved, two
   * seconds standing on the bed and the shrimp has its balance again. The
   * journal counts it, which brings the card "A grain of sand".
   */
  private stepUnsteady(dt: number): void {
    const { vx, vy, mode } = this.motion;
    const moving = Math.hypot(vx, vy) > MOLT.unsteady.still * this.bodyLengthPx;
    const swimming = mode === 'swim' || mode === 'glide' || mode === 'dart';
    if (this.unsteady.step(dt, { moving, onBed: !swimming && this.motion.bed > 0 })) {
      this.keeper.count('afterMolt');
    }
  }

  /**
   * An engine far off (doc 18, `farEngine`; T135). Nothing is seen. While it
   * lasts no shrimp greets, the player neither; a little unease, no flinch.
   */
  private stepFarEngine(dt: number): void {
    const event = this.farEngine?.step(dt, this.day?.phase === 'day') ?? null;
    if (event === 'start') {
      this.keeper.count('farEngine');
      this.feelings.stimulus('engine', FAR_ENGINE.unease);
      this.audio.farEngine(true);
    }
    if (event === 'end') this.audio.farEngine(false);
    this.shoal.hushed = this.farEngine?.on === true;
  }

  /**
   * Sleep (doc 18, `sleep`; T136). By day, tucked in or dug in with nothing
   * else under way, no key but Hide and fear low, the shrimp sleeps after 5 s.
   * Small frights do not reach it. A key wakes it, and a hunter's presence
   * wakes it with a start.
   */
  private stepSleep(frame: number, locked: boolean, stirring: boolean): void {
    const stage = this.threats.director.stage;
    const day = this.day?.phase === 'day';
    const pace = this.restingToDusk ? REST.speed : 1;
    const event = this.sleep.step(frame, {
      tucked: this.activity.tucked && !locked && this.molting.molt.stage === 'none',
      day,
      stirring,
      fear: this.feelings.values.fear,
      threat: stage === 'presence' || stage === 'chase' || stage === 'cornered',
      pace,
    });
    this.daySleep.step(frame, {
      asleep: this.sleep.asleep,
      resting: this.activity.name === 'resting',
      dugIn: this.activity.burrowDepth === 1,
      day,
      pace,
    });
    if (!event) return;
    this.feelings.setAsleep(this.sleep.asleep);
    if (event === 'fell') {
      this.keeper.count('slept');
      this.notes.did(['sleep']);
    } else if (event === 'roused') {
      this.feelings.stimulus('startle');
    }
  }

  /**
   * Cloud shadows (section 11 of the plan): new ones only by day, and those
   * passing fade with the daylight. The light patches dim under them.
   */
  /**
   * Food found underfoot (doc 18, `footTaste`; T142): walking onto a patch
   * with food, it brightens under the feet for a moment. Swimming over it
   * does nothing.
   */
  private stepUnderfoot(frame: number): void {
    const found = this.underfoot.step(
      frame,
      { x: this.motion.x, y: this.motion.y, walking: this.motion.mode === 'walk' },
      this.patches,
    );
    // "On foot" (T159): each patch found by walking onto it, once.
    if (found) this.keeper.count(`underfoot.${this.areaId}.${found}`);
    for (const [patch, image] of this.foodImages) {
      if (!(image instanceof Phaser.GameObjects.Image)) continue;
      const bright = this.underfoot.brightness(patch.id);
      if (bright > 0) {
        const level = Math.round(255 * bright);
        image.setTintMode(Phaser.TintModes.ADD).setTint((level << 16) | (level << 8) | level);
        this.brightFood.add(patch);
      } else if (this.brightFood.delete(patch)) {
        image.setTintMode(Phaser.TintModes.MULTIPLY).clearTint();
        if (farmPlace(this.areaId)) image.setTint(FARM.pond.filmTint);
      }
    }
  }

  private stepClouds(frame: number): void {
    if (!this.clouds) return;
    const day = this.day;
    const shade = this.clouds.update(
      frame,
      this.cameras.main.worldView,
      !day || day.phase === 'day',
      day ? day.light.caustics : 1,
      this.motion,
    );
    this.light.setShade(shade * CLOUDS.dims);
  }

  /** Showers by day, and the brown water after them (T149, T150). Seen and heard; nothing in play depends on them. */
  private stepRain(frame: number): void {
    if (!this.rain || !this.area.rain) return;
    const day = this.day;
    this.rain.update(frame, this.cameras.main.worldView, !day || day.phase === 'day');
    this.light.setRain(this.rain.showers.intensity);
    this.audio.rain(this.rain.showers.intensity);
    this.light.setStain(this.rain.showers.stain, this.area.rain.stain);
  }

  /**
   * Glare (doc 18, `nightEyes`; T137): by day, out on open sand, not tucked
   * in and not by cover, the edges of the view wash pale. Burrowing, hiding,
   * cover and dusk end it.
   */
  private stepGlare(): void {
    const { x, y } = this.motion;
    const open =
      this.onSand &&
      // Under a farm pond's green water there is no glare (D51).
      !this.farm &&
      !this.inCave &&
      !this.activity.tucked &&
      !this.activity.canHide(x, y, this.shelters);
    this.glare.step({ day: this.day?.phase === 'day', open });
  }

  /**
   * A drifting leaf's shadow passing over (doc 18, `habit`; T133). Out in the
   * open, with no threat and no molt under way, it startles the first time and
   * less each time after; by the fourth in a few minutes it is not minded at
   * all, which the journal counts. Under cover it passes unnoticed.
   */
  private stepLeaves(dt: number): void {
    this.habit.step(dt);
    const hungry = { tucked: this.activity.tucked, veryHungry: this.feelings.has('veryHungry') };
    if (this.weighing.step(dt, hungry)) this.keeper.count('hidHungry');
    if (!this.leaves) return;
    const over = this.leaves.step(dt, this.motion);
    for (let index = 0; index < over; index++) {
      const noticed =
        !this.activity.tucked &&
        this.threats.director.stage === 'idle' &&
        !this.molting.molt.guarded;
      if (!noticed) continue;
      const share = this.habit.meet('leafShadow');
      if (FEAR.gains.leafShadow * share >= HABIT.unminded) {
        this.feelings.stimulus('leafShadow', share);
      } else {
        this.keeper.count('usedTo');
        this.notes.did(['stopMinding']);
      }
    }
  }

  /** What each phase of the molt does to the feelings, the story and the body. */
  private answerMolt(events: readonly MoltEvent[]): void {
    for (const event of events) {
      if (event.type === 'done') {
        this.life.molts += 1;
        this.bus.emit('molt:done', { who: PLAYER, molts: this.life.molts });
        // A companion close by as the shell comes off stays in the journal.
        for (const id of this.shoal.companionsNear(this.motion.x, this.motion.y)) {
          this.keeper.count(`softWith.${id}`);
        }
        continue;
      }
      if (event.type === 'moment') {
        this.bus.emit('molt:moment', { who: PLAYER, moment: event.moment });
        const old = this.molting.left;
        if (event.moment === 'free' && old) this.silt?.kick(old.x, old.y);
        continue;
      }
      const phase = event.phase;
      this.feelings.setPremolt(phase === 'signal' || phase === 'shelter');
      if (phase === 'molt' || phase === 'soft') {
        // Tucked in for the molt, and still tucked in when it ends, until the player moves.
        const cover = this.activity.cover;
        if (cover) this.activity.tuckInto(cover, { x: this.motion.x, y: this.motion.y });
      }
      if (phase === 'soft') {
        this.feelings.setSoft(this.molting.molt.softFor);
        this.unsteady.begin();
        this.pondStory?.softened();
        // The old shell is off: its card comes now, while it lies there (T326).
        this.keeper.count('shellsLeft');
      }
      if (phase === 'hardened') this.feelings.hungerUp(MOLT.hunger);
      if (phase !== 'none' && phase !== 'hardened') {
        this.bus.emit('molt:phase', { who: PLAYER, phase });
      }
      this.teller?.moltPhase(phase);
    }
  }

  /**
   * The turtle's shadow crossing the player. The first time in a life it is
   * a harmless startle, and the line is said while the shadow is over (doc
   * 10, "Startles with no danger"; doc 13, `narr.c2.turtle`).
   */
  private watchTurtle(): void {
    const over = this.creatures.turtleShades(this.motion.x, this.motion.y);
    const shade = this.turtleShade;
    if (over && !shade.over && (this.life.stats.turtleShadow ?? 0) === 0) {
      this.feelings.stimulus('startle', CREATURES.turtle.startle);
      this.keeper.count('turtleShadow');
      shade.first = true;
    }
    if (!over) shade.first = false;
    shade.over = over;
    if (shade.first) this.teller?.turtleShadow();
  }

  /** Moments that only a card waits for, counted as they come (T251). */
  private watchMoments(): void {
    const { x, y } = this.motion;
    const come = this.moments.step({
      // The two zones between the roots and the creek mouth, once the first molt is over.
      creekWay:
        this.areaId === 'mangrove' &&
        this.life.stepsDone.has('s1.molt') &&
        (this.zones.current.has('A') || this.zones.current.has('B')),
      inPondWater: this.inPondWater,
      onNetMarks: this.threats.onNetMarks(x, y),
    });
    for (const moment of come) this.keeper.count(moment);
  }

  /** What the threat director needs from the player on this step. */
  private threatPlayer(darted: boolean) {
    const { x, y } = this.motion;
    let coverGap = Infinity;
    let underCover = false;
    for (const cover of this.shelters) {
      coverGap = Math.min(coverGap, distanceToCover(x, y, cover));
      if (isUnder(x, y, cover)) underCover = true;
    }
    return {
      x,
      y,
      vx: this.motion.vx,
      vy: this.motion.vy,
      mode: this.motion.mode,
      // Among the others gathered in the blue, a hunter does not tell her apart (T321).
      hidden: this.activity.tucked || this.inCave || this.amongMany,
      underCover: underCover || this.inCave,
      darted,
      // No threat may start from the shelter of a molt until the shell is hard, a companion's too.
      soft: this.feelings.has('soft') || this.molting.molt.guarded || this.shoal.moltGuarded,
      // On sand, shelter is everywhere: the shrimp can dig in where it is.
      coverGap: this.onSand ? 0 : coverGap / this.bodyLengthPx,
      // Over open water the fish comes for her and not for the others, and heads her off (T321).
      shoal:
        this.motion.bed < AFLOAT_BELOW
          ? {
              x: x + this.motion.vx * SEA.fishAhead,
              y: y + this.motion.vy * SEA.fishAhead,
            }
          : this.shoal.middleNear(x, y, FISH.sight * this.bodyLengthPx),
      sinceFlip: this.clock - this.lastFlip,
      inCrevice: this.activity.tucked && this.activity.cover?.def.kind === 'crevice',
    };
  }

  /** What the scene does when the threat moves on. */
  private answerThreat(events: readonly ThreatEvent[]): void {
    for (const event of events) {
      if (event.type === 'stage') {
        this.bus.emit('threat:stage', { kind: event.kind, stage: event.stage });
        if (event.stage === 'release') this.loseFromShoal(event.kind);
        // Caught up under the net's grid: no strike, the cornered sequence begins at once (T120).
        if (event.stage === 'cornered' && event.kind === 'net') this.threats.cornered.start();
        // At the cue, the crabs go down and the schools burst; Nacre notices first.
        if (event.stage === 'cue') {
          // The bird's shadow passes over the player; the fish and the net are felt before they are seen.
          const shadow =
            event.kind !== 'bird'
              ? { x: this.motion.x, y: this.motion.y }
              : this.threats.director.shadow;
          this.creatures.cue(shadow.x, shadow.y);
          if (this.shoal.cueNoticed(this.clock, this.motion.x, this.motion.y)) {
            this.feelings.stimulus('alarm');
            this.alarmedBy('nacre');
            this.teller?.nacreAlarm();
          }
        }
      } else if (event.type === 'strike') {
        this.bus.emit('threat:strike', {
          kind: this.threats.director.kind ?? 'bird',
          hit: event.hit,
        });
        if (event.hit) this.threats.cornered.start();
      } else if (event.type === 'sidestep') {
        // A charge that missed during or just after a tail flip (doc 12, `c2.sidestep`).
        this.keeper.count('sidesteps');
      } else if (event.type === 'faced') {
        this.teller?.fishFaced();
      } else if (event.type === 'held') {
        // The net's back edge carries the shrimp along, unless rock is in the way (T120).
        const after = this.mover(
          this.motion.x,
          this.motion.y,
          event.x - this.motion.x,
          event.y - this.motion.y,
        );
        this.motion.x = after.x;
        this.motion.y = after.y;
      } else if (event.type === 'netPassed') {
        // Out by the side, or in a crevice as it passed (doc 12, `c4.edge`, `c4.crevice`).
        if (event.edge) this.keeper.count('netEdge');
        if (event.crevice) this.keeper.count('netCrevice');
      } else if (event.type === 'escaped') {
        this.bus.emit('threat:escaped', {
          kind: event.kind,
          clean: event.clean,
          still: event.still,
        });
        for (const id of this.shoal.escapedTogether(this.motion.x, this.motion.y)) {
          this.keeper.count(`fledWith.${id}.${event.kind}`);
        }
      }
    }
  }

  /**
   * The day moves on, and is drawn: the veils of dusk and night, the
   * caustics, the plankton lit in the wake of whatever moves.
   */
  private stepDay(frame: number): void {
    const day = this.day;
    const drawn = this.dayNight;
    if (!day || !drawn) return;
    this.shoal.dayPhase = day.phase;
    this.stepThinWater();
    // Calm, tucked or dug in, for "Rest until dusk".
    const calm = this.activity.tucked && this.feelings.values.fear < REST.fear;
    this.calmTucked = calm ? this.calmTucked + frame : 0;
    const resting = this.activity.name === 'resting';
    if (!resting) this.restingToDusk = false;
    // On the pond's last night the time of day stands still: it is night until the end (T157).
    // In the pond each part of the day waits for what it brings (T192).
    if (!this.lastNight) {
      const time = frame * (this.restingToDusk ? REST.speed : 1);
      this.answerDay(day.step(time, this.pondStory?.holds === true));
      passTime(this.life, time - frame);
    }
    const movers = [{ id: 'player', x: this.motion.x, y: this.motion.y }, ...this.shoal.greetable];
    // Under the great rocks of the coast it is dark by day too (T230).
    const under = this.coast?.underRock ?? 0;
    const light = under > 0 ? underRock(day.light, under, DAY.night) : day.light;
    drawn.update(frame, light, this.cameras.main.worldView, movers);
    // The first time the water lights up in the shrimp's own wake.
    if (drawn.glowingByPlayer && this.discovery.add('thing.glowingPlankton')) {
      this.found('thing.glowingPlankton');
      this.teller?.glowed();
    }
  }

  /**
   * The coast's clock as the shrimp comes in (T220). Back from the channel,
   * where it is always night, it is dawn (T163): the time until then has
   * passed. Explore mode opens at the part of the tide it is asked for.
   */
  private setClock(cameBack: boolean): void {
    const now = coastSeconds(this.life);
    if (this.free && cameBack && this.from === 'channel') {
      passTime(this.life, untilPhase(now, 'dawn', DAY.length));
    }
    const tide = this.explore ? exploreTide() : null;
    if (tide) passTime(this.life, tideStart(tide, TIDE) - now);
  }

  /** The tide comes and goes over the rock. What it leaves goes down with it, into the pools (T220). */
  private stepTide(frame: number): void {
    const tidal = this.tidal;
    if (!tidal) return;
    tidal.update(frame, coastSeconds(this.life));
    this.findWet();
    this.stepBlowhole(frame, tidal.tide.level);
    const { x, y, radiusPx } = this.motion;
    const held = tidal.shore.keep(x, y, radiusPx);
    if (held.x === x && held.y === y) return;
    // Round the stones as it goes, but in the water whatever is in the way.
    const to = this.mover(x, y, held.x - x, held.y - y);
    this.motion.x = to.x;
    this.motion.y = to.y;
  }

  /** At high tide the blowhole bursts: near it the shrimp starts, and nearer it is shoved away (T222). */
  private stepBlowhole(frame: number, level: number): void {
    const blowhole = this.blowhole;
    const discovery = this.area.blowhole?.discovery;
    if (!blowhole || !discovery) return;
    const bl = this.bodyLengthPx;
    const { x, y } = this.motion;
    const away = Math.hypot(x - blowhole.rule.at.x, y - blowhole.rule.at.y) / bl;
    if (blowhole.update(frame, level, bl)) {
      this.audio.near('blowhole', away);
      if (away <= BLOWHOLE.startle) this.feelings.stimulus('startle');
      if (away <= BLOWHOLE.seen && this.discovery.add(discovery)) this.found(discovery);
    }
    const push = blowhole.rule.push(x, y, bl);
    if (push.x === 0 && push.y === 0) return;
    const to = this.mover(x, y, push.x * frame, push.y * frame);
    this.motion.x = to.x;
    this.motion.y = to.y;
  }

  /** Night, or the dusk before it: when the coast's animals sleep. */
  private get nowDark(): boolean {
    const phase = this.day?.phase;
    return phase === 'dusk' || phase === 'night';
  }

  /** Over sand the shrimp can dig into: not where the bed has fallen away (T233). */
  private get onSand(): boolean {
    return this.area.sand === true && this.motion.bed >= AFLOAT_BELOW;
  }

  /** In a cave of the boulders, as dark as night: nothing outside sees her there (T230). */
  private get inCave(): boolean {
    return (this.coast?.underRock ?? 0) >= CAVE.shelter;
  }

  /** The coast's own animals and its surf: what they do, and what the player feels of it (T225). */
  private stepCoast(frame: number): void {
    const coast = this.coast;
    if (!coast) return;
    const { x, y, radiusPx } = this.motion;
    const seen = this.cameras.main.worldView;
    const did = coast.update(frame, {
      player: { x, y, radiusPx, tucked: this.activity.tucked },
      others: this.shoal.greetable,
      dark: this.nowDark,
      hunted: this.threats.director.stage !== 'idle',
      gentle: app.settings.gentleMode,
      view: { x: seen.x, y: seen.y, w: seen.width, h: seen.height },
    });
    const { wave, rasped, plunged, moved, push } = did;
    if (wave !== null) this.audio.near('wave', wave);
    if (rasped !== null) this.audio.near('rasp', rasped);
    if (plunged !== null) {
      this.audio.splash();
      if (plunged <= PLUNGE.startle) this.feelings.stimulus('startle');
    }
    // A bump is a surprise. A touch in the dark of a hole is a fright.
    if (did.bumped) this.feelings.stimulus('startle');
    if (did.touched) {
      this.feelings.stimulus('missNearby');
      this.armFelt = true;
    }
    for (const id of did.met) if (this.discovery.add(id)) this.found(id);
    // Found, it sounds as it is. Known already, it is only heard again (T234).
    if (did.called) {
      if (this.discovery.add('thing.longSound')) this.found('thing.longSound');
      else this.audio.longSound();
    }
    const dx = (moved ? moved.x - x : 0) + push.x * frame;
    const dy = (moved ? moved.y - y : 0) + push.y * frame;
    if (dx === 0 && dy === 0) return;
    const to = this.mover(x, y, dx, dy);
    this.motion.x = to.x;
    this.motion.y = to.y;
  }

  /** The middle of the zone where the scattered shoal gathers again, or null where there is none. */
  private regroupPoint(): { x: number; y: number } | null {
    const zone = (this.area.zones ?? []).find((one) => one.id === this.area.regroup)?.zone;
    return zone ? { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 } : null;
  }

  /**
   * As a threat leaves, an unnamed shrimp out of view may be gone (doc 10,
   * "Losses", D42). Nothing is shown. The count is kept, so it stays gone.
   */
  private loseFromShoal(kind: ThreatKind): void {
    const ids = pickMissing(
      kind,
      this.shoal.lossCandidates(this.cameras.main.worldView),
      { x: this.motion.x, y: this.motion.y },
      this.bodyLengthPx,
      this.lossRandom,
      LOSSES,
    );
    if (ids.length === 0) return;
    this.shoal.remove(ids);
    for (let index = 0; index < ids.length; index++) {
      this.keeper.count('missing');
      this.keeper.count(`missing.${this.areaId}`);
    }
    this.teller?.lost();
  }

  /** The fish of the story's dawn, from where the area says it comes. */
  private callDawnFish(): void {
    const origin = (this.area.creatures ?? []).find((one) => one.kind === 'huntingFish');
    const { x, y } = this.motion;
    const from = origin ? Math.atan2(origin.y - y, origin.x - x) : Math.PI;
    this.threats.dawnFish(from);
  }

  /** What a new phase of the day changes: the odds of a threat, the story, the journal. */
  private answerDay(begun: readonly DayPhase[]): void {
    const day = this.day;
    if (!day) return;
    const effects = DAY.effects;
    const phase = day.phase;
    this.threats.director.ambientFactor =
      phase === 'night' ? effects.nightThreats : phase === 'dawn' ? effects.dawnThreats : 1;
    for (const one of begun) {
      this.bus.emit('day:phase', { phase: one });
      // Slept enough by day, or woken by a hunter and not: until dawn (doc 18, `sleep`).
      this.sleep.phase(one);
      this.feelings.setNight(this.sleep.rested, this.sleep.shortOfSleep);
      // "A day's sleep" (T159): one sleep in the sand from early in the day to dusk.
      if (this.daySleep.phase(one)) this.keeper.count('sleptDay');
      // The first dusk after a day in the glare brings "The first dusk" (doc 18, `nightEyes`).
      if (this.glare.phase(one)) this.keeper.count('glareDusk');
      this.teller?.dayPhase(one, this.activity.tucked);
      // At dawn in the story, the fish comes in from the pass.
      if (one === 'dawn' && this.teller?.wantsDawnFish) this.callDawnFish();
      // Dusk wakes a shrimp resting until it.
      if (one === 'dusk' && this.activity.name === 'resting') {
        this.activity.wake();
        this.restingToDusk = false;
      }
      if (this.nights?.begin(one)) this.beginLastNight();
      else if (this.nights?.over) this.changePond();
    }
  }

  /**
   * The pond's last night (doc 18, level 4, "The last night"; T157, T192):
   * the view goes dark, and comes back a little way from the gate.
   */
  private beginLastNight(): void {
    if (this.lastNight) return;
    if (!this.gate) {
      this.endFarm();
      return;
    }
    const t = FARM.pond.last;
    this.lastNight = new LastNight(t, t.screen, seededRandom(seedOf(`${this.areaId}:lastNight`)));
    this.cameras.main.fadeOut((t.cut / 2) * 1000, 0, 0, 0);
  }

  /**
   * "Another pond" (D51): the night is over, and something changes. The view
   * goes dark, and the page of what can change opens. Nothing is kept but
   * the cards and the places.
   */
  private changePond(): void {
    if (this.leaving) return;
    this.leaving = true;
    this.keepOtherLife();
    // As the data file writes it, whichever way round the coast is.
    const at = pointFor(this.areaId, this.motion.x, this.motion.y);
    this.toPondPage({ over: false, at }, FARM.changed.fade.leave, { r: 0, g: 0, b: 0 });
  }

  private toPondPage(
    data: Pick<PondPageData, 'over' | 'at'>,
    fade: number,
    to: { r: number; g: number; b: number },
    silence = 0,
  ): void {
    const camera = this.cameras.main;
    camera.fadeOut(fade * 1000, to.r, to.g, to.b);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.white = true;
      this.hud = null;
      this.scene.stop('Hud');
      if (data.over) this.audio.silence();
      this.time.delayedCall(silence * 1000, () => {
        app.actions.clearQueued();
        const page: PondPageData = {
          ...data,
          made: this.changes ?? [],
          life: this.life,
          explore: this.explore,
        };
        this.scene.start('PondPage', page);
      });
    });
  }

  /** One step of the last night, and what it brings. */
  private stepLastNight(frame: number): void {
    const last = this.lastNight;
    const gate = this.gate;
    if (!last || !gate) return;
    const away = gate.fromMouth(this.motion.x, this.motion.y);
    this.answerLastNight(last.step(frame, away));
    if (last.shoal?.atScreen && away <= SEES_GATE) this.pondStory?.sawWild();
  }

  private answerLastNight(events: readonly LastNightEvent[]): void {
    const last = this.lastNight;
    const gate = this.gate;
    if (!last || !gate) return;
    for (const event of events) {
      switch (event) {
        case 'dark': {
          this.bringToGate(gate);
          if (this.discovery.add('place.gate')) this.found('place.gate');
          this.keepOtherLife();
          const camera = this.cameras.main;
          camera.resetFX();
          camera.fadeIn((FARM.pond.last.cut / 2) * 1000, 0, 0, 0);
          break;
        }
        case 'back':
          this.pondStory?.toGate();
          break;
        case 'shoal': {
          const away = gate.fromMouth(this.motion.x, this.motion.y);
          this.pondStory?.atGate(away <= FARM.pond.last.arrive);
          gate.watch(last.shoal);
          break;
        }
        case 'open':
          // The shoal has gone on, or the debug key sent it away.
          gate.watch(last.shoal?.passed ? null : last.shoal);
          gate.open();
          this.pondStory?.drains();
          break;
        case 'over':
          this.endFarm();
          break;
      }
    }
  }

  /** In the dark, later that night: the shrimp is a little way from the gate, the crowd round it. */
  private bringToGate(gate: FarmGate): void {
    const t = FARM.pond.last;
    const bl = this.bodyLengthPx;
    const x = gate.mouth.x + t.aside * bl;
    const y = gate.mouth.y - t.from * bl;
    this.motion.x = x;
    this.motion.y = y;
    this.motion.vx = 0;
    this.motion.vy = 0;
    this.motion.speed = 0;
    this.motion.heading = Math.atan2(gate.mouth.y - y, gate.mouth.x - x);
    this.farm?.crowd.moveTo(x, y);
    this.view = { x, y };
    this.lead = { x: 0, y: 0 };
    this.aim();
  }

  /** The debug key: the next phase of the day at once; on the pond's last night, what comes next. */
  private nextTime(): void {
    if (this.lastNight) {
      this.answerLastNight(this.lastNight.skip());
      return;
    }
    const day = this.day;
    if (!day) return;
    this.pondStory?.skipped();
    const phase = day.skipTo(nextPhase(day.phase));
    if (phase) this.answerDay([phase]);
  }

  /**
   * A way out that is open leads to the next place, when the story goes
   * there yet: the view fades and the life goes on there. In the free life
   * every one is open, and they lead both ways (T163).
   */
  private leaveBy(): void {
    if (this.explore || this.leaving || this.teller?.tellsFound) return;
    const { x, y } = this.motion;
    const exit = (this.area.exits ?? []).find(
      (one) =>
        inRect(x, y, one.zone) &&
        isPlayableArea(one.to) &&
        (STORY_AREAS.has(one.to) || COAST_AREAS.has(one.to)) &&
        isWayOpen(one, this.life),
    );
    if (!exit || !isPlayableArea(exit.to)) return;
    const to = exit.to;
    // "Not again" (T159): stung here, and never twice by the same anemone.
    if (this.stingVisit.keptClear) this.keeper.count('keptFromSting');
    this.leaving = true;
    this.leavingTo = to;
    const camera = this.cameras.main;
    camera.fadeOut(STORY.leaveFade * 1000, 0, 0, 0);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const data: PlayData = { area: to, life: this.life, arriving: true, from: this.areaId };
      this.scene.restart(data);
    });
  }

  /** The stage the shrimp is at: the place's in the story, its own molts' in the free life (T163). */
  private get stage(): LifeStage {
    return this.free ? stageAfter(this.life.molts, MOLT) : STAGE_IN[this.areaId];
  }

  /** Cornered: the body flips away from the bird. A tail flip goes backward, so it faces the bird first. */
  private flipAway(): boolean {
    const danger = this.threats.danger;
    this.motion.heading = Math.atan2(danger.y - this.motion.y, danger.x - this.motion.x);
    return true;
  }

  /**
   * Cornered, in the dark: the shrimp wakes tucked in the nearest safe
   * shelter, or in open water, carried on. Returns whether it is in cover.
   */
  private wake(): boolean {
    const shelter = this.threats.shelter({ x: this.motion.x, y: this.motion.y }, this.shelters);
    this.motion.x = shelter.x;
    this.motion.y = shelter.y;
    this.motion.vx = 0;
    this.motion.vy = 0;
    this.motion.speed = 0;
    if (shelter.cover) this.activity.tuckInto(shelter.cover, shelter);
    this.view = { x: shelter.x, y: shelter.y };
    this.lead = { x: 0, y: 0 };
    this.aim();
    return shelter.cover !== null;
  }

  private report(change: FeelingsChange): void {
    if (change.mood) {
      this.bus.emit('mood:changed', { who: PLAYER, ...change.mood });
      this.presenter.moodChanged(change.mood.to);
      if (change.mood.to === 'afraid') {
        this.shoal.playerAfraid(this.clock, this.motion.x, this.motion.y);
      }
    }
    for (const { condition, on } of change.conditions) {
      this.bus.emit('condition:changed', { who: PLAYER, condition, on });
    }
  }

  /** A named shrimp's fright reached the player: its caption (doc 10, "Alarm"). */
  private alarmedBy(id: string): void {
    const key = `companion.${id}.name`;
    if (i18n.has(key)) this.audio.alarmed(t(key));
  }

  private found(id: string): void {
    this.feelings.stimulus('discovery');
    this.bus.emit('discovery', { id });
    this.teller?.found(id);
    if (id === 'thing.crackle') this.audio.crackle();
    if (id === 'thing.longSound') this.audio.longSound();
  }

  /**
   * Drifting food is eaten whole by touching it on the move, with no stop
   * (doc 10, "Hunger"; T112). Stopping ends the swim that `c3.seaweed` counts.
   * A full shrimp leaves it, as it leaves a patch, unless it has never tasted it.
   */
  private eatOnTheMove(): void {
    if (!this.drifting.any || this.inPondWater) return;
    if (this.motion.mode === 'rest' || this.activity.tucked) {
      this.onTheMove = 0;
      return;
    }
    const head = GRAZE.head * this.bodyLengthPx;
    const clump = this.drifting.touching(
      this.motion.x + Math.cos(this.motion.heading) * head,
      this.motion.y + Math.sin(this.motion.heading) * head,
    );
    if (!clump) return;
    const id = `food.${clump.kind}`;
    const tasted = this.discovery.known.has(id);
    if (tasted && this.feelings.values.hunger < GRAZE.full) return;
    clump.eaten = true;
    this.onTheMove += 1;
    const first = this.discovery.add(id);
    if (first) this.found(id);
    if (first || clump.kind === this.favourite) this.wiggleLeft = GRAZE.wiggle;
    this.feelings.eat(FOODS[clump.kind].removes);
    this.bus.emit('food:eaten', {
      who: PLAYER,
      kind: clump.kind,
      first,
      full: this.feelings.values.hunger < GRAZE.full,
      patchId: clump.id,
      cleared: true,
      night: this.day?.phase === 'night',
      onTheMove: this.onTheMove,
    });
  }

  /**
   * The farm pond's strangers on one step (T155): one that walks into the
   * shrimp startles it, harmlessly; a tail flip that meets one stops at
   * half its length. At night they move more; in thin water they rise and
   * drift to the banks; while the shrimp is soft they walk into it (T156).
   */
  private stepFarm(dt: number): void {
    if (!this.farm) return;
    const phase = this.day?.phase;
    const { x, y, mode } = this.motion;
    const soft = this.molting.molt.stage === 'soft';
    const { sheltering } = this;
    this.farm.setState({
      night: phase === 'dusk' || phase === 'night',
      thin: this.thin.length > 0,
      soft,
      bother: this.pondStory?.bother({ still: mode === 'rest', soft, sheltering }) ?? null,
      pull: this.drainPull(x, y),
    });
    const currents = this.area.currents ?? [];
    const { bumped, startle, met, shove } = this.farm.step(dt, this.motion, (atX, atY) => {
      const water = currentAt(currents, atX, atY);
      const pull = this.drainPull(atX, atY);
      return { x: water.vx * CURRENT.onBed + pull.x, y: water.vy * CURRENT.onBed + pull.y };
    });
    if (bumped) this.pondStory?.bumped();
    if (startle) this.feelings.stimulus('startle', FARM.pond.bump.gain);
    if (met && this.motion.dartProgress > 0) this.motion.meet();
    if (this.farm.shoved) {
      const after = this.mover(x, y, shove.x * dt, shove.y * dt);
      this.motion.x = after.x;
      this.motion.y = after.y;
    }
  }

  /** Dug into the sand, tucked in under a sheet, or on its way there (D51). */
  private get sheltering(): boolean {
    const { name } = this.activity;
    return name === 'burrowing' || name === 'hiding' || name === 'resting';
  }

  /** The pond's story moves on, and the body turns dark on the dark liner (D50, T192). */
  private stepPondStory(frame: number): void {
    const story = this.pondStory;
    const { farm, nights, day } = this;
    if (!story || !farm || !nights || !day) return;
    const { x, y, heading, mode } = this.motion;
    if (!this.leaving) {
      story.update(frame, {
        still: mode === 'rest',
        dug: this.activity.burrowDepth >= 1,
        tucked: this.activity.tucked && this.activity.name !== 'burrowing',
        sheltering: this.sheltering,
        eating: this.ate,
        thin: this.thin.length > 0,
        airy: farm.airy(x, y),
        soft: this.molting.molt.stage === 'soft',
        x,
        y,
        heading,
      });
    }
    // Over the first night, so that it is dark by the dawn that says so.
    if (this.darkened >= 1 || (nights.day === 1 && day.phase !== 'night' && day.phase !== 'dawn')) {
      return;
    }
    this.darken(Math.min(1, this.darkened + frame / FARM.pond.darken));
  }

  /** The body as dark as this, 0 to 1. */
  private darken(share: number): void {
    this.darkened = share;
    const dark = Phaser.Display.Color.IntegerToColor(FARM.pond.dark);
    const now = Phaser.Display.Color.Interpolate.ColorWithColor(
      Phaser.Display.Color.IntegerToColor(0xffffff),
      dark,
      100,
      Math.round(this.darkened * 100),
    );
    this.rig.setLook({ tint: Phaser.Display.Color.GetColor(now.r, now.g, now.b) });
  }

  /**
   * Hide on the liner (doc 18, level 4; T155): nothing to go under and
   * nothing to dig, so the legs scrape the plastic twice and stop. The
   * first time brings "Nowhere to dig".
   */
  private scrapeLiner(frame: number, locked: boolean, own: { x: number; y: number }): void {
    // On sand the legs dig instead (D51).
    if (!this.farm || this.area.sand) return;
    const { x, y } = this.motion;
    const onLiner = this.motion.mode === 'rest' || this.motion.mode === 'walk';
    const may =
      !locked &&
      own.x === 0 &&
      own.y === 0 &&
      onLiner &&
      this.activity.name === 'free' &&
      !this.activity.canHide(x, y, this.shelters);
    if (!this.farm.scrape.step(frame, !locked && app.actions.isDown('hide'), may)) return;
    this.pondStory?.scraped();
  }

  /** The other life's cards and places are added to the save as they come, unless exploring (T158). */
  private keepOtherLife(): void {
    if (farmPlace(this.areaId) && !this.explore) keepOtherLife(app.store, this.life);
  }

  /** The water carries the shrimp where a current runs, unless it holds on under cover (T110). */
  private drift(dt: number): void {
    this.drained(dt);
    const water = currentAt(this.area.currents ?? [], this.motion.x, this.motion.y);
    if (water.vx === 0 && water.vy === 0) return;
    const { dx, dy } = carried(
      water,
      {
        mode: this.motion.mode,
        tucked: this.activity.tucked,
        afloat: this.motion.bed < AFLOAT_BELOW,
      },
      dt,
      CURRENT,
    );
    if (dx === 0 && dy === 0) return;
    const after = this.mover(this.motion.x, this.motion.y, dx, dy);
    this.motion.x = after.x;
    this.motion.y = after.y;
  }

  /**
   * The pond draining (T157): the water runs toward the gate, harder and
   * harder, and nothing on the smooth liner holds against it.
   */
  private drained(dt: number): void {
    const pull = this.drainPull(this.motion.x, this.motion.y);
    if (pull.x === 0 && pull.y === 0) return;
    const after = this.mover(this.motion.x, this.motion.y, pull.x * dt, pull.y * dt);
    this.motion.x = after.x;
    this.motion.y = after.y;
  }

  /** Pixels a second the draining water pulls a body at a point toward the gate's mouth. */
  private drainPull(x: number, y: number): { x: number; y: number } {
    const pull = this.lastNight?.pull ?? 0;
    const gate = this.gate;
    if (pull <= 0 || !gate) return { x: 0, y: 0 };
    const dx = gate.mouth.x - x;
    const dy = gate.mouth.y - y;
    const away = Math.hypot(dx, dy);
    if (away < 1) return { x: 0, y: 0 };
    const speed = pull * this.bodyLengthPx;
    return { x: (dx / away) * speed, y: (dy / away) * speed };
  }

  /**
   * On the pond's last night the view leans toward the gate, so its passage
   * and what passes beyond it are in sight from near it (T157).
   */
  private gateLean(): { x: number; y: number } {
    const gate = this.gate;
    const stage = this.lastNight?.stage;
    if (!gate || !stage || stage === 'cut' || stage === 'over') return { x: 0, y: 0 };
    const t = FARM.pond.last.lean;
    const dx = gate.mouth.x - this.motion.x;
    const dy = gate.mouth.y - this.motion.y;
    const away = Math.hypot(dx, dy);
    const most = t.most * this.bodyLengthPx;
    const share = away * t.share > most ? most / away : t.share;
    return { x: dx * share, y: dy * share };
  }

  /** How far the view draws back while the hunting fish is about, as a share of its zoom (T318). */
  private get chaseZoom(): number {
    return this.chaseView.zoom;
  }

  /** How much nearer the view is as the water falls (T157). */
  private get drainZoom(): number {
    return 1 + FARM.pond.last.drain.zoom * (this.lastNight?.fallen ?? 0);
  }

  /**
   * Zones entered on this frame, and the places found by entering them, or
   * by staying a while, as the crackle of the rock garden is (T108).
   */
  private enterZones(dt = 0): void {
    const { entered } = this.zones.update(this.motion.x, this.motion.y, dt);
    for (const zone of entered) this.bus.emit('zone:entered', { area: this.areaId, zone });
    for (const id of this.zones.current) {
      const zone = this.loaded.zones.find((spot) => spot.id === id);
      if (!zone?.discovery || this.zones.inFor(id) < (zone.after ?? 0) - 1e-6) continue;
      if (this.discovery.add(zone.discovery)) this.found(zone.discovery);
    }
  }

  /** How the body holds itself: the mood, the conditions, and what it looks at. */
  private feel(eating: boolean) {
    const feelings = this.feelings;
    const mood = feelings.mood;
    const has = feelings.has.bind(feelings);
    let target: { x: number; y: number } | null = null;
    const toward = this.pondCall;
    // Greeting: antennae reach toward the other shrimp, as a social shrimp's do.
    const greeting = this.activity.name === 'greeting';
    if (greeting) {
      const id = this.activity.with ?? '';
      target =
        this.shoal.where(id) ??
        this.pond?.where(id) ??
        this.farm?.where(id) ??
        this.gate?.where(id) ??
        null;
    } else if (toward) target = toward;
    else if (mood === 'curious') target = this.pull.target;
    else if (mood === 'social') target = this.nearestShrimp();
    else if (has('veryHungry')) target = this.nearestFood();
    const sensing = this.activity.name === 'sensing';
    const shown = greeting ? 'social' : mood;
    const scraping = this.farm?.scrape.scraping === true;
    const scrape = this.farm?.scrape.stroke ?? 0;
    const expression = withActivity(withConditions(MOOD_EXPRESSIONS[shown], has), sensing);
    return {
      expression:
        toward && !greeting ? { ...expression, aim: Math.max(expression.aim, CALLED) } : expression,
      afraid: mood === 'afraid',
      target,
      // From a threat's first sign until it leaves, the eyes go to it (T145).
      heard: this.threats.about ? this.threats.danger : null,
      startled: has('startled') || this.farm?.shoved === true,
      // Scraping the liner, the front legs work and the body dips with each stroke (T155).
      grazing: eating || scraping,
      wiggle: this.wiggleLeft > 0 ? 1 - this.wiggleLeft / GRAZE.wiggle : null,
      arch: scraping ? Math.sin(scrape * Math.PI) * FARM.pond.scrape.arch : 0,
      emerge: this.molting.emerge,
      close: this.moltView.amount > CLOSE,
      scratch: this.molting.molt.scratching,
      unsteady: this.unsteady.active,
      downstream: has('inCurrent') ? this.downstream() : null,
      breathless: has('breathless'),
      rubbing: this.stung.rubbing(this.steering) ? this.stung.side : null,
      sore: this.stung.phase === 'sore' ? this.stung.side : null,
      grooming: this.grooming.on,
      pulse: { swell: this.pulse.swell, shown: 1 },
      gut: gutFullness(feelings.values.hunger, GUT),
    };
  }

  /** Where the pond draws the shrimp now: to the water a wheel churns, or to the gate (T192). */
  private get pondCall(): { x: number; y: number } | null {
    const aim = this.pondStory?.aim;
    if (aim === 'breathe') return this.farm?.air ?? null;
    // In "Another pond", to the nearest sheet, or the nearest film to eat (D51).
    if (this.changes && !this.sheltering) {
      if (aim === 'hide') return this.nearestSheet();
      if (aim === 'eat' && this.activity.name !== 'grazing') return this.nearestFood();
    }
    return aim === 'gate' ? (this.gate?.mouth ?? null) : null;
  }

  /** The nearest of the sheets hung in the changed pond, or null (D51). */
  private nearestSheet(): { x: number; y: number } | null {
    const { x, y } = this.motion;
    return nearestCover(x, y, this.loaded.covers, Infinity);
  }

  /** The way the water runs where the shrimp is, or null where it is still. */
  private downstream(): number | null {
    const water = currentAt(this.area.currents ?? [], this.motion.x, this.motion.y);
    return water.vx === 0 && water.vy === 0 ? null : Math.atan2(water.vy, water.vx);
  }

  /** The pictures of what the shrimp is curious about, while it is curious (doc 10, "Screen"). */
  private rimmed(): Picture[] {
    const target = this.feelings.mood === 'curious' ? this.pull.target : null;
    if (!target) return [];
    if (target.ref) return this.creatures.imagesOf(target.ref);
    const spot = this.loaded.spots.find(
      (one) => one.id === target.id && one.x === target.x && one.y === target.y,
    );
    return spot?.images ?? [];
  }

  /** The nearest other shrimp within the company radius, for a social shrimp's antennae. */
  private nearestShrimp(): { x: number; y: number } | null {
    let best: { x: number; y: number } | null = null;
    let bestDistance = 4 * this.bodyLengthPx;
    for (const other of this.greetable) {
      const distance = Math.hypot(other.x - this.motion.x, other.y - this.motion.y);
      if (distance < bestDistance) {
        best = other;
        bestDistance = distance;
      }
    }
    return best;
  }

  /** The nearest food within the Sense range, for a very hungry shrimp to lean toward. */
  private nearestFood(): { x: number; y: number } | null {
    const reach = this.discovery.range * this.bodyLengthPx;
    let best: { x: number; y: number } | null = null;
    let bestDistance = reach;
    for (const food of this.edible) {
      if (food.amount <= 0) continue;
      const distance = Math.hypot(food.x - this.motion.x, food.y - this.motion.y);
      if (distance < bestDistance) {
        best = food;
        bestDistance = distance;
      }
    }
    return best;
  }

  /** The debug key: calm, hungry, content, curious, social, afraid, then the feelings again. */
  private cycleMood(): void {
    const forced = this.feelings.forcedMood;
    const index = forced === null ? 0 : MOODS.indexOf(forced) + 1;
    const next: Mood | null = index < MOODS.length ? (MOODS[index] ?? null) : null;
    this.feelings.force(next);
    this.presenter.moodChanged(this.feelings.mood);
  }

  private openPause(): void {
    if (!this.scene.isActive() || this.white) return;
    this.scene.pause();
    this.scene.launch('Pause');
  }

  /**
   * Where the pinned challenge leads, if it has a place in this area and is
   * not done: the nearest animal of its kind, or its landmark.
   */
  private pinnedTarget(): Discoverable | null {
    const id = this.life.pinned;
    if (!id || this.keeper.progress.isDone(id)) return null;
    const target = CHALLENGE_TARGETS[id];
    if (!target) return null;
    const { x, y } = this.motion;
    if ('creature' in target) {
      const near = this.creatures.nearest(target.creature, x, y);
      return near ? { id: `pinned.${id}`, kind: 'creature', x: near.x, y: near.y } : null;
    }
    const thing = this.things.find((one) => one.id === target.discovery);
    if (thing) return { id: `pinned.${id}`, kind: thing.kind, x: thing.x, y: thing.y };
    // A place found by going there, as the deepest point: the middle of its zone.
    const zone = (this.area.zones ?? []).find((one) => one.discovery === target.discovery)?.zone;
    return zone
      ? { id: `pinned.${id}`, kind: 'thing', x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 }
      : null;
  }

  /** The journal, over the paused game (doc 12, "The journal"). */
  private openJournal(): void {
    if (!this.scene.isActive()) return;
    this.scene.pause();
    this.scene.launch('Journal', { game: 'Play', from: 'game' });
  }

  journalLife() {
    return { life: this.life, area: this.areaId, unreleased: debugRequested() };
  }

  /**
   * The game is left, by the pause menu or with the page: everything found
   * and done is kept, and the life goes on from its last rest (doc 02,
   * "Saving"; T160). Once the eggs have left her, it goes on as the next one.
   */
  keepNow(): void {
    this.keepOtherLife();
    const area = this.explore ? null : storyArea(this.areaId);
    if (!area) return;
    if (this.life.stepsDone.has('s5.spawn')) {
      const next = lifeAfter(this.life, this.life.generation + 1);
      keepLife(app.store, next, { area: 'drift', stage: 'larva', at: null });
      return;
    }
    const life = { ...this.life, hunger: this.feelings.values.hunger };
    keepLife(app.store, life, { area, stage: this.stage, at: this.keptAt });
  }

  /** The view trails the shrimp a little and looks slightly ahead of it. */
  /**
   * The others of the gathering, strangers come to stay (doc 11, zone D;
   * T123): placed inside the zone, clear of each other, about its middle.
   */
  private gather(area: AreaDef, obstacles: readonly Obstacle[]): void {
    const zone = area.zones?.find((one) => one.id === area.gathering)?.zone;
    if (!zone) return;
    const random = seededRandom(seedOf(`${area.id}:gathering`));
    const bl = this.bodyLengthPx;
    const inset = SEA.gathering.inset * bl;
    const places: { x: number; y: number }[] = [];
    for (let tries = 0; places.length < SEA.gathering.count && tries < 200; tries++) {
      const x = zone.x + inset + random() * (zone.w - 2 * inset);
      const y = zone.y + inset + random() * (zone.h - 2 * inset);
      const crowded = places.some((one) => Math.hypot(one.x - x, one.y - y) < 1.5 * bl);
      if (!crowded && isClear(x, y, MOTION.radius * bl, obstacles, null)) places.push({ x, y });
    }
    this.shoal.addGathered(this, places, { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 });
  }

  /**
   * The eggs rise (doc 11, "Chapter 5"; T123). In the story the step brings
   * it; in explore mode, keeping still in the gathering does, with no story.
   */
  private beginSpawning(): void {
    if (this.spawning.running || this.leaving) return;
    const phases = this.spawning.begin();
    if (phases.length === 0) return;
    // No step brings it in the free life, but leaving now must still go on as the next one (T160).
    if (this.free) this.life.stepsDone.add('s5.spawn');
    const bed = this.area.bed;
    const coast = bed ? bed.zone.x + bed.zone.w / 2 - this.motion.x : 1;
    this.eggs = new EggCloud(this, this.bodyLengthPx, this.motion, coast);
    this.answerSpawn(phases);
  }

  /** The share of the place's currents that is to run: all of it, but where the story brings them on. */
  private get flowGoal(): number {
    const { currentsAfter } = this.area;
    if (!currentsAfter || this.explore) return 1;
    if (this.free) return SEA.current.free;
    return this.life.stepsDone.has(currentsAfter) ? 1 : 0;
  }

  /** Sets the currents to their share, and those that hold her back to what is left of it (T320, T324). */
  private runSea(): void {
    runAt(this.area.currents ?? [], this.fullCurrents, this.flow);
    runAt(this.holding, this.area.currentsBefore ?? [], 1 - this.flow);
  }

  /** How far back the view is to be: over open water it sees further, and closes in again for the eggs. */
  private get seaZoomGoal(): number {
    if (this.area.gathering === undefined || this.spawning.running) return 1;
    return 1 - (1 - SEA.view.share) * (1 - overBed(this.area.bed, this.motion.x, this.motion.y));
  }

  /**
   * Whether she has joined the others gathered in the blue. Once among them
   * she stays one of them until she leaves, though a charge scatters them (T321).
   */
  private stepAmong(gathering: string): void {
    const there = this.zones.current.has(gathering);
    this.amongMany =
      there &&
      (this.amongMany ||
        amongOthers(this.motion, this.shoal.members, this.bodyLengthPx, SEA.among));
  }

  /** The open sea: its current coming on, the view drawing back, the others seen from far off. */
  private stepSea(dt: number): void {
    const { area } = this;
    if (this.flow < this.flowGoal) {
      this.flow = Math.min(this.flowGoal, this.flow + dt / SEA.current.come);
      this.runSea();
    }
    if (area.gathering === undefined) return;
    this.stepAmong(area.gathering);
    this.seaZoom += (this.seaZoomGoal - this.seaZoom) * approach(dt, SEA.view.seconds);
    // Before the last molt, only the rock matters. Through the spawning, only the eggs.
    const share = this.spawning.running ? 0 : Math.min(1, this.flow / SEA.current.free);
    this.farOthers?.update(dt, this.cameras.main.worldView, this.shoal.travellers, share);
  }

  /** One step of the spawning: the eggs, the view closing in, and its end. */
  private stepSpawning(dt: number): void {
    const gathering = this.area.gathering;
    // In the free life, once full grown. Before that, she is told so, once each time she waits (T167).
    const ready = this.explore || (this.free && this.stage === 'adult');
    const waits =
      gathering !== undefined && this.zones.current.has(gathering) && this.stillFor >= SPAWN.still;
    if (waits && ready) this.beginSpawning();
    else if (waits && this.free && !this.toldNotYet) this.teller?.notYetGrown();
    this.toldNotYet = waits;
    if (!this.spawning.running) return;
    // The egg is followed until the fact of this moment has been heard (T254, T323).
    this.narrator?.holdFacts(!this.spawning.takesFacts);
    this.answerSpawn(this.spawning.step(dt, this.narrator?.tellsFacts));
    const { phase, through } = this.spawning;
    this.eggs?.update(dt, phase, through);
    const closing = phase === 'follow' ? through : phase === 'rise' ? 0 : 1;
    const ease = closing * closing * (3 - 2 * closing);
    this.spawnZoom = 1 + (SPAWN.zoom - 1) * ease;
  }

  /** What each part of the spawning begins: the count, the lines, the fade, the next life. */
  private answerSpawn(phases: readonly SpawnPhase[]): void {
    for (const phase of phases) {
      this.teller?.spawnPhase(phase);
      if (phase === 'rise') {
        this.keeper.count('spawned');
        this.bus.emit('spawned', { generation: this.life.generation });
        if (this.discovery.add('thing.eggs')) this.found('thing.eggs');
        // One fact is heard here. The next life begins with the others (T323).
        this.untold = this.narrator?.leaveFacts('nextOnes') ?? [];
      }
      // It had no time to begin, behind the lines before it: it is left with the others.
      if (phase === 'hatch') this.untold.unshift(...(this.narrator?.leaveFacts() ?? []));
      if (phase === 'fade') this.cameras.main.fadeOut(SPAWN.fade * 1000, 0, 0, 0);
      if (phase === 'done') this.nextGeneration();
    }
  }

  /**
   * The one that opened is the next life: the Drift again, one generation on,
   * with the carnet kept (doc 13: "The next generation begins with
   * `narr.c0.start` again"). From explore mode, the Drift to explore.
   */
  private nextGeneration(): void {
    if (this.leaving) return;
    this.leaving = true;
    app.actions.clearQueued();
    if (this.explore) {
      this.scene.start('Drift', { explore: true });
      return;
    }
    this.scene.start('Drift', {
      life: lifeAfter(this.life, this.life.generation + 1),
      facts: this.untold,
    });
  }

  /**
   * The other life ends: the picture goes white before anything is shown,
   * a silence, then the carnet opens at "Two lives", and closes on the title
   * (D39, D50). Nothing of it is kept but its cards.
   */
  private endFarm(): void {
    if (this.leaving) return;
    this.leaving = true;
    if (this.changes) {
      // "Another pond" ends as the farm's life does, on its own page (D51).
      const { fade, silence } = FARM.white;
      this.keepOtherLife();
      this.toPondPage({ over: true, at: undefined }, fade, { r: 255, g: 255, b: 255 }, silence);
      return;
    }
    const camera = this.cameras.main;
    camera.fadeOut(FARM.white.fade * 1000, 255, 255, 255);
    camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.white = true;
      // Kept now, in case the page closes before the carnet opens.
      this.life.cards.add('howYoung');
      this.keepOtherLife();
      this.narrator?.prepareLines(['fact.howYoung']);
      this.audio.silence();
      this.hud = null;
      this.scene.stop('Hud');
      this.time.delayedCall(FARM.white.silence * 1000, () => {
        app.actions.clearQueued();
        this.scene.start('Journal', { from: 'end', lent: this.journalLife() });
      });
    });
  }

  /** Where the view looks through the spawning, once it has left her. */
  private get spawnFocus(): { x: number; y: number } | null {
    const phase = this.spawning.phase;
    if (!this.eggs || phase === 'none' || phase === 'rise') return null;
    return this.eggs.focus;
  }

  private follow(dt: number): void {
    const motion = this.motion;
    const max = CAMERA.lookAheadMax * this.bodyLengthPx;
    let leadX = motion.vx * CAMERA.lookAheadTime;
    let leadY = motion.vy * CAMERA.lookAheadTime;
    const length = Math.hypot(leadX, leadY);
    if (length > max) {
      leadX *= max / length;
      leadY *= max / length;
    }
    // The lead itself moves slowly, so a dart does not jerk the view.
    const ease = approach(dt, 0.45);
    this.lead.x += (leadX - this.lead.x) * ease;
    this.lead.y += (leadY - this.lead.y) * ease;

    this.chaseView.step(dt, motion, {
      fish: this.threats.fishAbout,
      chasing: this.threats.director.stage === 'chase',
      steady: app.settings.reducedMotion,
    });
    const chase = this.chaseView.lean;
    const lean = this.presenter.lean;
    // Through the spawning, the view leaves her and follows one egg, slowly.
    const focus = this.spawnFocus;
    if (focus) {
      // Slowly at first, as the view leaves her, then close behind the egg.
      const { phase, through } = this.spawning;
      const ease = approach(dt, phase === 'follow' ? 1.6 - 1.35 * through : 0.25);
      this.view.x += (focus.x - this.view.x) * ease;
      this.view.y += (focus.y - this.view.y) * ease;
      this.aim();
      return;
    }
    const follow = approach(dt, CAMERA.followTime);
    const gate = this.gateLean();
    const molt = this.moltView.lean(motion, this.cameras.main.zoom);
    const leanX = lean.x + gate.x + chase.x + molt.x;
    const leanY = lean.y + gate.y + chase.y + molt.y;
    this.view.x += (motion.x + this.lead.x + leanX - this.view.x) * follow;
    this.view.y += (motion.y + this.lead.y + leanY - this.view.y) * follow;

    this.aim();
  }

  /** Point the camera at the view, kept inside the area, and lay the bed under it. */
  private aim(): void {
    // Fear zooms in a little (MoodPresenter).
    const zoom =
      CAMERA.zoom *
      this.presenter.zoom *
      this.molting.view *
      this.moltView.zoom *
      this.spawnZoom *
      this.drainZoom *
      Math.min(this.seaZoom, this.chaseZoom);
    this.cameras.main.setZoom(zoom);
    const halfW = GAME_WIDTH / zoom / 2;
    const halfH = GAME_HEIGHT / zoom / 2;
    const { w, h } = this.area.size;
    this.view.x = Phaser.Math.Clamp(this.view.x, halfW, Math.max(halfW, w - halfW));
    this.view.y = Phaser.Math.Clamp(this.view.y, halfH, Math.max(halfH, h - halfH));
    // The bed shakes as the net comes, and the view with it (T331).
    const shake = this.threats.viewShake;
    this.cameras.main.centerOn(this.view.x + shake.x, this.view.y + shake.y);

    // The bed is one repeating image the size of the view. It moves with the
    // view and its pattern is slid the other way, so the sand stays put.
    const seen = {
      x: this.view.x + shake.x - halfW - 2,
      y: this.view.y + shake.y - halfH - 2,
      w: halfW * 2 + 4,
      h: halfH * 2 + 4,
    };
    this.loaded.placeGround(seen);
    this.tidal?.place(seen);
    // The light the eye has is about what it watches: her, or the egg it follows.
    const eye = this.spawnFocus ?? this.motion;
    this.light.update(this.game.loop.delta / 1000, seen, eye.x, eye.y);
  }
}

/**
 * How many ambient threats may come in the story (doc 10, "When a threat
 * starts"). The mangrove has none before the first bird and one after it.
 * The lagoon has none before the dawn fish, then any.
 */
function ambientInStory(area: string, done: ReadonlySet<string>): number | undefined {
  if (area === 'mangrove') return done.has('s1.bird') ? 1 : 0;
  if (area === 'lagoon') return done.has('s2.fish') ? undefined : 0;
  return undefined;
}
