import type { Painter } from '../../art/paint';
import { CHANNEL } from './channel';
import { LAGOON } from './lagoon';
import { MANGROVE_LANDING } from './mangrove';
import { MANGROVE_EDGES } from './mangroveEdges';
import { MANGROVE_THINGS } from './mangroveThings';
import { POND_BANK } from './pondBank';
import { ROCKS } from './rocks';
import { SEA } from './sea';
import { SHRIMP_PARTS } from './shrimp';

/** Every painted picture, by the name the game asks for. */
export const PAINTED: Readonly<Record<string, Painter>> = {
  ...MANGROVE_LANDING,
  ...MANGROVE_EDGES,
  ...MANGROVE_THINGS,
  ...SHRIMP_PARTS,
  ...ROCKS,
  ...LAGOON,
  ...CHANNEL,
  ...POND_BANK,
  ...SEA,
};
