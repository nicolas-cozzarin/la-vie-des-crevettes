/**
 * The narrator's recordings (doc 05, "Voice"). Run it as:
 *
 *   npm run voice                       what is recorded, changed or missing
 *   npm run voice -- list fr            the lines to record in a language, as JSON
 *   npm run voice -- add fr <folder>    take in a folder of recordings
 *   npm run voice -- prune              drop the recordings no line asks for
 *
 * A folder to take in holds one sound file for each line, named by its take:
 * `narr.c1.arrive.wav`. `npm run voice` prints the names. Needs ffmpeg.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { voiceFile, voiceLeftOver, voiceMark, voiceNeeds } from '../../src/core/audio/voice.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const listPath = join(root, 'src/data/voice.json');
const audio = join(root, 'public/assets/audio');
const read = (path) => JSON.parse(readFileSync(path, 'utf8'));

/** Every recording is as loud as the others: LUFS, and the highest peak in dBFS. */
const LOUD = { level: -19, peak: -3 };
/** Quieter than this at either end is not speech. dB. */
const SILENCE = -50;

const texts = {
  en: read(join(root, 'src/locales/en.json')),
  fr: read(join(root, 'src/locales/fr.json')),
  es: read(join(root, 'src/locales/es.json')),
};
const spoken = read(join(root, 'tools/voice/spoken.json'));
/** Lines whose words are not settled, and why: they are not recorded yet, and show as text alone. */
const waiting = read(join(root, 'tools/voice/waiting.json'));
const names = Object.entries(texts.en)
  .filter(([key]) => /^companion\.\w+\.name$/.test(key))
  .map(([, name]) => name);
const list = read(listPath);
const needs = () => voiceNeeds(texts, list, names);

/** A line as it is said: its numbers in words, by `spoken.json`. */
function sayFor({ lang, text }) {
  // French writes a number with spaces that do not break the line.
  let say = text.replace(/[\u00a0\u202f]/g, ' ');
  const words = Object.entries(spoken[lang] ?? {}).sort(([a], [b]) => b.length - a.length);
  for (const [written, said] of words) {
    const digits = /\d/.test(written);
    const at = written.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    say = say.replace(new RegExp(digits ? `(?<!\\d)${at}(?!\\d)` : at, 'g'), said);
  }
  return say;
}

function save() {
  const sorted = Object.fromEntries(
    Object.keys(texts).map((lang) => [
      lang,
      Object.fromEntries(Object.entries(list[lang] ?? {}).sort(([a], [b]) => (a < b ? -1 : 1))),
    ]),
  );
  writeFileSync(listPath, `${JSON.stringify(sorted, null, 2)}\n`);
}

function status() {
  for (const lang of Object.keys(texts)) {
    const all = needs().filter((need) => need.lang === lang);
    const of = (state) => all.filter((need) => need.state === state);
    console.log(`${lang}: ${of('recorded').length} of ${all.length} lines recorded`);
    for (const state of ['changed', 'missing']) {
      for (const { take, text } of of(state)) {
        const why = waiting[take] ? `waits, ${waiting[take]}` : state;
        console.log(`  ${why}  ${take}  ${text}`);
      }
    }
    for (const need of all) {
      if (/[\d%]/.test(sayFor(need))) {
        console.log(`  a number not in tools/voice/spoken.json  ${need.take}  ${need.text}`);
      }
    }
  }
  for (const name of voiceLeftOver(list, needs())) console.log(`no line asks for  ${name}`);
}

/** The lines still to record, with what to say: what `speak.py` and a person at a microphone read. */
function toRecord(lang) {
  const open = needs().filter(
    (need) => need.lang === lang && need.state !== 'recorded' && !waiting[need.take],
  );
  const lines = open.map((need) => ({ take: need.take, say: sayFor(need) }));
  console.log(JSON.stringify(lines, null, 2));
}

function ffmpeg(...args) {
  const ran = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-y', ...args], {
    encoding: 'utf8',
  });
  if (ran.error) throw ran.error;
  if (ran.status !== 0) throw new Error(ran.stderr.slice(-600));
  return ran.stderr;
}

/** Trim the silence at both ends, bring it to the common loudness, and pack it. */
function pack(from, to) {
  const edge = `silenceremove=start_periods=1:start_threshold=${SILENCE}dB:start_silence=0.05`;
  const trim = `${edge},areverse,${edge.replace('0.05', '0.2')},afade=t=in:d=0.12,areverse,afade=t=in:d=0.02`;
  const heard = ffmpeg('-i', from, '-af', `${trim},loudnorm=print_format=json`, '-f', 'null', '-');
  const loud = Number(JSON.parse(heard.slice(heard.lastIndexOf('{'))).input_i);
  if (!Number.isFinite(loud)) throw new Error(`${from}: nothing is heard in it`);
  const limit = 10 ** (LOUD.peak / 20);
  const level = `volume=${(LOUD.level - loud).toFixed(2)}dB,alimiter=limit=${limit.toFixed(3)}:level=false`;
  ffmpeg('-i', from, '-af', `${trim},${level}`, '-ac', '1', '-ar', '44100', '-b:a', '64k', to);
  const length = execFileSync('ffprobe', [
    ...['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0'],
    to,
  ]);
  return Math.round(Number(length) * 100) / 100;
}

function add(lang, folder) {
  const byTake = new Map(
    needs()
      .filter((need) => need.lang === lang)
      .map((need) => [need.take, need]),
  );
  list[lang] ??= {};
  let taken = 0;
  for (const name of readdirSync(folder).sort()) {
    if (!/\.(wav|flac|mp3|m4a|ogg)$/i.test(name)) continue;
    const take = name.slice(0, -extname(name).length);
    const need = byTake.get(take);
    if (!need) {
      console.log(`left out, no line has this name: ${name}`);
      continue;
    }
    const to = join(audio, voiceFile(lang, take));
    mkdirSync(dirname(to), { recursive: true });
    list[lang][take] = { of: voiceMark(need.text), seconds: pack(join(folder, name), to) };
    taken += 1;
  }
  save();
  console.log(`${taken} recordings taken in`);
}

function prune() {
  for (const name of voiceLeftOver(list, needs())) {
    const [lang, take] = name.split('/');
    delete list[lang][take];
    const file = join(audio, voiceFile(lang, take));
    if (existsSync(file)) rmSync(file);
    console.log(`dropped ${name}`);
  }
  save();
}

const [command = 'status', lang, folder] = process.argv.slice(2);
const known = lang in texts;
if (command === 'status') status();
else if (command === 'list' && known) toRecord(lang);
else if (command === 'add' && known && folder) add(lang, resolve(folder));
else if (command === 'prune') prune();
else {
  console.error('Use: npm run voice [-- list <en|fr|es> | add <en|fr|es> <folder> | prune]');
  process.exitCode = 1;
}
