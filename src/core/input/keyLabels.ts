/**
 * What to print for a key. Bindings are stored by physical position, but the
 * player should see the letter printed on their own keyboard.
 */
export interface KeyLabelSources {
  /** Names for keys that have no letter, such as Space. Already translated. */
  named?: Readonly<Record<string, string>>;
  /** From the browser's keyboard layout map, where it exists. */
  layout?: ReadonlyMap<string, string> | null;
  /** Letters seen when the player pressed keys during this or an earlier visit. */
  observed?: ReadonlyMap<string, string> | Readonly<Record<string, string>> | null;
  /** From `guessLayout`, where the browser has no layout map. */
  guessed?: ReadonlyMap<string, string> | null;
}

const ARROWS: Readonly<Record<string, string>> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
};

const US_PUNCTUATION: Readonly<Record<string, string>> = {
  Comma: ',',
  Period: '.',
  Slash: '/',
  Semicolon: ';',
  Quote: "'",
  BracketLeft: '[',
  BracketRight: ']',
  Backslash: '\\',
  Minus: '-',
  Equal: '=',
  Backquote: '`',
  IntlBackslash: '\\',
};

function lookup(
  source: KeyLabelSources['observed'] | KeyLabelSources['layout'],
  code: string,
): string | undefined {
  if (!source) return undefined;
  if (source instanceof Map) return source.get(code);
  return (source as Readonly<Record<string, string>>)[code];
}

/** The US label for a key position. The last resort. */
export function usLabel(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  if (/^Digit\d$/.test(code)) return code.slice(5);
  if (/^Numpad\d$/.test(code)) return `Num ${code.slice(6)}`;
  return US_PUNCTUATION[code] ?? code;
}

/**
 * The letters of the French AZERTY keyboard that differ from the US one, for
 * browsers that cannot tell what is printed on the keys (Firefox and Safari).
 */
const AZERTY: ReadonlyMap<string, string> = new Map([
  ['KeyQ', 'a'],
  ['KeyW', 'z'],
  ['KeyA', 'q'],
  ['KeyZ', 'w'],
  ['KeyM', ','],
  ['Semicolon', 'm'],
  ['Comma', ';'],
  ['Period', ':'],
  ['Slash', '!'],
]);

/** The keys that tell AZERTY from QWERTY as soon as one of them is pressed. */
const TELLING = ['KeyQ', 'KeyW', 'KeyA', 'KeyZ'];

/**
 * The layout to go by when the browser has none to give: AZERTY if a key
 * already pressed says so, or, before that, if the browser is in the French
 * of France or Belgium (Canada and Switzerland have other keyboards). Null
 * leaves the US letters (doc 03; T160).
 */
export function guessLayout(
  languages: readonly string[],
  observed: Readonly<Record<string, string>>,
): ReadonlyMap<string, string> | null {
  for (const code of TELLING) {
    const seen = observed[code]?.toLowerCase();
    if (seen !== undefined && seen.trim() !== '') return seen === AZERTY.get(code) ? AZERTY : null;
  }
  const first = languages[0]?.toLowerCase() ?? '';
  return first === 'fr' || first === 'fr-fr' || first === 'fr-be' ? AZERTY : null;
}

export function keyLabel(code: string | null, sources: KeyLabelSources = {}): string {
  if (code === null) return '';
  const arrow = ARROWS[code];
  if (arrow) return arrow;
  const named = sources.named?.[code];
  if (named) return named;
  const letter =
    lookup(sources.layout, code) ?? lookup(sources.observed, code) ?? lookup(sources.guessed, code);
  if (letter && letter.trim() !== '') return letter.toUpperCase();
  return usLabel(code);
}
