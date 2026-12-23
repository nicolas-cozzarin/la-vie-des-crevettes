/**
 * Pays a long frame back in short ones. A machine that takes half a second to
 * draw a picture owes the game that half second: it is played in pieces, one
 * for each frame the browser gives, and nothing is drawn until the debt is
 * small. All times in milliseconds.
 */
export class OwedTime {
  private owed = 0;

  constructor(
    /** The longest piece played at once. */
    private readonly piece: number,
    /** The most that can be owed. What is over it is lost, as after a stall. */
    private readonly most: number,
  ) {}

  /** Takes in the time since the last frame. Returns how much to play now, and whether to draw. */
  frame(delta: number): { play: number; draw: boolean } {
    this.owed = Math.min(this.owed + Math.max(0, delta), this.most);
    const play = Math.min(this.owed, this.piece);
    this.owed -= play;
    return { play, draw: this.owed <= this.piece };
  }
}
