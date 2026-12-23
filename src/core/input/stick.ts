/** The stick under the left thumb (doc 03, "On a phone or tablet"; T162). Lengths in CSS pixels. */
export interface StickTuning {
  /** How far the knob follows the thumb. */
  radius: number;
  /** A thumb this close to where it came down asks for nothing. */
  dead: number;
}

export interface StickReading {
  /** Which way to move: a direction of length 1, as the keys give, or none. */
  axis: { x: number; y: number };
  /** Where the knob is drawn, from the middle of the stick. */
  knob: { x: number; y: number };
}

/**
 * What the stick says when the thumb is `dx`, `dy` from where it came down.
 * It gives a direction and not a strength, so a finger goes neither slower
 * nor faster than the keys, but it may go any way, not only eight.
 */
export function readStick(dx: number, dy: number, tuning: StickTuning): StickReading {
  const far = Math.hypot(dx, dy);
  const held = far > tuning.radius ? tuning.radius / far : 1;
  const knob = { x: dx * held, y: dy * held };
  if (far <= tuning.dead) return { axis: { x: 0, y: 0 }, knob };
  return { axis: { x: dx / far, y: dy / far }, knob };
}
