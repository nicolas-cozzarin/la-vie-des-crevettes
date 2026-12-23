import type Phaser from 'phaser';
import { MOOD_EXPRESSIONS, STAGE_LOOKS, withConditions } from '../art/expressions';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { OtherShrimp } from '../core/activity/Activity';
import { changedCrowd, type PondChange } from '../core/farm/changes';
import { Crowding, PondCrowd, swims, type PondFloor, type Stranger } from '../core/farm/pondCrowd';
import { Scrape } from '../core/farm/scrape';
import type { BondStage } from '../core/feelings/types';
import type { MotionMode } from '../core/movement/ShrimpMotion';
import { seededRandom, seedOf } from '../core/random';
import type { AreaDef, FarmPondDef } from '../data/areas/types';
import { FARM } from '../data/tuning';
import { ShrimpRig } from '../entities/ShrimpRig';
import { ShrimpFrames } from './ShrimpFrames';

/**
 * How the strangers' antennae are, short and broken in several ways (D50;
 * GAMBERONI2026): BL of the right one, and the left one's share of it. The
 * player's own are 1.25 BL and whole.
 */
const ANTENNAE = [
  { antennaLength: 0.52, leftAntennaFactor: 0.45 },
  { antennaLength: 0.3, leftAntennaFactor: 1.5 },
  { antennaLength: 0.4, leftAntennaFactor: 0.25 },
] as const;
/** Their bodies, turned dark on the dark liner, from the darkest to the least. */
const DARKEST = [0x86, 0x91, 0x7c] as const;
const LEAST = [0x9f, 0xaa, 0x94] as const;
/** The green water between: what a far body's colour goes toward. */
const WATER = [0x7c, 0x8c, 0x66] as const;
/** From this many BL the water begins to hide them, and how much of one shows at `seen` BL. */
const CLEAR = 1.2;
const FAR_ALPHA = 0.3;
/** Seconds one takes to change from its pictures to its parts, and back. */
const CHANGE = 0.25;
/** Those swimming over the others: how much larger, and their shadow on them. */
const ABOVE = { size: 1.12, alpha: 0.95, shadow: { x: 0.16, y: 0.22, alpha: 0.3 } };
/** A wheel's picture is 640 by 360; drawn this many BL along the water's way. */
const WHEEL_LENGTH = 13;
/** How much of a wheel shows through the water, and how fast its paddles come round. */
const WHEEL_ALPHA = 0.55;
const WHEEL_TURNS = 2.2;
/** Seconds a stranger flinches after it has bumped the shrimp, or been met by its flip. */
const FLINCH = 0.35;
const STILL_FEEL = MOOD_EXPRESSIONS.calm;
/**
 * The sand over a stranger dug in (D51): the picture's width in BL, where
 * the body's own point is along it, and the seconds it takes to dig in or out.
 */
const DUG = { width: 1.34, at: 0.7, time: 0.9 };
/** Stranger ids begin so: a greeting with one bonds nobody. */
export const STRANGER = 'stranger.';

interface Drawn {
  rig: ShrimpRig;
  /** Who it draws now, or null while it waits. */
  who: Stranger | null;
  /** 0 to 1: how far it has come in, or gone out. */
  shown: number;
  leaving: boolean;
}

/** One drawn from the pictures. */
interface Pictured {
  image: Phaser.GameObjects.Image;
  shadow: Phaser.GameObjects.Image | null;
  shown: number;
  /** Seconds into what it is doing, each its own. */
  time: number;
}

/** The sand over one dug in: 0 to 1, how far. */
interface Mound {
  image: Phaser.GameObjects.Image;
  shown: number;
}

interface Wheel {
  x: number;
  y: number;
  a: Phaser.GameObjects.Image;
  b: Phaser.GameObjects.Image;
}

interface Bubble {
  image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  way: number;
  age: number;
  life: number;
  size: number;
}

