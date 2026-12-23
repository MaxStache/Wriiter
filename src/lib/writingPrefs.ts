import { EXTENSIONS, SUCCESSOR, TIMES_OF_DAY } from './elementRules';
import type { ElementType } from './types';

/**
 * How the editor behaves while you type. One set for the whole app, kept in
 * localStorage and read at the moment it matters (a keystroke, an Enter), so a
 * change takes effect without anything re-rendering. Same shape as the keymap.
 */
export interface WritingPrefs {
  /** "straight" quotes become “curly” ones. */
  smartQuotes: boolean;
  /** Two hyphens become an em dash. */
  emDash: boolean;
  /** The first letter of a sentence is capitalised. */
  autoCapitals: boolean;
  /** An action line starting "int." or "cut to" becomes a heading or transition. */
  autoTypes: boolean;
  /** Finish character names and their extensions as you type a cue. */
  completeNames: boolean;
  /** Finish INT./EXT., locations and times of day in a scene heading. */
  completeHeadings: boolean;
  /** What Enter starts after each type, where it differs from the default. */
  enterAfter: Partial<Record<ElementType, ElementType>>;
  /** Extensions of your own, offered after the built-in ones. */
  extensions: string[];
  /** Times of day of your own, offered before the built-in ones. */
  times: string[];
}

export const DEFAULT_WRITING_PREFS: WritingPrefs = {
  smartQuotes: true,
  emDash: true,
  autoCapitals: true,
  autoTypes: true,
  completeNames: true,
  completeHeadings: true,
  enterAfter: {},
  extensions: [],
  times: [],
};

const STORAGE_KEY = 'wriiter.writing';
const TYPES = Object.keys(SUCCESSOR) as ElementType[];
const FLAGS = [
  'smartQuotes',
  'emDash',
  'autoCapitals',
  'autoTypes',
  'completeNames',
  'completeHeadings',
] as const;

/** Upper case, single spaces, no brackets: the form a word list entry is used in. */
export function cleanWord(raw: string): string {
  return raw
    .replace(/[()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toUpperCase();
}

function cleanList(value: unknown, builtIn: string[]): string[] {
  if (!Array.isArray(value)) return [];
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const word = cleanWord(item);
    if (word && !out.includes(word) && !builtIn.includes(word)) out.push(word);
  }
  return out;
}

/** Anything unreadable or out of date falls back to the default, key by key. */
export function parseWritingPrefs(raw: string | null): WritingPrefs {
  if (!raw) return DEFAULT_WRITING_PREFS;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return DEFAULT_WRITING_PREFS;
    const out: WritingPrefs = { ...DEFAULT_WRITING_PREFS, enterAfter: {} };
    for (const flag of FLAGS) {
      if (typeof parsed[flag] === 'boolean') out[flag] = parsed[flag] as boolean;
    }
    const enter = parsed.enterAfter as Record<string, unknown> | undefined;
    if (enter && typeof enter === 'object') {
      for (const type of TYPES) {
        const next = enter[type];
        if (typeof next === 'string' && TYPES.includes(next as ElementType)) {
          if (next !== SUCCESSOR[type]) out.enterAfter[type] = next as ElementType;
        }
      }
    }
    out.extensions = cleanList(parsed.extensions, EXTENSIONS);
    out.times = cleanList(parsed.times, TIMES_OF_DAY);
    return out;
  } catch {
    return DEFAULT_WRITING_PREFS;
  }
}

function readStored(): WritingPrefs {
  try {
    return parseWritingPrefs(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_WRITING_PREFS;
  }
}

let prefs: WritingPrefs = readStored();
const listeners = new Set<() => void>();

export function getWritingPrefs(): WritingPrefs {
  return prefs;
}

export function setWritingPrefs(patch: Partial<WritingPrefs>): void {
  prefs = { ...prefs, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribeWritingPrefs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** What Enter starts after an element of this type. */
export function successorOf(type: ElementType, current: WritingPrefs = prefs): ElementType {
  return current.enterAfter[type] ?? SUCCESSOR[type];
}

/** Sets what Enter starts after one type; picking the default clears the override. */
export function withSuccessor(
  current: WritingPrefs,
  type: ElementType,
  next: ElementType,
): Partial<WritingPrefs> {
  const enterAfter = { ...current.enterAfter };
  if (next === SUCCESSOR[type]) delete enterAfter[type];
  else enterAfter[type] = next;
  return { enterAfter };
}

/** Every extension on offer: the script's own terms first, then yours. */
export function allExtensions(
  current: WritingPrefs = prefs,
  builtIn: string[] = EXTENSIONS,
): string[] {
  return [...new Set([...builtIn, ...current.extensions])];
}
