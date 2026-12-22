import { describe, expect, it } from 'vitest';
import { lineCount, wrapRanges, wrapText } from './wrap';

describe('wrapRanges', () => {
  it('treats empty text as one empty line', () => {
    expect(wrapRanges('', 60)).toEqual([{ start: 0, end: 0 }]);
    expect(lineCount('', 60)).toBe(1);
  });

  it('keeps text that fits on one line', () => {
    expect(wrapText('Rain needles the window.', 60)).toEqual(['Rain needles the window.']);
  });

  it('breaks at the last space that fits', () => {
    const text = 'Rain needles the window. ELENA VOSS stands over a suitcase.';
    const lines = wrapText(text, 30);
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(30);
    expect(lines.join(' ')).toBe(text);
  });

  it('reports ranges that index back into the original text', () => {
    const text = "Ten minutes. Then I'm gone and you can tell them whatever you need to.";
    const ranges = wrapRanges(text, 35);
    expect(ranges.length).toBeGreaterThan(1);
    for (const r of ranges) {
      expect(text.slice(r.start, r.end).length).toBeLessThanOrEqual(35);
    }
    // Slicing from the first range's start to the last range's end is the whole text.
    expect(text.slice(ranges[0].start, ranges[ranges.length - 1].end)).toBe(text);
  });

  it('breaks a word that is wider than the column', () => {
    const lines = wrapText('supercalifragilistic', 8);
    expect(lines).toEqual(['supercal', 'ifragili', 'stic']);
  });

  it('fills a 60-column line exactly', () => {
    const text = 'x'.repeat(60) + ' y';
    expect(wrapText(text, 60)).toEqual(['x'.repeat(60), 'y']);
  });
});
