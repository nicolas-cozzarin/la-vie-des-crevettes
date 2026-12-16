/**
 * The scenes a game is played in: the pause menu is laid over one of them,
 * and the journal is lent its life. The Drift and Play are the story's; the
 * tank and the bag are the other life's (doc 18, level 4).
 */
export const GAMES = ['Drift', 'Play', 'Tank', 'Bag'] as const;
export type GameKey = (typeof GAMES)[number];
