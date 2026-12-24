import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { PAINTERS } from '../../src/art/painters';
import { FOOD_KINDS } from '../../src/core/world/kinds';
import { ACHIEVEMENTS } from '../../src/data/achievements';
import { AREAS } from '../../src/data/areas/index';
import { CHALLENGES, CHALLENGE_TARGETS, CHAPTERS } from '../../src/data/challenges';
import { DISCOVERIES, DISCOVERY_IDS } from '../../src/data/discoveries';
import { DRIFT_AREA } from '../../src/data/drift';
import { CARDS, SOURCES } from '../../src/data/journal';
import { BODY_PARTS } from '../../src/data/body';
import { FIELD_NOTES, NOTE_GROUPS } from '../../src/data/fieldNotes';
import { NOTE_IDS } from '../../src/core/journal/fieldNotes';
import { ONE_LIFE } from '../../src/core/progress/life';
import type { Condition } from '../../src/core/progress/Progress';
import { BODY_LAYERS } from '../../src/art/painters/body';
import { NARRATION_LINES, STORY_STEPS } from '../../src/data/story';
import en from '../../src/locales/en.json';
import fr from '../../src/locales/fr.json';

/** The goals and the journal, held against doc 12, doc 07 and the locales. */

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (path: string) => readFileSync(join(root, path), 'utf8');
const english: Record<string, string> = en;
const french: Record<string, string> = fr;

/** The rows of a table in a section of a doc, as cells. */
function table(doc: string, heading: string): string[][] {
  const lines = read(doc).split('\n');
  const start = lines.findIndex((line) => line.trim() === heading);
  if (start < 0) throw new Error(`No section ${heading} in ${doc}`);
  const rows: string[][] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('#')) break;
    if (!line.startsWith('| ') || line.startsWith('|--')) continue;
    rows.push(
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  }
  return rows.slice(1);
}

const both = (key: string) => {
  expect(english[key], `${key} in English`).toBeTruthy();
  expect(french[key], `${key} in French`).toBeTruthy();
};

describe('challenges', () => {
  it('each have a type icon', () => {
    for (const challenge of CHALLENGES) {
      expect(PAINTERS[`icon.type.${challenge.type}`], challenge.id).toBeDefined();
    }
  });

  const rows = table('docs/12-goals-and-journal.md', '## Challenges');

  it('are the ones of doc 12, with the same chapter and target', () => {
    const doc = rows.map((row) => ({
      id: (row[0] ?? '').replaceAll('`', ''),
      chapter: Number(row[1]),
      target: Number(row[5]),
    }));
    const built = CHALLENGES.map(({ id, chapter, target }) => ({ id, chapter, target }));
    expect(built).toEqual(doc);
  });

  it('each have a name and a sentence in both languages', () => {
    for (const challenge of CHALLENGES) {
      both(`challenge.${challenge.id}.name`);
      both(`challenge.${challenge.id}.what`);
    }
  });

  it('lead a pinned ribbon only to something an area has', () => {
    for (const [id, target] of Object.entries(CHALLENGE_TARGETS)) {
      expect(CHALLENGES.some((one) => one.id === id)).toBe(true);
      if (!target) continue;
      const found = Object.values(AREAS).some((area) =>
        'discovery' in target
          ? [...(area.landmarks ?? []), ...(area.cover ?? []), ...(area.zones ?? [])].some(
              (thing) => thing.discovery === target.discovery,
            )
          : (area.creatures ?? []).some((creature) => creature.kind === target.creature),
      );
      expect(found, id).toBe(true);
    }
  });
});

describe('achievements', () => {
  const rows = table('docs/12-goals-and-journal.md', '## Achievements');

  it('are the ones of doc 12, in its order', () => {
    expect(ACHIEVEMENTS.map((one) => one.id)).toEqual(
      rows.map((row) => (row[0] ?? '').replaceAll('`', '')),
    );
  });

  it('each have a name, a way to earn it, and a stamp', () => {
    for (const achievement of ACHIEVEMENTS) {
      both(`ach.${achievement.id}.name`);
      both(`ach.${achievement.id}.how`);
      expect(PAINTERS[`icon.ach.${achievement.id}`], achievement.id).toBeDefined();
    }
  });
});

describe('the notes under discoveries (T165)', () => {
  const noted = DISCOVERIES.filter((one) => one.note);

  it('each have their text in both languages, and no text is left without its entry', () => {
    expect(noted.length).toBeGreaterThan(0);
    for (const one of noted) both(`note.${one.id}`);
    const texts = Object.keys(english).filter((key) => key.startsWith('note.'));
    expect(texts.sort()).toEqual(noted.map((one) => `note.${one.id}`).sort());
  });

  it('each rest on a source that was read, or read about', () => {
    for (const one of noted) {
      expect(one.note?.length, one.id).toBeGreaterThan(0);
      for (const key of one.note ?? []) {
        expect(SOURCES[key], `${one.id}: ${key}`).toBeDefined();
        expect(SOURCES[key], `${one.id}: ${key}`).not.toBe('memory');
      }
    }
  });

  it('are the ones doc 11 lists', () => {
    const rows = table('docs/11-world-catalogue.md', '## Every discovery');
    for (const row of rows) {
      const id = (row[0] ?? '').replaceAll('`', '');
      if (!DISCOVERY_IDS.includes(id)) continue;
      expect(row[4] === 'Yes', id).toBe(noted.some((one) => one.id === id));
    }
  });
});

