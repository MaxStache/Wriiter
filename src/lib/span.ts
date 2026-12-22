import { ELEMENT_STYLES } from './layout';
import { element } from './types';
import type { ScriptElement } from './types';

/**
 * A selection that crosses elements.
 *
 * Each element is its own editing host, so the browser cannot carry a
 * selection from one to the next. The editor tracks that selection itself:
 * two points in the element list, which these pure functions turn into
 * covered ranges, text and elements.
 */
export interface Span {
  anchorId: string;
  anchorOffset: number;
  focusId: string;
  focusOffset: number;
}

/** The same two points, sorted into document order. */
export interface SpanRange {
  startId: string;
  startOffset: number;
  endId: string;
  endOffset: number;
}

export interface CoveredRange {
  id: string;
  start: number;
  end: number;
}

export function orderSpan(elements: ScriptElement[], span: Span): SpanRange | null {
  const anchor = elements.findIndex((el) => el.id === span.anchorId);
  const focus = elements.findIndex((el) => el.id === span.focusId);
  if (anchor < 0 || focus < 0) return null;

  const forwards =
    anchor < focus || (anchor === focus && span.anchorOffset <= span.focusOffset);

  return forwards
    ? {
        startId: span.anchorId,
        startOffset: span.anchorOffset,
        endId: span.focusId,
        endOffset: span.focusOffset,
      }
    : {
        startId: span.focusId,
        startOffset: span.focusOffset,
        endId: span.anchorId,
        endOffset: span.anchorOffset,
      };
}

export function isCollapsed(range: SpanRange): boolean {
  return range.startId === range.endId && range.startOffset === range.endOffset;
}

/** Which part of each element the span covers, in order. */
export function coveredRanges(elements: ScriptElement[], range: SpanRange): CoveredRange[] {
  const first = elements.findIndex((el) => el.id === range.startId);
  const last = elements.findIndex((el) => el.id === range.endId);
  if (first < 0 || last < 0 || last < first) return [];

  const covered: CoveredRange[] = [];
  for (let i = first; i <= last; i++) {
    const el = elements[i];
    covered.push({
      id: el.id,
      start: i === first ? range.startOffset : 0,
      end: i === last ? range.endOffset : el.text.length,
    });
  }
  return covered;
}

/** The selected elements, with the two ends trimmed to the selection. */
export function spanElements(elements: ScriptElement[], range: SpanRange): ScriptElement[] {
  const byId = new Map(elements.map((el) => [el.id, el]));
  return coveredRanges(elements, range)
    .map((covered) => {
      const source = byId.get(covered.id);
      if (!source) return null;
      return element(source.type, source.text.slice(covered.start, covered.end));
    })
    .filter((el): el is ScriptElement => el !== null);
}

/**
 * The selection as plain text, laid out the way a screenplay reads: a blank
 * line between elements that print with one, and a single break inside a
 * speech. That is also valid Fountain, so what you copy pastes back correctly.
 */
export function spanToText(elements: ScriptElement[], range: SpanRange): string {
  const parts = spanElements(elements, range);
  let text = '';

  parts.forEach((part, i) => {
    if (i > 0) text += ELEMENT_STYLES[part.type].blankBefore > 0 ? '\n\n' : '\n';
    text += part.type === 'character' || part.type === 'scene_heading' || part.type === 'transition'
      ? part.text.toUpperCase()
      : part.text;
  });

  return text;
}
