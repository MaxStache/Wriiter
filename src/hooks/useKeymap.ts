import { useSyncExternalStore } from 'react';
import { comboLabel, getKeymap, getOverrides, subscribe } from '../lib/keymap';
import type { ActionId, Keymap, Overrides } from '../lib/keymap';

/** The live keymap, for anything that shows a shortcut. */
export function useKeymap(): Keymap {
  return useSyncExternalStore(subscribe, getKeymap);
}

export function useKeymapOverrides(): Overrides {
  return useSyncExternalStore(subscribe, getOverrides);
}

/** " (⌘B)" for a tooltip, or nothing when the command has no keys. */
export function hint(keymap: Keymap, id: ActionId): string {
  const combo = keymap[id][0];
  return combo ? ` (${comboLabel(combo)})` : '';
}
