import type Phaser from 'phaser';
import { MOOD_EXPRESSIONS, STAGE_LOOKS, withConditions } from '../art/expressions';
import { ensureTexture } from '../art/TextureFactory';
import { DEPTH } from '../config';
import type { OtherShrimp } from '../core/activity/Activity';
import { Crowding, PondCrowd, type PondFloor, type Stranger } from '../core/farm/pondCrowd';
import { Scrape } from '../core/farm/scrape';
import type { BondStage } from '../core/feelings/types';
import { seedOf } from '../core/random';
import type { AreaDef, FarmPondDef } from '../data/areas/types';
import { FARM } from '../data/tuning';
import { ShrimpRig } from '../entities/ShrimpRig';

/** The pale shape's picture (`pond.shape`): 180 by 80 design pixels, the body 140 of them. */
const SHAPE = { width: 180, height: 80, body: 140 };
/** The far strangers: a body's colour seen through the green water, and how much shows at most. */
const SHAPE_TINT = 0xa3b0a0;
const SHAPE_ALPHA = 0.55;
/**
 * The near strangers a little greyer than the player's own body, so the
 * player is found again at a glance, and fading toward the shapes' look as
 * they go further: from full at `RIG_FULL` BL to `RIG_FAR` at the edge of
 * those drawn whole.
 */
const RIG_TINT = 0xbac6bf;
const RIG_FULL = 1.1;
const RIG_FAR = 0.6;
/** A wheel's picture is 640 by 360; drawn this many BL along the water's way. */
const WHEEL_LENGTH = 13;
/** How much of a wheel shows through the water, and how fast its paddles come round. */
const WHEEL_ALPHA = 0.55;
const WHEEL_TURNS = 2.2;
/** Seconds a stranger flinches after it has bumped the shrimp, or been met by its flip. */
const FLINCH = 0.35;
const STILL_FEEL = MOOD_EXPRESSIONS.calm;
/** Stranger ids begin so: a greeting with one bonds nobody. */
export const STRANGER = 'stranger.';

interface Drawn {
  rig: ShrimpRig;
  /** Who it draws now, or null while it waits. */
  who: Stranger | null;
}

/**
 * The other life's pond from inside (doc 18, level 4; T155): the strangers
 * round the view, the nearest drawn with the whole body and the rest as
 * shapes in the green; whether the shrimp is crowded; the paddle wheels
 * churning at the surface; and Hide scraping the liner. Built only for the
 * farm pond.
 */