/** A colour from one to another, as one number. */
function between(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  share: number,
): number {
  const at = (index: 0 | 1 | 2) => Math.round(from[index] + (to[index] - from[index]) * share);
  return (at(0) << 16) | (at(1) << 8) | at(2);
}

/** A number from 0 to 1 that is this stranger's own. */
function own(one: Stranger, salt: number): number {
  const mixed = Math.imul((one.cell + 7919 * salt) | 0, 2654435761) >>> 0;
  return mixed / 4294967296;
}

/** Which of `ANTENNAE` it has. */
function lookOf(one: Stranger): number {
  return Math.floor(own(one, 1) * ANTENNAE.length) % ANTENNAE.length;
}

/** Its body's colour, `far` of the way into the green water. */
function tintOf(one: Stranger, far: number): number {
  const share = own(one, 2);
  const body = [0, 1, 2].map(
    (index) => (DARKEST[index] ?? 0) + ((LEAST[index] ?? 0) - (DARKEST[index] ?? 0)) * share,
  ) as [number, number, number];
  return between(body, WATER, far * 0.7);
}

/**
 * The other life's pond from inside (doc 18, level 4; T155, T193): the
 * strangers round the view, the nearest drawn part by part and the rest from
 * pictures of the same body, some swimming over the others; whether the
 * shrimp is crowded; the paddle wheels churning at the surface, and the one
 * whose water can be breathed on the thin night; and Hide scraping the
 * liner. Built only for the farm pond.
 */
export class FarmPond {
  readonly crowd: PondCrowd;
  readonly scrape = new Scrape(FARM.pond.scrape);
  private readonly crowding = new Crowding(FARM.pond.crowded);
  private readonly rigs: Drawn[] = [];
  private readonly frames: ShrimpFrames;
  private readonly pictured = new Map<Stranger, Pictured>();
  /** Pictures let go, to be used again. */
  private readonly spare: Phaser.GameObjects.Image[] = [];
  private readonly mounds = new Map<Stranger, Mound>();
  private readonly wheels: Wheel[] = [];
  /** The wheel the shrimp is drawn to on the thin night, or null. */
  private calling: Wheel | null = null;
  private readonly bubbles: Bubble[] = [];
  private readonly random = seededRandom(1931);
  private readonly flinch = new Map<string, number>();
  private time = 0;
  private sinceBump = Infinity;
  private shove = { x: 0, y: 0 };
  /** On the last step: crowded, and how many were within reach. */
  crowded = false;
  close = 0;
  /** The water is thin now (T156). */
  private thin = false;
  /** Where the shrimp was on the last step. */
  private last: { x: number; y: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly area: AreaDef & { farmPond: FarmPondDef },
    private readonly bl: number,
    /** What has changed in "Another pond" (D51). */
    private readonly changes: readonly PondChange[] = [],
  ) {
    this.crowd = new PondCrowd(
      changedCrowd(FARM.pond.crowd, changes, FARM.changed.crowd),
      this.floor,
      bl,
      seedOf(`${area.id}:strangers`),
      (area.cover ?? []).filter((cover) => cover.kind === 'sheet'),
    );
    this.frames = new ShrimpFrames(
      scene,
      'farm.pond.others',
      ANTENNAE.map((antennae) => ({ ...STAGE_LOOKS.subAdult, ...antennae })),
    );
    for (let index = 0; index < FARM.pond.rigs.count; index++) {
      const rig = new ShrimpRig(scene, bl, DEPTH.bedAnimals - 0.5, STAGE_LOOKS.subAdult);
      rig.setVisible(false);
      this.rigs.push({ rig, who: null, shown: 0, leaving: false });
    }
    for (const wheel of area.farmPond.wheels) this.addWheel(wheel.x, wheel.y, wheel.heading);
    const bubble = ensureTexture(scene, 'fx.bubble');
    const count = this.stirred ? FARM.changed.air.bubbles : FARM.pond.air.count;
    for (let index = 0; index < count; index++) {
      const image = scene.add
        .image(0, 0, bubble)
        .setDepth(DEPTH.midWater + 2)
        .setVisible(false);
      this.bubbles.push({ image, x: 0, y: 0, way: 0, age: 0, life: 0, size: 0 });
    }
  }

