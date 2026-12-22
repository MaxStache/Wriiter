import type { ScriptElement } from './types';

/**
 * Dual dialogue: two speeches printed side by side.
 *
 * A cue marked `dual` plays beside the speech before it. Pagination and the
 * PDF need the pair as one unit — it occupies the height of the taller column
 * — so elements are grouped before either of them sees the script.
 */

export type Group =
  | { kind: 'single'; index: number }
  | { kind: 'dual'; left: number[]; right: number[] };

/** One speech: a cue and everything spoken under it. */
export function speechEnd(elements: ScriptElement[], start: number): number {
  let end = start + 1;
  while (
    end < elements.length &&
    (elements[end].type === 'parenthetical' || elements[end].type === 'dialogue')
  ) {
    end += 1;
  }
  return end;
}

function indices(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i < to; i++) out.push(i);
  return out;
}

export function groupElements(elements: ScriptElement[]): Group[] {
  const groups: Group[] = [];
  let i = 0;

  while (i < elements.length) {
    const el = elements[i];

    if (el.type === 'character') {
      const end = speechEnd(elements, i);
      const next = elements[end];

      // The speech after this one is marked dual, so the two pair up.
      if (next && next.type === 'character' && next.dual) {
        const rightEnd = speechEnd(elements, end);
        groups.push({ kind: 'dual', left: indices(i, end), right: indices(end, rightEnd) });
        i = rightEnd;
        continue;
      }

      for (const index of indices(i, end)) groups.push({ kind: 'single', index });
      i = end;
      continue;
    }

    groups.push({ kind: 'single', index: i });
    i += 1;
  }

  return groups;
}

/**
 * Which cue governs the speech the caret is in, so a keystroke can pair it
 * with the speech above. Returns -1 when the caret is not in a speech.
 */
export function speechCue(elements: ScriptElement[], index: number): number {
  for (let i = index; i >= 0; i--) {
    const type = elements[i].type;
    if (type === 'character') return i;
    if (type !== 'parenthetical' && type !== 'dialogue') return -1;
  }
  return -1;
}

/** True when the speech starting at `cue` has another speech directly above it. */
export function canPairWithPrevious(elements: ScriptElement[], cue: number): boolean {
  if (cue <= 0 || elements[cue]?.type !== 'character') return false;
  const previous = speechCue(elements, cue - 1);
  return previous !== -1 && !elements[previous].dual;
}
