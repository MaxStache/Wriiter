import { useSyncExternalStore } from 'react';
import { getDefaultTerms, subscribeDefaultTerms } from '../lib/termsDefault';
import type { ScriptTerms } from '../lib/terms';

/** The terms new scripts start with. */
export function useDefaultTerms(): ScriptTerms {
  return useSyncExternalStore(subscribeDefaultTerms, getDefaultTerms);
}