  /** The wheels stir the water everywhere, and bubbles go through all of it (D51). */
  private get stirred(): boolean {
    return this.changes.includes('air');
  }

  /** The pond's floor, inside its banks. */
  private get floor(): PondFloor {
    const { area } = this;
    const bank = Math.max(0, ...(area.walls ?? []).map((wall) => wall.depth));
    return { x: bank, y: bank, w: area.size.w - bank * 2, h: area.size.h - bank * 2 };
  }

  private addWheel(x: number, y: number, heading: number): Wheel {
    const { scene, bl } = this;
    const key = ensureTexture(scene, 'farm.pond.wheel');
    const width = WHEEL_LENGTH * bl;
    const make = () =>
      scene.add
        .image(x, y, key)
        .setDisplaySize(width, (width * 360) / 640)
        .setRotation(heading)
        .setDepth(DEPTH.surfaceLight - 1);
    // The second, a little on along the way the paddles go: crossfaded, the paddles seem to pass.
    const step = 0.25 * bl;
    const wheel = {
      x,
      y,
      a: make(),
      b: make().setPosition(x + Math.cos(heading) * step, y + Math.sin(heading) * step),
    };
    this.wheels.push(wheel);
    return wheel;
  }

  /**
   * The thin night (T192): a wheel turns somewhere, and what it churns drifts
   * out to the shrimp. The nearest, when one is near; else one turns a
   * little way off, out of sight, wherever the banks leave the most room.
   */
  callAir(at: { x: number; y: number; heading: number }): void {
    if (this.calling) return;
    const t = FARM.pond.air;
    const away = (wheel: { x: number; y: number }) => Math.hypot(wheel.x - at.x, wheel.y - at.y);
    const nearest = [...this.wheels].sort((a, b) => away(a) - away(b))[0];
    if (nearest && away(nearest) <= t.near * this.bl) {
      this.calling = nearest;
      return;
    }
    const f = this.floor;
    const place = (turn: number) => ({
      x: at.x + Math.cos(at.heading + turn) * t.away * this.bl,
      y: at.y + Math.sin(at.heading + turn) * t.away * this.bl,
    });
    const room = (one: { x: number; y: number }) =>
      Math.min(one.x - f.x, f.x + f.w - one.x, one.y - f.y, f.y + f.h - one.y);
    const ways = [1.3, -1.3, 0.7, -0.7, 2.1, -2.1, 0, Math.PI].map(place);
    const spot =
      ways.find((one) => room(one) >= t.room * this.bl) ??
      ways.sort((a, b) => room(b) - room(a))[0] ??
      at;
    // Its paddles push the water toward the shrimp.
    this.calling = this.addWheel(spot.x, spot.y, Math.atan2(at.y - spot.y, at.x - spot.x));
  }

  /** The wheel the shrimp is drawn to on the thin night, or null. */
  get air(): { x: number; y: number } | null {
    return this.calling && { x: this.calling.x, y: this.calling.y };
  }

  /** The night is over: nothing draws the shrimp to a wheel any more. */
  endAir(): void {
    this.calling = null;
  }

  /** Whether a wheel churns the water here, so that it is not thin. */
  airy(x: number, y: number): boolean {
    const reach = FARM.pond.air.reach * this.bl;
    return this.wheels.some((wheel) => Math.hypot(wheel.x - x, wheel.y - y) <= reach);
  }

