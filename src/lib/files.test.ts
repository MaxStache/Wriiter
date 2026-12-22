import { describe, expect, it } from 'vitest';
import { parse, serialize } from './files';
import { sampleScript } from './sample';
import { element } from './types';

describe('the .wriiter file format', () => {
  it('round-trips a script', () => {
    const restored = parse(serialize(sampleScript));
    expect(restored.title).toBe(sampleScript.title);
    expect(restored.elements).toHaveLength(sampleScript.elements.length);
    expect(restored.elements.map((e) => [e.type, e.text])).toEqual(
      sampleScript.elements.map((e) => [e.type, e.text]),
    );
  });

  it('gives restored elements fresh ids', () => {
    const restored = parse(serialize(sampleScript));
    const original = new Set(sampleScript.elements.map((e) => e.id));
    for (const el of restored.elements) expect(original.has(el.id)).toBe(false);
    expect(new Set(restored.elements.map((e) => e.id)).size).toBe(restored.elements.length);
  });

  it('writes a format marker and a version', () => {
    const written = JSON.parse(serialize(sampleScript));
    expect(written.format).toBe('wriiter');
    expect(written.version).toBe(1);
  });

  it('refuses things that are not scripts', () => {
    expect(() => parse('not json at all')).toThrow(/valid JSON/);
    expect(() => parse('{"hello":true}')).toThrow(/Wriiter script/);
    expect(() => parse('{"format":"wriiter","version":1,"script":{}}')).toThrow(/no elements/);
  });

  it('repairs a script with missing or unknown fields', () => {
    const restored = parse(
      JSON.stringify({
        format: 'wriiter',
        version: 1,
        script: { elements: [{ type: 'nonsense', text: 'Hello' }, { type: 'dialogue' }] },
      }),
    );
    expect(restored.title).toBe('Untitled');
    expect(restored.elements[0].type).toBe('action');
    expect(restored.elements[1].text).toBe('');
  });

  it('survives text that would break JSON if mishandled', () => {
    const tricky = {
      ...sampleScript,
      elements: [element('action', 'Quotes " and \\ and \n newline and — dash')],
    };
    expect(parse(serialize(tricky)).elements[0].text).toBe(tricky.elements[0].text);
  });
});
