import type { ArmTuning } from '../core/coast/arm';
import type { WallTuning } from '../core/coast/cave';
import type { CucumberTuning } from '../core/coast/cucumber';
import type { FarCallTuning } from '../core/coast/farCall';
import type { GardenerTuning } from '../core/coast/gardener';
import type { LobsterTuning } from '../core/coast/lobster';
import type { PlungeTuning } from '../core/coast/plunge';
import type { SandCrabTuning } from '../core/coast/sandCrab';
import type { SurfTuning } from '../core/coast/surf';
import type { MotionTuning } from '../core/movement/ShrimpMotion';
import type { DayTuning } from '../core/world/dayCycle';
import type { TideTuning } from '../core/world/tide';

/**
 * Every number that shapes how the game feels. Starting points for playtests.
 * See docs/02-mechanics.md. BL means one body length of the shrimp.
 */
const DEGREES = Math.PI / 180;

/** Length of the juvenile shrimp on screen, in design pixels. */
export const BODY_LENGTH_PX = 110;

export const MOTION: MotionTuning = {
  bodyLengthPx: BODY_LENGTH_PX,
  radius: 0.26,
  turnRate: 540 * DEGREES,
  walkSpeed: 1.5,
  swimSpeed: 2.5,
  walkToSwim: 0.8,
  moveGrace: 0.15,
  coastTime: 0.6,
  walkAccelTime: 0.15,
  swimAccelTime: 0.35,
  dartDistance: 3,
  dartTime: 0.25,
  glideDistance: 0.6,
  glideTime: 0.35,
  dartTurnRate: 2400 * DEGREES,
  dartCooldown: 0.8,
  dartsBeforeTiring: 3,
  dartRowWindow: 2.5,
  recoveryTime: 4,
  tiredDartFactor: 0.5,
  dartHeight: 1.6,
  liftTime: 0.22,
};

/** The walking legs: BL walked in one stride, and radians of it between a leg and the next one forward. */
export const LEGS = { stride: 0.4, apart: 2.4 };

/**
 * The feet heard on the bed (doc 05, "Steps"; T181): those of the three back
 * pairs, each when the rig sets it down, which is when it is furthest forward.
 */
const FEET = [0, 1, 2].flatMap((pair) =>
  [0, 0.5].map((side) => {
    const at = 0.25 - (pair * LEGS.apart) / (2 * Math.PI) - side;
    return { at: at - Math.floor(at), level: 1 - 0.15 * pair };
  }),
);

/** Water that runs (doc 02, "Current"; T110). Each area's currents are in its data file, in pixels per second. */
export const CURRENT = {
  /** Share of the current that carries a shrimp walking or resting on the bed: its legs hold on. */
  onBed: 0.25,
  /** Specks drawn out by fast water (`fx.streak`, doc 11). */
  streaks: {
    /** BL per second: slower water shows none. */
    from: 0.25,
    /** How many are in view at once. */
    count: 36,
    /** BL: a streak's length at 1 BL per second, and the most it grows to. */
    length: 0.3,
    longest: 0.8,
    /** The most a streak shows, in the fastest water. */
    alpha: 0.32,
    /** Seconds each one lives, fading in and out. */
    life: [1.2, 2.4] as [number, number],
  },
};

/**
 * The tide on the open coast, in seconds (doc 17, "One clock for the whole
 * coast"; T220): two minutes from one high water to the next, so two tides a
 * day of four minutes.
 */
export const TIDE: TideTuning = { high: 26, falling: 36, low: 26, rising: 32 };

/** The rock the tide covers and leaves (T220). */
export const SHORE = {
  /** Pixels of height a second that the wet rock dries, from the top down. */
  drying: 14,
};

/** The surf along the cove's beach (doc 11, "The cove"; T225). The pull lasts longer than the shove and is slower. */
export const SURF: SurfTuning & { breaks: number; lace: number } = {
  every: 9,
  runsIn: 0.28,
  drains: [0.36, 0.78],
  shove: 1.5,
  pull: 1,
  /** Where a wave's front begins to show, as a share of the zone, and how large its lace is drawn. */
  breaks: 0.62,
  lace: 1.7,
};

/** Sand crabs in the wash of it. */
export const SAND_CRAB: SandCrabTuning & { width: number } = {
  dig: 0.7,
  feathers: 0.5,
  shy: 1.3,
  hides: 5,
  ride: 1.1,
  /** BL. Its picture, soft shadow and all. */
  width: 0.62,
};

/** The turtle in its hollow (T225): its picture and its shell's halves in BL, and seconds a breath takes. */
export const TURTLE_ASLEEP = {
  width: 8.1,
  body: { long: 3.1, wide: 2.45 },
  breath: 7,
};

/** The pelican over the bay. `startle`: BL within which its strike makes the shrimp start. */
export const PLUNGE = {
  every: [38, 75] as const,
  falls: 1.3,
  bursts: 2.4,
  away: [2.6, 4.8] as const,
  startle: 5,
  /** BL. How wide its shadow is as it strikes, and how far off it is first seen. */
  shadow: 6.5,
  glide: 7,
  froth: [
    { size: 5.2, alpha: 0.9, after: 0, turn: 0.7 },
    { size: 3.4, alpha: 0.95, after: 0.05, turn: 2.6 },
    { size: 6.4, alpha: 0.45, after: 0.14, turn: 4.1 },
  ],
} satisfies PlungeTuning & Record<string, unknown>;

/** The gardener fish of the reef and its lawn (T226). A bump is worth a little less than one BL. */
export const GARDENER: GardenerTuning & { width: number; met: number } = {
  stays: [22, 36],
  errand: [9, 13],
  far: 4.5,
  swims: 0.55,
  dashes: 4.2,
  minds: 0.3,
  bumps: 0.75,
  shove: 4.4,
  shoved: 0.45,
  draws: 1.1,
  /** BL. Its picture, and how close it is known for what it is. */
  width: 1.35,
  met: 3,
};

/** The octopus's arm (T227): slower than a walk, and never past its reach. */
export const ARM: ArmTuning &
  Record<'winds' | 'eyes' | 'wary' | 'met' | 'shove' | 'shoved', number> = {
  reach: 5,
  near: 3,
  waits: 2.5,
  comes: 1.25,
  draws: 3,
  touch: 0.35,
  gropes: 2.6,
  rests: 7,
  /** BL its winding goes to each side. */
  winds: 0.5,
  /** BL. How wide its eyes are drawn, how near the shrimp must be to see them, and to know the arm. */
  eyes: 1.15,
  wary: 4.5,
  met: 2,
  /** BL a second the shrimp jumps from its touch, at first, and the seconds that lasts. */
  shove: 5,
  shoved: 0.5,
};

/** The spiny lobster in its hole (T228). `width`, `antenna`: BL, of its pictures. */
export const LOBSTER: LobsterTuning & { width: number; antenna: number } = {
  notices: 4,
  rasps: 2.2,
  rasp: 1.1,
  between: 6,
  held: 0.55,
  most: 1.1,
  sweeps: 0.25,
  turns: 3,
  width: 3.9,
  antenna: 3.2,
};

/** How far long spines lean toward a shrimp close by, in BL, and from how far off (T226). */
export const SPINES = { lean: 0.09, from: 3 };

/** Caves under the boulders (T230). `stone`, `door`: pixels, as in `caveWall`. */
export const CAVE: WallTuning &
  Record<
    'over' | 'edge' | 'adapts' | 'left' | 'veil' | 'shelter' | 'glow' | 'shines' | 'daylight',
    number
  > = {
  stone: 135,
  door: 400,
  /** How far the great rock reaches over the ring, as a share of a stone. */
  over: 0.75,
  /** BL from the ring in over which it grows dark, and the seconds the eye needs for all of it. */
  edge: 1.4,
  adapts: 1.1,
  /** What is left of the rock overhead, and how thick the dark is, when all the way in. */
  left: 0,
  veil: 0.62,
  /** Daylight at a way out, seen from inside: BL across, how strong, its colour. */
  glow: 10,
  shines: 0.34,
  daylight: 0xbfe0d8,
  /** This dark, a hunter outside does not see her. */
  shelter: 0.5,
};

/** The sea cucumber on its round (T231). `width`, `heap`, `met`: BL. `body`: half its length and width. */
export const CUCUMBER: CucumberTuning & {
  width: number;
  heap: number;
  met: number;
  body: { long: number; wide: number };
} = {
  creeps: 0.06,
  heaps: 16,
  apart: 0.42,
  behind: 1.25,
  width: 2.5,
  heap: 0.62,
  met: 2.6,
  body: { long: 1.05, wide: 0.2 },
};

/** The parrotfish asleep in its bubble (T232). BL, and seconds a breath. */
export const PARROTFISH = {
  width: 5.2,
  body: { long: 2.2, wide: 1.1 },
  breath: 5,
  met: 3.4,
};

/**
 * Cold water welling up at the blue edge (T233). `strong`: BL a second it
 * carries outward at the most, well under a swim. `motes`: how many specks
 * rise in each, `mote` their size in BL, `rises` the seconds one takes.
 */
export const WELL = {
  strong: 0.9,
  turns: 0.05,
  shows: 0.62,
  motes: 46,
  mote: [0.05, 0.13] as const,
  rises: 7,
};

/** The long call over the deep, for whoever stays (T234). Seconds. */
export const FAR_CALL: FarCallTuning = { first: 9, every: [70, 120] };

/** The blowhole of the tide pools (T222). */
export const BLOWHOLE = {
  from: 0.72,
  every: [6, 10] as const,
  lasts: 1.9,
  push: 0.35,
  shove: 5,
  reach: 2.6,
  /** BL. This close, a burst makes the shrimp start, and this close it is seen for what it is. */
  startle: 4,
  seen: 7,
  /** The froth, in rounds: how wide in BL, how much shows, when in the burst it comes, how it lies. */
  froth: [
    { size: 4.6, alpha: 0.85, after: 0, turn: 0.2 },
    { size: 3.1, alpha: 0.95, after: 0.06, turn: 1.9 },
    { size: 5.6, alpha: 0.4, after: 0.16, turn: 3.4 },
  ],
};

/** The shoal's journey with the tide (T113). */
export const JOURNEY = {
  /** BL along the way that the shoal keeps ahead of the player. */
  ahead: 3,
};

/** The open sea (doc 11, "Chapter 5"; T122). */
export const SEA = {
  /** Litter floating overhead: how much of it shows, and how dark its shadow is on the bed. */
  floating: { alpha: 0.8, shadow: 0.28 },
  /**
   * Marine snow in three layers, far to near: how many specks, their size in
   * pixels, how strongly they show, how far they move with the view (1 is
   * with the bed), and the seconds a speck takes to sink out of sight.
   */
  snow: {
    count: [60, 36, 14] as const,
    size: [
      [3, 5],
      [5, 8],
      [10, 15],
    ] as const,
    alpha: [0.3, 0.42, 0.3] as const,
    parallax: [0.55, 0.85, 1.25] as const,
    sink: [26, 18, 12] as const,
  },
  /** The others gathered in the blue, strangers all (doc 11, zone D; T123). */
  gathering: {
    count: 14,
    /** Kept this far inside the zone's edge, as they first come. BL. */
    inset: 2,
  },
  /**
   * The current that carries the shrimp to them (T320): the seconds it takes
   * to come on once she is full grown, and its share in the free life, where
   * the way back against it must stay easy.
   */
  current: { come: 3, free: 0.5 },
  /** Over open water the view draws back to this share of its usual zoom, in about so many seconds (T322). */
  view: { share: 0.62, seconds: 1.6 },
  /** The others seen from far off (T322): see `AfarTuning`. Their size and how they spread are shares of the true ones. */
  afar: { edge: 0.76, from: 1.5, full: 2.3, least: 0.34, alpha: 0.85, size: 1.6, spread: 1 },
  /** With this many others this close, a hunter no longer tells her apart (T321). BL. */
  among: { near: 4, count: 3 },
  /** Caught where there is no shelter, she wakes this much further along the way. BL. */
  carriedOn: 8,
  /** Radians off the way the water runs, for a fish that comes across it: from ahead, to one side, so that it stays in view. */
  fishAside: 0.5,
  /** Seconds of her swim ahead of her that the fish makes for over open water, so that it meets her. */
  fishAhead: 1.2,
};

