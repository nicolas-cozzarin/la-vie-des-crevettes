import Phaser from 'phaser';
import {
  EMPTY_HEAD,
  EYE,
  MARKS,
  PARTS,
  gutLook,
  PART_PX_PER_BL,
  SHRIMP,
  eyeOriginX,
  partOriginX,
  type PartDef,
} from '../art/shrimpParts';
import {
  DEFAULT_LOOK,
  MOOD_EXPRESSIONS,
  type RigExpression,
  type RigLook,
} from '../art/expressions';
import { ribbon, rounded, type LimbPoint } from '../art/ribbon';
import { ensureTexture } from '../art/TextureFactory';
import { angleDiff, approach, TAU, wrapAngle } from '../core/movement/angles';
import type { MotionMode } from '../core/movement/ShrimpMotion';
import { LEGS, MOLT, MOOD, SHADOW } from '../data/tuning';

/** What the rig needs to know about the shrimp on this frame. */
export interface RigPose {
  x: number;
  y: number;
  /** Where the head points, in radians. */
  heading: number;
  mode: MotionMode;
  /** Pixels per second. */
  vx: number;
  vy: number;
  /** 0 on the bed, 1 when swimming. */
  height: number;
  /** How much bed lies beneath, 0 in open water: the shadow fades with it (T122). Left out, 1. */
  bed?: number;
}

/** How the shrimp holds itself on this frame: its mood's expression, and what it looks at. */
export interface RigFeel {
  /** The expression with its conditions applied (`withConditions`). */
  expression: RigExpression;
  /** Blending into afraid is faster than into anything else. */
  afraid: boolean;
  /** What the antennae turn toward and the body leans to. */
  target: { x: number; y: number } | null;
  /** Where a threat's sound or sign comes from, while it is about: the eyes swivel toward it (T145). */
  heard?: { x: number; y: number } | null;
  /** The 0.35 s flinch of doc 10. */
  startled: boolean;
  /** Grazing with the mouth on the food: the front legs pick (doc 14, "Graze"). */
  grazing?: boolean;
  /** 0 to 1 through the first-taste wiggle, or null (doc 14, "First-taste wiggle"). */
  wiggle?: number | null;
  /** One antenna is drawn down through the front legs, then the other (doc 10, "grooming"). */
  grooming?: boolean;
  /** 0 to 1: the body arches, as when the legs scrape the liner. */
  arch?: number;
  /**
   * Getting out of the old shell (doc 10, "Molting"; T325), as `emerging`
   * gives it: the bend of the abdomen in radians, from the head to the tail;
   * how far it is folded; how high it rises; how far the legs are drawn in.
   */
  emerge?: { bend: number; fold: number; rise: number; legsIn: number };
  /** An empty shell: where the shell of the head lies, apart from the rest, in BL and radians. */
  lid?: { ahead: number; aside: number; turn: number };
  /** Seen from close, as through its molt: legs and antennae are drawn round and tapering. */
  close?: boolean;
  /** A rear leg reaches up over the carapace and rubs (doc 14, "Premolt scratch"). */
  scratch?: boolean;
  /** In a current: the way the water runs, which antennae and tail fan lean toward (doc 10, `inCurrent`). */
  downstream?: number | null;
  /**
   * In thin water: the sides of the shell flutter, the swimmerets beat and the
   * shrimp rides higher off the bed (doc 18, `thinWater`; T126).
   */
  breathless?: boolean;
  /**
   * Stung (doc 18, "One item apart: the sting"): this antenna, -1 or 1, is drawn
   * through the front legs again and again.
   */
  rubbing?: -1 | 1 | null;
  /** After the rubbing, this antenna is held low and still. */
  sore?: -1 | 1 | null;
  /**
   * The heart under the back of the carapace (doc 18, `pulse`): `swell` 0 to
   * 1 through each beat, `shown` 0 to 1 as it can be seen. Left out, none.
   */
  pulse?: { swell: number; shown: number } | null;
  /** How full the gut is, 0 to 1, seen through the body (doc 18, `gutLine`). Left out, none. */
  gut?: number | null;
  /** After a molt, before the balance is found: the body sways as it moves (doc 18, `unsteady`). */
  unsteady?: boolean;
}

/** The expression as the rig holds it: `fan` always a number, and how firmly it is held. */
interface Held extends Omit<RigExpression, 'fan'> {
  fan: number;
  /** 0 the movement decides the tail fan, 1 the expression does. */
  fanHold: number;
}

function held(expression: RigExpression): Held {
  return { ...expression, fan: expression.fan ?? 0.5, fanHold: expression.fan === null ? 0 : 1 };
}

const CHANNELS = Object.keys(held(MOOD_EXPRESSIONS.calm)) as (keyof Held)[];

const SEGMENTS = SHRIMP.segmentLengths.length;
/** How much of each abdominal plate lies over the one behind it. */
const PLATE_OVERLAP = 1.22;
/** Seconds each joint of the abdomen lags behind the one before it. */
const JOINT_LAG = 0.02;
/** The most one joint bends sideways, in radians. */
const JOINT_LIMIT = 0.26;

/** Seconds each antenna takes in grooming, before the other. */
const GROOM_SIDE = 2.5;
/** A sore antenna: radians out from the heading, and the bend of each link. */
const SORE = { angle: 2.85, bend: 0.02 };
/** The colour a pale tail fan is washed toward, as Nacre's is (doc 11). */
const PALE = [250, 250, 246] as const;

/** A grey, or a colour scaled, as one number for a tint. */
function shade(amount: number, color: readonly [number, number, number] = [255, 255, 255]): number {
  const [r, g, b] = color.map((channel) => Math.round(Phaser.Math.Clamp(channel * amount, 0, 255)));
  return ((r ?? 0) << 16) | ((g ?? 0) << 8) | (b ?? 0);
}

/** One colour laid over another, as a tint lies over a picture. */
function multiplied(a: number, b: number): number {
  const channel = (shift: number) =>
    Math.round((((a >> shift) & 0xff) * ((b >> shift) & 0xff)) / 255) << shift;
  return channel(16) | channel(8) | channel(0);
}

/** A colour as one number, for a tint. */
function rgb(color: readonly [number, number, number]): number {
  return (color[0] << 16) | (color[1] << 8) | color[2];
}

/** Radians. How far the abdomen bends at its tip in the first-taste wiggle. */
const WIGGLE_BEND = 0.32;

