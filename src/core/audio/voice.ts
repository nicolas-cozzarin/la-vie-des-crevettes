/**
 * The narrator's voice (doc 05, "Voice"; D47, T170). Each recording keeps the
 * mark of the exact words it was made from. When a line's text changes, its
 * mark no longer matches and the line shows as text alone, so the voice never
 * says something the text no longer does. Nothing here knows about the browser.
 *
 * `tools/voice/` runs this file with Node as it is: keep it free of imports.
 */

/** A recording: the mark of the words it says, and its length. */
export interface VoiceTake {
  /** `voiceMark` of the text it was made from. */
  of: string;
  seconds: number;
}

/** The recordings there are, by language, then by take (`voiceTakeOf`). */
export type VoiceList = Readonly<Record<string, Readonly<Record<string, VoiceTake>>>>;

/** A short mark of a text: the same words always give the same mark (FNV-1a, 32 bits). */
export function voiceMark(text: string): string {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(text.normalize('NFC'))) {
    hash = Math.imul(hash ^ byte, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * The name of a line's take: its key, and what fills its gap when it has one,
 * since each companion's name is recorded apart: `narr.c2.herMolt.nacre`.
 */
export function voiceTakeOf(key: string, params?: Readonly<Record<string, string>>): string {
  const gaps = Object.values(params ?? {}).map((value) =>
    value
      .normalize('NFD')
      .replace(/[^A-Za-z0-9]/g, '')
      .toLowerCase(),
  );
  return [key, ...gaps].join('.');
}

/** The take to play for a line as it now reads, or null when it has none that says it. */
export function voiceFor(
  list: VoiceList,
  lang: string,
  take: string,
  text: string,
): VoiceTake | null {
  const found = list[lang]?.[take];
  return found && found.of === voiceMark(text) ? found : null;
}

/** Where a take's file is, under `public/assets/audio/`. */
export function voiceFile(lang: string, take: string): string {
  return `voice/${lang}/${take}.mp3`;
}

/** What has to be recorded: a take, its words, and how it stands today. */
export interface VoiceNeed {
  lang: string;
  take: string;
  text: string;
  state: 'recorded' | 'changed' | 'missing';
}

/** The lines that are narrated, from the keys of the texts. */
export const NARRATED = /^(narr|fact)\./;

/**
 * Every take the game can ask for, in every language, and how each stands. A
 * text with a gap needs one take for each of `names`.
 */
export function voiceNeeds(
  texts: Readonly<Record<string, Readonly<Record<string, string>>>>,
  list: VoiceList,
  names: readonly string[],
): VoiceNeed[] {
  const needs: VoiceNeed[] = [];
  for (const [lang, lines] of Object.entries(texts)) {
    for (const [key, line] of Object.entries(lines)) {
      if (!NARRATED.test(key)) continue;
      const fills = line.includes('{name}') ? names.map((name) => ({ name })) : [undefined];
      for (const params of fills) {
        const take = voiceTakeOf(key, params);
        const text = params ? line.replace('{name}', params.name) : line;
        const state = voiceFor(list, lang, take, text)
          ? 'recorded'
          : list[lang]?.[take]
            ? 'changed'
            : 'missing';
        needs.push({ lang, take, text, state });
      }
    }
  }
  return needs;
}

/** Takes in the list that no line asks for any more. */
export function voiceLeftOver(list: VoiceList, needs: readonly VoiceNeed[]): string[] {
  const asked = new Set(needs.map(({ lang, take }) => `${lang}/${take}`));
  return Object.entries(list).flatMap(([lang, takes]) =>
    Object.keys(takes)
      .map((take) => `${lang}/${take}`)
      .filter((name) => !asked.has(name)),
  );
}

/** The lines worth fetching when a chapter begins: its own, not yet said in this life. */
export function voiceAhead(
  lines: readonly string[],
  chapter: number,
  said: ReadonlySet<string>,
): string[] {
  return lines.filter((key) => key.startsWith(`narr.c${chapter}.`) && !said.has(key));
}
