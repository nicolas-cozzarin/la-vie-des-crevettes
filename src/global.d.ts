import type { Device } from './app';
import type { Bindings } from './core/input/bindings';
import type { Lang } from './core/i18n';
import type { SettingsV1 } from './core/save/settings';
import type { TideNow } from './core/world/tide';
import type { CoastLife } from './systems/CoastLife';
import type {
  CreaturesSnapshot,
  DaySnapshot,
  DriftSnapshot,
  FarmSnapshot,
  FeelingsSnapshot,
  HudSnapshot,
  JournalSnapshot,
  PlayerSnapshot,
  PondPageSnapshot,
  ProgressSnapshot,
  ThreatSnapshot,
} from './debug';
import type { AudioSnapshot } from './systems/AudioDirector';
import type { ScentSnapshot } from './systems/ScentField';
import type { ShrimpSnapshot } from './systems/Shoal';

/** Read-only view of the running game, used by the browser test. */
export interface DebugHook {
  /** Keys of the scenes that are currently running. */
  scenes(): string[];
  lang(): Lang;
  bindings(): Bindings;
  /** Every setting, as kept. */
  settings(): Readonly<SettingsV1>;
  /** What the player used last. */
  device(): Device;
  /** The player's shrimp, or null outside play. */
  player(): PlayerSnapshot | null;
  /** The player's feelings, mood and conditions, or null outside play. */
  feelings(): FeelingsSnapshot | null;
  /** The scent ribbons drawn now, or null outside play. */
  scent(): ScentSnapshot[] | null;
  /** The other shrimp: where they are, what they do, and the bond with each. */
  shrimp(): ShrimpSnapshot[] | null;
  /** The animals that move, and the strength of the pale rim on the curious target. */
  creatures(): CreaturesSnapshot | null;
  /** The threat under way: its stage, notice, the strike ring, and whether the player is cornered. */
  threat(): ThreatSnapshot | null;
  /** The larva in the Drift, or null outside it. */
  drift(): DriftSnapshot | null;
  /** The other life's tank or bag, or null outside them. */
  farm(): FarmSnapshot | null;
  /** The open journal: its page, the chosen entry, the pinned challenge. Null when closed. */
  journal(): JournalSnapshot | null;
  /** What the life has counted and earned, and the small line on screen. */
  progress(): ProgressSnapshot | null;
  /** The sound: the mix's levels, the caption showing, the last sounds asked for. */
  audio(): AudioSnapshot | null;
  /** The time of day, where the place has one. */
  day(): DaySnapshot | null;
  /** The tide, where the place has one (T220). */
  tide(): TideNow | null;
  /** What lives only on the coast after the story, in its places (T225). */
  coast(): CoastLife['snapshot'] | null;
  /** The lines in the top corners of the picture, or null outside play. */
  hud(): HudSnapshot | null;
  /** The page of "Another pond", or null when it is not open. */
  pondPage(): PondPageSnapshot | null;
}

declare global {
  interface Window {
    __lvdc?: DebugHook;
  }
}
