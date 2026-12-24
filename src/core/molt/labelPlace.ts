/**
 * Where a label stands beside what it names (doc 12, "What shows over play";
 * T326): near it, on the side asked for, inside the band of the screen kept
 * for labels, and off the bodies in the picture. Screen pixels throughout.
 */
interface Point {
  x: number;
  y: number;
}

/** A body in the picture: a line as thick as `wide` on each side. */
export interface Along {
  from: Point;
  to: Point;
  wide: number;
}

export interface Band {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/** Tried in turn, in radians from the side asked for. */
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4];
/** Steps along a body at which the room is measured. */
const STEPS = 12;

const between = (value: number, low: number, high: number): number =>
  Math.max(low, Math.min(high, value));

/** How far the tag, `w` by `h` around `at`, stays from a body. Negative where it covers it. */
function room(at: Point, w: number, h: number, { from, to, wide }: Along): number {
  let least = Infinity;
  for (let step = 0; step <= STEPS; step++) {
    const x = from.x + ((to.x - from.x) * step) / STEPS;
    const y = from.y + ((to.y - from.y) * step) / STEPS;
    const dx = Math.max(0, Math.abs(x - at.x) - w / 2);
    const dy = Math.max(0, Math.abs(y - at.y) - h / 2);
    least = Math.min(least, Math.hypot(dx, dy) - wide);
  }
  return least;
}

/**
 * The middle of a tag of `size` that names `target`: its edge `apart` from it
 * the way `side` points, or turned from there as little as keeps it clear of
 * `bodies`. If nothing does, the clearest.
 */
export function labelPlace(
  target: Point,
  side: number,
  apart: number,
  size: { w: number; h: number },
  bodies: readonly Along[],
  band: Band,
): Point {
  const { w, h } = size;
  let best = target;
  let most = -Infinity;
  for (const turn of TURNS) {
    const dx = Math.cos(side + turn);
    const dy = Math.sin(side + turn);
    // From the middle of the tag to its edge, that way.
    const reach = Math.min(
      w / 2 / Math.max(0.01, Math.abs(dx)),
      h / 2 / Math.max(0.01, Math.abs(dy)),
    );
    const at = {
      x: between(target.x + dx * (apart + reach), band.left + w / 2, band.right - w / 2),
      y: between(target.y + dy * (apart + reach), band.top + h / 2, band.bottom - h / 2),
    };
    const free = Math.min(...bodies.map((body) => room(at, w, h, body)));
    if (free >= 0) return at;
    if (free > most) {
      most = free;
      best = at;
    }
  }
  return best;
}
