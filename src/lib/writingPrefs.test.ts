import { describe, expect, it } from 'vitest';
import { completeCharacter, normalizeTyping, sceneTimes } from './elementRules';
import {
  DEFAULT_WRITING_PREFS,
  cleanWord,
  parseWritingPrefs,
  successorOf,
  withSuccessor,
} from './writingPrefs';

describe('parseWritingPrefs', () => {
  it('falls back to the defaults for nothing or garbage', () => {
    expect(parseWritingPrefs(null)).toEqual(DEFAULT_WRITING_PREFS);
    expect(parseWritingPrefs('not json')).toEqual(DEFAULT_WRITING_PREFS);
  });

  it('keeps valid keys and drops broken ones one by one', () => {
    const prefs = parseWritingPrefs(
      JSON.stringify({
        smartQuotes: false,
        emDash: 'yes',
        enterAfter: { dialogue: 'action', action: 'nonsense', character: 'dialogue' },
        extensions: ['on phone', 'V.O.', 'ON PHONE', 42],
      }),
    );
    expect(prefs.smartQuotes).toBe(false);
    expect(prefs.emDash).toBe(true);
    // An override equal to the default is not kept as an override.
    expect(prefs.enterAfter).toEqual({ dialogue: 'action' });
    // Cleaned, de-duplicated, and built-ins left out.
    expect(prefs.extensions).toEqual(['ON PHONE']);
  });
});

describe('Enter successors', () => {
  it('uses the default unless overridden', () => {
    expect(successorOf('dialogue', DEFAULT_WRITING_PREFS)).toBe('character');
    const prefs = { ...DEFAULT_WRITING_PREFS, enterAfter: { dialogue: 'action' as const } };
    expect(successorOf('dialogue', prefs)).toBe('action');
  });

  it('picking the default again clears the override', () => {
    const prefs = { ...DEFAULT_WRITING_PREFS, enterAfter: { dialogue: 'action' as const } };
    expect(withSuccessor(prefs, 'dialogue', 'character').enterAfter).toEqual({});
  });
});

describe('typing options', () => {
  it('each nicety can be switched off on its own', () => {
    expect(normalizeTyping('a--', 3).text).toBe('a—');
    expect(normalizeTyping('a--', 3, { emDash: false }).text).toBe('a--');
    expect(normalizeTyping('h', 1).text).toBe('H');
    expect(normalizeTyping('"', 1, { smartQuotes: false }).text).toBe('"');
    expect(normalizeTyping('h', 1, { autoCapitals: false }).text).toBe('h');
  });
});

describe('own words', () => {
  it('cleans entries to the form they are used in', () => {
    expect(cleanWord('  (on   phone) ')).toBe('ON PHONE');
  });

  it('offers your extensions in cues', () => {
    expect(completeCharacter('MAE (ON', ['MAE'], ['V.O.', 'ON PHONE'])).toBe('MAE (ON PHONE)');
  });

  it('puts your times after the script’s own and before the built-in ones', () => {
    const elements = [{ type: 'scene_heading' as const, text: 'INT. MOTEL - LATER' }];
    const times = sceneTimes(elements, ['GOLDEN HOUR']);
    expect(times.slice(0, 3)).toEqual(['LATER', 'GOLDEN HOUR', 'DAY']);
  });
});
