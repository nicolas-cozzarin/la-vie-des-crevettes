import type { Point } from '../movement/collision';
import type { DayLight } from '../world/dayCycle';

/**
 * Caves under the great rocks (doc 17, "Rocky coast"; doc 11, "The boulders";
 * T230). A cave is a round room with a ring of stone about it and one or more
 * ways in. Rooms that overlap open into one another. Inside, it is as dark by
 * day as at night. Nothing here knows about the engine.
 */
export interface Cave extends Point {
  /** From its middle to the middle of the stones round it, in pixels. */
  r: number;
  /** Where its ways in are: angles from its middle, in radians. */
  doors: readonly number[];
}

export interface WallTuning {
  /** Pixels: how large the stones of the ring are, and how wide a way in is, stone to stone. */
  stone: number;
  door: number;
}

/** The stones of a cave's ring: none in its doors, and none standing inside another room. */
export function caveWall(cave: Cave, all: readonly Cave[], { stone, door }: WallTuning): Point[] {
  const count = Math.ceil((cave.r * 2 * Math.PI) / (stone * 1.15));
  const stones: Point[] = [];
  for (let index = 0; index < count; index++) {
    const angle = (index / count) * Math.PI * 2;
    const at = { x: cave.x + Math.cos(angle) * cave.r, y: cave.y + Math.sin(angle) * cave.r };
    const inDoor = cave.doors.some((way) => {
      const turn = Math.atan2(Math.sin(angle - way), Math.cos(angle - way));
      return Math.abs(turn) * cave.r < door / 2 + stone;
    });
    const inside = all.some(
      (other) => other !== cave && Math.hypot(at.x - other.x, at.y - other.y) < other.r - stone / 2,
    );
    if (!inDoor && !inside) stones.push({ x: Math.round(at.x), y: Math.round(at.y) });
  }
  return stones;
}

/** How far into the dark a point is, 0 in the open to 1: it comes on over `edge` pixels from the ring in. */
export function darkAt(caves: readonly Cave[], x: number, y: number, edge: number): number {
  let dark = 0;
  for (const cave of caves) {
    const into = cave.r - Math.hypot(x - cave.x, y - cave.y);
    dark = Math.max(dark, Math.min(1, into / edge));
  }
  return Math.max(0, dark);
}

/** The light under the rocks: the day's, taken toward the night's by how dark it is there. The plankton keeps its own time. */
export function underRock(
  day: Readonly<DayLight>,
  dark: number,
  night: number,
): DayLight & { moon: number } {
  return {
    dusk: day.dusk * (1 - dark),
    night: Math.max(day.night, night * dark),
    caustics: day.caustics * (1 - dark),
    plankton: day.plankton,
    // The moon does not reach in.
    moon: day.night * (1 - dark),
  };
}
