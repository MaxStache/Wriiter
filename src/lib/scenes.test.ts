import { describe, expect, it } from 'vitest';
import { moveScene, sceneBlocks } from './scenes';
import { element } from './types';
import type { ScriptElement } from './types';

function script(): ScriptElement[] {
  return [
    element('action', 'FADE IN:'),
    element('scene_heading', 'INT. ONE'),
    element('action', 'One happens.'),
    element('scene_heading', 'INT. TWO'),
    element('action', 'Two happens.'),
    element('character', 'ELENA'),
    element('dialogue', 'Two.'),
    element('scene_heading', 'INT. THREE'),
    element('action', 'Three happens.'),
  ];
}

const headings = (elements: ScriptElement[]) =>
  elements.filter((el) => el.type === 'scene_heading').map((el) => el.text);

describe('sceneBlocks', () => {
  it('runs each scene from its heading to the next', () => {
    expect(sceneBlocks(script())).toEqual([
      { start: 1, end: 3 },
      { start: 3, end: 7 },
      { start: 7, end: 9 },
    ]);
  });

  it('finds nothing in a script with no headings', () => {
    expect(sceneBlocks([element('action', 'Just action.')])).toEqual([]);
  });
});

describe('moveScene', () => {
  it('moves a scene down, taking its contents with it', () => {
    const moved = moveScene(script(), 0, 2);
    expect(headings(moved)).toEqual(['INT. TWO', 'INT. THREE', 'INT. ONE']);
    expect(moved[moved.length - 1].text).toBe('One happens.');
  });

  it('moves a scene up', () => {
    const moved = moveScene(script(), 2, 0);
    expect(headings(moved)).toEqual(['INT. THREE', 'INT. ONE', 'INT. TWO']);
  });

  it('keeps a multi-element scene intact', () => {
    const moved = moveScene(script(), 1, 0);
    expect(moved.slice(1, 5).map((el) => el.text)).toEqual([
      'INT. TWO',
      'Two happens.',
      'ELENA',
      'Two.',
    ]);
  });

  it('leaves anything before the first heading where it is', () => {
    for (const [from, to] of [[0, 2], [2, 0], [1, 2]]) {
      expect(moveScene(script(), from, to)[0].text).toBe('FADE IN:');
    }
  });

  it('never loses or duplicates an element', () => {
    const original = script();
    const moved = moveScene(original, 0, 2);
    expect(moved).toHaveLength(original.length);
    expect(new Set(moved.map((el) => el.id)).size).toBe(original.length);
  });

  it('does nothing for a move that goes nowhere', () => {
    const original = script();
    expect(moveScene(original, 1, 1)).toBe(original);
    expect(moveScene(original, 9, 0)).toBe(original);
  });
});
