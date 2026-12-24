import { describe, expect, it } from 'vitest';
import { ACTIONS } from '../../src/core/input/actions';
import { LESSONS } from '../../src/core/progress/lessons';
import { COMMANDS } from '../../src/data/commands';
import { LESSON } from '../../src/data/tuning';
import en from '../../src/locales/en.json';
import es from '../../src/locales/es.json';
import fr from '../../src/locales/fr.json';

const MOVES = ['moveUp', 'moveDown', 'moveLeft', 'moveRight'];

describe('the commands in the pause menu (T308)', () => {
  it('are all there, each once, moving told as one', () => {
    const listed = COMMANDS.map(({ action }) => action).filter((action) => action !== null);
    expect([...listed].sort()).toEqual(ACTIONS.filter((one) => !MOVES.includes(one)).sort());
    expect(COMMANDS.filter(({ action }) => action === null)).toHaveLength(1);
  });

  it('each have a name and say what they do, in every language', () => {
    for (const texts of [en, fr, es] as Record<string, string>[]) {
      for (const { id } of COMMANDS) {
        expect(texts[`command.${id}`], id).toBeTruthy();
        expect(texts[`command.${id}.note`], id).toBeTruthy();
      }
    }
  });
});

describe('the lessons (T306)', () => {
  it('each have their words, in every language', () => {
    for (const texts of [en, fr, es] as Record<string, string>[]) {
      for (const id of LESSONS) expect(texts[`lesson.${id}`], id).toBeTruthy();
    }
  });

  it('are learned while the key is still held: before a lesson that can no longer be done goes', () => {
    // Eating and sensing are not "free": their lesson has only its `linger` left.
    expect(LESSON.eating).toBeLessThan(LESSON.linger);
    expect(LESSON.sensing).toBeLessThan(LESSON.linger);
  });
});