/** The spawning (doc 11, `thing.eggs`; doc 12, `s5.spawn`; T123). Seconds, BL and world pixels. */
export const SPAWN = {
  /** No key held this long, in the gathering, once full grown. */
  still: 3,
  /** The eggs rise from her, the view on her. Long enough for the line to be read. */
  rise: 7,
  /** The view leaves her and follows one egg, for this long or until the fact of this moment has been said (T254, T323). */
  follow: 8,
  /** That fact begins no later than this into the following, or is left for the next life's Drift. */
  lastFact: 9,
  /** That one opens into a larva. */
  hatch: 6,
  /** The view fades into the Drift. */
  fade: 2.5,
  /** How much the view closes in on the one followed, by the end of the following. */
  zoom: 3,
  eggs: {
    /** Loose eggs drawn one by one. The painted clouds behind them make the thousands. */
    count: 260,
    /** Seconds over which they leave her body, in four pulses as her legs beat. */
    release: 4,
    /** BL a second each is thrown out at most, and how fast that eases away. */
    speed: 0.9,
    drag: 0.9,
    /** Across, in world pixels: the loose ones, from and to, and the one followed. */
    size: [2.5, 4.5] as const,
    chosen: 5.5,
    /** How much larger an egg looks once it has risen toward the light. */
    lift: 0.6,
    alpha: [0.45, 0.9] as const,
    /** BL a second: the water carries them all slowly toward the coast. */
    drift: 0.06,
    /**
     * BL a second the one followed drifts on by itself, and the part of it
     * left once the view has closed in: slower, so that it stays over the blue
     * however long the facts take (T254).
     */
    awaySpeed: 0.22,
    linger: 0.3,
    /** Painted clouds of points, and how wide they spread. BL. */
    clouds: 4,
    cloudSize: [3.5, 6] as const,
    cloudAlpha: 0.65,
    /** The larva, across in world pixels. */
    larva: 32,
  },
};

/** Strangers passing through, down the journey and out past its end (doc 11, `shrimp.traveller`; T114). */
export const PASSING = {
  /** Seconds before the first group, from arriving. */
  first: [15, 30] as const,
  /** Seconds from one group to the next, counted once the last has gone. */
  every: [40, 90] as const,
  /** How many in a group. */
  group: [2, 4] as const,
  /** Seconds to wait when no place out of view lets a group come in. */
  retry: 3,
  /** BL along the way that a group makes for, ahead of its own middle. */
  ahead: 8,
  /** BL beyond the view's edge, or beyond the journey's start, where a group comes in. */
  beyond: 4,
  /** BL the group trails behind its first, and to either side of the way. */
  spread: 1.5,
  /** BL from the player beyond which one out of view has gone on. */
  gone: 20,
};

/** The farm pond seen from the channel (doc 18, "Level 3"; D39). */
export const POND = {
  /** BL per second the shapes behind the mesh move along the wall, slowest and fastest. */
  crowdSpeed: [0.35, 0.6] as const,
  /** BL per second for the one that comes to the mesh. */
  come: 0.8,
  /** BL from the mesh within which the player brings one to it. */
  near: 3,
  /** BL from the gate's middle the shapes pass, to either side: most of it behind the concrete. */
  loop: 3,
  /** BL behind the mesh the shapes keep, nearest and farthest. */
  behind: [0.35, 1.5] as const,
  /** How strong the plume's colour is over what lies beneath, at the gate. */
  plumeAlpha: 0.85,
  /** The plume is drawn as soft stains along it: their gap, in plume widths. */
  stainStep: 0.4,
  /** Each stain's size in plume widths, at the gate and at the far end. */
  stainSize: [1.1, 1.7] as const,
  /** How strong the far end's stain is, against the gate's. */
  stainFade: 0.35,
  /**
   * The shoal passing the gate (T118). BL: it begins in the pond's water or
   * within `start` of the gate's mouth; a companion farther than `reach`
   * keeps to the journey; Brise makes for `out` in front of the mesh and
   * `aside` upstream of its middle; Nacre stops `short` beyond the plume's
   * edge. Seconds out of the pond's water, or after the greeting at the
   * mesh, before the tide pulls them on.
   */
  moment: { start: 3, reach: 15, out: 0.8, aside: 1.2, short: 1.5, pull: 6 },
  /** How much the shapes show through the water and the mesh. */
  crowdAlpha: 0.55,
};

/** Food that rides the current (doc 11, `food.seaweed`; T112). */
export const DRIFTING = {
  /** BL: a clump fades in and out over this much of each end of its run. */
  fade: 1.5,
  /** Radians per second: the most a clump turns as it rides. */
  spin: 0.25,
  /** BL: the mouth eats a clump when this close to its centre. */
  reach: 0.55,
  /** BL: how far below a clump its shadow lies on the bed. */
  shadow: 0.35,
};

export const FRAME = {
  /** The longest frame the game will play in full, in seconds. Anything longer is cut short. */
  longest: 0.25,
  /** Longer frames are played as steps of at most this many seconds. */
  step: 1 / 30,
};

/** How the browser tests keep time on a machine that draws slowly (T164). Milliseconds. */
export const TEST_CLOCK = {
  /** The longest piece of time played at once. */
  piece: 100,
  /** The most the game catches up after one slow picture. */
  most: 2000,
};

export const CAMERA = {
  /**
   * How much the view is enlarged. At 1.4 the juvenile is about 155 pixels long
   * on a 1080p screen, large enough to read its posture and antennae.
   */
  zoom: 1.4,
  /** Seconds for the view to catch up with the shrimp. */
  followTime: 0.28,
  /** How far ahead of the shrimp the view looks, in seconds of travel. */
  lookAheadTime: 0.35,
  /** The most the view leads the shrimp, in BL. */
  lookAheadMax: 1.4,
};

export const SHADOW = {
  /** Where the light comes from: shadows fall down and to the right. */
  directionX: 0.6,
  directionY: 0.8,
  /** Offset of the shadow on the bed, in pixels. */
  contactPx: 3,
  /** Extra offset per unit of height, in BL. */
  perHeight: 0.17,
};

export const WORLD = {
  /**
   * Turn the coast round: sea to the right, land to the left. Positions are
   * mirrored, pictures are not. See docs/19-changing-things-safely.md (T24).
   */
  mirror: false,
};

export const HIDE = {
  /** Hide starts when the edge of a cover is within this many BL. */
  reach: 1.5,
  /** The shrimp tucks in this far from the cover's centre, as a share of its radius. */
  tuck: 0.45,
  /** Closer than this to the tuck point, in BL, it is tucked in. */
  settled: 0.12,
  /** Within this many BL of the tuck point it slows to a stop. */
  slowing: 0.35,
};

/** Burrowing into sand, from chapter 2 (doc 10, "Activities"). Seconds. */
export const BURROW = {
  dig: 1.2,
  out: 0.5,
  /** In the story, seconds into the lagoon before the sand line and the burrow prompt. */
  hint: 8,
};

/** "Rest until dusk" (doc 02, "Hide and shelter"; doc 10, "Comfort"). */
export const REST = {
  /** Seconds tucked or dug in, calm, before it may be chosen. */
  calm: 5,
  /** Comfort above which it may be chosen, and the fear below which the shrimp counts as calm. */
  comfort: 0.6,
  fear: 0.2,
  /** While resting, the day runs this many times faster, until dusk (T101). */
  speed: 15,
};

export const COVER = {
  /** Opacity of a cover while the player is beneath it. */
  fadedAlpha: 0.4,
  /** Seconds to fade or come back. */
  fadeTime: 0.3,
};

/**
 * Deep shade under the roots (section 11 of the plan, "Not a postcard";
 * T147): a soft dark shape on the bed under each cover of `kinds`, `size`
 * times the cover's reach across, moved `offset` of its reach down and to the
 * right, away from the light. `alpha` in full daylight; it fades with the
 * light, at dusk, at night and under a cloud.
 */
export const SHADE = {
  kinds: ['tangle', 'hollow', 'overhang', 'sheet'] as const,
  size: 2.1,
  offset: { x: 0.12, y: 0.18 },
  alpha: 0.7,
};

export const WATER_LIGHT = {
  /**
   * The light patches in two layers of the same picture (section 11 of the
   * plan, "Water that moves"): each slides its own way, at its own size, and
   * the second sways a little, so the net they make together keeps changing
   * shape. `share` is each layer's part of the place's strength; `drift` is
   * in design pixels per second; `scale` is the picture's size; `sway` is
   * how far the second layer swings, in design pixels, and how many times a
   * second.
   */
  layers: [
    { drift: { x: 6, y: 3.5 }, scale: 1, share: 0.7 },
    { drift: { x: -4.5, y: 5.5 }, scale: 1.37, share: 0.55 },
  ],
  sway: { reach: 5, rate: 0.23 },
  /**
   * Moonlight (section 11 of the plan, "moonlight that shivers"; T139): at
   * night, where the place sees the sky, the moon's bands lie over the bed in
   * the same two layers, at `strength` times the place's `sky`. Wherever the
   * light is the moon's, in the channel too, it shivers: it jumps `reach`
   * design pixels to and fro, `rate` times a second, and its brightness
   * wavers by `flicker`, `flickerRate` times a second.
   */
  moon: {
    key: 'light.moon',
    strength: 0.35,
    shiver: { reach: 2.5, rate: 0.9, flicker: 0.3, flickerRate: 0.55 },
  },
};

/**
 * Seagrass that sways and parts (section 11 of the plan, "A world that
 * answers"; T140). `root` is a little past where the blades leave their
 * roots in the picture (0.34 in `lagoon.seagrass`), so the mat stays still.
 * `reach` is how far the tips swing, as a share of the picture's width, and
 * `rate` how many times a second; `lag` how far behind the tips swing, in
 * radians; `wavelength` the length in pixels of the wave that crosses the
 * meadow along the water. `part`: how far the blades push away from the
 * shrimp among them, how wide, and the seconds they take to give way and to
 * come back. `points` along each clump.
 */
export const SWAY = {
  root: 0.42,
  reach: 0.028,
  rate: 0.17,
  lag: 2.2,
  wavelength: 1900,
  part: { reach: 0.07, width: 0.2, give: 0.5, back: 1.8 },
  points: 12,
};

/**
 * Bubbles from the mud (section 11 of the plan, "A world that answers";
 * T144), where a place has `bubbles`. Seconds, and body lengths for sizes and
 * how far from the shrimp a seep opens.
 */
