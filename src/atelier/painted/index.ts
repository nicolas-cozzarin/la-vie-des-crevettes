import type { Painter } from '../../art/paint';
import { MANGROVE_LANDING } from './mangrove';
import { MANGROVE_EDGES } from './mangroveEdges';
import { MANGROVE_THINGS } from './mangroveThings';

/** Every painted picture, by the name the game asks for. */
export const PAINTED: Readonly<Record<string, Painter>> = {
  ...MANGROVE_LANDING,
  ...MANGROVE_EDGES,
  ...MANGROVE_THINGS,
};
