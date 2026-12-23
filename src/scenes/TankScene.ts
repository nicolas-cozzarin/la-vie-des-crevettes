import Phaser from 'phaser';
import { ensureTexture } from '../art/TextureFactory';
import { IMAGE_SCALE } from '../art/fit';
import { TANK_RIM, TANK_WALL_FOOT, TANK_WHITE } from '../art/painters/farm';
import { DEPTH } from '../config';
import { Motes, type Mote } from '../core/drift/plankton';
import { Crowd, scatterCrowd, type Postlarva } from '../core/farm/crowd';
import { Drawdown } from '../core/farm/drawdown';
import { tankMotes } from '../core/farm/tankFood';
import type { Round } from '../core/farm/tankMotion';
import type { BondStage } from '../core/feelings/types';
import { seededRandom } from '../core/random';
import { FOODS } from '../data/foods';
import { DRIFT, FARM } from '../data/tuning';
import type { AimId } from '../systems/FarmGuide';
import { FarmRoomScene, type RoomLook } from './FarmRoomScene';

/** How deep the wall is drawn, from its outer lip to the shade on the floor, in pixels. */
const WALL_DEPTH = 150;
/** Stretches of wall round the tank: enough that the straight pieces read as one curve. */
const WALL_PIECES = 180;
/** The postlarvae are clear: against white, what shows is the dark of their edges and gut. */
const BODY_ON_WHITE = 0x4f5c59;
/** The others a little paler than the player's own, so the player is found again at a glance. */
const OTHERS_ON_WHITE = 0x6d7a76;
/** Mote pictures are drawn this much wider than the mote, for the halo (as in the Drift). */
const MOTE_HALO = 1.6;
/** BL within which the others are company. */
const COMPANY = 4;

/**
 * The other life's first part, the hatchery's tank (doc 18, level 4; T153):
 * a round white floor under hard light that never changes, the same white
 * wall whichever way the postlarva swims, hundreds of others of one age
 * packed close, and clouds of microalgae to eat. Hide finds nothing. Two aims
 * (D50, T191): find food, then find the edge. Once both are over the water is
 * drawn down through the drain in the middle, everyone is carried toward it,
 * and the light goes. Then the bag.
 */
export class TankScene extends FarmRoomScene {
  protected readonly part = 'tank' as const;
  protected readonly gameKey = 'Tank' as const;
  private crowd!: Crowd;
  private crowdImages = new Map<Postlarva, Phaser.GameObjects.Image>();
  private motes!: Motes;
  private moteImages = new Map<Mote, Phaser.GameObjects.Image>();
  private eaten = 0;
  private drawdown!: Drawdown;
  private drain: Round = { x: 0, y: 0, r: 0 };
  /** Seconds since the tank opened, until its first aim. */
  private settled = 0;
  private random: () => number = Math.random;
  /** What the tank is at: before its first aim, at one of them, or running out. */
  private stage: 'opening' | 'eat' | 'between' | 'edge' | 'draining' = 'opening';

  constructor() {
    super('Tank');
  }

  protected roomLook(): RoomLook {
    return {
      length: FARM.tank.length,
      radius: FARM.tank.radius,
      zoom: 1,
      slow: 1,
      background: TANK_WHITE,
      follows: true,
      bodyTint: BODY_ON_WHITE,
      edges: 1,
    };
  }

  /** Halfway out from the drain, on a way of its own each time. */
  protected override startAt(room: Round): { x: number; y: number } {
    this.random = seededRandom(Date.now() >>> 0);
    const angle = this.random() * Math.PI * 2;
    return {
      x: room.x + Math.cos(angle) * room.r * 0.55,
      y: room.y + Math.sin(angle) * room.r * 0.55,
    };
  }