const ANTENNA_POINTS = 14;
/** Radians: each eye's stalk at rest, out from the heading; how far it swivels either way; seconds to turn. */
const EYE_REST = 0.95;
const EYE_SWIVEL = 0.5;
const EYE_EASE = 0.08;

/** Longest time step for the antennae, in seconds. Longer frames are cut up. */
const ANTENNA_STEP = 1 / 120;
/** The most one link of an antenna bends from the link before it, in radians. */
const ANTENNA_BEND = 0.42;
/** Radians. In a current, antennae and tail fan lean this far downstream at most (doc 10, `inCurrent`). */
const STREAM_LEAN = 25 * (Math.PI / 180);
/**
 * Breathless (doc 18, `thinWater`): how much higher the shrimp rides, in the
 * units of `RigPose.height`; how often the sides of the shell flutter, per
 * second, and by how much they swell across; and the least beat of the
 * swimmerets, as a share of swimming.
 */
const BREATHLESS = { lift: 0.3, rate: 2.6, swell: 0.045, beat: 0.45, ease: 0.5 };

/** Where the five pairs of walking legs leave the body, in BL ahead of the abdomen. */
const LEG_ROOTS = [0.07, 0.115, 0.16, 0.205, 0.25];
/** Resting angle of each leg, forward of straight out, in radians. */
const LEG_ANGLES = [-0.55, -0.28, 0, 0.3, 0.6];

/** Seconds the gut takes to show a change in how full it is (doc 18, `gutLine`). */
const GUT_EASE = 0.5;

/** A leg is as clear as the body: its thick upper part, then the thin end it stands on. */
const LEG_COLOR = 0xc3cfd0;
const FOOT_COLOR = 0xd9e0dc;
/** The thin end's width, as a share of the upper part's. */
const FOOT_WIDTH = 0.6;
const FEELER_COLOR = 0x8c8274;
const SWIMMERET_COLOR = 0xb9c7cb;
const SHADOW_COLOR = 0x141e28;

interface Point {
  x: number;
  y: number;
}

function lerp(a: number, b: number, amount: number): number {
  return a + (b - a) * amount;
}

/**
 * A whiteleg shrimp seen from above, built from parts and moved by code:
 * a body that bends when it turns and folds when it darts, antennae that
 * trail like soft ropes, legs that step, swimmerets that flutter, a tail fan
 * that opens and closes, and a shadow that falls further away the higher the
 * shrimp is. See docs/04-art-direction.md.
 */
export class ShrimpRig {
  private readonly root: Phaser.GameObjects.Container;
  private readonly shadows: Phaser.GameObjects.Image[] = [];
  private readonly lineShadows: Phaser.GameObjects.Graphics;
  private readonly lines: Phaser.GameObjects.Graphics;
  private readonly uropods: Phaser.GameObjects.Image[] = [];
  private readonly telson: Phaser.GameObjects.Image;
  private readonly segments: Phaser.GameObjects.Image[] = [];
  private readonly scales: Phaser.GameObjects.Image[] = [];
  private readonly carapace: Phaser.GameObjects.Image;
  /** Under the shell of the head, what is left of an empty shell once that has come off. */
  private floor: Phaser.GameObjects.Image | null = null;
  private readonly eyes: Phaser.GameObjects.Image[] = [];
  private readonly heart: Phaser.GameObjects.Image;
  private readonly gutPieces: Phaser.GameObjects.Image[] = [];
  private readonly dots: Phaser.GameObjects.Image[] = [];

  /** Direction of each abdominal segment, then of the tail fan. */
  private readonly angles: number[] = new Array<number>(SEGMENTS + 1).fill(0);
  /** Where each abdominal segment starts, then where the tail fan starts. */
  private readonly joints: Point[] = Array.from({ length: SEGMENTS + 1 }, () => ({ x: 0, y: 0 }));
  private readonly antennae: Point[][] = [-1, 1].map(() =>
    Array.from({ length: ANTENNA_POINTS }, () => ({ x: 0, y: 0 })),
  );

  private placed = false;
  private lastHeading = 0;
  private clock = 0;
  private gait = 0;
  private flutter = 0;
  /** 0 to 1: how breathless the body shows (`RigFeel.breathless`). */
  private pant = 0;
  private pantPhase = 0;
  /** 0 walking, 1 swimming. */
  private swim = 0;
  /** 0 legs out, 1 legs tucked under the body. */
  private tuck = 0;
  /** 0 stretched out, 1 folded in a tail flip. */
  private fold = 0;
  /** 0 tail fan closed, 1 wide open. */
  private spread = 0.5;
  /** Where shadows fall on this frame, and how dark the thin ones are. */
  private shadowX = 0;
  private shadowY = 0;
  private shadowAlpha = 0;

  /** The expression as shown now, eased channel by channel toward the one asked for. */
  private readonly shown: Held = held(MOOD_EXPRESSIONS.calm);
  private sweepPhase = 0;
  private flickPhase = 0;
  private swayPhase = 0;
  private rockPhase = 0;
  /** 0 to 1: how much the body sways after a molt (`RigFeel.unsteady`), and its phase. */
  private wobble = 0;
  private wobblePhase = 0;
  /** 0 to 1: how far into the flinch the body is. */
  private flinch = 0;
  /** 0 to 1: how much the front legs pick. */
  private picking = 0;
  private pickPhase = 0;
  /** 0 to 1 through the wiggle, or -1. */
  private wiggle = -1;
  /** 0 to 1: how far into grooming, and the clock that changes sides. */
  private groom = 0;
  private groomPhase = 0;
  /** Rubbing one antenna only, after a sting: which of the two, by its index, or null. */
  private rubWhich: number | null = null;
  /** 0 to 1: how low the sore antenna is held, and which it is. */
  private sore = 0;
  private soreWhich = 0;
  /** How much brighter the body is drawn: other shrimp when the player is social (doc 10). */
  private lift = 0;
  /** 0 to 1: how far the body arches, and how far the rear leg reaches up to scratch. */
  private arch = 0;
  private scratch = 0;
  /** As asked for on this frame (`RigFeel.emerge`, `RigFeel.lid`), or null. */
  private emerge: NonNullable<RigFeel['emerge']> | null = null;
  private lid: NonNullable<RigFeel['lid']> | null = null;
  /** Seen from close on this frame (`RigFeel.close`). */
  private close = false;
  /** 0 to 1: how far the antennae and tail fan lean the way the water runs, and that way. */
  private stream = 0;
  private streamAngle = 0;
  /** How much larger the body is drawn after a molt, 1 for none. */
  private growth = 1;
  /** The heart's swell and how much it shows, as asked for on this frame. */
  private pulse: { swell: number; shown: number } | null = null;
  /** How full the gut is drawn, eased, or null when it is not drawn. */
  private gutFull: number | null = null;
  /** The legs' colour, the body's own over it. */
  private legColor = LEG_COLOR;
  private footColor = FOOT_COLOR;
  private swimmeretColor = SWIMMERET_COLOR;
  /** The gut's look as last set, so the tint is changed only when it moves. */
  private gutSet = -1;
  private target: { x: number; y: number } | null = null;
  /** Where the eyes look, if anywhere: what was heard, else the target (T145). */
  private lookAt: { x: number; y: number } | null = null;
  /** How far each eye has swivelled from its rest, in radians. */
  private readonly eyeTurn = [0, 0];
  private readonly look: RigLook;