  /**
   * One step of the strangers. `carry`: pixels a second the water moves at a
   * point. Returns whether a stranger walked into the shrimp, whether that
   * startles it now (no more often than `FARM.pond.bump.every`), whether one
   * touches it, which stops a tail flip short, and how fast it is shoved
   * aside, in pixels a second.
   */
  step(
    dt: number,
    player: { x: number; y: number },
    carry: (x: number, y: number) => { x: number; y: number },
  ): { bumped: boolean; startle: boolean; met: boolean; shove: { x: number; y: number } } {
    this.sinceBump += dt;
    this.last = { x: player.x, y: player.y };
    this.crowd.around(player.x, player.y);
    const { bumped, met } = this.crowd.step(dt, player, carry);
    const p = FARM.pond;
    this.close = this.crowd.near(player.x, player.y, p.crowded.within * this.bl);
    this.crowded = this.crowding.step(dt, this.close);
    const startle = bumped !== null && this.sinceBump >= p.bump.every;
    if (startle) this.sinceBump = 0;
    if (bumped) {
      this.flinch.set(bumped.id, FLINCH);
      const away = Math.hypot(player.x - bumped.x, player.y - bumped.y) || 1;
      const speed = p.bump.shove * this.bl;
      this.shove = {
        x: ((player.x - bumped.x) / away) * speed,
        y: ((player.y - bumped.y) / away) * speed,
      };
    } else if (met) {
      for (const one of this.crowd.nearest(player.x, player.y, p.crowd.touch * this.bl * 1.2, 1)) {
        this.flinch.set(one.id, FLINCH);
      }
    }
    const left = Math.exp(-dt / p.bump.ease);
    this.shove = { x: this.shove.x * left, y: this.shove.y * left };
    return { bumped: bumped !== null, startle, met, shove: this.shove };
  }

  /** Whether the shrimp is still being shoved aside: its antennae flinch with it. */
  get shoved(): boolean {
    return Math.hypot(this.shove.x, this.shove.y) > 0.25 * this.bl;
  }

  /**
   * The time of day and the shrimp's state, as the strangers answer them
   * (T156, T193): at night they move more, in thin water they rise and drift
   * to the banks, one walks into the shrimp every `bother` seconds, and as
   * the pond drains all swim against the water, which runs `pull` BL a second.
   */
  setState(state: {
    night: boolean;
    thin: boolean;
    soft: boolean;
    bother: number | null;
    pull: { x: number; y: number };
  }): void {
    this.crowd.setNight(state.night);
    this.crowd.setThin(state.thin);
    this.crowd.setSoft(state.soft);
    this.crowd.setBother(state.bother);
    this.crowd.setPull(state.pull.x / this.bl, state.pull.y / this.bl);
    this.thin = state.thin;
  }

  /** For the debug snapshot: how far off the one that stays near is, in BL, or null. */
  get followerAway(): number | null {
    const one = this.crowd.near1;
    if (!one || !this.last) return null;
    return Math.hypot(one.x - this.last.x, one.y - this.last.y) / this.bl;
  }

  /** The strangers near enough to greet, for Greet. */
  greetable(x: number, y: number): OtherShrimp[] {
    return this.crowd
      .within(x, y, FARM.pond.greet * this.bl)
      .map((one) => ({ id: one.id, x: one.x, y: one.y }));
  }

  /** Where a stranger is now, for the antennae of a greeting. */
  where(id: string): { x: number; y: number } | null {
    if (!id.startsWith(STRANGER)) return null;
    const one = this.crowd.get(id);
    return one ? { x: one.x, y: one.y } : null;
  }

  /** Everyone within reach is company, and all of them strangers (doc 18, "Company"). */
  neighbours(x: number, y: number): BondStage[] {
    const count = Math.min(12, this.crowd.near(x, y, FARM.pond.company * this.bl));
    return new Array<BondStage>(count).fill('stranger');
  }

  /** Draws them: the nearest part by part, the rest from their pictures, and the wheels. */
  draw(dt: number, player: { x: number; y: number }): void {
    this.time += dt;
    for (const [id, left] of this.flinch) {
      if (left - dt <= 0) this.flinch.delete(id);
      else this.flinch.set(id, left - dt);
    }
    this.drawRigs(dt, player);
    this.drawPictures(dt, player);
    if (this.area.sand) this.drawMounds(dt, player);
    this.drawWheels(dt, player);
  }

