import type { FoodSpot } from '../food/FoodPatch';
import type { FoodKind } from '../world/kinds';

/**
 * What Sense shows: which ribbons, toward what, and how strong. Nothing here
 * knows about the engine. See docs/02-mechanics.md, "Sense", and doc 15,
 * step 5.
 */

export const RIBBON_KINDS = ['food', 'shrimp', 'danger', 'unknown'] as const;
export type RibbonKind = (typeof RIBBON_KINDS)[number];

/** Something a ribbon can lead to. */
export interface ScentSource {
  id: string;
  x: number;
  y: number;
}

export interface ShrimpSource extends ScentSource {
  /** A companion: the dots are brighter and larger. */
  companion: boolean;
}

/** Everything that gives off scent around the shrimp. */
export interface ScentWorld {
  foods: readonly FoodSpot[];
  shrimp: readonly ShrimpSource[];
  /** Where danger was: a predator a short while ago, or an anemone that stung (T205). */
  dangers: readonly ScentSource[];
  /** Things not yet in the journal. */
  unknown: readonly ScentSource[];
  /** The pinned challenge's target: a white ribbon too, over and above the others. */
  pinned?: ScentSource | null;
  /** Where the story's aim leads: a white ribbon that way from any distance (D57, T302). */
  aim?: ScentSource | null;
}

export interface Ribbon {
  kind: RibbonKind;
  /** The patch, shrimp or thing it leads to. */
  id: string;
  x: number;
  y: number;
  distance: number;
  /** 0 to 1. */
  strength: number;
  food?: FoodKind;
  companion?: boolean;
}

export interface ScentTuning {
  /** At most this many unknown ribbons, nearest first. */
  maxUnknown: number;
  /** At most this many danger ribbons, nearest first. */
  maxDanger: number;
  /** Share of strength lost at the edge of the range. */
  fade: number;
  /** The same for danger: a place remembered thins less with distance than a scent. */
  dangerFade: number;
  /** How far along the range the ribbon of a far aim reaches, as a share. */
  aimReach: number;
}

export const EMPTY_WORLD: ScentWorld = { foods: [], shrimp: [], dangers: [], unknown: [] };

/**
 * The ribbons to show from (x, y), with a range in design pixels. One per
 * food kind, to its nearest patch that has food. One per shrimp. One per
 * danger mark, at most `maxDanger`. One per unknown thing, at most
 * `maxUnknown`, and one to the pinned challenge's target. All within range.
 * One more leads the way of the story's aim: to it, or toward it from far.
 */
export function ribbons(
  x: number,
  y: number,
  world: ScentWorld,
  range: number,
  tuning: ScentTuning,
): Ribbon[] {
  const strength = (distance: number, fade = tuning.fade): number => 1 - (fade * distance) / range;
  const away = (source: ScentSource): number => Math.hypot(source.x - x, source.y - y);
  const found: Ribbon[] = [];

  const nearestFood = new Map<FoodKind, { food: FoodSpot; distance: number }>();
  for (const food of world.foods) {
    if (food.amount <= 0) continue;
    const distance = away(food);
    if (distance > range) continue;
    const best = nearestFood.get(food.kind);
    if (!best || distance < best.distance) nearestFood.set(food.kind, { food, distance });
  }
  for (const { food, distance } of nearestFood.values()) {
    found.push({
      kind: 'food',
      id: food.id,
      x: food.x,
      y: food.y,
      distance,
      strength: strength(distance),
      food: food.kind,
    });
  }

  for (const shrimp of world.shrimp) {
    const distance = away(shrimp);
    if (distance > range) continue;
    found.push({
      kind: 'shrimp',
      id: shrimp.id,
      x: shrimp.x,
      y: shrimp.y,
      distance,
      strength: strength(distance),
      companion: shrimp.companion,
    });
  }

  const nearest = (sources: readonly ScentSource[], most: number) =>
    sources
      .map((source) => ({ source, distance: away(source) }))
      .filter((entry) => entry.distance <= range)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, most);
  const dangers = nearest(world.dangers, tuning.maxDanger);
  for (const { source, distance } of dangers) {
    const kept = strength(distance, tuning.dangerFade);
    found.push({ kind: 'danger', ...pick(source), distance, strength: kept });
  }

  // A thing known for its sting is a danger first, found or not.
  const unknown = nearest(
    world.unknown.filter((source) => !world.dangers.some((mark) => samePlace(mark, source))),
    tuning.maxUnknown,
  );
  for (const { source, distance } of unknown) {
    found.push({ kind: 'unknown', ...pick(source), distance, strength: strength(distance) });
  }
  const pinned = world.pinned;
  // Where a white ribbon already leads, one is enough.
  const led = (source: ScentSource) => unknown.some((entry) => samePlace(entry.source, source));
  if (pinned && away(pinned) <= range && !led(pinned)) {
    const distance = away(pinned);
    found.push({ kind: 'unknown', ...pick(pinned), distance, strength: strength(distance) });
  }
  const { aim } = world;
  if (aim && !found.some((ribbon) => ribbon.kind !== 'danger' && samePlace(ribbon, aim))) {
    const whole = away(aim);
    const distance = Math.min(whole, range * tuning.aimReach);
    const share = whole > 0 ? distance / whole : 0;
    found.push({
      kind: 'unknown',
      id: aim.id,
      x: x + (aim.x - x) * share,
      y: y + (aim.y - y) * share,
      distance,
      strength: strength(distance, tuning.dangerFade),
    });
  }
  return found;
}

function samePlace(a: ScentSource, b: ScentSource): boolean {
  return Math.hypot(a.x - b.x, a.y - b.y) < 1;
}

function pick(source: ScentSource): ScentSource {
  return { id: source.id, x: source.x, y: source.y };
}

/**
 * Which patches had a food ribbon shown lately, so that grazing one counts
 * as following its ribbon (`ribbon:followed`, doc 12, "nose").
 */
export class RibbonMemory {
  private readonly seen = new Map<string, number>();

  constructor(private readonly window: number) {}

  /** Food ribbons shown at `time`, in seconds. */
  shown(shown: readonly Ribbon[], time: number): void {
    for (const ribbon of shown) if (ribbon.kind === 'food') this.seen.set(ribbon.id, time);
  }

  /** Whether grazing this patch at `time` follows a ribbon. Counts once per showing. */
  followed(patchId: string, time: number): boolean {
    const at = this.seen.get(patchId);
    if (at === undefined || time - at > this.window) return false;
    this.seen.delete(patchId);
    return true;
  }
}