  constructor(
    scene: Phaser.Scene,
    private readonly bodyLengthPx: number,
    depth: number,
    look: Partial<RigLook> = {},
  ) {
    this.look = { ...DEFAULT_LOOK, ...look, bodyLengthPx };
    const image = (name: string, originX: number): Phaser.GameObjects.Image =>
      scene.add.image(0, 0, ensureTexture(scene, name)).setOrigin(originX, 0.5);
    const part = (def: PartDef): Phaser.GameObjects.Image => image(def.name, partOriginX(def));

    this.root = scene.add.container(0, 0).setDepth(depth);

    for (let index = 0; index < 4; index++) {
      this.shadows.push(scene.add.image(0, 0, ensureTexture(scene, 'shadow.soft')));
    }
    this.lineShadows = scene.add.graphics();
    this.lines = scene.add.graphics();
    for (let index = 0; index < 4; index++) this.uropods.push(part(PARTS.uropod));
    this.telson = part(PARTS.telson);
    for (let index = 0; index < SEGMENTS; index++) this.segments.push(part(PARTS.segment));
    for (let index = 0; index < 2; index++) this.scales.push(part(PARTS.scale));
    this.carapace = part(PARTS.carapace);
    for (let index = 0; index < 2; index++) this.eyes.push(image(EYE.name, eyeOriginX()));
    this.heart = image(MARKS.heart.name, 0.5).setTint(rgb(MARKS.heart.color)).setVisible(false);
    for (let index = 0; index < SEGMENTS; index++) {
      this.gutPieces.push(image(MARKS.gut.name, 1).setVisible(false));
    }
    if (this.look.fanDots) {
      for (let index = 0; index < 2; index++) {
        this.dots.push(
          image(MARKS.dot.name, 0.5).setTint(rgb(MARKS.dot.color)).setAlpha(MARKS.dot.alpha),
        );
      }
    }

    // Bottom to top. Each plate of the abdomen lies over the one behind it.
    this.root.add([
      ...this.shadows,
      this.lineShadows,
      this.lines,
      ...this.uropods,
      this.telson,
      ...this.dots,
      ...[...this.segments].reverse(),
      ...this.gutPieces,
      ...this.scales,
      this.carapace,
      this.heart,
      ...this.eyes,
    ]);
    this.applyTints();
  }

  /**
   * Another body, or the same one changed: its colour and its antennae
   * (T193). `anew`: the rig draws someone else from now on, so nothing of
   * how the one before moved is left in it.
   */
  setLook(
    look: Partial<Pick<RigLook, 'tint' | 'antennaLength' | 'leftAntennaFactor'>>,
    anew = false,
  ): void {
    const tint = this.look.tint;
    Object.assign(this.look, look);
    if (this.look.tint !== tint) this.applyTints();
    if (anew) this.placed = false;
  }

  /** Draws the shrimp as it is now into a texture, where its pose has put it (`ShrimpFrames`; T193). */
  drawInto(texture: Phaser.Textures.DynamicTexture): void {
    texture.draw(this.root);
  }

  /** Brighter by a share, 0 for none. Eased by the caller. */
  setLift(amount: number): void {
    if (Math.abs(amount - this.lift) < 0.004) return;
    this.lift = amount;
    this.applyTints();
  }

  /**
   * The body's own colour (`look.tint`), lifted toward white by `lift`, and
   * the tail fan washed pale by `look.fanPale`. One two-colour tint does both:
   * the first colour multiplies the picture, the second fills its dark.
   */
  private applyTints(): void {
    const body = [...this.segments, ...this.scales, this.carapace];
    const fan = [...this.uropods, this.telson];
    for (const image of [...body, ...fan]) {
      const pale = fan.includes(image) ? this.look.fanPale * (image === this.telson ? 0.7 : 1) : 0;
      const second = Math.max(this.lift, pale);
      image
        .setTintMode(Phaser.TintModes.MULTIPLY_TWO)
        .setTint(pale > 0 ? 0xffffff : this.look.tint)
        .setTint2(shade(second, second === pale ? PALE : [255, 255, 255]));
    }
    for (const eye of this.eyes) eye.setTint(this.look.tint);
    this.legColor = multiplied(LEG_COLOR, this.look.tint);
    this.footColor = multiplied(FOOT_COLOR, this.look.tint);
    this.swimmeretColor = multiplied(SWIMMERET_COLOR, this.look.tint);
  }

  destroy(): void {
    this.root.destroy(true);
  }

  /** How see-through the whole shrimp is: 0.85 while soft, 0.35 for a shed shell. */
  setAlpha(alpha: number): void {
    if (this.root.alpha !== alpha) this.root.setAlpha(alpha);
  }

  /** Where the whole shrimp lies among the layers of the picture. */
  setDepth(depth: number): void {
    if (this.root.depth !== depth) this.root.setDepth(depth);
  }

  /** Drawn larger by this factor: the growth of a molt (doc 10, "Molting"). */
  setGrowth(factor: number): void {
    this.growth = factor;
  }

  /** Shown or hidden: a shrimp far out of view is not drawn. */
  setVisible(visible: boolean): void {
    if (this.root.visible !== visible) this.root.setVisible(visible);
  }

