import type { CardDef, Condition } from '../core/progress/Progress';

/**
 * How far each source has been read, from the tables of doc 07 and doc 18.
 * `read`: the text or its abstract was read. `secondHand`: read about in
 * another text. `title`: only the reference is confirmed. `memory`: neither.
 * A card is released when all its sources are `read` (doc 07, "Before
 * release"), or when the author released it before then (D48). The citation
 * shown under a card is `source.<key>` (doc 13).
 */
export type Standing = 'read' | 'secondHand' | 'title' | 'memory';

export const SOURCES: Readonly<Record<string, Standing>> = {
  LSE2021: 'read',
  BARR2008: 'read',
  RP2023: 'read',
  FAO: 'read',
  UK2022: 'read',
  FOSSAT2014: 'read',
  ELWOOD2009: 'read',
  ARNOTT1998: 'read',
  MAGEE2013: 'read',
  CHEMO2020: 'read',
  GUTIERREZ2024: 'read',
  CRIALES2011: 'read',
  SCHAPKER2002: 'read',
  KREIDL1893: 'secondHand',
  GILMAN2020: 'read',
  HAMILTON2013: 'read',
  MACIAS2014: 'read',
  GSA2024: 'read',
  ZACARIAS2019: 'read',
  RPW2023: 'read',
  BARR2024: 'read',
  SCHAFER: 'read',
  FINLEY2000: 'read',
  TYLER2009: 'read',
  WANNAMAKER2000: 'read',
  STICKLE1989: 'read',
  LEVINE1980: 'read',
  CRAWFORD1992: 'read',
  GAMBERONI2026: 'read',
  FOX2001: 'read',
  HUNER1991: 'read',
  WINE1975: 'read',
  FILICIOTTO2016: 'read',
  RAMON2004: 'read',
  NICOL1982: 'read',
  SANTOS2013: 'read',
  CHAPMAN2013: 'read',
  // Those of the notes under discoveries (T165).
  KIORBOE2010: 'read',
  WHOICOPEPOD: 'read',
  NHMJELLYFISH: 'read',
  MURAI2006: 'read',
  UTFISHSENSE: 'read',
  ADWEGRET: 'read',
  SIHERMITCRAB: 'read',
  NOAABARNACLES: 'read',
  SIANEMONES: 'read',
  NOAATURTLE: 'read',
  UTCOOPERATION: 'read',
  FWCSNOOK: 'read',
  NOAASTARFISH: 'read',
  NOAAPLANKTON: 'read',
  NOAAMANGROVE: 'read',
  NOAASEAGRASS: 'read',
  SIPROPAGULES: 'read',
  FLMANGROVE: 'read',
  SCRIPPS2015: 'read',
  HATCH2021: 'read',
  PARISENTI2011: 'read',
  RIVERA2008: 'read',
  WASSENBERG1984: 'read',
  RPM2024: 'read',
  DIRINGER2010: 'read',
  // The abstract is read (T210).
  GAMBERONI2026B: 'read',
  BRATVOLD2001: 'read',
  ZHANG2010: 'read',
  ROSAS1998: 'read',
  // Five facts of the coast (D53, T252). The FAO paper and Durán's were read for what they are cited for.
  LALITHADEVI1982: 'read',
  DUMAS2006: 'read',
  KUSKIE2026: 'read',
  DELLAPENNA2006: 'read',
  LOKKEBORG2005: 'read',
  DURAN2023: 'read',
  SONNENHOLZNER2002: 'read',
  PAUL1993: 'read',
  BARRAZA2014: 'read',
  // Those of the notes of the coast after the story (T229).
  NOAATIDEPOOL: 'read',
  HAYES2025: 'read',
  AGUILAR2022: 'read',
  VANGIESEN2020: 'secondHand',
  FWCMOLECRAB: 'read',
  HART2016: 'read',
  DISANTO2020: 'read',
  HAYES2022: 'read',
  PATEKLAB: 'read',
  EOSCUCUMBER: 'read',
  GRUTTER2011: 'read',
  NOAAUPWELLING: 'read',
};

/** The pages of cards: "What shrimp feel", "A wild life" (T126) and "Among humans" (D39). */
export type CardPage = 'feel' | 'wild' | 'humans';

interface CardSpec {
  id: string;
  when: Condition;
  sources: readonly string[];
  /** "Among humans" (doc 18, "Level 2"). Otherwise "What shrimp feel". */
  humans?: true;
  /** "A wild life": the hard parts of a life in the wild, each on its moment (T126). */
  wild?: true;
  /** A line of the card is marked "to check" in doc 07 or doc 18. */
  toCheck?: true;
  /** Released by the author before every source was read in full (D48, 2026-11-28). */
  byAuthor?: true;
}

