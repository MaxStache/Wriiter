import { DEFAULT_PAGE_SETUP, parsePageSetup } from './pageSetup';
import type { PageSetup } from './pageSetup';

/**
 * The page setup a new script starts with. Each script then keeps its own, so
 * this only ever affects scripts created after it changes.
 */
const STORAGE_KEY = 'wriiter.page';

function readStored(): PageSetup {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? parsePageSetup(JSON.parse(raw)) : DEFAULT_PAGE_SETUP;
  } catch {
    return DEFAULT_PAGE_SETUP;
  }
}

let current: PageSetup = readStored();
const listeners = new Set<() => void>();

export function getDefaultPageSetup(): PageSetup {
  return current;
}

export function setDefaultPageSetup(next: PageSetup): void {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribeDefaultPageSetup(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
