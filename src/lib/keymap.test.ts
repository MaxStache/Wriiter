import { describe, expect, it } from 'vitest';
import {
  assign,
  clear,
  comboFromEvent,
  comboKeys,
  comboLabel,
  matchAction,
  parseOverrides,
  refusal,
  reset,
  resolve,
  withShift,
} from './keymap';

const press = (key: string, mods: Partial<Record<'meta' | 'ctrl' | 'alt' | 'shift', boolean>> = {}, code?: string) => ({
  key,
  code,
  metaKey: !!mods.meta,
  ctrlKey: !!mods.ctrl,
  altKey: !!mods.alt,
  shiftKey: !!mods.shift,
});

describe('reading a key press', () => {
  it('treats ⌘ and Ctrl as the same modifier', () => {
    expect(comboFromEvent(press('b', { meta: true }))).toBe('Mod+B');
    expect(comboFromEvent(press('b', { ctrl: true }))).toBe('Mod+B');
  });

  it('keeps Shift for letters but not for symbols that already show it', () => {
    expect(comboFromEvent(press('S', { meta: true, shift: true }))).toBe('Mod+Shift+S');
    expect(comboFromEvent(press('?', { meta: true, shift: true }))).toBe('Mod+?');
    expect(comboFromEvent(press('+', { meta: true, shift: true }))).toBe('Mod++');
  });

  it('names a Mac option-letter by its key, not the symbol it types', () => {
    expect(comboFromEvent(press('∫', { alt: true }, 'KeyB'))).toBe('Alt+B');
  });

  it('ignores a modifier pressed on its own', () => {
    expect(comboFromEvent(press('Shift', { shift: true }))).toBeNull();
  });
});

describe('matching', () => {
  const keymap = resolve({});

  it('finds the defaults, aliases included', () => {
    expect(matchAction(keymap, press('b', { meta: true }))).toBe('scenes');
    expect(matchAction(keymap, press('=', { meta: true }))).toBe('zoomIn');
    expect(matchAction(keymap, press('+', { meta: true, shift: true }))).toBe('zoomIn');
    expect(matchAction(keymap, press('ArrowDown', { alt: true }))).toBe('nextScene');
    expect(matchAction(keymap, press('ArrowDown', { alt: true, shift: true }))).toBe('moveSceneDown');
    expect(matchAction(keymap, press('z', { meta: true, shift: true }))).toBe('redo');
  });

  it('matches nothing for plain typing', () => {
    expect(matchAction(keymap, press('b'))).toBeNull();
  });
});

describe('remapping', () => {
  it('moves a combo and takes it from whoever held it', () => {
    const next = assign({}, 'find', 'Mod+B');
    const keymap = resolve(next);
    expect(keymap.find).toEqual(['Mod+B']);
    expect(keymap.scenes).toEqual([]);
    expect(matchAction(keymap, press('b', { meta: true }))).toBe('find');
    expect(matchAction(keymap, press('f', { meta: true }))).toBeNull();
  });

  it('reset restores the default and takes it back', () => {
    const moved = assign({}, 'find', 'Mod+B');
    const back = reset(moved, 'scenes');
    const keymap = resolve(back);
    expect(keymap.scenes).toEqual(['Mod+B']);
    expect(keymap.find).toEqual([]);
  });

  it('stores only what differs from the defaults', () => {
    expect(assign({}, 'scenes', 'Mod+B')).toEqual({});
    expect(clear({}, 'infoBar')).toEqual({ infoBar: [] });
  });

  it('refuses keys that writing needs', () => {
    expect(refusal('B')).not.toBeNull();
    expect(refusal('Enter')).not.toBeNull();
    expect(refusal('Mod+C')).not.toBeNull();
    expect(refusal('F5')).toBeNull();
    expect(refusal('Mod+K')).toBeNull();
    expect(refusal('Mod++')).toBeNull();
  });

  it('survives junk in storage', () => {
    expect(parseOverrides('not json')).toEqual({});
    expect(parseOverrides('{"find":["Mod+K"],"nope":["Mod+L"],"scenes":5}')).toEqual({
      find: ['Mod+K'],
    });
  });
});

describe('showing', () => {
  it('draws Mac and other keyboards', () => {
    expect(comboKeys('Mod+Shift+S', true)).toEqual(['⌘', '⇧', 'S']);
    expect(comboKeys('Mod+Shift+S', false)).toEqual(['Ctrl', 'Shift', 'S']);
    expect(comboKeys('Mod++', true)).toEqual(['⌘', '+']);
    expect(comboLabel('Alt+ArrowUp', false)).toBe('Alt+↑');
  });

  it('adds Shift before the key', () => {
    expect(withShift('Mod+G')).toBe('Mod+Shift+G');
    expect(withShift('Mod++')).toBe('Mod+Shift++');
  });
});