  update(dt: number, motionPose: RigPose, feel?: RigFeel): void {
    this.feel(dt, feel);
    const e = this.shown;
    this.pant += ((feel?.breathless === true ? 1 : 0) - this.pant) * approach(dt, BREATHLESS.ease);
    this.pantPhase += TAU * dt * BREATHLESS.rate;
    this.wobble += ((feel?.unsteady === true ? 1 : 0) - this.wobble) * approach(dt, 0.4);
    this.wobblePhase += TAU * dt * MOLT.unsteady.rate;
    const leaning = this.lean(motionPose);
    const rise = BREATHLESS.lift * this.pant + (this.emerge?.rise ?? 0);
    const pose = rise > 0.001 ? { ...leaning, height: leaning.height + rise } : leaning;
    const speed = Math.hypot(pose.vx, pose.vy);
    const darting = pose.mode === 'dart';
    const gliding = pose.mode === 'glide';
    const swimming = pose.mode === 'swim';

    this.clock += dt;
    this.swim += ((swimming ? 1 : 0) - this.swim) * approach(dt, 0.18);
    const tucked = swimming || darting || gliding ? 1 : (this.emerge?.legsIn ?? 0);
    this.tuck += (tucked - this.tuck) * approach(dt, 0.12);
    const folded = Math.max(darting ? 1 : 0, 0.55 * this.arch);
    this.fold += (folded - this.fold) * approach(dt, darting ? 0.03 : 0.14);
    // Getting out of the old shell, the fold is given: the head goes where it leaves it.
    if (this.emerge) this.fold = this.emerge.fold;

    let spreadTarget = 0.5 + 0.08 * Math.sin(this.clock * 0.9);
    if (darting) spreadTarget = 1;
    else if (gliding) spreadTarget = 0.75;
    else if (swimming) spreadTarget = 0.18;
    else if (pose.mode === 'walk') spreadTarget = 0.36;
    // The mood holds the fan, except in an escape, which always spreads it.
    if (!darting && !gliding) spreadTarget = lerp(spreadTarget, e.fan, e.fanHold);
    // The tail fan flares through the first-taste wiggle.
    if (this.wiggle >= 0) spreadTarget = Math.max(spreadTarget, 0.95);
    this.spread += (spreadTarget - this.spread) * approach(dt, 0.12);

    this.gait += (speed / (LEGS.stride * this.bodyLengthPx)) * TAU * dt;
    this.flutter += TAU * dt * lerp(1.1, 8.5, Math.max(this.swim, BREATHLESS.beat * this.pant));

    // Rising off the bed brings the shrimp a little closer to the eye.
    const bl = this.bodyLengthPx * this.growth * (1 + 0.05 * Math.min(pose.height, 1.6));
    this.sweepPhase += e.antennaSweepRate * dt;
    this.flickPhase += e.antennuleRate * dt;
    this.swayPhase += 1.4 * dt;
    this.rockPhase += 1.1 * dt;
    const scale = bl / PART_PX_PER_BL;
    const heading = pose.heading;
    const fx = Math.cos(heading);
    const fy = Math.sin(heading);
    // Unit vector to the shrimp's right.
    const rx = -fy;
    const ry = fx;

    this.placeBody(dt, pose, bl, scale);
    this.turnEyes(dt, pose);
    this.placeHead(pose, bl, scale, fx, fy, rx, ry);
    this.placeShadows(pose, bl);

    this.lines.clear();
    this.lineShadows.clear();
    const stroke = (this.bodyLengthPx * this.growth) / 110;
    this.drawLegs(pose, bl, stroke, speed, fx, fy);
    this.drawSwimmerets(bl, stroke);
    this.drawAntennules(pose, bl, stroke, fx, fy, rx, ry);
    this.drawAntennae(dt, pose, bl, stroke, fx, fy, rx, ry);

    this.placed = true;
  }

  /**
   * The eyes on their stalks swivel toward what was heard or what the shrimp
   * looks at, each only as far as its stalk allows, quickly (section 11 of the
   * plan; T145). With nothing to look at they come back to rest.
   */
  private turnEyes(dt: number, pose: RigPose): void {
    [-1, 1].forEach((side, index) => {
      let want = 0;
      if (this.lookAt) {
        const toward = Math.atan2(this.lookAt.y - pose.y, this.lookAt.x - pose.x);
        const rest = pose.heading + side * EYE_REST;
        want = Phaser.Math.Clamp(wrapAngle(toward - rest), -EYE_SWIVEL, EYE_SWIVEL);
      }
      const now = this.eyeTurn[index] ?? 0;
      this.eyeTurn[index] = now + (want - now) * approach(dt, EYE_EASE);
    });
  }

  /** Eases every channel of the expression toward the one asked for. */
  private feel(dt: number, feel: RigFeel | undefined): void {
    const wanted = held(feel?.expression ?? MOOD_EXPRESSIONS.calm);
    const amount = this.placed ? approach(dt, feel?.afraid ? MOOD.bodyAfraid : MOOD.body) : 1;
    for (const channel of CHANNELS) {
      this.shown[channel] += (wanted[channel] - this.shown[channel]) * amount;
    }
    this.target = feel?.target ?? null;
    this.lookAt = feel?.heard ?? this.target;
    const startled = feel?.startled === true;
    this.flinch += ((startled ? 1 : 0) - this.flinch) * approach(dt, startled ? 0.04 : 0.12);
    const rubbing = feel?.rubbing ?? null;
    const grooming = feel?.grooming === true || rubbing !== null;
    // The rig's antennae are [-1, 1] by index: side -1 is the first.
    this.rubWhich = rubbing === null ? null : rubbing === -1 ? 0 : 1;
    const sore = feel?.sore ?? null;
    if (sore !== null) this.soreWhich = sore === -1 ? 0 : 1;
    this.sore += ((sore !== null ? 1 : 0) - this.sore) * approach(dt, 0.5);
    this.groom += ((grooming ? 1 : 0) - this.groom) * approach(dt, 0.35);
    if (grooming) this.groomPhase += dt;
    const picks = feel?.grazing === true || grooming;
    this.picking += ((picks ? 1 : 0) - this.picking) * approach(dt, 0.15);
    // One pick of both front pairs every half second.
    this.pickPhase += (TAU / 0.5) * dt;
    this.wiggle = feel?.wiggle ?? -1;
    this.arch += ((feel?.arch ?? 0) - this.arch) * approach(dt, 0.4);
    this.emerge = feel?.emerge ?? null;
    this.lid = feel?.lid ?? null;
    this.close = feel?.close === true;
    this.scratch += ((feel?.scratch ? 1 : 0) - this.scratch) * approach(dt, 0.08);
    const downstream = feel?.downstream ?? null;
    if (downstream !== null) this.streamAngle = downstream;
    this.stream += ((downstream !== null ? 1 : 0) - this.stream) * approach(dt, 0.5);
    this.pulse = feel?.pulse ?? null;
    const gut = feel?.gut ?? null;
    if (gut === null) this.gutFull = null;
    else if (this.gutFull === null) this.gutFull = gut;
    else this.gutFull += (gut - this.gutFull) * approach(dt, GUT_EASE);
  }

