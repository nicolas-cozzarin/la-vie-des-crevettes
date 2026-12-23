import { Translator } from '../core/i18n';
import { CARDS } from '../data/journal';
import {
  BEFORE,
  FACT_GROUPS,
  FARM_ADDRESS,
  GLANCE,
  LESSONS,
  SEEN,
  SOURCE_LINKS,
  TALK,
  TEACHERS_FILE,
  type TeachersLang,
  TRUE_OR_MADE_UP,
} from '../data/teachers';
import en from '../locales/en.json';
import fr from '../locales/fr.json';

/**
 * The page for teachers (D56, T280), written as plain HTML when the game is
 * built: `vite.config.ts` puts it into `enseignants.html` and `teachers.html`.
 * The page runs no script, so it opens at once, prints, and can be read by
 * anything that reads a page.
 */

const HOME = 'https://nicolas-cozzarin.github.io/la-vie-des-crevettes/';
/** The words are written with straight quotes, as in the game, and set with curly ones. */
const NBSP = '\u00a0';

/** Text made safe inside HTML, with the quotes and spaces of its language. */
export function typeset(text: string, lang: TeachersLang): string {
  let set = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"([^"]*)"/g, '\u201c$1\u201d')
    .replace(/'/g, '\u2019')
    // A number stays with its unit.
    .replace(/(\d) (?=\d{3}|min\b|°C|%)/g, `$1${NBSP}`);
  if (lang === 'fr') {
    set = set.replace(/ (?=[?:;»])/g, NBSP).replace(/« /g, `«${NBSP}`);
  }
  return set;
}

/** In French, a verb and the word tied to it by a hyphen ("trouve-t-elle") stay on one line. */
const TIED = /\p{L}+-(?:t-)?(?:ce|elles?|ils?|tu|l\u00e0)(?!\p{L})/gu;

/** What goes into a page's `<head>`, and into its `<body>`. */
export interface TeachersPage {
  head: string;
  body: string;
}

export function teachersPage(lang: TeachersLang): TeachersPage {
  const words = new Translator({ fr, en }, lang);
  /** Between two sources: French puts a space before the semicolon. */
  const between = lang === 'fr' ? `${NBSP}; ` : '; ';
  // The names the game gives to what the page speaks of.
  const names = {
    about: words.t('title.menu.about'),
    gentle: words.t('settings.gentle'),
    lives: words.t('journal.tab.lives'),
    names: words.t('settings.nameFeelings'),
    otherLife: words.t('title.otherLife'),
    settings: words.t('title.menu.settings'),
    startOver: words.t('settings.startOver'),
  };
  /** A text for the head or an attribute, where no tag may stand. */
  const plain = (key: string, params: Record<string, string | number> = {}) => {
    if (!words.has(key)) throw new Error(`The page for teachers has no text "${key}"`);
    return typeset(words.t(key, { ...names, ...params }), lang);
  };
  const raw = (key: string, params?: Record<string, string | number>) =>
    plain(key, params).replace(TIED, '<span class="tied">$&</span>');
  const other: TeachersLang = lang === 'fr' ? 'en' : 'fr';

  const list = (name: string, lines: readonly string[], tag: 'ul' | 'ol' = 'ul') => `
      <section>
        <h2>${raw(`teach.${name}`)}</h2>
        <${tag}>
          ${lines.map((line) => `<li>${raw(`teach.${name}.${line}`)}</li>`).join('\n          ')}
        </${tag}>
      </section>`;

  const source = (key: string) => {
    const name = raw(`source.${key}`);
    const link = SOURCE_LINKS[key];
    return link ? `<a href="${link}">${name}</a>` : name;
  };

  const fact = ({ id, place }: { id: string; place: string }) => {
    const card = CARDS.find((one) => one.id === id);
    if (!card?.released) throw new Error(`The page for teachers has no card "${id}"`);
    return `
          <article>
            <h4>${raw(`card.${id}.question`)}</h4>
            <p>${raw(`card.${id}.text`)}</p>
            <p class="small">${raw('teach.facts.place', { place: words.t(`name.place.${place}`) })}<br />
              ${raw('journal.source', { source: '{source}' }).replace('{source}', card.sources.map(source).join(between))}</p>
          </article>`;
  };

  const title = `${plain('teach.title')} · ${plain('title.name')}`;
  const description = plain('teach.description');
  const head = `<title>${title}</title>
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${HOME}${TEACHERS_FILE[lang]}" />
    <link rel="alternate" hreflang="fr" href="${HOME}${TEACHERS_FILE.fr}" />
    <link rel="alternate" hreflang="en" href="${HOME}${TEACHERS_FILE.en}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${HOME}${TEACHERS_FILE[lang]}" />
    <meta property="og:image" content="${HOME}link.jpg" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:locale" content="${lang === 'fr' ? 'fr_FR' : 'en_US'}" />
    <meta name="twitter:card" content="summary_large_image" />`;

  const body = `<main>
      <header>
        <p class="lang"><a href="./${TEACHERS_FILE[other]}" hreflang="${other}" lang="${other}">${raw('teach.otherLang')}</a></p>
        <img src="./link.jpg" width="1200" height="630" alt="${plain('title.name')}" />
        <p class="paper">${raw('title.name')}</p>
        <h1>${raw('teach.title')}</h1>
        <p class="lead">${raw('teach.intro')}</p>
        <p>${raw('teach.aim')}</p>
        <p class="open">
          <a class="play" href="./">${raw('teach.play')}</a><span class="paper">${HOME}</span>
          <a href="./${FARM_ADDRESS}">${raw('teach.farm')}</a><span class="paper">${HOME}${FARM_ADDRESS}</span>
        </p>
      </header>
      <section>
        <h2>${raw('teach.glance')}</h2>
        <dl>
          ${GLANCE.map((id) => `<div><dt>${raw(`teach.${id}.name`)}</dt><dd>${raw(`teach.${id}.text`)}</dd></div>`).join('\n          ')}
        </dl>
      </section>${list('before', BEFORE)}${list('see', SEEN)}${list('true', TRUE_OR_MADE_UP)}
      <section>
        <h2>${raw('teach.lessons')}</h2>
        <div class="lessons">${LESSONS.map(
          (lesson, index) => `
          <div>
            <h3>${index + 1}. ${raw(`teach.${lesson.id}`)}</h3>
            <dl>
              ${lesson.parts
                .map(
                  ({ id, minutes }) =>
                    `<div><dt>${raw('teach.minutes', { n: minutes })}</dt><dd>${raw(`teach.${lesson.id}.${id}`)}</dd></div>`,
                )
                .join('\n              ')}
            </dl>
          </div>`,
        ).join('')}
        </div>
      </section>${list('talk', TALK, 'ol')}
      <section class="facts">
        <h2>${raw('teach.facts')}</h2>
        <p>${raw('teach.facts.intro')}</p>${FACT_GROUPS.map(
          (group) => `
        <h3>${raw(group.title)}</h3>
        <div class="cards">${group.cards.map(fact).join('')}
        </div>`,
        ).join('')}
        <p>${raw('teach.sources')}</p>
      </section>
    </main>`;

  return { head, body };
}
