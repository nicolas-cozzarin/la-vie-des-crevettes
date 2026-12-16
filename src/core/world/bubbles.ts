/**
 * Bubbles from the mud (section 11 of the plan, "A world that answers";
 * T144). Now and then, a little way from the shrimp, a few bubbles of gas
 * come up out of the mud one after another, rise, and leave a small ring on
 * the surface. Seen from above, a bubble hardly moves: it swells a little as
 * it rises and is gone at the top. Nothing here draws.
 */
export interface BubbleTuning {
  /** Seconds between one seep and the next. */
  every: readonly [number, number];
  /** Bubbles in a seep, and seconds between them. */
  count: readonly [number, number];
  gap: number;
  /** How far from the shrimp a seep opens, in body lengths. */
  near: readonly [number, number];
  /** Seconds a bubble takes to reach the surface. */
  rise: number;
  /** Its size leaving the mud and at the top, in body lengths. */
  size: readonly [number, number];
  /** The ring it leaves on the surface: seconds, and how wide it grows, in body lengths. */
  ring: { life: number; size: number };
  /** How much of the water's speed a bubble takes as it rises. */
  drift: number;
}

export interface Bubble {
  x: number;
  y: number;
  age: number;
  /** Risen to the top: now a ring on the surface. */
  ring: boolean;
}

interface Seep {
  x: number;
  y: number;
  left: number;
  next: number;
}

type Flow = (x: number, y: number) => { vx: number; vy: number };

export class BubbleSeeps {
  readonly bubbles: Bubble[] = [];
  private wait: number;
  private seep: Seep | null = null;

  constructor(
    private readonly tuning: BubbleTuning,
    private readonly bl: number,
    private readonly random: () => number,
  ) {
    this.wait = this.between(tuning.every);
  }

  /** `free`: whether a point is open mud, with nothing standing on it. */
  step(
    dt: number,
    shrimp: { x: number; y: number },
    flow: Flow,
    free: (x: number, y: number) => boolean,
  ): void {
    const t = this.tuning;
    for (let index = this.bubbles.length - 1; index >= 0; index--) {
      const bubble = this.bubbles[index] as Bubble;
      bubble.age += dt;
      if (!bubble.ring) {
        const water = flow(bubble.x, bubble.y);
        bubble.x += water.vx * t.drift * dt;
        bubble.y += water.vy * t.drift * dt;
        if (bubble.age >= t.rise) {
          bubble.ring = true;
          bubble.age = 0;
        }
      } else if (bubble.age >= t.ring.life) {
        this.bubbles.splice(index, 1);
      }
    }
    if (this.seep) {
      this.seep.next -= dt;
      if (this.seep.next <= 0) {
        this.bubbles.push({ x: this.seep.x, y: this.seep.y, age: 0, ring: false });
        this.seep.left -= 1;
        this.seep.next = t.gap * (0.6 + 0.8 * this.random());
        if (this.seep.left <= 0) this.seep = null;
      }
      return;
    }
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = this.between(t.every);
    const angle = this.random() * Math.PI * 2;
    const reach = this.between(t.near) * this.bl;
    const x = shrimp.x + Math.cos(angle) * reach;
    const y = shrimp.y + Math.sin(angle) * reach;
    // Not under a root or a stone: try again at the next seep.
    if (!free(x, y)) return;
    this.seep = { x, y, left: Math.round(this.between(t.count)), next: 0 };
  }

  /** How a bubble or its ring looks now: its size in body lengths and how clear, 0 to 1. */
  look(bubble: Bubble): { size: number; alpha: number } {
    const t = this.tuning;
    if (bubble.ring) {
      const done = Math.min(1, bubble.age / t.ring.life);
      return { size: t.size[1] + (t.ring.size - t.size[1]) * Math.sqrt(done), alpha: 1 - done };
    }
    const done = Math.min(1, bubble.age / t.rise);
    return {
      size: t.size[0] + (t.size[1] - t.size[0]) * done,
      alpha: Math.min(1, bubble.age / 0.15),
    };
  }

  private between(range: readonly [number, number]): number {
    return range[0] + this.random() * (range[1] - range[0]);
  }
}
