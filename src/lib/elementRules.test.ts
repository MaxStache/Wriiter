import { describe, expect, it } from 'vitest';
import {
  characterNames,
  completeCharacter,
  completeSceneHeading,
  cycleType,
  normalizeTyping,
  promoteType,
  sceneLocations,
  sceneTimes,
  splitCue,
  splitSlug,
} from './elementRules';

describe('cues and extensions', () => {
  it('splits a cue into name and extension', () => {
    expect(splitCue('ELENA')).toEqual({ name: 'ELENA', extension: '' });
    expect(splitCue('ELENA (V.O.)')).toEqual({ name: 'ELENA', extension: 'V.O.' });
    expect(splitCue('ELENA (')).toEqual({ name: 'ELENA', extension: '' });
    expect(splitCue("MRS. O'HARA (O.S.)")).toEqual({ name: "MRS. O'HARA", extension: 'O.S.' });
  });

  it('counts a character once however they are heard', () => {
    const names = characterNames([
      { type: 'character', text: 'ELENA' },
      { type: 'character', text: 'ELENA (V.O.)' },
      { type: 'character', text: 'DANNY' },
      { type: 'dialogue', text: 'not a cue' },
    ]);
    expect(names).toEqual(['ELENA', 'DANNY']);
  });

  it('completes a name from those already used', () => {
    expect(completeCharacter('EL', ['ELENA', 'DANNY'])).toBe('ELENA');
    expect(completeCharacter('ELENA', ['ELENA'])).toBeNull();
    expect(completeCharacter('Z', ['ELENA'])).toBeNull();
  });

  it('completes an extension once a bracket is open', () => {
    expect(completeCharacter('ELENA (', ['ELENA'])).toBe('ELENA (V.O.)');
    expect(completeCharacter('ELENA (O', ['ELENA'])).toBe('ELENA (O.S.)');
    expect(completeCharacter('ELENA (O.C', ['ELENA'])).toBe('ELENA (O.C.)');
    expect(completeCharacter('ELENA (V.O.)', ['ELENA'])).toBeNull();
    expect(completeCharacter('ELENA (ZZ', ['ELENA'])).toBeNull();
  });

  it('always extends what is already typed', () => {
    for (const typed of ['ELENA (', 'ELENA (O', 'ELENA (C']) {
      const completion = completeCharacter(typed, ['ELENA']);
      if (completion) expect(completion.startsWith(typed)).toBe(true);
    }
  });
});

describe('normalizeTyping', () => {
  /**
   * Feeds a string through one character at a time, the way a keyboard does.
   * normalizeTyping only ever looks at the character just typed, so testing it
   * on a finished string would test something the editor never asks of it.
   */
  function typed(input: string): string {
    let text = '';
    let caret = 0;
    for (const ch of input) {
      text = text.slice(0, caret) + ch + text.slice(caret);
      caret += 1;
      const result = normalizeTyping(text, caret);
      text = result.text;
      caret = result.caret;
    }
    return text;
  }

  it('keeps the case the writer typed, since capitals are presentation', () => {
    // A scene heading, cue or transition is *displayed* in capitals by CSS and
    // written in capitals on export. Baking them into the text would mean a
    // line converted back to Action came back SHOUTING.
    expect(typed('int. kitchen - day')).toBe('Int. Kitchen - day');
    expect(typed('cut to:')).toBe('Cut to:');
  });

  it('turns -- into an em dash', () => {
    expect(typed('wait-- no')).toBe('Wait\u2014 no');
  });

  it('curls quotes by which side they are on', () => {
    expect(typed('He said "hello"')).toBe('He said \u201chello\u201d');
    expect(typed("don't")).toBe('Don\u2019t');
  });

  it('capitalises the first letter and each new sentence', () => {
    expect(typed('plain text')).toBe('Plain text');
    expect(typed('done. now')).toBe('Done. Now');
    expect(typed('done. "now')).toBe('Done. \u201cNow');
  });

  it('leaves the middle of a sentence alone', () => {
    expect(typed('a line about elena')).toBe('A line about elena');
  });

  it('keeps an element to a single paragraph', () => {
    // Only the newline is normalised here; the caret is mid-word, so no capital.
    expect(normalizeTyping('one\ntwo', 7).text).toBe('one two');
  });
});

describe('type rules', () => {
  it('promotes a slug typed into an action line', () => {
    expect(promoteType('action', 'INT. ')).toBe('scene_heading');
    expect(promoteType('action', 'ext. ')).toBe('scene_heading');
    expect(promoteType('action', 'CUT TO:')).toBe('transition');
    expect(promoteType('action', 'Interior designers arrived')).toBeNull();
    expect(promoteType('dialogue', 'INT. ')).toBeNull();
  });

  it('cycles the five everyday types', () => {
    expect(cycleType('action', 1)).toBe('character');
    expect(cycleType('dialogue', 1)).toBe('scene_heading');
    expect(cycleType('scene_heading', -1)).toBe('dialogue');
    // Transition is off the rotation, so Tab brings you back onto it.
    expect(cycleType('transition', 1)).toBe('scene_heading');
  });
});

