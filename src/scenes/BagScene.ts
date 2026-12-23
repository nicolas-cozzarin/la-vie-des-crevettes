import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { BAG_WATER } from '../art/painters/farm';
import { DEPTH } from '../config';
import { Bag } from '../core/farm/bag';
import { Crowd, scatterCrowd, type Postlarva } from '../core/farm/crowd';
import type { Round } from '../core/farm/tankMotion';
import type { BondStage } from '../core/feelings/types';
import { seededRandom } from '../core/random';
import { DRIFT, FARM } from '../data/tuning';
import { FarmRoomScene, type RoomLook } from './FarmRoomScene';

/** Dim, beyond the plastic: the colour of the plastic's own edges, so they never show. */
const OUTSIDE = '#283436';
const OUTSIDE_RGB = { r: 0x28, g: 0x34, b: 0x36 };
/** The pond's water coming into the bag, tinting it green (doc 04, "Farm pond"). */
const POND_TINT = 0x5d7a3a;
/** How green the bag's water is at the last. */
const POND_SHARE = 0.55;
/** The light as the bag opens over the pond, and what the pond fades in from. */
export const BAG_OPEN_LIGHT = { r: 214, g: 224, b: 190 };
/** The others in the dim, a little darker than the player's own. */
const OTHERS_TINT = 0xc3cfcb;
/** How open the bag is when its plastic has gone from view. */
const PLASTIC_GONE = 0.2;
/** Pixels the bag's mouth opens out to, as it pours. */
const OPEN_WIDE = 900;

/**
 * The other life's second part, the bag (doc 18, level 4; T154): a little
 * cold water in plastic, 3 BL across, others pressed close, the cold
 * slowing everything. Set floating on the pond, the bag stills, the warmth
 * comes back by degrees and the pond's water is let in, so its taste
 * changes slowly (T151). The aim is to wait for that warmth (D50), and the
 * card of the tank and the pond comes with it.
 * Then the bag opens, the light comes, and its water pours out into the pond.
 */
export class BagScene extends FarmRoomScene {
  protected readonly part = 'bag' as const;
  protected readonly gameKey = 'Bag' as const;
  private bag = new Bag(FARM.bag);
  private crowd!: Crowd;
  private crowdImages = new Map<Postlarva, Phaser.GameObjects.Image>();
  private plastic!: Phaser.GameObjects.Image;
  /** The dim round the plastic, fading with it as the bag opens. */
  private backdrop!: Phaser.GameObjects.Rectangle;
  private taste!: Phaser.GameObjects.Graphics;
  private radius = FARM.bag.radius;
  private asked = false;

  constructor() {
    super('Bag');
  }

  protected roomLook(): RoomLook {
    return {
      length: FARM.bag.length,
      radius: FARM.bag.radius,
      zoom: FARM.bag.zoom,
      slow: FARM.bag.cold,
      background: OUTSIDE,
      follows: false,
      lightFloor: false,
      edges: 0,
    };
  }

  protected build(room: Round, start: { x: number; y: number }): void {
    this.bag = new Bag(FARM.bag);
    this.radius = this.room.r;
    this.asked = false;
    // The plastic, its round of water on the bag's.
    const height = (room.r * 2) / BAG_WATER;
    const picture = ensureTexture(this, 'farm.bag');
    this.backdrop = this.add
      .rectangle(room.x, room.y, height * 12, height * 12, Number(`0x${OUTSIDE.slice(1)}`))
      .setDepth(DEPTH.bed - 1);
    this.plastic = this.add.image(room.x, room.y, picture).setDepth(DEPTH.bed);
    this.plastic.setDisplaySize((height * this.plastic.width) / this.plastic.height, height);
    // The pond's water, let in by degrees.
    this.taste = this.add
      .graphics()
      .setDepth(DEPTH.bed + 1)
      .setAlpha(0);
    this.taste.fillStyle(POND_TINT, 1);
    this.taste.fillCircle(room.x, room.y, room.r);

    const random = seededRandom(Date.now() >>> 0);
    const inside = { x: room.x, y: room.y, r: this.room.r };
    // Pressed close: only a body's width is left clear round the player.
    const members = scatterCrowd(inside, FARM.bag.crowd, random, {
      ...start,
      r: FARM.bag.crowd.apart,
    });
    this.crowd = new Crowd(members, FARM.bag.crowd, random);
    this.crowdImages = new Map();
    const key = this.larvaAt(0);
    for (const one of members) {
      const image = this.add
        .image(one.x, one.y, key)
        .setDepth(DEPTH.midWater + 2)
        .setTint(OTHERS_TINT)
        .setAlpha(0.85);
      this.crowdImages.set(one, image);
    }
  }

