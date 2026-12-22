import { describe, expect, it } from 'vitest';
import { LINES_PER_PAGE } from './layout';
import { pageLines, paginate } from './paginate';
import { sampleScript } from './sample';
import { element } from './types';
import type { ScriptElement } from './types';

function actions(count: number): ScriptElement[] {
  return Array.from({ length: count }, (_, i) => element('action', `Beat number ${i + 1}.`));
}

describe('paginate', () => {
  it('paginates the sample script within the page limit', () => {
    const pages = paginate(sampleScript.elements);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(pageLines(page)).toBeLessThanOrEqual(LINES_PER_PAGE);
  });

  it('keeps every character of the sample script exactly once', () => {
    const pages = paginate(sampleScript.elements);
    for (const el of sampleScript.elements) {
      const slices = pages.flatMap((p) => p.slices).filter((s) => s.elementId === el.id);
      expect(slices.length).toBeGreaterThan(0);
      expect(slices[0].charStart).toBe(0);
      expect(slices[slices.length - 1].charEnd).toBe(el.text.length);
    }
  });

  it('never overfills a page', () => {
    // 40 one-line actions plus a blank line each = 79 lines, so at least two pages.
    const pages = paginate(actions(40));
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(pageLines(page)).toBeLessThanOrEqual(LINES_PER_PAGE);
  });

  it('numbers pages from one', () => {
    const pages = paginate(actions(60));
    expect(pages.map((p) => p.number)).toEqual(pages.map((_, i) => i + 1));
  });

  it('never leaves a scene heading as the last line of a page', () => {
    for (let filler = 20; filler < 32; filler++) {
      const pages = paginate([
        ...actions(filler),
        element('scene_heading', 'INT. SOMEWHERE - NIGHT'),
        // Deliberately long: a heading must not be stranded when the action
        // under it is too tall to fit in the lines that are left.
        element(
          'action',
          'Someone arrives, shakes the rain off a coat that was never going to be enough, and stands in the doorway long enough for everyone to notice.',
        ),
      ]);
      for (const page of pages) {
        const last = page.slices[page.slices.length - 1];
        expect(last.type).not.toBe('scene_heading');
      }
    }
  });

  it('never leaves a character cue as the last line of a page', () => {
    for (let filler = 20; filler < 32; filler++) {
      const pages = paginate([
        ...actions(filler),
        element('character', 'ELENA'),
        element('dialogue', 'A short line.'),
      ]);
      for (const page of pages) {
        const last = page.slices[page.slices.length - 1];
        expect(last.type).not.toBe('character');
      }
    }
  });

  it('splits a long speech with (MORE) and NAME (CONT\'D)', () => {
    const speech = Array.from({ length: 60 }, (_, i) => `word${i}`).join(' ');
    const pages = paginate([
      ...actions(22),
      element('character', 'ELENA'),
      element('dialogue', speech),
    ]);

    const head = pages[0].slices[pages[0].slices.length - 1];
    expect(head.type).toBe('dialogue');
    expect(head.moreAfter).toBe(true);

    const tail = pages[1].slices[0];
    expect(tail.type).toBe('dialogue');
    expect(tail.continued).toBe(true);
    expect(tail.speaker).toBe('ELENA');

    // Both halves have at least two lines, and together they are the whole speech.
    expect(head.lineCount).toBeGreaterThanOrEqual(2);
    expect(tail.lineCount).toBeGreaterThanOrEqual(2);
    expect(speech.slice(head.charStart, head.charEnd)).toBe(head.text);
    expect(speech.slice(tail.charStart, tail.charEnd)).toBe(tail.text);
    expect(head.charEnd).toBeLessThan(tail.charStart);
  });

  it('carries the cue along when a speech is too short to split', () => {
    for (let filler = 24; filler < 30; filler++) {
      const pages = paginate([
        ...actions(filler),
        element('character', 'DANNY'),
        element('dialogue', 'They already know, Elena.'),
      ]);
      for (const page of pages) {
        const cue = page.slices.findIndex((s) => s.type === 'character');
        if (cue === -1) continue;
        // The cue and its dialogue are on the same page.
        expect(page.slices[cue + 1]?.type).toBe('dialogue');
      }
    }
  });

  it('spills an element longer than a whole page across pages', () => {
    const huge = Array.from({ length: 900 }, (_, i) => `w${i}`).join(' ');
    const pages = paginate([element('action', huge)]);
    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) expect(pageLines(page)).toBeLessThanOrEqual(LINES_PER_PAGE);

    const rebuilt = pages
      .flatMap((p) => p.slices)
      .map((s) => huge.slice(s.charStart, s.charEnd))
      .join(' ');
    expect(rebuilt).toBe(huge);
  });

  it('runs about a minute a page', () => {
    // A page of this script should land close to the industry 55 lines.
    const pages = paginate(actions(60));
    const filled = pages.slice(0, -1);
    for (const page of filled) expect(pageLines(page)).toBeGreaterThan(LINES_PER_PAGE - 3);
  });
});