export const BUBBLES = {
  every: [5, 12] as const,
  count: [2, 5] as const,
  gap: 0.35,
  near: [2, 4.5] as const,
  rise: 1.4,
  size: [0.09, 0.16] as const,
  ring: { life: 0.9, size: 0.6 },
  drift: 0.3,
};

/**
 * Food found underfoot (doc 18, `footTaste`; T142): walking onto food, the
 * patch brightens by `bright` for `pulse` seconds, at most once a patch
 * every `every` seconds.
 */
export const UNDERFOOT = { pulse: 0.4, every: 10, bright: 0.2 };

/**
 * Silt stirred from the bed (section 11 of the plan, "A world that answers";
 * T141), where the place's `silt` says how much. Sizes and places in body
 * lengths, `life` in seconds. A step's puff rises under the walking legs,
 * `along` ahead of the body's middle and `side` to one side, sides in turn,
 * every `stride` walked. Digging in raises `dig.count` puffs along the body,
 * coming out `out`, and a flip off the bed one from the tail. `drift` is the
 * share of the water's speed the silt takes.
 */
export const SILT = {
  stride: 0.45,
  along: 0.1,
  side: 0.16,
  step: { from: 0.25, to: 0.7, life: 1.8, alpha: 0.75 },
  dig: { count: 5, spread: 0.45, from: 0.45, to: 1.5, life: 3.5, alpha: 0.9 },
  out: 2,
  kick: { along: -0.5, from: 0.35, to: 1, life: 2.2, alpha: 0.85 },
  wash: { every: 0.7, from: 0.7, to: 2, life: 2.4, alpha: 0.9 },
  drift: 0.6,
  most: 24,
};

/**
 * Cloud shadows (section 11 of the plan, "Water that moves"): the first
 * `first` seconds into a place, then one every `every` seconds, by day.
 * `speed` in pixels per second along `heading`; `length` and `width` as
 * shares of the view's width; `alpha` at full strength; `dims` is the share
 * of the light patches a cloud takes away where it lies thickest.
 */
export const CLOUDS = {
  first: 20,
  every: [35, 80] as const,
  speed: 110,
  heading: 0.35,
  length: [1.3, 2] as const,
  width: [0.8, 1.2] as const,
  alpha: 0.55,
  dims: 0.75,
};

/**
 * The murk thickens and clears (section 11 of the plan, "Not a postcard";
 * T146): two slow swells, of `slow` and `quick` seconds, the quick one making
 * `quickShare` of the change. Where it is clearest, the murk's picture is
 * drawn `clear.scale` times larger, so the eye reaches further, and at
 * `clear.alpha`; where it is thickest, at its own size and fully, with a flat
 * veil of the place's water over the view at `veil`.
 */
export const MURK = {
  slow: 170,
  quick: 90,
  quickShare: 0.35,
  clear: { scale: 1.3, alpha: 0.8 },
  veil: 0.14,
};

/**
 * Short showers by day where a place has `rain` (section 11 of the plan;
 * T149, T150): the first may come `first` seconds into the place, then one
 * every `every` seconds after the last ends, each lasting `lasts`, coming on
 * and dying away over `ramp`. At full rain the light patches lose `dims` of
 * their strength, and `rings.rate` drops a second make rings on the surface, times
 * the share of the sky the place sees. Each ring is `rings.size` BL across
 * at its widest, lasts `rings.life` seconds, at `rings.alpha`, and no more
 * than `rings.most` are drawn at once.
 * The water browns over `stain.rise` seconds of full rain and clears over
 * `stain.fade` after, with a veil of the place's stain colour at up to
 * `stain.alpha`.
 */
export const RAIN = {
  first: 120,
  every: [240, 480] as const,
  lasts: [25, 50] as const,
  ramp: 6,
  dims: 0.5,
  rings: { rate: 16, size: [0.35, 0.8] as const, life: 0.9, alpha: 0.75, most: 30 },
  stain: { rise: 30, fade: 200, alpha: 0.18 },
};

/**
 * Specks of silt hanging in the water (section 11 of the plan, "Water that
 * moves"), in every place but the open sea, which has its snow. `wander` is
 * in pixels per second, `size` in pixels, `life` in seconds.
 */
export const SPECKS = {
  count: 26,
  wander: 2.5,
  life: [4, 9] as const,
  size: [5, 10] as const,
  alpha: 0.9,
  tint: 0xf8f3e2,
};

/**
 * Day and night, from chapter 2 (doc 02, "Day and night"). One cycle is
 * 4 minutes. The strengths are doc 14's, "From data to picture" (T99).
 */
export const DAY: DayTuning & {
  plankton: {
    perBl2: number;
    elsewhere: number;
    alpha: number;
    width: { min: number; max: number };
    wake: number;
    lit: number;
    grow: number;
    pool: number;
  };
  effects: {
    dayOpenFall: number;
    dayOpenComfort: number;
    duskComfort: number;
    nightThreats: number;
    dawnThreats: number;
    duskFilm: number;
  };
} = {
  length: { day: 100, dusk: 40, night: 60, dawn: 40 },
  ease: 8,
  dusk: 0.55,
  night: 0.86,
  duskCaustics: 0.4,
  plankton: {
    /** Points for each square BL in the bright shallows; elsewhere this share of them. */
    perBl2: 2,
    elsewhere: 0.35,
    /** How bright a point is when nothing has passed, 0 to 1. */
    alpha: 0.22,
    /** BL across. */
    width: { min: 0.1, max: 0.22 },
    /** BL from the wake within which a point lights up, and seconds it stays lit. */
    wake: 1.5,
    lit: 1.5,
    /** How much wider a lit point grows. */
    grow: 1.6,
    /** The most points drawn at once. */
    pool: 700,
  },
  /** What the time of day does to the feelings and the threats (doc 10, "Day and night"). */
  effects: {
    /** By day, in the open, fear falls at this share of its speed. */
    dayOpenFall: 0.5,
    /** Added to comfort's target by day in the open, and at dusk anywhere. */
    dayOpenComfort: -0.1,
    duskComfort: 0.05,
    /** Ambient threats are this much as likely at night, and at dawn. */
    nightThreats: 0.5,
    dawnThreats: 2,
    /** At dusk the golden film is worth this much more (T99). */
    duskFilm: 1.5,
  },
};

/** Hunger. See docs/10-feelings-and-states.md, "Hunger". */
export const HUNGER = {
  /** Per second while walking: empty to full in 4 minutes. */
  walkRate: 1 / 240,
  restFactor: 0.5,
  /** While hidden, burrowed or resting. */
  stillFactor: 0.3,
  swimFactor: 1.2,
  larvaRate: 1 / 120,
  tailFlip: 0.006,
  peckish: 0.5,
  veryHungry: 0.9,
  /** Hunger when a chapter starts. The first hunger comes about 20 s after walking off. */
  start: { drift: 0.65, mangrove: 0.62, other: 0.5, pond: 0.2 },
};

/** Fear. See docs/10-feelings-and-states.md, "Fear". */
export const FEAR = {
  gains: {
    shadow: 0.3,
    predatorSeen: 0.5,
    missNearby: 0.1,
    alarm: 0.2,
    startle: 0.2,
    engine: 0.2,
    netGrid: 0.15,
    /** An anemone's tentacles, brushed (doc 18, "One item apart: the sting"). */
    sting: 0.35,
    /** A drifting leaf's shadow, the first time: enough to flinch (doc 18, `habit`; T133). */
    leafShadow: 0.15,
  },
  cap: 0.6,
  cornered: 0.9,
  corneredHold: 3,
  softFactor: 2,
  waryFactor: 1.5,
  falls: { open: 0.05, companion: 0.1, restingClose: 0.15, hidden: 0.2, hiddenNearThreat: 0.1 },
  chase: 0.8,
  near: 0.5,
  startleGain: 0.15,
  startleTime: 0.35,
  freezeFear: 0.3,
  freezeAfter: 1,
  /** While the stung antenna is rubbed and then held low, fear stays at least this (doc 18). */
  sore: 0.2,
  /** Asleep, a fright worth less fear than this does not reach the shrimp (doc 18, `sleep`; T136). */
  asleep: 0.15,
};

/**
 * Thin water (doc 18, `thinWater`; T126). Other shrimp in it make for a point
 * this many BL beyond its nearest open edge: more than `NPC.travel.arrive`,
 * so that even one at the edge sets off.
 */
export const THIN_WATER = { wayOut: 5 };

/**
 * The sting (doc 18, "One item apart: the sting"; D46, T127). A shrimp that
 * brushes an anemone's tentacles flips away, rubs the touched antenna, then
 * holds it low; for the rest of the visit it is slow to go back.
 */
export const STING = {
  /** Seconds of the flinch: one tail flip, by itself. */
  touch: 0.25,
  /** Seconds of rubbing, counted only while the shrimp is not walking. */
  rub: 8,
  /** Share of its speed the shrimp keeps while it still has rubbing to do. */
  rubSpeed: 0.7,
  /** Seconds the touched antenna is held low after the rubbing. */
  sore: 20,
  /** BL. Within this of an anemone that stung it, steering toward it is slowed. */
  near: 2,
  /** Share of speed taken off when steered straight at it. */
  slow: 1 / 3,
};

/** The anemone itself (doc 11, `creature.anemone`; T127). */
export const ANEMONE = {
  /** BL from its middle that the open tentacles reach. */
  reach: 0.45,
  /** BL ahead of a shrimp's middle at which its head and antennae brush. */
  head: 0.4,
  /** Seconds it stays shut after a touch. */
  shut: 12,
  /** Seconds to close, and to open again. */
  close: 0.3,
  open: 3,
};

/** Comfort follows a target made from the other feelings. */
export const COMFORT = {
  base: 0.35,
  fed: 0.25,
  sheltered: 0.15,
  company: 0.15,
  settled: 0.1,
  fear: 0.6,
  /** Seconds to rise and to fall. Fright empties it fast, ease returns slowly. */
  rise: 8,
  fall: 2,
  discovery: 0.1,
  /** Thin water lowers the target, and leaving it gives comfort back at once (doc 18, `thinWater`). */
  breathless: 0.2,
  breatheEasy: 0.15,
  /** Slept 20 s or more by day: the target is this much higher from dusk until dawn (T136). */
  rested: 0.05,
  /** Woken by a hunter by day and not slept 20 s: this much lower from dusk until dawn (T136). */
  shortOfSleep: 0.05,
  /** More than 8 shrimp within 2 BL, in the farm pond: the target is this much lower (T155). */
  crowded: 0.2,
};

/** Curiosity, and how things are found. */
export const CURIOSITY = {
  rise: 1,
  fall: 3,
  /** At this much fear or more, nothing pulls. */
  fearBlocks: 0.5,
  /** BL. The Sense range, which is also how far curiosity reaches. */
  range: { juvenile: 8, subAdult: 11, adult: 14 },
  weights: { creature: 1, thing: 1, food: 0.8 },
  /** The target of the challenge pinned in the journal. */
  pinned: 0.6,
  /** BL and seconds to find each kind of thing. */
  find: {
    creature: { distance: 2.5, seconds: 2 },
    thing: { distance: 1.5, seconds: 1 },
  },
};

