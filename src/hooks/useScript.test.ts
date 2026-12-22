import { describe, it, expect } from 'vitest';
import { reducer, type EditorState } from './useScript';
import { element } from '../lib/types';

const start = (els: ReturnType<typeof element>[]): EditorState => ({
  script: { title: 'T', author: 'A', basedOn: '', sceneNumbers: false, elements: els },
  caret: null, past: [], future: [], lastTextEdit: null,
});

const texts = (s: EditorState) => s.script.elements.map((e) => `${e.type}:${e.text}`);

describe('editing keeps the writer\u2019s text', () => {
  it('survives a round trip through a capitalised type', () => {
    const a = element('action', 'Rain needles the window.');
    let s = start([a]);
    s = reducer(s, { kind: 'setType', id: a.id, type: 'character' });
    s = reducer(s, { kind: 'setType', id: a.id, type: 'action' });
    expect(texts(s)).toEqual(['action:Rain needles the window.']);
  });

  it('keeps a speech readable when it is merged into its cue', () => {
    const cue = element('character', 'ELENA');
    const line = element('dialogue', "I'm not asking you to forgive it.");
    let s = start([cue, line]);
    s = reducer(s, { kind: 'mergeWithPrevious', id: line.id });
    expect(texts(s)).toEqual(["character:ELENAI'm not asking you to forgive it."]);
  });

  it('merging dialogue into a cue does not shout', () => {
    const cue = element('character', 'ELENA');
    const line = element('dialogue', "I'm not asking you to forgive it.");
    let s = start([cue, line]);
    s = reducer(s, { kind: 'mergeWithPrevious', id: line.id });
    expect(texts(s)[0]).not.toContain('FORGIVE');
  });

  it('merging same-type halves is lossless', () => {
    const one = element('dialogue', 'Ten minutes. ');
    const two = element('dialogue', "Then I'm gone.");
    let s = start([one, two]);
    s = reducer(s, { kind: 'mergeWithPrevious', id: two.id });
    expect(texts(s)).toEqual(["dialogue:Ten minutes. Then I'm gone."]);
  });

  it('pasting prose into a cue does not shout', () => {
    const cue = element('character', 'ELENA');
    let s = start([cue]);
    s = reducer(s, { kind: 'replaceRange', id: cue.id, start: 5, end: 5, text: ' and the rest' });
    expect(texts(s)[0]).toBe('character:ELENA and the rest');
  });
});
