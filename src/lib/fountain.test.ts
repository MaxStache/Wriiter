import { describe, expect, it } from 'vitest';
import { parseElements, parseScreenplay } from './fountain';

const shape = (text: string) => parseElements(text).map((el) => [el.type, el.text]);

describe('parseElements', () => {
  it('reads a scene the way a screenwriter wrote it', () => {
    expect(
      shape(`INT. HARBOR MOTEL - ROOM 12 - NIGHT

Rain needles the window.

ELENA
(quietly)
I'm not asking you to forgive it.

CUT TO:`),
    ).toEqual([
      ['scene_heading', 'INT. HARBOR MOTEL - ROOM 12 - NIGHT'],
      ['action', 'Rain needles the window.'],
      ['character', 'ELENA'],
      ['parenthetical', '(quietly)'],
      ['dialogue', "I'm not asking you to forgive it."],
      ['transition', 'CUT TO:'],
    ]);
  });

  it('keeps an unbroken run of action as one paragraph', () => {
    expect(shape('Rain needles the window.\nShe does not move.')).toEqual([
      ['action', 'Rain needles the window. She does not move.'],
    ]);
  });

  it('needs something spoken under a cue', () => {
    // No dialogue follows, so this is a line of action in capitals.
    expect(shape('ELENA\n\nShe leaves.')).toEqual([
      ['action', 'ELENA'],
      ['action', 'She leaves.'],
    ]);
  });

  it('takes several lines of dialogue', () => {
    expect(shape('DANNY\nThey already know.\nThey always knew.')).toEqual([
      ['character', 'DANNY'],
      ['dialogue', 'They already know.'],
      ['dialogue', 'They always knew.'],
    ]);
  });

  it('understands forced slugs and transitions', () => {
    expect(shape('.A ROOM\n\n> SMASH CUT TO:')).toEqual([
      ['scene_heading', 'A ROOM'],
      ['transition', 'SMASH CUT TO:'],
    ]);
  });

  it('recognises every usual slug prefix', () => {
    for (const slug of ['INT. ROOM', 'EXT. ROAD', 'EST. TOWN', 'I/E. CAR', 'int. room']) {
      expect(parseElements(slug)[0].type).toBe('scene_heading');
    }
  });

  it('does not mistake capitalised action for a cue', () => {
    expect(shape('FADE OUT.')).toEqual([['transition', 'FADE OUT.']]);
  });

  it('drops the dual-dialogue caret from a cue', () => {
    expect(shape('DANNY ^\nAt the same time.')).toEqual([
      ['character', 'DANNY'],
      ['dialogue', 'At the same time.'],
    ]);
  });

  it('survives empty input', () => {
    expect(parseElements('')).toEqual([]);
    expect(parseElements('\n\n\n')).toEqual([]);
  });
});

describe('parseScreenplay', () => {
  it('reads a title page', () => {
    const parsed = parseScreenplay(`Title: Harbor Motel
Credit: written by
Author: Max
Source: Based on the short story by Elena Voss

INT. ROOM - NIGHT

She waits.`);
    expect(parsed.title).toBe('Harbor Motel');
    expect(parsed.author).toBe('Max');
    expect(parsed.basedOn).toBe('Based on the short story by Elena Voss');
    expect(parsed.elements.map((el) => el.type)).toEqual(['scene_heading', 'action']);
  });

  it('treats a script with no title page as all script', () => {
    const parsed = parseScreenplay('INT. ROOM - NIGHT\n\nShe waits.');
    expect(parsed.title).toBe('');
    expect(parsed.elements).toHaveLength(2);
  });

  it('does not mistake dialogue with a colon for a title page', () => {
    const parsed = parseScreenplay('She says: nothing at all.\n\nINT. ROOM - DAY');
    expect(parsed.title).toBe('');
    expect(parsed.elements[0].type).toBe('action');
  });
});
