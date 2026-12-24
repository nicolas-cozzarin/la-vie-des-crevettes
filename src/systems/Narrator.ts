import { app } from '../app';
import { voiceAhead, voiceFile, voiceFor, voiceTakeOf, type VoiceTake } from '../core/audio/voice';
import { NarrationQueue, type NarrationLine } from '../core/narration/NarrationQueue';
import type { AreaId } from '../core/world/kinds';
import { CHAPTERS } from '../data/challenges';
import { CARDS } from '../data/journal';
import { NARRATION_LINES } from '../data/story';
import { NARRATION, PLACE_NAME, SOUND } from '../data/tuning';
import { VOICE } from '../data/voice';
import { i18n, t } from '../i18n';

/** Where the narrator's words show: the HUD over play, or the foot of the carnet at the farm's end. */
export interface NarrationPlace {
  narrate(text: string | null, alpha: number, mark?: string | null): void;
  placeName(text: string | null, alpha: number): void;
}

/**
 * The narration line and the place names on the HUD (doc 12, "What shows
 * over play"). One line at a time, by the rules of `NarrationQueue`. A
 * place's name shows alone: the narration waits until it has gone.
 *
 * A line with a recording is said as it shows, and stays until the voice has
 * ended (T170). A line without one, or whose words have changed since it was
 * recorded, shows alone.
 */
export class Narrator {
  private readonly queue: NarrationQueue;
  private place: { text: string; age: number } | null = null;
  /** What fills a line's gaps, such as a companion's name. */
  private readonly params = new Map<string, Record<string, string>>();
  private readonly held = new Set<string>();
  /** The line on screen, and whether it is being said, in which language. */
  private saying: { key: string; lang: string | null } | null = null;

  constructor(
    private readonly hud: () => NarrationPlace | null,
    narrated: Set<string>,
    private readonly placesSeen: Set<AreaId>,
    /** The lines and their weight: the farm has its own (D50). */
    lines: Readonly<Record<string, NarrationLine>> = NARRATION_LINES,
  ) {
    this.queue = new NarrationQueue(
      lines,
      NARRATION,
      (key) => this.text(key).length,
      narrated,
      (key) => {
        const take = this.take(key);
        return take ? SOUND.voice.lead + take.seconds + SOUND.voice.rest : 0;
      },
    );
  }

  /** The voice's lines for this chapter come ahead, so that none waits to load. */
  prepare(place: AreaId): void {
    const chapter = CHAPTERS.find((one) => one.area === place)?.chapter;
    if (chapter === undefined) return;
    this.prepareLines(voiceAhead(Object.keys(NARRATION_LINES), chapter, this.queue.shown));
  }

  /** The voice's recordings of these lines come ahead. */
  prepareLines(keys: readonly string[]): void {
    if (!app.sound.speaks) return;
    const files = keys.filter((key) => this.take(key)).map((key) => this.file(key));
    void app.sound.voice.prepare(files);
  }

  /**
   * A line's moment has come. Returns whether it will show. `params` fill its
   * gaps. A line that has to wait is left out if it no longer `fits` when its
   * turn comes (T310).
   */
  say(key: string, params?: Record<string, string>, fits?: () => boolean): boolean {
    // The line on screen keeps the words it began with.
    if (params && this.showing !== key) this.params.set(key, params);
    const shows = this.queue.say(key, fits);
    // A line that waits its turn has the time to load.
    if (shows && this.take(key)) app.sound.voice.load(this.file(key));
    return shows;
  }

  /** A card has come: its fact is said, short, with the carnet's mark (D48). */
  fact(card: string): boolean {
    return this.say(`fact.${card}`);
  }

  /** The cards whose facts wait to be said, but for `kept`, are left for later. Returns them (T323). */
  leaveFacts(kept?: string): string[] {
    return this.queue.setAside(`fact.${kept ?? ''}`).map((key) => key.slice('fact.'.length));
  }

  /** While held for any reason, no card's fact begins: the life is about to end, or a hunter is there. */
  holdFacts(held: boolean, why: 'end' | 'danger' = 'end'): void {
    if (held) this.held.add(why);
    else this.held.delete(why);
    this.queue.holdYielding = this.held.size > 0;
  }

