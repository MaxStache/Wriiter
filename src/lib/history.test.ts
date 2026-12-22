import { describe, expect, it } from 'vitest';
import { MAX_HISTORY_ELEMENTS, MAX_HISTORY_STEPS, boundHistory } from './storage';
import { element } from './types';
import type { Script } from './types';

function snapshot(elements: number, marker: string): Script {
  return {
    title: marker,
    author: '',
    basedOn: '',
    sceneNumbers: false,
    elements: Array.from({ length: elements }, () => element('action', marker)),
  };
}

describe('boundHistory', () => {
  it('keeps everything when it is small', () => {
    const past = [snapshot(5, 'a'), snapshot(5, 'b')];
    const bounded = boundHistory(past, []);
    expect(bounded.past).toHaveLength(2);
    expect(bounded.past.map((s) => s.title)).toEqual(['a', 'b']);
  });

  it('keeps the most recent steps, not the oldest', () => {
    const past = Array.from({ length: 60 }, (_, i) => snapshot(1, `s${i}`));
    const bounded = boundHistory(past, []);
    expect(bounded.past).toHaveLength(MAX_HISTORY_STEPS);
    expect(bounded.past[bounded.past.length - 1].title).toBe('s59');
    expect(bounded.past[0].title).toBe(`s${60 - MAX_HISTORY_STEPS}`);
  });

  it('stops before the budget rather than writing megabytes', () => {
    // Each step is a quarter of the whole budget, so only a few fit.
    const big = Math.floor(MAX_HISTORY_ELEMENTS / 4);
    const past = Array.from({ length: 20 }, (_, i) => snapshot(big, `s${i}`));
    const bounded = boundHistory(past, []);
    const total = bounded.past.reduce((n, s) => n + s.elements.length, 0);
    expect(bounded.past.length).toBeLessThanOrEqual(4);
    expect(total).toBeLessThanOrEqual(MAX_HISTORY_ELEMENTS);
  });

  it('serves undo before redo when the budget is tight', () => {
    const big = Math.floor(MAX_HISTORY_ELEMENTS / 2);
    const bounded = boundHistory([snapshot(big, 'past')], [snapshot(big, 'future')]);
    expect(bounded.past.map((s) => s.title)).toEqual(['past']);
    const total = [...bounded.past, ...bounded.future].reduce(
      (n, s) => n + s.elements.length,
      0,
    );
    expect(total).toBeLessThanOrEqual(MAX_HISTORY_ELEMENTS);
  });

  it('handles an empty history', () => {
    expect(boundHistory([], [])).toEqual({ past: [], future: [] });
  });

  it('drops a single step too large to keep at all', () => {
    expect(boundHistory([snapshot(MAX_HISTORY_ELEMENTS * 2, 'huge')], []).past).toEqual([]);
  });
});
