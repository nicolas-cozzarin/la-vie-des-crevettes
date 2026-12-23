import type { Point } from '../movement/collision';

/**
 * Who comes back to the same place to sleep, as the turtle to its hollow
 * (doc 11, "The cove"; T225). It comes and goes only while its place is out of
 * sight: a big animal does not appear, and is never seen to be put there.
 * Nothing here knows about the engine.
 */
export class Sleeper {
  constructor(
    /** Asleep in its place now. */
    public here: boolean,
  ) {}

  /** One step. `asleep`: it is the time it sleeps. `seen`: its place is in view. */
  step(asleep: boolean, seen: boolean): void {
    if (!seen) this.here = asleep;
  }
}

/** A long body lying still: half its length and half its width, in pixels. */
export interface Lying extends Point {
  heading: number;
  long: number;
  wide: number;
}

/** Where a round thing must stand not to be under a body at rest, or null when it is clear of it. */
export function outFrom(body: Lying, point: Point, radius: number): Point | null {
  const [cos, sin] = [Math.cos(body.heading), Math.sin(body.heading)];
  const [dx, dy] = [point.x - body.x, point.y - body.y];
  const [long, wide] = [body.long + radius, body.wide + radius];
  const along = (dx * cos + dy * sin) / long;
  const aside = (dy * cos - dx * sin) / wide;
  const within = Math.hypot(along, aside);
  if (within >= 1) return null;
  // From the very middle, out by its side.
  if (within < 0.02) return { x: body.x - sin * wide, y: body.y + cos * wide };
  return { x: body.x + dx / within, y: body.y + dy / within };
}
