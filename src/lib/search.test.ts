import { describe, expect, it } from 'vitest';
import { findMatches } from './search';
import { element } from './types';

const elements = [
  element('scene_heading', 'INT. HARBOR MOTEL - ROOM 12 - NIGHT'),
  element('action', 'The motel sign hums. A motel like any other motel.'),
  element('dialogue', 'Nothing here.'),
];

describe('findMatches', () => {
  it('finds every occurrence in script order', () => {
    const matches = findMatches(elements, 'motel');
    expect(matches).toHaveLength(4);
    expect(matches[0].elementId).toBe(elements[0].id);
    expect(matches.slice(1).every((m) => m.elementId === elements[1].id)).toBe(true);
  });

  it('ignores case but reports real offsets', () => {
    const [first] = findMatches(elements, 'HARBOR');
    expect(elements[0].text.slice(first.start, first.end)).toBe('HARBOR');
  });

  it('does not overlap matches', () => {
    const matches = findMatches([element('action', 'aaaa')], 'aa');
    expect(matches.map((m) => m.start)).toEqual([0, 2]);
  });

  it('returns nothing for an empty query or no hits', () => {
    expect(findMatches(elements, '')).toEqual([]);
    expect(findMatches(elements, 'zebra')).toEqual([]);
  });
});