/**
 * The cards built so far: on "What shrimp feel", the eleven of doc 07 and
 * five of doc 18 that chapters 0 and 1 can unlock; on "A wild life", thin
 * water (T126); on "Among humans", those of doc 18's level 2 that the story
 * reaches (T124). Each card's title and
 * text are `card.<id>.name` and `card.<id>.text` (doc 13). Some read stats
 * that later steps send.
 */
const CARD_SPECS: readonly CardSpec[] = [
  { id: 'toLight', when: { count: { stat: 'yolkEnded' }, atLeast: 1 }, sources: ['FAO'] },
  { id: 'shapes', when: { count: { stat: 'shapeChanges' }, atLeast: 2 }, sources: ['FAO'] },
  {
    id: 'rideTide',
    when: { count: { stat: 'landfalls' }, atLeast: 1 },
    sources: ['CRIALES2011'],
  },
  {
    id: 'scent',
    when: { count: { stat: 'senses' }, atLeast: 1 },
    sources: ['CHEMO2020', 'GUTIERREZ2024'],
  },
  // The fifth patch found by walking onto it (doc 18, `footTaste`; T166). CHEMO2020 is its EAP2020.
  {
    id: 'footTaste',
    when: { count: { distinct: 'underfoot.' }, atLeast: 5 },
    sources: ['CHEMO2020'],
  },
  { id: 'heart', when: { count: { stat: 'frights' }, atLeast: 1 }, sources: ['SCHAPKER2002'] },
  {
    id: 'fear',
    when: { count: { stat: 'frightsEased' }, atLeast: 1 },
    sources: ['LSE2021', 'ELWOOD2009', 'MAGEE2013'],
  },
  // The abstract is read (T260). The hour is from the CNRS press release, not from the abstract.
  {
    id: 'wary',
    when: { count: { stat: 'waryLeft' }, atLeast: 1 },
    sources: ['FOSSAT2014'],
  },
  // Two seen to answer the same alarm differently (doc 18, `notAllSame`; T166). The paper is read.
  {
    id: 'notAllSame',
    when: { count: { stat: 'answeredApart' }, atLeast: 1 },
    sources: ['CHAPMAN2013'],
  },
  // A leaf shadow that no longer startles (doc 18, `habit`; T133). The abstract is read.
  { id: 'habit', when: { count: { stat: 'usedTo' }, atLeast: 1 }, sources: ['WINE1975'] },
  // Weighing one need against another (doc 18, `weigh`; T134): out to eat while wary, or hidden and very hungry.
  {
    id: 'weigh',
    when: {
      any: [
        { count: { stat: 'ateWary' }, atLeast: 1 },
        { count: { stat: 'hidHungry' }, atLeast: 1 },
      ],
    },
    sources: ['ELWOOD2009'],
  },
  // Dug into fine sand by day (doc 18, `rightSand`; T166). The abstract is read.
  {
    id: 'rightSand',
    when: { count: { stat: 'buriedByDay' }, atLeast: 1 },
    sources: ['SANTOS2013'],
  },
  // The first sleep, by day, tucked in or dug in (doc 18, `sleep`; T136). The paper is read.
  { id: 'sleep', when: { count: { stat: 'slept' }, atLeast: 1 }, sources: ['RAMON2004'] },
  // The first dusk after a day in the glare of open sand (doc 18, `nightEyes`; T137). The paper is read.
  { id: 'nightEyes', when: { count: { stat: 'glareDusk' }, atLeast: 1 }, sources: ['NICOL1982'] },
  {
    id: 'tailflip',
    when: { count: { stat: 'tailFlips' }, atLeast: 3 },
    sources: ['ARNOTT1998'],
  },
  // The sting's first two steps, each in the animal it was seen in (D46, T127): an
  // anemone shrimp stung, and a prawn with an irritant on one antenna. The abstracts are read (T260);
  // the jerk back is from a summary of CRAWFORD1992.
  // It unlocks when the player first rubs an antenna after a sting, not on any grooming.
  {
    id: 'grooming',
    when: { count: { stat: 'stingRubs' }, atLeast: 1 },
    sources: ['LEVINE1980', 'CRAWFORD1992', 'BARR2008', 'BARR2024'],
  },
  // As the old shell comes off, while it lies there to be seen (T326). In a life kept before, once molted.
  {
    id: 'molt',
    when: {
      any: [
        { count: { stat: 'shellsLeft' }, atLeast: 1 },
        { count: { stat: 'molts' }, atLeast: 1 },
      ],
    },
    sources: ['SCHAFER'],
  },
  // The sand is read, and the grains replaced at each molt in crawfish (HUNER1991); Kreidl at second hand (D48).
  {
    id: 'balance',
    when: { count: { stat: 'afterMolt' }, atLeast: 1 },
    sources: ['FINLEY2000', 'HUNER1991', 'KREIDL1893'],
    byAuthor: true,
  },
  {
    id: 'seeThrough',
    when: { count: { distinct: 'ground.' }, atLeast: 3 },
    sources: ['FAO'],
  },
  // The gut seen through the body, the first time it fills while grazing (T128).
  { id: 'gut', when: { count: { stat: 'gutFull' }, atLeast: 1 }, sources: ['GAMBERONI2026'] },
  // On the way out through the mangrove, once molted (D53, T252). The abstracts are read.
  {
    id: 'highTide',
    when: { count: { stat: 'creekWay' }, atLeast: 1 },
    sources: ['DUMAS2006', 'KUSKIE2026'],
  },
  // The bar, where the channel opens on the sea (doc 18, `card.ebb`; T166). The abstract is read.
  {
    id: 'ebb',
    when: { count: { stat: 'crossed.channel' }, atLeast: 1 },
    sources: ['CRIALES2011'],
  },
  { id: 'journey', when: { count: { stat: 'reached.openSea' }, atLeast: 1 }, sources: ['FAO'] },
  { id: 'nextOnes', when: { count: { stat: 'spawned' }, atLeast: 1 }, sources: ['FAO'] },
  {
    id: 'feel',
    when: { count: { step: 's2.molt' }, atLeast: 1 },
    sources: ['LSE2021', 'UK2022'],
  },
  // A wild life, each on the hard moment it belongs to (T126).
  {
    id: 'thinWater',
    when: { count: { stat: 'thinWaterLeft' }, atLeast: 1 },
    // The 1986 paper itself could not be opened: the 1989 paper tells it.
    sources: ['TYLER2009', 'WANNAMAKER2000', 'STICKLE1989'],
    wild: true,
  },
  // Full grown, after the last molt (D53, T252). Seen in prawns of India, so the text says "prawns".
  {
    id: 'parasite',
    when: { count: { step: 's5.molt' }, atLeast: 1 },
    sources: ['LALITHADEVI1982'],
    wild: true,
  },
  // Among humans, each on a moment the player has just lived (doc 18, "Level 2").
  // Just settled on the coast, as the young shrimp that were caught there (D53, T252).
  {
    id: 'wildYoung',
    when: { count: { stat: 'reached.mangrove' }, atLeast: 1 },
    sources: ['SONNENHOLZNER2002', 'PAUL1993'],
    humans: true,
  },
  {
    id: 'whereMangrove',
    when: { count: { stat: 'reached.lagoon' }, atLeast: 1 },
    sources: ['HAMILTON2013'],
    humans: true,
  },
  {
    id: 'inPonds',
    when: {
      any: [
        { count: { discovery: 'place.wall' }, atLeast: 1 },
        { count: { stat: 'reached.openSea' }, atLeast: 1 },
      ],
    },
    sources: ['RP2023'],
    humans: true,
  },
  {
    id: 'wildVirus',
    when: { count: { discovery: 'place.wall' }, atLeast: 1 },
    sources: ['MACIAS2014'],
    // Its abstract's percentages do not match its counts: the card uses the counts (doc 07).
    humans: true,
  },
  // Out of the water that comes through the pond's gate (D53, T252).
  {
    id: 'pondOut',
    when: { count: { stat: 'pondWaterLeft' }, atLeast: 1 },
    sources: ['BARRAZA2014'],
    humans: true,
  },
  {
    id: 'fromSea',
    when: { count: { step: 's4.net' }, atLeast: 1 },
    sources: ['RP2023'],
    humans: true,
  },
  // Upon the marks the net has left on the bed (D53, T250 to T252).
  {
    id: 'netMarks',
    when: { count: { stat: 'netMarks' }, atLeast: 1 },
    sources: ['DELLAPENNA2006', 'LOKKEBORG2005', 'DURAN2023'],
    humans: true,
  },
  {
    id: 'withThem',
    when: { count: { step: 's4.shoal' }, atLeast: 1 },
    sources: ['GILMAN2020'],
    humans: true,
  },
  {
    id: 'howMany',
    when: { count: { stat: 'spawned' }, atLeast: 1 },
    sources: ['RP2023'],
    humans: true,
  },
  {
    id: 'oneEye',
    when: { count: { stat: 'spawned' }, atLeast: 1 },
    sources: ['GSA2024', 'ZACARIAS2019', 'RPW2023'],
    humans: true,
  },
  // The engine far off, by day in the lagoon (doc 18, `farEngine`; T135). The abstract is read.
  {
    id: 'noise',
    when: { count: { stat: 'farEngine' }, atLeast: 1 },
    sources: ['FILICIOTTO2016'],
    wild: true,
  },
  // Just after the player has felt short of breath in the wild (doc 18, "Level 2").
  {
    id: 'pondWater',
    when: { count: { stat: 'thinWaterLeft' }, atLeast: 1 },
    sources: ['RPW2023'],
    humans: true,
  },
  // The other life's cards, each on its moment there (doc 18, level 4; T154 on).
  // The other life unlocks them itself, with nothing else counted.
  {
    id: 'tankToPond',
    when: { count: { stat: 'bagFloated' }, atLeast: 1 },
    sources: ['FAO'],
    humans: true,
  },
  // No room to lie still in the pond (T156, moved to the second day by T192).
  {
    id: 'howDense',
    when: { count: { stat: 'pondNoRoom' }, atLeast: 1 },
    sources: ['FAO', 'RPW2023'],
    humans: true,
  },
  // Hide on the pond's liner: the legs scrape twice and stop (T155).
  {
    id: 'noSand',
    when: { count: { stat: 'linerScraped' }, atLeast: 1 },
    sources: ['RPW2023'],
    humans: true,
  },
  // Beside a paddle wheel, where the thin water can be breathed (T156, T192).
  {
    id: 'nightWater',
    when: { count: { stat: 'pondBreathed' }, atLeast: 1 },
    sources: ['RPW2023'],
    humans: true,
  },
  // The pond's gate opens and the water runs out (T157).
  {
    id: 'lastMinutes',
    when: { count: { stat: 'pondDrained' }, atLeast: 1 },
    sources: ['FAO', 'RPW2023'],
    humans: true,
  },
  // The five of D50, each at the end of an aim (T190).
  // Five motes eaten in the tank.
  {
    id: 'greenWater',
    when: { count: { stat: 'tankFed' }, atLeast: 1 },
    sources: ['FAO'],
    humans: true,
  },
  // The second morning in the pond, the body turned dark.
  {
    id: 'paleDark',
    when: { count: { stat: 'pondDarkened' }, atLeast: 1 },
    sources: ['FAO', 'PARISENTI2011'],
    humans: true,
  },
  // Greeting another in the pond.
  {
    id: 'shortAntennae',
    when: { count: { stat: 'pondGreeted' }, atLeast: 1 },
    sources: ['GAMBERONI2026'],
    humans: true,
  },
  // Soft in the pond, the others bumping in.
  {
    id: 'softAmong',
    when: { count: { stat: 'pondSoft' }, atLeast: 1 },
    sources: ['RPW2023'],
    humans: true,
  },
  // The carnet, opened by itself once the pond life is over.
  {
    id: 'howYoung',
    when: { count: { stat: 'pondOver' }, atLeast: 1 },
    sources: ['RPW2023', 'RPM2024'],
    humans: true,
  },
  // "Another pond" (D51, T212): each at the end of what its change allows.
  {
    id: 'fewerOthers',
    when: { count: { stat: 'pondRoomy' }, atLeast: 1 },
    sources: ['GAMBERONI2026B'],
    humans: true,
  },
  {
    id: 'earthFloor',
    when: { count: { stat: 'pondDug' }, atLeast: 1 },
    sources: ['RPW2023', 'BRATVOLD2001'],
    humans: true,
  },
  {
    id: 'hangingSheets',
    when: { count: { stat: 'pondSheltered' }, atLeast: 1 },
    sources: ['ZHANG2010'],
    humans: true,
  },
  {
    id: 'moreAir',
    when: { count: { stat: 'pondFed' }, atLeast: 1 },
    sources: ['ROSAS1998'],
    humans: true,
  },
];

export interface Card extends CardDef {
  sources: readonly string[];
  page: CardPage;
  /** Released by the author before every source was read in full (D48). */
  byAuthor: boolean;
}

export const CARDS: readonly Card[] = CARD_SPECS.map((spec) => ({
  id: spec.id,
  when: spec.when,
  sources: spec.sources,
  page: spec.humans ? 'humans' : spec.wild ? 'wild' : 'feel',
  byAuthor: spec.byAuthor === true,
  released:
    spec.toCheck !== true &&
    spec.sources.length > 0 &&
    (spec.byAuthor === true || spec.sources.every((key) => SOURCES[key] === 'read')),
}));
