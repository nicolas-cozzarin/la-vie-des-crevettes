import type Phaser from 'phaser';
import type { StimulusKind, ThreatView } from '../core/feelings/types';
import { approach } from '../core/movement/angles';
import type { Point } from '../core/movement/collision';
import { currentAt } from '../core/movement/currents';
import { seededRandom } from '../core/random';
import { AFLOAT_BELOW, overBed } from '../core/movement/openWater';
import { carriedOn, shelterFor, type Shelter } from '../core/threat/cornered';
import { DangerMemory, type DangerMark } from '../core/threat/memory';
import { NetDust } from '../core/threat/dust';
import { Net } from '../core/threat/net';
import { NetTrail } from '../core/threat/netTrail';
import { Runners } from '../core/threat/runners';
import { dragAt, shakeAt, shakeOffset } from '../core/threat/shake';
import { ThreatDirector, type ThreatEvent, type ThreatPlayer } from '../core/threat/ThreatDirector';
import { TornGrass } from '../core/threat/tornGrass';
import { ZoneTracker } from '../core/world/zones';
import type { AreaDef } from '../data/areas/types';
import { BIRD, CORNERED, DANGER_MEMORY, FISH, HIDE, NET, SEA, THREAT, WORLD } from '../data/tuning';
import { Bird } from '../entities/Bird';
import { Hunter } from '../entities/Hunter';
import { NetFurrows } from '../entities/NetFurrows';
import { NetGrass } from '../entities/NetGrass';
import { NetRunners } from '../entities/NetRunners';
import { NetShadow } from '../entities/NetShadow';
import { NetWall } from '../entities/NetWall';
import type { CoverHandle, LoadedArea } from './AreaLoader';
import { CorneredSequence } from './CorneredSequence';
import type { Charge } from '../core/npc/close';

export interface ThreatsOptions {
  area: AreaDef;
  loaded: LoadedArea;
  bodyLengthPx: number;
  camera: Phaser.Cameras.Scene2D.Camera;
  gentle: boolean;
  reducedMotion: () => boolean;
  seed: number;
  /** Whether a trigger may fire yet. The story arms the first bird after Sense. Without it, always. */
  armed?: (id: string) => boolean;
  /** How many ambient threats may come. Without a number, any. */
  ambient?: number;
  /** A net has passed here before this visit: its marks are on the bed (T250). */
  netPassed?: boolean;
}

/**
 * The threats of one place in the scene: the director with its rules, the
 * bird, the fish or the net it shows, the cornered sequence, and the triggers that start a
 * scripted threat. The play scene feeds it the player and reads back what
 * the feelings need.
 */
export class Threats {
  readonly director: ThreatDirector;
  readonly cornered: CorneredSequence;
  private readonly memory: DangerMemory;
  private readonly bird: Bird | null;
  private readonly hunter: Hunter | null;
  private readonly netShadow: NetShadow | null;
  /** What each net leaves on the bed, and its picture (T250). */
  private readonly trail: NetTrail;
  private readonly furrows: NetFurrows | null;
  /** The wall of dust it raises, the plants it tears and the shrimp that run ahead of it (D63). */
  private readonly dust: NetDust;
  private readonly torn: TornGrass;
  private runners: Runners | null = null;
  private readonly wall: NetWall | null;
  private readonly grass: NetGrass | null;
  private readonly runnerViews: NetRunners | null;
  /** How hard the bed shakes where the player is, 0 to 1 (T331). */
  private shaking = 0;
  /** How loud the net drags along the bed, 0 to 1. */
  private dragging = 0;
  private shakeTime = 0;
  /** The net these came for. */
  private lastNet: Net | null = null;
  private readonly random: () => number;
  private readonly triggers: ZoneTracker;
  private readonly fired = new Set<string>();
  private frameEvents: ThreatEvent[] = [];

