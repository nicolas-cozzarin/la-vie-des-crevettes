import type Phaser from 'phaser';
import { MOOD_EXPRESSIONS, withConditions, type RigLook } from '../art/expressions';
import { SHRIMP } from '../art/shrimpParts';
import { emerging, type Emerging } from '../core/molt/emerge';
import { bodyScale, viewShare } from '../core/molt/growth';
import { Molt, type MoltEvent } from '../core/molt/Molt';
import { seededRandom } from '../core/random';
import type { RigFeel, RigPose } from '../entities/ShrimpRig';
import { MOLT } from '../data/tuning';
import { ShrimpRig } from '../entities/ShrimpRig';

/** The body where it can be moved: the player's motion, or another shrimp's. */
type Body = RigPose;
type Mover = (x: number, y: number, dx: number, dy: number) => { x: number; y: number };

/** The empty shell, a pale copy of the body, still and drifting slowly off. */
interface Shell {
  rig: ShrimpRig;
  pose: RigPose;
  age: number;
  /** Seconds since the molt began: it comes to be seen as it loosens. */
  since: number;
  /** The side the body comes out on: 1 to the right of its heading, -1 to the left. */
  side: 1 | -1;
  /** Where the body will be once it is out. */
  end: Place;
  /** Where the last step of the molt put the body. */
  was: { x: number; y: number };
}

interface Place {
  x: number;
  y: number;
  heading: number;
}

const STILL = withConditions(MOOD_EXPRESSIONS.calm, (condition) => condition === 'frozen');
const SEGMENTS = SHRIMP.segmentLengths;
/** From here on the closer view shows the limbs of the body and of its shell in full (`RigFeel.close`). */
export const CLOSE = 0.3;
/** Seconds the old shell takes to be told apart from the body as the molt begins. */
const LOOSENS = 0.8;

/**
 * A shrimp's molt on screen (doc 10, "Molting"; doc 14, "Molt"): the
 * scratching while it waits, the shell of the head coming off, the body
 * lifting itself out of the rest, the pale shell left behind, the soft body,
 * and the growth as it hardens. The rules are `Molt` and `emerging` in `core`.
 */