/** Company. Weights by bond stage of every shrimp within `radius` BL. */
export const COMPANY = {
  radius: 4,
  weights: { stranger: 0.3, familiar: 0.45, companion: 0.7, close: 1 },
  rise: 2,
  fall: 20,
};

/** Wariness after a fright. Seconds. */
export const WARY = {
  afterFright: 20,
  afterCornered: 40,
  afterStartle: 10,
  /** Seconds hidden that end it early. */
  restEnds: 10,
};

/** Which mood leads, and how fast it changes. See doc 10, "Mood". */
export const MOOD = {
  afraid: { enter: 0.5, leave: 0.4 },
  hungry: { enter: 0.7, leave: 0.55 },
  curious: { enter: 0.6, leave: 0.45 },
  social: { enter: 0.6, leave: 0.45 },
  contentAfter: 5,
  newHolds: 0.4,
  oldHolds: 1.5,
  /** Seconds the body takes to change: into afraid, and otherwise. */
  bodyAfraid: 0.3,
  body: 0.6,
  /** The screen never changes faster than this. */
  screen: 0.5,
};

/**
 * The heart, seen through the shell (doc 18, `pulse`; T128). Beats per
 * second by mood; social is calm's. At a fright the next beat comes late,
 * then the rate races and eases back (SCHAPKER2002).
 */
export const PULSE = {
  rates: {
    asleep: 0.6,
    content: 1.0,
    calm: 1.2,
    social: 1.2,
    hungry: 1.3,
    curious: 1.5,
    wary: 1.8,
    afraid: 2.4,
  },
  late: 0.6,
  race: 1.6,
  easeBack: 6,
  follow: 1.5,
  swell: 0.25,
  /** BL. Another shrimp's heart shows within `seen`, fading out over `fade` beyond it. */
  seen: 2,
  fade: 0.5,
};

/** The gut line (doc 18, `gutLine`; T55, T128): full at `full` hunger or less, empty from `empty`. */
export const GUT = { full: 0.25, empty: 0.85 };

/** The feelings tuning in one object, as `FeelingsModel` takes it. */
export const FEELINGS = {
  hunger: HUNGER,
  fear: FEAR,
  comfort: COMFORT,
  curiosity: CURIOSITY,
  company: COMPANY,
  wary: WARY,
  day: {
    openFall: DAY.effects.dayOpenFall,
    openComfort: DAY.effects.dayOpenComfort,
    duskComfort: DAY.effects.duskComfort,
  },
};

/** How the screen shows the player's mood. See doc 10, "Screen". */
export const MOOD_SCREEN = {
  /** Share of colour taken away. */
  desaturate: { hungry: 0.1, afraid: 0.25 },
  /** A wash of colour, and how strong. */
  warm: { color: 0xf2d58a, amount: 0.08 },
  cool: { color: 0x9fb6c9, amount: 0.1 },
  /** Extra zoom when afraid. Off with reduced motion. */
  afraidZoom: 0.08,
  /** Share of the way the view leans toward what the shrimp is curious about. */
  curiousLean: 0.05,
  /** Strength of the dark edges: afraid, and the share left while wary. */
  afraidEdges: 1,
  waryEdges: 1 / 3,
  /** Content lightens the usual edges by this share. */
  contentLighter: 0.35,
  /** Seconds a mood's name stays on screen, with "Name feelings on screen". */
  nameSeconds: 2.5,
  /** Social: how much brighter the other shrimp are drawn (T74). */
  socialLift: 0.07,
};

/** Grazing. See doc 10, "Activities". BL are from the shrimp's centre. */
export const GRAZE = {
  /** BL. Interact starts a graze when the mouth is this close to a patch's edge. */
  reach: 0.6,
  /** BL. Where the mouth is, ahead of the centre. */
  head: 0.4,
  /** Below this hunger the shrimp is full and stops grazing. */
  full: 0.15,
  /** Seconds a full shrimp may still try a food it has not tasted. */
  taste: 1,
  /** At this fear or more, grazing and sensing end at once. */
  fearEnds: 0.5,
  /** Share of a food picture's width that holds food. */
  patchShare: 0.4,
  /** Seconds of the first-taste wiggle (doc 14). */
  wiggle: 0.8,
};

/** Sense and its ribbons. See doc 02, "Sense", and doc 11, "Scent ribbons". */
export const SENSE = {
  /** At most this many white ribbons, nearest first. */
  maxUnknown: 3,
  /** At most this many violet ribbons, nearest first (T205). */
  maxDanger: 3,
  /** Share of a ribbon's strength lost at the edge of the range. */
  fade: 0.65,
  /** The same for a violet ribbon: a place remembered thins less than a scent (T205). */
  dangerFade: 0.25,
  /** The way of the story's aim, when it is far: its ribbon ends this far along the range (T302). */
  aimReach: 0.6,
  /** Seconds for the ribbons to come and to go. */
  fadeTime: 0.4,
  /** A hungry shrimp sees food ribbons this close without Sense, BL, and how faint. */
  hungryReach: 5,
  hungryStrength: 0.3,
  /** Seconds a shown food ribbon counts as followed when its patch is grazed. */
  followWindow: 30,
  /** How much the view dims while sensing. */
  dim: 0.15,
  /** BL. How thick a ribbon is drawn, and how far it sways. */
  width: 0.3,
  sway: 0.25,
  /** BL. A ribbon this short fades, and this short is gone: the shrimp is already there (T67). */
  short: { fades: 1.6, gone: 0.8 },
};

/** Greeting and calling. See doc 10, "Activities". */
export const GREET = {
  /** BL. Greet starts when another shrimp is this close. */
  reach: 2,
  /** Seconds the antennae reach and tap twice. */
  seconds: 0.9,
  /** Seconds Greet is held, with nobody within reach, before calling starts. */
  callHold: 0.6,
  /** BL. Companions this close start to come when called. */
  callReach: 14,
  /** Seconds a greeting with a bonded companion takes off wariness. */
  easesWary: 10,
};

/** The bond with each other shrimp. See doc 02, "Bonds". */
export const BOND = {
  greet: 0.05,
  greetEvery: 30,
  grazeNear: 0.03,
  grazeSeconds: 10,
  /** BL. */
  grazeReach: 3,
  shareCover: 0.08,
  shareEvery: 60,
  flee: 0.1,
  molt: 0.15,
  stages: { familiar: 0.25, companion: 0.5, close: 0.8 },
};

/** Other shrimp: how they choose, and how they treat the player. See doc 10, "Other shrimp". */
export const NPC = {
  decideEvery: 0.5,
  keep: 0.15,
  flee: { base: 0.3, perBoldness: 0.4, darts: 3, swim: 2 },
  hide: { fear: 0.3, reach: 1.5, calm: 0.15, holdFactor: 1.5, holdScale: 3 },
  freeze: { score: 0.9, afterAlarm: 1 },
  graze: { stop: 0.2, range: 8 },
  greet: { base: 3, perSociability: 5, every: 30, touch: 1.2, giveUp: 8 },
  follow: { called: 0.9, near: 1.5, far: 3, seconds: 20, shoalFactor: 0.5, shoalSpan: 6 },
  /** Travel with the tide (T113): above grazing, below freezing. BL from the shoal's goal. */
  travel: { score: 0.85, arrive: 4 },
  groom: { factor: 0.5, min: 3, max: 6 },
  rest: { factor: 0.6, lagoonDay: 0.4, min: 3, span: 9, beside: 0.8 },
  wander: { base: 0.3, perActivity: 0.3, reach: 6, home: 8, giveUp: 10, waryCover: 3 },
  /** A Stranger keeps this far from the player, in BL, and backs off this far when rushed. */
  stranger: { keep: 1.2, backOff: 3.5, rushed: 2 },
  /** BL. A tail flip this close startles a Stranger. */
  startleReach: 1.5,
  /** BL between two shrimp's middles, below which they are pushed apart. */
  apart: 0.7,
  /** Hunger when an area opens: a random value between these. */
  hunger: { min: 0.2, max: 0.55 },
  /** A walk is a run of steps, then a pause. Seconds; the pause grows as activity falls. */
  walk: { on: 0.7, off: 0.2, offIdle: 0.6, strength: 0.75 },
  /** Afraid: short bursts, then stillness. */
  afraidWalk: { on: 0.35, off: 0.8 },
  /** Seconds of no progress before a walk is given up. */
  stuck: 1.5,
  /** BL beyond the view's edge where another shrimp is still drawn and stepped in full. */
  awake: 4,
  /** Seconds between steps for a shrimp far outside the view. */
  farStep: 0.25,
  /**
   * A companion's molt (T104): at night, this many seconds in, a named shrimp
   * with this bond or more, within `near` BL of the player, begins to molt.
   * She molts in cover within `cover` BL, or else where she is. Within `stay`
   * BL of her the whole time, the player stays with her.
   */
  molt: { after: 10, near: 8, stay: 3, known: 0.25, cover: 8 },
  /** BL. A calm walk keeps this far from where danger was (doc 10, "Danger memory"; T206). */
  danger: { keep: 3 },
};

/**
 * What a companion does for the player once the bond is deep (T105). At
 * Close she leads the player to her favourite food once a chapter, when
 * both are hungry, and rests touching when the player keeps still. Any
 * companion with the player sidesteps a fish's charge a beat early.
 * BL, seconds and shares.
 */
export const CLOSE = {
  lead: {
    playerHunger: 0.45,
    ownHunger: 0.3,
    near: 6,
    reach: 30,
    amount: 0.5,
    wait: 4,
    giveUp: 60,
  },
  rest: { after: 3, near: 8, touch: 0.8 },
  sidestep: { with: 3, ahead: 3.5, line: 1.5 },
};

/** How other shrimp find their way. */
export const STEER = {
  look: 1.2,
  tryStep: Math.PI / 9,
  arrive: 0.35,
};

/** Fright passing through a group. See doc 10, "Alarm". */
export const ALARM = {
  reach: 5,
  delayMin: 0.15,
  delayMax: 0.4,
  every: 5,
};

/** Two shrimp seen answering the same alarm differently (doc 18, `notAllSame`; T166). BL, and seconds. */
export const ANSWERS = {
  seen: 5,
  within: 1.5,
  same: 5,
};

/** The shoal's pulls, from chapter 2. See doc 10, "The shoal". */
export const SHOAL = {
  middle: 4,
  apart: 0.8,
  toMiddle: 0.6,
  away: 0.8,
  along: 0.2,
};