  constructor(
    scene: Phaser.Scene,
    private readonly options: ThreatsOptions,
  ) {
    const { area, loaded, bodyLengthPx } = options;
    this.director = new ThreatDirector(
      THREAT,
      BIRD,
      {
        covers: loaded.covers,
        obstacles: loaded.obstacles,
        bounds: { x: 0, y: 0, w: area.size.w, h: area.size.h },
        bl: bodyLengthPx,
      },
      seededRandom(options.seed),
      { gentle: options.gentle, kinds: area.threats ?? [], ambient: options.ambient },
      FISH,
      NET,
    );
    this.memory = new DangerMemory(DANGER_MEMORY, bodyLengthPx);
    const kinds = area.threats ?? [];
    this.bird = kinds.includes('bird') ? new Bird(scene, bodyLengthPx) : null;
    this.hunter = kinds.includes('fish') ? new Hunter(scene, bodyLengthPx) : null;
    this.netShadow = kinds.includes('net') ? new NetShadow(scene, bodyLengthPx) : null;
    this.furrows = kinds.includes('net') ? new NetFurrows(scene, bodyLengthPx) : null;
    this.trail = new NetTrail(
      { across: NET.grid.across, speed: NET.grid.speed, near: NET.trail.near },
      bodyLengthPx,
      area.size,
    );
    const net = kinds.includes('net');
    const { across, speed } = NET.grid;
    this.random = seededRandom(options.seed + 1);
    this.dust = new NetDust({ ...NET.dust, across, speed }, bodyLengthPx, area.size);
    const tufts = area.tufts ?? [];
    this.torn = new TornGrass(NET.grass, bodyLengthPx, tufts, seededRandom(1831));
    this.wall = net ? new NetWall(scene, bodyLengthPx) : null;
    this.grass = net ? new NetGrass(scene, bodyLengthPx, tufts, this.torn) : null;
    this.runnerViews = net ? new NetRunners(scene, bodyLengthPx) : null;
    if (options.netPassed && net) {
      const { x, y } = area.spawn;
      // It came from the sea.
      const way = Math.cos(this.seaward(x, y) ?? 0) > 0 ? -1 : 1;
      const lane = Net.laneFor(NET, bodyLengthPx, y, area.size.h);
      this.trail.passedBefore(lane, way);
      this.torn.passedBefore((_, at) => Math.abs(at - lane) <= (across / 2) * bodyLengthPx, way);
    }
    this.cornered = new CorneredSequence(scene, options.camera, CORNERED, options.reducedMotion);
    this.triggers = new ZoneTracker(area.triggers ?? []);
  }

  /** One step of the rules. The events are kept for the drawing at the end of the frame. */
  step(dt: number, player: ThreatPlayer): ThreatEvent[] {
    const events = this.director.step(dt, player);
    this.carryFish(dt);
    this.frameEvents.push(...events);
    this.memory.step(dt, events, this.director.standing);
    if (this.wall) this.stepNet(dt, player);
    return events;
  }

  /** What the net does to the place, on each step (D63): the shaking, the dust, the plants, the shrimp before it. */
  private stepNet(dt: number, player: Point): void {
    const { director } = this;
    const { net } = director;
    const bl = this.options.bodyLengthPx;
    const isCue = director.kind === 'net' && director.stage === 'cue';
    const cue = isCue ? director.stageTime / director.stageLength : null;
    const shake = shakeAt(NET.shake, bl, { net, cue }, player.x, player.y);
    this.shaking += (shake - this.shaking) * approach(dt, NET.shake.ease);
    const drag = dragAt(NET.shake, bl, net, player.x, player.y);
    this.dragging += (drag - this.dragging) * approach(dt, NET.shake.ease);
    if (!net && this.dragging < 0.001) this.dragging = 0;
    this.shakeTime += dt;
    this.dust.step(dt, net);
    this.torn.step(dt, net);
    if (net && net !== this.lastNet) {
      this.runners = new Runners(
        NET.runners,
        bl,
        net,
        NET.grid.across,
        player,
        this.random,
        director.gentle,
      );
    }
    this.lastNet = net;
    if (!this.runners) return;
    const view = this.options.camera.worldView;
    // A body's length beyond the view still counts as in it.
    this.runners.step(
      dt,
      (x, y) => this.dust.seen(x, y),
      (x, y) => x > view.x - bl && x < view.right + bl && y > view.y - bl && y < view.bottom + bl,
    );
    if (this.runners.done) this.runners = null;
  }

