import { Aims, type AimShown } from '../core/progress/aims';
import type { Life } from '../core/progress/life';
import { FARM } from '../data/tuning';
import { t } from '../i18n';
import type { HudScene } from '../scenes/HudScene';
import type { Narrator } from './Narrator';

/** An aim of the farm, by the end of its key `line.aim.<id>` (doc 13). */
export type AimId = keyof typeof FARM.aims.longest;

/**
 * The farm's aims as the player meets them (D50, T190): the narrator says the
 * aim, it stays small on the screen, and once done it is struck through and
 * its fact is said. The rules are in `core/progress/aims.ts`.
 */
export class FarmGuide {
  private readonly aims = new Aims(FARM.aims);
  /** Seconds the narrator has kept the next aim waiting. */
  private waited = 0;

  constructor(
    private readonly narrator: Narrator,
    private readonly hud: () => HudScene | null,
    private readonly life: Life,
    /** Keeps what the farm has found. */
    private readonly keep: () => void,
  ) {}

  get current(): AimId | null {
    return this.aims.current as AimId | null;
  }

  get done(): readonly string[] {
    return this.aims.done;
  }

  get shown(): AimShown | null {
    return this.aims.shown;
  }

  /** Whether the narrator is saying something, or has something to say. */
  get talking(): boolean {
    return this.narrator.busy;
  }

  /**
   * Whether the next aim may be asked: the narrator has said what came
   * before, or has kept it waiting long enough. Asked once a frame, while
   * there is something to ask.
   */
  ready(dt: number): boolean {
    this.waited = this.talking ? this.waited + dt : Infinity;
    if (this.waited < FARM.aims.breath) return false;
    this.waited = 0;
    return true;
  }

  /** Says a line of the farm: `narr.f.<line>`, or a whole key come back from the wild life. */
  say(line: string): void {
    this.narrator.say(line.startsWith('narr.') ? line : `narr.f.${line}`);
  }

  /** A new aim, with the line that says it. */
  ask(aim: AimId, line?: string): void {
    if (line) this.say(line);
    this.aims.begin(aim, FARM.aims.longest[aim]);
  }

  /** The aim is done. False when it is not the one under way. */
  finish(aim: AimId): boolean {
    return this.aims.finish(aim);
  }

  /** The aim under way goes, not done. */
  drop(): void {
    this.aims.drop();
  }

  /**
   * A card comes. Its fact is always said, even when the card came in an
   * earlier life: someone who comes back to the farm hears the same life.
   */
  card(id: string): void {
    this.narrator.fact(id);
    if (this.life.cards.has(id)) return;
    this.life.cards.add(id);
    this.keep();
  }

  /** Once a frame. Returns the aim whose longest time has just passed. */
  update(dt: number): AimId | null {
    const over = this.aims.step(dt) as AimId | null;
    const shown = this.aims.shown;
    this.hud()?.aim(
      shown ? t(`line.aim.${shown.id}`) : null,
      shown?.alpha ?? 0,
      shown?.struck ?? 0,
    );
    return over;
  }

  clear(): void {
    this.hud()?.aim(null, 0, 0);
  }
}
