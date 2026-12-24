import { Aims, type AimShown } from '../core/progress/aims';
import {
  isAimDone,
  isUrgent,
  storyAim,
  type StoryAimId,
  type StoryMoment,
} from '../core/progress/storyAims';
import { WayHint } from '../core/progress/wayHint';
import type { ScentSource } from '../core/scent/ribbons';
import { nearestCover, type CoverSpot } from '../core/world/cover';
import { closestIn } from '../core/world/zones';
import { AIM_LEADS } from '../data/aims';
import type { AreaDef } from '../data/areas/types';
import { AIM, AIM_ARROW } from '../data/tuning';
import { t } from '../i18n';
import type { HudScene } from '../scenes/HudScene';

/** What an aim may lead to in a place, now. */
export interface AimAround {
  area: Pick<AreaDef, 'exits' | 'triggers' | 'zones'>;
  /** The patches that still have food. */
  foods: readonly ScentSource[];
  covers: readonly CoverSpot[];
  shrimp: readonly ScentSource[];
  companions: readonly ScentSource[];
  /** How far from food others count as eating there. Pixels. */
  beside: number;
}

/**
 * The story's aim as the player meets it (D57, T300): small at the top left,
 * as the farm's, with one pencil stroke through it once done. Which aim it is
 * comes from `core/progress/storyAims.ts`. Nothing is said: the story has its
 * own lines. Used by the Drift and by every place of the story.
 */
export class StoryGuide {
  private readonly aims = new Aims(AIM);
  private readonly hint = new WayHint(AIM_ARROW);
  /** Where the aim leads, worked out a few times a second. */
  private way: ScentSource | null = null;
  private sinceWay = 0;
  private hunted = false;

  constructor(private readonly hud: () => HudScene | null) {}

  get current(): StoryAimId | null {
    return this.aims.current as StoryAimId | null;
  }

  get done(): readonly string[] {
    return this.aims.done;
  }

  get shown(): AimShown | null {
    return this.aims.shown;
  }

  /** Where the arrow points: the way of the aim, once the player is lost, or null (T304). */
  get arrow(): ScentSource | null {
    return this.hint.due ? this.way : null;
  }

  /**
   * Once a frame, from (x, y), after `update`. `place` finds where the aim
   * leads. `busy`: eating, hidden or the like.
   */
  watch(
    dt: number,
    { x, y, bl, busy }: { x: number; y: number; bl: number; busy: boolean },
    place: () => ScentSource | null,
  ): void {
    this.sinceWay += dt;
    if (this.sinceWay < AIM_ARROW.every) return;
    this.way = place();
    const away = this.way && Math.hypot(this.way.x - x, this.way.y - y) / bl;
    const { current } = this;
    const hurry = this.hunted || (current !== null && isUrgent(current));
    this.hint.step(this.sinceWay, current, away, { busy, hurry });
    this.sinceWay = 0;
  }

  /** Once a frame. `dark`: how far the picture has gone dark, 0 to 1, as when cornered. */
  update(dt: number, now: StoryMoment, dark = 0): void {
    const next = storyAim(now);
    this.hunted = now.hunter !== null;
    const { current } = this;
    if (current !== next) {
      if (current && isAimDone(current, now)) this.aims.finish(current);
      else this.aims.drop();
      if (next) this.aims.begin(next);
      if (next && isUrgent(next)) this.aims.hurry();
    }
    this.aims.step(dt);
    const shown = this.aims.shown;
    this.hud()?.aim(
      shown ? t(`line.aim.${shown.id}`) : null,
      (shown?.alpha ?? 0) * (1 - dark),
      shown?.struck ?? 0,
    );
  }

  /** Where the aim under way leads from (x, y), or null (T302). */
  leads(x: number, y: number, around: AimAround): ScentSource | null {
    const { current } = this;
    const lead = current && AIM_LEADS[current];
    if (!lead) return null;
    const { area } = around;
    const at = (point: { x: number; y: number } | null | undefined): ScentSource | null =>
      point ? { id: `aim.${current}`, x: point.x, y: point.y } : null;
    if (typeof lead === 'object') {
      const zone =
        'trigger' in lead
          ? area.triggers?.find((one) => one.id === lead.trigger)?.zone
          : area.zones?.find((one) => one.id === lead.zone)?.zone;
      return at(zone && { x: zone.x + zone.w / 2, y: zone.y + zone.h / 2 });
    }
    switch (lead) {
      case 'food':
        return at(nearest(x, y, around.foods));
      case 'cover':
        return at(nearestCover(x, y, around.covers, Infinity));
      case 'shrimp':
        return at(nearest(x, y, around.shrimp));
      case 'meal': {
        const { foods, shrimp, beside } = around;
        const eating = (food: ScentSource) =>
          shrimp.filter((one) => Math.hypot(one.x - food.x, one.y - food.y) <= beside).length;
        return at(
          nearest(
            x,
            y,
            foods.filter((food) => eating(food) >= 2),
          ) ?? nearest(x, y, shrimp),
        );
      }
      case 'companion':
        return at(nearest(x, y, around.companions));
      case 'wayOut': {
        const way = area.exits?.find((one) => !one.back && !one.coast)?.zone;
        return at(way && closestIn(way, x, y));
      }
    }
  }
}

function nearest(x: number, y: number, sources: readonly ScentSource[]): ScentSource | null {
  let best: ScentSource | null = null;
  let bestDistance = Infinity;
  for (const source of sources) {
    const distance = Math.hypot(source.x - x, source.y - y);
    if (distance < bestDistance) {
      best = source;
      bestDistance = distance;
    }
  }
  return best;
}