  /** How much of a shrimp at (x, y) shows through the net's dust: 1 all, 0 none (T330). */
  seen(x: number, y: number): number {
    return this.dust.seen(x, y);
  }

  /** How hard the bed shakes under the player, 0 to 1. */
  get shake(): number {
    return this.shaking;
  }

  /** How loud the net drags along the bed, 0 to 1. */
  get drag(): number {
    return this.dragging;
  }

  /** Where the shaking pushes the view to, in design pixels. Nowhere with reduced motion. */
  get viewShake(): Point {
    if (this.shaking < 0.01 || this.options.reducedMotion()) return { x: 0, y: 0 };
    return shakeOffset(NET.shake, this.shakeTime, this.shaking);
  }

  /**
   * Over open water the current carries the fish as it carries the shrimp:
   * neither sees a bed to hold its place by (T321).
   */
  private carryFish(dt: number): void {
    const { area } = this.options;
    const fish = this.director.fish;
    if (!fish || overBed(area.bed, fish.x, fish.y) >= AFLOAT_BELOW) return;
    const water = currentAt(area.currents ?? [], fish.x, fish.y);
    fish.carry(water.vx * dt, water.vy * dt);
  }

  /**
   * The player walked to (x, y): a trigger may start a scripted threat. A
   * trigger armed while the player is already inside it fires at once.
   */
  enter(x: number, y: number): void {
    const { entered } = this.triggers.update(x, y);
    const defs = this.options.area.triggers ?? [];
    const armed = this.options.armed ?? (() => true);
    for (const id of new Set([...entered, ...this.triggers.current])) {
      const def = defs.find((one) => one.id === id);
      if (!def || !armed(id)) continue;
      if (this.fired.has(id) && (def.once || !entered.includes(id))) continue;
      this.fired.add(id);
      // The first bird is the lesson: it comes from the north-east, and notices half as much.
      if (id === 'bird.first') {
        const from = WORLD.mirror ? Math.PI - BIRD.firstFrom : BIRD.firstFrom;
        this.director.request('bird', true, from);
      }
      // The fish that follows the shoal down the channel comes from upstream (T115). In the
      // blue it comes from the side, or she would be gone before it reached her (T321).
      if (id.startsWith('fish.')) {
        const water = currentAt(this.options.area.currents ?? [], x, y);
        const still = water.vx === 0 && water.vy === 0;
        // Aside, it comes from where there is the more water.
        const side = y < this.options.area.size.h / 2 === water.vx > 0 ? 1 : -1;
        const from =
          def.from === 'aside'
            ? Math.atan2(water.vy, water.vx) + side * SEA.fishAside
            : Math.atan2(-water.vy, -water.vx);
        this.director.request('fish', false, still ? null : from);
      }
      // The net comes from the sea, the way the shoal's journey leads (doc 11, "Chapter 4").
      if (id === 'net') this.director.request('net', false, this.seaward(x, y));
    }
  }

  /** The debug key: this place's threat now, whatever the gap. */
  callThreat(x: number, y: number): void {
    const kind = this.options.area.threats?.[0];
    if (kind) this.director.request(kind, false, kind === 'net' ? this.seaward(x, y) : null, true);
  }

  /** The way from (x, y) toward the end of the shoal's journey, the sea, if the place has one. */
  private seaward(x: number, y: number): number | null {
    const journey = this.options.area.journey ?? [];
    const end = journey[journey.length - 1];
    return end ? Math.atan2(end.y - y, end.x - x) : null;
  }

  /** The story's dawn fish, coming from the way given: it starts as soon as it may. */
  dawnFish(from: number): void {
    this.director.request('fish', false, from);
  }

  /** Where the danger is: the bird's feet, or its shadow. */
  get danger(): Point {
    return this.director.predator;
  }

  /** Where danger was a short while ago (doc 10, "Danger memory"). */
  get marks(): readonly DangerMark[] {
    return this.memory.marks;
  }

  /** A threat's cue is under way: other shrimp freeze. */
  get cue(): boolean {
    return this.director.stage === 'cue';
  }

  /** A threat is about, from its first sign until it leaves: the eyes follow it (T145). */
  get about(): boolean {
    const stage = this.director.stage;
    return stage !== 'idle' && stage !== 'release';
  }

