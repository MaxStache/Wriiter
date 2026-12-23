import { describe, expect, it } from 'vitest';
import { completeSceneHeading, promoteType, splitSlug } from './elementRules';
import { sceneList } from './scenes';
import { PRESETS, cleanTerm, kindTag, parseScriptTerms, resolveTerms, withTerm } from './terms';
import { element } from './types';

describe('resolveTerms', () => {
  it('is English for a script without terms', () => {
    expect(resolveTerms(undefined).interior).toBe('INT.');
  });

  it('puts a script’s own terms over its preset', () => {
    const terms = resolveTerms({ preset: 'de', custom: { interior: 'I.' } });
    expect(terms.interior).toBe('I.');
    expect(terms.exterior).toBe('AUSSEN.');
  });
});

describe('editing terms', () => {
  it('cleans each term into the form it is used in', () => {
    expect(cleanTerm('interior', ' innen. ')).toBe('INNEN.');
    expect(cleanTerm('more', '(mehr)')).toBe('MEHR');
    expect(cleanTerm('writtenBy', '  Drehbuch   von ')).toBe('Drehbuch von');
  });

  it('a term set back to the preset is no longer a change', () => {
    const changed = withTerm({ preset: 'de' }, 'interior', 'i.');
    expect(changed.custom).toEqual({ interior: 'I.' });
    expect(withTerm(changed, 'interior', 'innen.')).toEqual({ preset: 'de' });
    expect(withTerm(changed, 'interior', '')).toEqual({ preset: 'de' });
  });

  it('reads only valid stored terms', () => {
    expect(parseScriptTerms({ preset: 'xx' })).toBeUndefined();
    expect(parseScriptTerms({ preset: 'de', custom: { interior: 'i.', bogus: 1 } })).toEqual({
      preset: 'de',
      custom: { interior: 'I.' },
    });
  });
});

describe('reading headings in any terms', () => {
  it('splits German headings, and English ones in a German script', () => {
    const de = resolveTerms({ preset: 'de' });
    expect(splitSlug('INNEN. KÜCHE - NACHT', de)).toMatchObject({ location: 'KÜCHE', time: 'NACHT' });
    expect(splitSlug('INT. KITCHEN - NIGHT', de)).toMatchObject({ location: 'KITCHEN' });
  });

  it('knows a custom prefix only in the script that has it', () => {
    const custom = resolveTerms({ preset: 'de', custom: { interior: 'DRINNEN.' } });
    expect(splitSlug('DRINNEN. BAR - TAG', custom)).toMatchObject({ location: 'BAR' });
    expect(splitSlug('DRINNEN. BAR - TAG')).toBeNull();
  });

  it('classifies the kind of each scene', () => {
    const de = resolveTerms({ preset: 'de' });
    const elements = [
      element('scene_heading', 'INNEN. KÜCHE - NACHT'),
      element('scene_heading', 'AUSSEN. GARTEN - TAG'),
      element('scene_heading', 'I./A. AUTO - SPÄTER'),
    ];
    const kinds = sceneList(elements, [], de).map((scene) => scene.kind);
    expect(kinds).toEqual(['int', 'ext', 'both']);
    expect(kindTag('both', de)).toBe('INNEN/AUSSEN');
  });

  it('turns a German action line into a heading or transition', () => {
    const de = resolveTerms({ preset: 'de' });
    expect(promoteType('action', 'innen. ', de)).toBe('scene_heading');
    expect(promoteType('action', 'schnitt auf', de)).toBe('transition');
  });

  it('never mistakes a sentence for a short prefix', () => {
    const short = resolveTerms({ preset: 'de', custom: { interior: 'I.', exterior: 'A.' } });
    expect(promoteType('action', 'A man walks in', short)).toBeNull();
    expect(promoteType('action', 'a. ', short)).toBe('scene_heading');
  });

  it('completes the script’s own prefixes and times', () => {
    const de = resolveTerms({ preset: 'de' });
    expect(completeSceneHeading('in', [], de.times, de)).toBe('INNEN. ');
    expect(completeSceneHeading('INNEN. KÜCHE - na', [], de.times, de)).toBe('INNEN. KÜCHE - NACHT');
  });

  it('English stays as it was', () => {
    expect(completeSceneHeading('i', [], PRESETS.en.times)).toBe('INT. ');
    expect(promoteType('action', 'int. ')).toBe('scene_heading');
    expect(promoteType('action', 'cut to:')).toBe('transition');
  });
});