  /** How far into the green water one is, 0 to 1, and how much of it shows. */
  private seen(one: Stranger, player: { x: number; y: number }): { far: number; alpha: number } {
    const seen = FARM.pond.seen;
    const away = Math.hypot(one.x - player.x, one.y - player.y) / this.bl;
    const far = Math.min(1, Math.max(0, (away - CLEAR) / (seen - CLEAR)));
    // The last of it goes quickly, so nobody ends at a line.
    const edge = Math.min(1, Math.max(0, (seen - away) / 0.8));
    return { far, alpha: (1 - (1 - FAR_ALPHA) * far) * edge };
  }

  private drawRigs(dt: number, player: { x: number; y: number }): void {
    const p = FARM.pond;
    const bl = this.bl;
    const members = new Set(this.crowd.members);
    for (const drawn of this.rigs) {
      const { who } = drawn;
      if (!who) continue;
      if (!members.has(who)) drawn.shown = 0;
      drawn.leaving = Math.hypot(who.x - player.x, who.y - player.y) > p.rigs.leave * bl;
      drawn.shown = Math.min(1, Math.max(0, drawn.shown + (drawn.leaving ? -dt : dt) / CHANGE));
      if (drawn.shown > 0 || (members.has(who) && !drawn.leaving)) continue;
      drawn.who = null;
      drawn.rig.setVisible(false);
    }
    const held = new Set(this.rigs.map((drawn) => drawn.who));
    for (const one of this.crowd.nearest(player.x, player.y, p.rigs.within * bl, p.rigs.count)) {
      if (held.has(one)) continue;
      const free = this.rigs.find((drawn) => drawn.who === null);
      if (!free) break;
      free.who = one;
      free.shown = 0;
      free.leaving = false;
      free.rig.setLook(ANTENNAE[lookOf(one)] ?? ANTENNAE[0], true);
      free.rig.setVisible(true);
      held.add(one);
    }
    for (const { rig, who, shown } of this.rigs) {
      if (!who) continue;
      const { far, alpha } = this.seen(who, player);
      rig.setGrowth(who.size);
      rig.setLook({ tint: tintOf(who, Math.round(far * 16) / 16) });
      rig.setAlpha(alpha * shown);
      rig.update(
        dt,
        {
          x: who.x,
          y: who.y,
          heading: who.heading,
          mode: modeOf(who),
          vx: who.vx,
          vy: who.vy,
          height: swims(who) || who.doing === 'flip' ? 0.7 : 0,
        },
        {
          expression: withConditions(STILL_FEEL, () => false),
          afraid: false,
          target: null,
          startled: this.flinch.has(who.id),
          grazing: who.doing === 'graze',
          grooming: who.doing === 'groom',
          // In thin water their sides flutter too (doc 18, `thinWater`).
          breathless: this.thin,
        },
      );
    }
  }