export class FarmPond {
  readonly crowd: PondCrowd;
  readonly scrape = new Scrape(FARM.pond.scrape);
  private readonly crowding = new Crowding(FARM.pond.crowded);
  private readonly rigs: Drawn[] = [];
  private readonly shapes: Phaser.GameObjects.Image[] = [];
  private readonly wheels: { a: Phaser.GameObjects.Image; b: Phaser.GameObjects.Image }[] = [];
  private readonly flinch = new Map<string, number>();
  private readonly shapeKey: string;
  private time = 0;
  private sinceBump = Infinity;
  /** On the last step: crowded, and how many were within reach. */
  crowded = false;
  close = 0;
  /** The water is thin now (T156). */
  private thin = false;
  /** Where the shrimp was on the last step. */
  private last: { x: number; y: number } | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    area: AreaDef & { farmPond: FarmPondDef },
    private readonly bl: number,
  ) {
    const bank = Math.max(0, ...(area.walls ?? []).map((wall) => wall.depth));
    const floor: PondFloor = {
      x: bank,
      y: bank,
      w: area.size.w - bank * 2,
      h: area.size.h - bank * 2,
    };
    this.crowd = new PondCrowd(FARM.pond.crowd, floor, bl, seedOf(`${area.id}:strangers`));
    this.shapeKey = ensureTexture(scene, 'pond.shape');
    for (let index = 0; index < FARM.pond.rigs.count; index++) {
      const rig = new ShrimpRig(scene, bl, DEPTH.bedAnimals - 0.5, {
        ...STAGE_LOOKS.subAdult,
        tint: RIG_TINT,
      });
      rig.setVisible(false);
      this.rigs.push({ rig, who: null });
    }
    const key = ensureTexture(scene, 'farm.pond.wheel');
    const width = WHEEL_LENGTH * bl;
    const height = (width * 360) / 640;
    for (const wheel of area.farmPond.wheels) {
      const make = () =>
        scene.add
          .image(wheel.x, wheel.y, key)
          .setDisplaySize(width, height)
          .setRotation(wheel.heading)
          .setDepth(DEPTH.surfaceLight - 1);
      const a = make();
      // The second, a little on along the way the paddles go: crossfaded, the paddles seem to pass.
      const step = 0.25 * bl;
      const b = make().setPosition(
        wheel.x + Math.cos(wheel.heading) * step,
        wheel.y + Math.sin(wheel.heading) * step,
      );
      this.wheels.push({ a, b });
    }
  }

  /**
   * One step of the strangers. `carry`: pixels a second the water moves at a
   * point. Returns whether a stranger walked into the shrimp and startles it
   * now (no more often than `FARM.pond.bump.every`), and whether one touches
   * it, which stops a tail flip short.
   */
  step(
    dt: number,
    player: { x: number; y: number },
    carry: (x: number, y: number) => { x: number; y: number },
  ): { startle: boolean; met: boolean } {
    this.sinceBump += dt;
    this.last = { x: player.x, y: player.y };
    this.crowd.around(player.x, player.y);
    const { bumped, met } = this.crowd.step(dt, player, carry);
    const p = FARM.pond;
    this.close = this.crowd.near(player.x, player.y, p.crowded.within * this.bl);
    this.crowded = this.crowding.step(dt, this.close);
    const startle = bumped && this.sinceBump >= p.bump.every;
    if (startle) this.sinceBump = 0;
    if (bumped || met) {
      for (const one of this.crowd.nearest(player.x, player.y, p.crowd.touch * this.bl * 1.2, 1)) {
        this.flinch.set(one.id, FLINCH);
      }
    }
    return { startle, met };
  }

  /**
   * The time of day and the shrimp's state, as the strangers answer them
   * (T156): at night they move more, in thin water they rise and drift to
   * the banks, and while the shrimp is soft they walk into it.
   */
  setState(state: { night: boolean; thin: boolean; soft: boolean }): void {
    this.crowd.setNight(state.night);
    this.crowd.setThin(state.thin);
    this.crowd.setSoft(state.soft);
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
      .nearest(x, y, 2.2 * this.bl, 4)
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

  /** Draws them: the nearest with the whole body, the rest as shapes in the green. */
  draw(dt: number, player: { x: number; y: number }): void {
    this.time += dt;
    for (const [id, left] of this.flinch) {
      if (left - dt <= 0) this.flinch.delete(id);
      else this.flinch.set(id, left - dt);
    }
    const p = FARM.pond;
    const bl = this.bl;
    const distance = (one: Stranger) => Math.hypot(one.x - player.x, one.y - player.y);
    // Rigs let go of those gone too far, or let go of the crowd altogether.
    const members = new Set(this.crowd.members);
    for (const drawn of this.rigs) {
      if (drawn.who && (!members.has(drawn.who) || distance(drawn.who) > p.rigs.leave * bl)) {
        drawn.who = null;
        drawn.rig.setVisible(false);
      }
    }
    const held = new Set(this.rigs.map((drawn) => drawn.who).filter((who) => who !== null));
    for (const one of this.crowd.nearest(player.x, player.y, p.rigs.within * bl, p.rigs.count)) {
      if (held.has(one)) continue;
      const free = this.rigs.find((drawn) => drawn.who === null);
      if (!free) break;
      free.who = one;
      free.rig.setVisible(true);
      held.add(one);
    }
    const reach = Math.max(0.01, p.rigs.leave - RIG_FULL);
    for (const { rig, who } of this.rigs) {
      if (!who) continue;
      rig.setGrowth(who.size);
      const far = Math.min(1, Math.max(0, (distance(who) / bl - RIG_FULL) / reach));
      rig.setAlpha(1 - (1 - RIG_FAR) * far);
      rig.update(
        dt,
        {
          x: who.x,
          y: who.y,
          heading: who.heading,
          mode: who.swimming ? 'swim' : who.walking ? 'walk' : 'rest',
          vx: who.vx,
          vy: who.vy,
          height: who.swimming ? 1 : 0,
        },
        {
          expression: withConditions(STILL_FEEL, () => false),
          afraid: false,
          target: null,
          startled: this.flinch.has(who.id),
          // In thin water their sides flutter too (doc 18, `thinWater`).
          breathless: this.thin,
        },
      );
    }
    // The rest, as far as the eye reaches through the green.
    const shapeWidth = (SHAPE.width / SHAPE.body) * bl;
    const shapeHeight = (shapeWidth * SHAPE.height) / SHAPE.width;
    let used = 0;
    for (const one of this.crowd.members) {
      if (held.has(one)) continue;
      const away = distance(one);
      if (away > p.shapes * bl) continue;
      let image = this.shapes[used];
      if (!image) {
        image = this.scene.add
          .image(0, 0, this.shapeKey)
          .setTint(SHAPE_TINT)
          .setDepth(DEPTH.bedAnimals - 1);
        this.shapes.push(image);
      }
      used += 1;
      image
        .setVisible(true)
        .setPosition(one.x, one.y)
        .setRotation(one.heading)
        .setDisplaySize(shapeWidth * one.size, shapeHeight * one.size)
        .setAlpha(SHAPE_ALPHA * Math.min(1, (p.shapes * bl - away) / bl));
    }
    for (let index = used; index < this.shapes.length; index++) {
      this.shapes[index]?.setVisible(false);
    }
    // The paddles come round.
    const turn = 0.5 + 0.5 * Math.sin(this.time * WHEEL_TURNS * Math.PI * 2);
    for (const { a, b } of this.wheels) {
      a.setAlpha(WHEEL_ALPHA * (0.35 + 0.65 * turn));
      b.setAlpha(WHEEL_ALPHA * (1 - 0.65 * turn));
    }
  }

  /** For the browser test and the debug snapshot. */
  get shown(): { rigs: number; shapes: number } {
    return {
      rigs: this.rigs.filter((drawn) => drawn.who !== null).length,
      shapes: this.shapes.filter((image) => image.visible).length,
    };
  }

  destroy(): void {
    for (const { rig } of this.rigs) rig.destroy();
    for (const image of this.shapes) image.destroy();
    for (const { a, b } of this.wheels) {
      a.destroy();
      b.destroy();
    }
    this.rigs.length = 0;
    this.shapes.length = 0;
    this.wheels.length = 0;
  }
}
