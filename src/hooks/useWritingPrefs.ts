import { useSyncExternalStore } from 'react';
import { getWritingPrefs, subscribeWritingPrefs } from '../lib/writingPrefs';
import type { WritingPrefs } from '../lib/writingPrefs';

/** The live writing preferences, for anything that shows or depends on them. */
export function useWritingPrefs(): WritingPrefs {
  return useSyncExternalStore(subscribeWritingPrefs, getWritingPrefs);
}
