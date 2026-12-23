import { LINES_PER_PAGE } from './layout';
import type { Page } from './paginate';
import type { ScriptElement } from './types';

export function wordCount(elements: ScriptElement[]): number {
  let total = 0;
  for (const el of elements) {
    const words = el.text.trim().split(/\s+/).filter(Boolean);
    total += words.length;
  }
  return total;
}

/** Pages run about a minute each; the last page counts only what it holds. */
export function runtimeMinutes(pages: Page[], linesPerPage = LINES_PER_PAGE): number {
  if (pages.length === 0) return 0;
  const last = pages[pages.length - 1];
  const filled = last.slices.reduce(
    (n, s) => n + s.blankBefore + s.lineCount + (s.continued ? 1 : 0) + (s.moreAfter ? 1 : 0),
    0,
  );
  return pages.length - 1 + filled / linesPerPage;
}

export function formatRuntime(minutes: number): string {
  const total = Math.round(minutes * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