/** The animals that move in the areas. See doc 11, "Mangrove creatures". */
export const CREATURES = {
  crab: {
    wave: 2,
    bout: { min: 4, max: 5 },
    rest: { min: 4, max: 8 },
    side: 0.35,
    sideSpeed: 0.25,
    out: 8,
    outSpread: 4,
  },
  snail: {
    speed: 0.05,
    turn: 0.25,
    home: 1.5,
    rushed: 2,
    calm: 4,
    trailStep: 0.06,
    trailPoints: 40,
  },
  /** Doc 11, "Hermit crab". */
  hermit: {
    speed: 0.5,
    run: { min: 0.3, max: 0.7 },
    pause: { min: 1, max: 3 },
    turn: 1.2,
    home: 2,
    rushed: 1.5,
    calm: 4,
    outTime: 1,
    gentle: 1,
  },
  /** Doc 11, "Barnacles" (T296). BL and seconds. */
  barnacles: {
    near: 1.6,
    rushed: 3,
    calm: 2,
    spread: 2,
    shut: 0.2,
    open: 0.8,
    beat: { min: 1.6, max: 2.6 },
  },
  /** The mud balls round a crab's burrow (T295): how wide they lie, and how far off they are seen, BL. */
  pellets: { width: 1.15, seen: 2.6 },
  fish: {
    spread: 1.9,
    wide: 1.3,
    deep: 0.8,
    sway: 0.12,
    burst: 5,
    pull: 1.5,
    drag: 2.4,
    reach: 5,
    /**
     * Turning together (section 11 of the plan; T143): every `every` seconds
     * the school wheels by up to `angle` radians and back over `time`
     * seconds, the turn passing across it in `lag` seconds.
     */
    wheel: { every: [7, 15] as const, angle: 0.6, time: 3.2, lag: 0.6 },
  },
  /** Doc 11, "Green turtle" (T106). BL, seconds and radians. */
  turtle: {
    speed: 0.6,
    turn: 0.3,
    reach: 4,
    crop: 6,
    dip: 1,
    stroke: 3.2,
    slowStroke: 3,
    ease: 2.5,
    shell: { half: 3, side: 2.4 },
    shadow: { long: 8.4, wide: 6.4, dx: 0.3, dy: 0.4, felt: 0.8 },
    /** BL from its shell that counts as following it, for "Follow the turtle". */
    follow: 4,
    /** The fear the first time its shadow crosses the shrimp (doc 10, "Startles with no danger"). */
    startle: 0.25,
  },
  /** Doc 11, "Pistol shrimp and goby" (T107). BL and seconds. */
  burrowPair: {
    alarm: 4,
    near: 1.2,
    calm: 6,
    goIn: 0.15,
    comeOut: 1.5,
    round: { dig: { min: 3, max: 6 }, push: 1.6, dump: 0.7, back: 1.2 },
    pile: 14,
  },
  /** Doc 11, `thing.sandVolcano` (T108). Seconds, and BL for the puff's size. */
  sandVolcano: {
    every: { min: 5, max: 14 },
    puff: 2.5,
    size: { from: 0.5, to: 1.3 },
    grains: 7,
  },
  /** Shed shells in the weed bank (T108): how far they rock, in radians, and drift, in BL. */
  shedShell: { rock: 0.07, rockEvery: 5, drift: 0.25, driftEvery: 23 },
  /** How bright the pale rim on a curiosity target is, and its width in pixels (doc 11, `fx.rim`). */
  rim: { color: 0xf4f1e4, strength: 0.35, width: 6 },
};

/** The threat director (doc 10, "Threats"). Seconds unless said. */
export const THREAT = {
  gap: 60,
  /** One that a trigger or the story calls need not wait as long: a way out may wait for it (T319). */
  calledGap: 18,
  roll: 10,
  meanWait: 150,
  /** BL. */
  coverWithin: 5,
  cue: { min: 2, max: 3 },
  presence: { min: 5, max: 10 },
  chase: 12,
  cornered: 3.3,
  release: { min: 3, max: 4 },
  notice: { hidden: -1, still: -0.3, walk: 0.35, swim: 0.6, flip: 0.5, far: 0.5, first: 0.5 },
};

/**
 * Where a predator stood or struck is remembered (doc 10, "Danger memory";
 * T205): seconds from the last time, and the BL within which it is the same place.
 */
export const DANGER_MEMORY = { seconds: 60, same: 2 };

/** The wading bird (doc 10, "The wading bird"). Distances in BL, times in seconds. */
export const BIRD = {
  shadowSpeed: 3,
  pass: 1,
  crossBeforeEnd: 1,
  step: 2,
  stepSeconds: 1.2,
  stance: 2.6,
  stand: { min: 4, max: 6, clear: 2 },
  reach: 5,
  ring: { radius: 1, warn: 1, firstWarn: 1.3 },
  lead: 0.25,
  hit: 0.7,
  strikes: 3,
  strikeGap: 2,
  giveUp: { hidden: 2, far: 8, seconds: 12 },
  liftGap: 0.6,
  range: 6,
  sight: 8,
  shadowReach: 3,
  missReach: 3,
  headTurn: 1.6,
  /** The way the first bird's shadow comes from: the north-east, before the coast is turned. */
  firstFrom: -Math.PI / 4,
};

/** The hunting fish (doc 10, "The hunting fish"). Distances in BL, times in seconds. */
export const FISH = {
  length: 4.5,
  patrol: { speed: 2, radius: 5, behind: 3.2 },
  /** It comes in from the edge of the view, a little faster than it patrols. */
  arrive: { from: 6, speed: 3 },
  turn: 0.9,
  /** The middle of its circle keeps this near the shrimp, so that its visit is seen (T315). */
  near: 3,
  /** Sharper eyes than the bird's: a shrimp that moves in view is soon seen (T315). */
  notice: { hidden: -1, still: -0.3, walk: 0.9, swim: 1.6, flip: 0.8, far: 0.8, first: 1 },
  /** A little faster than a shrimp swims, 2.5, and slower than its tail flips (T316). */
  follow: { speed: 3.2, turn: 2.4, before: 2.4, slowing: 1.2 },
  see: { moving: 7, still: 5, again: 5 },
  flipLag: 0.5,
  search: { at: 0.8, radius: 1.8, speed: 2.2 },
  strike: { from: 5.2, aim: 0.3 },
  room: 3.6,
  roomMargin: 0.8,
  pause: 0.6,
  firstPause: 1,
  firstWide: 1.2,
  charge: { speed: 9, reach: 10 },
  hit: 0.7,
  recover: 1.6,
  recoverSpeed: 2.5,
  charges: 4,
  giveUp: { unseen: 3, seconds: 24 },
  range: 8,
  sight: 8,
  shadowReach: 3,
  missReach: 3,
  /** A whole flip goes 3.6 BL, and may be made at any moment of the warning (T317). */
  sidestep: { near: 4, after: 0.9 },
  leave: { speed: 4, bend: 0.35 },
  /** Tail beats a second on patrol, and in the pause before a charge. */
  tail: { slow: 1.1, fast: 4.5 },
  /** Radians the tail swings either way at most (doc 14). */
  swing: 0.18,
  /** From this speed on, it stirs the silt beneath it (T318). */
  wash: 4,
};

/** The view while the hunting fish is about (T318). Zooms as shares of the usual one, times in seconds, distances in BL. */
export const CHASE_VIEW = {
  visit: 0.9,
  chase: 0.76,
  out: 0.8,
  back: 2,
  lean: 0.25,
  leanMost: 1.4,
};

/** The net (doc 10, "The net"; T120). Distances in BL, times in seconds. */
export const NET = {
  cue: 4,
  hull: { long: 30, wide: 8, cross: 6 },
  grid: { across: 14, deep: 6, speed: 2.2, follow: 3 },
  /** The hull's bow and the grid's front come in this far from the player: just out of view. */
  enter: 6,
  caught: 2.5,
  room: 3,
  past: 6,
  sight: 6,
  shadowReach: 3,
  engineGrow: 0.05,
  /** How much the screen darkens under the grid, as Sense dims it. */
  dim: 0.22,
  /**
   * The wall of dust (doc 10, "The net"; T330), as `DustTuning` says: thick
   * soon after the front has passed, hanging 20 s, then thinning. A shrimp is lost
   * from sight about 1.5 BL into it.
   */
  dust: {
    lead: 0.5,
    rise: 1.5,
    hang: 20,
    thin: 7,
    spill: 1.4,
    spread: 5,
    soft: 1.6,
    hides: [0.08, 0.55] as [number, number],
    billow: { gap: 1.3, size: [1.8, 3.4] as [number, number], late: 0.45 },
    /** How dense a billow is. */
    alpha: 0.95,
    /** The shrimp sees what is near: BL within which the dust is at its thinnest, and beyond which it is whole. */
    clear: { from: 0.7, to: 2.4, left: 0.28 },
    /**
     * The front of it, boiling up off the bed, in rows one behind the other: BL
     * between two in a row, BL from new to old, BL it is left behind by, seconds.
     */
    boil: {
      rows: 2,
      gap: 0.6,
      size: [0.7, 2.5] as [number, number],
      behind: 1.7,
      lasts: [0.9, 1.6] as [number, number],
      alpha: 1,
      /** At each side edge it is this many times larger. */
      corner: 1.6,
    },
    /** The wall's own shade on the bed before it: BL deep, and how dark. */
    shade: { deep: 3.4, alpha: 0.6 },
  },
  /** How the bed shakes (T331), and the grains that jump on it: how many in view, pixels, and how high, in BL. */
  shake: {
    cue: 0.45,
    hull: 0.6,
    hullReach: 8,
    gridReach: 9,
    ease: 0.5,
    view: { px: 6, often: 7.5 },
    grains: { count: 70, size: [4, 9] as [number, number], hop: 0.13, lasts: 0.32 },
  },
  /** The shrimp that run ahead of it (T332), as `RunnerTuning` says. */
  runners: {
    count: 12,
    from: [0.4, 2] as [number, number],
    beyond: 6.2,
    wide: 2.9,
    apart: 0.8,
    fresh: 2.8,
    tired: 0.75,
    stamina: [0.7, 2.3] as [number, number],
    flip: { near: 1.1, far: 1.2, lasts: 0.24, most: 2, rest: 0.45 },
    aside: 0.35,
    slant: 0.75,
  },
  /** The plants it tears off (T333), as `GrassTuning` says. A torn blade is this many BL long. */
  grass: {
    leans: 2.4,
    turn: 0.5,
    blades: [3, 6] as [number, number],
    speed: [0.5, 1.3] as [number, number],
    settle: [6, 13] as [number, number],
    blade: 0.62,
  },
  /** The net's shadow pulls in surges: BL to and fro, and seconds from one to the next. Not with reduced motion. */
  surge: { far: 0.16, every: 1.3 },
  /**
   * What it leaves on the bed (T250): swept sand at this strength between two
   * furrows this many BL wide, thinning out over so many BL under the grid. A
   * shrimp this many BL beyond a furrow comes upon it.
   */
  trail: { swept: 0.8, furrow: 0.8, end: 2.5, near: 2.5 },
  /** Specks in the water, trembling with the throb. Pixels at its loudest. */
  specks: { count: 34, tremble: 3.5, alpha: 0.3 },
};

/** Who goes missing from the shoal when a threat leaves (doc 10, "Losses", D42). */
export const LOSSES = {
  chance: { bird: 1 / 3, fish: 1 / 2, net: 1 },
  /** BL. */
  away: 10,
  floor: 2,
  netTwoFrom: 4,
};

/** Being cornered (doc 10, "Cornered"). Seconds from the instant before contact. */
export const CORNERED = {
  blurred: 0.25,
  flips: 0.25,
  dark: 0.6,
  back: 1.8,
  control: 3.3,
  /** BL. */
  away: 6,
};

/** The narration line (doc 12, "What shows over play"). Seconds. */
export const NARRATION = {
  gap: 20,
  fadeIn: 0.6,
  hold: 4,
  perLetter: 0.06,
  fadeOut: 0.8,
  /** A card's fact waits this long, so that the line of what brought it goes first (T310). */
  settle: 2,
};

/** A place's name when it is first entered (doc 13, "Places"). Seconds. */
export const PLACE_NAME = {
  fade: 0.6,
  hold: 3,
};

