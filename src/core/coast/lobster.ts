/**
 * A spiny lobster in its hole (doc 17, "Life"; doc 11, "The reef"; T228). Its
 * two long antennae sweep the water in front of it. They turn to whatever
 * comes, and when it comes close, or a hunter is about, it rasps with the
 * base of them. Nothing here knows about the engine.
 */
export interface LobsterTuning {
  /** BL at which its antennae turn to something, and at which it rasps. */
  notices: number;
  rasps: number;
  /** Seconds a rasp lasts, and at least between two. */
  rasp: number;
  between: number;
  /** Radians each antenna is held to its side at rest, how far it can turn, and how far it sweeps. */
  held: number;
  most: number;
  sweeps: number;
  /** How fast they turn, as a share a second. */
  turns: number;
}

export class Lobster {
  /** Each antenna's angle from straight ahead: the left one's, then the right one's. */
  readonly antennae: [number, number];
  /** How far a rasp has gone, 0 to 1, or null when it is quiet. */
  rasping: number | null = null;
  private quiet = 0;
  private time = 0;

  constructor(private readonly tuning: LobsterTuning) {
    this.antennae = [-tuning.held, tuning.held];
  }

  /**
   * One step. `gap` is how far the shrimp is, in BL, and `toward` its angle
   * from straight ahead. Returns whether it begins to rasp on it.
   */
  step(dt: number, gap: number, toward: number, hunted: boolean): boolean {
    const { notices, rasps, rasp, between, held, most, sweeps, turns } = this.tuning;
    this.time += dt;
    const heeds = gap <= notices && Math.abs(toward) < Math.PI * 0.75;
    for (const side of [0, 1] as const) {
      const sign = side === 0 ? -1 : 1;
      const sweep = Math.sin(this.time * (0.7 + side * 0.13) + side * 2) * sweeps;
      const wants = heeds
        ? Math.max(-most, Math.min(most, toward + sign * 0.12))
        : sign * held + sweep;
      this.antennae[side] += (wants - this.antennae[side]) * Math.min(1, dt * turns);
    }
    if (this.rasping !== null) {
      this.rasping += dt / rasp;
      if (this.rasping >= 1) {
        this.rasping = null;
        this.quiet = between;
      }
      return false;
    }
    this.quiet = Math.max(0, this.quiet - dt);
    if (this.quiet > 0 || !(gap <= rasps || (hunted && gap <= notices * 2))) return false;
    this.rasping = 0;
    return true;
  }
}
