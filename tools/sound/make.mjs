/**
 * Makes the sound files from their recordings, by `recipes.mjs` (doc 05):
 *
 *   npm run sound                 make every file
 *   npm run sound -- bell walk    make these
 *   npm run sound -- credits      print the rows of CREDITS.md
 *
 * The recordings and the pieces of music are fetched once and kept in
 * `node_modules/`.
 * Needs ffmpeg.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RECIPES, SOURCES } from './recipes.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const out = join(root, 'public/assets/audio');
const kept = join(root, 'node_modules/.cache/sound');
const RATE = 48000;
/** No file is louder than this. dBFS. */
const PEAK = -3;

function ffmpeg(...args) {
  const ran = spawnSync('ffmpeg', ['-hide_banner', '-nostdin', '-nostats', '-y', ...args], {
    encoding: 'utf8',
    maxBuffer: 1 << 26,
  });
  if (ran.error) throw ran.error;
  if (ran.status !== 0) throw new Error(ran.stderr.slice(-900));
  return ran.stderr;
}

async function recording(id) {
  const path = join(kept, `${id}.mp3`);
  if (existsSync(path)) return path;
  mkdirSync(kept, { recursive: true });
  const { url, user } = SOURCES[id];
  const folder = Math.floor(id / 1000);
  const from = url ?? `https://cdn.freesound.org/previews/${folder}/${id}_${user}-hq.mp3`;
  const response = await fetch(from);
  if (!response.ok) throw new Error(`${from}: ${response.status}`);
  writeFileSync(path, Buffer.from(await response.arrayBuffer()));
  return path;
}

/** The filters that make one layer, from input `n` to the label `l<n>`. */
function layerGraph(layer, n, recipe) {
  const shape = recipe.stereo ? 'stereo' : 'mono';
  const start = `[${n}:a]atrim=start=${layer.from},asetpts=N/SR/TB,${layer.af},aresample=${RATE},aformat=channel_layouts=${shape}`;
  const gain = `volume=${layer.db ?? 0}dB`;
  if (!recipe.loop) {
    const [rise, fall] = layer.shape ?? [0.003, 0.03];
    const delay = Math.round((layer.at ?? 0) * 1000);
    return `${start},atrim=0:${layer.for},afade=t=in:d=${rise},afade=t=out:st=${layer.for - fall}:d=${fall}:curve=exp,adelay=${delay}:all=1,${gain}[l${n}]`;
  }
  // The end of the loop fades into what came just before its start.
  const length = layer.own ?? recipe.loop;
  const cross = Math.min(recipe.cross, length / 4);
  const round = layer.own ? `,aloop=loop=-1:size=${Math.round(length * RATE)}` : '';
  return [
    `${start},atrim=0:${length + cross},asplit[h${n}][t${n}]`,
    `[h${n}]atrim=0:${cross},asetpts=N/SR/TB,afade=t=in:d=${cross}:curve=qsin,adelay=${Math.round((length - cross) * 1000)}:all=1[a${n}]`,
    `[t${n}]atrim=start=${cross},asetpts=N/SR/TB,afade=t=out:st=${length - cross}:d=${cross}:curve=qsin[b${n}]`,
    `[b${n}][a${n}]amix=inputs=2:normalize=0${round},atrim=0:${recipe.loop},${gain}[l${n}]`,
  ].join(';');
}

function loudness(path, loop) {
  const told = ffmpeg('-i', path, '-af', 'ebur128=framelog=quiet,volumedetect', '-f', 'null', '-');
  const found = loop
    ? told.slice(told.lastIndexOf('Summary:')).match(/I:\s+(-?[\d.]+) LUFS/)
    : told.match(/max_volume: (-?[\d.]+) dB/);
  return Number(found?.[1]);
}

async function make(name, work) {
  const recipe = RECIPES[name];
  const inputs = [];
  for (const layer of recipe.layers) inputs.push('-i', await recording(layer.id));
  const layers = recipe.layers.map((layer, n) => layerGraph(layer, n, recipe));
  const labels = recipe.layers.map((_, n) => `[l${n}]`).join('');
  const graph = `${layers.join(';')};${labels}amix=inputs=${recipe.layers.length}:normalize=0[out]`;
  const mixed = join(work, `${name}.wav`);
  ffmpeg(...inputs, '-filter_complex', graph, '-map', '[out]', '-c:a', 'pcm_f32le', mixed);

  const gain = recipe.level - loudness(mixed, recipe.loop);
  if (!Number.isFinite(gain)) throw new Error(`${name}: nothing is heard in it`);
  const level = `volume=${gain.toFixed(2)}dB,alimiter=limit=${(10 ** (PEAK / 20)).toFixed(3)}:level=false:latency=1`;
  const file = join(out, name);
  ffmpeg(
    '-i',
    mixed,
    '-af',
    level,
    '-c:a',
    'libvorbis',
    '-q:a',
    recipe.music ? '1.5' : '3',
    `${file}.ogg`,
  );
  const rate = recipe.music ? '96k' : recipe.stereo ? '112k' : '72k';
  ffmpeg('-i', mixed, '-af', level, '-c:a', 'aac', '-b:a', rate, `${file}.m4a`);
  console.log(`${name}  ${gain.toFixed(1)} dB`);
}

function credits() {
  for (const [name, { layers, loop }] of Object.entries(RECIPES)) {
    const ids = [...new Set(layers.map(({ id }) => id))];
    const all = (of) => ids.map(of).join('; ');
    const filtered = layers.some(({ af }) => af !== 'anull') ? ', filtered' : '';
    const changes = `${ids.length > 1 ? 'Mixed, cut' : 'Cut'}${filtered}${loop ? ', looped' : ''}`;
    const source = all((id) => SOURCES[id].page ?? `freesound.org/s/${id}`);
    const licence = SOURCES[ids[0]].licence ?? 'CC0 1.0';
    console.log(
      `| ${name}.ogg, ${name}.m4a | ${all((id) => SOURCES[id].title)} | ${all((id) => SOURCES[id].by)} | ${source} | ${licence} | ${changes} |`,
    );
  }
}

const asked = process.argv.slice(2);
const unknown = asked.filter((name) => name !== 'credits' && !(name in RECIPES));
if (unknown.length > 0) throw new Error(`no recipe for ${unknown.join(', ')}`);
if (asked[0] === 'credits') credits();
else {
  const work = mkdtempSync(join(tmpdir(), 'sound-'));
  mkdirSync(out, { recursive: true });
  for (const name of asked.length > 0 ? asked : Object.keys(RECIPES)) await make(name, work);
  rmSync(work, { recursive: true });
}