  protected build(room: Round, start: { x: number; y: number }): void {
    this.paintTank(room);
    this.drain = { x: room.x, y: room.y, r: FARM.tank.drain };
    this.drawdown = new Drawdown(FARM.tank.drawdown, FARM.tank.length);
    this.eaten = 0;
    this.stage = 'opening';
    this.settled = 0;

    // The drain in the middle, a round screen over the pipe.
    this.add
      .image(room.x, room.y, ensureTexture(this, 'farm.tank.drain'))
      .setDisplaySize(this.drain.r * 2, this.drain.r * 2)
      .setDepth(DEPTH.groundObjects);

    const clear = { x: start.x, y: start.y, r: FARM.tank.crowd.keep * 1.5 };
    const inside = { x: room.x, y: room.y, r: this.room.r };
    const members = scatterCrowd(inside, FARM.tank.crowd, this.random, clear);
    this.crowd = new Crowd(members, FARM.tank.crowd, this.random);
    this.crowdImages = new Map();
    const key = ensureTexture(this, 'larva.late');
    for (const one of members) {
      const image = this.add
        .image(one.x, one.y, key)
        .setDepth(DEPTH.midWater + 2)
        .setTint(OTHERS_ON_WHITE)
        .setAlpha(0.9)
        .setVisible(false);
      this.crowdImages.set(one, image);
    }

    const motes = tankMotes(inside, FARM.tank.motes.clouds, FARM.tank.motes, this.random, clear);
    this.motes = new Motes(motes, FARM.tank.motes, 0);
    this.moteImages = new Map();
    for (const mote of motes) {
      const image = this.add
        .image(mote.x, mote.y, ensureTexture(this, `food.microalgae.${mote.look}`))
        .setRotation(mote.turn)
        .setDepth(DEPTH.midWater);
      image.setScale((mote.size * MOTE_HALO) / image.width);
      this.moteImages.set(mote, image);
    }
  }

  protected override carry(x: number, y: number): { x: number; y: number } {
    return this.drawdown.carry(this.clock.time, x, y, this.drain);
  }

  protected override stepRoom(dt: number): void {
    const time = this.clock.time;
    this.crowd.step(dt, this.room, this.motion, (x, y) =>
      this.drawdown.carry(time, x, y, this.drain),
    );
    this.motes.step(dt);
    if (this.drawdown.open(time)) {
      for (const mote of this.motes.motes) {
        const moved = this.drawdown.carry(time, mote.x, mote.y, this.drain);
        mote.x += moved.x * dt;
        mote.y += moved.y * dt;
      }
    }
    this.eat();
  }

  /** The tank waits, its drain shut, until both aims are over. */
  protected override waitAt(): number {
    return this.stage === 'draining' ? Infinity : FARM.tank.drawdown.start;
  }

  protected override stepAims(dt: number): void {
    const { guide } = this;
    switch (this.stage) {
      case 'opening':
        guide.say('start');
        this.settled += dt;
        if (this.settled < FARM.aims.settle) return;
        guide.ask('eat', 'eat');
        this.stage = 'eat';
        return;
      case 'eat':
        if (this.eaten < FARM.tank.motes.fed) return;
        guide.finish('eat');
        guide.card('greenWater');
        this.stage = 'between';
        return;
      case 'between':
        // The fact is said before the next aim is asked.
        if (!this.ready(dt)) return;
        guide.ask('edge', 'edge');
        this.stage = 'edge';
        return;
      case 'edge':
        if (!this.motion.atWall(this.room, 2)) return;
        guide.finish('edge');
        guide.say('wall');
        this.stage = 'draining';
        return;
      case 'draining':
        if (this.drawdown.open(this.clock.time)) guide.say('drain');
    }
  }

  /** Not eaten, or the wall not found: the tank goes on without it. */
  protected override aimOver(aim: AimId): void {
    if (aim === 'eat') this.stage = 'between';
    if (aim === 'edge') this.stage = 'draining';
  }

