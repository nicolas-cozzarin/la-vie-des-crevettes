/** Hide on the farm pond's liner (doc 18, level 4, "The pond"; T155). */
export interface ScrapeTuning {
  /** How many strokes before the legs stop. */
  strokes: number;
  /** Seconds a stroke takes. */
  stroke: number;
}

/**
 * On sand, Hide digs the shrimp in. On the pond's plastic there is nothing
 * to dig and nothing to go under: the legs scrape the liner twice and stop.
 * Holding Hide on does nothing more; letting it go and pressing it again
 * scrapes twice again. Moving off, or letting go, stops it at once.
 */
export class Scrape {
  /** Seconds into the scraping, or null when the legs are still. */
  private time: number | null = null;
  private held = false;

  constructor(private readonly tuning: ScrapeTuning) {}

  /**
   * One step. `hide`: Hide is held. `may`: the shrimp stands on the liner,
   * still, with nothing to go under. Returns true on the step the scraping
   * comes to its end, having found nothing.
   */
  step(dt: number, hide: boolean, may: boolean): boolean {
    const pressed = hide && !this.held;
    this.held = hide;
    if (!hide || !may) {
      this.time = null;
      return false;
    }
    if (pressed && this.time === null) {
      this.time = 0;
      return false;
    }
    if (this.time === null) return false;
    this.time += dt;
    if (this.time < this.tuning.strokes * this.tuning.stroke) return false;
    this.time = null;
    return true;
  }

  get scraping(): boolean {
    return this.time !== null;
  }

  /** 0 to 1 through the stroke under way: the legs push back and the body dips. 0 when still. */
  get stroke(): number {
    if (this.time === null) return 0;
    const into = this.time / this.tuning.stroke;
    return into - Math.floor(into);
  }
}
