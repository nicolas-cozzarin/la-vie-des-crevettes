import type Phaser from 'phaser';
import { IMAGE_SCALE } from '../art/fit';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import { FarCall } from '../core/coast/farCall';
import { Plunge } from '../core/coast/plunge';
import { SandCrab } from '../core/coast/sandCrab';
import { outFrom, Sleeper } from '../core/coast/sleeper';
import { surfAt, surfShare, type SurfNow } from '../core/coast/surf';
import { wellPush } from '../core/coast/well';
import type { Obstacle, Point } from '../core/movement/collision';
import type { Current } from '../core/movement/currents';
import { isClear } from '../core/npc/steer';
import { seededRandom, seedOf } from '../core/random';
import { inRect } from '../core/world/zones';
import type { AreaDef, CoastDef, Zone } from '../data/areas/types';
import {
  ARM,
  FAR_CALL,
  WELL,
  CUCUMBER,
  GARDENER,
  PARROTFISH,
  PLUNGE,
  SAND_CRAB,
  SURF,
  TURTLE_ASLEEP,
} from '../data/tuning';
import type { LoadedArea, ViewRect } from './AreaLoader';
import { Froth } from './Froth';
import { BubbleView, CavesView, CucumberView } from './BoulderLife';
import { WellView } from './EdgeLife';
import { DenView, GardenerView, leanSpines, LobsterView, seen } from './ReefLife';

/** What the coast's own animals need to know on a frame. */
export interface CoastAround {
  /** `tucked`: in a hole or under a ledge. */
  player: Point & { radiusPx: number; tucked: boolean };
  /** The other shrimp. */
  others: readonly Point[];
  /** From dusk to dawn. */
  dark: boolean;
  /** A hunter is about. */
  hunted: boolean;
  /** Gentle mode: no arm comes. */
  gentle: boolean;
  view: ViewRect;
}

/** What they did to the player on it. */
export interface CoastDid {
  /** The pelican struck the water, this many BL away. */
  plunged: number | null;
  /** A wave begins to run in, on a beach this many BL away. */
  wave: number | null;
  /** Where the player must be moved to: out from under an animal at rest. */
  moved: Point | null;
  /** What pushes the player, in pixels a second: a bump, or its own jump from a touch. */
  push: Point;
  /** The gardener fish bumped it. */
  bumped: boolean;
  /** The octopus's arm touched it. */
  touched: boolean;
  /** A lobster began to rasp, this many BL away. */
  rasped: number | null;
  /** The long call sounded, over the deep. */
  called: boolean;
  /** Animals that move, now close enough to be known, as discoveries. */
  met: readonly string[];
}

interface LiveCrab {
  rule: SandCrab;
  x: number;
  y: number;
  turn: number;
  body: Phaser.GameObjects.Image;
  feathers: Phaser.GameObjects.Image;
}

/** Pixels the surf's lace is laid past each side of the view, which moves on before it is drawn. */
const ASIDE = 80;
/** Bands the surf's pull is given in, from the beach out. */
const BANDS = 5;

/**
 * What lives on the coast after the story and nowhere else (doc 17): the
 * surf, the sand crabs in it, the turtle's hollow and the pelican (T225), and
 * those of the reef and the boulders, drawn in `ReefLife.ts` (T226 to T228)
 * and `BoulderLife.ts` (T230 to T232). It draws them and steps their rules, which are in `src/core/coast/`. It tells
 * the play scene what they did to the player, and changes nothing itself.
 */
export class CoastLife {
  private readonly surf: SurfView | null;
  private readonly crabs: LiveCrab[];
  private readonly turtle: TurtleAsleep | null;
  private readonly pelican: PelicanView | null;
  private readonly gardeners: GardenerView[];
  private readonly dens: DenView[];
  private readonly lobsters: LobsterView[];
  private readonly spines: LoadedArea['covers'];
  private readonly caves: CavesView | null;
  private readonly cucumbers: CucumberView[];
  private readonly bubbles: BubbleView[];
  private readonly wells: WellView[];
  private readonly farCall = new FarCall(FAR_CALL, Math.random);
  private now: SurfNow = surfAt(0, SURF);
  private seconds = 0;

