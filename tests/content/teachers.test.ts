import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { LANGS } from '../../src/core/i18n';
import { CARDS } from '../../src/data/journal';
import {
  FACT_GROUPS,
  LESSONS,
  SOURCE_LINKS,
  TEACHERS_FILE,
  TEACHERS_FROM,
  type TeachersLang,
  UNLINKED,
} from '../../src/data/teachers';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';
import { teachersPage, typeset } from '../../src/teachers/page';

/** The page for teachers (D56): the same facts as the carnet, in both languages, each with its source. */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const PAGE_LANGS = Object.keys(TEACHERS_FILE) as TeachersLang[];
const locales: Record<TeachersLang, Record<string, string>> = { fr, en };
const facts = FACT_GROUPS.flatMap((group) => group.cards);
const cardOf = (id: string) => CARDS.find((card) => card.id === id);
/** The page's words alone, as a reader sees them. */
const read = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');

describe('the page for teachers', () => {
  it('has as many questions as its title says, each once, and only released cards', () => {
    expect(facts).toHaveLength(12);
    expect(new Set(facts.map(({ id }) => id)).size).toBe(12);
    for (const { id } of facts) expect(cardOf(id)?.released, id).toBe(true);
  });

  it('has lessons as long as their title says', () => {
    for (const lesson of LESSONS) {
      expect(
        lesson.parts.reduce((sum, part) => sum + part.minutes, 0),
        lesson.id,
      ).toBe(55);
    }
  });

  it('has a link for each source, or names it as having none', () => {
    const cited = new Set(facts.flatMap(({ id }) => cardOf(id)?.sources ?? []));
    for (const key of cited) {
      expect(key in SOURCE_LINKS || UNLINKED.includes(key), `${key} has no address`).toBe(true);
    }
    for (const [key, link] of Object.entries(SOURCE_LINKS)) {
      expect(cited.has(key), `${key} is not cited on the page`).toBe(true);
      expect(link, key).toMatch(/^https:\/\/\S+$/);
    }
  });

  it.each(PAGE_LANGS)('in %s, says what the carnet says, with every text it has', (lang) => {
    const { head, body } = teachersPage(lang);
    const words = read(body);
    const texts = locales[lang];
    for (const { id, place } of facts) {
      for (const key of [`card.${id}.question`, `card.${id}.text`, `name.place.${place}`]) {
        expect(words, key).toContain(read(typeset(texts[key] ?? key, lang)));
      }
      for (const key of cardOf(id)?.sources ?? []) {
        expect(words, key).toContain(read(typeset(texts[`source.${key}`] ?? key, lang)));
      }
    }
    // Every text written for the page is on it, but for the names put into it.
    for (const [key, text] of Object.entries(texts)) {
      if (!key.startsWith('teach.') || text.includes('{')) continue;
      expect(read(`${head} ${head.match(/content="[^"]*"/g)?.join(' ')} ${body}`), key).toContain(
        read(typeset(text, lang)),
      );
    }
    expect(words).not.toMatch(/[{}]|teach\.|undefined/);
  });

  it.each(PAGE_LANGS)('in %s, has its file, which leads to the other language', (lang) => {
    const file = join(root, TEACHERS_FILE[lang]);
    expect(existsSync(file)).toBe(true);
    const shell = readFileSync(file, 'utf8');
    expect(shell).toContain(`<html lang="${lang}">`);
    expect(shell).toContain('<!--teachers:head-->');
    expect(shell).toContain('<!--teachers:body-->');
    const other = lang === 'fr' ? 'en' : 'fr';
    expect(teachersPage(lang).body).toContain(`href="./${TEACHERS_FILE[other]}"`);
  });

  it('opens from every language the game has, and in Spanish says which it is in', () => {
    for (const lang of LANGS) expect(PAGE_LANGS).toContain(TEACHERS_FROM[lang]);
    expect(TEACHERS_FROM.es).toBe('en');
    expect(es['teach.title']).toContain('en inglés');
  });

  it('sets quotes and spaces as each language does', () => {
    expect(typeset('"Two lives" & the shrimp\'s <b>', 'en')).toBe(
      '\u201cTwo lives\u201d &amp; the shrimp\u2019s &lt;b&gt;',
    );
    expect(typeset('28 % ? Oui : 1 736', 'fr')).toBe('28\u00a0%\u00a0? Oui\u00a0: 1\u00a0736');
  });
});
