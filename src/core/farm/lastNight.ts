/**
 * The pond's last night (doc 18, level 4, "The last night"; T157, T192). The
 * view goes dark and comes back a little way from the gate, and the shrimp
 * may go to it. Once it is there, or after a while, the tide outside brings
 * a wild shoal past the gate's far end, and one of them comes up the passage
 * to the screen and stays there, facing in. Then the gate opens: the water
 * runs toward it, harder and harder, and falls. Before the shrimp reaches
 * the mouth, or when the draining has run its length, it is over. Nothing
 * here knows about the engine. Distances are in BL.
 */

export interface WildShoalTuning {
  count: number;
  /** Which of them comes to the screen, counted from the first to pass. */
  chosen: number;
  /** BL a second along the channel, with the tide. */
  speed: number;
  /** BL from one to the next, from and to. */
  gap: [number, number];
  /** BL out from the gate's mouth where they pass, and how far either side they are made and let go. */
  out: number;
  far: number;
  /** BL a second up the passage to the screen, and back. */
  come: number;
  /** Seconds the one stays at the screen. */
  stay: number;
}

export interface WildOne {
  /** BL along the bank from the middle of the gate, and out through the passage from its mouth. */
  x: number;
  y: number;
  /** 0 along the bank with the tide, a quarter turn out through the passage. */
  heading: number;
}

type ChosenStage = 'passing' | 'coming' | 'staying' | 'going' | 'back';

/** The wild shoal that passes the gate's far end, and the one that comes to the screen. */
export class WildShoal {
  readonly ones: WildOne[] = [];
  private readonly chosen: WildOne;
  private stage: ChosenStage = 'passing';
  private stayed = 0;

  constructor(
    private readonly tuning: WildShoalTuning,
    /** BL out from the mouth where the one stops, just beyond the screen. */
    private readonly screen: number,
    random: () => number,
  ) {
    const [least, most] = tuning.gap;
    let x = -tuning.far;
    for (let index = 0; index < tuning.count; index++) {
      this.ones.push({ x, y: tuning.out + (random() - 0.5) * 0.6, heading: 0 });
      x -= least + (most - least) * random();
    }
    const chosen = this.ones[Math.min(tuning.chosen, tuning.count) - 1];
    if (!chosen) throw new Error('a shoal of none');
    this.chosen = chosen;
  }

  step(dt: number): void {
    const t = this.tuning;
    for (const one of this.ones) {
      if (one === this.chosen && this.stage !== 'passing' && this.stage !== 'back') continue;
      one.x += t.speed * dt;
      one.heading = 0;
    }
    const one = this.chosen;
    switch (this.stage) {
      case 'passing':
        if (one.x >= 0) this.stage = 'coming';
        return;
      case 'coming':
        if (this.toward(one, 0, this.screen, dt)) {
          this.stage = 'staying';
          // Facing in, toward the pond.
          one.heading = -Math.PI / 2;
        }
        return;
      case 'staying':
        this.stayed += dt;
        if (this.stayed >= t.stay) this.stage = 'going';
        return;
      case 'going':
        if (this.toward(one, 0.5, t.out, dt)) this.stage = 'back';
        return;
      case 'back':
        return;
    }
  }

  /** The one at the screen, while it stays there. */
  get atScreen(): WildOne | null {
    return this.stage === 'staying' ? this.chosen : null;
  }

  /** All of them have gone on past the gate. */
  get passed(): boolean {
    return this.stage === 'back' && this.ones.every((one) => one.x > this.tuning.far);
  }

  /** Moves toward a point at the passage's pace; true on arriving. */
  private toward(one: WildOne, x: number, y: number, dt: number): boolean {
    const dx = x - one.x;
    const dy = y - one.y;
    const away = Math.hypot(dx, dy);
    const step = this.tuning.come * dt;
    if (away <= step) {
      one.x = x;
      one.y = y;
      return true;
    }
    one.x += (dx / away) * step;
    one.y += (dy / away) * step;
    one.heading = Math.atan2(dy, dx);
    return false;
  }
}