export class Molting {
  readonly molt: Molt;
  private shell: Shell | null = null;
  /** How the body holds itself as it gets out, or null when it is not molting. */
  private now: Emerging | null = null;
  /** How much larger the body is drawn than the place's own shrimp, and how far the view eases out with it. */
  growth = 1;
  view = 1;
  /** Molts in this life, and how many the shrimp the place is drawn for has had (T163). */
  private molts = 0;
  private drawnFor = 0;
  private readonly random: () => number;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly bodyLengthPx: number,
    private readonly depth: number,
    private readonly look: Partial<RigLook>,
    seed: number,
  ) {
    this.random = seededRandom(seed);
    this.molt = new Molt(MOLT, this.random);
  }

  /** `later`: not this life's first, so there is nothing to explain (T327). */
  signal(later: boolean): MoltEvent[] {
    return this.molt.signal(later);
  }

  /** Coming into a place: the body has the size its molts gave it, at the place's scale. */
  restore(molts: number, drawnFor: number): void {
    this.molts = molts;
    this.drawnFor = drawnFor;
    this.growTo(0);
  }

  /** `share` of the way from the size of this many molts to the size of one more. */
  private growTo(share: number): void {
    const between = (at: typeof bodyScale) => {
      const now = at(this.molts, this.drawnFor, MOLT);
      return now + (at(this.molts + 1, this.drawnFor, MOLT) - now) * share;
    };
    this.growth = between(bodyScale);
    this.view = between(viewShare);
  }

  /**
   * One step. `body` is moved and turned as it gets out of its shell, by
   * `mover`, so that nothing solid is crossed. It comes out on the side with
   * more room, or else on the side of `toward`, the middle of its cover.
   */
  step(
    dt: number,
    tucked: boolean,
    body: Body,
    mover: Mover,
    toward: { x: number; y: number } | null = null,
  ): MoltEvent[] {
    const before = this.molt.through;
    const events = this.molt.step(dt, tucked);
    for (const event of events) {
      if (event.type === 'phase' && event.phase === 'molt') this.leaveShell(body, mover, toward);
      if (event.type === 'done') {
        this.molts += 1;
        this.growTo(0);
      }
    }
    if (this.molt.stage === 'hardened') this.growTo(this.molt.hardening);
    const shell = this.shell;
    if (this.molt.stage === 'molt' && shell) {
      const after = this.molt.through;
      if (before < MOLT.emerge.free[0]) this.carry(shell, body);
      this.now = emerging(after, SEGMENTS, MOLT.emerge);
      const step = this.from(shell, emerging(before, SEGMENTS, MOLT.emerge), this.now);
      const at = mover(body.x, body.y, step.x, step.y);
      body.x = at.x;
      body.y = at.y;
      shell.was = at;
      body.heading = shell.pose.heading + shell.side * this.now.turn;
      const passed = (share: number) => before < share && after >= share;
      if (passed(MOLT.emerge.lift[0])) events.push({ type: 'moment', moment: 'opens' });
      if (passed(MOLT.emerge.free[0])) events.push({ type: 'moment', moment: 'free' });
    } else {
      this.now = null;
    }
    return events;
  }

  /** What the rig needs to draw the body getting out of its shell, or nothing. */
  get emerge(): RigFeel['emerge'] {
    const { now, shell } = this;
    if (!now || !shell) return undefined;
    return { bend: shell.side * now.bend, fold: now.fold, rise: now.rise, legsIn: now.legsIn };
  }

  /**
   * Where the empty shell lies, for the view and its label, or null when there
   * is none. `end`: where the body is on its way to, null once it is out.
   */
  get left(): (Place & { side: 1 | -1; end: Place | null }) | null {
    const shell = this.shell;
    if (!shell) return null;
    const end = this.molt.stage === 'molt' ? shell.end : null;
    return { ...this.drifted(shell), heading: shell.pose.heading, side: shell.side, end };
  }

  /** The old shell has opened, in this molt or since. */
  get opened(): boolean {
    return this.shell !== null && (this.now?.lid ?? 1) > 0.2;
  }

  /** Draws the empty shell, still, then drifting off and fading. `near`: how close the view is, 0 to 1. */
  draw(dt: number, near = 0): void {
    const shell = this.shell;
    if (!shell) return;
    shell.since += dt;
    // It lies still through the molt, then drifts off over a minute.
    if (this.molt.stage !== 'molt') shell.age += dt;
    const through = shell.age / MOLT.shellDrift;
    if (through >= 1) {
      shell.rig.destroy();
      this.shell = null;
      return;
    }
    const seen = MOLT.shellAlpha + (MOLT.shellNear - MOLT.shellAlpha) * near;
    shell.rig.setAlpha(seen * Math.min(1, shell.since / LOOSENS) * (1 - through));
    // Over the body while it is inside, under it once it is out.
    const out = this.now ? this.now.legsIn < 0.5 && this.now.lid === 1 : true;
    shell.rig.setDepth(this.depth + (out ? -1 : 0.5));
    const lid = this.now?.lid ?? 1;
    shell.rig.update(
      dt,
      { ...shell.pose, ...this.drifted(shell) },
      {
        expression: STILL,
        afraid: false,
        target: null,
        startled: false,
        close: near > CLOSE,
        lid: {
          ahead: MOLT.lid.ahead * lid,
          aside: -shell.side * MOLT.lid.aside * lid,
          turn: -shell.side * MOLT.lid.turn * lid,
        },
      },
    );
  }

  destroy(): void {
    this.shell?.rig.destroy();
    this.shell = null;
  }

  /** It drifts off to the side the body did not take, as the water carries it. */
  private drifted({ pose, side, age }: Shell): { x: number; y: number } {
    const away = (age / MOLT.shellDrift) * MOLT.shellAway * this.bodyLengthPx * -side;
    return {
      x: pose.x - Math.sin(pose.heading) * away,
      y: pose.y + Math.cos(pose.heading) * away,
    };
  }

  /** From one moment of getting out to another, in the place's pixels. */
  private from(
    { pose, side }: { pose: RigPose; side: 1 | -1 },
    was: Emerging,
    is: Emerging,
  ): { x: number; y: number } {
    const bl = this.bodyLengthPx * this.growth;
    const ahead = (is.ahead - was.ahead) * bl;
    const aside = (is.aside - was.aside) * bl * side;
    const cos = Math.cos(pose.heading);
    const sin = Math.sin(pose.heading);
    return { x: cos * ahead - sin * aside, y: sin * ahead + cos * aside };
  }

  private leaveShell(body: Body, mover: Mover, toward: { x: number; y: number } | null): void {
    this.shell?.rig.destroy();
    const rig = new ShrimpRig(this.scene, this.bodyLengthPx, this.depth + 0.5, this.look);
    rig.setGrowth(this.growth);
    rig.setAlpha(0);
    const pose: RigPose = { ...copy(body), vx: 0, vy: 0, mode: 'rest', height: 0 };
    rig.update(0, pose);
    const was = { x: pose.x, y: pose.y };
    this.shell = { rig, pose, was, age: 0, since: 0, ...this.roomier(pose, mover, toward) };
  }

  /** What pushes the body, such as others in a crowd, pushes the shell it is still in. */
  private carry({ pose, end, was }: Shell, body: Body): void {
    const x = body.x - was.x;
    const y = body.y - was.y;
    pose.x += x;
    pose.y += y;
    end.x += x;
    end.y += y;
  }

  /** The side to come out on: where the body can go further, then where its cover is, then either. */
  private roomier(
    pose: RigPose,
    mover: Mover,
    toward: { x: number; y: number } | null,
  ): Pick<Shell, 'side' | 'end'> {
    const start = emerging(0, SEGMENTS, MOLT.emerge);
    const out = emerging(1, SEGMENTS, MOLT.emerge);
    const way = (side: 1 | -1) => {
      const { x, y } = this.from({ pose, side }, start, out);
      const at = mover(pose.x, pose.y, x, y);
      const short = Math.hypot(pose.x + x - at.x, pose.y + y - at.y);
      const off = toward ? Math.hypot(at.x - toward.x, at.y - toward.y) : 0;
      const end = { ...at, heading: pose.heading + side * out.turn };
      return { side, end, cost: short * 10 + off };
    };
    const [right, left] = [way(1), way(-1)];
    const either = Math.abs(right.cost - left.cost) < 1;
    const { side, end } = (either ? this.random() < 0.5 : right.cost < left.cost) ? right : left;
    return { side, end };
  }
}

/** The pose alone, out of a motion that holds much more. */
function copy({ x, y, heading, mode, vx, vy, height, bed }: RigPose): RigPose {
  return { x, y, heading, mode, vx, vy, height, bed };
}