  /** How far a part pointing `angle` is turned toward the way the water runs, at most 25 degrees. */
  private downstreamTurn(angle: number, share = 1): number {
    if (this.stream < 0.001) return 0;
    const turn = Phaser.Math.Clamp(wrapAngle(this.streamAngle - angle), -STREAM_LEAN, STREAM_LEAN);
    return turn * this.stream * share;
  }

  /** Where the body is drawn: leaning toward what it looks at, flinching, trembling, rocking. */
  private lean(pose: RigPose): RigPose {
    const e = this.shown;
    const bl = this.bodyLengthPx;
    const toward = this.target
      ? Math.atan2(this.target.y - pose.y, this.target.x - pose.x)
      : pose.heading;
    const shake = e.tremble * (bl / 110);
    // Unsteady after a molt: the body sways from side to side as it moves, more when faster.
    const moving = Math.min(1, Math.hypot(pose.vx, pose.vy) / (0.6 * bl));
    const sway = this.wobble * moving * Math.sin(this.wobblePhase);
    const side = MOLT.unsteady.shift * bl * sway;
    return {
      ...pose,
      x:
        pose.x +
        Math.cos(toward) * e.lean * bl -
        Math.cos(pose.heading) * 0.15 * bl * this.flinch +
        shake * Math.sin(this.clock * 53) -
        Math.sin(pose.heading) * side,
      y:
        pose.y +
        Math.sin(toward) * e.lean * bl -
        Math.sin(pose.heading) * 0.15 * bl * this.flinch +
        shake * Math.cos(this.clock * 47) +
        Math.cos(pose.heading) * side,
      heading: pose.heading + e.rock * Math.sin(this.rockPhase) + MOLT.unsteady.turn * sway,
    };
  }

  /** Carapace, abdomen and tail fan. The abdomen follows the head like a chain. */
  private placeBody(dt: number, pose: RigPose, bl: number, scale: number): void {
    const heading = pose.heading;
    // Breathless, the sides of the shell flutter: the carapace swells a little across.
    const swell = 1 + BREATHLESS.swell * this.pant * Math.sin(this.pantPhase);
    this.carapace
      .setPosition(pose.x, pose.y)
      .setRotation(heading)
      .setScale(scale, scale * swell);
    this.placeLid(pose, bl, scale);
    this.placeHeart(pose, bl, scale);
    const gut = this.gutFull;
    this.lookOfGut(gut, scale);

    // Seen from above, a tail flip folds the abdomen under the body and shortens it.
    const stretch = (1 - 0.42 * this.fold) * (1 - 0.08 * this.shown.tuck);
    const relax = this.placed ? Math.exp(-dt / JOINT_LAG) : 0;

    let previous = heading;
    let tail = heading;
    let x = pose.x;
    let y = pose.y;
    for (let index = 0; index <= SEGMENTS; index++) {
      const lag = Phaser.Math.Clamp(
        angleDiff(this.angles[index] ?? previous, previous) * relax,
        -JOINT_LIMIT,
        JOINT_LIMIT,
      );
      const angle = previous + lag;
      this.angles[index] = angle;
      // The first-taste wiggle: the abdomen waves side to side twice.
      const wave = this.wiggle >= 0 ? WIGGLE_BEND * Math.sin(this.wiggle * 2 * TAU) : 0;
      // In the old shell the tail stays as it was, and the abdomen bends round to it.
      const bend = (this.emerge?.bend ?? 0) * Math.min(1, (index + 1) / SEGMENTS);
      const drawn =
        angle + bend + wave * Math.sin(Math.PI * Math.max(0, this.wiggle)) * (index / SEGMENTS);
      const joint = this.joints[index] as Point;
      joint.x = x;
      joint.y = y;

      if (index < SEGMENTS) {
        const length = SHRIMP.segmentLengths[index] as number;
        const halfWidth = SHRIMP.segmentHalfWidths[index] as number;
        (this.segments[index] as Phaser.GameObjects.Image)
          .setPosition(x, y)
          .setRotation(drawn)
          .setScale(
            ((scale * length * PLATE_OVERLAP) / PARTS.segment.length) * stretch,
            (scale * halfWidth) / PARTS.segment.halfWidth,
          );
        if (gut !== null) {
          // The gut runs the plate's own length, so the six pieces meet end to end.
          const piece = this.gutPieces[index] as Phaser.GameObjects.Image;
          piece
            .setPosition(x, y)
            .setRotation(drawn)
            .setScale((scale * length * stretch) / MARKS.gut.length, piece.scaleY);
        }
        x -= Math.cos(drawn) * length * bl * stretch;
        y -= Math.sin(drawn) * length * bl * stretch;
      }
      previous = angle;
      tail = drawn;
    }

    // The fan's free end points back from the tail; in a current it trails downstream.
    const fan =
      tail + this.shown.fanSway * Math.sin(this.swayPhase) + this.downstreamTurn(tail + Math.PI);
    this.telson
      .setPosition(x, y)
      .setRotation(fan)
      .setScale(scale * stretch, scale);
    // Écume's two dots, on the blades just behind the base of the fan (T55).
    this.dots.forEach((dot, index) => {
      const side = index === 0 ? -1 : 1;
      const back = MARKS.dot.back * bl;
      const across = side * MARKS.dot.side * bl;
      dot
        .setPosition(
          x - Math.cos(fan) * back - Math.sin(fan) * across,
          y - Math.sin(fan) * back + Math.cos(fan) * across,
        )
        .setScale(scale);
    });
    const inner = 0.12 + 0.3 * this.spread;
    const outer = 0.26 + 0.62 * this.spread;
    [-outer, outer, -inner, inner].forEach((angle, index) => {
      (this.uropods[index] as Phaser.GameObjects.Image)
        .setPosition(x, y)
        .setRotation(fan + angle)
        .setScale(scale * (1 - 0.25 * this.fold), scale);
    });
  }