  /** The fish charging now: where its head is and where it is going (T105). */
  get charging(): Charge | null {
    const fish = this.director.fish;
    return fish?.phase === 'charge' ? { head: fish.head, heading: fish.heading } : null;
  }

  /** The fish while its visit can be seen, or null: the view draws back for it (T318). */
  get fishAbout(): Point | null {
    const { fish, stage } = this.director;
    return fish && (stage === 'presence' || stage === 'chase') ? { x: fish.x, y: fish.y } : null;
  }

  /** Where the fish rushes over the bed, fast enough to stir it, or null (T318). */
  get rushing(): Point | null {
    const fish = this.director.fish;
    return fish && fish.speed >= FISH.wash ? { x: fish.x, y: fish.y } : null;
  }

  /** Where a shrimp at (x, y) flees from: across the net's lane, or from the predator. */
  fleeFrom(x: number, y: number): Point {
    return this.director.fleeFrom(x, y);
  }

  /** What a shrimp at (x, y) feels for as long as it lasts: the engine growing, the grid. */
  ongoing(x: number, y: number, dt: number) {
    return this.director.ongoing(x, y, dt);
  }

  /** Whether a shrimp at (x, y) has come upon the marks of a net that has gone (T250). */
  onNetMarks(x: number, y: number): boolean {
    return this.director.stage === 'idle' && this.trail.isOn(x, y);
  }

  /** Whether (x, y) is under the net's grid. */
  underGrid(x: number, y: number): boolean {
    return this.director.net?.isUnder(x, y) === true;
  }

  view(x: number, y: number, isPlayer: boolean): ThreatView | null {
    return this.director.view(x, y, isPlayer);
  }

  felt(id: string, x: number, y: number): StimulusKind[] {
    return this.director.felt(id, x, y);
  }

  /** Where the player wakes after being cornered: under one of these, or further on in open water. */
  shelter(from: Point, covers: readonly CoverHandle[]): Shelter<CoverHandle> {
    const { bed, journey } = this.options.area;
    if (journey && overBed(bed, from.x, from.y) < AFLOAT_BELOW) {
      return {
        cover: null,
        ...carriedOn(journey, from, SEA.carriedOn * this.options.bodyLengthPx),
      };
    }
    return shelterFor(
      from,
      this.director.predator,
      covers,
      CORNERED.away * this.options.bodyLengthPx,
      HIDE.tuck,
      this.options.area.spawn,
    );
  }

  /** Draws the bird, the fish or the net from this frame's events. `her` is where the player is. */
  draw(dt: number, her: Point): void {
    this.bird?.update(dt, this.director, this.director.fish ? [] : this.frameEvents);
    this.hunter?.update(dt, this.director);
    const view = this.options.camera.worldView;
    const still = this.options.reducedMotion();
    this.netShadow?.update(dt, this.director, view, this.shaking, still);
    this.wall?.update(dt, this.dust, this.director.net, view, her, still);
    this.grass?.update(dt, this.director.net, this.dust, view, still);
    this.runnerViews?.update(this.runners);
    if (this.furrows) {
      this.trail.step(dt, this.director.net);
      this.furrows.update(this.trail);
    }
    this.frameEvents = [];
  }

  get snapshot() {
    const net = this.netShadow;
    return {
      ...this.director.snapshot,
      cornered: this.cornered.running,
      dust: this.wall?.count ?? 0,
      shake: this.shaking,
      runners: (this.runners?.list ?? []).map(({ x, y, seen }) => ({ x, y, seen })),
      torn: this.torn.torn.filter(Boolean).length,
      throb: net?.throb ?? 0,
      marks: this.marks.map(({ id, x, y }) => ({ id, x, y })),
      netPasses: this.trail.passes.map((pass) => ({ ...pass })),
    };
  }

  destroy(): void {
    this.bird?.destroy();
    this.hunter?.destroy();
    this.netShadow?.destroy();
    this.wall?.destroy();
    this.grass?.destroy();
    this.runnerViews?.destroy();
    this.furrows?.destroy();
    this.cornered.destroy();
  }
}
