import { fieldPoints } from '../core/world/fields';
import type { ObstacleDef } from './areas/types';
import { clearOf } from './coastParts';

/**
 * The field of breathing roots between the mangrove's clearing and its deep
 * roots (doc 11, `thing.breathingRoots`; T297). They stand up in small tufts,
 * a few pegs in each, and the tufts in short rows along the long roots of a
 * tree on the bank, which run out under the mud. The way through is between
 * the rows.
 */

/** The field: 6 BL across and 8 BL deep, an oval. */
const FIELD = { x: 4290, y: 1070, across: 330, deep: 430 };
/** Where the tree stands. The rows run away from it. */
const TREE = { x: 4330, y: 200 };
/** Pixels between two rows. Between two tufts of one row the shrimp does not pass. */
const LANE = 145;
const IN_ROW = 44;
/** What stands round the field and needs room: roots, the tangle on the clearing's rim, the mouth of the hollow. */
const ROOM = [
  { x: 3900, y: 1180, r: 65 + 110 },
  { x: 4620, y: 760, r: 85 + 110 },
  { x: 4120, y: 1560, r: 260 + 60 },
  { x: 5020, y: 1300, r: 380 + 170 },
];

const inField = (x: number, y: number): boolean =>
  Math.hypot((x - FIELD.x) / FIELD.across, (y - FIELD.y) / FIELD.deep) <= 1 &&
  ROOM.every((one) => clearOf(x, y, [one], one.r));

export const BREATHING_ROOTS: readonly ObstacleDef[] = fieldPoints({
  zone: {
    x: FIELD.x - FIELD.across,
    y: FIELD.y - FIELD.deep,
    w: 2 * FIELD.across,
    h: 2 * FIELD.deep,
  },
  seed: 744,
  gap: LANE,
  fits: inField,
}).flatMap((row, index) => {
  const along = Math.atan2(row.y - TREE.y, row.x - TREE.x) + ((index * 5) % 7) * 0.06 - 0.18;
  // Two or three in a row, now and then one alone. The middle one is the journal's.
  const count = index % 5 === 4 ? 1 : 2 + (index % 2);
  return Array.from({ length: count }, (_, at): ObstacleDef => {
    const from = (at - (count - 1) / 2) * IN_ROW;
    const across = (((index * 3 + at * 5) % 5) - 2) * 3;
    return {
      shape: 'circle',
      x: Math.round(row.x + Math.cos(along) * from - Math.sin(along) * across),
      y: Math.round(row.y + Math.sin(along) * from + Math.cos(along) * across),
      r: 14 + ((index * 3 + at * 4) % 6),
      image: 'thing.breathingRoot',
      rotation: ((index * 5 + at * 3) % 9) * 0.1 - 0.4,
      ...(at === Math.floor(count / 2) ? { discovery: 'thing.breathingRoots' } : {}),
    };
  });
});