describe('the cards of What shrimp feel', () => {
  const sources07 = table('docs/07-science-and-message.md', '## Sources').map((row) => row[0]);
  const sources18 = table('docs/18-learning-by-playing.md', '## Sources').map((row) => row[0]);

  it('each have a title and a text in both languages', () => {
    for (const card of CARDS) {
      both(`card.${card.id}.name`);
      both(`card.${card.id}.text`);
    }
  });

  it('cite sources that doc 07 or doc 18 lists, each with its line', () => {
    for (const key of Object.keys(SOURCES)) {
      expect([...sources07, ...sources18], key).toContain(key);
      both(`source.${key}`);
    }
    for (const card of CARDS) {
      for (const key of card.sources) expect(SOURCES[key], `${card.id}: ${key}`).toBeDefined();
    }
  });

  it('are released when every source has been read, or when the author released them (D48)', () => {
    for (const card of CARDS.filter((one) => one.released)) {
      expect(card.sources.length, card.id).toBeGreaterThan(0);
      for (const key of card.sources) {
        // Released by the author: each source is at least read about, never from memory.
        if (card.byAuthor) expect(SOURCES[key], `${card.id}: ${key}`).not.toBe('memory');
        else expect(SOURCES[key], `${card.id}: ${key}`).toBe('read');
      }
    }
    // The author released every card on 2026-11-28 (D48). Those not read in full say so.
    expect(CARDS.filter((one) => !one.released).map((one) => one.id)).toEqual([]);
    expect(CARDS.filter((one) => one.byAuthor).map((one) => one.id)).toEqual(['balance']);
  });

  it('each have a fact, said short by the narrator when the card comes (D48)', () => {
    for (const card of CARDS) {
      const key = `fact.${card.id}`;
      both(key);
      // The shell's alone begins at once: a line has just told what brings it (T328).
      const told = card.id === 'molt' ? { told: true } : {};
      expect(NARRATION_LINES[key], key).toEqual({ must: true, yields: true, ...told });
      const words = (en as Record<string, string>)[key]?.split(/\s+/).length ?? 0;
      expect(words, key).toBeLessThanOrEqual(18);
      // A fact is said plainly: no "in a study" (the author, 2026-11-28).
      expect((en as Record<string, string>)[key], key).not.toMatch(/stud(y|ies)|researchers/i);
      expect((en as Record<string, string>)[`card.${card.id}.text`], card.id).not.toMatch(
        /in a \d{4} study|researchers|according to|by one estimate/i,
      );
      expect((fr as Record<string, string>)[`card.${card.id}.text`], card.id).not.toMatch(
        /dans une étude|chercheurs|selon une estimation|selon rethink/i,
      );
    }
  });

  it('each ask a question in pencil until found, about shrimp and never to the player (T129)', () => {
    const toPlayer = new Set(['tu', 'toi', 'ton', 'ta', 'tes', 'te', 'vous', 'votre', 'vos']);
    for (const card of CARDS) {
      const key = `card.${card.id}.question`;
      both(key);
      expect(english[key], key).toMatch(/\?$/);
      expect(english[key], key).not.toMatch(/\byou(r|rs|rself)?\b/i);
      // A no-break space keeps the French question mark on the line of its last word.
      expect(french[key], key).toMatch(/[^\s]\u00a0\?$/);
      const words = (french[key] ?? '').toLowerCase().split(/[\s\u00a0'’,.?-]+/);
      expect(
        words.filter((word) => toPlayer.has(word)),
        key,
      ).toEqual([]);
    }
    // Doc 18's questions, for the cards that are built, are the ones the game shows.
    for (const [cell, question] of table('docs/18-learning-by-playing.md', '### Questions')) {
      const id = (cell ?? '').replaceAll('`', '');
      if (CARDS.some((card) => `card.${card.id}` === id)) {
        expect(english[`${id}.question`], id).toBe(question);
      }
    }
  });

  it('are the cards of doc 12 that are built, with no other', () => {
    const doc12 = table(
      'docs/12-goals-and-journal.md',
      '## Journal cards and what unlocks them',
    ).map((row) => (row[0] ?? '').replaceAll('`', '').replace(/^card\./, ''));
    for (const id of doc12) expect(CARDS.map((card) => card.id)).toContain(id);
    const doc18 = read('docs/18-learning-by-playing.md');
    for (const card of CARDS) {
      if (doc12.includes(card.id)) continue;
      expect(doc18, card.id).toContain(`\`card.${card.id}\``);
    }
  });
});

/** Every count a condition reads, as `stat` or `distinct` prefix. */
function countsOf(when: Condition): string[] {
  if ('all' in when) return when.all.flatMap(countsOf);
  if ('any' in when) return when.any.flatMap(countsOf);
  const count = when.count;
  if ('stat' in count) return [count.stat];
  if ('distinct' in count) return [count.distinct];
  return [];
}

const ofOneLife = (stat: string) =>
  ONE_LIFE.some((one) => (one.endsWith('.') ? stat.startsWith(one) : stat === one));

describe('What shrimp do (T130)', () => {
  it('lists every behaviour the game can see, once, in a group with a name', () => {
    expect(FIELD_NOTES.map((one) => one.id).sort()).toEqual([...NOTE_IDS].sort());
    for (const group of NOTE_GROUPS) {
      both(`do.group.${group}`);
      expect(
        FIELD_NOTES.some((one) => one.group === group),
        group,
      ).toBe(true);
    }
  });

  it('gives each entry a name in both languages and a figure', () => {
    for (const one of FIELD_NOTES) {
      both(`do.${one.id}`);
      expect(PAINTERS[`icon.do.${one.id}`], one.id).toBeDefined();
    }
  });

  it('inks an entry only from counts that a new life keeps', () => {
    for (const one of FIELD_NOTES) {
      for (const stat of countsOf(one.when))
        expect(ofOneLife(stat), `${one.id}: ${stat}`).toBe(false);
    }
  });

  it('points only to cards that exist', () => {
    for (const one of FIELD_NOTES.filter((entry) => entry.card)) {
      expect(
        CARDS.map((card) => card.id),
        one.id,
      ).toContain(one.card);
    }
  });
});

describe('Your body (T131)', () => {
  it('has the fifteen parts of doc 18, each with a layer of the drawing', () => {
    expect(BODY_PARTS).toHaveLength(15);
    for (const part of BODY_PARTS) {
      expect(PAINTERS[`body.${part.id}`], part.id).toBeDefined();
      expect(BODY_LAYERS[part.id], part.id).toBeDefined();
    }
  });

  it('gives each part a name, a note and how it was used, in both languages', () => {
    for (const part of BODY_PARTS) {
      both(`body.${part.id}.name`);
      both(`body.${part.id}.note`);
      both(`body.${part.id}.how`);
    }
  });

  it('says each note with a source that has been read (rule 4)', () => {
    for (const part of BODY_PARTS) {
      expect(part.sources.length, part.id).toBeGreaterThan(0);
      for (const key of part.sources) {
        expect(SOURCES[key], `${part.id}: ${key}`).toBe('read');
        both(`source.${key}`);
      }
    }
  });

  it('inks a part only from counts that a new life keeps, and points only to cards that exist', () => {
    for (const part of BODY_PARTS) {
      for (const stat of countsOf(part.when))
        expect(ofOneLife(stat), `${part.id}: ${stat}`).toBe(false);
      if (part.card)
        expect(
          CARDS.map((card) => card.id),
          part.id,
        ).toContain(part.card);
    }
  });
});

describe('discoveries', () => {
  it('each have a name in both languages, and a picture that exists', () => {
    for (const entry of DISCOVERIES) {
      both(`name.${entry.id}`);
      if (entry.image) expect(PAINTERS[entry.image], entry.id).toBeDefined();
    }
    expect(new Set(DISCOVERY_IDS).size).toBe(DISCOVERY_IDS.length);
  });

  it('list everything an area, the Drift or a food can make found', () => {
    const found = new Set<string>(['place.drift', 'drift.copepod', 'drift.bell']);
    for (const food of FOOD_KINDS) found.add(`food.${food}`);
    for (const area of Object.values(AREAS)) {
      found.add(`place.${area.id}`);
      for (const creature of area.creatures ?? []) found.add(`creature.${creature.kind}`);
      for (const thing of [
        ...area.obstacles,
        ...(area.landmarks ?? []),
        ...(area.cover ?? []),
        ...(area.zones ?? []),
      ]) {
        if (thing.discovery) found.add(thing.discovery);
      }
      if (area.pond?.discovery) found.add(area.pond.discovery);
    }
    expect(DRIFT_AREA.id).toBe('drift');
    for (const id of found) expect(DISCOVERY_IDS, id).toContain(id);
  });
});

describe('chapters', () => {
  it('end with steps of doc 12', () => {
    const steps = table('docs/12-goals-and-journal.md', '## Story steps').map((row) =>
      (row[0] ?? '').replaceAll('`', ''),
    );
    for (const chapter of CHAPTERS) expect(steps, chapter.area).toContain(chapter.end);
    for (const step of STORY_STEPS) expect(steps).toContain(step.id);
  });

  it('wait only for an earlier step of the same chapter (T121)', () => {
    STORY_STEPS.forEach((step, index) => {
      if (step.after === undefined) return;
      const before = STORY_STEPS.slice(0, index).find((one) => one.id === step.after);
      expect(before?.chapter, step.id).toBe(step.chapter);
    });
  });
});
