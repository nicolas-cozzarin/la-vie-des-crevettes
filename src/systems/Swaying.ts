import type Phaser from 'phaser';
import { nextGive, swayOffsets } from '../core/world/sway';
import { SWAY } from '../data/tuning';

/** One clump of seagrass as drawn: its picture, and any fuzz laid over it, as ropes. */
export interface SwayingClump {
  ropes: Phaser.GameObjects.Rope[];
  x: number;
  y: number;
  /** Which way the blades stream, in radians. */
  turn: number;
  /** The picture's width in the world. */
  width: number;
  /** How near the shrimp must be to be among the blades: the cover's radius. */
  r: number;
}

/**
 * Slide each crossing of a clump's picture sideways, and leave it upright.
 * Phaser would turn each one to face along the rope, and the picture is so
 * tall for its length that, where the blades part, the crossings then met and
 * the picture folded over itself in a hard line (T290).
 */
function bend(rope: Phaser.GameObjects.Rope, offsets: readonly number[]): void {
  const { width, halfHeight } = rope.frame;
  rope.points.forEach((point, at) => {
    point.y = (offsets[at] ?? 0) * width;
    rope.vertices[at * 4] = point.x;
    rope.vertices[at * 4 + 1] = point.y - halfHeight;
    rope.vertices[at * 4 + 2] = point.x;
    rope.vertices[at * 4 + 3] = point.y + halfHeight;
  });
  rope.dirty = false;
}

/**
 * Seagrass that sways and parts (section 11 of the plan; T140). Each clump is
 * a rope along its blades; the rules in `core/world/sway` say how far each
 * point moves across them. The wave crosses the meadow the way the blades
 * stream, so neighbours swing one after the other. Only clumps in view move,
 * and only they are drawn: unlike an image, each rope is a draw of its own.
 */
export class SwayingGrass {
  private time = 0;
  private readonly alongs: number[];
  private readonly offsets: number[];
  private readonly gives: number[];
  private readonly phases: number[];

  constructor(private readonly clumps: readonly SwayingClump[]) {
    this.alongs = Array.from({ length: SWAY.points }, (_, index) => index / (SWAY.points - 1));
    this.offsets = this.alongs.map(() => 0);
    this.gives = clumps.map(() => 0);
    this.phases = clumps.map(
      (clump) =>
        ((clump.x * Math.cos(clump.turn) + clump.y * Math.sin(clump.turn)) / SWAY.wavelength) *
        Math.PI *
        2,
    );
  }

  update(dt: number, view: Phaser.Geom.Rectangle, shrimp: { x: number; y: number }): void {
    this.time += dt;
    this.clumps.forEach((clump, index) => {
      const dx = shrimp.x - clump.x;
      const dy = shrimp.y - clump.y;
      const give = nextGive(this.gives[index] ?? 0, Math.hypot(dx, dy) < clump.r, dt, SWAY);
      this.gives[index] = give;
      const reach = clump.width * 0.75;
      const seen = !(
        clump.x + reach < view.x ||
        clump.x - reach > view.right ||
        clump.y + reach < view.y ||
        clump.y - reach > view.bottom
      );
      // A rope out of view is not drawn at all: each costs a draw of its own.
      for (const rope of clump.ropes) if (rope.visible !== seen) rope.setVisible(seen);
      if (!seen) return;
      const cos = Math.cos(clump.turn);
      const sin = Math.sin(clump.turn);
      const among =
        give > 0
          ? {
              along: (dx * cos + dy * sin) / clump.width + 0.5,
              across: (dy * cos - dx * sin) / clump.width,
              give,
            }
          : null;
      swayOffsets(this.alongs, this.time, this.phases[index] ?? 0, among, SWAY, this.offsets);
      for (const rope of clump.ropes) bend(rope, this.offsets);
    });
  }

  /** What the browser test reads: how far the clumps have given way, the most of any. */
  get parted(): number {
    return Math.max(0, ...this.gives);
  }
}