  constructor(
    scene: Phaser.Scene,
    { area, covers }: Pick<LoadedArea, 'area' | 'covers'>,
    private readonly coast: CoastDef,
    private readonly bl: number,
    dark: boolean,
  ) {
    this.wells = (coast.wells ?? []).map((well) => new WellView(scene, well, bl));
    this.surf = coast.surf ? new SurfView(scene, area, coast.surf, bl) : null;
    const random = seededRandom(seedOf(`${area.id}.sandCrabs`));
    this.crabs = (coast.sandCrabs ?? []).map(({ x, y }) => {
      const image = (name: string) =>
        scene.add
          .image(x, y, ensureTexture(scene, name))
          .setDepth(DEPTH.groundObjects + 2)
          .setVisible(false);
      return {
        rule: new SandCrab(SAND_CRAB),
        x,
        y,
        // They face the sea, to sift what drains past them.
        turn: Math.PI / 2 + (random() - 0.5) * 0.7,
        feathers: image('cove.sandCrab.feathers'),
        body: image('cove.sandCrab'),
      };
    });
    this.turtle = coast.turtleHollow ? new TurtleAsleep(scene, coast.turtleHollow, bl, dark) : null;
    this.pelican = coast.pelican ? new PelicanView(scene, area, coast.pelican, bl) : null;
    this.gardeners = (coast.gardeners ?? []).map(
      (lawn) => new GardenerView(scene, lawn, bl, random),
    );
    this.dens = (coast.dens ?? []).map((den) => new DenView(scene, den, bl));
    this.lobsters = (coast.lobsters ?? []).map((one) => new LobsterView(scene, one, bl));
    this.spines = covers.filter((cover) => cover.def.image === 'reef.longSpines');
    this.caves = coast.caves ? new CavesView(scene, coast.caves, bl) : null;
    this.cucumbers = (coast.cucumbers ?? []).map((round) => new CucumberView(scene, round, bl));
    this.bubbles = (coast.bubbles ?? []).map((one) => new BubbleView(scene, one, bl, dark));
  }

  update(dt: number, around: CoastAround): CoastDid {
    this.seconds += dt;
    const before = this.now.part;
    this.now = surfAt(this.seconds, SURF);
    const runsIn = this.now.part === 'in' && before !== 'in';
    this.surf?.update(this.now, around.view);
    this.stepCrabs(dt, around);
    const { player, dark, view } = around;
    this.caves?.update(dt, player, dark, view);
    // Out from under the turtle, or from over a sea cucumber, or off a sleeping fish.
    let moved = this.turtle?.update(dt, around) ?? null;
    for (const one of this.cucumbers) moved = one.update(dt, player, view) ?? moved;
    for (const one of this.bubbles) moved = one.update(dt, player, dark, view) ?? moved;
    const reef = this.stepReef(dt, around);
    const { wells = [], farCall } = this.coast;
    for (const one of this.wells) one.update(dt, view);
    const swell = wellPush(wells, player.x, player.y, WELL.strong * this.bl);
    return {
      ...reef,
      push: { x: reef.push.x + swell.x, y: reef.push.y + swell.y },
      called: farCall !== undefined && this.farCall.step(dt, inRect(player.x, player.y, farCall)),
      moved,
      wave: runsIn ? (this.surf?.away(player.y) ?? null) : null,
      plunged: this.pelican?.update(dt, around) ?? null,
      met: [...reef.met, ...this.metAmongBoulders(player)],
    };
  }

  /** How far under a great rock the player is, 0 in the open to 1 (T230). */
  get underRock(): number {
    return this.caves?.dark ?? 0;
  }

  private metAmongBoulders(player: Point): string[] {
    const near = (at: Point, by: number) =>
      Math.hypot(at.x - player.x, at.y - player.y) <= by * this.bl;
    const met: string[] = [];
    if (this.cucumbers.some(({ rule }) => near(rule, CUCUMBER.met))) {
      met.push('creature.seaCucumber');
    }
    if (this.bubbles.some(({ rule, at }) => rule.here && near(at, PARROTFISH.met))) {
      met.push('creature.parrotfish');
    }
    return met;
  }

  /** The gardeners, the octopuses and the lobsters, and what they do to the player between them. */
  private stepReef(dt: number, { player, hunted, gentle, view }: CoastAround) {
    const push = { x: 0, y: 0 };
    const met: string[] = [];
    const near = (at: Point, by: number) =>
      Math.hypot(at.x - player.x, at.y - player.y) <= by * this.bl;
    let bumped = false;
    let touched = false;
    let rasped: number | null = null;
    for (const gardener of this.gardeners) {
      bumped = gardener.update(dt, player, view) || bumped;
      push.x += gardener.rule.push.x;
      push.y += gardener.rule.push.y;
      if (near(gardener.rule, GARDENER.met)) met.push('creature.gardener');
    }
    for (const den of this.dens) {
      touched = den.update(dt, player, gentle, view) || touched;
      push.x += den.push.x;
      push.y += den.push.y;
      if (den.rule.part !== 'home' && near(den.rule.tip, ARM.met)) met.push('creature.arm');
    }
    for (const lobster of this.lobsters) {
      rasped = lobster.update(dt, player, hunted, view) ?? rasped;
    }
    leanSpines(this.spines, player, this.bl);
    return { push, bumped, touched, rasped, met };
  }

