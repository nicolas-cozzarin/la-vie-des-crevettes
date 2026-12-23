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
 * Who made the recordings the sounds are cut from, named in one line on the
 * About page. All are on Freesound and in the public domain (CC0 1.0), so
 * nothing obliges the game to; it thanks them. `CREDITS.md` has each file.
 */
export const RECORDISTS: readonly string[] = [
  'AardsReal',
  'acs272',
  'be-steele',
  'c64cosmin',
  'cera.stes',
  'craigsmith',
  'darren154',
  'denkmal',
  'DrFahrts',
  'eliasheuninck',
  'Emerare',
  'felix.blume',
  'foochie_foochie',
  'gusgus26',
  'hollandm',
  'itinerantmonk108',
  'Joao_Janz',
  'KaleidacousticsAudio',
  'Kastenfrosch',
  'Kinoton',
  'muse88',
  'NapierFreesound',
  'Osiruswaltz',
  'Rimych',
  'spectral9',
  'stuniverso',
  'Wagna',
  'xkeril',
  'ZoshP',
];
