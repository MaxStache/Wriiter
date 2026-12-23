/**
 * Remappable keyboard shortcuts.
 *
 * A combo is a string such as "Mod+Shift+S" or "Alt+ArrowUp". `Mod` is ⌘ on a
 * Mac and Ctrl elsewhere; either key counts, as it always has here. Every
 * command has a list of combos so a default can have an alias (⌘= and ⌘+ are
 * both "bigger"); remapping a command replaces the whole list with one combo.
 *
 * Only the user's changes are stored, so a default changed in a later version
 * reaches everyone who has not touched that command.
 */

export type ActionId =
  | 'undo'
  | 'redo'
  | 'type1'
  | 'type2'
  | 'type3'
  | 'type4'
  | 'type5'
  | 'type6'
  | 'type7'
  | 'toggleDual'
  | 'prevScene'
  | 'nextScene'
  | 'moveSceneUp'
  | 'moveSceneDown'
  | 'goTo'
  | 'find'
  | 'scenes'
  | 'zoomFit'
  | 'zoomOut'
  | 'zoomIn'
  | 'infoBar'
  | 'save'
  | 'saveAs'
  | 'exportPdf'
  | 'shortcuts';

export interface ActionInfo {
  id: ActionId;
  what: string;
  group: 'Writing' | 'Moving around' | 'The page' | 'Files';
  defaults: string[];
}

export const ACTIONS: ActionInfo[] = [
  { id: 'undo', what: 'Undo', group: 'Writing', defaults: ['Mod+Z'] },
  { id: 'redo', what: 'Redo', group: 'Writing', defaults: ['Mod+Shift+Z'] },
  { id: 'type1', what: 'Scene heading', group: 'Writing', defaults: ['Mod+1'] },
  { id: 'type2', what: 'Action', group: 'Writing', defaults: ['Mod+2'] },
  { id: 'type3', what: 'Character', group: 'Writing', defaults: ['Mod+3'] },
  { id: 'type4', what: 'Parenthetical', group: 'Writing', defaults: ['Mod+4'] },
  { id: 'type5', what: 'Dialogue', group: 'Writing', defaults: ['Mod+5'] },
  { id: 'type6', what: 'Transition', group: 'Writing', defaults: ['Mod+6'] },
  { id: 'type7', what: 'Shot', group: 'Writing', defaults: ['Mod+7'] },
  { id: 'toggleDual', what: 'Dual dialogue on or off', group: 'Writing', defaults: ['Mod+D'] },

  { id: 'prevScene', what: 'Previous scene', group: 'Moving around', defaults: ['Alt+ArrowUp'] },
  { id: 'nextScene', what: 'Next scene', group: 'Moving around', defaults: ['Alt+ArrowDown'] },
  {
    id: 'moveSceneUp',
    what: 'Move this scene up',
    group: 'Moving around',
    defaults: ['Alt+Shift+ArrowUp'],
  },
  {
    id: 'moveSceneDown',
    what: 'Move this scene down',
    group: 'Moving around',
    defaults: ['Alt+Shift+ArrowDown'],
  },
  {
    id: 'goTo',
    what: 'Go to a page · next match while finding',
    group: 'Moving around',
    defaults: ['Mod+G'],
  },
  { id: 'find', what: 'Find and replace', group: 'Moving around', defaults: ['Mod+F'] },
  { id: 'scenes', what: 'Scene list', group: 'Moving around', defaults: ['Mod+B'] },

  { id: 'zoomFit', what: 'Fit the window', group: 'The page', defaults: ['Mod+0'] },
  { id: 'zoomOut', what: 'Smaller', group: 'The page', defaults: ['Mod+-'] },
  { id: 'zoomIn', what: 'Bigger', group: 'The page', defaults: ['Mod+=', 'Mod++'] },
  { id: 'infoBar', what: 'Show or hide the info bar', group: 'The page', defaults: ['Mod+J'] },

  { id: 'save', what: 'Save to a file', group: 'Files', defaults: ['Mod+S'] },
  { id: 'saveAs', what: 'Save to a new file', group: 'Files', defaults: ['Mod+Shift+S'] },
  { id: 'exportPdf', what: 'Export a PDF', group: 'Files', defaults: ['Mod+E'] },
  { id: 'shortcuts', what: 'This list of shortcuts', group: 'Files', defaults: ['Mod+/', 'Mod+?'] },
];

