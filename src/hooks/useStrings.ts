import { useSyncExternalStore } from 'react';
import { getLanguageChoice, getStrings, subscribeLanguage } from '../lib/language';
import type { LanguageChoice } from '../lib/language';
import type { Strings } from '../lib/i18n/en';

/** The interface text in the current language; re-renders when it changes. */
export function useStrings(): Strings {
  return useSyncExternalStore(subscribeLanguage, getStrings);
}

export function useLanguageChoice(): LanguageChoice {
  return useSyncExternalStore(subscribeLanguage, getLanguageChoice);
}
