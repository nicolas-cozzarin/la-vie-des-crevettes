/**
 * Paints the pictures kept as files, from `src/atelier/painted/` (doc 14, "Painted files"):
 *
 *   npm run paint                         paint every picture
 *   npm run paint -- mangrove.mud         paint these
 *
 * Each is painted in a browser, stroke by stroke, and saved in
 * `public/assets/images/`. It is far too slow to do while the game runs, and
 * the same picture comes out every time.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = join(root, 'public/assets/images');
/** How finely a picture is kept, 0 to 1. */
const QUALITY = 0.82;

const server = await createServer({ root, logLevel: 'error', server: { port: 5188 } });
await server.listen();
const base = server.resolvedUrls.local[0];
const browser = await chromium.launch();

async function openPage() {
  const page = await browser.newPage();
  page.on('pageerror', (error) => console.error(error.message));
  // Any page of the project will do: the painters are fetched from it.
  await page.goto(`${base}atelier.html?show=none`);
  return page;
}

try {
  mkdirSync(out, { recursive: true });
  const first = await openPage();
  const all = await first.evaluate(async (from) => {
    const { PAINTED } = await import(/* @vite-ignore */ from);
    return Object.keys(PAINTED);
  }, `${base}src/atelier/painted/mangrove.ts`);
  const asked = process.argv.slice(2);
  const unknown = asked.filter((name) => !all.includes(name));
  if (unknown.length > 0) throw new Error(`No painted picture called ${unknown.join(', ')}`);
  const queue = asked.length > 0 ? [...asked] : [...all];
  const work = async (page) => {
    for (let name = queue.shift(); name; name = queue.shift()) {
      const picture = await page.evaluate(
        async ([from, wanted, quality]) => {
          const { PAINTED } = await import(/* @vite-ignore */ from);
          const { width, height, paint } = PAINTED[wanted];
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          paint(canvas.getContext('2d'), width, height);
          return canvas.toDataURL('image/webp', quality);
        },
        [`${base}src/atelier/painted/mangrove.ts`, name, QUALITY],
      );
      const bytes = Buffer.from(picture.split(',')[1], 'base64');
      writeFileSync(join(out, `${name}.webp`), bytes);
      console.log(`${name}.webp  ${Math.round(bytes.length / 1024)} KB`);
    }
  };
  const hands = Math.min(queue.length, Math.max(1, cpus().length - 1), 4);
  const pages = [first];
  while (pages.length < hands) pages.push(await openPage());
  await Promise.all(pages.map(work));
} finally {
  await browser.close();
  await server.close();
}