  protected override carry(): { x: number; y: number } {
    return this.bag.carry(this.clock.time);
  }

  protected override stepRoom(dt: number): void {
    const time = this.clock.time;
    // Open, the bag's mouth widens and lets everyone out.
    this.room.r = this.radius + OPEN_WIDE * this.bag.opened(time);
    const moved = this.bag.carry(time);
    this.crowd.step(dt, this.room, this.motion, () => moved);
  }

  /** One aim, to wait: nothing else can be done here (D50, T191). */
  protected override stepAims(): void {
    const time = this.clock.time;
    if (!this.asked) {
      this.asked = true;
      this.guide.ask('warm', 'cold');
    }
    if (time < FARM.bag.felt || !this.guide.finish('warm')) return;
    this.guide.say('warm');
    this.guide.card('tankToPond');
  }

  protected override drawRoom(): void {
    const time = this.clock.time;
    const length = DRIFT.length.late;
    for (const [one, image] of this.crowdImages) {
      image.setTexture(this.larvaAt(one.beat));
      const scale = (length * 2 * one.size) / image.width;
      image.setPosition(one.x, one.y).setRotation(one.heading).setScale(scale);
    }
    // Open, the plastic goes quickly and the light comes in its place, and
    // only then does the view follow the water out, so the picture's edge
    // never shows.
    const opened = this.bag.opened(time);
    const left = Math.max(0, 1 - opened / PLASTIC_GONE);
    this.taste.setAlpha(POND_SHARE * this.bag.taste(time) * left);
    this.plastic.setAlpha(left);
    this.backdrop.setAlpha(left);
    const light = Math.min(1, opened * 2.5);
    const mixed = (from: number, to: number) => Math.round(from + (to - from) * light);
    const { r, g, b } = BAG_OPEN_LIGHT;
    this.cameras.main.setBackgroundColor(
      Phaser.Display.Color.GetColor(
        mixed(OUTSIDE_RGB.r, r),
        mixed(OUTSIDE_RGB.g, g),
        mixed(OUTSIDE_RGB.b, b),
      ),
    );
  }

  protected override neighbours(): BondStage[] {
    const near = this.crowd.near(this.motion.x, this.motion.y, 4 * DRIFT.length.late);
    return new Array<BondStage>(Math.min(near, 8)).fill('stranger');
  }

  protected override dim(): number {
    return this.bag.dim(this.clock.time);
  }

  protected override slowNow(): number {
    return this.bag.slow(this.clock.time);
  }

  protected override tilt(): number {
    return this.bag.tilt(this.clock.time);
  }

  protected override following(): boolean {
    return this.bag.opened(this.clock.time) >= PLASTIC_GONE;
  }

  protected override endColor() {
    return BAG_OPEN_LIGHT;
  }

  protected override snapshot() {
    return {
      ...super.snapshot(),
      others: this.crowd.members.length,
      phase: this.bag.phase(this.clock.time),
      taste: this.bag.taste(this.clock.time),
    };
  }

  protected next(): void {
    this.scene.start('Play', {
      area: 'pond',
      life: this.life,
      explore: this.explore,
      arriving: true,
      arrivingFrom: BAG_OPEN_LIGHT,
    });
  }
}