  /** What there is to see now. For the browser test. */
  get snapshot() {
    return {
      surf: this.now.part,
      crabs: {
        out: this.crabs.filter((crab) => crab.rule.dug < 0.5).length,
        sifting: this.crabs.filter((crab) => crab.rule.feathers > 0.5).length,
      },
      turtle: this.turtle?.rule.here ?? null,
      pelican: this.pelican?.rule.part ?? null,
      gardeners: this.gardeners.map(({ rule }) => rule.part),
      arms: this.dens.map(({ rule }) => rule.part),
      rasping: this.lobsters.some(({ rule }) => rule.rasping !== null),
      underRock: this.underRock,
      cucumbers: this.cucumbers.map(({ rule }) => ({ x: rule.x, y: rule.y })),
      bubbles: this.bubbles.map(({ rule }) => rule.here),
    };
  }

  private stepCrabs(dt: number, { player, others, view }: CoastAround): void {
    const { bl } = this;
    for (const crab of this.crabs) {
      const { rule, body, feathers } = crab;
      const inView = seen(crab, bl * 2, view);
      let gap = Infinity;
      if (inView) {
        for (const one of [player, ...others]) {
          gap = Math.min(gap, Math.hypot(one.x - crab.x, one.y - crab.y) / bl);
        }
      }
      rule.step(dt, this.now.part, gap);
      body.setVisible(inView);
      feathers.setVisible(inView && rule.feathers > 0);
      if (!inView) continue;
      const y = crab.y - rule.rode * SAND_CRAB.ride * bl;
      // Rolled a little by the wave while it is out of the sand.
      const roll = (1 - rule.dug) * 0.3 * Math.sin(this.seconds * 5 + crab.x);
      const width = SAND_CRAB.width * bl * (1 - 0.12 * rule.dug);
      body
        .setPosition(crab.x, y)
        .setRotation(crab.turn + roll)
        .setDisplaySize(width, (width * body.frame.height) / body.frame.width)
        .setAlpha(1 - 0.86 * rule.dug);
      const plume = SAND_CRAB.width * 1.05 * bl;
      feathers
        .setPosition(
          crab.x + Math.cos(crab.turn) * plume * 0.4,
          y + Math.sin(crab.turn) * plume * 0.4,
        )
        .setRotation(crab.turn + 0.06 * Math.sin(this.seconds * 3 + crab.x))
        .setDisplaySize(plume * (0.4 + 0.6 * rule.feathers), plume * rule.feathers)
        .setAlpha(rule.feathers);
    }
  }
}

/** The waves that run up the beach: how they pull, and the lace of their front. */
class SurfView {
  /** The water's pull, in bands that weaken from the beach out. Everything in the water feels them. */
  private readonly bands: { now: Current; share: number }[];
  private readonly front: Phaser.GameObjects.TileSprite;
  private readonly left: Phaser.GameObjects.TileSprite;

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly zone: Zone,
    private readonly bl: number,
  ) {
    const h = zone.h / BANDS;
    this.bands = Array.from({ length: BANDS }, (_, index) => ({
      now: { zone: { x: zone.x, y: zone.y + index * h, w: zone.w, h }, vx: 0, vy: 0 },
      share: surfShare((index + 0.5) * h, zone.h),
    }));
    area.currents?.push(...this.bands.map((band) => band.now));
    const lace = () =>
      scene.add
        .tileSprite(0, 0, 1, 1, ensureTexture(scene, 'fx.surf'))
        .setOrigin(0)
        .setTileScale(SURF.lace / IMAGE_SCALE)
        .setDepth(DEPTH.surfaceLight - 1)
        .setVisible(false);
    this.front = lace();
    this.left = lace();
  }

  update(surf: SurfNow, view: ViewRect): void {
    for (const { now, share } of this.bands) now.vy = -surf.speed * share * this.bl;
    const { y, h } = this.zone;
    const { part, along } = surf;
    const far = h * SURF.breaks;
    const eased = 1 - Math.pow(1 - along, 2);
    const at = part === 'in' ? far * (1 - eased) : part === 'out' ? far * 0.55 * along * along : 0;
    const strong = part === 'in' ? Math.min(1, along * 4) : part === 'out' ? 1 - along : 1;
    this.lay(this.front, view, y + at, part === 'waits' ? 0 : strong * 0.85, 0);
    // What the wave leaves on the sand, thinning where it stood.
    const thin = part === 'stands' ? along * 0.4 : part === 'out' ? 0.4 * (1 - along) : 0;
    this.lay(this.left, view, y + 26, thin, 400);
  }

  /** BL from the beach to this height. */
  away(y: number): number {
    return Math.max(0, y - this.zone.y) / this.bl;
  }

  private lay(
    lace: Phaser.GameObjects.TileSprite,
    view: ViewRect,
    y: number,
    alpha: number,
    shift: number,
  ): void {
    const scale = SURF.lace / IMAGE_SCALE;
    const tall = lace.frame.height * scale;
    // Its leading edge is a little way down the picture.
    const top = y - 46 * scale;
    const shows = alpha > 0 && top < view.y + view.h && top + tall > view.y;
    lace.setVisible(shows);
    if (!shows) return;
    lace
      .setPosition(view.x - ASIDE, top)
      .setSize(view.w + 2 * ASIDE, tall)
      .setTilePosition((view.x - ASIDE + shift) / scale, 0)
      .setAlpha(alpha);
  }
}

