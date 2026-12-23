import type { Painter } from '../../art/paint';
import { CHANNEL } from './channel';
import { FARM_POND } from './farmPond';
import { FARM_ROOMS } from './farmRooms';
import { LAGOON } from './lagoon';
import { LAGOON_ANIMALS } from './lagoonAnimals';
import { LITTER } from './litter';
import { MANGROVE_LANDING } from './mangrove';
import { MANGROVE_ANIMALS } from './mangroveAnimals';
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
  ...MANGROVE_ANIMALS,
  ...SHRIMP_PARTS,
  ...ROCKS,
  ...LAGOON,
  ...LAGOON_ANIMALS,
  ...CHANNEL,
  ...POND_BANK,
  ...SEA,
  ...FARM_POND,
  ...FARM_ROOMS,
  ...LITTER,
};
