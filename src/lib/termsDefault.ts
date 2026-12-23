import { DEFAULT_SCRIPT_TERMS, parseScriptTerms } from './terms';
import type { ScriptTerms } from './terms';

/**
 * The terms a new script starts with. Each script then keeps its own, so this
 * only ever affects scripts created after it changes.
 */
const STORAGE_KEY = 'wriiter.terms';

function readStored(): ScriptTerms {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return (raw && parseScriptTerms(JSON.parse(raw))) || DEFAULT_SCRIPT_TERMS;
  } catch {
    return DEFAULT_SCRIPT_TERMS;
  }
}

let current: ScriptTerms = readStored();
const listeners = new Set<() => void>();

export function getDefaultTerms(): ScriptTerms {
  return current;
}

export function setDefaultTerms(next: ScriptTerms): void {
  current = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* kept for this session only */
  }
  for (const listener of listeners) listener();
}

export function subscribeDefaultTerms(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