  /**
   * An empty shell: the shell of the head lies apart, and under where it was
   * the narrow floor the legs hang from (T325). The eyes went with the body,
   * and so did all that shows through the shell of a living one.
   */
  private placeLid(pose: RigPose, bl: number, scale: number): void {
    const lid = this.lid;
    if (!lid) return;
    const { heading } = pose;
    const fx = Math.cos(heading);
    const fy = Math.sin(heading);
    this.carapace
      .setPosition(
        pose.x + (fx * lid.ahead - fy * lid.aside) * bl,
        pose.y + (fy * lid.ahead + fx * lid.aside) * bl,
      )
      .setRotation(heading + lid.turn);
    if (!this.floor) {
      const { scene } = this.root;
      this.floor = scene.add
        .image(0, 0, ensureTexture(scene, EMPTY_HEAD))
        .setOrigin(partOriginX(PARTS.carapace), 0.5)
        .setAlpha(0.55);
      this.carapace.setTexture(ensureTexture(scene, EMPTY_HEAD));
      this.root.addAt(this.floor, this.root.getIndex(this.telson));
      for (const eye of this.eyes) eye.setVisible(false);
    }
    this.floor
      .setPosition(pose.x, pose.y)
      .setRotation(heading)
      .setScale(scale * 0.8, scale * 0.62);
  }

  /** The heart, under the back of the carapace, swelling on each beat (doc 18, `pulse`). */
  private placeHeart(pose: RigPose, bl: number, scale: number): void {
    const pulse = this.pulse;
    const shown = pulse?.shown ?? 0;
    if (!pulse || shown <= 0.001) {
      if (this.heart.visible) this.heart.setVisible(false);
      return;
    }
    const ahead = MARKS.heart.ahead * bl;
    this.heart
      .setVisible(true)
      .setPosition(pose.x + Math.cos(pose.heading) * ahead, pose.y + Math.sin(pose.heading) * ahead)
      .setRotation(pose.heading)
      .setScale(scale * (1 + MARKS.heart.swell * pulse.swell))
      .setAlpha(MARKS.heart.alpha * shown);
  }

  /** Shows or hides the gut, and sets its colour, strength and width from how full it is. */
  private lookOfGut(full: number | null, scale: number): void {
    if (full === null) {
      if (this.gutSet !== -1) {
        for (const piece of this.gutPieces) piece.setVisible(false);
        this.gutSet = -1;
      }
      return;
    }
    const look = gutLook(full);
    for (const piece of this.gutPieces) piece.setScale(piece.scaleX, scale * look.thick);
    if (this.gutSet !== -1 && Math.abs(full - this.gutSet) < 0.01) return;
    this.gutSet = full;
    for (const piece of this.gutPieces) {
      piece.setVisible(true).setTint(rgb(look.color)).setAlpha(look.alpha);
    }
  }

  private placeHead(
    pose: RigPose,
    bl: number,
    scale: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
  ): void {
    [-1, 1].forEach((side, index) => {
      (this.eyes[index] as Phaser.GameObjects.Image)
        .setPosition(
          pose.x + fx * 0.288 * bl + rx * side * 0.034 * bl,
          pose.y + fy * 0.288 * bl + ry * side * 0.034 * bl,
        )
        .setRotation(pose.heading + side * EYE_REST + (this.eyeTurn[index] ?? 0))
        .setScale(scale);
      (this.scales[index] as Phaser.GameObjects.Image)
        .setPosition(
          pose.x + fx * 0.293 * bl + rx * side * 0.024 * bl,
          pose.y + fy * 0.293 * bl + ry * side * 0.024 * bl,
        )
        .setRotation(pose.heading + side * 0.2)
        .setScale(scale);
    });
  }

  /** Soft blobs under the body. They slide away and fade as the shrimp rises. */
  private placeShadows(pose: RigPose, bl: number): void {
    const flat = this.shown.flat;
    const offset =
      (SHADOW.contactPx + pose.height * SHADOW.perHeight * this.bodyLengthPx) * (1 - 0.6 * flat);
    const norm = Math.hypot(SHADOW.directionX, SHADOW.directionY);
    const ox = (SHADOW.directionX / norm) * offset;
    const oy = (SHADOW.directionY / norm) * offset;
    const grow = 1 + 0.28 * pose.height;
    const bed = pose.bed ?? 1;
    const alpha = (0.34 / (1 + 0.9 * pose.height)) * (1 + 0.25 * flat) * bed;
    this.shadowX = ox;
    this.shadowY = oy;
    this.shadowAlpha = (0.2 / (1 + 0.9 * pose.height)) * bed;
    const heading = pose.heading;
    const fan = this.angles[SEGMENTS] as number;
    const fanJoint = this.joints[SEGMENTS] as Point;
    const mid = this.joints[2] as Point;
    const rear = this.joints[4] as Point;

    const blobs: [number, number, number, number, number][] = [
      [
        pose.x + Math.cos(heading) * 0.17 * bl,
        pose.y + Math.sin(heading) * 0.17 * bl,
        heading,
        0.46,
        0.25,
      ],
      [mid.x, mid.y, this.angles[2] as number, 0.32, 0.21],
      [rear.x, rear.y, this.angles[4] as number, 0.3, 0.18],
      [
        fanJoint.x - Math.cos(fan) * 0.06 * bl,
        fanJoint.y - Math.sin(fan) * 0.06 * bl,
        fan,
        0.26,
        0.15 + 0.12 * this.spread,
      ],
    ];
    blobs.forEach(([x, y, rotation, length, width], index) => {
      (this.shadows[index] as Phaser.GameObjects.Image)
        .setPosition(x + ox, y + oy)
        .setRotation(rotation)
        .setDisplaySize(length * bl * grow, width * bl * grow)
        .setAlpha(alpha);
    });
  }

