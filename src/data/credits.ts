/**
 * The works by others that the game uses, as the About page shows them: the
 * same rows as `CREDITS.md`. A title, a name and a licence are shown as they
 * are, in every language.
 */
export interface CreditRow {
  /** The file under `public/assets/`, as `CREDITS.md` names it. */
  file: string;
  title: string;
  author: string;
  licence: string;
}

export const CREDITS_SHOWN: readonly CreditRow[] = [
  {
    file: 'fonts/fraunces.woff2',
    title: 'Fraunces',
    author: 'The Fraunces Project Authors',
    licence: 'SIL Open Font License 1.1',
  },
  {
    file: 'fonts/atkinson-hyperlegible.woff2',
    title: 'Atkinson Hyperlegible',
    author: 'Braille Institute of America',
    licence: 'SIL Open Font License 1.1',
  },
];

/**
 * The pieces of music, all by one composer, in the words he asks for on each
 * piece's page (CC BY 4.0). `CREDITS.md` has each file and what was cut.
 */
export const MUSIC_SHOWN = {
  titles: [
    'Meanwhile',
    'Solace',
    'Petrichor',
    'Permafrost',
    'Aurora',
    'Ephemera',
    'Computations in a Snowstorm (No Cello)',
  ],
  author: 'Scott Buckley',
  terms: 'released under CC-BY 4.0. www.scottbuckley.com.au',
} as const;

/**
 * Who made the recordings the sounds are cut from, named in one line on the
 * About page. All are on Freesound and in the public domain (CC0 1.0), so
 * nothing obliges the game to; it thanks them. `CREDITS.md` has each file.
 */
export const RECORDISTS: readonly string[] = [
  'AardsReal',
  'acs272',
  'Adelantemos',
  'Alex_hears_things',
  'be-steele',
  'BeeProductive',
  'c64cosmin',
  'cera.stes',
  'craigsmith',
  'crashoverride6',
  'darren154',
  'denkmal',
  'DrFahrts',
  'Eelke',
  'eliasheuninck',
  'Emerare',
  'felix.blume',
  'foochie_foochie',
  'gusgus26',
  'hollandm',
  'itinerantmonk108',
  'Joao_Janz',
  'johnnydekk',
  'KaleidacousticsAudio',
  'Kastenfrosch',
  'Kinoton',
  'muse88',
  'NapierFreesound',
  'Osiruswaltz',
  'plantmonkey',
  'Rimych',
  'SamuelGremaud',
  'sertuser',
  'SonoRec',
  'sound368',
  'spectral9',
  'stuniverso',
  'Throndronis',
  'Wagna',
  'xkeril',
  'ZoshP',
];
