import { describe, expect, it } from 'vitest';
import { canPairWithPrevious, groupElements, speechCue, speechEnd } from './dual';
import { parseElements, toFountain } from './fountain';
import { pageLines, paginate } from './paginate';
import { LINES_PER_PAGE } from './layout';
import { element } from './types';
import type { ScriptElement } from './types';

function paired(): ScriptElement[] {
  const cue = element('character', 'DANNY');
  cue.dual = true;
  return [
    element('scene_heading', 'INT. ROOM - NIGHT'),
    element('action', 'They both speak.'),
    element('character', 'ELENA'),
    element('dialogue', 'I said I would go.'),
    cue,
    element('parenthetical', '(over her)'),
    element('dialogue', 'You always say that.'),
    element('action', 'Neither hears the other.'),
  ];
}

describe('finding a speech', () => {
  it('runs a speech to the end of what is spoken', () => {
    const elements = paired();
    expect(speechEnd(elements, 2)).toBe(4);
    expect(speechEnd(elements, 4)).toBe(7);
  });

  it('finds the cue governing the caret', () => {
    const elements = paired();
    expect(speechCue(elements, 6)).toBe(4);
    expect(speechCue(elements, 3)).toBe(2);
    expect(speechCue(elements, 1)).toBe(-1);
  });

  it('only pairs a speech that has one above it', () => {
    const elements = paired();
    expect(canPairWithPrevious(elements, 4)).toBe(true);
    expect(canPairWithPrevious(elements, 2)).toBe(false);
  });
});

describe('grouping', () => {
  it('puts a marked speech beside the one before it', () => {
    const groups = groupElements(paired());
    const dual = groups.find((g) => g.kind === 'dual');
    expect(dual).toEqual({ kind: 'dual', left: [2, 3], right: [4, 5, 6] });
  });

  it('leaves an unmarked script entirely in singles', () => {
    const plain = paired();
    plain[4] = { ...plain[4], dual: undefined };
    expect(groupElements(plain).every((g) => g.kind === 'single')).toBe(true);
  });

  it('ignores a mark with no speech above it', () => {
    const cue = element('character', 'ELENA');
    cue.dual = true;
    const groups = groupElements([cue, element('dialogue', 'Alone.')]);
    expect(groups.every((g) => g.kind === 'single')).toBe(true);
  });
});

describe('paginating a pair', () => {
  const slices = (els: ScriptElement[]) => paginate(els).flatMap((p) => p.slices);

  it('marks both halves with the same key and opposite columns', () => {
    const dual = slices(paired()).filter((s) => s.dualKey);
    expect(dual).toHaveLength(5);
    expect(new Set(dual.map((s) => s.dualKey)).size).toBe(1);
    expect(dual.filter((s) => s.column === 'left')).toHaveLength(2);
    expect(dual.filter((s) => s.column === 'right')).toHaveLength(3);
  });

  it('costs the height of the taller column, not both', () => {
    const elements = paired();
    const pages = paginate(elements);
    const used = pageLines(pages[0]);
    // Five slices of one line each would be 5; as a pair it is 3 lines tall.
    expect(used).toBeLessThan(12);
    expect(pages).toHaveLength(1);
  });

  it('keeps a pair whole rather than splitting it across pages', () => {
    for (let filler = 24; filler < 32; filler++) {
      const elements = [
        ...Array.from({ length: filler }, (_, i) => element('action', `Beat ${i}.`)),
        ...paired().slice(2),
      ];
      const pages = paginate(elements);
      for (const page of pages) {
        const keys = new Set(page.slices.filter((s) => s.dualKey).map((s) => s.dualKey));
        for (const key of keys) {
          const here = page.slices.filter((s) => s.dualKey === key);
          // All five halves of the pair land on the same page.
          expect(here).toHaveLength(5);
        }
        expect(pageLines(page)).toBeLessThanOrEqual(LINES_PER_PAGE);
      }
    }
  });
});

describe('dual dialogue in Fountain', () => {
  it('writes the caret and reads it back', () => {
    const text = toFountain({
      title: '',
      author: '',
      basedOn: '',
      sceneNumbers: false,
      elements: paired(),
    });
    expect(text).toContain('DANNY ^');

    const reparsed = parseElements(text);
    const cue = reparsed.find((el) => el.text === 'DANNY');
    expect(cue?.dual).toBe(true);
    expect(reparsed.find((el) => el.text === 'ELENA')?.dual).toBeUndefined();
  });
});

describe('a dual pair taller than a page', () => {
  /** Enough words to run a dual column well past one page. */
  const long = (words: number) =>
    Array.from({ length: words }, (_, i) => `word${i}`).join(' ');

  function tallPair() {
    const left = element('character', 'ELENA');
    const leftLine = element('dialogue', long(400));
    const right = element('character', 'DANNY');
    const rightLine = element('dialogue', long(400));
    right.dual = true;
    return [left, leftLine, right, rightLine];
  }

  it('is split across pages rather than overflowing one', () => {
    const pages = paginate(tallPair());
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      expect(pageLines(page)).toBeLessThanOrEqual(LINES_PER_PAGE);
    }
  });

  it('loses no words of either speech', () => {
    // The slices must tile the whole string. Only the space a line breaks at
    // may fall between two of them — that is how wrapping works everywhere.
    const elements = tallPair();
    const pages = paginate(elements);
    for (const source of elements) {
      const parts = pages
        .flatMap((page) => page.slices)
        .filter((slice) => slice.elementId === source.id)
        .sort((a, b) => a.charStart - b.charStart);

      expect(parts.length).toBeGreaterThan(0);
      expect(parts[0].charStart).toBe(0);
      expect(parts[parts.length - 1].charEnd).toBe(source.text.length);

      for (let i = 1; i < parts.length; i++) {
        const gap = source.text.slice(parts[i - 1].charEnd, parts[i].charStart);
        expect(gap.trim()).toBe('');
        expect(parts[i].charStart).toBeGreaterThanOrEqual(parts[i - 1].charEnd);
      }
      for (const part of parts) {
        expect(part.text).toBe(source.text.slice(part.charStart, part.charEnd));
      }
    }
  });

  it('marks the cut with (MORE) and resumes with the speaker', () => {
    const pages = paginate(tallPair());
    const slices = pages.flatMap((page) => page.slices);
    expect(slices.some((s) => s.moreAfter)).toBe(true);
    const carried = slices.filter((s) => s.continued);
    expect(carried.length).toBeGreaterThan(0);
    for (const slice of carried) expect(slice.speaker).toMatch(/ELENA|DANNY/);
  });

  it('keeps both halves of the pair on each page it covers', () => {
    const pages = paginate(tallPair());
    for (const page of pages) {
      const dual = page.slices.filter((s) => s.dualKey);
      if (dual.length === 0) continue;
      expect(dual.some((s) => (s.column ?? 'left') === 'left')).toBe(true);
      expect(dual.some((s) => s.column === 'right')).toBe(true);
    }
  });

  it('still moves a pair that merely does not fit, without cutting it', () => {
    const filler = Array.from({ length: 40 }, () => element('action', 'A line of action.'));
    const pages = paginate([...filler, ...tallPairShort()]);
    const slices = pages.flatMap((p) => p.slices).filter((s) => s.dualKey);
    expect(slices.every((s) => !s.moreAfter)).toBe(true);
  });

  function tallPairShort() {
    const left = element('character', 'ELENA');
    const leftLine = element('dialogue', long(30));
    const right = element('character', 'DANNY');
    const rightLine = element('dialogue', long(30));
    right.dual = true;
    return [left, leftLine, right, rightLine];
  }
});