  private drawPictures(dt: number, player: { x: number; y: number }): void {
    const reach = FARM.pond.seen * this.bl;
    const wanted = new Map<Stranger, number>();
    for (const one of [...this.crowd.members, ...this.crowd.above]) {
      if (Math.hypot(one.x - player.x, one.y - player.y) > reach) continue;
      const rig = this.rigs.find((drawn) => drawn.who === one);
      wanted.set(one, rig ? 1 - rig.shown : 1);
    }
    for (const [one, drawn] of this.pictured) {
      if (wanted.get(one) ?? 0) continue;
      this.letGo(drawn.image);
      if (drawn.shadow) this.letGo(drawn.shadow);
      this.pictured.delete(one);
    }
    for (const [one, shown] of wanted) {
      if (shown <= 0) continue;
      let drawn = this.pictured.get(one);
      if (!drawn) {
        drawn = {
          image: this.takeImage(one.over ? DEPTH.midWater : DEPTH.bedAnimals - 1),
          shadow: one.over ? this.takeImage(DEPTH.midWater - 1) : null,
          shown,
          time: own(one, 3) * 10,
        };
        this.pictured.set(one, drawn);
      }
      // The legs go as fast as the body does.
      const speed = Math.hypot(one.vx, one.vy) / this.bl;
      const doing = swims(one) && one.doing !== 'flip' ? 'swim' : one.doing;
      drawn.time += dt * (doing === 'walk' ? speed / 0.5 : 1);
      const key = this.frames.key(lookOf(one));
      const frame = this.frames.frame(doing, drawn.time);
      const { far, alpha } = this.seen(one, player);
      const scale = this.frames.scale(this.bl) * one.size * (one.over ? ABOVE.size : 1);
      const { x: ox, y: oy } = this.frames.origin;
      drawn.image
        .setTexture(key, frame)
        .setOrigin(ox, oy)
        .setPosition(one.x, one.y)
        .setRotation(one.heading)
        .setScale(scale)
        .setTint(tintOf(one, far))
        .setAlpha(alpha * shown * (one.over ? ABOVE.alpha : 1));
      drawn.shadow
        ?.setTexture(key, frame)
        .setOrigin(ox, oy)
        .setPosition(one.x + ABOVE.shadow.x * this.bl, one.y + ABOVE.shadow.y * this.bl)
        .setRotation(one.heading)
        .setScale(scale)
        .setTint(0x000000)
        .setAlpha(alpha * ABOVE.shadow.alpha);
    }
  }

  /** The sand over those dug in, their eyes and antennae out of it (D51). */
  private drawMounds(dt: number, player: { x: number; y: number }): void {
    const reach = FARM.pond.seen * this.bl;
    const near = new Set<Stranger>();
    for (const one of this.crowd.members) {
      if (Math.hypot(one.x - player.x, one.y - player.y) > reach) continue;
      near.add(one);
      const dug = one.doing === 'dig';
      let mound = this.mounds.get(one);
      if (!mound) {
        if (!dug) continue;
        // One that the view comes upon has been there a while.
        const settled = !this.pictured.has(one) || this.time < DUG.time;
        mound = {
          image: this.scene.add
            .image(0, 0, ensureTexture(this.scene, 'farm.pond.dug'))
            .setOrigin(DUG.at, 0.5)
            .setDepth(DEPTH.bedAnimals - 0.4),
          shown: settled ? 1 : 0,
        };
        this.mounds.set(one, mound);
      }
      mound.shown = Math.min(1, Math.max(0, mound.shown + (dug ? dt : -dt) / DUG.time));
      if (mound.shown === 0) {
        mound.image.destroy();
        this.mounds.delete(one);
        continue;
      }
      const width = DUG.width * this.bl * one.size;
      const { alpha } = this.seen(one, player);
      mound.image
        .setPosition(one.x, one.y)
        .setRotation(one.heading)
        .setDisplaySize(width, width * (mound.image.frame.height / mound.image.frame.width))
        .setAlpha(mound.shown * Math.min(1, alpha * 1.6));
    }
    for (const [one, mound] of this.mounds) {
      if (near.has(one)) continue;
      mound.image.destroy();
      this.mounds.delete(one);
    }
  }

  private takeImage(depth: number): Phaser.GameObjects.Image {
    const image = this.spare.pop() ?? this.scene.add.image(0, 0, this.frames.key(0));
    return image.setVisible(true).setDepth(depth);
  }

  private letGo(image: Phaser.GameObjects.Image): void {
    image.setVisible(false);
    this.spare.push(image);
  }

