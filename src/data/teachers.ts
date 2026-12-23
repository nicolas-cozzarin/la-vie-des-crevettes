import type { Lang } from '../core/i18n';

/**
 * The page for teachers (D56, T280): what it is made of. Its words are the
 * `teach.*` texts of doc 13; the questions, answers, places and sources are the
 * carnet's own, so that the page and the game always say the same.
 */

/** The languages the page is written in. The game has one more (D64). */
export type TeachersLang = 'fr' | 'en';

/** The page's file in each language, beside the game. */
export const TEACHERS_FILE: Readonly<Record<TeachersLang, string>> = {
  fr: 'enseignants.html',
  en: 'teachers.html',
};

/** Which of them opens from the game, by the game's language. From Spanish, its button says that it is in English (T338). */
export const TEACHERS_FROM: Readonly<Record<Lang, TeachersLang>> = { fr: 'fr', en: 'en', es: 'en' };

/** The farm life from its start, with nothing kept (`src/platform/address.ts`; T282). */
export const FARM_ADDRESS = '?explore=tank';

/** "In short": `teach.<id>.name` and `teach.<id>.text`. */
export const GLANCE = ['age', 'time', 'subjects', 'gear', 'cost', 'languages'] as const;

/** The lists of plain lines: `teach.<list>` over `teach.<list>.<line>`. */
export const BEFORE = ['keys', 'sound', 'kept', 'comfort', 'farm'] as const;
export const SEEN = ['wild', 'farm', 'words'] as const;
export const TRUE_OR_MADE_UP = ['real', 'madeUp', 'others'] as const;
export const TALK = ['felt', 'needs', 'others', 'pain', 'law', 'madeUp'] as const;

/** Each lesson: `teach.<id>`, and its parts with their minutes, `teach.<id>.<part>`. */
export const LESSONS = [
  {
    id: 'one',
    parts: [
      { id: 'before', minutes: 5 },
      { id: 'play', minutes: 30 },
      { id: 'after', minutes: 20 },
    ],
  },
  {
    id: 'two',
    parts: [
      { id: 'play', minutes: 10 },
      { id: 'lives', minutes: 15 },
      { id: 'facts', minutes: 30 },
    ],
  },
] as const;

/** The cards the page gives, by group: the group's title, and where in the game each card comes. */
export const FACT_GROUPS: readonly {
  title: string;
  cards: readonly { id: string; place: string }[];
}[] = [
  {
    title: 'teach.facts.life',
    cards: [
      { id: 'journey', place: 'openSea' },
      { id: 'scent', place: 'mangrove' },
      { id: 'molt', place: 'mangrove' },
      { id: 'thinWater', place: 'lagoon' },
    ],
  },
  {
    title: 'journal.tab.feel',
    cards: [
      { id: 'fear', place: 'mangrove' },
      { id: 'wary', place: 'mangrove' },
      { id: 'grooming', place: 'mangrove' },
      { id: 'feel', place: 'lagoon' },
    ],
  },
  {
    title: 'journal.tab.humans',
    cards: [
      { id: 'whereMangrove', place: 'lagoon' },
      { id: 'howMany', place: 'openSea' },
      { id: 'noSand', place: 'pond' },
      { id: 'howYoung', place: 'pond' },
    ],
  },
];

/**
 * Where a source can be opened, from the tables of docs 07 and 18. A source of
 * the page with no address is named without a link: `UNLINKED` lists them.
 */
export const SOURCE_LINKS: Readonly<Record<string, string>> = {
  FAO: 'https://www.fao.org/fishery/docs/CDrom/aquaculture/I1129m/file/en/en_whitelegshrimp.htm',
  CHEMO2020: 'https://doi.org/10.1086/710337',
  GUTIERREZ2024: 'https://doi.org/10.3390/ani14111523',
  SCHAFER: 'https://www.fao.org/4/ac740t/AC740T21.htm',
  TYLER2009: 'https://doi.org/10.1007/s12237-008-9108-x',
  STICKLE1989: 'https://archive.org/details/biostor-10287',
  LSE2021:
    'https://www.lse.ac.uk/News/News-Assets/PDFs/2021/Sentience-in-Cephalopod-Molluscs-and-Decapod-Crustaceans-Final-Report-November-2021.pdf',
  ELWOOD2009: 'https://doi.org/10.1016/j.anbehav.2009.01.028',
  MAGEE2013: 'https://doi.org/10.1242/jeb.072041',
  FOSSAT2014: 'https://doi.org/10.1126/science.1248811',
  LEVINE1980:
    'https://www.ingentaconnect.com/contentone/umrsmas/bullmar/1980/00000030/00000002/art00009',
  BARR2008: 'https://doi.org/10.1016/j.anbehav.2007.07.004',
  BARR2024: 'https://www.mdpi.com/2076-2615/14/3/364',
  UK2022: 'https://www.legislation.gov.uk/ukpga/2022/22',
  HAMILTON2013: 'https://mdsoar.org/handle/11603/1595',
  RP2023: 'https://doi.org/10.31219/osf.io/b8n3t',
  RPW2023: 'https://doi.org/10.17605/OSF.IO/YAFQV',
  RPM2024: 'https://rethinkpriorities.org/research-area/pre-slaughter-mortality-of-farmed-shrimp/',
};

/** Sources of the page for which no address was found (doc 07). */
export const UNLINKED: readonly string[] = ['WANNAMAKER2000', 'CRAWFORD1992'];
