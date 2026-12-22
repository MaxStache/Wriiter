import { describe, expect, it } from 'vitest';
import { fromFdx, isFdx, toFdx } from './fdx';
import { parseElements } from './fountain';
import { element } from './types';

const shape = (text: string) => parseElements(text).map((el) => [el.type, el.text]);

describe('the rest of Fountain', () => {
  it('drops material the writer commented out', () => {
    expect(shape('She waits.\n\n/* She does not.\nNor this. */\n\nHe leaves.')).toEqual([
      ['action', 'She waits.'],
      ['action', 'He leaves.'],
    ]);
  });

  it('drops a synopsis, which is never printed', () => {
    expect(shape('= She finally says it.\n\nShe waits.')).toEqual([['action', 'She waits.']]);
  });

  it('keeps a section as a line of action', () => {
    expect(shape('# ACT ONE\n\nShe waits.')).toEqual([
      ['action', 'ACT ONE'],
      ['action', 'She waits.'],
    ]);
  });

  it('keeps the writer’s notes rather than losing them', () => {
    expect(shape('She waits. [[check this beat]]')).toEqual([
      ['action', 'She waits. [[check this beat]]'],
    ]);
  });

  it('honours forced action and forced cues', () => {
    expect(shape('!INT. NOT A SLUG\n\n@McCLANE\nYippee ki-yay.')).toEqual([
      ['action', 'INT. NOT A SLUG'],
      ['character', 'McCLANE'],
      ['dialogue', 'Yippee ki-yay.'],
    ]);
  });

  it('reads centered text and lyrics as action', () => {
    expect(shape('> THE END <\n\n~Rolling in the deep')).toEqual([
      ['action', 'THE END'],
      ['action', 'Rolling in the deep'],
    ]);
  });
});

describe('Final Draft import', () => {
  const cue = element('character', 'DANNY');
  cue.dual = true;
  const script = {
    title: 'Harbor Motel',
    author: 'Max',
    basedOn: 'Based on the short story by Elena Voss',
    sceneNumbers: false,
    elements: [
      element('scene_heading', 'INT. ROOM - NIGHT'),
      element('action', 'Tom & Jerry <made> noise.'),
      element('character', 'ELENA'),
      element('dialogue', 'I said I would go.'),
      cue,
      element('dialogue', 'You always say that.'),
      element('transition', 'CUT TO:'),
    ],
  };

  it('recognises a Final Draft file', () => {
    expect(isFdx(toFdx(script))).toBe(true);
    expect(isFdx('INT. ROOM - NIGHT')).toBe(false);
  });

  it('round-trips every element and its type', () => {
    const back = fromFdx(toFdx(script), 'Fallback');
    expect(back.elements.map((el) => [el.type, el.text])).toEqual(
      script.elements.map((el) => [el.type, el.text]),
    );
  });

  it('round-trips dual dialogue', () => {
    const back = fromFdx(toFdx(script), 'Fallback');
    expect(back.elements.find((el) => el.text === 'DANNY')?.dual).toBe(true);
    expect(back.elements.find((el) => el.text === 'ELENA')?.dual).toBeUndefined();
  });

  it('round-trips the title page', () => {
    const back = fromFdx(toFdx(script), 'Fallback');
    expect(back.title).toBe('Harbor Motel');
    expect(back.author).toBe('Max');
    expect(back.basedOn).toBe('Based on the short story by Elena Voss');
  });

  it('decodes escaped characters', () => {
    const back = fromFdx(toFdx(script), 'Fallback');
    expect(back.elements[1].text).toBe('Tom & Jerry <made> noise.');
  });

  it('falls back to the file name when there is no title', () => {
    const bare = toFdx({ ...script, title: '', author: '', basedOn: '' });
    expect(fromFdx(bare, 'My Script').title).toBe('My Script');
  });

  it('reads a file written by Final Draft itself', () => {
    const real = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>
<FinalDraft DocumentType="Script" Template="No" Version="5">
  <Content>
    <Paragraph Type="Scene Heading"><Text>EXT. PIER - DAWN</Text></Paragraph>
    <Paragraph Type="Action"><Text>Gulls. </Text><Text>Diesel.</Text></Paragraph>
    <Paragraph Type="Character"><Text>MARGUERITE</Text></Paragraph>
    <Paragraph Type="Dialogue"><Text>You came back.</Text></Paragraph>
  </Content>
</FinalDraft>`;
    expect(fromFdx(real, 'x').elements.map((el) => [el.type, el.text])).toEqual([
      ['scene_heading', 'EXT. PIER - DAWN'],
      ['action', 'Gulls. Diesel.'],
      ['character', 'MARGUERITE'],
      ['dialogue', 'You came back.'],
    ]);
  });
});
