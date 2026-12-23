import { useSyncExternalStore } from 'react';
import { getGoal, subscribeGoal } from '../lib/goal';
import type { GoalState } from '../lib/goal';

/** The daily goal and today's counts. */
export function useGoal(): GoalState {
  return useSyncExternalStore(subscribeGoal, getGoal);
}
