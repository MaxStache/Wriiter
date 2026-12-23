import { describe, expect, it } from 'vitest';
import { DEFAULT_LOOK, INFO_ITEMS, parseLook, trackingFor } from './look';
import { parseView } from './views';

describe('look preferences', () => {
  it('match today’s editor by default', () => {
    expect(DEFAULT_LOOK.font).toBe('courier-prime');
    expect(DEFAULT_LOOK.continuous).toBe(false);
    expect(INFO_ITEMS.every((item) => DEFAULT_LOOK.info[item])).toBe(true);
    expect(DEFAULT_LOOK.perScriptView).toBe(false);
  });

  it('keep the good values of a damaged store', () => {
    const look = parseLook({ font: 'comic', continuous: true, info: { words: false, page: 'no' } });
    expect(look.font).toBe('courier-prime');
    expect(look.continuous).toBe(true);
    expect(look.info.words).toBe(false);
    expect(look.info.page).toBe(true);
    expect(parseLook(null)).toEqual(DEFAULT_LOOK);
  });

  it('pulls a monospace face onto Courier’s grid', () => {
    expect(trackingFor(9.6)).toBe(0);
    expect(trackingFor(9.594)).toBe(0);
    expect(trackingFor(9.633)).toBeCloseTo(-0.035);
    expect(9.633 + trackingFor(9.633)).toBeLessThan(9.6);
    // A face that has not loaded yet is measured as something else entirely.
    expect(trackingFor(4.2)).toBe(0);
    expect(trackingFor(0)).toBe(0);
  });
});

describe('per-script views', () => {
  it('keep only sensible values', () => {
    expect(parseView({ zoom: 'fit', scenesOpen: true })).toEqual({ zoom: 'fit', scenesOpen: true });
    expect(parseView({ zoom: 9, scenesOpen: 'yes' })).toEqual({});
    expect(parseView(undefined)).toEqual({});
  });
});
