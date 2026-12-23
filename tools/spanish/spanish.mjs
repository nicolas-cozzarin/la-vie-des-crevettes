/**
 * Keeps the Spanish in step with the other two languages (doc 20). Run it as:
 *
 *   npm run spanish                      the lines to write, or to look at again
 *   npm run spanish -- done <key ...>    these lines say what the others now say
 *   npm run spanish -- done all          every line does
 *
 * `written-from.json` holds, for each Spanish line, a mark of the English and
 * the French it was written from. When either changes, the mark no longer
 * matches, and `spanish.test.ts` names the line.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceMark } from '../../src/core/audio/voice.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const marksPath = join(root, 'tools/spanish/written-from.json');
const read = (path) => JSON.parse(readFileSync(join(root, path), 'utf8'));

const [en, fr, es] = ['en', 'fr', 'es'].map((lang) => read(`src/locales/${lang}.json`));
const marks = read('tools/spanish/written-from.json');
const markOf = (key) => voiceMark(`${en[key]}\n${fr[key]}`);

/** The page for teachers is in French and English; only its button is in Spanish (T338). */
const wanted = Object.keys(en).filter((key) => !key.startsWith('teach.') || key in es);
const missing = wanted.filter((key) => !(key in es));
const changed = wanted.filter((key) => key in es && marks[key] !== markOf(key));

function show(title, keys) {
  if (keys.length === 0) return;
  console.log(`${title}: ${keys.length}`);
  for (const key of keys) {
    console.log(`  ${key}\n    en  ${en[key]}\n    fr  ${fr[key]}`);
    if (key in es) console.log(`    es  ${es[key]}`);
  }
}

const [command = 'status', ...keys] = process.argv.slice(2);
if (command === 'status') {
  show('to write in src/locales/es.json', missing);
  show('changed since the Spanish was written', changed);
  for (const key of Object.keys(es)) if (!(key in en)) console.log(`no line asks for  ${key}`);
  if (missing.length + changed.length === 0) console.log('The Spanish is in step.');
} else if (command === 'done' && keys.length > 0) {
  const unknown = keys.filter((key) => key !== 'all' && !(key in es && key in en));
  if (unknown.length > 0) throw new Error(`Not in es.json and en.json: ${unknown.join(', ')}`);
  const done = new Set(keys.includes('all') ? Object.keys(es) : keys);
  const next = Object.keys(en)
    .filter((key) => key in es && (done.has(key) || key in marks))
    .map((key) => [key, done.has(key) ? markOf(key) : marks[key]]);
  writeFileSync(marksPath, `${JSON.stringify(Object.fromEntries(next), null, 2)}\n`);
  console.log(`${done.size} lines marked as in step`);
} else {
  console.error('Use: npm run spanish [-- done <key ...|all>]');
  process.exitCode = 1;
}
