import type { PondBeat } from '../core/farm/pondNights';
import type { PondChange } from '../core/farm/changes';
import { FARM } from '../data/tuning';
import type { FarmGuide } from './FarmGuide';
import type { FarmPond } from './FarmPond';
import type { PondNights } from '../core/farm/pondNights';
import { PondStory, type PondNow } from './PondStory';

/**
 * What "Another pond" asks of the player (D51, T212): the first night as it
 * was, then with each change one thing to try that could not be done before,
 * its line and its fact. What has not changed yet is as it was: the others
 * bump in, the water thins, the plastic is bare. After the four, a calm day,
 * and the same gate.
 */
export class ChangedPondStory extends PondStory {
  /** Seconds lying still with nobody bumping in, and seconds of eating. */
  private still = 0;
  private eaten = 0;

  constructor(
    guide: FarmGuide,
    nights: PondNights,
    farm: FarmPond,
    private readonly changes: readonly PondChange[],
  ) {
    // The shell does not grow too small here.
    super(guide, nights, farm, () => {});
  }

  /** While there are as many as before, one walks into the shrimp now and then, unless it is sheltered. */
  override bother(now: { still: boolean; sheltering: boolean }): number | null {
    if (this.changes.includes('fewer') || !now.still || now.sheltering) return null;
    return FARM.changed.bother;
  }

  override update(dt: number, now: PondNow): void {
    const t = FARM.changed;
    if (this.aim === 'rest') {
      this.still = now.still ? this.still + dt : 0;
      if (this.still >= t.still) this.tried('rest', 'narr.p.still', 'fewerOthers');
    }
    if (this.aim === 'dig' && now.dug) this.tried('dig', 'narr.p.dug', 'earthFloor');
    if (this.aim === 'hide' && now.tucked) this.tried('hide', 'narr.p.under', 'hangingSheets');
    if (this.aim === 'eat') {
      if (now.eating) this.eaten += dt;
      if (this.eaten >= t.eaten) this.tried('eat', 'narr.p.ate', 'moreAir');
    }
    super.update(dt, now);
  }

  /** The legs scrape bare plastic as before, and nothing is said of it again. */
  override scraped(): void {}

  /** Someone bumped in: lying still begins again. */
  override bumped(): void {
    this.still = 0;
  }

  override toGate(): void {
    this.ask('gate', 'narr.p.gate');
  }

  protected override bring(what: PondBeat, now: PondNow): void {
    switch (what) {
      case 'again':
        this.guide.say('narr.p.start');
        return;
      case 'room':
        this.ask('rest', 'narr.p.fewer');
        return;
      case 'sand':
        this.ask('dig', 'narr.p.sand');
        return;
      case 'sheets':
        this.ask('hide', 'narr.p.sheets');
        return;
      case 'stirred':
        this.guide.say('narr.p.air');
        return;
      case 'eat':
        this.ask('eat');
        return;
      case 'stay':
        this.guide.say('narr.p.last');
        return;
      default:
        super.bring(what, now);
    }
  }
}
