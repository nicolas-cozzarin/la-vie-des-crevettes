/**
 * The others gathered in the open sea (doc 11, "Chapter 5"): how they are
 * seen from far off, so that the shrimp knows which way they are (T322), and
 * when it is among them, where a hunter no longer tells it apart (T321).
 * Nothing here knows about the engine.
 */

export interface AfarTuning {
  /** Where they show while they are far: this share of the way from the middle of the view to its edge. */
  edge: number;
  /** They begin to show this far off and show in full at that, 1 being `edge` itself. */
  from: number;
  full: number;
  /** The smallest they are drawn, as a share of their size close by. */
  least: number;
}

/** What the eye sees: the middle of the view, and half its size. */
export interface Eye {
  x: number;
  y: number;
  halfW: number;
  halfH: number;
}

/** Where something far off shows, how large, and how strongly, both from 0 to 1. */
export interface Afar {
  x: number;
  y: number;
  scale: number;
  shown: number;
}

/**
 * Where a group at `at` shows. Far off it stands near the edge of the view,
 * on its own side, small. Nearer, it slides to its true place and grows to
 * its true size, and fades as the group itself comes into the view.
 */
export function fromAfar(eye: Eye, at: { x: number; y: number }, tuning: AfarTuning): Afar {
  const dx = at.x - eye.x;
  const dy = at.y - eye.y;
  const far = Math.hypot(dx / (tuning.edge * eye.halfW), dy / (tuning.edge * eye.halfH));
  const share = far > 0 ? Math.tanh(far) / far : 1;
  const through = Math.max(0, Math.min(1, (far - tuning.from) / (tuning.full - tuning.from)));
  return {
    x: eye.x + dx * share,
    y: eye.y + dy * share,
    scale: Math.max(tuning.least, share),
    shown: through * through * (3 - 2 * through),
  };
}

export interface AmongTuning {
  /** BL. */
  near: number;
  /** This many others that close. */
  count: number;
}

/** Whether a shrimp at `here` has enough others close about it to be one among many. */
export function amongOthers(
  here: { x: number; y: number },
  others: readonly { x: number; y: number }[],
  bl: number,
  tuning: AmongTuning,
): boolean {
  let close = 0;
  for (const other of others) {
    if (Math.hypot(other.x - here.x, other.y - here.y) > tuning.near * bl) continue;
    close += 1;
    if (close >= tuning.count) return true;
  }
  return false;
}
