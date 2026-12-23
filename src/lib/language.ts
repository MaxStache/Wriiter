import { de } from './i18n/de';
import { en } from './i18n/en';
import type { Strings } from './i18n/en';

/**
 * Which language the interface speaks. Same store shape as the keymap and the
 * writing preferences: one value for the app, kept in localStorage, read
 * through a hook that re-renders when it changes.
 *
 * Adding a language means a strings file typed against en.ts and one line in
 * LANGUAGES; nothing else needs to know.
 */
export type Language = 'en' | 'de';
export type LanguageChoice = 'auto' | Language;

export const LANGUAGES: Record<Language, { name: string; strings: Strings }> = {
  en: { name: 'English', strings: en },
  de: { name: 'Deutsch', strings: de },
};

const STORAGE_KEY = 'wriiter.language';

function readChoice(): LanguageChoice {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored === 'auto' || (stored && stored in LANGUAGES)) return stored as LanguageChoice;
  } catch {
    /* no storage: follow the browser */
  }
  return 'auto';
}

/** The first of the browser's preferred languages that Wriiter speaks, else English. */
export function browserLanguage(preferred?: readonly string[]): Language {
  let list = preferred;
  if (!list) {
    try {
      list = navigator.languages?.length ? navigator.languages : [navigator.language];
    } catch {
      list = [];
    }
  }
  for (const tag of list) {
    const base = tag.toLowerCase().split('-')[0];
    if (base in LANGUAGES) return base as Language;
  }
  return 'en';
}

let choice: LanguageChoice = readChoice();
let language: Language = choice === 'auto' ? browserLanguage() : choice;
const listeners = new Set<() => void>();

function announce() {
  try {
    document.documentElement.lang = language;
  } catch {
    /* no document, as in tests */
  }
}
announce();

export function getLanguageChoice(): LanguageChoice {
  return choice;
}

export function getLanguage(): Language {
  return language;
}

/** The interface text in the current language. Stable per language. */
export function getStrings(): Strings {
  return LANGUAGES[language].strings;
}

export function setLanguageChoice(next: LanguageChoice): void {
  choice = next;
  language = next === 'auto' ? browserLanguage() : next;
  try {
    if (next === 'auto') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* kept for this session only */
  }
  announce();
  for (const listener of listeners) listener();
}

export function subscribeLanguage(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
