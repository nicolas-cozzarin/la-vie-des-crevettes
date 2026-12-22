import type { MenuKey } from './menuKeys';

/** Reading the carnet with a finger (doc 03; T162). Lengths in CSS pixels. */
export interface SwipeTuning {
  /** One entry for each of these up or down. */
  entry: number;
  /** This far sideways turns the page, once for each swipe. */
  page: number;
}

/**
 * Turns one finger's slide into menu keys. Paper goes with the finger:
 * sliding up shows what is further down, sliding left the next page. A slide
 * is one or the other, from its first clear move to its end.
 */
export class Swipe {
  private way: 'page' | 'list' | null = null;
  private given = 0;

  constructor(private readonly tuning: SwipeTuning) {}

  /** How far the finger is from where it came down. Returns the keys that asks for. */
  to(dx: number, dy: number): MenuKey[] {
    const { entry, page } = this.tuning;
    if (this.way === null) {
      if (Math.abs(dy) >= entry && Math.abs(dy) >= Math.abs(dx)) this.way = 'list';
      else if (Math.abs(dx) >= page) this.way = 'page';
      else return [];
    }
    if (this.way === 'page') {
      if (this.given > 0) return [];
      this.given = 1;
      return [dx < 0 ? 'right' : 'left'];
    }
    const wanted = Math.trunc(-dy / entry);
    const steps = wanted - this.given;
    this.given = wanted;
    return Array.from({ length: Math.abs(steps) }, () => (steps > 0 ? 'down' : 'up'));
  }
}
