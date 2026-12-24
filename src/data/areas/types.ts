import type { ThreatKind } from '../../core/gameEvents';
import type { Cave } from '../../core/coast/cave';
import type { Round } from '../../core/coast/cucumber';
import type { Well } from '../../core/coast/well';
import type { Obstacle } from '../../core/movement/collision';
import type { BedDef } from '../../core/movement/openWater';
import type { ShoreDef } from '../../core/world/shore';
import type { ThinWaterDef } from '../../core/world/thinWater';
import type { AreaId, FoodKind } from '../../core/world/kinds';

/**
 * An area as data. Positions and sizes are design pixels, with the origin at
 * the top left. Every place and thing is described in docs/11-world-catalogue.md.
 * How a picture is sized from these numbers is in `src/art/fit.ts`.
 */

export interface Zone {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** An obstacle and the image drawn for it. */
export type ObstacleDef = Obstacle & {
  image: string;
  /**
   * Radians. Light is painted into the pictures, from the upper left, so a
   * picture is turned by half a radian at most. For another direction, use
   * another picture of the same thing.
   */
  rotation?: number;
  /** The journal entry found by coming near it. */
  discovery?: string;
};

/** Small things on the bed that are only looked at. */
export interface ScatterDef {
  image: string;
  zone: Zone;
  count: number;
  seed: number;
  /** Size range in design pixels. */
  size: [number, number];
}

/**
 * The bed under open water: `image` tiles the zone, and on each side that
 * lies inside the place it fades into the `water` colour over `fade` pixels.
 */
export interface SeaBedDef extends BedDef {
  image: string;
  /** The water's colour, `#RRGGBB`, which the bed fades into. */
  water: string;
  /** The colour of the rock that falls away at the rim, for a bed with lobes, `#RRGGBB` (T233). */
  cliff?: string;
}

/** A soft picture laid over the ground, centred on a point and `width` wide. */
export interface WashDef {
  image: string;
  x: number;
  y: number;
  width: number;
}

/** A second ground laid over the first, with soft edges. */
export interface GroundPatchDef {
  image: string;
  zone: Zone;
  /** Width of the soft edge. */
  feather: number;
}

/**
 * A strip of the area's edge. Its image repeats along the edge, with its
 * solid part toward the outside. The strip stops the shrimp to `depth`.
 * A strip is cut square where it ends: an end the player can see needs a
 * round obstacle over it, such as `mangrove.clump`. Strips are drawn under
 * obstacles.
 */
export interface WallDef {
  image: string;
  side: 'top' | 'bottom' | 'left' | 'right';
  /** Where the strip starts and ends along its edge. */
  from: number;
  to: number;
  /** How far the solid part reaches into the area. */
  depth: number;
  /** Over how many pixels each end thins out, where a rock hides it. Cut straight when not given. */
  fades?: number;
}

/** `sheet` is a sheet of fabric hung in the farm's pond (D51). */
export type CoverKind =
  'tangle' | 'leaf' | 'hollow' | 'overhang' | 'seagrass' | 'crevice' | 'sheet';

/** Something the shrimp can go under. Drawn above it, and faded while the player is beneath. */
export interface CoverDef {
  id: string;
  kind: CoverKind;
  x: number;
  y: number;
  /** How far from the centre the shrimp is sheltered. */
  r: number;
  /** Left out when a landmark already draws it. */
  image?: string;
  /** Width the image is drawn at. Left out, it follows from `r` and the image's fill. */
  width?: number;
  rotation?: number;
  /** A leaf on the surface that drifts, in pixels per second. It wraps inside `within`. */
  drift?: { x: number; y: number; within: Zone };
  /** The journal entry found by going under it. */
  discovery?: string;
}

/** A patch of food. Hunger, time to eat and regrowth come from the kind (doc 10). */
export interface FoodDef {
  id: string;
  kind: FoodKind;
  x: number;
  y: number;
  /** Width the image is drawn at. */
  size: number;
  rotation?: number;
}

/** Food that rides the current along a stretch of water (doc 11, `food.seaweed`; T112). */
export interface DriftingDef {
  /** Each clump's id is this, a dot and a number. */
  id: string;
  kind: FoodKind;
  /** Where the clumps ride. They come in at the upstream end and fade out at the other. */
  run: Zone;
  count: number;
  /** Width the image is drawn at. */
  size: number;
}

/** A thing with a picture and a place, and perhaps a journal entry. */
export interface LandmarkDef {
  id: string;
  image: string;
  x: number;
  y: number;
  /** Width the image is drawn at. */
  width: number;
  rotation?: number;
  /**
   * Drawn on the bed, above the shrimp, or floating at the surface overhead,
   * its shadow falling below where there is a bed to fall on.
   */
  layer: 'ground' | 'cover' | 'surface';
  /** Floating at the surface, it drifts this many pixels a second and wraps inside `within`. */
  drift?: { x: number; y: number; within: Zone };
  discovery?: string;
}

export type CreatureKind =
  | 'fiddlerCrab'
  | 'snail'
  | 'hermitCrab'
  | 'barnacles'
  | 'smallFish'
  | 'turtle'
  | 'pistolAndGoby'
  | 'huntingFish';

export interface CreatureDef {
  id: string;
  kind: CreatureKind;
  x: number;
  y: number;
  heading?: number;
  /** For animals that live in groups. */
  count?: number;
  /** For an animal that goes round: the cover it visits, by id, in order (T106). */
  route?: readonly string[];
}

/**
 * A sea anemone at the foot of a rock or a root, its tentacles open on the bed
 * (doc 11, `creature.anemone`; doc 18, "One item apart: the sting"; T127).
 */
export interface AnemoneDef {
  id: string;
  x: number;
  y: number;
}

/** A shed shell lying on the bed, drawn by the shrimp's rig, pale (doc 11, `thing.shedShell`; T108). */
export interface ShedShellDef {
  id: string;
  x: number;
  y: number;
  heading: number;
}

/** Another shrimp. `who` is a companion's name or a seed for an unnamed one. */
export interface ShrimpSpawnDef {
  id: string;
  who: 'brise' | 'nacre' | 'ecume' | 'young';
  x: number;
  y: number;
  heading?: number;
}

/** Moving water. Speeds are design pixels per second. */
export interface CurrentDef {
  zone: Zone;
  vx: number;
  vy: number;
  /** Runs with the tide: this fast as the sea goes out quickest, the other way as it comes in, still between (T220). */
  tide?: boolean;
}

/** A named part of the area. Entering one can move the story or the journal. */
export interface NamedZone {
  id: string;
  zone: Zone;
  /** The journal entry found by entering. */
  discovery?: string;
  /** Seconds the shrimp must stay inside before the entry is found, as for a sound (T108). */
  after?: number;
}

export interface TriggerDef {
  id: string;
  zone: Zone;
  once: boolean;
  /**
   * The way a fish comes: from upstream, behind whoever goes with the water,
   * or from the side and a little ahead, across their way (T321). Left out,
   * from upstream.
   */
  from?: 'upstream' | 'aside';
}

export interface ExitDef {
  to: AreaId;
  zone: Zone;
  /** Closed until this story step is done. Open from the start in the free life. */
  needsStep?: string;
  /** Leads back the way the story came: open in the free life only (T163). */
  back?: boolean;
  /** Leads to the coast beyond the story, or from one of its places: open in the free life only (T221). */
  coast?: boolean;
}

/**
 * A farm pond behind a straight bank on one edge of the area, its outlet
 * gate in the bank, and the plume of its water in the channel (doc 18,
 * "Level 3"; D39). The bank itself is one of the area's walls, `pond.wall`.
 */
export interface PondDef {
  /** The middle of the gate where it meets the water, and its width across. */
  gate: { x: number; y: number; width: number };
  /** The plume: a band from the gate to where the current has bent it, and how wide. */
  plume: { from: { x: number; y: number }; to: { x: number; y: number }; width: number };
  /** How many shapes pass behind the mesh. */
  crowd: number;
  /** What the journal finds once the player has come up to the gate or into its water. */
  discovery?: string;
}

/**
 * The other life's pond seen from inside (doc 18, level 4; doc 11, "After the
 * story: the pond life"; T155): the paddle wheels that churn at its edges,
 * and the sludge that settles in its middle, where the water is slowest.
 */
export interface FarmPondDef {
  /** Where each wheel turns at the surface, and the way it drives the water, radians. */
  wheels: { x: number; y: number; heading: number }[];
  /** The sludge: no film grows on it, and the water there tastes wrong. */
  sludge: { x: number; y: number; r: number };
  /**
   * The gate (T157): the middle of its mouth, where the bottom bank meets
   * the floor. Its passage runs out through the bank from there, to the
   * channel beyond.
   */
  gate: { x: number; y: number };
}

/** A hole in the rock that the swell is driven up through at high tide (doc 11, `thing.blowhole`; T222). */
export interface BlowholeDef {
  x: number;
  y: number;
  /** Width its picture is drawn at. */
  width: number;
  /** What the journal finds once a burst is seen from near. */
  discovery: string;
}

/** A cave, and the great rock over it as it is seen from above. */
export interface CaveDef extends Cave {
  image: string;
  rotation?: number;
}

/**
 * What only the coast after the story has (doc 17). Each has its rule in
 * `src/core/coast/`, and all are stepped and drawn by `CoastLife`.
 */
export interface CoastDef {
  /** Waves run up a beach here, and drain back. The beach is the zone's top edge (T225). */
  surf?: Zone;
  /** Sand crabs, each where it digs in. Needs `surf`. */
  sandCrabs?: readonly { x: number; y: number }[];
  /** The hollow a turtle comes back to from dusk to dawn, and the way it lies there. */
  turtleHollow?: { x: number; y: number; heading: number };
  /** A pelican fishes over this water by day. */
  pelican?: Zone;
  /** Lawns of turf, each with the fish that keeps it. `r`: from its middle to its edge (T226). */
  gardeners?: readonly { x: number; y: number; r: number }[];
  /** Where an octopus is at home: the mouth of its den (T227). */
  dens?: readonly { x: number; y: number }[];
  /** Spiny lobsters, each the middle of the picture of its hole, and the way that opens (T228). */
  lobsters?: readonly { x: number; y: number; heading: number }[];
  /** Caves under great rocks. The stones round each are obstacles of the place (T230). */
  caves?: readonly CaveDef[];
  /** Sea cucumbers, each the round it creeps (T231). */
  cucumbers?: readonly Round[];
  /** Where a parrotfish sleeps in its bubble from dusk to dawn (T232). */
  bubbles?: readonly { x: number; y: number; heading: number }[];
  /** Where cold water wells up from the deep (T233). */
  wells?: readonly Well[];
  /** The long call is heard here by whoever stays (T234). */
  farCall?: Zone;
}

/** What lies over the picture: light from above, and how far the eye reaches. */
export interface LightDef {
  /** A tile of light patches, laid over the bed with a blend that only lightens. */
  dapple?: string;
  /** How strong the dapple is, from 0 to 1. */
  dappleStrength?: number;
  /**
   * An image centred on the shrimp and drawn at twice the size of the view,
   * so that it still covers the screen when the shrimp is near its edge.
   */
  murk?: string;
  /**
   * The colour the water turns as its murk thickens (T146). Left out, the
   * murk holds steady.
   */
  thickens?: number;
  /**
   * Share of colour the place's water takes away, from 0 to 1, under what the
   * mood takes (doc 04: the shadow is the channel, drained of colour).
   */
  drain?: number;
}

/** A small plant on the bed, by its foot. `turn` is the way its blades stream. */
export interface TuftDef {
  x: number;
  y: number;
  /** Pixels across its picture. */
  width: number;
  turn: number;
  image: 'shadow.tuft.a' | 'shadow.tuft.b';
}

export interface AreaDef {
  id: AreaId | 'sandFlat' | 'pond';
  size: { w: number; h: number };
  /** Length of the player's shrimp here (T25). Left out, the juvenile's length. */
  bodyLengthPx?: number;
  ground: string;
  groundPatches?: GroundPatchDef[];
  spawn: { x: number; y: number; heading?: number };
  obstacles: ObstacleDef[];
  /** Solid shapes with no picture of their own, such as the parts of a landmark. */
  blocks?: Obstacle[];
  walls?: WallDef[];
  scatter: ScatterDef[];
  cover?: CoverDef[];
  food?: FoodDef[];
  landmarks?: LandmarkDef[];
  creatures?: CreatureDef[];
  shrimp?: ShrimpSpawnDef[];
  currents?: CurrentDef[];
  /** In the story, the currents run once this step is done, coming on over a few seconds (T320). */
  currentsAfter?: string;
  /**
   * In the story, currents that run until that step is done and give way as
   * the others come on: they hold the shrimp back near what the step needs (T324).
   */
  currentsBefore?: CurrentDef[];
  /** Food that rides the currents. */
  drifting?: DriftingDef[];
  /**
   * The shoal's way with the tide, from where it gathers to where it leaves
   * (T113). It keeps a little ahead of the player along this line.
   */
  journey?: { x: number; y: number }[];
  /** Marine snow sinks through the water, or rises where the water does (doc 11, `fx.snow`; T233). */
  snow?: boolean | 'rises';
  /**
   * How much of the sky the place sees, 0 to 1 (section 11 of the plan):
   * cloud shadows pass over by day this strong (`fx.cloud`; T138), and where
   * it has nights, the moon's light lies on the bed this strong (T139). Left
   * out, none.
   */
  sky?: number;
  /**
   * Short showers by day, where the place has `sky` (T149), and the colour
   * its water browns to after them, washed out of the leaf litter (T150).
   */
  rain?: { stain: number };
  /**
   * The bed gives up silt where the shrimp walks, digs or flips off it, this
   * much, 0 to 1, in this colour (section 11 of the plan; T141). Left out,
   * none.
   */
  silt?: { strength: number; tint: number };
  /** Now and then bubbles of gas come up out of the mud (section 11 of the plan; T144). */
  bubbles?: boolean;
  /**
   * Where a bed lies under the water. Beyond it is open water: the shrimp only
   * swims there, and its shadow fades (doc 11, "Chapter 5"; T122). Left out,
   * the bed is everywhere.
   */
  bed?: SeaBedDef;
  /** Soft pictures laid very large over the ground: the deep's darker water. */
  washes?: WashDef[];
  /**
   * The named zone where the shoal gathers again once the story's threat
   * here has scattered it, and waits to be found (doc 12, `s4.shoal`; T121).
   */
  regroup?: string;
  /**
   * Sides where the place ends in open water with nothing to see there. In
   * the story the narrator says that it is too far, as at a way out that is
   * still closed (T303).
   */
  openEdges?: readonly WallDef['side'][];
  /**
   * The named zone where other adults, strangers, are gathered when the
   * place opens, and stay, loosely together (doc 11, `shrimp.adult`; T123).
   */
  gathering?: string;
  /**
   * Small groups of strangers pass along the journey, from beyond its start
   * to beyond its end (doc 11, `shrimp.traveller`; T114). Needs a journey.
   */
  travellers?: boolean;
  /** A farm pond seen through its outlet's mesh (D39). */
  pond?: PondDef;
  /** The other life's pond, from inside (T155). */
  farmPond?: FarmPondDef;
  zones?: NamedZone[];
  /** Small plants that shelter nothing, which the net tears off (doc 11, `shadow.tuft`; T333). */
  tufts?: readonly TuftDef[];
  /** Shed shells on the bed. Each is found as `thing.shedShell`. */
  shedShells?: ShedShellDef[];
  triggers?: TriggerDef[];
  /** The threats that may come here, by doc 11's "Threat" line. Only those built so far. */
  threats?: ThreatKind[];
  exits?: ExitDef[];
  light?: LightDef;
  /** Day, dusk, night and dawn turn here (doc 02, from chapter 2). */
  dayCycle?: boolean;
  /** Where the water runs short of oxygen at the end of the night (doc 18, `thinWater`; T126). Needs `dayCycle`. */
  thinWater?: readonly ThinWaterDef[];
  /**
   * Leaves drift on the surface this way, radians, their shadows sliding over
   * the bed (doc 18, `habit`; T133).
   */
  leaves?: { heading: number };
  /** Once a life, by day, an engine is heard far off (doc 18, `farEngine`; T135). Needs `dayCycle`. */
  farEngine?: boolean;
  /** Bare rock the tide covers and leaves, and the pools worn in it (doc 17, "The shore"; T220). */
  shore?: ShoreDef;
  /** Needs a `shore`, whose tide it blows with. */
  blowhole?: BlowholeDef;
  /** What only the coast after the story has. */
  coast?: CoastDef;
  /** Sea anemones, which sting what brushes them (T127). */
  anemones?: readonly AnemoneDef[];
  /** The bed is sand the shrimp can dig into, anywhere away from cover (doc 02, from chapter 2). */
  sand?: boolean;
  music?: string;
  ambience?: string;
}
