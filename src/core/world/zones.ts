/**
 * Named parts of an area. Entering one can move the story or the journal.
 * Nothing here knows about the engine.
 */

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Spot {
  x: number;
  y: number;
}

export interface ZoneSpot {
  id: string;
  zone: Rect;
}

export function inRect(x: number, y: number, rect: Rect): boolean {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/** The point of a rectangle closest to (x, y). */
export function closestIn(rect: Rect, x: number, y: number): { x: number; y: number } {
  return {
    x: Math.min(rect.x + rect.w, Math.max(rect.x, x)),
    y: Math.min(rect.y + rect.h, Math.max(rect.y, y)),
  };
}

/** Whether a point is within `reach` of one of these sides of a place. */
export function atSide(
  x: number,
  y: number,
  size: { w: number; h: number },
  sides: readonly ('left' | 'right' | 'top' | 'bottom')[],
  reach: number,
): boolean {
  const away = { left: x, right: size.w - x, top: y, bottom: size.h - y };
  return sides.some((side) => away[side] <= reach);
}

/** How far a point is from a rectangle: nought inside it. */
export function gapToRect(x: number, y: number, rect: Rect): number {
  const dx = Math.max(rect.x - x, 0, x - rect.x - rect.w);
  const dy = Math.max(rect.y - y, 0, y - rect.y - rect.h);
  return Math.hypot(dx, dy);
}

/** How far a point is from a line between two others. */
export function gapToSegment(x: number, y: number, a: Spot, b: Spot): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t = length === 0 ? 0 : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / length));
  return Math.hypot(x - (a.x + dx * t), y - (a.y + dy * t));
}

/** The first zone that holds the point, in the order given, or null. */
export function zoneAt<T extends ZoneSpot>(x: number, y: number, zones: readonly T[]): T | null {
  return zones.find((spot) => inRect(x, y, spot.zone)) ?? null;
}

export interface ZoneChange {
  entered: string[];
  left: string[];
}

/**
 * Reports each zone once when the shrimp comes into it and once when it
 * leaves. Zones may overlap: each is followed on its own.
 */
export class ZoneTracker {
  private inside = new Set<string>();
  private readonly seconds = new Map<string, number>();

  constructor(private readonly zones: readonly ZoneSpot[]) {}

  /** The zones the point is in now. */
  get current(): ReadonlySet<string> {
    return this.inside;
  }

  update(x: number, y: number, dt = 0): ZoneChange {
    const now = new Set(this.zones.filter((spot) => inRect(x, y, spot.zone)).map((s) => s.id));
    const entered = [...now].filter((id) => !this.inside.has(id));
    const left = [...this.inside].filter((id) => !now.has(id));
    this.inside = now;
    for (const id of left) this.seconds.delete(id);
    for (const id of now) this.seconds.set(id, entered.includes(id) ? 0 : this.inFor(id) + dt);
    return { entered, left };
  }

  /** Seconds the point has been in a zone without leaving it, 0 if it is not in it. */
  inFor(id: string): number {
    return this.seconds.get(id) ?? 0;
  }
}