/** The turtle in its hollow from dusk to dawn. It breathes, and nothing wakes it. */
class TurtleAsleep {
  readonly rule: Sleeper;
  private readonly image: Phaser.GameObjects.Image;
  private readonly width: number;
  private time = 0;

  constructor(
    scene: Phaser.Scene,
    private readonly at: { x: number; y: number; heading: number },
    private readonly bl: number,
    dark: boolean,
  ) {
    this.rule = new Sleeper(dark);
    this.width = TURTLE_ASLEEP.width * bl;
    this.image = scene.add
      .image(at.x, at.y, ensureTexture(scene, 'cove.turtleAsleep'))
      .setRotation(at.heading)
      .setDepth(DEPTH.midWater + 1);
  }

  /** Returns where the player must be moved to, out from under it. */
  update(dt: number, { player, dark, view }: CoastAround): Point | null {
    this.time += dt;
    this.rule.step(dark, seen(this.at, this.width / 2, view));
    this.image.setVisible(this.rule.here);
    if (!this.rule.here) return null;
    // One slow breath after another lifts its shell a little.
    const width =
      this.width * (1 + 0.006 * Math.sin((this.time / TURTLE_ASLEEP.breath) * 2 * Math.PI));
    const frame = this.image.frame;
    this.image.setDisplaySize(width, (width * frame.height) / frame.width);
    const { long, wide } = TURTLE_ASLEEP.body;
    const body = { ...this.at, long: long * this.bl, wide: wide * this.bl };
    return outFrom(body, player, player.radiusPx);
  }
}

/** The pelican: its shadow closing on the water, the strike, and its shadow going off. */
class PelicanView {
  readonly rule: Plunge;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly froth: Froth;
  private heading = 0;
  private readonly solid: readonly Obstacle[];
  private readonly random: () => number;

  constructor(
    scene: Phaser.Scene,
    area: AreaDef,
    private readonly over: Zone,
    private readonly bl: number,
  ) {
    this.solid = [...area.obstacles, ...(area.blocks ?? [])];
    this.random = seededRandom(Date.now() >>> 0);
    this.rule = new Plunge(PLUNGE, this.random);
    this.shadow = scene.add
      .image(0, 0, ensureTexture(scene, 'pelican.shadow'))
      .setDepth(DEPTH.surfaceLight - 2)
      .setVisible(false);
    this.froth = new Froth(scene, PLUNGE.froth);
  }

  /** Returns how far from the player it struck, in BL, on the frame it strikes. */
  update(dt: number, { player, dark }: CoastAround): number | null {
    const before = this.rule.part;
    const struck = this.rule.step(
      dt,
      player,
      this.bl,
      !dark,
      (x, y) => inRect(x, y, this.over) && isClear(x, y, this.bl, this.solid, null),
    );
    const { part, along, at } = this.rule;
    if (part === 'falling' && before === 'away') this.heading = this.random() * Math.PI * 2;
    this.froth.draw(at, part === 'burst' ? along : null, this.bl);
    this.shadow.setVisible(part === 'falling' || (part === 'burst' && along > 0.4));
    if (this.shadow.visible) {
      // It comes in from behind its strike, and goes on past it.
      const off = part === 'falling' ? -(1 - along) : (along - 0.4) / 0.6;
      const far = off * PLUNGE.glide * this.bl;
      const high = Math.abs(off);
      const width = PLUNGE.shadow * this.bl * (1 + 0.7 * high);
      const frame = this.shadow.frame;
      this.shadow
        .setPosition(at.x + Math.cos(this.heading) * far, at.y + Math.sin(this.heading) * far)
        .setRotation(this.heading)
        .setDisplaySize(width, (width * frame.height) / frame.width)
        .setAlpha(0.42 * (1 - 0.8 * high) * (part === 'falling' ? 1 : 1 - high));
    }
    return struck ? Math.hypot(at.x - player.x, at.y - player.y) / this.bl : null;
  }
}
