import { describe, expect, it } from 'vitest';
import { toFdx } from './fdx';
import { parseElements, parseScreenplay, toFountain } from './fountain';
import { sampleScript } from './sample';
import { element } from './types';
import type { Script } from './types';

const script: Script = {
  ...sampleScript,
  title: 'Harbor Motel',
  author: 'Max',
  basedOn: 'Based on the short story by Elena Voss',
};

describe('Fountain export', () => {
  it('round-trips every element through its own parser', () => {
    const reparsed = parseElements(toFountain(script).split('\n\n').slice(1).join('\n\n'));
    expect(reparsed.map((el) => [el.type, el.text])).toEqual(
      script.elements.map((el) => [el.type, el.text]),
    );
  });

  it('round-trips the title page', () => {
    const parsed = parseScreenplay(toFountain(script));
    expect(parsed.title).toBe('Harbor Motel');
    expect(parsed.author).toBe('Max');
    expect(parsed.basedOn).toBe('Based on the short story by Elena Voss');
  });

  it('keeps a speech together and gives other elements air', () => {
    const text = toFountain({
      ...script,
      title: '',
      author: '',
      basedOn: '',
      elements: [
        element('action', 'She waits.'),
        element('character', 'ELENA'),
        element('parenthetical', '(quietly)'),
        element('dialogue', 'Hello.'),
      ],
    });
    expect(text.trim()).toBe('She waits.\n\nELENA\n(quietly)\nHello.');
  });

  it('forces a slug that does not start INT. or EXT.', () => {
    const text = toFountain({ ...script, title: '', author: '', basedOn: '',
      elements: [element('scene_heading', 'A ROOM SOMEWHERE')] });
    expect(text.trim()).toBe('.A ROOM SOMEWHERE');
    expect(parseElements(text)[0].type).toBe('scene_heading');
  });
});

describe('Final Draft export', () => {
  it('writes one paragraph per element, correctly typed', () => {
    const xml = toFdx(script);
    expect(xml).toContain('<Paragraph Type="Scene Heading"><Text>INT. HARBOR MOTEL - ROOM 12 - NIGHT</Text></Paragraph>');
    expect(xml).toContain('<Paragraph Type="Character"><Text>ELENA</Text></Paragraph>');
    expect(xml).toContain('<Paragraph Type="Parenthetical"><Text>(quietly)</Text></Paragraph>');
    expect((xml.match(/<Paragraph /g) ?? []).length).toBeGreaterThanOrEqual(
      script.elements.length,
    );
  });

  it('escapes characters that would break the XML', () => {
    const xml = toFdx({
      ...script,
      elements: [element('action', 'Tom & Jerry <made> "noise"')],
    });
    expect(xml).toContain('Tom &amp; Jerry &lt;made&gt; &quot;noise&quot;');
    expect(xml).not.toContain('<made>');
  });

  it('carries the title page', () => {
    expect(toFdx(script)).toContain('<TitlePage>');
    expect(toFdx({ ...script, title: '', author: '', basedOn: '' })).not.toContain('<TitlePage>');
  });

  it('declares itself a Final Draft document', () => {
    expect(toFdx(script).startsWith('<?xml version="1.0"')).toBe(true);
    expect(toFdx(script)).toContain('<FinalDraft DocumentType="Script"');
  });
});
