import type { Condition } from '../core/progress/Progress';

/**
 * "Your body" (doc 18, "Your body"; T131): the fifteen parts of the drawing,
 * in doc 18's order. Each is inked the first time it is used. Its name is `body.<id>.name`, what it is
 * `body.<id>.note` (with `sources`), how it was used `body.<id>.how`. Its
 * picture is `body.<id>`, one layer of the drawing. `card` is the card of the
 * carnet that goes with it.
 */
export const BODY_PART_IDS = [
  'antennae',
  'antennules',
  'eyes',
  'rostrum',
  'shell',
  'heart',
  'gills',
  'gut',
  'pincers',
  'walkingLegs',
  'swimmingLegs',
  'tailMuscle',
  'tailFan',
  'balance',
  'colourCells',
] as const;
export type BodyPartId = (typeof BODY_PART_IDS)[number];

export interface BodyPart {
  id: BodyPartId;
  when: Condition;
  sources: readonly string[];
  card?: string;
}

const first = (stat: string, atLeast = 1): Condition => ({ count: { stat }, atLeast });

export const BODY_PARTS: readonly BodyPart[] = [
  { id: 'antennae', when: first('cues'), sources: ['FOX2001'] },
  { id: 'antennules', when: first('senses'), sources: ['FOX2001', 'CHEMO2020'], card: 'scent' },
  { id: 'eyes', when: first('did.hide'), sources: ['FOX2001'], card: 'nightEyes' },
  { id: 'rostrum', when: first('molts'), sources: ['FAO'] },
  { id: 'shell', when: first('molts'), sources: ['FOX2001', 'SCHAFER'], card: 'molt' },
  { id: 'heart', when: first('frights'), sources: ['FOX2001'], card: 'heart' },
  { id: 'gills', when: first('breathless'), sources: ['FOX2001'], card: 'thinWater' },
  { id: 'gut', when: first('gutFull'), sources: ['FOX2001', 'GAMBERONI2026'], card: 'gut' },
  { id: 'pincers', when: { count: { distinct: 'eaten.' }, atLeast: 1 }, sources: ['FOX2001'] },
  { id: 'walkingLegs', when: first('did.walk'), sources: ['FOX2001'], card: 'footTaste' },
  { id: 'swimmingLegs', when: first('did.swim'), sources: ['FOX2001'] },
  { id: 'tailMuscle', when: first('tailFlips'), sources: ['FOX2001'], card: 'tailflip' },
  { id: 'tailFan', when: first('tailFlips', 3), sources: ['FOX2001'] },
  { id: 'balance', when: first('afterMolt'), sources: ['FOX2001'], card: 'balance' },
  {
    id: 'colourCells',
    when: { count: { distinct: 'ground.' }, atLeast: 3 },
    sources: ['FOX2001'],
    card: 'seeThrough',
  },
];