/** "What shrimp do" (doc 18; T130): how often the notes look, and how close is beside and seen. Seconds, and BL. */
/**
 * Getting used to it (doc 18, `habit`; T133). The fear from a harmless kind
 * is multiplied by `halve` for each time it has been met; the count falls by
 * one every `forget` seconds. Under `unminded`, the shrimp does not react.
 */
export const HABIT = { halve: 0.5, forget: 180, unminded: 0.02 };

/**
 * The buttons taught as they are first needed (doc 03, "Lessons"; T306).
 * Seconds, but `grains`: how many are eaten before that lesson is done.
 */
export const LESSON = {
  rest: 1.5,
  tick: 1.2,
  linger: 1,
  optional: {
    steer: { stay: 12, times: 1 },
    grains: { stay: 16, times: 1 },
    dart: { stay: 10, times: 2 },
    journal: { stay: 10, times: 2 },
    pause: { stay: 8, times: 2 },
  },
  /** How long each has to be done before it counts as learned. */
  steering: 1,
  moving: 1.5,
  eating: 0.8,
  sensing: 0.8,
  grains: 3,
};

/** The controls for a finger, in CSS pixels (doc 03; T162). The buttons are in `src/data/touch.ts`. */
export const TOUCH = {
  /** The stick: its width, how far its knob goes, the still middle, and where it waits for a thumb. */
  stick: { size: 124, radius: 48, dead: 9, restX: 92, restBottom: 88 },
  /** In the carnet: one entry for each `entry` slid, one page for a slide of `page`. */
  swipe: { entry: 26, page: 56 },
  /** Between a corner button and a line that moves in beside it, in the picture's pixels (T168). */
  beside: 16,
};

/**
 * A gamepad (doc 03, "With a gamepad"; T275): how far a stick or a trigger
 * goes before it counts, as shares of its whole way, and seconds in menus.
 * What each button does is in `src/data/gamepad.ts`.
 */
export const PAD = {
  dead: 0.25,
  take: 0.5,
  menu: { push: 0.6, keep: 0.35 },
  trigger: { pull: 0.35, let: 0.2 },
  repeat: { after: 0.45, every: 0.14 },
};

/**
 * Behind the words of the title (T161): the bed's own scale and how deep the
 * water over it looks, the light sliding in two layers, and one shrimp,
 * `length` pixels long, walking at `walk` BL a second between its stops, all
 * on the left, clear of the words.
 */
export const TITLE = {
  scale: 1.5,
  deep: 0.72,
  light: [
    { scale: 1.7, alpha: 0.1, vx: 9, vy: 5 },
    { scale: 2.3, alpha: 0.08, vx: -7, vy: 6 },
  ],
  length: 330,
  walk: 0.28,
  heading: -0.35,
  gut: 0.8,
  /** Seconds the antennae turn to an entry once it is chosen, and how closely. */
  attends: 4,
  aim: 0.75,
  /** Radians to either side of its head within which it turns them there. */
  ahead: 1.5,
  stroll: {
    stops: [
      { x: 430, y: 720 },
      { x: 330, y: 560 },
      { x: 500, y: 860 },
      { x: 300, y: 830 },
    ],
    rest: [9, 16] as [number, number],
    groomAfter: 3.5,
    groom: 5,
    reach: 14,
  },
};

/**
 * Grooming (doc 02; doc 10, "Comfort"; T160): with comfort over `comfort`,
 * idle for `after` seconds, a bout of `bout` seconds, 2.5 for each antenna,
 * and at least `again` seconds until the next.
 */
export const GROOMING = { comfort: 0.5, after: 4, bout: 5, again: 10 };

/** Weighing it up (doc 18, `weigh`; T134): seconds hidden while very hungry that count. */
export const WEIGH = { hidden: 20 };

/**
 * An engine far off (doc 18, `farEngine`; T135): once a life, `after` seconds
 * into the day in a place that has it, a throb for `lasts` seconds. It adds
 * `unease` fear, too little to flinch.
 */
export const FAR_ENGINE = { after: 30, lasts: 12, unease: 0.1 };

/**
 * Sleep (doc 18, `sleep`; T136): `after` seconds tucked in or dug in by day,
 * nothing stirring and fear under `fear`, and the shrimp sleeps. Asleep for
 * `rested` seconds in a day, it is rested that night; woken by a hunter
 * and not, it is short of sleep that night. Asleep, the screen
 * loses `dim` of its light; the sound is softened by `SOUND.mix.asleep`.
 */
export const SLEEP = { after: 5, fear: 0.1, rested: 20, dim: 0.15 };

/**
 * The challenges that teach (doc 12, "Challenges"; T159). `tide`, "With the
 * tide": how far the input must point back against the Drift's flow to count
 * as swimming against it, 0 to 1, and the seconds of it forgiven over the
 * crossing. `daySleep`, "A day's sleep": the share of the day phase
 * (`DAY.length.day`) that one sleep in the sand must cover, which leaves
 * time to dig in and fall asleep as the day begins.
 */
export const TEACH = {
  tide: { lean: 0.3, forgiven: 1 },
  daySleep: 0.85,
};

/** Glare (doc 18, `nightEyes`; T137): how strong the pale edges are, out on open sand by day. */
export const GLARE = { edges: 0.8 };

/**
 * Leaves that fall from the mangrove and drift on the surface, their shadows
 * sliding over the bed (doc 18, `habit`; T133). Seconds, and BL for sizes and
 * speed. The first comes `first` seconds into the place, then one every
 * `every`. Each starts `reach` upstream of the shrimp, aimed so its shadow
 * passes within `aim` of it. The shadow lies `shadow` from the leaf, as
 * under the floating leaves; it is over the shrimp within `over`.
 */
export const LEAVES = {
  first: 45,
  every: [50, 80] as [number, number],
  speed: 0.9,
  size: 1.3,
  reach: 9,
  aim: 0.3,
  shadow: { x: 0.3, y: 0.4 },
  over: 0.45,
  alpha: 0.8,
};

export const NOTES = {
  every: 0.25,
  /** Grazing with another this close is grazing side by side. */
  beside: 2,
  /** What another shrimp does this close is seen (doc 18). */
  seen: 4,
};

/** When the story's lines come (doc 12, "Story steps"; doc 13, "Narration"). Seconds, and BL. */
export const STORY = {
  /** After the shrimp is full, the Sense hint and its prompt. */
  senseHint: 5,
  /** After the first greeting, once the bird has gone, the molt signal. */
  moltAfterGreet: 12,
  /** After the molt hardens, the taste of salt. */
  saltAfterHard: 4,
  /** The first calm must last this long to be named. */
  calmFor: 10,
  /** Into the first wary time, its line. */
  waryLine: 8,
  /** A line about something that has just happened is said within this, or not at all (T310). */
  late: 12,
  /** With Sense held this long the trails are plain to see, and their line comes (T310). */
  trails: 1,
  /** The first shrimp this close is met. BL. */
  meet: 4,
  /** Into the wait for the molt, out in the open, the body asks for cover. */
  notHere: 12,
  /** Chapter 2: after the dawn fish has gone, the molt signal (T100). */
  moltAfterFish: 10,
  /** Chapter 2: after the molt, the water leans toward the sea. */
  leanAfterMolt: 4,
  /** Shoal members this close count as grazing with the shrimp. BL. */
  shoalNear: 4,
  /** Shoal members within `shoalNear` BL for the shoal to count as together again. */
  regrouped: 3,
  /** Seconds the view takes to fade out on the way to the next place. */
  leaveFade: 1.5,
  /** Chapter 3: seaweed riding the current this close has come to the shrimp (`narr.c3.food`). BL. */
  seaweedNear: 3,
  /** All three companions this close keep the shoal together (doc 12, `c3.together`). BL. */
  allThree: 6,
  /** Chapter 4: seconds after the net has passed, the others can no longer be tasted (`narr.c4.alone`). */
  aloneAfter: 6,
  /** The free life: a way to the coast this close is told of (`narr.coast.door`). BL. */
  coastDoor: 6,
  /** Seconds in the tide pools before the shrimp is told it is passing through (`narr.coast.passing`). */
  coastPassing: 75,
  /**
   * Chapter 5: seconds after arriving at the shelf's edge, the last molt's
   * signal (T123, T320). It comes sooner if the shrimp leaves the shelf, while
   * its only shelter is still close (T303).
   */
  moltAfterArrive: 4,
  /** This close to a side where a place ends with nothing to see, it is said (T303). Pixels. */
  openEdge: 90,
};

/** Saving at rest (doc 02, "Saving"). Seconds. */
export const SAVE = {
  /** Still under cover this long is a rest, and the life is kept. */
  rest: 3,
  /** At least this long between two saves at rest. */
  gap: 30,
};

/** The small line at the top right (doc 12, "What shows over play"). Seconds. */
export const SMALL_LINE = {
  hold: 4,
  /** The first card's line, which also says how the carnet opens (T167). */
  firstCard: 7,
  fade: 0.4,
};

/**
 * The tag of an aim at the top left, on the farm (T190) and in the story of
 * the wild life (T300): how it comes, is struck through and goes. Seconds.
 */
export const AIM = {
  come: 0.6,
  stroke: 0.5,
  stay: 1.4,
  go: 0.8,
};

/** The arrow that shows the way of an aim to a player who is lost (T304). */
export const AIM_ARROW = {
  /** Seconds without getting nearer. */
  after: 20,
  /** The same with a hunter about, when shelter cannot wait. */
  hurry: 2,
  /** What counts as nearer. BL. */
  step: 2,
  /** Closer than this, it rests. BL. */
  near: 3,
  /** How often the way is worked out again. Seconds. */
  every: 0.25,
  /** Its length, and how far from the shrimp's middle it stands. Pixels. */
  size: 104,
  away: 185,
  /** It moves this far back and forth, in this many seconds. */
  sway: 9,
  swayTime: 1.8,
  alpha: 0.92,
  /** Seconds to come and to go. */
  fade: 0.6,
};