const BY_ID = new Map(ACTIONS.map((a) => [a.id, a]));

/** The commands that run inside a line, in the order of ⌘1…7. */
export const TYPE_ACTIONS: ActionId[] = [
  'type1',
  'type2',
  'type3',
  'type4',
  'type5',
  'type6',
  'type7',
];

/** Only what differs from the defaults. An empty list means "no keys". */
export type Overrides = Partial<Record<ActionId, string[]>>;
export type Keymap = Record<ActionId, string[]>;

export function resolve(overrides: Overrides): Keymap {
  const map = {} as Keymap;
  for (const action of ACTIONS) map[action.id] = overrides[action.id] ?? action.defaults;
  return map;
}

// ---------- reading a key press ----------

const MODIFIER_KEYS = new Set(['Meta', 'Control', 'Alt', 'Shift', 'AltGraph', 'CapsLock', 'Fn', 'OS']);

interface KeyLike {
  key: string;
  code?: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
}

function keyName(event: KeyLike): string | null {
  const { key, code } = event;
  if (!key || MODIFIER_KEYS.has(key) || key === 'Dead' || key === 'Unidentified') return null;

  // ⌥ on a Mac turns a letter or a digit into a symbol (⌥B is ∫), so the
  // physical key is the only stable name for it.
  if (event.altKey && code) {
    const letter = /^Key([A-Z])$/.exec(code);
    if (letter) return letter[1];
    const digit = /^Digit(\d)$/.exec(code);
    if (digit) return digit[1];
  }

  if (key === ' ') return 'Space';
  if (key.length === 1) return key.toUpperCase();
  return key;
}

/**
 * Shift is part of a combo only when it does not already show in the key.
 * ⇧/ arrives as "?", so "Mod+?" is the whole story and "Mod+Shift+?" would
 * never be typed the same way twice across keyboard layouts.
 */
function shiftCounts(name: string): boolean {
  return name.length > 1 || /[A-Z0-9]/.test(name);
}

/** The combo a key press spells, or null for a modifier pressed on its own. */
export function comboFromEvent(event: KeyLike): string | null {
  const name = keyName(event);
  if (!name) return null;
  const parts: string[] = [];
  if (event.metaKey || event.ctrlKey) parts.push('Mod');
  if (event.altKey) parts.push('Alt');
  if (event.shiftKey && shiftCounts(name)) parts.push('Shift');
  parts.push(name);
  return parts.join('+');
}

/** Which command, if any, this key press runs. */
export function matchAction(keymap: Keymap, event: KeyLike): ActionId | null {
  const combo = comboFromEvent(event);
  if (!combo) return null;
  for (const action of ACTIONS) {
    if (keymap[action.id].includes(combo)) return action.id;
  }
  return null;
}

// ---------- what may be bound ----------

/** Keys the editor or the browser need for themselves. */
const RESERVED = new Set([
  'Mod+A',
  'Mod+C',
  'Mod+V',
  'Mod+X',
  'Mod+Q',
  'Mod+W',
  'Mod+T',
  'Mod+N',
  'Mod+R',
  'Mod+L',
]);

/** Why a combo cannot be used. The interface says each in the writer's language. */
export type Refusal = 'reserved' | 'writing' | 'bare';

/** Why this combo cannot be used, or null if it can. */
export function refusal(combo: string): Refusal | null {
  const parts = combo.split('+');
  // "Mod++" splits into an empty last part: the key is the plus sign.
  const key = parts[parts.length - 1] === '' ? '+' : parts[parts.length - 1];
  const modified = parts.includes('Mod') || parts.includes('Alt');

  if (RESERVED.has(combo)) return 'reserved';
  if (['Enter', 'Tab', 'Escape', 'Backspace', 'Delete'].includes(key) && !modified) {
    return 'writing';
  }
  if (/^F\d{1,2}$/.test(key)) return null;
  if (!modified) return 'bare';
  return null;
}

/** Commands other than `except` that already use this combo. */
export function holders(keymap: Keymap, combo: string, except: ActionId): ActionId[] {
  return ACTIONS.filter((a) => a.id !== except && keymap[a.id].includes(combo)).map((a) => a.id);
}

