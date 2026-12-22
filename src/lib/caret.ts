import { LINE_H } from './layout';
import { pageZoom } from './zoom';

/**
 * Caret helpers that work in plain-text character offsets.
 *
 * Every editable element holds plain text, so an offset into its textContent is
 * all the editor ever needs to describe a caret position.
 */

function locate(root: HTMLElement, offset: number): [Node, number] {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  if (!node) return [root, 0];

  let remaining = offset;
  for (;;) {
    const len = node.textContent?.length ?? 0;
    if (remaining <= len) return [node, remaining];
    remaining -= len;
    const next = walker.nextNode();
    if (!next) return [node, len];
    node = next;
  }
}

export function getSelectionRange(node: HTMLElement): { start: number; end: number } {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return { start: 0, end: 0 };
  const range = sel.getRangeAt(0);

  const toStart = range.cloneRange();
  toStart.selectNodeContents(node);
  toStart.setEnd(range.startContainer, range.startOffset);
  const start = toStart.toString().length;

  const toEnd = range.cloneRange();
  toEnd.selectNodeContents(node);
  toEnd.setEnd(range.endContainer, range.endOffset);
  const end = toEnd.toString().length;

  return { start, end };
}

export function getCaretOffset(node: HTMLElement): number {
  return getSelectionRange(node).end;
}

/** A DOM range over [start, end) of an element's plain text. */
export function rangeIn(node: HTMLElement, start: number, end: number): Range {
  const [startNode, startOffset] = locate(node, start);
  const [endNode, endOffset] = locate(node, end);
  const range = document.createRange();
  range.setStart(startNode, startOffset);
  range.setEnd(endNode, endOffset);
  return range;
}

export function setSelection(node: HTMLElement, start: number, end: number = start): void {
  const sel = window.getSelection();
  if (!sel) return;
  sel.removeAllRanges();
  sel.addRange(rangeIn(node, start, end));
}

interface CaretPositionApi {
  caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null;
  caretRangeFromPoint?: (x: number, y: number) => Range | null;
}

/** Which element, and how far into it, sits under a screen point. */
export function positionFromPoint(x: number, y: number): { id: string; offset: number } | null {
  const target = document.elementFromPoint(x, y);
  const host = target?.closest<HTMLElement>('[data-element-id]');
  if (!host) return null;

  const id = host.dataset.elementId;
  if (!id) return null;
  const base = Number(host.dataset.charStart ?? 0);

  const api = document as unknown as CaretPositionApi;
  let container: Node | null = null;
  let offset = 0;

  if (api.caretPositionFromPoint) {
    const position = api.caretPositionFromPoint(x, y);
    if (position) {
      container = position.offsetNode;
      offset = position.offset;
    }
  } else if (api.caretRangeFromPoint) {
    const range = api.caretRangeFromPoint(x, y);
    if (range) {
      container = range.startContainer;
      offset = range.startOffset;
    }
  }

  if (!container || !host.contains(container)) {
    return { id, offset: base + (host.textContent?.length ?? 0) };
  }

  const measure = document.createRange();
  measure.selectNodeContents(host);
  measure.setEnd(container, offset);
  return { id, offset: base + measure.toString().length };
}

function caretRect(): DOMRect | null {
  const sel = window.getSelection();
  if (!sel || sel.rangeCount === 0) return null;
  const range = sel.getRangeAt(0).cloneRange();
  range.collapse(true);
  const rects = range.getClientRects();
  return rects.length > 0 ? rects[0] : null;
}

/** The caret's horizontal position on screen, for stepping between lines. */
export function caretX(): number | null {
  return caretRect()?.left ?? null;
}

/** True when the caret sits on the element's first wrapped line (so Up should leave it). */
export function isOnFirstLine(node: HTMLElement): boolean {
  const rect = caretRect();
  if (!rect) return true;
  // Screen rects come back scaled by the page zoom, so the threshold must be
  // scaled to match or line detection breaks at any level but 100%.
  return rect.top - node.getBoundingClientRect().top < (LINE_H * pageZoom()) / 2;
}

/** True when the caret sits on the element's last wrapped line (so Down should leave it). */
export function isOnLastLine(node: HTMLElement): boolean {
  const rect = caretRect();
  if (!rect) return true;
  return node.getBoundingClientRect().bottom - rect.bottom < (LINE_H * pageZoom()) / 2;
}
