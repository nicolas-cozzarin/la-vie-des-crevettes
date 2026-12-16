import type { AreaDef } from './types';

/**
 * The other life's pond (doc 18, level 4; doc 11, "The other life"; T50): an
 * intensive pond, square, lined with black plastic, about 0.5 ha. At 124 px a
 * BL it is far larger than any screen; the banks are reached only by
 * swimming far. The water is opaque green and the eye crosses 3 BL of it.
 * No rock, root, leaf or seagrass: nothing here is a hiding place.
 *
 * Release 1.1 builds it in parts (doc 15): so far its floor, its water and
 * its size. The crowd, the sludge, the banks, the paddle wheels and the
 * nights come next.
 */

const BL = 124;

export const pond: AreaDef = {
  id: 'pond',
  size: { w: 12000, h: 12000 },
  bodyLengthPx: BL,
  ground: 'farm.pond.liner',
  spawn: { x: 6000, y: 6000, heading: 0 },
  light: { murk: 'farm.pond.murk' },
  obstacles: [],
  scatter: [],
};
