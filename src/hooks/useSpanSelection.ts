import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { RefObject } from 'react';
import { getSelectionRange, positionFromPoint, rangeIn, setSelection } from '../lib/caret';
import { LINE_H } from '../lib/layout';
import { pageZoom } from '../lib/zoom';
import { coveredRanges, isCollapsed, orderSpan, spanToText } from '../lib/span';
import type { Span, SpanRange } from '../lib/span';
import type { ScriptElement } from '../lib/types';

export interface HighlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface Options {
  /** The scrolling container the highlight is drawn inside. */
  surface: RefObject<HTMLElement | null>;
  elements: ScriptElement[];
  onReplace: (range: SpanRange, text: string) => void;
}

/** Width drawn for a selected empty line, which has no text to measure. */
const EMPTY_LINE_W = 6;

const PRINTABLE = /^.$/u;

/**
 * Selection across elements.
 *
 * Each element is its own editing host, so the browser will not carry a
 * selection past the end of one. This tracks the selection itself — two points
 * in the element list — draws it, and handles copy, cut, delete and typing
 * over it. Within a single element the browser's own selection is left alone.
 */
export function useSpanSelection({ surface, elements, onReplace }: Options) {
  const [span, setSpan] = useState<Span | null>(null);
  const [rects, setRects] = useState<HighlightRect[]>([]);

  const anchor = useRef<{ id: string; offset: number } | null>(null);
  const dragging = useRef(false);

  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const spanRef = useRef(span);
  spanRef.current = span;

  const clear = useCallback(() => setSpan(null), []);

  // Memoised: this is an effect dependency, and a fresh object every render
  // would re-run the effect, re-set the rects and loop forever.
  const range = useMemo(() => (span ? orderSpan(elements, span) : null), [elements, span]);
  const active = range !== null && !isCollapsed(range);

  // ---- drawing -----------------------------------------------------------

  useLayoutEffect(() => {
    const host = surface.current;
    if (!host || !range || isCollapsed(range)) {
      setRects((previous) => (previous.length === 0 ? previous : []));
      return;
    }

    const box = host.getBoundingClientRect();
    // Rects are measured on screen but drawn inside the scaled page box, so
    // the screen offsets have to be divided back out of the scale.
    const z = pageZoom();
    const drawn: HighlightRect[] = [];

    const covering = coveredRanges(elements, range);

    for (const [order, covered] of covering.entries()) {
      // Every element but the last carries the paragraph break after it into
      // the selection. It has no width of its own, so without a mark here the
      // first ⇧→ across a boundary looks like it did nothing.
      const carriesBreak = order < covering.length - 1;

      // One element can be drawn as several slices when a speech is split.
      const nodes = host.querySelectorAll<HTMLElement>(
        `[data-element-id="${CSS.escape(covered.id)}"]`,
      );

      for (const node of nodes) {
        const base = Number(node.dataset.charStart ?? 0);
        const length = node.textContent?.length ?? 0;
        const from = Math.max(0, covered.start - base);
        const to = Math.min(length, covered.end - base);

        if (length === 0 && covered.end > covered.start) {
          const empty = node.getBoundingClientRect();
          drawn.push({
            left: (empty.left - box.left) / z,
            top: (empty.top - box.top) / z,
            width: EMPTY_LINE_W / z,
            height: empty.height / z,
          });
          continue;
        }
        if (to <= from) {
          if (!carriesBreak || covered.end < base + length) continue;
          // Draw the break as a short tail past the end of the last line.
          const tail = rangeIn(node, length, length).getClientRects()[0];
          if (tail) {
            drawn.push({
              left: (tail.left - box.left) / z,
              top: (tail.top - box.top) / z,
              width: EMPTY_LINE_W / z,
              height: tail.height / z,
            });
          }
          continue;
        }

        for (const rect of rangeIn(node, from, to).getClientRects()) {
          drawn.push({
            left: (rect.left - box.left) / z,
            top: (rect.top - box.top) / z,
            width: rect.width / z,
            height: rect.height / z,
          });
        }
      }
    }

    setRects(drawn);
  }, [surface, elements, range]);

  // The browser's own highlight would otherwise show alongside ours.
  useEffect(() => {
    if (active) window.getSelection()?.removeAllRanges();
  }, [active, rects]);

  // ---- pointer -----------------------------------------------------------

  useEffect(() => {
    const host = surface.current;
    if (!host) return;

    function onMouseDown(event: MouseEvent) {
      if (event.button !== 0) return;
      const at = positionFromPoint(event.clientX, event.clientY);

      if (event.shiftKey && anchor.current) {
        if (at) {
          event.preventDefault();
          setSpan({
            anchorId: anchor.current.id,
            anchorOffset: anchor.current.offset,
            focusId: at.id,
            focusOffset: at.offset,
          });
        }
        return;
      }

      anchor.current = at;
      dragging.current = at !== null;
      setSpan(null);
    }

    function onMouseMove(event: MouseEvent) {
      if (!dragging.current || !anchor.current) return;
      const at = positionFromPoint(event.clientX, event.clientY);
      if (!at) return;

      // Inside one element the browser already does the right thing.
      if (at.id === anchor.current.id) {
        setSpan(null);
        return;
      }

      setSpan({
        anchorId: anchor.current.id,
        anchorOffset: anchor.current.offset,
        focusId: at.id,
        focusOffset: at.offset,
      });
    }

    function onMouseUp() {
      dragging.current = false;
    }

    host.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
    return () => {
      host.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };
  }, [surface]);

  // Keep the anchor following the caret, so Shift+Click has somewhere to start.
  useEffect(() => {
    function remember() {
      // While a span is live it owns both ends; the caret is not the anchor.
      if (spanRef.current) return;
      const node = document.activeElement as HTMLElement | null;
      const id = node?.dataset?.elementId;
      if (!node || !id) return;
      const base = Number(node.dataset.charStart ?? 0);
      anchor.current = { id, offset: base + getSelectionRange(node).end };
    }
    document.addEventListener('keyup', remember);
    return () => document.removeEventListener('keyup', remember);
  }, []);

  // ---- keyboard ----------------------------------------------------------

  /** The column Up/Down aim for, so a run of them does not drift left. */
  const column = useRef<number | null>(null);

  /**
   * The slice of an element that holds a given absolute offset. A speech split
   * over a page break is two nodes, and only one of them can measure a point.
   */
  const sliceFor = useCallback(
    (id: string, offset: number): { node: HTMLElement; local: number } | null => {
      const host = surface.current;
      if (!host) return null;
      const nodes = host.querySelectorAll<HTMLElement>(
        `[data-element-id="${CSS.escape(id)}"]`,
      );
      let last: { node: HTMLElement; local: number } | null = null;
      for (const node of nodes) {
        const base = Number(node.dataset.charStart ?? 0);
        const length = node.textContent?.length ?? 0;
        last = { node, local: length };
        if (offset >= base && offset <= base + length) return { node, local: offset - base };
      }
      return last;
    },
    [surface],
  );

  /** Where a point sits on screen, so Up and Down can aim a line away from it. */
  const pointRect = useCallback(
    (id: string, offset: number): DOMRect | null => {
      const at = sliceFor(id, offset);
      if (!at) return null;
      const rects = rangeIn(at.node, at.local, at.local).getClientRects();
      return rects.length > 0 ? rects[0] : at.node.getBoundingClientRect();
    },
    [sliceFor],
  );

  /**
   * Moves a selection's focus one step, crossing into the neighbouring element
   * when it runs off an edge. Up and Down measure the rendered line rather
   * than counting characters, so they follow wrapping and page breaks.
   */
  const stepPoint = useCallback(
    (
      from: { id: string; offset: number },
      key: string,
      toEnd: boolean,
    ): { id: string; offset: number } | null => {
      const list = elementsRef.current;
      const i = list.findIndex((el) => el.id === from.id);
      if (i < 0) return null;
      const el = list[i];

      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        column.current = null;
        if (toEnd) {
          // ⌘⇧← / ⌘⇧→ take the whole line.
          return { id: from.id, offset: key === 'ArrowLeft' ? 0 : el.text.length };
        }
        if (key === 'ArrowLeft') {
          if (from.offset > 0) return { id: from.id, offset: from.offset - 1 };
          const previous = list[i - 1];
          return previous ? { id: previous.id, offset: previous.text.length } : null;
        }
        if (from.offset < el.text.length) return { id: from.id, offset: from.offset + 1 };
        const next = list[i + 1];
        return next ? { id: next.id, offset: 0 } : null;
      }

      if (key !== 'ArrowUp' && key !== 'ArrowDown') return null;

      if (toEnd) {
        // ⌘⇧↑ / ⌘⇧↓ take everything to that end of the script.
        const edge = key === 'ArrowUp' ? list[0] : list[list.length - 1];
        return { id: edge.id, offset: key === 'ArrowUp' ? 0 : edge.text.length };
      }

      const rect = pointRect(from.id, from.offset);
      if (!rect) return null;
      const x = column.current ?? rect.left;
      column.current = x;
      const half = (LINE_H * pageZoom()) / 2;
      const y = key === 'ArrowUp' ? rect.top - half : rect.bottom + half;

      const landed = positionFromPoint(x, y);
      if (landed) return landed;

      // Off the end of the script, or over a gap between pages: fall back to
      // the neighbouring element so the key is never simply dead.
      const neighbour = list[key === 'ArrowUp' ? i - 1 : i + 1];
      if (!neighbour) {
        return { id: from.id, offset: key === 'ArrowUp' ? 0 : el.text.length };
      }
      return { id: neighbour.id, offset: key === 'ArrowUp' ? neighbour.text.length : 0 };
    },
    [pointRect],
  );

  useEffect(() => {
    const host = surface.current;
    if (!host) return;

    function onKeyDown(event: KeyboardEvent) {
      const current = spanRef.current;
      const list = elementsRef.current;
      const modifier = event.metaKey || event.ctrlKey;

      if (modifier && event.key.toLowerCase() === 'a') {
        if (list.length === 0) return;
        event.preventDefault();
        event.stopPropagation();
        setSpan({
          anchorId: list[0].id,
          anchorOffset: 0,
          focusId: list[list.length - 1].id,
          focusOffset: list[list.length - 1].text.length,
        });
        return;
      }

      // ⇧+arrow extends the selection. Inside one element the browser already
      // does this well, so we only take over at the moment it would cross an
      // element boundary — and from then on we own the selection.
      if (event.shiftKey && !event.altKey && event.key.startsWith('Arrow')) {
        const toEnd = modifier;
        const node = document.activeElement as HTMLElement | null;
        const hostId = node?.dataset?.elementId;

        let anchorPoint: { id: string; offset: number } | null = null;
        let focusFrom: { id: string; offset: number } | null = null;

        if (current) {
          anchorPoint = { id: current.anchorId, offset: current.anchorOffset };
          focusFrom = { id: current.focusId, offset: current.focusOffset };
        } else if (node && hostId) {
          const base = Number(node.dataset.charStart ?? 0);
          const native = getSelectionRange(node);
          const selection = window.getSelection();
          // Which end the browser would move: its focus, not the larger offset.
          const focusAtEnd = !selection || selection.focusOffset >= selection.anchorOffset;
          anchorPoint = { id: hostId, offset: base + (focusAtEnd ? native.start : native.end) };
          focusFrom = { id: hostId, offset: base + (focusAtEnd ? native.end : native.start) };
        }

        if (!anchorPoint || !focusFrom) return;

        const moved = stepPoint(focusFrom, event.key, toEnd);
        if (!moved) return;

        // Still inside one element and not already ours: let the browser do it.
        if (!current && moved.id === anchorPoint.id) return;

        event.preventDefault();
        event.stopPropagation();
        setSpan({
          anchorId: anchorPoint.id,
          anchorOffset: anchorPoint.offset,
          focusId: moved.id,
          focusOffset: moved.offset,
        });
        return;
      }

      const ordered = current ? orderSpan(list, current) : null;
      if (!ordered || isCollapsed(ordered)) return;

      if (modifier && (event.key.toLowerCase() === 'c' || event.key.toLowerCase() === 'x')) {
        event.preventDefault();
        event.stopPropagation();
        void navigator.clipboard?.writeText(spanToText(list, ordered)).catch(() => undefined);
        if (event.key.toLowerCase() === 'x') {
          onReplace(ordered, '');
          setSpan(null);
        }
        return;
      }

      if (event.key === 'Backspace' || event.key === 'Delete') {
        event.preventDefault();
        event.stopPropagation();
        onReplace(ordered, '');
        setSpan(null);
        return;
      }

      if (event.key === 'Escape' || event.key.startsWith('Arrow')) {
        // Collapse to the end you moved towards, the way one line would.
        if (event.key.startsWith('Arrow')) {
          const back = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
          const edge = back
            ? { id: ordered.startId, offset: ordered.startOffset }
            : { id: ordered.endId, offset: ordered.endOffset };
          const at = sliceFor(edge.id, edge.offset);
          if (at) {
            event.preventDefault();
            event.stopPropagation();
            at.node.focus();
            setSelection(at.node, at.local);
          }
        }
        setSpan(null);
        return;
      }

      // Anything you can type replaces the selection, as it would in one line.
      if (!modifier && !event.altKey && PRINTABLE.test(event.key)) {
        event.preventDefault();
        event.stopPropagation();
        onReplace(ordered, event.key);
        setSpan(null);
      }
    }

    host.addEventListener('keydown', onKeyDown, true);
    return () => host.removeEventListener('keydown', onKeyDown, true);
  }, [surface, onReplace, stepPoint, sliceFor]);

  return { rects, active, clear };
}