  /** The paddles come round, and what the calling one churns drifts out toward the shrimp. */
  private drawWheels(dt: number, player: { x: number; y: number }): void {
    const turn = 0.5 + 0.5 * Math.sin(this.time * WHEEL_TURNS * Math.PI * 2);
    for (const { a, b } of this.wheels) {
      a.setAlpha(WHEEL_ALPHA * (0.35 + 0.65 * turn));
      b.setAlpha(WHEEL_ALPHA * (1 - 0.65 * turn));
    }
    const t = FARM.pond.air;
    const wheel = this.calling;
    for (const one of this.bubbles) {
      one.age += dt;
      if (one.age >= one.life) {
        one.image.setVisible(false);
        if (this.stirred) {
          this.bubbleAnywhere(one, player);
          continue;
        }
        if (!wheel) continue;
        // Out from the paddles, most of them toward the shrimp, some already on their way.
        const toward = Math.atan2(player.y - wheel.y, player.x - wheel.x);
        one.way = toward + (this.random() + this.random() - 1) * 0.8;
        const begun = one.life === 0 ? this.random() : 0;
        const out = (0.5 + begun * t.far * 0.8) * this.bl;
        one.x = wheel.x + Math.cos(one.way) * out;
        one.y = wheel.y + Math.sin(one.way) * out;
        one.age = 0;
        one.life = (t.far / t.speed) * (0.5 + 0.5 * this.random());
        one.size = 0.06 + 0.12 * this.random();
      }
      const speed = t.speed * this.bl * (0.8 + one.size * 2);
      one.x += Math.cos(one.way) * speed * dt;
      one.y += Math.sin(one.way) * speed * dt;
      const fade = Math.min(1, one.age / 0.5, (one.life - one.age) / 1.5);
      const wobble = Math.sin(one.age * 5 + one.size * 90) * 0.05 * this.bl;
      one.image
        .setVisible(true)
        .setPosition(one.x - Math.sin(one.way) * wobble, one.y + Math.cos(one.way) * wobble)
        .setDisplaySize(one.size * this.bl, one.size * this.bl)
        .setAlpha(0.8 * Math.max(0, fade));
    }
  }

  /** Fine bubbles all round the view, going the way the water goes (D51). */
  private bubbleAnywhere(one: Bubble, player: { x: number; y: number }): void {
    const middle = { x: this.area.size.w / 2, y: this.area.size.h / 2 };
    const round = Math.atan2(player.y - middle.y, player.x - middle.x) + Math.PI / 2;
    const angle = this.random() * Math.PI * 2;
    const out = Math.sqrt(this.random()) * FARM.pond.seen * 1.3 * this.bl;
    one.way = round + (this.random() + this.random() - 1) * 0.6;
    one.x = player.x + Math.cos(angle) * out;
    one.y = player.y + Math.sin(angle) * out;
    one.life = 2.5 + 2.5 * this.random();
    // At first some are already on their way.
    one.age = one.size === 0 ? this.random() * one.life * 0.8 : 0;
    one.size = 0.06 + 0.13 * this.random() ** 2;
  }

  /** For the browser test and the debug snapshot. */
  get shown(): { rigs: number; pictures: number; above: number; dug: number } {
    const pictured = [...this.pictured.keys()];
    return {
      rigs: this.rigs.filter((drawn) => drawn.who !== null).length,
      pictures: pictured.filter((one) => !one.over).length,
      above: pictured.filter((one) => one.over).length,
      dug: this.crowd.members.filter((one) => one.doing === 'dig').length,
    };
  }

  destroy(): void {
    for (const { rig } of this.rigs) rig.destroy();
    for (const { image, shadow } of this.pictured.values()) {
      image.destroy();
      shadow?.destroy();
    }
    for (const image of this.spare) image.destroy();
    for (const { a, b } of this.wheels) {
      a.destroy();
      b.destroy();
    }
    for (const { image } of this.mounds.values()) image.destroy();
    this.mounds.clear();
    for (const { image } of this.bubbles) image.destroy();
    this.rigs.length = 0;
    this.pictured.clear();
    this.spare.length = 0;
    this.wheels.length = 0;
    this.bubbles.length = 0;
  }
}

function modeOf(one: Stranger): MotionMode {
  if (one.doing === 'flip') return 'dart';
  if (swims(one)) return 'swim';
  return one.doing === 'walk' ? 'walk' : 'rest';
}