describe('slug lines', () => {
  const headings = [
    { type: 'scene_heading' as const, text: 'INT. HARBOR MOTEL - ROOM 12 - NIGHT' },
    { type: 'scene_heading' as const, text: 'EXT. FERRY TERMINAL - DAY' },
    { type: 'scene_heading' as const, text: 'INT. HARBOR MOTEL - ROOM 12 - DAWN' },
    { type: 'action' as const, text: 'INT. not a heading' },
  ];

  it('splits a slug into prefix, location and time', () => {
    expect(splitSlug('INT. HARBOR MOTEL - ROOM 12 - NIGHT')).toEqual({
      prefix: 'INT. ',
      location: 'HARBOR MOTEL - ROOM 12',
      time: 'NIGHT',
    });
    expect(splitSlug('EXT. COAST ROAD')).toEqual({
      prefix: 'EXT. ',
      location: 'COAST ROAD',
      time: '',
    });
    expect(splitSlug('She stops folding.')).toBeNull();
  });

  it('collects locations by how often they are used', () => {
    expect(sceneLocations(headings)).toEqual(['HARBOR MOTEL - ROOM 12', 'FERRY TERMINAL']);
  });

  it('offers times from the script before the conventional ones', () => {
    const times = sceneTimes(headings);
    expect(times.slice(0, 3)).toEqual(['DAWN', 'DAY', 'NIGHT']);
    expect(times).toContain('CONTINUOUS');
    // No duplicates once a conventional time is already in use.
    expect(times.filter((t) => t === 'DAY')).toHaveLength(1);
  });

  it('completes the location after the prefix', () => {
    const locations = sceneLocations(headings);
    const times = sceneTimes(headings);
    expect(completeSceneHeading('INT. HAR', locations, times)).toBe(
      'INT. HARBOR MOTEL - ROOM 12',
    );
    expect(completeSceneHeading('EXT. FER', locations, times)).toBe('EXT. FERRY TERMINAL');
  });

  it('completes a location that itself contains a dash', () => {
    const locations = sceneLocations(headings);
    const times = sceneTimes(headings);
    expect(completeSceneHeading('INT. HARBOR MOTEL - RO', locations, times)).toBe(
      'INT. HARBOR MOTEL - ROOM 12',
    );
  });

  it('completes the time of day after the last dash', () => {
    const locations = sceneLocations(headings);
    const times = sceneTimes(headings);
    expect(completeSceneHeading('INT. HARBOR MOTEL - ROOM 12 - NI', locations, times)).toBe(
      'INT. HARBOR MOTEL - ROOM 12 - NIGHT',
    );
    expect(completeSceneHeading('EXT. FERRY TERMINAL - CONT', locations, times)).toBe(
      'EXT. FERRY TERMINAL - CONTINUOUS',
    );
  });

  it('suggests nothing without a prefix, or with nothing typed yet', () => {
    const locations = sceneLocations(headings);
    const times = sceneTimes(headings);
    expect(completeSceneHeading('HARBOR', locations, times)).toBeNull();
    expect(completeSceneHeading('INT. ', locations, times)).toBeNull();
    // A bare dash waits for a letter rather than guessing DAY straight away.
    expect(completeSceneHeading('EXT. FERRY TERMINAL - ', locations, times)).toBeNull();
  });

  it('always extends what is already typed', () => {
    const locations = sceneLocations(headings);
    const times = sceneTimes(headings);
    for (const typed of ['INT. H', 'INT. HARBOR MOTEL - R', 'EXT. FERRY TERMINAL - D']) {
      const completion = completeSceneHeading(typed, locations, times);
      if (completion) expect(completion.startsWith(typed)).toBe(true);
    }
  });
});

describe('completeSceneHeading prefixes', () => {
  it('finishes the prefix a slug line opens with', () => {
    expect(completeSceneHeading('i', [], [])).toBe('INT. ');
    expect(completeSceneHeading('in', [], [])).toBe('INT. ');
    expect(completeSceneHeading('e', [], [])).toBe('EXT. ');
    expect(completeSceneHeading('es', [], [])).toBe('EST. ');
    expect(completeSceneHeading('int./', [], [])).toBe('INT./EXT. ');
    expect(completeSceneHeading('i/', [], [])).toBe('I/E. ');
  });

  it('adds only the space once the prefix is already typed', () => {
    expect(completeSceneHeading('INT.', [], [])).toBe('INT. ');
  });

  it('offers nothing for an empty line or a word that is no prefix', () => {
    expect(completeSceneHeading('', [], [])).toBeNull();
    expect(completeSceneHeading('zz', [], [])).toBeNull();
  });

  it('still completes the location once the prefix is there', () => {
    expect(completeSceneHeading('INT. KIT', ['KITCHEN'], [])).toBe('INT. KITCHEN');
  });
});