  /** Five pairs of walking legs. They step when walking and tuck in when swimming. */
  private drawLegs(
    pose: RigPose,
    bl: number,
    stroke: number,
    speed: number,
    fx: number,
    fy: number,
  ): void {
    const stepping = Math.min(1, speed / (1.2 * this.bodyLengthPx)) * (1 - this.tuck);
    const reach = bl * lerp(0.115, 0.045, this.tuck) * this.shown.legReach;
    const spreadOut = 1 - 0.5 * this.shown.flat;
    const heading = pose.heading;
    const width = 1.7 * stroke;
    const alpha = lerp(0.88, 0.55, this.tuck);

    for (const side of [-1, 1]) {
      for (let index = 0; index < LEG_ROOTS.length; index++) {
        const along = (LEG_ROOTS[index] as number) * bl;
        // Out from the body's side, at right angles to the heading.
        const out = heading + side * (Math.PI / 2);
        const rootX = pose.x + fx * along + Math.cos(out) * 0.05 * bl;
        const rootY = pose.y + fy * along + Math.sin(out) * 0.05 * bl;

        // Neighbouring legs, and the two legs of a pair, step out of time.
        const phase = this.gait + index * LEGS.apart + (side > 0 ? Math.PI : 0);
        const swing = Math.sin(phase) * 0.42 * stepping;
        // Grazing: the two front pairs reach down and in, one after the other.
        const front = index >= LEG_ROOTS.length - 2;
        const pick = front
          ? this.picking * Math.max(0, Math.sin(this.pickPhase + (index % 2) * Math.PI)) * 0.7
          : 0;
        // The premolt scratch: the last leg on the right reaches forward over the carapace.
        const scratching = index === 0 && side > 0 ? this.scratch : 0;
        const forward = lerp(
          lerp((LEG_ANGLES[index] as number) * spreadOut + swing + pick, -1.15, this.tuck),
          2.3,
          scratching,
        );
        const legReach = reach * (1 + 0.5 * scratching);
        const direction = heading + side * (Math.PI / 2 - forward);
        const kneeX = rootX + Math.cos(direction) * legReach * 0.58;
        const kneeY = rootY + Math.sin(direction) * legReach * 0.58;
        const shin = direction + side * 0.55;
        const footX = kneeX + Math.cos(shin) * legReach * 0.5;
        const footY = kneeY + Math.sin(shin) * legReach * 0.5;
        if (this.close) {
          this.limb(
            [
              [rootX, rootY, width * 1.25],
              [kneeX, kneeY, width * 0.9],
              [footX, footY, width * 0.3],
            ],
            this.legColor,
            alpha,
          );
          continue;
        }
        this.stroke([kneeX, kneeY, footX, footY], width * FOOT_WIDTH, this.footColor, alpha);
        this.stroke([rootX, rootY, kneeX, kneeY], width, this.legColor, alpha);
      }
    }
  }

  /** Five pairs of swimmerets under the abdomen, beating in a wave from front to back. */
  private drawSwimmerets(bl: number, stroke: number): void {
    // Breathless, they beat as if hovering, though the shrimp stands.
    const beating = Math.max(this.swim, BREATHLESS.beat * this.pant);
    const strength = lerp(0.16, 1, beating) * (1 - this.fold);
    const width = 2.6 * stroke;
    const alpha = lerp(0.4, 0.7, beating);

    for (let index = 0; index < 5; index++) {
      const angle = this.angles[index] as number;
      const from = this.joints[index] as Point;
      const to = this.joints[index + 1] as Point;
      const midX = (from.x + to.x) / 2;
      const midY = (from.y + to.y) / 2;
      const halfWidth = (SHRIMP.segmentHalfWidths[index] as number) * bl;
      const beat = 0.5 + 0.5 * Math.sin(this.flutter - index * 1.15);
      const length = bl * (0.012 + 0.055 * beat * strength);

      for (const side of [-1, 1]) {
        const out = angle + side * (Math.PI / 2);
        const rootX = midX + Math.cos(out) * halfWidth * 0.8;
        const rootY = midY + Math.sin(out) * halfWidth * 0.8;
        // Swept back from straight out.
        const direction = angle + side * (Math.PI / 2 + 0.6);
        const endX = rootX + Math.cos(direction) * length;
        const endY = rootY + Math.sin(direction) * length;
        if (this.close) {
          this.limb(
            [
              [rootX, rootY, width],
              [endX, endY, width * 0.45],
            ],
            this.swimmeretColor,
            alpha,
          );
          continue;
        }
        this.stroke([rootX, rootY, endX, endY], width, this.swimmeretColor, alpha);
      }
    }
  }

  /** The short forked pair between the eyes. They flick a little, always. */
  private drawAntennules(
    pose: RigPose,
    bl: number,
    stroke: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
  ): void {
    const width = 1.3 * stroke;
    for (const side of [-1, 1]) {
      const baseX = pose.x + fx * 0.3 * bl + rx * side * 0.012 * bl;
      const baseY = pose.y + fy * 0.3 * bl + ry * side * 0.012 * bl;
      const flick = this.shown.antennuleFlick * Math.sin(this.flickPhase + side * 1.3);
      const direction = pose.heading + side * (0.24 + flick);
      const forkX = baseX + Math.cos(direction) * 0.075 * bl;
      const forkY = baseY + Math.sin(direction) * 0.075 * bl;
      const tips = [-0.16, 0.16].map((fork): Point => ({
        x: forkX + Math.cos(direction + fork) * 0.09 * bl,
        y: forkY + Math.sin(direction + fork) * 0.09 * bl,
      }));
      if (this.close) {
        for (const tip of tips) {
          this.limb(
            [
              [baseX, baseY, width * 1.2],
              [forkX, forkY, width * 0.9],
              [tip.x, tip.y, width * 0.3],
            ],
            FEELER_COLOR,
            0.8,
          );
        }
        continue;
      }
      this.stroke([baseX, baseY, forkX, forkY], width, FEELER_COLOR, 0.85);
      for (const tip of tips) {
        this.stroke([forkX, forkY, tip.x, tip.y], width, FEELER_COLOR, 0.75);
      }
    }
  }

