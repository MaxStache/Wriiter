import { describe, expect, it } from 'vitest';
import { DEFAULT_GOAL, cleanTarget, dayOf, parseGoal, recordWords, wordsToday } from './goal';

const MON = '2026-12-21';
const TUE = '2026-12-22';

describe('daily goal', () => {
  it('counts nothing for a script that was simply opened', () => {
    const state = recordWords(DEFAULT_GOAL, 'a', 9000, MON);
    expect(wordsToday(state, MON)).toBe(0);
  });

  it('counts what was written since the day began, across scripts', () => {
    let state = recordWords(DEFAULT_GOAL, 'a', 100, MON);
    state = recordWords(state, 'a', 160, MON);
    state = recordWords(state, 'b', 0, MON);
    state = recordWords(state, 'b', 40, MON);
    expect(wordsToday(state, MON)).toBe(100);
  });

  it('takes deleted words back off, but never below nothing', () => {
    let state = recordWords(DEFAULT_GOAL, 'a', 100, MON);
    state = recordWords(state, 'a', 130, MON);
    state = recordWords(state, 'a', 110, MON);
    expect(wordsToday(state, MON)).toBe(10);
    state = recordWords(state, 'a', 20, MON);
    expect(wordsToday(state, MON)).toBe(0);
  });

  it('starts over the next day from where each script stood', () => {
    let state = recordWords(DEFAULT_GOAL, 'a', 100, MON);
    state = recordWords(state, 'a', 300, MON);
    expect(wordsToday(state, TUE)).toBe(0);
    state = recordWords(state, 'a', 350, TUE);
    expect(wordsToday(state, TUE)).toBe(50);
  });

  it('returns the same state when nothing changed, so nothing is written', () => {
    const state = recordWords(DEFAULT_GOAL, 'a', 10, MON);
    expect(recordWords(state, 'a', 10, MON)).toBe(state);
  });

  it('keeps the good parts of a damaged store', () => {
    const state = parseGoal({ target: '500', day: MON, start: { a: 3, b: 'x' }, latest: null });
    expect(state.target).toBe(500);
    expect(state.start).toEqual({ a: 3 });
    expect(state.latest).toEqual({});
    expect(cleanTarget(-4)).toBe(0);
    expect(cleanTarget('abc')).toBe(0);
  });

  it('names days in local time', () => {
    expect(dayOf(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });
});
