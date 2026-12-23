/**
 * Who comes back to the same place to sleep, as the turtle to its hollow
 * (doc 11, "The cove"; T225). It comes and goes only while its place is out of
 * sight: a big animal does not appear, and is never seen to be put there.
 * Nothing here knows about the engine.
 */
export class Sleeper {
  constructor(
    /** Asleep in its place now. */
    public here: boolean,
  ) {}

  /** One step. `asleep`: it is the time it sleeps. `seen`: its place is in view. */
  step(asleep: boolean, seen: boolean): void {
    if (!seen) this.here = asleep;
  }
}