export interface DrainingTuning {
  /** Seconds the draining lasts at most. */
  length: number;
  /** Seconds before reaching the mouth may end it. */
  least: number;
  /** BL from the mouth at which it ends, once `least` has passed. */
  near: number;
  /**
   * BL a second the water pulls toward the gate: at first, and at last,
   * `over` seconds after it opens; and the share of its own speed the shrimp
   * keeps by then, in less and less water.
   */
  pull: { from: number; to: number; over: number; hold: number };
  /** Fear held at least this high, reached over `over` seconds (doc 18, "Feelings in the pond life"). */
  fear: { to: number; over: number };
}

export interface LastNightTuning {
  /** Seconds of the cut: the view goes dark, and comes back near the gate. */
  cut: number;
  /** BL from the gate's mouth at which the shrimp has come to it, and the seconds it may take. */
  arrive: number;
  wait: number;
  /** Seconds after the shoal has come before the gate opens, if it has passed by then. */
  open: number;
  shoal: WildShoalTuning;
  drain: DrainingTuning;
}

export type LastNightStage = 'cut' | 'going' | 'night' | 'draining' | 'over';

/** What happens on a step of the last night, for the scene to answer. */
export type LastNightEvent = 'dark' | 'back' | 'shoal' | 'open' | 'over';

export class LastNight {
  stage: LastNightStage = 'cut';
  /** Seconds in the stage. */
  time = 0;
  private darkened = false;
  shoal: WildShoal | null = null;

  constructor(
    private readonly tuning: LastNightTuning,
    private readonly screen: number,
    private readonly random: () => number,
  ) {}

  /** `away`: BL from the shrimp to the gate's mouth. */
  step(dt: number, away: number): LastNightEvent[] {
    const t = this.tuning;
    const events: LastNightEvent[] = [];
    this.time += dt;
    switch (this.stage) {
      case 'cut':
        if (!this.darkened && this.time >= t.cut / 2) {
          this.darkened = true;
          events.push('dark');
        }
        if (this.time >= t.cut) {
          this.enter('going');
          events.push('back');
        }
        return events;
      case 'going':
        if (away <= t.arrive || this.time >= t.wait) {
          this.enter('night');
          this.shoal = new WildShoal(t.shoal, this.screen, this.random);
          events.push('shoal');
        }
        return events;
      case 'night':
        this.shoal?.step(dt);
        if (this.time >= t.open && (this.shoal?.passed ?? true)) {
          this.enter('draining');
          events.push('open');
        }
        return events;
      case 'draining': {
        const d = t.drain;
        if (this.time >= d.length || (this.time >= d.least && away <= d.near)) {
          this.enter('over');
          events.push('over');
        }
        return events;
      }
      case 'over':
        return events;
    }
  }

  /** The debug key: on to what comes next, at once. */
  skip(): LastNightEvent[] {
    switch (this.stage) {
      case 'cut':
        return this.step(this.tuning.cut, Infinity);
      case 'going':
        this.time = this.tuning.wait;
        return this.step(0, Infinity);
      case 'night':
        this.shoal = null;
        this.time = this.tuning.open;
        return this.step(0, Infinity);
      case 'draining':
        this.time = this.tuning.drain.length;
        return this.step(0, Infinity);
      case 'over':
        return [];
    }
  }

  /** 0 to 1 through the draining, by time: how far the water has fallen. */
  get fallen(): number {
    if (this.stage === 'over') return 1;
    if (this.stage !== 'draining') return 0;
    return Math.min(1, this.time / this.tuning.drain.length);
  }

  /** BL a second the water pulls toward the gate now. */
  get pull(): number {
    if (this.stage !== 'draining') return 0;
    const p = this.tuning.drain.pull;
    const along = Math.min(1, this.time / p.over);
    // Slow to start, then harder: the water moves, then falls.
    return p.from + (p.to - p.from) * along * along;
  }

  /** The share of its own speed the shrimp has left, as the water falls. */
  get hold(): number {
    if (this.stage !== 'draining') return 1;
    const p = this.tuning.drain.pull;
    return 1 - (1 - p.hold) * Math.min(1, this.time / p.over);
  }

  /** The least fear now, or 0. */
  get fear(): number {
    if (this.stage !== 'draining' && this.stage !== 'over') return 0;
    const f = this.tuning.drain.fear;
    return this.stage === 'over' ? f.to : f.to * Math.min(1, this.time / f.over);
  }

  private enter(stage: LastNightStage): void {
    this.stage = stage;
    this.time = 0;
  }
}
