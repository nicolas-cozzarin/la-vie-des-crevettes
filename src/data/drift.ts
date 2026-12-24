import type { CloudField } from '../core/drift/plankton';
import type { Rect } from '../core/world/zones';
import { WORLD } from './tuning';

/**
 * The Drift, chapter 0 (doc 11, "Chapter 0. Drift"). It is not an area like
 * the others: no bed, no cover, no shrimp, only open water carrying the larva
 * from left to right, so it has its own shape of data (T83).
 *
 * Things that drift are written where the larva meets them, not where they
 * are at the start: they drift too, slower than the larva.
 */
export interface DriftDef {
  id: 'drift';
  size: { w: number; h: number };
  /** The five zones, A to E, in the order the water runs through them. */
  zones: { id: 'A' | 'B' | 'C' | 'D' | 'E'; zone: Rect }[];
  /** Where the larva starts. */
  start: { x: number; y: number };
  /** The colour of the water along the Drift, by x. */
  water: { x: number; color: string }[];
  /** Where the clouds of motes lie. */
  clouds: CloudField[];
  copepods: { x: number; y: number }[];
  bells: { x: number; y: number; size: number }[];
  /** Bars of light from above, in the shafts. `lean` is in radians. */
  shafts: { x: number; width: number; lean: number }[];
  /** Shadows of leaves and roots far above, in the haze and at landfall. */
  rootShadows: { x: number; y: number; length: number; turn: number }[];
  /** Where the brown haze begins to rise, and where it is thickest. */
  haze: { from: number; to: number };
  /** Where the larva settles: chapter 1 begins. */
  landfall: number;
  /** 1 when the water runs to the right, -1 when the coast is turned round. */
  direction: 1 | -1;
}

const H = 1800;

export const DRIFT_AREA: DriftDef = {
  id: 'drift',
  size: { w: 4900, h: H },
  zones: [
    { id: 'A', zone: { x: 0, y: 0, w: 1300, h: H } },
    { id: 'B', zone: { x: 1300, y: 0, w: 1500, h: H } },
    { id: 'C', zone: { x: 2800, y: 0, w: 1100, h: H } },
    { id: 'D', zone: { x: 3900, y: 0, w: 600, h: H } },
    { id: 'E', zone: { x: 4500, y: 0, w: 400, h: H } },
  ],
  // About six seconds of the dark before the green.
  start: { x: 700, y: 900 },
  water: [
    { x: 0, color: '#04121A' },
    { x: 1200, color: '#0B2A3A' },
    { x: 2800, color: '#1E5A5C' },
    { x: 3600, color: '#3C8478' },
    { x: 3950, color: '#4C7466' },
    { x: 4500, color: '#7A6440' },
    { x: 4900, color: '#6E5A3A' },
  ],
  // The first two clouds lie on the larva's own way, so that someone who has not
  // steered yet sees what the green grains are (T305).
  clouds: [
    { zone: { x: 1430, y: 690, w: 300, h: 420 }, clouds: 2 },
    { zone: { x: 1730, y: 0, w: 1070, h: H }, clouds: 7 },
    { zone: { x: 2800, y: 0, w: 1100, h: H }, clouds: 8 },
    { zone: { x: 3900, y: 0, w: 400, h: H }, clouds: 2 },
  ],
  copepods: [
    { x: 1560, y: 620 },
    { x: 1850, y: 1180 },
    { x: 2150, y: 780 },
    { x: 2500, y: 1320 },
    { x: 2750, y: 560 },
    { x: 3100, y: 1080 },
    { x: 3400, y: 680 },
    { x: 3750, y: 1200 },
  ],
  bells: [
    { x: 2350, y: 1080, size: 150 },
    { x: 2950, y: 700, size: 170 },
    { x: 3300, y: 1260, size: 140 },
    { x: 3600, y: 540, size: 200 },
    { x: 3850, y: 1060, size: 120 },
  ],
  shafts: [
    { x: 2850, width: 280, lean: 0.08 },
    { x: 3130, width: 320, lean: 0.12 },
    { x: 3400, width: 260, lean: 0.06 },
    { x: 3680, width: 320, lean: 0.1 },
  ],
  rootShadows: [
    { x: 4000, y: 620, length: 260, turn: 1.3 },
    { x: 4130, y: 1220, length: 340, turn: 1.6 },
    { x: 4280, y: 760, length: 440, turn: 1.2 },
    { x: 4420, y: 1340, length: 500, turn: 1.5 },
    { x: 4520, y: 460, length: 540, turn: 1.8 },
    { x: 4640, y: 980, length: 600, turn: 1.4 },
    { x: 4760, y: 400, length: 600, turn: 1.7 },
    { x: 4830, y: 1420, length: 580, turn: 1.25 },
  ],
  haze: { from: 3800, to: 4800 },
  landfall: 4500,
  direction: 1,
};

/** The Drift turned round: the water runs from right to left (T24). */
export function mirrorDrift(drift: DriftDef): DriftDef {
  const w = drift.size.w;
  const x = (value: number) => w - value;
  const rect = (zone: Rect): Rect => ({ ...zone, x: w - zone.x - zone.w });
  return {
    ...drift,
    zones: drift.zones.map((zone) => ({ ...zone, zone: rect(zone.zone) })),
    start: { ...drift.start, x: x(drift.start.x) },
    water: drift.water.map((stop) => ({ ...stop, x: x(stop.x) })).reverse(),
    clouds: drift.clouds.map((field) => ({ ...field, zone: rect(field.zone) })),
    copepods: drift.copepods.map((one) => ({ ...one, x: x(one.x) })),
    bells: drift.bells.map((one) => ({ ...one, x: x(one.x) })),
    shafts: drift.shafts.map((one) => ({ ...one, x: x(one.x), lean: -one.lean })),
    rootShadows: drift.rootShadows.map((one) => ({ ...one, x: x(one.x), turn: -one.turn })),
    haze: { from: x(drift.haze.from), to: x(drift.haze.to) },
    landfall: x(drift.landfall),
    direction: drift.direction === 1 ? -1 : 1,
  };
}

/** The Drift as it is played: turned round if the coast is (`WORLD.mirror`). */
export function driftFor(): DriftDef {
  return WORLD.mirror ? mirrorDrift(DRIFT_AREA) : DRIFT_AREA;
}

/** A point given as the data file writes it, such as `?explore=drift&at=x,y`, where it is as played. */
export function driftPoint(x: number, y: number): { x: number; y: number } {
  return WORLD.mirror ? { x: DRIFT_AREA.size.w - x, y } : { x, y };
}
