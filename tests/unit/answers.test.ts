import { describe, expect, it } from 'vitest';
import { AlarmAnswers, type Answering } from '../../src/core/npc/answers';

const TUNING = { seen: 5, within: 1.5, same: 5 };
const DT = 0.1;

/** Plays `seconds` with the shrimp as given. Returns how many times two unlike answers were seen. */
function play(answers: AlarmAnswers, seconds: number, shrimp: readonly Answering[]): number {
  let seen = 0;
  for (let time = 0; time < seconds - 1e-9; time += DT) if (answers.step(DT, shrimp)) seen++;
  return seen;
}

const one = (id: string, fleeing: boolean, gap = 2): Answering => ({ id, fleeing, gap });

describe('two shrimp answering the same alarm (doc 18, notAllSame; T166)', () => {
  it('is seen once when one flees and another holds', () => {
    const answers = new AlarmAnswers(TUNING);
    answers.reached('nacre');
    answers.reached('brise');
    expect(play(answers, 4, [one('nacre', true), one('brise', false)])).toBe(1);
  });

  it('is not seen when both flee, or both hold', () => {
    for (const fleeing of [true, false]) {
      const answers = new AlarmAnswers(TUNING);
      answers.reached('nacre');
      answers.reached('brise');
      expect(play(answers, 8, [one('nacre', fleeing), one('brise', fleeing)])).toBe(0);
    }
  });

  it('gives a shrimp its time before saying that it held', () => {
    const answers = new AlarmAnswers(TUNING);
    answers.reached('nacre');
    answers.reached('brise');
    expect(play(answers, 1, [one('nacre', true), one('brise', false)])).toBe(0);
    // It flees too, a little later.
    expect(play(answers, 4, [one('nacre', true), one('brise', true)])).toBe(0);
  });

  it('counts only what happens close enough to be seen, and only those the alarm reached', () => {
    const far = new AlarmAnswers(TUNING);
    far.reached('nacre');
    far.reached('brise');
    expect(play(far, 8, [one('nacre', true), one('brise', false, 9)])).toBe(0);
    const other = new AlarmAnswers(TUNING);
    other.reached('nacre');
    expect(play(other, 8, [one('nacre', true), one('brise', false)])).toBe(0);
  });

  it('does not set one alarm beside another', () => {
    const answers = new AlarmAnswers(TUNING);
    answers.reached('nacre');
    expect(play(answers, 8, [one('nacre', true), one('brise', false)])).toBe(0);
    expect(answers.running).toBe(false);
    answers.reached('brise');
    expect(play(answers, 8, [one('nacre', true), one('brise', false)])).toBe(0);
  });

  it('lets go of a shrimp that has left', () => {
    const answers = new AlarmAnswers(TUNING);
    answers.reached('nacre');
    answers.reached('young');
    expect(play(answers, 8, [one('nacre', true)])).toBe(0);
    expect(answers.running).toBe(false);
  });
});
