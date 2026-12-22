import type { ScriptElement } from './types';

export interface Match {
  elementId: string;
  /** Offsets within that element's text. */
  start: number;
  end: number;
}

/** Every occurrence of `query`, in script order, ignoring case. */
export function findMatches(elements: ScriptElement[], query: string): Match[] {
  if (query.length === 0) return [];
  const needle = query.toLowerCase();
  const matches: Match[] = [];

  for (const el of elements) {
    const haystack = el.text.toLowerCase();
    let from = 0;
    for (;;) {
      const at = haystack.indexOf(needle, from);
      if (at === -1) break;
      matches.push({ elementId: el.id, start: at, end: at + needle.length });
      from = at + needle.length;
    }
  }

  return matches;
}