/** Molting (doc 10, "Molting"). Seconds unless said. */
export const MOLT = {
  shelter: 1.2,
  /** A life's first molt, which the narrator explains, and every later one (T327). */
  molt: 8,
  soft: 15,
  later: { molt: 6, soft: 10 },
  hardened: 2,
  scratch: 0.6,
  scratchGap: [3, 5] as [number, number],
  softSpeed: 0.5,
  /** How the body gets out of the old shell, as `emerging` takes it (T325). */
  emerge: {
    lift: [0.14, 0.36] as [number, number],
    draw: [0.34, 0.76] as [number, number],
    free: [0.78, 0.98] as [number, number],
    pulls: 2,
    pull: 0.55,
    turn: 1.15,
    leap: 0.55,
    rise: 0.7,
  },
  /** Where the shell of the head comes to lie: BL ahead and to the far side, and its turn in radians. */
  lid: { ahead: 0.1, aside: 0.2, turn: 0.75 },
  /**
   * The closer view (T325), as `CloseView` takes it: how much nearer, how much
   * with reduced motion, and how much of a cover over her is left to be seen.
   */
  near: { zoom: 2.6, reduced: 1.4, in: 1.6, out: 1.6, hold: 2.5, cover: 0.22 },
  /** The labels on the picture (T326), as `MoltNotes` takes them. */
  notes: { fade: 0.4, gap: 2.5 },
  /** The body grows by this share at each molt. */
  growth: 0.12,
  /** Hunger added as the new shell hardens. */
  hunger: 0.2,
  /** The view eases out to this share of the zoom by each molt: 1.40, 1.30, 1.20, 1.10 (doc 10). */
  viewByMolts: [1.4, 1.3, 1.2, 1.1],
  /** Full grown after this many: later molts change the shell and not the size (T163). */
  grown: 3,
  /** In the free life, a molt comes after this many full meals (T37). */
  meals: 12,
  /** Seconds the empty shell takes to drift off, and how far it goes, in BL. */
  shellDrift: 60,
  shellAway: 3,
  /** How see-through the empty shell is. */
  shellAlpha: 0.35,
  /** The player's own, still beside her in the closer view. */
  shellNear: 0.6,
  /** How see-through the soft body is. */
  softAlpha: 0.85,
  /**
   * Clumsy after the molt (doc 18, `unsteady`; T132): from the shell's coming
   * off, the body sways as it moves until, having moved, it has stood `stand`
   * seconds on the bed. Under `still` BL a second it is standing. The sway
   * turns the body up to `turn` radians and shifts it up to `shift` BL to the
   * side, `rate` times a second, at full speed; less when slower.
   */
  unsteady: { stand: 2, still: 0.15, turn: 0.14, shift: 0.05, rate: 1.3 },
};

/** The Drift, chapter 0 (doc 11, "Chapter 0. Drift"; doc 10, "The larva"). Pixels and seconds. */
export const DRIFT = {
  motion: {
    /** The crossing takes about 38 s, and the whole level about 45 (T305). */
    flow: 100,
    steer: 150,
    lean: 50,
    response: 0.35,
    /** Jerks for the first shape, small pulses for the second, a steady swim for the last. */
    beat: {
      early: { rate: 2.2, depth: 0.8 },
      mid: { rate: 3, depth: 0.5 },
      late: { rate: 3.5, depth: 0.15 },
    },
    margin: 90,
    tilt: 0.5,
  },
  /** Seconds the larva lives on its yolk: it cannot eat and hunger waits (FAO). */
  yolk: 6,
  /** The larva's length in each shape (doc 11). */
  length: { early: 44, mid: 56, late: 70 },
  /** Seconds one shape takes to become the next. */
  change: 1.2,
  /** How far along the Drift the larva takes its last shape: early in the shafts. */
  lateAt: 3000,
  motes: {
    cloud: [6, 12] as [number, number],
    spread: 110,
    size: [14, 36] as [number, number],
    drift: 0.35,
    wobble: 18,
    /** Pixels: the lesson on the green grains comes with one this near. */
    taught: 480,
  },
  /** BL: motes brighten within this of the larva. */
  brighten: 1.5,
  /** BL: how far the mouth reaches beyond a mote's edge. */
  reach: 0.15,
  larvae: {
    count: 12,
    settlers: 3,
    pace: [0.85, 1.15] as [number, number],
    /** BL a settler keeps from the player, from and to. */
    keep: [2.5, 6] as [number, number],
    steer: 40,
    /** BL two larvae keep apart. */
    apart: 1.2,
    /** How far along the Drift they begin to thin out. */
    thinFrom: 1300,
    reachHaze: 1 / 3,
    /** Their length, as a share of the player's: 40 to 70 px at the middle shape. */
    size: [0.8, 1.2] as [number, number],
    /** BL: touching another larva. */
    touch: 0.8,
  },
  /**
   * How the player's own larva is told from the others: a soft light round it,
   * `size` times its length across, at rest and while steering is taught, and
   * how much of the others shows.
   */
  you: { size: 3.6, steady: 0.28, taught: 0.7, others: 0.6 },
  copepod: { every: [2, 4] as [number, number], hop: 84, hopTime: 0.25, drift: 0.35 },
  bell: { breathe: 5, drift: 0.25, open: 0.12 },
  /** Specks: how many, and the share of the flow each of the three layers drifts at. */
  specks: { count: 150, layers: [0.15, 0.35, 0.55] },
  /** The view looks ahead along the flow, as a share of its width. */
  ahead: 0.16,
  /** The brown haze at its thickest. */
  haze: 0.55,
  /**
   * Landfall: seconds to settle, how much nearer the view sinks, seconds of the
   * fade, and the longest it waits for the narrator before the fade (T305).
   */
  landfall: { settle: 3, sink: 1.15, fade: 1.2, longest: 6 },
};

/**
 * Sound (doc 05, "Levels", and doc 10, "Sound"). Gains are 1 as recorded,
 * filters in Hz, times in seconds to reach most of a change.
 */
export const SOUND = {
  mix: {
    ease: 0.5,
    fear: 1.5,
    relief: 4,
    layers: 1.5,
    muffle: 0.6,
    back: 3,
    area: { normal: 1, content: 1.12, hungry: 0.8, afraid: 0.25 },
    bright: { normal: 9000, content: 16000, afraid: 500 },
    uneasy: { afraid: 0.8, wary: 0.15 },
    chime: 0.5,
    shimmer: 0.4,
    open: 20000,
    hidden: 900,
    cave: 1100,
    soft: { level: 0.5, bright: 1500 },
    frozenAmbience: 1.4,
    /** Asleep (doc 18, `sleep`; T136): the music and the ambience at this share. */
    asleep: 0.6,
  },
  /**
   * Each bus before its slider. Music sits about 6 dB under the effects and
   * the ambience under the music. The voice files are all as loud as each
   * other (`tools/voice/`). The limiter after `ceiling` keeps every peak below -6 dBFS.
   */
  bus: { music: 0.5, ambience: 0.35, effects: 0.4, voice: 1, ceiling: 0.9 },
  /** Seconds a new area's music and ambience take to cross over. */
  crossfade: 2.5,
  /** Seconds a lasting sound of the shrimp's own takes to come and go. */
  loopEase: 0.15,
  /**
   * The trawler's engine (doc 05, "Ambience"): its share of its loudest far
   * off in the lagoon, at the net's cue and with the hull overhead, and the
   * seconds it takes to grow and to fade.
   */
  engine: { far: 0.3, cue: 0.5, near: 1, ease: 4 },
  /** Her feet on the bed, one by one, as fast as the rig's legs go (doc 05, "Steps"; T181). */
  steps: { strides: MOTION.walkSpeed / LEGS.stride, feet: FEET, gentle: 0.55 },
  /** Her five pairs of swimmerets, the last first, a beat running forward along them. */
  strokes: {
    strides: 4,
    feet: [
      { at: 0, level: 1 },
      { at: 0.15, level: 0.85 },
      { at: 0.3, level: 0.7 },
      { at: 0.45, level: 0.6 },
      { at: 0.6, level: 0.5 },
    ],
    gentle: 0.5,
  },
  /** The small sounds heard often stray a little each time, in speed and level, so that none sounds stamped (T171). */
  vary: {
    tap: { pitch: 0.16, level: 0.35 },
    beat: { pitch: 0.12, level: 0.25 },
    tailFlip: { pitch: 0.06, level: 0.12 },
    greeting: { pitch: 0.05, level: 0.15 },
    rustle: { pitch: 0.08, level: 0.2 },
    splash: { pitch: 0.06, level: 0.1 },
    rush: { pitch: 0.06, level: 0.1 },
    menuTap: { pitch: 0.04, level: 0.1 },
    blowhole: { pitch: 0.05, level: 0.1 },
    wave: { pitch: 0.05, level: 0.15 },
  },
  /** BL. How far off the sounds that come from one spot are still heard (doc 05, "Near and far"; T180). */
  reach: { blowhole: 24, wave: 28, rasp: 14 },
  /**
   * The narrator's voice (doc 05, "Voice"; T170), in seconds. It begins
   * `lead` after its line starts to show. The line stays at least `rest` after
   * the last word. A recording not loaded within `late` is left out that time.
   * The music and the ambience drop to `duck` of their level while she speaks.
   */
  voice: { lead: 0.3, rest: 1, late: 1.2, duck: 0.45, duckEase: 0.6, fade: 0.25 },
  caption: { least: 2, fade: 0.3 },
  /**
   * The heartbeat (doc 18, `pulse`; T128): heard on each beat once the heart
   * beats `from` times a second or more, as when wary, afraid, or racing after
   * a fright. Two soft low thumps, made by code (`src/core/audio/heartbeat.ts`).
   */
  heart: {
    from: 1.8,
    length: 0.5,
    thumps: [
      { at: 0, hz: 58, level: 0.55, decay: 0.06 },
      { at: 0.17, hz: 50, level: 0.35, decay: 0.07 },
    ],
    octave: 0.4,
  },
  /**
   * The other life's beds, made by code (doc 18, level 4, "Sound"; T158;
   * `src/core/audio/farmBeds.ts`): the tank's pump and air, the bag's muffled
   * slosh, the pond's wheels through the water and its pump, and the rush at
   * the gate, which grows with the draining's pull (`drainLevel` of it, raised
   * to `drainCurve`, so it is heard from the start).
   */
  farm: {
    tank: {
      length: 8,
      hum: { hz: 100, levels: [0.07, 0.05, 0.03, 0.015], wobble: 2, depth: 0.15 },
      air: { low: 1500, high: 6000, level: 0.16 },
      bubbles: {
        rate: 14,
        hz: [500, 1600] as [number, number],
        level: [0.04, 0.12] as [number, number],
        decay: [0.01, 0.035] as [number, number],
      },
    },
    bag: {
      length: 6,
      water: { low: 60, high: 400, level: 0.4 },
      sways: 3,
      slosh: { low: 150, high: 900, level: 0.5, seconds: 0.35 },
    },
    pond: {
      length: 8,
      churn: { low: 200, high: 1100, level: 0.45 },
      paddles: 20,
      depth: 0.5,
      hum: { hz: 60, levels: [0.04, 0.05, 0.02], wobble: 1, depth: 0.1 },
    },
    drain: {
      length: 6,
      rush: { low: 300, high: 3500, level: 0.5 },
      roar: { low: 40, high: 250, level: 0.35 },
      gusts: 3,
      depth: 0.35,
    },
    drainCurve: 0.5,
  },
};

/**
 * "Two lives" in the carnet (D50, T194). A line filled since the carnet was
 * last opened writes itself after `wait` s, `speed` letters a second. At the
 * farm's end the carnet comes out of the white in `fade` s, and the last line
 * writes itself as the narrator says its fact.
 */
export const LIVES = {
  wait: 0.6,
  speed: 60,
  end: { fade: 1.2, wait: 1.6, speed: 17 },
};