  protected override drawRoom(): void {
    const view = this.cameras.main.worldView;
    const margin = DRIFT.length.late * 1.5;
    const left = view.x - margin;
    const right = view.right + margin;
    const top = view.y - margin;
    const bottom = view.bottom + margin;
    const length = DRIFT.length.late;
    for (const [one, image] of this.crowdImages) {
      const shown = one.x > left && one.x < right && one.y > top && one.y < bottom;
      image.setVisible(shown);
      if (!shown) continue;
      const scale = (length * 2 * one.size) / image.width;
      image.setPosition(one.x, one.y).setRotation(one.heading).setScale(scale);
    }
    for (const [mote, image] of this.moteImages) image.setPosition(mote.x, mote.y);
  }

  protected override neighbours(): BondStage[] {
    const near = this.crowd.near(this.motion.x, this.motion.y, COMPANY * DRIFT.length.late);
    return new Array<BondStage>(Math.min(near, 8)).fill('stranger');
  }

  protected override dim(): number {
    return this.drawdown.dark(this.clock.time);
  }

  protected override snapshot() {
    return {
      ...super.snapshot(),
      others: this.crowd.members.length,
      near: this.crowd.near(this.motion.x, this.motion.y, COMPANY * DRIFT.length.late),
      motes: this.motes.motes.length,
      eaten: this.eaten,
      drawdown: this.drawdown.through(this.clock.time),
    };
  }

  protected next(): void {
    this.scene.start('Bag', { life: this.life, explore: this.explore });
  }

  /** A mote that touches the mouth is eaten, as in the Drift. */
  private eat(): void {
    const bl = DRIFT.length.late;
    const heading = this.motion.heading;
    const mouthX = this.motion.x + Math.cos(heading) * bl * 0.5;
    const mouthY = this.motion.y + Math.sin(heading) * bl * 0.5;
    for (const mote of this.motes.eat(mouthX, mouthY, DRIFT.reach * bl)) {
      this.eaten += 1;
      if (this.eaten === 1) this.guide.say('narr.c0.taste');
      const first = !this.life.discoveries.has('food.microalgae');
      this.life.discoveries.add('food.microalgae');
      this.feelings.eat(FOODS.microalgae.removes);
      this.bus.emit('food:eaten', {
        who: 'player',
        kind: 'microalgae',
        first,
        full: this.feelings.values.hunger < 0.15,
        patchId: `mote.${mote.id}`,
      });
      const image = this.moteImages.get(mote);
      this.moteImages.delete(mote);
      if (image) {
        this.tweens.add({
          targets: image,
          alpha: 0,
          scale: image.scale * 0.4,
          x: mouthX,
          y: mouthY,
          duration: 220,
          onComplete: () => image.destroy(),
        });
      }
    }
  }

  private paintTank(room: Round): void {
    // The rim picture's wall stands at `TANK_RIM` of its half-width.
    const size = (room.r * 2) / TANK_RIM;
    this.add
      .tileSprite(room.x, room.y, size, size, ensureTexture(this, 'farm.tank.floor'))
      .setTileScale(1 / IMAGE_SCALE)
      .setDepth(DEPTH.bed);
    // White beyond the wall, then the wall itself over its edge, in
    // stretches turned to face the middle, its foot on the round. Both lie
    // under the postlarva, which never swims past the foot.
    this.add
      .image(room.x, room.y, ensureTexture(this, 'farm.tank.rim'))
      .setDisplaySize(size, size)
      .setDepth(DEPTH.bed + 1);
    const middle = room.r + (TANK_WALL_FOOT - 0.5) * WALL_DEPTH;
    const width = ((Math.PI * 2 * middle) / WALL_PIECES) * 1.03;
    const key = ensureTexture(this, 'farm.tank.wall');
    for (let index = 0; index < WALL_PIECES; index++) {
      const angle = (index / WALL_PIECES) * Math.PI * 2;
      this.add
        .image(room.x + Math.cos(angle) * middle, room.y + Math.sin(angle) * middle, key)
        .setDisplaySize(width, WALL_DEPTH)
        .setRotation(angle + Math.PI / 2)
        .setDepth(DEPTH.bed + 2);
    }
  }
}