/**
 * Bind `combo` to `id` alone. Anything else holding it lets go, so a combo
 * never runs two commands. Returns the new overrides with defaults pruned.
 */
export function assign(overrides: Overrides, id: ActionId, combo: string): Overrides {
  const keymap = resolve(overrides);
  const next: Overrides = { ...overrides, [id]: [combo] };
  for (const other of holders(keymap, combo, id)) {
    next[other] = keymap[other].filter((c) => c !== combo);
  }
  return prune(next);
}

export function clear(overrides: Overrides, id: ActionId): Overrides {
  return prune({ ...overrides, [id]: [] });
}

/** Back to the default, which may take its combo back from another command. */
export function reset(overrides: Overrides, id: ActionId): Overrides {
  const defaults = BY_ID.get(id)!.defaults;
  let next: Overrides = { ...overrides };
  delete next[id];
  for (const combo of defaults) {
    const keymap = resolve(next);
    for (const other of holders(keymap, combo, id)) {
      next = { ...next, [other]: keymap[other].filter((c) => c !== combo) };
    }
  }
  return prune(next);
}

function same(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((c, i) => c === b[i]);
}

function prune(overrides: Overrides): Overrides {
  const out: Overrides = {};
  for (const action of ACTIONS) {
    const value = overrides[action.id];
    if (value && !same(value, action.defaults)) out[action.id] = value;
  }
  return out;
}

// ---------- showing a combo ----------

export const IS_MAC =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

const MAC_NAMES: Record<string, string> = {
  Mod: '⌘',
  Alt: '⌥',
  Shift: '⇧',
};

const KEY_NAMES: Record<string, string> = {
  ArrowUp: '↑',
  ArrowDown: '↓',
  ArrowLeft: '←',
  ArrowRight: '→',
  '-': '−',
  Space: 'Space',
  Escape: 'Esc',
  Backspace: '⌫',
  Enter: 'Enter',
};

/** A combo as the keys to draw: ["⌘", "⇧", "S"] or ["Ctrl", "Shift", "S"]. */
export function comboKeys(combo: string, mac = IS_MAC): string[] {
  const parts = combo.endsWith('++') ? [...combo.slice(0, -2).split('+').filter(Boolean), '+'] : combo.split('+');
  return parts.map((part, i) => {
    if (i < parts.length - 1) {
      if (mac) return MAC_NAMES[part] ?? part;
      return part === 'Mod' ? 'Ctrl' : part;
    }
    return KEY_NAMES[part] ?? part;
  });
}

/** One line of text, for a tooltip: "⌘B" or "Ctrl+B". */
export function comboLabel(combo: string, mac = IS_MAC): string {
  return comboKeys(combo, mac).join(mac ? '' : '+');
}

/** The same combo with ⇧ added, as ⇧ reverses "go to" while finding. */
export function withShift(combo: string): string {
  if (combo.includes('Shift+')) return combo;
  const at = combo.endsWith('++') ? combo.length - 1 : combo.lastIndexOf('+') + 1;
  return `${combo.slice(0, at)}Shift+${combo.slice(at)}`;
}

export function actionInfo(id: ActionId): ActionInfo {
  return BY_ID.get(id)!;
}

// ---------- storage ----------

const STORAGE_KEY = 'wriiter.keymap';

export function parseOverrides(raw: string | null): Overrides {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Overrides = {};
    for (const action of ACTIONS) {
      const value = (parsed as Record<string, unknown>)[action.id];
      if (Array.isArray(value) && value.every((c) => typeof c === 'string')) {
        out[action.id] = value as string[];
      }
    }
    return out;
  } catch {
    return {};
  }
}

function readStored(): Overrides {
  try {
    return parseOverrides(localStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

/**
 * One keymap for the whole app. The key handlers read it at the moment a key
 * is pressed, so a remap takes effect without anything re-rendering.
 */
let overrides: Overrides = readStored();
let keymap: Keymap = resolve(overrides);
const listeners = new Set<() => void>();

export function getKeymap(): Keymap {
  return keymap;
}

export function getOverrides(): Overrides {
  return overrides;
}

export function setOverrides(next: Overrides): void {
  overrides = next;
  keymap = resolve(next);
  try {
    if (Object.keys(next).length === 0) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
