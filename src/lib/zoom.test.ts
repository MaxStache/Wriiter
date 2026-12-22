import { describe, expect, it } from 'vitest';
import { PAGE_W } from './layout';
import { ZOOM_STEPS, fitZoom, resolveZoom, stepZoom, zoomLabel } from './zoom';

describe('fitZoom', () => {
  it('shrinks the page to the room available', () => {
    // 48px of margin is left either side of the sheet.
    expect(fitZoom(700)).toBeCloseTo((700 - 48) / PAGE_W, 5);
    expect(fitZoom(500)).toBeCloseTo((500 - 48) / PAGE_W, 5);
  });

  it('never enlarges past true size, however wide the window', () => {
    expect(fitZoom(1400)).toBe(1);
    expect(fitZoom(4000)).toBe(1);
  });

  it('stops shrinking at a floor, and survives a window of nothing', () => {
    expect(fitZoom(100)).toBe(0.3);
    expect(fitZoom(0)).toBe(1);
    expect(fitZoom(-20)).toBe(1);
  });

  it('keeps the page inside the window at every width it shrinks for', () => {
    for (const width of [400, 600, 700, 816, 900]) {
      expect(fitZoom(width) * PAGE_W).toBeLessThanOrEqual(width);
    }
  });
});

describe('resolveZoom', () => {
  it('passes an explicit level straight through', () => {
    expect(resolveZoom(0.75, 400)).toBe(0.75);
    expect(resolveZoom(1.5, 4000)).toBe(1.5);
  });

  it('measures the window only when fitting', () => {
    expect(resolveZoom('fit', 700)).toBeCloseTo((700 - 48) / PAGE_W, 5);
  });
});

describe('stepZoom', () => {
  it('moves to the next level in each direction', () => {
    expect(stepZoom(1, 1)).toBe(1.25);
    expect(stepZoom(1, -1)).toBe(0.9);
  });

  it('continues from wherever fit happened to land', () => {
    expect(stepZoom(0.84, 1)).toBe(0.9);
    expect(stepZoom(0.84, -1)).toBe(0.75);
  });

  it('holds at the ends rather than running off them', () => {
    expect(stepZoom(ZOOM_STEPS[ZOOM_STEPS.length - 1], 1)).toBe(1.5);
    expect(stepZoom(ZOOM_STEPS[0], -1)).toBe(0.5);
  });
});

describe('zoomLabel', () => {
  it('says Fit when fitting, and the percentage otherwise', () => {
    expect(zoomLabel('fit', 0.84)).toBe('Fit');
    expect(zoomLabel(0.75, 0.75)).toBe('75%');
    expect(zoomLabel(1, 1)).toBe('100%');
  });
});
