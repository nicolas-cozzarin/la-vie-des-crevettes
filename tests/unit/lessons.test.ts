import { describe, expect, it } from 'vitest';
import { LESSONS, Lessons, type LessonId } from '../../src/core/progress/lessons';
import { LESSON } from '../../src/data/tuning';

const DT = 1 / 20;

function run(lessons: Lessons, seconds: number, can: LessonId[], urgent: LessonId | null = null) {
  for (let time = 0; time < seconds - 1e-9; time += DT) lessons.step(DT, new Set(can), urgent);
}

const begun = (can: LessonId[], record: Record<string, number> = {}) => {
  const lessons = new Lessons(LESSON, record);
  run(lessons, LESSON.rest + DT, can);
  return lessons;
};

describe('the lessons', () => {
  it('teach one button at a time, the first in the order first', () => {
    const lessons = begun(['pause', 'greet', 'move']);
    expect(lessons.shown).toEqual({ id: 'move', done: false });
    lessons.did('move');
    expect(lessons.shown).toEqual({ id: 'move', done: true });
    run(lessons, LESSON.tick + DT, ['pause', 'greet', 'move']);
    expect(lessons.shown).toBeNull();
    run(lessons, LESSON.rest + DT, ['pause', 'greet', 'move']);
    expect(lessons.shown?.id).toBe('greet');
  });

  it('stay until the player has done what the story needs, however long it takes', () => {
    for (const id of ['move', 'eat', 'sense', 'hide', 'burrow', 'greet'] as const) {
      const lessons = begun([id]);
      run(lessons, 120, [id]);
      expect(lessons.shown, id).toEqual({ id, done: false });
    }
  });

  it('go when what they teach cannot be done here any more, and come again when it can', () => {
    const lessons = begun(['eat']);
    run(lessons, LESSON.linger / 2, []);
    expect(lessons.shown?.id).toBe('eat');
    run(lessons, LESSON.linger, []);
    expect(lessons.shown).toBeNull();
    run(lessons, LESSON.rest + DT, ['eat']);
    expect(lessons.shown?.id).toBe('eat');
  });

  it('never teach what the player has already done, asked or not', () => {
    const record: Record<string, number> = {};
    const first = new Lessons(LESSON, record);
    first.did('hide');
    expect(begun(['hide'], record).shown).toBeNull();
    // Kept with the life: the next place knows it too.
    expect(new Lessons(LESSON, record).knows('hide')).toBe(true);
  });

  it('let what is not needed be, after a while, once in each place and only so many times', () => {
    for (const [id, optional] of Object.entries(LESSON.optional)) {
      const record: Record<string, number> = {};
      for (let place = 1; place <= optional.times; place++) {
        const lessons = begun([id as LessonId], record);
        expect(lessons.shown?.id, id).toBe(id);
        run(lessons, optional.stay + DT, [id as LessonId]);
        expect(lessons.shown, id).toBeNull();
        run(lessons, LESSON.rest * 4, [id as LessonId]);
        expect(lessons.shown, id).toBeNull();
      }
      expect(begun([id as LessonId], record).shown, id).toBeNull();
    }
  });

  it('give way at once to the button a hunter makes needed, even one let be before', () => {
    const lessons = begun(['journal'], { 'lesson.dart.letBe': 9 });
    lessons.step(DT, new Set(['journal']), 'dart');
    expect(lessons.shown).toEqual({ id: 'dart', done: false });
    lessons.did('dart');
    expect(lessons.shown).toEqual({ id: 'dart', done: true });
    run(lessons, LESSON.tick + DT, ['journal'], 'dart');
    expect(lessons.shown).toBeNull();
  });

  it('an urgent one goes with the hunter', () => {
    const lessons = begun([]);
    run(lessons, 1, [], 'hide');
    expect(lessons.shown?.id).toBe('hide');
    run(lessons, LESSON.linger + DT, []);
    expect(lessons.shown).toBeNull();
  });

  it('has no lesson twice', () => {
    expect(new Set(LESSONS).size).toBe(LESSONS.length);
  });
});
