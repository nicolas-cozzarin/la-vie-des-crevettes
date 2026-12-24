/**
 * The barnacles on a root foot (doc 11, "Barnacles"; T296). Each is cemented
 * where it is. While all is calm it opens and combs the water with a small
 * feathered hand, again and again. When a shrimp moves close by they all
 * shut, and once it is still, or gone, they open again one after another.
 * Nothing here knows about the engine.
 */

export interface BarnacleTuning {
  /** BL. A shrimp that walks this close shuts them. */
  near: number;
  /** BL. One that swims or darts shuts them from this far. */
  rushed: number;
  /** Seconds of calm before the first opens again, and how much later the last does. */
  calm: number;
  spread: number;
  /** Seconds one takes to shut, and to open. */
  shut: number;
  open: number;
  /** Seconds from one sweep of the hand to the next: least and most. */
  beat: { min: number; max: number };
}

export interface BarnaclePasser {
  x: number;
  y: number;
  /** Swimming or darting, not walking. */
  fast: boolean;
  walking: boolean;
}

/** One of them: how far its lid is open, and how far its hand is out, 0 to 1. */
export interface Barnacle {
  open: number;
  hand: number;
}

interface Living extends Barnacle {
  /** How long after the first it opens, in seconds. */
  late: number;
  beat: number;
  /** Where it is in its sweep, 0 to 1. */
  at: number;
}

/** The hand goes out fast, is held open a moment, closes slowly on what it caught, and rests. */
const SWEEP = { out: 0.2, held: 0.32, in: 0.78 };

function sweep(at: number): number {
  const ease = (t: number): number => t * t * (3 - 2 * t);
  if (at < SWEEP.out) return ease(at / SWEEP.out);
  if (at < SWEEP.held) return 1;
  if (at < SWEEP.in) return 1 - ease((at - SWEEP.held) / (SWEEP.in - SWEEP.held));
  return 0;
}

export class Barnacles {
  readonly all: readonly Barnacle[];
  private readonly living: Living[];
  /** Seconds until the last of them may open. */
  private shutFor = 0;

  constructor(
    private readonly tuning: BarnacleTuning,
    readonly x: number,
    readonly y: number,
    count: number,
    private readonly bodyLengthPx: number,
    random: () => number,
  ) {
    const { beat, spread } = tuning;
    this.living = Array.from({ length: count }, () => ({
      open: 1,
      hand: 0,
      late: random() * spread,
      beat: beat.min + random() * (beat.max - beat.min),
      at: random(),
    }));
    this.all = this.living;
  }

  /** Every one of them is shut. */
  get shut(): boolean {
    return this.living.every((one) => one.open <= 0);
  }

  /** Something moved: they shut at once. */
  startle(): void {
    this.shutFor = this.tuning.calm + this.tuning.spread;
  }

  step(dt: number, passer: BarnaclePasser | null): void {
    const t = this.tuning;
    if (passer) {
      const away = Math.hypot(passer.x - this.x, passer.y - this.y) / this.bodyLengthPx;
      if ((passer.fast && away <= t.rushed) || (passer.walking && away <= t.near)) this.startle();
    }
    this.shutFor = Math.max(0, this.shutFor - dt);
    for (const one of this.living) {
      const opens = this.shutFor <= t.spread - one.late;
      one.open = opens ? Math.min(1, one.open + dt / t.open) : Math.max(0, one.open - dt / t.shut);
      // A shut one starts its next sweep from the beginning.
      one.at = one.open > 0 ? (one.at + dt / one.beat) % 1 : 0;
      one.hand = one.open * sweep(one.at);
    }
  }
}
