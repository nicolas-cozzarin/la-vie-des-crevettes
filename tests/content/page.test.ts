import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';

/** The page the game stands on: what a tab and a shared link show of it (T161). */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const page = readFileSync(join(root, 'index.html'), 'utf8').replace(/\s+/g, ' ');
const HOME = 'https://nicolas-cozzarin.github.io/la-vie-des-crevettes/';

describe('the page', () => {
  it('shows a picture beside a shared link, and the file is there', () => {
    const picture = /property="og:image" content="([^"]+)"/.exec(page)?.[1] ?? '';
    expect(picture.startsWith(HOME)).toBe(true);
    expect(existsSync(join(root, 'public', picture.slice(HOME.length)))).toBe(true);
  });

  it('has an icon for its tab, and the file is there', () => {
    const icon = /rel="icon"[^>]*href="%BASE_URL%([^"]+)"/.exec(page)?.[1] ?? '';
    expect(icon).not.toBe('');
    expect(existsSync(join(root, 'public', icon))).toBe(true);
  });

  it('names and describes the game as the title screen does', () => {
    expect(page).toContain(`property="og:title" content="${fr['title.name']}"`);
    expect(page).toContain(`${fr['title.tagline']}.`);
    expect(page).toContain(`${en['title.tagline']}.`);
    expect(page).toContain(`${es['title.tagline']}.`);
  });
});