  /** Whether a card's fact is being said, or waits and may begin. */
  get tellsFacts(): boolean {
    return this.queue.yielding;
  }

  /** The cards whose facts are held and not yet said: the next place says them (T305). */
  get heldFacts(): readonly string[] {
    return this.queue.heldBack.map((key) => key.slice('fact.'.length));
  }

  /**
   * The line on screen goes as soon as it has been said, or read once: the
   * next has more to do with now. With `aloud`, only a line that has a voice.
   */
  hurry(aloud = false): void {
    this.queue.hurry(aloud);
  }

  /** How far through its words the line on screen is, 0 to 1: as the voice says them, or as they are read. */
  get said(): number {
    const key = this.showing;
    if (key === null) return 0;
    const take = this.take(key);
    const from = take ? SOUND.voice.lead : NARRATION.fadeIn;
    const length = take ? take.seconds : NARRATION.perLetter * this.text(key).length;
    return Math.max(0, Math.min(1, (this.queue.age - from) / length));
  }

  /** The key of the line on screen, or null. */
  get showing(): string | null {
    return this.queue.current?.key ?? null;
  }

  /** Whether this line is on screen, or waits its turn. */
  tells(key: string): boolean {
    return this.queue.tells(key);
  }

  /** Whether a line is showing or waiting. */
  get busy(): boolean {
    return this.queue.busy || this.place !== null;
  }

  /** The player enters a place: its name shows, alone, the first time. */
  enter(area: AreaId): void {
    if (this.placesSeen.has(area)) return;
    this.placesSeen.add(area);
    this.place = { text: t(`name.place.${area}`), age: 0 };
  }

  update(dt: number): void {
    const hud = this.hud();
    const place = this.place;
    // A line being said is not cut by a place's name: the name waits for it.
    if (place && !this.saying?.lang) {
      place.age += dt;
      const { fade, hold } = PLACE_NAME;
      const length = fade + hold + fade;
      const alpha = Math.max(0, Math.min(1, place.age / fade, (length - place.age) / fade));
      hud?.placeName(place.text, alpha);
      if (place.age >= length) {
        this.place = null;
        hud?.placeName(null, 0);
      }
      hud?.narrate(null, 0);
      return;
    }
    this.queue.step(dt);
    const current = this.queue.current;
    this.speak(current?.key ?? null);
    if (current?.cut && this.saying?.lang) {
      app.sound.voice.stop();
      this.saying.lang = null;
    }
    hud?.narrate(
      current ? this.text(current.key) : null,
      current?.alpha ?? 0,
      current ? markOf(current.key) : null,
    );
  }

  /** The voice follows the line on screen: it begins with it, and never outlives it. */
  private speak(key: string | null): void {
    const { saying } = this;
    if (saying && saying.key === key) {
      // The language changed under the line: its new words show alone.
      if (saying.lang && saying.lang !== i18n.lang) {
        app.sound.voice.stop();
        saying.lang = null;
      }
      return;
    }
    if (saying?.lang) app.sound.voice.stop();
    const take = key ? this.take(key) : null;
    this.saying = key ? { key, lang: take ? i18n.lang : null } : null;
    if (key && take) app.sound.voice.say(this.file(key));
  }

  /** The recording that says a line as it reads now, or null: none yet, or no sound. */
  private take(key: string): VoiceTake | null {
    if (!app.sound.speaks) return null;
    return voiceFor(VOICE, i18n.lang, voiceTakeOf(key, this.params.get(key)), this.text(key));
  }

  private file(key: string): string {
    return voiceFile(i18n.lang, voiceTakeOf(key, this.params.get(key)));
  }

  private text(key: string): string {
    return t(key, this.params.get(key));
  }

  /** Nothing shows any more, as when the scene ends. */
  clear(): void {
    this.speak(null);
    this.hud()?.narrate(null, 0);
    this.hud()?.placeName(null, 0);
  }
}

/** The tab of a fact's page, for its mark; null for any other line. */
function markOf(key: string): string | null {
  if (!key.startsWith('fact.')) return null;
  const card = CARDS.find((one) => one.id === key.slice('fact.'.length));
  return `icon.tab.${card?.page ?? 'feel'}`;
}
