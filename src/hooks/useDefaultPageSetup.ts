import { useSyncExternalStore } from 'react';
import { getDefaultPageSetup, subscribeDefaultPageSetup } from '../lib/pageDefault';
import type { PageSetup } from '../lib/pageSetup';

/** The page setup new scripts start with. */
export function useDefaultPageSetup(): PageSetup {
  return useSyncExternalStore(subscribeDefaultPageSetup, getDefaultPageSetup);
}
