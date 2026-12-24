import type { Painter } from '../../art/paint';
import { mapOf } from '../../art/painters/map';
import { BOULDERS } from './boulders';
import { CHANNEL } from './channel';
import { COVE } from './cove';
import { DRIFT_LIFE } from './drift';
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
import { POOLS } from './pools';
import { REEF } from './reef';
import { REEF_ANIMALS } from './reefAnimals';
import { ROCKS } from './rocks';
import { SEA } from './sea';
import { SHADOW_BED } from './shadow';
import { SHRIMP_PARTS } from './shrimp';

const PLACES: Readonly<Record<string, Painter>> = {
  ...MANGROVE_LANDING,
  ...MANGROVE_EDGES,
  ...MANGROVE_THINGS,
  ...MANGROVE_ANIMALS,
  ...SHRIMP_PARTS,
  ...ROCKS,
  ...LAGOON,
  ...LAGOON_ANIMALS,
  ...CHANNEL,
  ...SHADOW_BED,
  ...POND_BANK,
  ...SEA,
  ...FARM_POND,
  ...DRIFT_LIFE,
  ...FARM_ROOMS,
  ...LITTER,
  ...POOLS,
  ...COVE,
  ...REEF,
  ...REEF_ANIMALS,
  ...BOULDERS,
};

/**
 * Every painted picture, by the name the game asks for. The carnet's map of
 * the coast is made of the places' own, drawn small (T345).
 */
export const PAINTED: Readonly<Record<string, Painter>> = { ...PLACES, ...mapOf(PLACES) };