/**
 * The other life (doc 18, level 4; release 1.1). `open`: the title offers it
 * once a life has ended in spawning; true since every part is built (T158).
 * `?explore=tank`, `bag` or `pond` open a part alone.
 *
 * `aims` (D50, T190): how the tag of an aim comes, is struck through and goes,
 * as `Aims` takes it, and the longest each aim lasts, in seconds. `settle`:
 * seconds after a part has opened before its first aim is asked. `breath`: the
 * next aim waits until the narrator is quiet, but no longer than this.
 *
 * The tank (T152, T191): its clock waits at `drawdown.start` until its two
 * aims are over, then runs to `length`, and the bag comes. A round white room
 * `radius` pixels across from its middle, smaller than a real tank of 4 m so
 * that the wall comes within seconds whichever way the postlarva swims (doc
 * 18). The postlarva swims at the Drift's last shape's size, `swim` as
 * `TankMotion` takes it.
 *
 * In the tank (T153): `crowd`, the others of one age, as `Crowd` takes
 * them, about one in every 3 BL by 3 BL; `motes`, clouds of microalgae as
 * the Drift's, `clouds` of them, and `fed`, how many eaten fill the first aim;
 * `drain`, the drain's radius in pixels at the middle; `drawdown`, as
 * `Drawdown` takes it: the water at last faster than the postlarva swims.
 *
 * The bag (T154): `length` seconds, `radius` pixels (3 BL across), and
 * `zoom`, how much nearer the view is than in the tank, so the bag fills
 * it. The rest as `Bag` takes it: `cold`, the share of speed and turning
 * left (doc 18, `cold`); set floating at `float` s, warm enough to say so at `felt` s
 * (T191), open at `open` s, by which time the pond's warmth has brought the speed back to `warm`; the
 * water pours out at `pour` px/s at the last; the sway while carried; the
 * plastic's dimming. `crowd`: the others pressed close, as `Crowd` takes
 * them, slow in the cold.
 *
 * The pond: four days and nights (doc 18, "Four parts"), each `day` long,
 * then the draining. Then `white`: the picture goes white over `fade`
 * seconds, `silence` seconds pass, and the title comes back (D39).
 *
 * `fade`: seconds for the view to go dark at the end of the tank and to come
 * back in the bag, and to go light as the bag opens.
 */
export const FARM = {
  open: true,
  aims: {
    ...AIM,
    settle: 4,
    breath: 12,
    longest: {
      eat: 30,
      edge: 36,
      warm: 60,
      hide: 34,
      greet: 30,
      rest: 34,
      dig: 40,
      breathe: 40,
      molt: 40,
      gate: 45,
      hold: 120,
    },
  },
  tank: {
    length: 24,
    radius: 2400,
    swim: { speed: 120, response: 0.35, beat: { rate: 3.5, depth: 0.15 }, turn: 5 },
    crowd: {
      count: 900,
      size: [0.85, 1.1] as [number, number],
      burst: { speed: 100, length: 0.45 },
      rest: [0.6, 2.8] as [number, number],
      drag: 0.5,
      apart: 48,
      keep: 64,
      turn: 6,
      beats: { rest: 0.9, burst: 4.5 },
    },
    motes: {
      clouds: 44,
      cloud: [5, 9] as [number, number],
      spread: 90,
      size: [12, 26] as [number, number],
      drift: 0,
      wobble: 10,
      fed: 5,
    },
    drain: 150,
    drawdown: { start: 2, pull: 230, gather: 260, dim: 0.7 },
  },
  bag: {
    length: 36,
    radius: 105,
    zoom: 2.4,
    cold: 0.5,
    float: 10,
    felt: 15,
    open: 28,
    warm: 0.85,
    pour: 260,
    sway: { angle: 0.035, period: 4.5, drift: 14 },
    dim: { carried: 0.35, floating: 0.12 },
    crowd: {
      count: 12,
      size: [0.85, 1.05] as [number, number],
      burst: { speed: 45, length: 0.5 },
      rest: [1.2, 3.5] as [number, number],
      drag: 0.6,
      apart: 30,
      keep: 34,
      turn: 3,
      beats: { rest: 0.4, burst: 2 },
    },
  },
  /**
   * The pond (doc 18, level 4, "The farm" and "Feelings in the pond life";
   * T155). BL are the pond's own, 124 px.
   */
  pond: {
    /** Seconds of each phase: a day and its night, a minute in all (T156, T192). */
    day: { day: 24, dusk: 8, night: 20, dawn: 8 },
    /**
     * As `PondNights` takes them (D50, T192): three nights, the last ends the
     * pond; the second thins the water; and what each phase brings.
     */
    nights: {
      nights: 3,
      thin: 2,
      thinAt: 0.1,
      brings: [
        { day: 1, phase: 'day', what: 'hide' },
        { day: 1, phase: 'night', what: 'greet' },
        { day: 1, phase: 'dawn', what: 'dark' },
        { day: 2, phase: 'day', what: 'rest' },
        { day: 2, phase: 'night', what: 'breathe' },
        { day: 3, phase: 'day', what: 'molt' },
      ] as const,
    },
    /** No shelter to wait for: the molt begins wherever the shrimp is, this many seconds after the signal. */
    moltWait: 12,
    /** The body turns from pale to dark over the first night, in this many seconds (PARISENTI2011: over days). */
    darken: 14,
    /** The colour that multiplies the player's body once it has turned dark: a little less than the others', to be found again. */
    dark: 0xc3ccb6,
    /** How strongly the night lies over the pond, against `DAY.night` in the wild: the others must still be seen. */
    night: 0.55,
    /** "Find room to rest": one walks into the shrimp every so many seconds while it lies still, and so many are enough. */
    rest: { every: 2.6, bumps: 3 },
    /** Soft after the molt: one walks into it every so many seconds. */
    softEvery: 4,
    /**
     * "Find water you can breathe" (T192): the water within `reach` BL of a
     * turning wheel is not thin. When none is within `near` BL, one turns at
     * `away` BL, at least `room` BL from the banks where it can. Its bubbles drift out toward the shrimp, `count` at once,
     * `speed` BL a second, up to `far` BL.
     */
    air: { reach: 3.2, near: 14, away: 8, room: 7, count: 34, speed: 1.1, far: 9 },
    /** The strangers, made round the view (`PondCrowd`; T193). */
    crowd: {
      spacing: 0.72,
      jitter: 0.32,
      made: 4.4,
      gone: 5.2,
      size: [0.86, 1.1] as [number, number],
      shelter: { share: 0.7, reach: 2.6 },
      walk: 0.5,
      swim: 1.2,
      stray: 0.6,
      lasts: {
        rest: [1.5, 5] as [number, number],
        walk: [0.8, 2.2] as [number, number],
        graze: [2.5, 6] as [number, number],
        groom: [2.5, 5] as [number, number],
        swim: [0.6, 1.4] as [number, number],
        dig: [14, 40] as [number, number],
      },
      out: 9,
      // Nothing to dig into on plastic. On sand, see `FARM.changed`.
      chosen: {
        day: { rest: 3, walk: 4, graze: 3, groom: 2, swim: 0.6, dig: 0 },
        night: { rest: 1.5, walk: 5, graze: 2, groom: 1, swim: 2, dig: 0 },
      },
      drag: 0.4,
      apart: 0.54,
      keep: 0.54,
      touch: 0.5,
      turn: 3.5,
      flip: { far: 1.5, time: 0.24, reach: 1.7, share: 0.6, late: 0.18, pass: 0.75 },
      over: { count: 13, speed: [0.7, 1.3] as [number, number], wander: 0.5, keep: 0.8 },
      /** In thin water: up off the liner, toward the nearest bank at `drift` BL a second, `reach` BL at most, `bank` BL short of it. */
      thin: { drift: 0.25, reach: 2, bank: 1.5 },
      /** The one sent into the shrimp comes from no further than this many BL. */
      bother: { reach: 2.5 },
      /** The one that stays near: back at `speed` BL a second when further than `far`; `away` BL off while the shrimp is soft. */
      follow: { far: 2.5, speed: 1.4, away: 2.5 },
    },
    /** More than `more` within `within` BL is crowded; it holds `hold` seconds after. */
    crowded: { within: 2, more: 14, hold: 2 },
    /**
     * A stranger walking into the shrimp: this startle, and no more often than
     * this. A fright bites harder while soft. Each one also moves the shrimp
     * aside, `shove` BL a second at first, gone in `ease` seconds.
     */
    bump: { gain: 0.16, every: 5, shove: 0.9, ease: 0.16 },
    /** Comfort's target no higher, hunger no higher: farmed shrimp are fed often. */
    feelings: { comfort: 0.25, hunger: 0.3 },
    /** Hide on the liner: two strokes of the legs, then nothing; the body dips this much with each. */
    scrape: { strokes: 2, stroke: 0.55, arch: 0.35 },
    /** BL. The nearest are drawn part by part, at most this many; the rest from pictures of the same body (T193). */
    rigs: { within: 1.7, leave: 2.1, count: 12 },
    /** BL. Beyond this the green water hides them: not drawn. */
    seen: 3.9,
    /** BL. Others within this are company, strangers all. */
    company: 4,
    /** BL. A greeting goes on while the other is within this: a little more than `GREET.reach`, where it starts. */
    greet: 2.2,
    /** The film on the liner, darkened by the green water over it. */
    filmTint: 0x7d8a60,
    /**
     * The last night (T157, T192), as `LastNight` takes it. BL are the
     * pond's. The view goes dark for `cut` s and comes back `from` BL out from
     * the gate's mouth and `aside` BL to one side. The shrimp has `wait` s to
     * come within `arrive` BL of it. `open` s after, once the wild shoal has
     * passed, the gate opens.
     */
    last: {
      cut: 2.4,
      from: 6,
      aside: 1.8,
      arrive: 2,
      wait: 40,
      open: 8,
      /** The view leans this share of the way toward the gate's mouth, no more than `most` BL. */
      lean: { share: 0.7, most: 2 },
      /** Seven wild shrimp pass the gate's far end with the tide; the second comes to the screen. */
      shoal: {
        count: 7,
        chosen: 2,
        speed: 1.4,
        gap: [0.9, 1.6] as [number, number],
        out: 2.05,
        far: 4,
        come: 1.1,
        stay: 7,
      },
      /** BL out from the mouth where the one at the screen stops. */
      screen: 0.55,
      drain: {
        length: 45,
        least: 18,
        near: 1.2,
        /** Hard enough, after about 13 s, that no swimming holds against it, and the shrimp keeps `hold` of its speed at last. */
        pull: { from: 0.9, to: 3.4, over: 22, hold: 0.55 },
        fear: { to: 0.8, over: 8 },
        /** How much nearer the view is once the water has fallen. */
        zoom: 0.2,
      },
    },
  },
  /**
   * "Another pond" (D51, T210): the pond again, and after each night one
   * thing in it changes. Everything not here is the pond's own.
   */
  changed: {
    /** Seconds of each phase, shorter than the pond's: one thing is asked in each day. */
    day: { day: 18, dusk: 6, night: 16, dawn: 5 },
    thinAt: 0.1,
    /** Fewer: about an eighth as many on the same floor, and few swim above. On sand most lie dug in by day. */
    crowd: { fewer: { spacing: 2.1, over: 2 }, sand: { day: 9, night: 0.4 } },
    /** While there are as many as before: one walks into the shrimp every so many seconds as it lies still. */
    bother: 4,
    /** Seconds lying still with nobody bumping in, for "Find room to rest". */
    still: 6,
    /** Seconds of eating, for "Find food". */
    eaten: 1.5,
    /** Comfort goes no higher than `from`, and `each` more for every change. */
    comfort: { from: 0.25, each: 0.16 },
    /** With more air, fine bubbles all round the view, `count` of them; the water goes round this much faster. */
    air: { bubbles: 95, stir: 1.8 },
    /** The view darkens over `leave` s before the page, and comes back over `come` s after it. */
    fade: { leave: 1.2, come: 1.2 },
  },
  white: { fade: 1, silence: 3 },
  fade: 1.5,
};