  /**
   * The long antennae. Each is a chain of points: the first is fixed to the
   * head, and every other one is drawn toward a resting curve but stays where
   * it was in the water for a moment, so the antennae trail behind movement.
   */
  private drawAntennae(
    dt: number,
    pose: RigPose,
    bl: number,
    stroke: number,
    fx: number,
    fy: number,
    rx: number,
    ry: number,
  ): void {
    const e = this.shown;
    const angle = e.antennaAngle + (2.2 - e.antennaAngle) * this.flinch;
    const curl = e.antennaCurl * (1 - 0.7 * (this.target ? e.aim : 0));
    // How fast the tip follows its rest: loose antennae trail, stiff ones are held.
    const tipRate = Math.max(1.2, 3.2 + (e.antennaStiff - 0.3) * 12);
    // Small steps keep the chain smooth however long the frame was.
    const steps = this.placed ? Math.min(12, Math.max(1, Math.ceil(dt / ANTENNA_STEP))) : 1;
    const stepTime = dt / steps;
    const turned = angleDiff(pose.heading, this.lastHeading);

    [-1, 1].forEach((side, which) => {
      const factor = which === 0 ? this.look.leftAntennaFactor : 1;
      const link = (this.look.antennaLength * factor * bl) / (ANTENNA_POINTS - 1);
      const chain = this.antennae[which] as Point[];
      const base = chain[0] as Point;
      const fromX = base.x;
      const fromY = base.y;
      const toX = pose.x + fx * 0.295 * bl + rx * side * 0.036 * bl;
      const toY = pose.y + fy * 0.295 * bl + ry * side * 0.036 * bl;
      // A slow sweep, out of time on the two sides.
      const sweep = e.antennaSweep * Math.sin(this.sweepPhase + which * 2.1);

      for (let step = 1; step <= steps; step++) {
        const share = step / steps;
        const heading = this.placed ? this.lastHeading + turned * share : pose.heading;
        base.x = this.placed ? fromX + (toX - fromX) * share : toX;
        base.y = this.placed ? fromY + (toY - fromY) * share : toY;

        let first = heading + side * (angle + sweep);
        let bendEach = curl;
        // Grooming: this antenna is drawn in and back, under the head, through the front legs.
        const groomSide = this.rubWhich ?? Math.floor(this.groomPhase / GROOM_SIDE) % 2;
        if (this.groom > 0.01 && which === groomSide) {
          first = heading + side * lerp(angle + sweep, -0.35, this.groom);
          bendEach = lerp(curl, -0.3, this.groom);
        } else if (this.sore > 0.01 && which === this.soreWhich) {
          // Sore: held low along the side, swept back and still.
          first = heading + side * lerp(angle + sweep, SORE.angle, this.sore);
          bendEach = lerp(curl, SORE.bend, this.sore);
        }
        if (this.target && e.aim > 0) {
          // Turn toward the target, a little apart so that the two do not cross.
          const toTarget = Math.atan2(this.target.y - base.y, this.target.x - base.x) + side * 0.07;
          first += wrapAngle(toTarget - first) * e.aim;
        }
        let previousLink = first;
        for (let index = 1; index < ANTENNA_POINTS; index++) {
          const before = chain[index - 1] as Point;
          const point = chain[index] as Point;
          const curve = first + side * index * bendEach;
          // In a current the antennae trail downstream, the tips most.
          const rest = curve + this.downstreamTurn(curve, index / (ANTENNA_POINTS - 1));
          if (this.placed) {
            // Stiff near the head, loose toward the tip.
            const pull = approach(stepTime, 1 / lerp(24, tipRate, index / (ANTENNA_POINTS - 1)));
            point.x += (before.x + Math.cos(rest) * link - point.x) * pull;
            point.y += (before.y + Math.sin(rest) * link - point.y) * pull;
          }
          // Each link keeps its length and bends only so far from the one before it.
          const wanted = this.placed ? Math.atan2(point.y - before.y, point.x - before.x) : rest;
          const bend = Phaser.Math.Clamp(
            angleDiff(wanted, previousLink),
            -ANTENNA_BEND,
            ANTENNA_BEND,
          );
          previousLink += bend;
          point.x = before.x + Math.cos(previousLink) * link;
          point.y = before.y + Math.sin(previousLink) * link;
        }
      }

      if (this.close) {
        this.limb(
          chain.map((point, index): LimbPoint => {
            const along = index / (ANTENNA_POINTS - 1);
            return [point.x, point.y, lerp(1.9, 0.5, along) * stroke];
          }),
          FEELER_COLOR,
          0.8,
        );
        return;
      }
      // Thinner and fainter toward the tip.
      const runs: [number, number, number, number][] = [
        [0, 5, 1.7, 0.9],
        [5, 9, 1.3, 0.8],
        [9, ANTENNA_POINTS - 1, 1, 0.65],
      ];
      for (const [from, to, width, alpha] of runs) {
        const path: number[] = [];
        for (let index = from; index <= to; index++) {
          const point = chain[index] as Point;
          path.push(point.x, point.y);
        }
        this.stroke(path, width * stroke, FEELER_COLOR, alpha);
      }
    });

    this.lastHeading = pose.heading;
  }

  /** Draw a limb seen from close, round at its joints and tapering, and its shadow on the bed. */
  private limb(points: readonly LimbPoint[], color: number, alpha: number): void {
    const edge = ribbon(rounded(points));
    this.lineShadows.fillStyle(SHADOW_COLOR, this.shadowAlpha);
    this.lineShadows.fillPoints(
      edge.map(({ x, y }) => new Phaser.Math.Vector2(x + this.shadowX, y + this.shadowY)),
      true,
    );
    this.lines.fillStyle(color, alpha);
    this.lines.fillPoints(
      edge.map(({ x, y }) => new Phaser.Math.Vector2(x, y)),
      true,
    );
  }

  /** Draw a thin line through the points (x, y, x, y, ...) and its shadow on the bed. */
  private stroke(path: readonly number[], width: number, color: number, alpha: number): void {
    const shadow = this.lineShadows;
    shadow.lineStyle(width * 1.4, SHADOW_COLOR, this.shadowAlpha);
    shadow.beginPath();
    const line = this.lines;
    line.lineStyle(width, color, alpha);
    line.beginPath();
    for (let index = 0; index < path.length; index += 2) {
      const x = path[index] as number;
      const y = path[index + 1] as number;
      if (index === 0) {
        shadow.moveTo(x + this.shadowX, y + this.shadowY);
        line.moveTo(x, y);
      } else {
        shadow.lineTo(x + this.shadowX, y + this.shadowY);
        line.lineTo(x, y);
      }
    }
    shadow.strokePath();
    line.strokePath();
  }
}
