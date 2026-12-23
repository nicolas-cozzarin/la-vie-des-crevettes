/**
 * Pictures painted ahead of time and kept as files in `public/assets/images/`,
 * by the name the game asks for (doc 14, "Painted files"). A trial on one
 * scene, the landing roots of the mangrove: they are loaded only when the
 * page's address says `&painted`, until the author has judged them. A file
 * that does not come is painted by code, as every other picture is.
 */
export const PAINTED_FILES: readonly string[] = [
  'mangrove.mud',
  'mangrove.sandmud',
  'mangrove.root.a',
  'mangrove.root.b',
  'mangrove.root.c',
  'mangrove.root.d',
  'mangrove.root.e',
  'mangrove.root.f',
  'mangrove.tangle.a',
  'mangrove.tangle.b',
  'mangrove.litter.a',
  'mangrove.litter.b',
  'mangrove.litter.c',
  'food.algaeFilm',
  'snail.shell',
];

export const paintedFile = (name: string): string => `assets/images/${name}.webp`;
