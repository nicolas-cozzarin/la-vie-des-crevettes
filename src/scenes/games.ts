/**
 * The scenes a game is played in: the pause menu is laid over one of them,
 * and the journal is lent its life. The Drift and Play are the story's; the
 * tank and the bag are the other life's (doc 18, level 4).
 */
export const GAMES = ['Drift', 'Play', 'Tank', 'Bag'] as const;
export type GameKey = (typeof GAMES)[number];

/** What every game scene can do when it is left by the pause menu or the page closes (doc 02, "Saving"). */
export interface GameHost {
  /** Keeps what the life has found and done, to go on from the last rest. */
  keepNow(): void;
}
