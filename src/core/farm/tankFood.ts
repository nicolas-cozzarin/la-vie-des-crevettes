import type { Mote, MoteTuning } from '../drift/plankton';
import type { Clearing } from './crowd';
import type { Round } from './tankMotion';

/**
 * Clouds of microalgae in the hatchery's tank (doc 18, level 4; T153), the
 * same motes as the Drift's, spread over the floor and kept off `clear`.
 */
export function tankMotes(
  room: Round,
  clouds: number,
  tuning: MoteTuning,
  random: () => number,
  clear: Clearing,
): Mote[] {
  const motes: Mote[] = [];
  const edge = room.r - tuning.spread;
  for (let cloud = 0; cloud < clouds; cloud++) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * edge;
    const cx = room.x + Math.cos(angle) * distance;
    const cy = room.y + Math.sin(angle) * distance;
    const [least, most] = tuning.cloud;
    const count = least + Math.floor(random() * (most - least + 1));
    for (let index = 0; index < count; index++) {
      const turn = random() * Math.PI * 2;
      const away = Math.sqrt(random()) * tuning.spread;
      const x = cx + Math.cos(turn) * away;
      const y = cy + Math.sin(turn) * away;
      const look = (['a', 'b', 'c'] as const)[Math.floor(random() * 3)] ?? 'a';
      const size = tuning.size[0] + (tuning.size[1] - tuning.size[0]) * random();
      const spin = random() * Math.PI * 2;
      const phase = random() * Math.PI * 2;
      if (Math.hypot(x - clear.x, y - clear.y) < clear.r) continue;
      motes.push({ id: motes.length, x, y, size, look, turn: spin, phase });
    }
  }
  return motes;
}
