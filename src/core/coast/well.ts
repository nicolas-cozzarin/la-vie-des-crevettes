import type { Point } from '../movement/collision';

/**
 * Where cold water wells up from the deep (doc 17, "Blue edge"; doc 11, "The
 * blue edge"; T233). It rises in the middle and spreads out over the top, so
 * it carries whatever swims in it gently outward. Nothing here knows about
 * the engine.
 */
export interface Well extends Point {
  /** From its middle to where it is no longer felt, in pixels. */
  r: number;
}

/** What the wells push on a point, in pixels a second: nothing in the very middle or at the rim. `strong`: the most. */
export function wellPush(wells: readonly Well[], x: number, y: number, strong: number): Point {
  const push = { x: 0, y: 0 };
  for (const well of wells) {
    const [dx, dy] = [x - well.x, y - well.y];
    const away = Math.hypot(dx, dy);
    if (away >= well.r || away < 1e-6) continue;
    const by = strong * Math.sin((away / well.r) * Math.PI);
    push.x += (dx / away) * by;
    push.y += (dy / away) * by;
  }
  return push;
}
