import { describe, expect, it } from 'vitest';
import { de } from './i18n/de';
import { en } from './i18n/en';
import { browserLanguage } from './language';

describe('browserLanguage', () => {
  it('takes the first preferred language Wriiter speaks', () => {
    expect(browserLanguage(['de-DE', 'en-US'])).toBe('de');
    expect(browserLanguage(['fr-FR', 'de-AT'])).toBe('de');
    expect(browserLanguage(['en-GB', 'de'])).toBe('en');
  });

  it('falls back to English', () => {
    expect(browserLanguage(['fr', 'it'])).toBe('en');
    expect(browserLanguage([])).toBe('en');
  });
});

describe('translations', () => {
  /** Every leaf, as a dotted path, so a forgotten key shows by name. */
  function paths(value: unknown, prefix = ''): string[] {
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      return Object.entries(value).flatMap(([key, child]) =>
        paths(child, prefix ? `${prefix}.${key}` : key),
      );
    }
    return [prefix];
  }

  it('German has exactly the keys English has', () => {
    expect(paths(de).sort()).toEqual(paths(en).sort());
  });

  it('no German string is left empty', () => {
    const empty = paths(de).filter((path) => {
      const value = path.split('.').reduce<unknown>((at, key) => (at as Record<string, unknown>)[key], de);
      return typeof value === 'string' && value.trim() === '';
    });
    expect(empty).toEqual([]);
  });
});
